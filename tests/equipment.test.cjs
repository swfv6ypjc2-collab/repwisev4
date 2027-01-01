const assert=require('node:assert/strict');
const equipment=require('../equipment.js');
assert.deepEqual(equipment.normalize(['Dumbbell','Band','Any equipment','Dumbbell']),['Dumbbell','Bands']);
assert.equal(equipment.identify('adjustable dumbbells'),'Dumbbell');
assert.equal(equipment.identify('resistance bands'),'Bands');
assert.equal(equipment.identify('Smith machine'),'Smith machine');
assert.equal(equipment.identify('leg press machine'),null);
assert.equal(equipment.matches({n:'Cable Row',equipment:'Cable or band'},['Bands']),true);
assert.equal(equipment.matches({n:'Smith Squat',equipment:'Smith machine'},['Machine']),true);
assert.equal(equipment.matches({n:'Dumbbell Curl',equipment:'Dumbbell'},[],'adjustable dumbbells'),true);
assert.equal(equipment.matches({n:'Leg Press',equipment:'Machine'},[],'leg press machine'),true);
assert.equal(equipment.matches({n:'Leg Extension',equipment:'Machine'},[],'leg press machine'),false);
assert.equal(equipment.matches({n:'Barbell Curl',equipment:'Barbell'},['Dumbbell']),false);
const records=[{n:'Barbell Curl',equipment:'Barbell'},{n:'Dumbbell Curl',equipment:'Dumbbell'},{n:'Cable Row',equipment:'Cable'}];
assert.deepEqual(equipment.prioritize(records,{equipmentRestricted:true,equipment:['Dumbbell'],equipmentOther:'cables'}).map(x=>x.n),['Dumbbell Curl','Cable Row','Barbell Curl']);
assert.deepEqual(equipment.prioritize(records,{equipmentRestricted:false,equipment:['Dumbbell']}),records);
assert.deepEqual(equipment.parseOther('dumbbells, bands\nleg press'),['dumbbells','bands','leg press']);
console.log('PASS equipment selection, variations, specific machines and stable prioritization');

assert.equal(equipment.suggest('dumbbel'),'Dumbbell');
assert.equal(equipment.suggest('tredmill'),'Treadmill');
assert.equal(equipment.suggest('leg press machine'),null);

assert.equal(equipment.suggest('stair'),'Stair climber');
