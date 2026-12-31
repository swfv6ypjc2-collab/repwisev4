const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('upgrade.js', 'utf8');
const start = source.indexOf('function rwRestDurationRow(');
const end = source.indexOf('// Add the prototype', start);
assert.ok(start >= 0 && end > start);
function render(url) {
  const context = { URL, document: { baseURI: url }, rwHeader: () => '', isDark: true,
    units: 'kg', d: { auto: true }, rwResetArmed: false };
  return vm.runInNewContext(source.slice(start, end) + String.fromCharCode(10) + 'rwSettingsView()', context);
}
const staging = render('https://example.test/repwisev4/staging/');
const production = render('https://example.test/repwisev4/');
for (const [label, action] of [['Check for updates','checkRepwiseUpdate'],['PWA diagnostics','openRepwiseDiagnostics']]) {
  assert.ok(staging.includes('onclick="window.' + action + '?.()"'));
  assert.ok(staging.includes('>' + label + '</button>'));
  assert.ok(!production.includes('onclick="window.' + action + '?.()"'));
  let called = false;
  const handler = { [action]: () => { called = true; } };
  vm.runInNewContext('window.' + action + '?.()', { window: handler });
  assert.ok(called);
}
console.log('PASS staging Settings renders and wires both controls; production hides them');
