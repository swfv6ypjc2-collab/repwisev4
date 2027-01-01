const assert=require('node:assert/strict');
const {summarize}=require('../head-targeting.js');
const catalog=require('../exercise-catalog.js');
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS '+name);}
const heads=['chest_upper','chest_mid','chest_lower'].map(id=>({id}));
const incline=catalog.find('Incline Dumbbell Press'),flat=catalog.find('Flat Dumbbell Press');
const workout={id:'w1',date:'2026-12-12T12:00:00Z',sets:[
 {exerciseId:incline.id},{exerciseId:incline.id},{exerciseId:incline.id,w:true},{exerciseId:flat.id}]};
const run=(opts={})=>summarize({catalog,workouts:[workout],group:'chest',heads,...opts});
test('regional chest associations include flat and incline with qualified emphasis',()=>{
 const x=run();assert.equal(x.rows[0].sets,3);assert.equal(x.rows[0].sessions,1);
 assert.equal(x.rows[0].exercises[0].name,incline.name);assert.equal(x.groupSets,3);assert.equal(x.unclassifiedSets,0);
 assert.equal(incline.mapping.headTargets.find(t=>t.muscleId==='muscle.chest_upper').role,'possible emphasis');
 assert.equal(flat.mapping.headTargets.find(t=>t.muscleId==='muscle.chest_upper').role,'regional participation');
});
test('unsupported sections are distinguishable from supported sections with no logged sets',()=>{
 const x=run({workouts:[],heads:[...heads,{id:'unmapped'}]});assert.equal(x.rows[0].supported,true);assert.equal(x.rows[0].sets,0);
 assert.equal(x.rows[1].supported,true);assert.equal(x.rows[3].supported,false);
});
test('date bounds, warmups and unknown exercises are respected',()=>{
 assert.equal(run({from:Date.parse('2026-12-13')}).rows[0].sets,0);
 assert.equal(run({workouts:[{...workout,sets:[{exerciseId:incline.id,warmup:true},{ex:'unknown'}]}]}).rows[0].sets,0);
});
test('multiple tags count once per section and once per group',()=>{
 const r={id:'x',name:'X',mapping:{headTargets:[{muscleId:'muscle.a'},{muscleId:'muscle.a'},{muscleId:'muscle.b'}],contributions:[{groupId:'group.g'}]}};
 const x=summarize({catalog:{records:[r],byId:new Map([['x',r]])},workouts:[{date:'2026-01-01',sets:[{exerciseId:'x'}]}],group:'g',heads:[{id:'a'},{id:'b'}]});
 assert.deepEqual(x.rows.map(y=>y.sets),[1,1]);assert.equal(x.groupSets,1);
});
test('shared gastrocnemius mapping explicitly remains shared',()=>{
 const r={id:'x',name:'X',mapping:{headTargets:[{muscleId:'muscle.gastrocnemius'}]}};
 const x=summarize({catalog:{records:[r],byId:new Map([['x',r]])},workouts:[{date:'2026-01-01',sets:[{exerciseId:'x'}]}],group:'calves',heads:[{id:'gastrocnemius_medial'},{id:'gastrocnemius_lateral'}]});
 assert.ok(x.rows.every(y=>y.shared&&y.sets===1));
});
console.log('PASS '+passed+' head-targeting checks');
