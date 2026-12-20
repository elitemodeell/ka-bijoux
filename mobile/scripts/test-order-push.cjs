// Exercise the actual client modules without a simulator, bundler or network.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(relative, imports) {
  const filename = path.join(__dirname, '..', relative);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, {
    module, exports: module.exports,
    require: (name) => {
      if (!(name in imports)) throw Error(`Unexpected test dependency: ${name}`);
      return imports[name];
    },
  }, { filename });
  return module.exports;
}

function client(os = 'ios') {
  const stored = new Map();
  const calls = [];
  const state = { granted: false, token: 'ExpoPushToken[device_one]',tokenRequests:0 };
  const permissions = () => ({ granted: state.granted, canAskAgain: true });
  const notifications = {
    setNotificationHandler: () => calls.push('handler'),
    setNotificationChannelAsync: async (id) => calls.push(`channel:${id}`),
    AndroidImportance: { HIGH: 4 }, AndroidNotificationVisibility: { PRIVATE: 0 },
    getPermissionsAsync: async () => permissions(),
    requestPermissionsAsync: async () => { calls.push('permission'); state.granted = true; return permissions(); },
    getExpoPushTokenAsync: async () => {state.tokenRequests++;return { data: state.token };},
  };
  const api = {
    savePushToken: async (token) => calls.push(`save:${token}`),
    removePushToken: async (token) => calls.push(`remove:${token}`),
  };
  const exports = load('lib/pushNotifications.ts', {
    'expo-constants': { default: { expoConfig: { extra: { eas: { projectId: 'official-project' } } } } },
    '@/lib/native-notifications': { nativeNotifications: notifications },
    'expo-secure-store': {
      getItemAsync: async (key) => stored.get(key),
      setItemAsync: async (key, value) => stored.set(key, value),
      deleteItemAsync: async (key) => stored.delete(key),
    },
    'react-native': { Platform: { OS: os } }, '@/services/api': { notificationsApi: api },
  });
  return { ...exports, stored, calls, state, notifications, api };
}

async function run() {
  let count = 0;
  async function test(label, fn) { await fn(); count += 1; console.log(`PASS - ${label}`); }
  await test('opening the app never requests permission', async () => {
    const c = client();
    assert.equal(await c.registerPushToken('customer-1'), 'denied');
    assert.deepEqual(c.calls, ['handler']);
  });
  await test('concurrent silent startup calls share one Expo token request',async()=>{
    const c=client();c.state.granted=true;
    const results=await Promise.all([c.registerPushToken('customer-1'),c.registerPushToken('customer-1'),c.registerPushToken('customer-1')]);
    assert.deepEqual(results,['enabled','enabled','enabled']);assert.equal(c.state.tokenRequests,1);assert.equal(c.calls.filter(x=>x.startsWith('save:')).length,1);
  });
  await test('explicit user permission is not swallowed by a concurrent silent check',async()=>{
    const c=client();const results=await Promise.all([c.registerPushToken('customer-1'),c.registerPushToken('customer-1',true)]);
    assert.deepEqual(results,['denied','enabled']);assert.equal(c.calls.filter(x=>x==='permission').length,1);
  });
  await test('revocation during a provider request prevents registration',async()=>{
    const c=client();c.state.granted=true;let release;
    c.notifications.getExpoPushTokenAsync=()=>new Promise(resolve=>{release=resolve;});
    const pending=c.registerPushToken('customer-1');for(let i=0;i<20&&!release;i++)await Promise.resolve();assert.equal(typeof release,'function');
    c.state.granted=false;release({data:'ExpoPushToken[device_one]'});
    assert.equal(await pending,'denied');assert.equal(c.calls.filter(x=>x.startsWith('save:')).length,0);
  });
  await test('explicit activation registers once and resumes without duplicate writes', async () => {
    const c = client();
    assert.equal(await c.registerPushToken('customer-1', true), 'enabled');
    assert.equal(await c.registerPushToken('customer-1'), 'enabled');
    assert.equal(c.calls.filter((x) => x === 'permission').length, 1);
    assert.equal(c.calls.filter((x) => x.startsWith('save:')).length, 1);
    await c.unregisterPushToken();
    assert.equal(c.stored.size, 0);
    assert.ok(c.calls.includes('remove:ExpoPushToken[device_one]'));
    assert.equal(await c.registerPushToken('customer-1'), 'unavailable');
    c.resumePushRegistration();
    assert.equal(await c.registerPushToken('customer-2'), 'enabled');
    assert.equal(c.calls.filter((x) => x.startsWith('save:')).length, 2);
  });
  await test('logout cancels token registration that is still in progress', async () => {
    const c = client(); c.state.granted = true;
    let release;
    const pendingToken = new Promise((resolve) => { release = resolve; });
    c.notifications.getExpoPushTokenAsync = () => pendingToken;
    const registration = c.registerPushToken('customer-1');
    await Promise.resolve();
    await c.unregisterPushToken();
    release({ data: 'ExpoPushToken[device_one]' });
    assert.equal(await registration, 'unavailable');
    assert.equal(c.calls.filter((x) => x.startsWith('save:')).length, 0);
  });
  await test('permission revocation removes registration', async () => {
    const c = client(); await c.registerPushToken('customer-1', true);
    c.state.granted = false;
    assert.equal(await c.registerPushToken('customer-1'), 'denied');
    assert.equal(c.stored.size, 0);
    assert.ok(c.calls.includes('remove:ExpoPushToken[device_one]'));
  });
  await test('token rotation removes the old token before registering its replacement', async () => {
    const c = client(); await c.registerPushToken('customer-1', true);
    c.state.token = 'ExpoPushToken[replacement]';
    await c.registerPushToken('customer-1');
    assert.deepEqual(c.calls.slice(-2), ['remove:ExpoPushToken[device_one]', 'save:ExpoPushToken[replacement]']);
  });
  await test('Android creates the orders channel before asking permission', async () => {
    const c = client('android'); await c.registerPushToken('customer-1', true);
    assert.ok(c.calls.indexOf('channel:orders') < c.calls.indexOf('permission'));
  });
  await test('web never registers native push', async () => {
    const c = client('web');
    assert.equal(await c.registerPushToken('customer-1', true), 'unavailable');
    assert.deepEqual(c.calls, []);
  });
  await test('a failed removal retains the token for a later retry', async () => {
    const c = client(); await c.registerPushToken('customer-1', true);
    c.api.removePushToken = async () => { throw Error('offline'); };
    await c.unregisterPushToken();
    assert.equal(c.stored.size, 1);
  });
  for (const intendedCustomer of ['customer-1', 'another-customer']) {
    await test(`notification tap checks account and deduplicates: ${intendedCustomer}`, async () => {
      const effects = [], navigations = []; let cleared = 0;
      const component = load('components/orders/PushOrderNotifications.tsx', {
        react: { useEffect: (effect) => effects.push(effect), useRef: (current) => ({ current }) },
        'react-native': { AppState: { addEventListener: () => ({ remove() {} }) } },
        'expo-router': { useRootNavigationState: () => ({ key: 'navigation-ready' }), useRouter: () => ({ push: (route) => navigations.push(route) }) },
        '@/lib/native-notifications': { nativeNotifications: {
          useLastNotificationResponse: () => ({ notification: { request: { identifier: 'tap-1', content: { data: { customerId: intendedCustomer, orderId: 'order-123' } } } } }),
          clearLastNotificationResponseAsync: async () => { cleared += 1; },
          addPushTokenListener: () => ({ remove() {} }),
        } },
        '@/lib/pushNotifications': { registerPushToken: async () => {} },
        '@/stores/authStore': { useAuthStore: (select) => select({ customer: { id: 'customer-1' } }) },
      });
      component.PushOrderNotifications();
      const cleanup = effects[0](); effects[1](); effects[1](); cleanup();
      assert.equal(navigations.length, intendedCustomer === 'customer-1' ? 1 : 0);
      if (navigations.length) {
        assert.equal(navigations[0].pathname, '/pedidos/[id]');
        assert.equal(navigations[0].params.id, 'order-123');
      }
      assert.equal(cleared, 1);
    });
  }
  console.log(`Order push client: ${count}/${count} checks passed.`);
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
