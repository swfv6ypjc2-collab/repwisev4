const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8');
const js=read('interactions.js'),css=read('glass.css'),mobile=read('mobile.js'),app=read('enhancements.js');
const listeners={},windowListeners={},timers=new Map();let id=0;
class Element{
 constructor(){this.dataset={};this.handlers={};this.style={setProperty(){}};this.classList={add:n=>this[n]=true,remove:n=>delete this[n]};}
 setAttribute(k,v){this[k]=v;} addEventListener(k,f){this.handlers[k]=f;}
 setPointerCapture(){} remove(){this.removed=true;}
}
const body={appendChild(el){this.last=el;}};
const document={body,createElement:()=>new Element(),addEventListener:(k,f)=>listeners[k]=f,getElementById:()=>null};
const window={matchMedia:()=>({matches:false}),addEventListener:(k,f)=>windowListeners[k]=f};
vm.runInNewContext(js,{document,window,performance,clearTimeout:id=>timers.delete(id),setTimeout:(f,ms)=>{timers.set(++id,{f,ms});return id;}});
window.REPWISE_TOAST('Finish your workout first.');
let toast=body.last;
assert.equal(toast.role,'status');assert.equal(toast.textContent,'Finish your workout first.');
assert.ok([...timers.values()].some(t=>t.ms===2600));
toast.handlers.pointerdown({button:0,clientY:70,pointerId:1});
toast.handlers.pointermove({clientY:120,pointerId:1});
assert.equal(toast.dataset.closing,undefined,'downward movement does not dismiss');
toast.handlers.pointerup({pointerId:1});
assert.equal(toast.dataset.closing,undefined);
toast.handlers.pointerdown({button:0,clientY:70,pointerId:2});
toast.handlers.pointermove({clientY:20,pointerId:2});
toast.handlers.pointerup({pointerId:2});
assert.equal(toast.dataset.closing,'true');
for(const t of [...timers.values()])t.f();
assert.equal(toast.removed,true);
assert.ok(app.includes('RW_INTERACTIONS?.configure')&&app.includes('beforeRender(gestureKey,tab)'));
assert.ok(!app.includes('let rxTouchStart=null'));
assert.ok(mobile.includes('tabDrag')&&mobile.includes('pointercancel')&&mobile.includes('destination.click()'));
assert.ok(css.includes('rw-swipe-preview')&&css.includes('prefers-reduced-motion'));
assert.ok(read('sw.js').includes("'interactions.js'"));
assert.ok(read('index.html').includes('src="interactions.js"'));
console.log('PASS transient glass notices, swipe dismissal, navigation integration, drag handlers and offline assets');
