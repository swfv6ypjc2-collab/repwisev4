const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const R=require('../adaptive-recovery.js');
const viewer=fs.readFileSync('anatomy/viewer.js','utf8');
const app=fs.readFileSync('enhancements.js','utf8');
test('baseline ranges depend on group, load and elapsed time without invented feedback',()=>{
 const now=1700000000000,H=R.HOUR;
 const estimate=(baseHours,load,elapsed)=>R.estimate({now,baseHours,sessions:[{time:now-elapsed*H,sets:[{stimulus:load}]}]});
 const chest=estimate(48,3,12),hamstrings=estimate(60,5,12),later=estimate(48,3,24);
 assert.notDeepEqual(chest.range,hamstrings.range);
 assert.ok(later.p>chest.p && later.hours<chest.hours);
 assert.equal(chest.confidence,'Learning');
 assert.equal(R.estimate({now}).range,null);
 assert.ok(chest.range.every(n=>n%6===0));
});
test('camera completion controls the compact summary and expansion is deliberate',()=>{
 assert.match(viewer,/own\.length\?3\.5:2\.7/);
 assert.match(viewer,/function go\(ms=950\)/);
 assert.match(viewer,/!live&&pendingSelection/);
 assert.match(app,/onSettled:svMuscleSettled/);
 assert.match(app,/data-sv-details/);
 assert.doesNotMatch(app,/data-sv-select>/);
 assert.match(app,/svCloseSheet\(\)/);
});
test('contributions remain normalized and color is separate from recovery status',()=>{
 assert.deepEqual(R.normalize([{name:'A',score:4},{name:'B',score:3},{name:'C',score:2}]).map(x=>x.percent),[45,33,22]);
 assert.match(app,/class="sv-meter"><em style="width:'\+r.percent/);
});
