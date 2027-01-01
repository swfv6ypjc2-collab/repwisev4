const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('viewport-diagnostics.js', 'utf8');
function makeContext(pathname) {
  const elements = new Map(), classes = new Set();
  function element(tag) {
    return { tag, style: { setProperty(k,v){this[k]=v;}, removeProperty(k){delete this[k];} }, children: [], addEventListener(name, fn) { this[name] = fn; },
      append(...items) { this.children.push(...items); for (const item of items) if (item.id) elements.set(item.id, item); },
      remove() { if (this.id) elements.delete(this.id); },
      getBoundingClientRect() { return { height: 844, top: 0, bottom: 844 }; } };
  }
  const html = element('html'), body = element('body'), head = element('head');
  html.clientHeight = 844;
  html.classList = { toggle(name, on) { on ? classes.add(name) : classes.delete(name); } };
  elements.set('app-stage', element('stage')); elements.set('v', element('main'));
  const document = { documentElement: html, body, head, baseURI: 'https://example.test/staging/',
    createElement: element, getElementById(id) { return elements.get(id); },
    querySelector(selector) { return selector.includes('manifest') ? { href: 'https://example.test/staging/manifest.json' } : { content: 'test' }; } };
  const window = { location: { pathname }, innerHeight: 844, outerHeight: 844,
    visualViewport: { height: 844, offsetTop: 0 }, matchMedia() { return { matches: true }; } };
  const navigator = { standalone: true, serviceWorker: { controller: { scriptURL: 'https://example.test/staging/sw.js' },
    async getRegistration() { return { scope: 'https://example.test/staging/', active: { state: 'activated', scriptURL: 'https://example.test/staging/sw.js' } }; } } };
  const context = { window, document, navigator, screen: { height: 844, availHeight: 844 }, URL,
    getComputedStyle() { return { paddingTop: '47px', paddingBottom: '34px' }; },
    async fetch() { return { ok: true, async json() { return { display: 'standalone', scope: './' }; } }; } };
  vm.runInNewContext(source, context);
  return { window, elements, classes, head, body };
}
assert.equal(makeContext('/repwisev4/').window.repwiseViewportDiagnostics, undefined, 'production stays inactive');
const { window, elements, classes, head, body } = makeContext('/repwisev4/staging/');
const api = window.repwiseViewportDiagnostics, rows = Object.fromEntries(api.measure());
assert.equal(rows['screen.height'], '844 px');
assert.equal(rows['window.outerHeight'], '844 px');
assert.equal(rows['visualViewport.offsetTop'], '0.0 px');
assert.equal(rows['Safe area bottom'], '34px');
assert.equal(rows['navigator.standalone'], 'true');
api.setColors(true);
assert.ok(classes.has('rw-viewport-colors'));
assert.ok(head.children[0].textContent.includes('#ff1744'));
body.children.at(-1).children[1].click(); // Next layer
assert.ok(body.children.at(-1).children[0].textContent.includes('(html)'));
api.setColors(false);
assert.ok(!classes.has('rw-viewport-colors'));
assert.ok(!elements.has('rw-viewport-color-tools'));
api.audit().then(result => {
  const audit = Object.fromEntries(result);
  assert.equal(audit['Manifest display'], 'standalone');
  assert.equal(audit['Worker state'], 'activated');
  console.log('PASS staging-only viewport measurements, layer controls and worker/manifest audit');
}).catch(error => { console.error(error); process.exitCode = 1; });
