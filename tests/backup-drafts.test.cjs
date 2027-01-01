const assert=require('node:assert/strict'),backup=require('../data-backup.js');
const base={past:[],routines:[{id:1,days:[],week:Array(7).fill(-1)}]};
assert.equal(backup.validate(base),base);
const draft={routine:{id:2,n:'Draft',days:[],week:Array(7).fill(-1)},isNew:true};
assert.equal(backup.validate({...base,routineDrafts:{2:draft}}).routineDrafts[2],draft);
for(const routineDrafts of [[],42,{2:{routine:{days:[]}}},{2:null}])
  assert.throws(()=>backup.validate({...base,routineDrafts}),/draft/);
assert.throws(()=>backup.validate({...base,now:{name:'In progress'}}),/Finish/);
console.log('PASS backup validation preserves routine drafts and protects active workouts');
