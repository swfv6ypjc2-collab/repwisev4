// Seeded synthetic cases. Each iteration checks a production function against
// an independent invariant. No browser storage or user records are accessed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const equipment=require('../equipment.js'),performanceApi=require('../performance.js');
const heads=require('../head-targeting.js');
const source=fs.readFileSync(path.join(root,'enhancements.js'),'utf8');
const a=source.indexOf('function rwWorkoutDockSummary('),b=source.indexOf('function rwWorkoutDock(host)',a);
const dock={};vm.runInNewContext(source.slice(a,b),dock);
const anatomy={window:{},TextDecoder};
vm.runInNewContext(fs.readFileSync(path.join(root,'anatomy/viewer.js'),'utf8'),anatomy);
const gesture=anatomy.window.REPWISE_ANATOMY_AUDIT;
const seed=Number(process.env.REPWISE_SEED||817231)>>>0;
let state=seed;
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;}
const int=(a,b)=>a+Math.floor(random()*(b-a+1));
const pick=a=>a[int(0,a.length-1)];
const array=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const kinds=equipment.types;
const stamp=Date.UTC(2025,0,1);
const families={
  records(){
    const sets=array(int(0,12),()=>({wt:int(-5,180)/2,reps:int(0,22),w:random()<.16,warmup:random()<.08}));
    const valid=sets.filter(s=>!s.w&&!s.warmup&&s.wt>0&&s.reps>0);
    const result=performanceApi.records(sets);
    assert.equal(result.weight,Math.max(0,...valid.map(s=>s.wt)));
    assert.equal(result.estimated,Math.max(0,...valid.filter(s=>s.reps<=12).map(s=>s.wt*(1+s.reps/30))));
    for(const s of valid)assert.ok(result.repsByWeight[s.wt.toFixed(3)]>=s.reps);
  },
  comparison(){
    const wt=int(1,150),reps=int(1,12),old={wt,reps},next={wt:wt+int(1,20),reps:int(1,12)};
    assert.ok(performanceApi.compare(next,[old]).includes('Weight record'));
    assert.deepEqual(performanceApi.compare({...next,w:true},[old]),[]);
    assert.deepEqual(performanceApi.compare(next,[]),[]);
    assert.ok(performanceApi.compare({...old,reps:reps+1},[old]).includes('Rep record at this weight'));
  },
  normalization(){
    const input=array(int(0,20),()=>pick([...kinds,'unknown','Band',null]));
    const result=equipment.normalize(input);
    assert.equal(new Set(result).size,result.length);
    assert.deepEqual(equipment.normalize(result),result);
    assert.ok(result.every(x=>kinds.includes(x)));
  },
  priority(){
    const selection=array(int(1,5),()=>pick(kinds)),records=array(int(1,25),i=>({n:'Exercise '+i,equipment:pick(kinds)}));
    const result=equipment.prioritize(records,{equipmentRestricted:true,equipment:selection});
    assert.equal(new Set(result).size,records.length);
    const flags=result.map(x=>equipment.matches(x,selection));
    assert.ok(flags.every((v,i)=>i===0||!v||flags[i-1]));
    for(const flag of [true,false]){
      assert.deepEqual(result.filter(x=>equipment.matches(x,selection)),records.filter(x=>equipment.matches(x,selection)));
    }
    assert.equal(equipment.prioritize(records,{equipmentRestricted:false}),records);
  },
  equipmentMatch(){
    const chosen=pick(['Dumbbell','Cable','Barbell','Bands','Treadmill','Bike']);
    const other=pick(kinds.filter(x=>x!==chosen&&x!=='Machine'&&x!=='Smith machine'));
    assert.equal(equipment.matches({n:'Synthetic '+int(0,999999),equipment:chosen},[chosen]),true);
    assert.equal(equipment.matches({n:'Synthetic movement',equipment:other},[chosen]),false);
    assert.equal(equipment.matches({n:'Any movement',equipment:other},[]),true);
  },
  equipmentSuggestions(){
    const [text,expected]=pick([['dumbbells','Dumbbell'],['stair','Stair climber'],['dumbbel','Dumbbell'],['resistance bands','Bands'],['treadmill','Treadmill'],['kettlebell','Kettlebell']]);
    const input=' '.repeat(int(0,4))+(random()<.5?text.toUpperCase():text)+' '.repeat(int(0,4));
    assert.equal(equipment.suggest(input),expected);
    assert.equal(equipment.suggest('bench press '+int(100,999)),null);
  },
  dockEligibility(){
    const count=int(0,12),remaining=int(0,8),routineId=int(1,1000);
    const workout={name:'Day '+routineId,routineId,ex:[{sets:array(remaining,()=>({ok:false}))}]};
    const history=array(count,i=>({name:workout.name,routineId,mins:10+i, date:new Date(stamp+i*86400000).toISOString(),sets:[{ex:'A'}]}));
    history.push({name:workout.name,routineId:routineId+1,mins:80,sets:[{}]});
    const result=dock.rwWorkoutDockSummary(workout,history,0,stamp);
    assert.equal(result.remaining,remaining);
    assert.equal(result.finish!==null,count>=3&&remaining>0);
    assert.equal(result.samples,count>=3&&remaining>0?Math.min(8,count):count);
    assert.equal(dock.rwWorkoutDockSummary({...workout,routineId:null},history,0,stamp).finish,null);
  },
  dockTiming(){
    const count=int(3,8),remaining=int(1,12),duration=int(5,90)*60000;
    const workout={name:'Push',routineId:7,ex:[{sets:array(remaining,()=>({ok:false}))}]};
    const history=array(count,i=>({name:'Push',routineId:7,durationMs:duration,date:new Date(stamp+i*86400000).toISOString(),sets:[{ex:'A'},{ex:'B',w:true}]}));
    const elapsed=int(0,100)*1000,now=stamp+1000000000;
    const first=dock.rwWorkoutDockSummary(workout,history,elapsed,now);
    const later=dock.rwWorkoutDockSummary(workout,history,elapsed+1000,now+1000);
    assert.ok(first.finish>now);
    if(elapsed+1000<duration*.5)assert.equal(later.finish,first.finish);
  },
  gesture(){
    const dx=int(-15,15),dy=int(-15,15),ms=int(0,1100),multi=random()<.12;
    assert.equal(gesture.gestureIsTap(dx,dy,ms,multi),!multi&&Math.hypot(dx,dy)<=7&&ms<=700);
    const group=pick(['Chest','Lats','Quads','Calves']),mode=pick(['trained','recovery']);
    assert.equal(gesture.tapIntent(group,group,group,mode),mode==='trained'?'open-trained':'select');
    assert.equal(gesture.tapIntent(group,null,group,mode),'select');
  },
  headCounts(){
    const count=int(0,18),warm=random()<.5,head={id:'chest_upper'};
    const record={id:'ex',name:'Press',mapping:{headTargets:[{muscleId:'muscle.chest_upper',role:'primary'}],contributions:[{groupId:'group.chest'}]}};
    const catalog={records:[record],byId:new Map([['ex',record]]),find:n=>n==='Press'?record:null};
    const workouts=[{id:'w',date:new Date(stamp).toISOString(),sets:array(count,()=>({exerciseId:'ex',w:warm}))}];
    const result=heads.summarize({catalog,workouts,group:'chest',heads:[head]});
    assert.equal(result.rows[0].sets,warm?0:count);
    assert.equal(result.rows[0].sessions,!warm&&count?1:0);
    assert.equal(heads.summarize({catalog,workouts,group:'chest',heads:[head],from:stamp+1}).rows[0].sets,0);
  }
};
const per=Number(process.env.REPWISE_CASES_PER_FAMILY||10000),results=[];
let passed=0,failed=0;const started=Date.now();
for(const [name,run] of Object.entries(families)){
  const t=Date.now();let ok=0,bad=0;
  for(let i=0;i<per;i++){try{run();ok++;}catch(e){bad++;if(bad<=2)console.error(name,i,e.message);}
    if(process.env.REPWISE_PROGRESS_FILE&&(i%1000===999||i===per-1)){const p=process.env.REPWISE_PROGRESS_FILE;const data={task:name,seed,passed:passed+ok,failed:failed+bad,total:per*Object.keys(families).length,elapsedMs:Date.now()-started,updatedAt:new Date().toISOString(),status:"running"};fs.writeFileSync(p+".tmp",JSON.stringify(data));fs.renameSync(p+".tmp",p);}
  }
  passed+=ok;failed+=bad;results.push({name,passed:ok,failed:bad,ms:Date.now()-t});
}
if(process.env.REPWISE_PROGRESS_FILE){const p=process.env.REPWISE_PROGRESS_FILE;fs.writeFileSync(p,JSON.stringify({task:"Complete",seed,passed,failed,total:passed+failed,elapsedMs:Date.now()-started,updatedAt:new Date().toISOString(),status:failed?"failed":"passed"}));}
console.log(JSON.stringify({seed,iterations:passed+failed,passed,failed,elapsedMs:Date.now()-started,results},null,2));
if(failed)process.exitCode=1;
