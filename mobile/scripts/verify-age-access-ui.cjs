// Render the actual native screen using installed React Native Web primitives.
// Offline layout evidence, not a simulator or physical-iPhone certification.
const fs = require("node:fs"), path = require("node:path"), Module = require("node:module"), assert = require("node:assert/strict");
const { spawn } = require("node:child_process"), { pathToFileURL } = require("node:url");
const root = path.resolve(__dirname, "../.."), output = path.join(root, "artifacts/home-adult-shortcut");
const local = Module.createRequire(path.join(root, "mobile/package.json"));
const React = local("react"), server = local("react-dom/server"), native = local("react-native-web"), ts = local("typescript");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function load(relative, dependencies) {
  const filename = path.join(root, relative), mod = new Module(filename);
  mod.filename = filename; mod.paths = Module._nodeModulePaths(path.dirname(filename));
  const original = mod.require.bind(mod);
  mod.require = name => Object.hasOwn(dependencies, name) ? dependencies[name] : original(name);
  mod._compile(ts.transpileModule(fs.readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText, filename);
  return mod.exports;
}
const assurance = load("mobile/lib/age-assurance.ts", {}), returns = load("mobile/lib/auth-return.ts", {});
const Colors = { primaryDark: "#C8274A", textSecondary: "#6B5B60" };
let current, textScale = 1;
const screenDependencies = {
  react: React,
  "react-native": { ...native, Text: props => { const style = native.StyleSheet.flatten(props.style) || {}, scale = Math.min(textScale, props.maxFontSizeMultiplier || Infinity); return React.createElement(native.Text, { ...props, style: [style, { fontSize: (style.fontSize || 14) * scale, ...(style.lineHeight ? { lineHeight: style.lineHeight * scale } : {}) }] }); } },
  "expo-router": { useRouter: () => ({ push() {}, replace() {} }), Stack: { Screen: () => null } },
  "react-native-safe-area-context": { SafeAreaView: native.View },
  "@expo/vector-icons/Ionicons": () => React.createElement(native.Text, { style: { color: Colors.primaryDark, fontSize: 17 } }, "♧"),
  "expo-linear-gradient": { LinearGradient: ({ colors, style, children }) => React.createElement(native.View, { style: [style, { backgroundImage: `linear-gradient(135deg,${colors.join(",")})` }] }, children) },
  "@/hooks/useAgeVerification": { useAgeVerification: () => current },
  "@/lib/age-assurance": assurance, "@/lib/auth-return": returns,
  "@/lib/legalLinks": { LEGAL_LINKS: { privacy: "https://kabijoux.com.br/privacidade" } }, "@/constants/theme": { Colors },
};
const screen = load("mobile/app/acesso-18.tsx", screenDependencies).default;
const storefront = load("mobile/app/sex-shop.tsx", screenDependencies).default;

async function main() {
  const disk = fs.statfsSync(root, { bigint: true });
  assert(disk.bavail * disk.bsize >= 5n * 1024n ** 3n, "Less than 5GiB available");
  const fixtures = [
    { name: "anonymous", owner: null, state: null },
    { name: "unverified", owner: "synthetic", state: "UNVERIFIED" },
    { name: "unavailable", owner: "synthetic", state: "UNVERIFIED", failed: true },
    { name: "verified", owner: "synthetic", state: "VERIFIED" },
    { name: "revoked", owner: "synthetic", state: "REVOKED" },
    { name: "catalog-verified", owner: "synthetic", state: "VERIFIED" },
  ];
  const pages = [];
  for (const scale of [1, 1.35]) for (const fixture of fixtures) {
    textScale = scale;
    current = { owner: fixture.owner, status: fixture.state ? { authenticated: true, state: fixture.state, available: false } : null, failed: fixture.failed || false, loading: false, check() {} };
    native.AppRegistry.registerComponent("AgeAccess", () => fixture.name === "catalog-verified" ? storefront : screen);
    const { element, getStyleElement } = native.AppRegistry.getApplication("AgeAccess", { initialProps: {} });
    const markup = server.renderToString(element), styles = server.renderToStaticMarkup(getStyleElement());
    const font = pathToFileURL(path.join(root, "mobile/assets/fonts/Inter-Regular.ttf")).href;
    const playfair = pathToFileURL(path.join(root, "mobile/assets/fonts/PlayfairDisplay-Regular.ttf")).href;
    const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${styles}<style>@font-face{font-family:Inter;src:url('${font}')}@font-face{font-family:PlayfairDisplay;src:url('${playfair}')}html,body{margin:0;height:100%;background:#fff7fa}body{display:flex;flex-direction:column}header{padding:16px;text-align:center;font:600 17px Inter;background:white;border-bottom:1px solid #efd9e3}#root{display:flex;flex:1;min-height:0}#root>div{flex:1;min-width:0}</style><header>Sex Shop +18</header><div id="root">${markup}</div>`;
    const filename = path.join(output, `age-${fixture.name}-${scale}.html`); fs.writeFileSync(filename, html);
    pages.push({ name: fixture.name, scale, filename });
  }
  const chrome = spawn(path.join(process.env.PROGRAMFILES, "Google/Chrome/Application/chrome.exe"), ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-background-networking", "--remote-debugging-port=0", `--user-data-dir=${path.join(output, "browser-profile")}`, "about:blank"], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
  let socket;
  try {
    const endpoint = await new Promise((resolve, reject) => { let log = ""; const timer = setTimeout(() => reject(Error("Chrome startup timeout")), 20000); chrome.once("error", reject); chrome.stderr.on("data", bytes => { log += bytes; const match = log.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (match) { clearTimeout(timer); resolve(match[1]); } }); });
    socket = new WebSocket(endpoint); await new Promise((resolve, reject) => { socket.addEventListener("open", resolve, { once: true }); socket.addEventListener("error", reject, { once: true }); });
    let sequence = 0; const pending = new Map();
    socket.addEventListener("message", event => { const result = JSON.parse(event.data), task = pending.get(result.id); if (!task) return; pending.delete(result.id); clearTimeout(task.timer); result.error ? task.reject(Error(result.error.message)) : task.resolve(result.result); });
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++sequence, timer = setTimeout(() => reject(Error(method + " timeout")), 20000); pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params, sessionId })); });
    const { targetId } = await send("Target.createTarget", { url: "about:blank" }), { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const command = (method, params) => send(method, params, sessionId);
    const evaluate = async expression => { const r = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); assert(!r.exceptionDetails, "Preview runtime error"); return r.result.value; };
    await command("Page.enable"); const results = [];
    for (const width of [320, 375, 390, 430]) for (const page of pages) {
      await command("Emulation.setDeviceMetricsOverride", { width, height: width === 320 ? 568 : 844, deviceScaleFactor: 1, mobile: true });
      await command("Page.navigate", { url: pathToFileURL(page.filename).href });
      let ready; for (let i = 0; i < 80; i++) { ready = await evaluate("document.readyState==='complete' && Boolean(document.querySelector('[role=button]'))"); if (ready) break; await pause(100); }
      assert(ready, "Preview not ready"); await evaluate("document.fonts.ready.then(()=>true)"); await pause(100);
      const metrics = await evaluate(`(()=>{const buttons=[...document.querySelectorAll('[role=button]')];return {overflow:document.documentElement.scrollWidth>innerWidth,buttonFits:buttons.every(b=>{const r=b.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth && b.scrollWidth<=b.clientWidth}),smallestTouchTarget:Math.min(...buttons.map(b=>b.getBoundingClientRect().height)),text:document.body.innerText,images:document.images.length}})()`);
      assert.equal(metrics.overflow, false); assert.equal(metrics.buttonFits, true); assert(metrics.smallestTouchTarget >= 44); assert.equal(metrics.images, 0);
      assert(metrics.text.includes("Um espaço exclusivo para maiores de 18 anos."));
      assert(!/App Store|backend|distribuição|catálogo|CPF/.test(metrics.text));
      if (page.name === "unavailable") assert(metrics.text.includes(assurance.AGE_UNAVAILABLE_MESSAGE));
      if (page.name === "verified") assert(!metrics.text.includes("Verificar minha idade"));
      const filename = `age-${page.name}-${width}-${page.scale}.png`, capture = await command("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
      fs.writeFileSync(path.join(output, filename), Buffer.from(capture.data, "base64"));
      results.push({ width, state: page.name, fontScale: page.scale, screenshot: filename, ...metrics, text: undefined });
    }
    const report = { at: new Date().toISOString(), passed: true, actualScreenRendered: true, renderer: "React Native Web / offline Chromium", simulatorOrPhysicalDevice: false, results };
    fs.writeFileSync(path.join(output, "age-ui-validation.json"), JSON.stringify(report, null, 2)); console.log(JSON.stringify({ passed: true, layouts: results.length, physicalDeviceTest: false }));
  } finally { socket?.close(); chrome.kill(); }
}
main().catch(error => { console.error(error.stack); process.exitCode = 2; });
