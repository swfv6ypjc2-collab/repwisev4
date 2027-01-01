// Seeded property cases. Each case generates new records and checks an independent invariant.
const assert=require('node:assert/strict');
const A=require('../activity-types.js'),W=require('../week-tracker.js'),R=require('../session-report.js');
const C=require('../exercise-catalog.js'),H=require('../head-targeting.js'),B=require('../data-backup.js');
const seed=Number(process.env.REPWISE_SEED||872341)>>>0;let state=seed||1;
function rand(n){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%n;}
const total=Number(process.env.REPWISE_CASES||25000),families={timer:0,week:0,volume:0,heads:0,backup:0};
const start=performance.now(),names=['Incline Dumbbell Press','Barbell Bench Press','Shoulder Press','Cable Lateral Raise','Romanian Deadlift','Seated Calf Raise','Dumbbell Curl'];
const records=names.map(n=>C.find(n)).filter(Boolean);
for(let i=0;i<total;i++){
 try{
  switch(i%5){
   case 0:{
    const t=100000+rand(10000000),a=rand(100000),gap=rand(1000000),b=rand(100000);
    let timer=A.transition(null,'start',t);timer=A.transition(timer,'pause',t+a);
    assert.equal(A.elapsed(JSON.parse(JSON.stringify(timer)),t+a+gap),a);
    timer=A.transition(timer,'resume',t+a+gap);
    assert.equal(A.transition(timer,'finish',t+a+gap+b).elapsedMs,a+b);families.timer++;break;
   }
   case 1:{
    const monday=new Date(2026,0,5+7*rand(104),12),today=rand(7);
    const routine={id:1,days:[{n:'A',rwDayId:'a'},{n:'B',rwDayId:'b'}],week:Array.from({length:7},()=>rand(3)-1)};
    const now=new Date(monday);now.setDate(now.getDate()+today);
    const events=Array.from({length:rand(12)},(_,j)=>{const day=rand(7),date=new Date(monday);date.setDate(date.getDate()+day);return {day,id:String(j),date:date.toISOString(),routineId:1+rand(2),routineDayId:rand(2)?'a':'b'};});
    const result=W.build(routine,events,now);
    for(let d=0;d<7;d++){
     const actual=events.filter(e=>e.day===d&&d<=today),slot=routine.week[d];
     const scheduled=slot>=0&&actual.some(e=>e.routineId===1&&e.routineDayId===(slot?'b':'a'));
     assert.equal(result.slots[d].state,scheduled?'scheduled':actual.length?'other':slot>=0?'pending':'rest');
    }families.week++;break;
   }
   case 2:{
    const unit=rand(2)?'kg':'lb',weight=1+rand(200),reps=1+rand(30),n=1+rand(12);
    const sets=Array.from({length:n},()=>({ex:'Bench Press',wt:weight,reps,unit}));
    sets.push({ex:'Plank',durationSeconds:30+rand(300)},{ex:'Bench Press',wt:999,reps:99,w:true});
    const r=R.summarize({sets}),expected=n*weight*reps*(unit==='lb'?.45359237:1);
    assert.equal(r.completed,n);assert.ok(Math.abs(r.volumeKg-expected)<1e-6);families.volume++;break;
   }
   case 3:{
    const selected=records[rand(records.length)],head=['chest_upper','chest_mid','chest_lower','delt_anterior','delt_lateral','delt_posterior'][rand(6)];
    const count=1+rand(8),date=new Date(2026,rand(12),1+rand(27),12).toISOString();
    const sets=Array.from({length:count},()=>({exerciseId:selected.id}));sets.push({exerciseId:selected.id,w:true});
    const result=H.summarize({catalog:C,workouts:[{id:'w',date,sets}],group:'test',heads:[{id:head}]});
    const expected=selected.mapping.headTargets.some(t=>t.muscleId==='muscle.'+head)?count:0;
    assert.equal(result.rows[0].sets,expected);assert.equal(result.rows[0].sessions,expected?1:0);
    assert.equal(H.summarize({catalog:C,workouts:[{id:'w',date,sets}],heads:[{id:head}],from:Date.parse(date)+1}).rows[0].sets,0);
    families.heads++;break;
   }
   case 4:{
    const backup={past:[{id:'w'+i,sets:Array.from({length:rand(8)},()=>({reps:rand(20)}))}],routines:[{id:1,days:[],week:Array(7).fill(-1)}]};
    assert.equal(B.validate(JSON.parse(JSON.stringify(backup))).past[0].id,'w'+i);
    assert.throws(()=>B.validate({...backup,now:{id:'active'}}));
    assert.throws(()=>B.validate(JSON.parse('{"past":[],"__proto__":{}}')));families.backup++;break;
   }
  }
 }catch(e){console.error('CASE_FAILURE',JSON.stringify({seed,iteration:i,state,families}));throw e;}
}
console.log('QUALITY_SIMULATION '+JSON.stringify({seed,cases:total,families,elapsedMs:Math.round(performance.now()-start),rssMiB:Math.round(process.memoryUsage().rss/1048576)}));
