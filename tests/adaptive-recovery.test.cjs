const test=require('node:test');
const assert=require('node:assert/strict');
const {estimate,normalize,HOUR}=require('../adaptive-recovery.js');
const now=Date.UTC(2027,0,2,12);
const session=(hours,stimulus=3,rating=null)=>({time:now-hours*HOUR,sets:[{stimulus}],rating});
const run=(sessions,feedback=[])=>estimate({sessions,feedback,now,baseHours:48});

test('contributions sum to 100 with stable largest-remainder rounding',()=>{
 const rows=normalize([{name:'A',score:1},{name:'B',score:1},{name:'C',score:1},{name:'D',score:0}]);
 assert.deepEqual(rows.map(r=>r.percent),[34,33,33]);
 assert.equal(rows.reduce((n,r)=>n+r.percent,0),100);
 assert.deepEqual(normalize([{score:NaN},{score:-1}]),[]);
 assert.deepEqual(normalize([]),[]);
});
test('impact ranking follows score and preserves small contributors',()=>{
 const rows=normalize([{name:'Small',score:1},{name:'Large',score:48},{name:'Medium',score:26}]);
 assert.equal(rows[0].name,'Large');
 assert.equal(rows.reduce((n,r)=>n+r.percent,0),100);
});
test('missing, future and invalid sessions do not invent recovery',()=>{
 assert.equal(run([]).p,null);
 assert.equal(run([session(-1),{time:NaN,sets:[{stimulus:1}]}]).p,null);
 assert.equal(run([session(1,0)]).range,null);
});
test('elapsed time reduces load and multiple sessions accumulate',()=>{
 const recent=run([session(2)]),later=run([session(48)]),twice=run([session(2),session(2)]);
 assert.ok(later.p>recent.p);
 assert.ok(twice.p<recent.p);
 assert.ok(twice.range[1]>=recent.range[1]);
 assert.equal(run([session(1000)]).range[1],0);
});
test('feedback is time-aware, bounded and ignored without a prior exposure',()=>{
 const s=[session(12)],fresh={time:now,feeling:'fresh'},sore={time:now,feeling:'very'};
 assert.ok(run(s,[fresh]).multiplier<run(s,[sore]).multiplier);
 assert.equal(run(s,[{time:now-20*HOUR,feeling:'very'}]).multiplier,1);
 const many=Array.from({length:500},(_,i)=>({time:now-i*24*HOUR,feeling:'very'}));
 assert.ok(run(Array.from({length:500},(_,i)=>session(i*24+1)),many).multiplier<=1.3);
 assert.ok(run(s,[fresh,fresh]).multiplier===run(s,[fresh]).multiplier);
});
test('session readiness is a weaker signal only when a prior exposure exists',()=>{
 assert.equal(run([session(2,3,1)]).multiplier,1);
 assert.ok(run([session(2,3,1),session(24)]).multiplier>1);
 assert.ok(run([session(2,3,10),session(24)]).multiplier<1);
});
test('personalized language requires held-out improvement as well as repeated feedback',()=>{
 const sessions=[1,25,49,73,97].map(h=>session(h));
 const feedback=[0,24,48,72,96].map(h=>({time:now-h*HOUR,feeling:'slightly'}));
 assert.equal(run(sessions).confidence,'Learning');
 assert.equal(run(sessions,feedback.slice(0,2)).confidence,'Limited data');
 const result=run(sessions,feedback);
 assert.equal(result.calibration.heldOut,4);
 assert.equal(result.confidence,result.calibration.personalError<result.calibration.baselineError*.95?'Personalized from check-ins':'Limited data');
 assert.equal(run(sessions,feedback).range[1]%6,0);
});
test('backup validation accepts legacy and feedback data and rejects invalid feedback',()=>{
 const {validate}=require('../data-backup.js');
 const legacy={past:[],routines:[]};
 assert.equal(validate(legacy),legacy);
 const backup={...legacy,muscleRecoveryFeedback:[{muscle:'Chest',feeling:'fresh',date:new Date(now).toISOString()}]};
 assert.equal(validate(backup),backup);
 assert.throws(()=>validate({...legacy,muscleRecoveryFeedback:[{muscle:'Chest',feeling:'pain',date:'bad'}]}));
});
test('historical intensity references never use future or same-session performance',()=>{
 const {priorBests}=require('../adaptive-recovery.js');
 const rows=[{name:'Press',time:10,estimate:100},{name:'Press',time:20,estimate:120},{name:'Press',time:30,estimate:90}];
 const best=priorBests(rows);
 assert.equal(best('Press',10),0);assert.equal(best('Press',20),100);
 assert.equal(best('Press',31),120);assert.equal(best('Other',31),0);
 assert.ok(!('best' in rows[0]));
});
test('pain reports survive backup separately from soreness',()=>{
 const {validate}=require('../data-backup.js');
 const backup={past:[],musclePainReports:[{muscle:'Chest',kind:'injury',active:true,date:new Date(now).toISOString()}]};
 assert.equal(validate(backup),backup);
 assert.throws(()=>validate({...backup,musclePainReports:[{...backup.musclePainReports[0],kind:'fresh'}]}));
});
