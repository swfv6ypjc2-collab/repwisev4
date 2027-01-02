const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const s=fs.readFileSync('enhancements.js','utf8');
function part(a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i);return s.slice(i,j);}
const now=Date.UTC(2027,0,2,12),meta={catalogRecord:true,id:'press'},weights=[{m:'Shoulders',w:1,role:'primary'}];
const ctx={rwWt:s=>+s.wt||0,Date:class extends Date{static now(){return now}},Math,Map,RA:{isStrength:s=>!s.activityType||s.activityType==='strength'},rxMuscleBase:{Shoulders:42},
 rxAttributionContext:()=>context,d:{past:[]}};
const context={best:new Map(),getMeta:name=>({meta:{...meta,id:name},weights})};
vm.createContext(ctx);vm.runInContext(part('function rxStimulus(','const rxGroupKeys=')+part('function rxRecoveryForMuscle(','let rxRecoveryCache=')+part('function rxRecoveryImpactRows(','rxMuscleDetail=function(m)'),ctx);
const w=(hours,sets)=>({date:new Date(now-hours*3600000).toISOString(),sets});
const set=(ex,extra={})=>({ex,reps:8,rir:2,wt:0,...extra});
ctx.d.past=[w(72,[set('Old Press')]),w(1,[set('Recent Press'),set('Recent Press'),set('Warm Up',{w:true})])];
let rows=vm.runInContext("rxRecoveryImpactRows('Shoulders',rxRecoveryForMuscle('Shoulders',rxAttributionContext()),rxAttributionContext())",ctx);
assert.equal(rows.length,2);assert.equal(rows[0].name,'Recent Press');assert.equal(rows[0].sets,2);assert.equal(rows[0].relative,100);assert.ok(rows[1].relative<100);
ctx.d.past=[w(1,[set('Recent Press'),set('Recent Press')])];
rows=vm.runInContext("rxRecoveryImpactRows('Shoulders',rxRecoveryForMuscle('Shoulders',rxAttributionContext()),rxAttributionContext())",ctx);
const fatigue=vm.runInContext("rxRecoveryForMuscle('Shoulders',rxAttributionContext()).fatigue",ctx);
assert.ok(Math.abs(rows[0].score-fatigue)<1e-10);
console.log('RECOVERY_IMPACT passed 6');
