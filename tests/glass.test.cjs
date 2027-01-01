const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const html=read('index.html'),css=read('glass.css'),js=read('glass.js'),sw=read('sw.js');
const start=html.indexOf('const rwSystemAppearance='),end=html.indexOf('const save=',start);
assert.ok(start>0&&end>start);
function scenario(theme,initial){
 let changed;const media={matches:initial,addEventListener(type,fn){changed=fn;}};
 const root={dataset:{}},meta={};const ctx={d:{theme},isDark:true,window:{matchMedia:()=>media,addEventListener(){}},document:{documentElement:root,querySelector:()=>meta,addEventListener(){}}};
 vm.createContext(ctx);vm.runInContext(html.slice(start,end),ctx);
 return {root,meta,change(value){media.matches=value;changed();},apply(value){ctx.d.theme=value;vm.runInContext('rwApplyAppearance(d.theme)',ctx);}};
}
const system=scenario(undefined,true);assert.equal(system.root.dataset.theme,'dark');
system.change(false);assert.equal(system.root.dataset.theme,'light');assert.equal(system.meta.content,'#F4F4F7');
system.apply('dark');system.change(false);assert.equal(system.root.dataset.theme,'dark');
system.apply('system');assert.equal(system.root.dataset.theme,'light');system.change(true);assert.equal(system.root.dataset.theme,'dark');
const explicit=scenario('light',true);assert.equal(explicit.root.dataset.theme,'light');explicit.change(true);assert.equal(explicit.root.dataset.theme,'light');
for(const feature of ['prefers-reduced-transparency: reduce','prefers-contrast: more','forced-colors: active','-webkit-backdrop-filter','backdrop-filter'])assert.ok(css.includes(feature),feature);
assert.match(css,/blur\(12px\) saturate\(1.45\)/);
assert.match(js,/elementsFromPoint/);
assert.ok(sw.includes("'glass.css'")&&sw.includes("'glass.js'"));
assert.ok(html.indexOf('src="rest-overlay.js"')<html.indexOf('src="glass.js"'));
assert.match(read('upgrade.js'),/theme\|\$\{mode\}/);
console.log('PASS system appearance changes, explicit preferences, glass accessibility fallbacks and cache coverage');