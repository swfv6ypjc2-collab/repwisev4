/* Reproducible generated scenarios. One iteration is one independently generated case. */
const A=require('../activity-types.js'),R=require('../session-report.js'),W=require('../week-tracker.js');
const seed=Number(process.env.REPWISE_SEED||872341)>>>0;let state=seed||1,passed=0,failed=0;
function rand(n){state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%n;}
function check(ok,label,i){if(!ok){failed++;throw Error(label+' case '+i+' seed '+seed);} }
const count=Number(process.env.REPWISE_CASES||1000000),start=performance.now(),families={timer:0,cardio:0,mixed:0,comparison:0,weekly:0};
const close=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(b));
for(let i=0;i<count;i++){
 const family=i%5;
 if(family===0){
  const base=1+rand(1e9),first=rand(3600000),gap=rand(86400000),last=rand(3600000);
  let t=A.transition(null,'start',base);t=A.transition(t,'pause',base+first);
  const saved=JSON.parse(JSON.stringify(t));check(A.elapsed(saved,base+first+gap)===first,'paused elapsed',i);
  t=A.transition(saved,'resume',base+first+gap);check(A.elapsed(t,base+first+gap+last)===first+last,'resumed elapsed',i);
  check(A.transition(t,'finish',base+first+gap+last).elapsedMs===first+last,'finish',i);families.timer++;
 }else if(family===1){
  const unit=rand(2)?'mi':'km',d=(1+rand(20000))/1000,t=1+rand(12000),factor=unit==='mi'?1.609344:1;
  const set={ex:rand(2)?'Treadmill Run':'Stationary Bike',durationSeconds:t,distance:d,distanceUnit:unit};
  const a=A.aggregate([{date:'2026-12-31T12:00:00',sets:[set]}]),derived=A.derived(set);
  check(close(a.distanceKm,d*factor)&&a.duration===t,'distance and time',i);
  check(close(derived.speed,d*3600/t)&&close(derived.paceSeconds,t/d),'derived',i);
  set.distance=d*2;check(close(A.aggregate([{date:'2026-12-31',sets:[set]}]).distanceKm,2*d*factor),'edit',i);
  families.cardio++;
 }else if(family===2){
  const wt=1+rand(200),reps=1+rand(30),n=1+rand(8),unit=rand(2)?'lb':'kg';
  const sets=Array.from({length:n},()=>({ex:'Bench Press',wt,reps,unit,rir:rand(5)}));
  sets.push({ex:'Plank',durationSeconds:1+rand(300)},{ex:'Stair Climber',durationSeconds:60+rand(500),floors:rand(100)},{ex:'Bench Press',wt:999,reps:99,w:true,unit});
  const s=R.summarize({sets}),expected=n*wt*reps*(unit==='lb'?.45359237:1);
  check(s.completed===n&&s.activities===2&&s.reps===n*reps,'mixed counts',i);
  check(close(s.volumeKg,expected),'mixed volume',i);
  check(!A.isStrength(sets[n])&&!A.isStrength(sets[n+1]),'type isolation',i);families.mixed++;
 }else if(family===3){
  const w=1+rand(200),rep=1+rand(20),inc=1+rand(20),rid=1+rand(1000);
  const mk=(id,date,weight,routineId,ex='Bench Press')=>({id,date,routineId,routineDayId:'day',sets:[{ex,wt:weight,reps:rep,unit:'kg'}]});
  const old=mk('old','2026-12-01',w,rid),now=mk('now','2026-12-03',w+inc,rid),other=mk('other','2026-12-02',w+100,rid+1);
  const c=R.compare(now,[other,now,old]);check(c?.previous.id==='old'&&close(c.weightKg,inc)&&close(c.volumeKg,inc*rep),'comparison',i);
  check(R.records(now,[old]).some(x=>x.kind==='Weight record')&&!R.records(now,[old,other]).some(x=>x.kind==='Weight record'),'PR across all prior sessions',i);families.comparison++;
 }else{
  const monday=new Date(2026,11,28+7*rand(104),12),today=rand(7);
  const routine={id:1,days:[{n:'A',rwDayId:'a'},{n:'B',rwDayId:'b'}],week:Array.from({length:7},()=>rand(3)-1)};
  const now=new Date(monday);now.setDate(now.getDate()+today);
  const events=Array.from({length:rand(9)},(_,j)=>{const day=rand(7),id=rand(2)+1,kind=rand(2),date=new Date(monday);date.setDate(date.getDate()+day);return {day,id,kind,record:{id:String(j),date:date.toISOString(),routineId:id,routineDayId:kind?'b':'a'}};});
  const x=W.build(routine,events.map(e=>e.record),now);let completed=0,active=0;
  for(let day=0;day<7;day++){
   const actual=events.filter(e=>e.day===day&&day<=today),slot=routine.week[day];
   const scheduled=slot>=0&&actual.some(e=>e.id===1&&e.kind===slot);
   const state=scheduled?'scheduled':actual.length?'other':slot>=0?'pending':'rest';
   check(x.slots[day].state===state&&x.slots[day].actual.length===actual.length,'weekly day state',i);
   completed+=Number(scheduled);active+=Number(actual.length>0);
  }
  check(x.completed===completed&&x.activeDays===active,'weekly totals',i);
  families.weekly++;
 }
 passed++;
 if(process.env.REPWISE_PROGRESS_FILE&&passed%10000===0)require('fs').writeFileSync(process.env.REPWISE_PROGRESS_FILE,JSON.stringify({passed,failed,total:count,task:'Activity and routine generated cases'}));
}
console.log(JSON.stringify({seed,passed,failed,generatedCases:passed,families,elapsedMs:Math.round(performance.now()-start),rssMiB:Math.round(process.memoryUsage().rss/1048576)}));
