const assert=require('node:assert/strict'),A=require('../activity-types.js'),R=require('../session-report.js'),P=require('../performance.js');
let count=0;function test(name,fn){try{fn();count++;}catch(e){console.error('FAIL',name,e);process.exitCode=1;}}
const strength=(wt=50,reps=8,ex='Bench Press',unit='kg')=>({ex,wt,reps,unit,rir:2});
const workout=(id,date,sets,extra={})=>({id,date,sets,...extra});
test('catalog and custom classification',()=>{
 for(const n of ['Treadmill Run','Stair Climber','Rowing Machine','Stationary Bike'])assert.equal(A.classify(n),'cardio');
 assert.equal(A.classify('Plank'),'timed');assert.equal(A.classify('Hip Flexor Stretch'),'mobility');
 assert.equal(A.classify('Bench Press'),'strength');assert.equal(A.classify({n:'Custom movement',activityType:'timed'}),'timed');
});
test('relevant fields',()=>{
 assert(A.fields('Stair Climber').includes('floors'));assert(!A.fields('Stair Climber').includes('distance'));
 assert(A.fields('Rowing Machine').includes('strokes'));assert(!A.fields('Plank').includes('distance'));
 assert.deepEqual(A.fields('Bench Press'),[]);assert(A.fields('Treadmill Run').includes('incline'));
});
test('legacy metrics and conversion',()=>{
 assert.equal(A.metrics({cardioMinutes:30,cardioDistance:3,cardioDistanceUnit:'mi'}).duration,1800);
 const d=A.derived({durationSeconds:1800,distance:3,distanceUnit:'mi'});
 assert.equal(d.paceSeconds,600);assert.equal(d.speed,6);assert.equal(d.unit,'mi');
 assert.equal(A.derived({durationSeconds:60}),null);
});
test('timer pauses, resumes, background and serialization',()=>{
 let t=A.transition(null,'start',1000);t=A.transition(t,'pause',6000);
 assert.equal(A.elapsed(t,50000),5000);t=JSON.parse(JSON.stringify(t));t=A.transition(t,'resume',50000);
 assert.equal(A.elapsed(t,80000),35000);assert.equal(A.transition(t,'finish',80000).elapsedMs,35000);
});
test('mixed workout excludes cardio, timed and warmups from volume and strength',()=>{
 const w=workout('a','2026-12-30T12:00:00Z',[strength(),{...strength(),w:true},{ex:'Treadmill Run',cardioMinutes:20,cardioDistance:2,wt:100,reps:20},{ex:'Plank',durationSeconds:60}]);
 const s=R.summarize(w);assert.equal(s.completed,1);assert.equal(s.activities,2);assert.equal(s.volumeKg,400);assert.equal(s.reps,8);
 assert.equal(P.valid(w.sets[2]),false);assert.equal(P.valid(w.sets[3]),false);assert.equal(P.valid(w.sets[0]),true);
 assert.equal(A.aggregate([w]).duration,1200);
});
test('comparison uses shared exercises in same routine day and excludes future',()=>{
 const old=workout('old','2026-12-20T12:00:00Z',[strength(40,8),strength(100,5,'Squat')],{routineId:1,routineDayId:'a'});
 const now=workout('now','2026-12-30T12:00:00Z',[strength(50,8)],{routineId:1,routineDayId:'a'});
 const wrong=workout('wrong','2026-12-29T12:00:00Z',[strength(99)],{routineId:2,routineDayId:'a'});
 const c=R.compare(now,[wrong,old,now]);assert.equal(c.previous.id,'old');assert.equal(c.shared,1);assert.equal(c.volumeKg,80);assert.equal(c.weightKg,10);
 assert.equal(R.compare(now,[wrong]),null);
});
test('records use only earlier matching strength sets and normalize units',()=>{
 const old=workout('old','2026-12-20',[strength(100,8,'Bench Press','lb')]);
 const now=workout('now','2026-12-30',[strength(50,9)]);
 assert(R.records(now,[old]).some(x=>x.kind==='Weight record'));
 assert.equal(R.records(old,[now]).length,0);
});
test('session muscle roles and volume derive from only selected sets',()=>{
 const w=workout('a','2026-12-30',[strength(),{ex:'Treadmill Run',durationSeconds:1200},{ex:'Plank',durationSeconds:60}]);
 const m=R.muscles(w);assert.equal(m.get('chest').role,'primary');assert.equal(m.get('triceps').role,'secondary');
 assert.equal(m.get('abs').volumeKg,0);assert.equal(m.get('chest').volumeKg,400);
});
test('editing and deleting immediately change aggregates',()=>{
 const w=workout('a','2026-12-30',[{ex:'Treadmill Run',durationSeconds:600,distance:2,distanceUnit:'km'}]);
 assert.equal(A.aggregate([w]).distanceKm,2);w.sets[0].distance=3;assert.equal(A.aggregate([w]).distanceKm,3);
 w.sets=[];assert.equal(A.aggregate([w]).rows.length,0);
});
test('legacy unit fallback and mixed units',()=>{
 assert.equal(R.summarize(workout('a','2026-12-30',[{ex:'Bench Press',wt:100,reps:1}]),'lb').volumeKg,45.359237);
 assert.equal(A.aggregate([{date:'2026-12-30',sets:[{ex:'Treadmill Run',cardioDistance:1,cardioDistanceUnit:'mi'},{ex:'Treadmill Run',distance:1,distanceUnit:'km'}]}]).distanceKm,2.609344);
});
console.log(count+' activity and session report checks passed');
