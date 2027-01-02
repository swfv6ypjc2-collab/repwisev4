const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const swSource = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const updateSource = fs.readFileSync(path.join(root, 'pwa-update.js'), 'utf8');
const indexSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const workflowSource = fs.readFileSync(path.join(root, '.github/workflows/deploy-setvu-production.yml'), 'utf8');
const artifactWaitSource = fs.readFileSync(path.join(root, 'scripts/wait-for-pages-artifact.cjs'), 'utf8');

let passed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log(`PASS ${name}`); }
  catch (error) { console.error(`FAIL ${name}: ${error.message}`); process.exitCode = 1; }
}

const requiredAssets = [
  'exercise-recognition.js',
  'adaptive-recovery.js', 'adaptive-recovery.css', 'workout-editor.js', 'workout-editor.css',
  'modal-scroll.js','modal-scroll.css','product.css',  'routine-builder.css', 'activity-chart.js', 'history-calendar.js', 'history-calendar.css', 'disclosures.css', 'disclosures.js', 'segments.css', 'segments.js', 'data-backup.js',
  './', 'index.html', 'release-notes.js', 'viewport-diagnostics.js', 'pwa-update.js', 'exercise-catalog.js', 'body.js', 'anatomy.js', 'anatomy/viewer.js', 'anatomy/model.glb',
  'repwise_grouped_muscles.glb', 'extra.js', 'upgrade.js', 'week-tracker.js', 'week-tracker-ui.js', 'refinements.css', 'update-ui.css', 'mobile.css', 'glass.css', 'motion-settings.css', 'glass-settings.js', 'equipment.js', 'responsive-preview.html', 'mobile.js', 'glass.js', 'interactions.js', 'rest-overlay.js', 'activity-types.js', 'session-report.js', 'performance.js', 'head-targeting.js', 'enhancements.js',
  'v17.js', 'manifest.json', 'repwise-logo.svg', 'icon-180.png',
  'icon-192.png', 'icon-512.png'
];

class FakePort {
  constructor() { this.peer = null; this.onmessage = null; this.onmessageerror = null; }
  postMessage(data) { queueMicrotask(() => this.peer?.onmessage?.({ data })); }
  start() {}
  close() {}
}

class FakeMessageChannel {
  constructor() {
    this.port1 = new FakePort();
    this.port2 = new FakePort();
    this.port1.peer = this.port2;
    this.port2.peer = this.port1;
  }
}

function createWorker({ failInstall = false, clients = [], cacheNames = [] } = {}) {
  const listeners = {};
  const stores = new Map(cacheNames.map(name => [name, new Map()]));
  const deleted = [];
  let claimed = 0;
  let skipped = 0;
  const caches = {
    async keys() { return [...stores.keys()]; },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const rows = stores.get(name);
      return {
        async put(request, response) {
          if (failInstall && rows.size === 3) throw new Error('network unavailable');
          rows.set(request.url, response.clone());
        },
        async addAll(requests) {
          let count = 0;
          for (const request of requests) {
            if (failInstall && count === 3) throw new Error('network unavailable');
            rows.set(request.url, new Response(`cached:${request.url}`));
            count++;
          }
        },
        async match(request) {
          const url = typeof request === 'string' ? request : request.url;
          const value = rows.get(url);
          return value ? value.clone() : undefined;
        }
      };
    },
    async delete(name) { deleted.push(name); return stores.delete(name); }
  };
  const self = {
    registration: { scope: 'https://repwise.test/repwisev4/staging/' },
    location: { origin: 'https://repwise.test' },
    clients: {
      async matchAll() { return clients; },
      async claim() { claimed++; }
    },
    async skipWaiting() { skipped++; },
    addEventListener(type, callback) { (listeners[type] ||= []).push(callback); }
  };
  const context = vm.createContext({
    self, caches, URL, Request, Response, MessageChannel: FakeMessageChannel, setTimeout, clearTimeout, importScripts() {}, RepwiseReleases: require('../release-notes.js'),
    fetch: async request => new Response(`network:${request.url}`), console
  });
  vm.runInContext(swSource, context, { filename: 'sw.js' });
  return { listeners, stores, deleted, get claimed() { return claimed; }, get skipped() { return skipped; } };
}

function invokeWaitUntil(listener, event = {}) {
  let task;
  try { listener({ ...event, waitUntil(promise) { task = promise; } }); }
  catch (error) { return Promise.reject(error); }
  return task || Promise.resolve();
}

function mockClient(url, safe) {
  const messages = [];
  return {
    url,
    messages,
    postMessage(message, transfer = []) {
      messages.push(message.type);
      if (message.type === 'REPWISE_UPDATE_SAFETY_CHECK' && transfer[0]) {
        queueMicrotask(() => transfer[0].postMessage({ safe }));
      }
    }
  };
}

check('new worker build includes every required app asset', () => {
  assert.match(swSource, /const BUILD='v95'/);
  const block = swSource.match(/const ASSETS=\[([^\]]+)\]/)?.[1] || '';
  for (const asset of requiredAssets) assert.ok(block.includes(`'${asset}'`), `missing ${asset}`);
  assert.ok(block.includes('repwise_grouped_muscles.glb'));
  assert.match(workflowSource, /pwa-update\.js/);
  assert.match(workflowSource, /pwa-update\.test\.cjs/);
});

check('Pages deployment waits for one unique artifact', () => {
  assert.match(workflowSource, /name: repwise-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(workflowSource, /artifact_name: repwise-pages-\$\{\{ github\.run_attempt \}\}/);
  assert.match(workflowSource, /wait-for-pages-artifact\.cjs/);
  assert.match(workflowSource, /node scripts\/wait-for-pages-artifact\.cjs/);
  assert.match(artifactWaitSource, /actions\/runs\/\$\{runId\}\/artifacts/);
  assert.match(artifactWaitSource, /item\.name === expectedName/);
  assert.match(artifactWaitSource, /const attempts = 30/);
});

check('update notification and launch/resume checks are present', () => {
  assert.match(updateSource, /Update available/);
  assert.match(updateSource, /Update REPWISE/);
  assert.match(updateSource, /Review/);
  assert.match(updateSource, /REPWISE_UPDATE_PROGRESS/);
  assert.match(fs.readFileSync(path.join(root,'update-ui.css'),'utf8'), /#rw-pwa-update-layer\[hidden\]/);
  assert.match(indexSource, /rel="icon" type="image\/svg\+xml" href="repwise-logo\.svg"/);
  assert.match(updateSource, /registration\.update\(\)/);
  assert.match(updateSource, /visibilitychange/);
  assert.match(updateSource, /pageshow/);
  assert.match(updateSource, /addEventListener\('online'/);
});

check('update metadata never clears or rewrites the existing workout record', () => {
  assert.match(updateSource, /repwise\.update\.installed/);
  assert.match(updateSource, /releases\.defer/);
  assert.doesNotMatch(updateSource, /localStorage\.(?:clear|removeItem)\s*\(/);
  assert.match(indexSource, /localStorage\.setItem\('wl',JSON\.stringify\(d\)\)/);
  assert.match(indexSource, /activeWorkout/);
});

check('worker waits for explicit approval and checks every scoped client', () => {
  assert.match(swSource, /REPWISE_ACTIVATE_UPDATE/);
  assert.match(swSource, /REPWISE_UPDATE_SAFETY_CHECK/);
  assert.match(swSource, /startsWith\(APP_SCOPE\.pathname\)/);
  assert.doesNotMatch(swSource, /skipWaiting\(\);\}\)\(\)\)\)\);/);
});

(async () => {
  const worker = createWorker({ cacheNames: ['repwise-staging-v62', 'repwise-v24', 'unrelated-cache'] });
  await invokeWaitUntil(worker.listeners.install[0]);
  check('install fills a separate complete cache without activating early', () => {
    assert.equal(worker.skipped, 0);
    assert.ok(worker.stores.has('repwise-staging-v95'));
    assert.equal(worker.stores.get('repwise-staging-v95').size, requiredAssets.length);
  });
  await invokeWaitUntil(worker.listeners.activate[0]);
  check('activation claims pages and removes only old REPWISE caches', () => {
    assert.equal(worker.claimed, 1);
    assert.deepEqual(worker.deleted, ['repwise-staging-v62']);
    assert.ok(worker.stores.has('repwise-v24'));
    assert.ok(worker.stores.has('unrelated-cache'));
  });

  const failed = createWorker({ failInstall: true, cacheNames: ['repwise-staging-v62', 'repwise-v24'] });
  await assert.rejects(invokeWaitUntil(failed.listeners.install[0]), /network unavailable/);
  check('failed precache deletes only the incomplete new cache', () => {
    assert.deepEqual(failed.deleted, ['repwise-staging-v95']);
    assert.ok(failed.stores.has('repwise-staging-v62'));
    assert.ok(failed.stores.has('repwise-v24'));
    assert.equal(failed.skipped, 0);
  });

  const safe = mockClient('https://repwise.test/repwisev4/staging/', true);
  const outOfScope = mockClient('https://repwise.test/repwisev4/', false);
  const approved = createWorker({ clients: [safe, outOfScope] });
  const replyPort = { messages: [], postMessage(message) { this.messages.push(message); } };
  const approvalTask = invokeWaitUntil(approved.listeners.message[0], {
    data: { type: 'REPWISE_ACTIVATE_UPDATE' }, ports: [replyPort]
  });
  await approvalTask;
  const approval = replyPort.messages[0];
  check('safe scoped clients permit an update and unrelated pages are ignored', () => {
    assert.equal(approval.ok, true);
    assert.equal(approved.skipped, 1);
    assert.deepEqual(outOfScope.messages, []);
  });

  const unsafe = mockClient('https://repwise.test/repwisev4/staging/', false);
  const blocked = createWorker({ clients: [unsafe] });
  const blockedReplyPort = { messages: [], postMessage(message) { this.messages.push(message); } };
  const blockedTask = invokeWaitUntil(blocked.listeners.message[0], {
    data: { type: 'REPWISE_ACTIVATE_UPDATE' }, ports: [blockedReplyPort]
  });
  await blockedTask;
  const blockedResponse = blockedReplyPort.messages[0];
  check('active or unsaved clients block activation', () => {
    assert.equal(blockedResponse.ok, false);
    assert.equal(blocked.skipped, 0);
    assert.ok(unsafe.messages.includes('REPWISE_CANCEL_UPDATE_HOLD'));
  });

  console.log(`PWA update checks: ${passed}/10 passed`);
})().catch(error => { console.error(`PWA update test harness error: ${error.stack || error}`); process.exitCode = 1; });
