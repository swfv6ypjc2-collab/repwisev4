const test=require('node:test'),assert=require('node:assert/strict');
const match=require('../exercise-recognition.js'),catalog=require('../exercise-catalog.js');
test('normalizes common abbreviations and spelling without changing records',()=>{
 assert.equal(match.normalize('DB RDL'),'dumbbell romanian deadlift');
 const records=[{n:'Incline Dumbbell Press'},{n:'Flat Barbell Press'},{n:'Dumbbell Romanian Deadlift'}];
 assert.equal(match.suggest('DB RDL',records)[0].record.n,'Dumbbell Romanian Deadlift');
 assert.equal(match.suggest('Incline DB Press',records)[0].record.n,'Incline Dumbbell Press');
 assert.ok(match.suggest('Incline DB Press',records).every(x=>x.record.n.includes('Incline')&&x.record.n.includes('Dumbbell')));
 assert.deepEqual(match.suggest('zzzzzzzzzz',records),[]);
});
test('recognition remains a suggestion for ambiguous variations',()=>{
 const results=match.suggest('bench press',catalog.records);
 assert.ok(results.length>1);
 assert.ok(results.every(x=>x.record&&x.score<=1));
});
test('compound mappings and stable IDs retain meaningful multiple primary groups',()=>{
 for(const name of ['Barbell Back Squat','Romanian Deadlift']){
  const r=catalog.find(name);
  assert.ok(r.mapping.contributions.filter(x=>x.role==='primary').length>=2,name);
 }
});
