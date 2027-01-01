const assert = require('node:assert/strict');
const fs = require('node:fs');
const catalog = require('../exercise-catalog.js');
const anatomy = require('../anatomy-registry.json');
const ids = new Set(anatomy.muscles.map(m=>m.id));
assert.equal(ids.size,33);
assert.equal(new Set(catalog.records.map(x=>x.id)).size,catalog.records.length);
assert.equal(new Set(catalog.records.map(x=>x.name.toLowerCase())).size,catalog.records.length);
assert.ok(catalog.records.length>=190);
const baseline=require('../scripts/catalog-id-baseline.json');
assert.equal(baseline.length,195);
for(const x of baseline)assert.equal(catalog.byId.get(x.id)?.name,x.name,'preserve '+x.id);
const bar=catalog.find('Barbell Bench Press'), dumbbell=catalog.find('Incline Dumbbell Press');
assert.ok(bar&&dumbbell);
assert.notEqual(bar.id,dumbbell.id);
assert.equal(bar.equipment,'Barbell');
assert.equal(dumbbell.equipment,'Dumbbell');
for(const x of catalog.records){
  assert.ok(x.id.startsWith('exercise.'));
  assert.ok(x.mapping.contributions.some(c=>c.role==='primary'));
  for(const c of x.mapping.contributions){
    assert.ok(catalog.groupNames[c.groupId],x.name+' unknown group');
    assert.ok(c.weight>0&&c.weight<=1);
    for(const id of c.anatomyCandidates)assert.ok(ids.has(id),id);
  }
  for(const h of x.mapping.headTargets)assert.ok(ids.has(h.muscleId));
  assert.ok(Array.isArray(x.mapping.stabilizers));
  for(const s of x.mapping.stabilizers){
    assert.ok(catalog.groupNames[s.groupId],x.name+' unknown stabilizer');
    assert.equal(s.weight,null);assert.equal(s.role,'stabilizing');
    assert.ok(!x.mapping.contributions.some(c=>c.groupId===s.groupId));
  }
  assert.ok(x.mapping.reviewNote&&x.mapping.references.length);
  assert.ok(['beginner','intermediate','advanced','unspecified'].includes(x.difficulty));
  assert.ok(['bilateral','unilateral','unspecified'].includes(x.laterality));
}
assert.ok(catalog.find('Cable Lateral Raise').mapping.headTargets.some(x=>x.muscleId==='muscle.delt_lateral'));
assert.equal(catalog.find('Barbell Bench Press').mapping.headAvailability,'qualitative estimate');
assert.ok(catalog.find('Barbell Bench Press').mapping.headTargets.some(x=>x.muscleId==='muscle.chest_mid'));
assert.ok(catalog.find('Shoulder Press').mapping.headTargets.some(x=>x.muscleId==='muscle.delt_anterior'));
const primary=n=>catalog.groupNames[catalog.find(n).mapping.contributions[0].groupId];
assert.equal(primary('Leg Press Calf Raise'),'Calves');
assert.equal(primary('Tibialis Wall Raise'),'Tibialis anterior');
assert.equal(primary('Step Up Glute Bias'),'Glutes');
assert.equal(primary('Romanian Deadlift'),'Hamstrings');
assert.ok(catalog.find('Overhead Dumbbell Triceps Extension').mapping.headTargets.some(x=>x.muscleId==='muscle.triceps_long'));
assert.ok(catalog.find('Barbell Back Squat').mapping.stabilizers.some(x=>x.groupId==='group.abs'));
const index=fs.readFileSync('index.html','utf8'), sw=fs.readFileSync('sw.js','utf8');
assert.ok(index.includes('src="exercise-catalog.js"'));
assert.ok(sw.includes("'exercise-catalog.js'"));
console.log('PASS catalog IDs, variations, equipment, mappings, anatomy references and offline asset');
