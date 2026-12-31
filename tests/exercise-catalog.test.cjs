const assert = require('node:assert/strict');
const fs = require('node:fs');
const catalog = require('../exercise-catalog.js');
const anatomy = require('../anatomy-registry.json');
const ids = new Set(anatomy.muscles.map(m=>m.id));
assert.equal(ids.size,33);
assert.equal(new Set(catalog.records.map(x=>x.id)).size,catalog.records.length);
assert.equal(new Set(catalog.records.map(x=>x.name.toLowerCase())).size,catalog.records.length);
assert.ok(catalog.records.length>=190);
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
}
assert.ok(catalog.find('Cable Lateral Raise').mapping.headTargets.some(x=>x.muscleId==='muscle.delt_lateral'));
assert.equal(catalog.find('Barbell Bench Press').mapping.headAvailability,'unavailable');
const index=fs.readFileSync('index.html','utf8'), sw=fs.readFileSync('sw.js','utf8');
assert.ok(index.includes('src="exercise-catalog.js"'));
assert.ok(sw.includes("'exercise-catalog.js'"));
console.log('PASS catalog IDs, variations, equipment, mappings, anatomy references and offline asset');
