// Compare the historical implementation with the indexed implementation on identical fixtures.
const fs=require('node:fs'),cp=require('node:child_process'),vm=require('node:vm'),assert=require('node:assert/strict');
const catalog=require('../exercise-catalog.js'),RA=require('../activity-types.js');
const git=process.env.REPWISE_GIT||(process.platform==='win32'?'C:/Program Files/Git/cmd/git.exe':'git');
const before=cp.execFileSync(git,['show',(process.env.REPWISE_BASELINE_REF||'b59781c')+':enhancements.js'],{encoding:'utf8',maxBuffer:20e6});
const after=fs.readFileSync('enhancements.js','utf8');
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,a);return s.slice(i,j);}
const muscles=['Chest','Shoulders','Triceps','Back','Biceps','Quads','Hamstrings','Glutes','Calves','Abs','Forearms','Erectors','Obliques','Upper Back','Lats','Trapezius'];
const names=['Barbell Bench Press','Incline Dumbbell Press','Shoulder Press','Romanian Deadlift','Dumbbell Curl','Barbell Back Squat'];
function fixture(n){return Array.from({length:n},(_,i)=>({id:'w'+i,date:new Date(2026,0,1+i%350,12).toISOString(),sets:Array.from({length:6},(_,j)=>({ex:names[(i+j)%names.length],wt:10+(i*7+j*3)%90,reps:5+(i+j)%12,rir:(i+j)%5,ok:true}))}));}
function run(source,history){
 const d={past:history},context={rwWt:s=>+s.wt||0,d,M:muscles,RA,rxMuscleBase:{},window:{},rxWorking:s=>!s.w&&!s.warmup,
  rxMeta:n=>({catalogRecord:catalog.find(n)}),
  rxWeights:m=>(m.catalogRecord?.mapping.contributions||[]).map(c=>({m:catalog.groupNames[c.groupId],w:c.weight,role:c.role})).filter(x=>muscles.includes(x.m))};
 const start=performance.now();
 const code=(source.includes('function rxAttributionContext')?cut(source,'function rxAttributionContext','const rxGroupKeys'):cut(source,'function rxStimulus','const rxGroupKeys'))+
  cut(source,'const rxGroupKeys','window.RX_TRAINING_DISTRIBUTION')+
  cut(source,'function rxRecoveryForMuscle','window.RX_RECOVERY_FOR_ANATOMY');
 vm.createContext(context);vm.runInContext(code,context);
 const result=vm.runInContext("({recovery:rxRecovery().map(({m,p,h,weeklySets,stimulus})=>({m,p,h,weeklySets,stimulus})),distribution:rxTrainingDistribution('all').map(({name,sets,stimulus,sessions})=>({name,sets,stimulus,sessions}))})",context);
 return {ms:Math.round(performance.now()-start),result:JSON.parse(JSON.stringify(result))};
}
for(const n of [30,150,500]){
 const history=fixture(n),a=run(before,history),b=run(after,history);
 assert.deepEqual(b.result,a.result,'Indexed analytics must preserve results for '+n+' workouts');
 console.log('ANALYTICS_BENCHMARK '+JSON.stringify({workouts:n,sets:n*6,beforeMs:a.ms,afterMs:b.ms}));
}
