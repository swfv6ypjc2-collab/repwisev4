const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('enhancements.js','utf8');
const a=source.indexOf('let rxRecoveryCache='),b=source.indexOf('recovery=rxRecovery;',a);
assert.ok(a>=0&&b>a);
let calls=0,now=60000;
const ctx={d:{past:[]},M:['Chest','Back'],repwiseSaveRevision:0,Date:{now:()=>now},
 svGroups:()=>['Chest','Back'],rxAttributionContext:()=>({}),rxRecoveryForMuscle:m=>({m,serial:++calls})};
vm.createContext(ctx);vm.runInContext(source.slice(a,b),ctx);
const get=()=>vm.runInContext('rxRecovery()',ctx);
const first=get();assert.equal(calls,2);
const second=get();assert.equal(calls,2);assert.notEqual(first,second);
second.reverse();assert.equal(get()[0].m,'Chest');
ctx.repwiseSaveRevision++;get();assert.equal(calls,4,'saved edits invalidate');
ctx.d.past=[];get();assert.equal(calls,6,'replacement invalidates');
now+=60000;get();assert.equal(calls,8,'time invalidates');
console.log('RECOVERY_CACHE passed 6');