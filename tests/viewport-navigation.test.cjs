const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const listeners = {}, classes = new Set(), frames = [];
const classList = { toggle(name, value) { value ? classes.add(name) : classes.delete(name); } };
const scroller = { scrollTop: 0, scrollHeight: 2000, clientHeight: 800,
  addEventListener(name, fn) { listeners['scroll:' + name] = fn; } };
const properties = {};
const nav = { querySelector() { return null; }, classList, style: { setProperty(name, value) { properties[name] = +value; } },
  addEventListener(name, fn) { listeners['nav:' + name] = fn; } };
const root = { classList, dataset: {}, style: { setProperty() {}, removeProperty() {} } };
const document = { documentElement: root, getElementById(id) { return id === 'v' ? scroller : id === 'n' ? nav : null; },
  querySelector() { return null; }, addEventListener() {} };
const window = { addEventListener(name,fn) { listeners['window:'+name]=fn; }, matchMedia() { return { matches: false }; } };
vm.runInNewContext(read('mobile.js'), { window, document, navigator: {}, MutationObserver: class { observe() {} },
  requestAnimationFrame(fn) { frames.push(fn); return frames.length; }, setTimeout() {} });
let time = 0;
function step() { time += 16; frames.shift()?.(time); }
function scroll(y) {
  scroller.scrollTop = y; listeners['scroll:scroll']();
  let limit = 100;
  while (frames.length && limit-- > 0) step();
  assert.ok(limit > 0, 'animation settles');
}
const progress = () => properties['--rw-nav-progress'];
const near = value => assert.ok(Math.abs(progress() - value) < 1e-9, `expected ${value}, got ${progress()}`);
near(1);
scroller.scrollTop = 14; listeners['scroll:scroll'](); step();
assert.ok(properties['--rw-nav-progress'] < 1 && properties['--rw-nav-progress'] > .9, 'smooth first frame');
while (frames.length) step();
near(.9);
scroll(14); near(.9); // even a small movement changes the size
scroll(70); near(.5);
scroll(70); near(.5); // no motion retains the intermediate size
scroll(56); near(.6); // reversal starts immediately
scroll(196); near(0);
scroll(182); near(.1);
listeners['nav:focusin']({target:{matches:()=>true}}); near(1);
scroll(-20); near(1);
scroll(5000); near(0);
scroll(1198); near(2 / 140); // clamp rubber-band overscroll
scroll(0); near(1);
const css = read('mobile.css'), html = read('index.html'), manifest = JSON.parse(read('manifest.json'));
assert.match(css, /position: relative; inset: auto; width: 100%; height: 100vh; height: 100dvh/);
assert.match(css, /html, body \{ width: 100%; height: auto; min-height: 100%; margin: 0; overflow: visible/);
assert.match(css, /position: fixed;\s+inset: auto auto var\(--rw-nav-bottom\) 50%/);
assert.match(css, /28px \* var\(--rw-nav-progress\)/);
assert.doesNotMatch(css, /rx-nav-compact/);
assert.match(css, /--rw-nav-bottom: max\(8px, env\(safe-area-inset-bottom, 0px\)\)/);
assert.match(css, /prefers-reduced-motion: reduce/);
assert.match(html, /viewport-fit=cover/);
assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/);
assert.match(html, /<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">/);
assert.match(css, /html\.rx-standalone, html\.rx-standalone body \{ height: 100vh; min-height: 100vh; \}/);
assert.match(css, /html\.rx-standalone #app-stage \{ height: 100vh; \}/);
assert.equal(manifest.display, 'standalone');
console.log('PASS viewport and adaptive navigation regression checks');
