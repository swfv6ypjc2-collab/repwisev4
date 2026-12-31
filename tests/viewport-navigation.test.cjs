const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const listeners = {}, classes = new Set(), frames = [];
const classList = { toggle(name, value) { value ? classes.add(name) : classes.delete(name); } };
const scroller = { scrollTop: 0, scrollHeight: 2000, clientHeight: 800,
  addEventListener(name, fn) { listeners['scroll:' + name] = fn; } };
const nav = { classList, addEventListener(name, fn) { listeners['nav:' + name] = fn; } };
const root = { classList, dataset: {}, style: { setProperty() {}, removeProperty() {} } };
const document = { documentElement: root, getElementById(id) { return id === 'v' ? scroller : id === 'n' ? nav : null; },
  querySelector() { return null; }, addEventListener() {} };
const window = { addEventListener() {}, matchMedia() { return { matches: false }; } };
vm.runInNewContext(read('mobile.js'), { window, document, navigator: {}, MutationObserver: class { observe() {} },
  requestAnimationFrame(fn) { frames.push(fn); return frames.length; }, setTimeout() {} });
function scroll(y) { scroller.scrollTop = y; listeners['scroll:scroll'](); while (frames.length) frames.shift()(); }
const compact = () => classes.has('rx-nav-compact');
assert.equal(compact(), false, 'expanded initially');
scroll(10); assert.equal(compact(), false, 'ignore small downward motion');
scroll(40); assert.equal(compact(), true, 'compact on intentional down scroll');
scroll(37); assert.equal(compact(), true, 'ignore small upward motion');
scroll(27); assert.equal(compact(), false, 'expand promptly on upward scroll');
scroll(60); assert.equal(compact(), true);
listeners['nav:focusin'](); assert.equal(compact(), false, 'focus expands navigation');
scroll(100); assert.equal(compact(), true);
scroll(-20); assert.equal(compact(), false, 'top and rubber-band bounce expand');
scroll(5000); scroll(1198); assert.equal(compact(), true, 'clamp overscroll at end');
const css = read('mobile.css'), html = read('index.html'), manifest = JSON.parse(read('manifest.json'));
assert.match(css, /position: fixed; inset: 0; width: auto; height: auto/);
assert.match(css, /--rw-nav-bottom: max\(8px, env\(safe-area-inset-bottom, 0px\)\)/);
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(html, /viewport-fit=cover/);
assert.doesNotMatch(html, /content=["']black-translucent/);
assert.equal(manifest.display, 'standalone');
console.log('PASS viewport and adaptive navigation regression checks');
