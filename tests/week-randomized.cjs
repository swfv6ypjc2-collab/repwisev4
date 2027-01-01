const assert=require('node:assert/strict'),w=require('../week-tracker.js');
let seed=Number(process.env.REPWISE_SEED||572981)>>>0;
const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
let passed=0,failed=0;const start=Date.now();
for(let i=0;i<50000;i++){
 try{
  const base=new Date(2024+rand(5),rand(12),1+rand(25),12),monday=new Date(base);monday.setDate(base.getDate()-(base.getDay()+6)%7);
  const routine={id:1,days:[{n:'A',rwDayId:'a'},{n:'B',rwDayId:'b'}],week:Array.from({length:7},()=>rand(3)-1)};
  const records=Array.from({length:rand(15)},(_,j)=>{const d=new Date(monday);d.setDate(d.getDate()+rand(11)-2);return {id:j,date:d.toISOString(),routineId:1+rand(2),routineDayId:rand(2)?'a':'b'};});
  const result=w.build(routine,records,base);
  let complete=0,active=0;
  for(let k=0;k<7;k++){
   const d=new Date(monday);d.setDate(d.getDate()+k);
   const actual=d>base?[]:records.filter(r=>new Date(r.date).toDateString()===d.toDateString());
   const plan=routine.days[routine.week[k]],match=!!plan&&actual.some(r=>r.routineId===1&&r.routineDayId===plan.rwDayId);
   const state=match?'scheduled':actual.length?'other':plan?'pending':'rest';
   assert.equal(result.slots[k].state,state);assert.equal(result.slots[k].actual.length,actual.length);
   complete+=Number(match);active+=Number(actual.length>0);
  }
  assert.equal(result.completed,complete);assert.equal(result.activeDays,active);passed++;
 }catch(e){failed++;if(failed<3)console.error(i,e.message);}
}
console.log(JSON.stringify({scenario:'random weekly dates and routines',iterations:passed+failed,passed,failed,elapsedMs:Date.now()-start}));if(failed)process.exitCode=1;