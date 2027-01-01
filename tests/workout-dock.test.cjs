const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('enhancements.js','utf8');
const start=source.indexOf('function rwWorkoutDockSummary('),end=source.indexOf('function rwWorkoutDock(host)',start);
assert.ok(start>=0&&end>start);
const ctx={};vm.runInNewContext(source.slice(start,end),ctx);
const workout={name:'Push A',routineId:4,ex:[{n:'Bench',sets:[{ok:true},{ok:false},{w:true,ok:false}]},{n:'Press',sets:[{ok:false}]}]};
const history=[{name:'Push A',routineId:4,mins:30,sets:Array.from({length:10},()=>({ex:'Bench'}))},
 {name:'Other',mins:100,sets:[{ex:'Squat'}]}];
for(let n=0;n<3;n++){
 const result=ctx.rwWorkoutDockSummary(workout,Array(n).fill(history[0]),3*60000,1000000);
 assert.equal(result.remaining,2);assert.equal(result.samples,n);assert.equal(result.finish,null);
}
const enough=Array(3).fill(history[0]);
const result=ctx.rwWorkoutDockSummary(workout,enough,3*60000,1000000);
assert.equal(result.remaining,2);assert.equal(result.samples,3);assert.equal(result.finish,1000000+6*60000);
const later=ctx.rwWorkoutDockSummary(workout,enough,4*60000,1060000);
assert.equal(later.finish,result.finish,'finish stays stable between completed sets');
assert.equal(ctx.rwWorkoutDockSummary(workout,[],0,0).finish,null);
workout.ex[0].sets[1].ok=true;workout.ex[1].sets[0].ok=true;
assert.equal(ctx.rwWorkoutDockSummary(workout,history,0,0).remaining,0);
assert.equal(ctx.rwWorkoutDockSummary(workout,history,0,0).finish,null);
const mixed=[
 {name:'Push A',routineId:99,mins:90,sets:[{ex:'Bench'}]},
 {name:'Push B',routineId:4,mins:90,sets:[{ex:'Bench'}]},
 {name:'Push A',routineId:4,mins:30,sets:Array.from({length:10},()=>({ex:'Bench'}))}
];
workout.ex[0].sets[1].ok=false;
assert.equal(ctx.rwWorkoutDockSummary(workout,mixed,0,0).samples,1,'only the same routine and workout qualify');
assert.equal(ctx.rwWorkoutDockSummary(workout,mixed.slice(0,2),0,0).finish,null,'similar workouts do not qualify');
console.log('PASS workout dock set counts, historical finish estimate and unavailable data');
