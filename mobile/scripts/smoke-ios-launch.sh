#!/usr/bin/env bash
# Runs only on the Codemagic macOS runner. No store upload or customer login.
set -euo pipefail
cd "${CM_BUILD_DIR:?}/mobile"
output="$CM_BUILD_DIR/mobile/build/ios-launch-smoke"
mkdir -p "$output"

device="$(xcrun simctl list devices available --json | node -e '
let input="";process.stdin.on("data",x=>input+=x);process.stdin.on("end",()=>{
 const devices=Object.values(JSON.parse(input).devices).flat().filter(x=>x.isAvailable && x.name.startsWith("iPhone"));
 const device=devices.find(x=>x.state==="Booted") || devices[0];
 if(!device)throw Error("No iPhone simulator available");process.stdout.write(device.udid);
});')"
xcrun simctl boot "$device" 2>/dev/null || true
xcrun simctl bootstatus "$device" -b
app="$CM_BUILD_DIR/mobile/build/ios-simulator/Build/Products/Release-iphonesimulator/KABijoux.app"
test -d "$app"
xcrun simctl install "$device" "$app"

log_pid=""
cleanup() {
  if [ -n "$log_pid" ]; then kill "$log_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT
xcrun simctl spawn "$device" log stream --style compact --level debug \
  --predicate 'process == "KABijoux"' > "$output/launch.log" 2>&1 &
log_pid=$!

result=0
for mode in first-install returning-visitor; do
  if [ "$mode" = returning-visitor ]; then
    xcrun simctl terminate "$device" com.kabijoux.app 2>/dev/null || true
    container="$(xcrun simctl get_app_container "$device" com.kabijoux.app data)"
    node - "$container" <<'NODE'
const fs = require('fs'), path = require('path');
const directory = path.join(process.argv[2], 'Library/Application Support/com.kabijoux.app/RCTAsyncLocalStorage_V1');
fs.mkdirSync(directory, { recursive: true });
const file = path.join(directory, 'manifest.json');
const values = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
values['@ka-bijoux/onboarding-v1-completed'] = 'true';
fs.writeFileSync(file, JSON.stringify(values));
NODE
  fi
  launch="$(xcrun simctl launch "$device" com.kabijoux.app 2>&1)" || { echo "$launch"; result=1; continue; }
  echo "$mode: $launch"
  app_pid="$(awk '{print $NF}' <<< "$launch")"
  sleep 15
  xcrun simctl io "$device" screenshot "$output/$mode.png" >/dev/null 2>&1 || true
  if [[ "$app_pid" =~ ^[0-9]+$ ]] && kill -0 "$app_pid" 2>/dev/null; then
    echo "$mode: process remained alive"
  else
    echo "$mode: application exited during startup"
    result=1
  fi
done
sleep 2
cleanup
log_pid=""
node - "$output/launch.log" <<'NODE'
const fs = require('fs');
const lines = fs.readFileSync(process.argv[2], 'utf8').split('\n');
for (let index = 0; index < lines.length; index++) {
  if (/KA_SMOKE_FATAL|Unhandled JS Exception|Cannot find native module|TypeError:|ReferenceError:|useRootNavigationState|Fatal error|RCTFatalException/i.test(lines[index])) {
    console.log(lines.slice(Math.max(0, index - 1), index + 12).join('\n'));
  }
}
NODE
exit "$result"
