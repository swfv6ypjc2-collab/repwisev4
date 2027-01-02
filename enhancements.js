/* REPWISE v16.2: data-connected screens, recovery attribution, planning, navigation and PWA improvements. */
(function(){
'use strict';
const rxEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rxToday=()=>{const x=new Date();return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;};
const rxLocalISO=value=>{const x=new Date(value);return isNaN(x)?'':`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;};
const rxDateKey=value=>{const d0=new Date(value);return isNaN(d0)?'':d0.toDateString()};
const rxFmtDate=value=>{const d0=new Date(value);return isNaN(d0)?'':d0.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});};
const rxWorking=s=>!s.w&&!s.warmup&&window.RepwiseActivity.isStrength(s);
const rxSessionElapsed=()=>{const n=d.now;if(!n)return 0;return Math.max(0,+n.elapsedMs||0)+(n.runningSince?Math.max(0,Date.now()-n.runningSince):0);};
const rxPersistRest=()=>{d.restState=rest>0?{endsAt:rest,durationSec:restLen,pausedRemainingSec:0}:rwPausedRemaining>0?{endsAt:0,durationSec:restLen,pausedRemainingSec:rwPausedRemaining}:null;save();};
const rxRestoreRest=()=>{const x=d.restState;if(!x)return;restLen=Math.max(15,+x.durationSec||180);if(+x.endsAt>0){rest=+x.endsAt;if(rest<=Date.now()){rest=0;d.restState=null;save();}}else{rest=0;rwPausedRemaining=Math.max(0,+x.pausedRemainingSec||0);}};
const rxRangeLabels=[[7,'7D'],[30,'30D'],[90,'3M'],[180,'6M'],[365,'1Y'],[0,'All']];
let rxImpactPage='';
let rxScreen='',rxStack=[],rxRange=30,rxMeasurement='Chest',rxMuscleFilter='',rxHistoryEntries=0,rxIgnorePop=false,rxSelectedPrimary=[],rxSelectedSecondary=[],rxCreateOpen=false,rxCreateContext='library',rxRoutineMenu=null,rxRoutineModal=false,rxWeekModal=false,rxEditingWorkout=false,rxSearchContext='library',rxSearchTerm='',rxLibraryFilter='All',rxSelectedExercise='',rxSuppressRoutineClick=false;
const rxScrolls={},rxTabStates={},rxTabStacks={Home:[],Training:[],History:[]};
const rxMuscleBase={Chest:48,Shoulders:42,Triceps:36,Back:48,'Upper Back':48,Lats:48,Biceps:36,Quads:54,Hamstrings:60,Glutes:54,Calves:30,Abs:30,Forearms:36,Adductors:42,Abductors:42,Erectors:48,Obliques:30,Neck:24,Trapezius:42,'Rotator Cuff':30,Cardio:24};
const rxNewExercises={
Chest:['Cable Press-Around','Incline Push-Up','Decline Cable Fly','Single-Arm Machine Chest Press'],
Shoulders:['Cable Front Raise','Seated Dumbbell Lateral Raise','Behind-the-Back Cable Lateral Raise','Cable Y Raise'],
Triceps:['Single-Arm Overhead Cable Extension','Cable Skull Crusher','Cross-Body Cable Extension','Close-Grip Push-Up'],
Back:['Chest-Supported Machine Row','Wide-Grip Pull-Up','Half-Kneeling Single-Arm Pulldown','Dumbbell Pullover'],
Biceps:['Bayesian Cable Curl','Cable Rope Hammer Curl','EZ-Bar Preacher Curl','Incline Cable Curl'],
Quads:['Reverse Nordic Curl','Cyclist Squat','Belt Squat','Heel-Elevated Split Squat'],
Hamstrings:['Seated Good Morning','Cable Leg Curl','B-Stance Romanian Deadlift','Single-Leg Glute-Ham Raise'],
Glutes:['Frog Pump','Standing Cable Hip Extension','Quadruped Hip Extension'],
Abductors:['Seated Hip Abduction'],
Calves:['Tibialis Wall Raise','Single-Leg Standing Calf Raise','Seated Tibialis Raise'],
Abs:['Weighted Decline Sit-Up','Hanging Windshield Wiper','Weighted Plank']
};
// Include catalog variations in the existing workout and library selectors.
for(const record of window.RepwiseExerciseCatalog?.records||[]){
 if(!M.includes(record.category))continue;
 const names=(LIB[record.category]||'').split(',').map(x=>x.trim()).filter(Boolean);
 if(!names.some(n=>n.toLowerCase()===record.name.toLowerCase()))LIB[record.category]=[...names,record.name].join(',');
}
Object.entries(rxNewExercises).forEach(([group,names])=>{const existing=(LIB[group]||'').split(',').map(x=>x.trim()).filter(Boolean);const seen=new Set(existing.map(x=>x.toLowerCase()));names.forEach(n=>{if(!seen.has(n.toLowerCase())){existing.push(n);seen.add(n.toLowerCase());}});LIB[group]=existing.join(',');});

function rxCanonicalMuscle(value){const raw=String(value||'').trim(),key=raw.toLowerCase().replace(/[^a-z]/g,'');const aliases={pec:'Chest',pecs:'Chest',pectorals:'Chest',pectoralis:'Chest',delts:'Shoulders',deltoids:'Shoulders',frontdelts:'Shoulders',sidedelts:'Shoulders',reardelts:'Shoulders',lats:'Lats',latissimus:'Lats',upperback:'Upper Back',midback:'Upper Back',traps:'Trapezius',trapezoids:'Trapezius',lowerback:'Erectors',spinalerectors:'Erectors',core:'Abs',abdominals:'Abs',abs:'Abs',quads:'Quads',quadriceps:'Quads',hamstrings:'Hamstrings',glute:'Glutes',glutes:'Glutes',calf:'Calves',calves:'Calves',biceps:'Biceps',triceps:'Triceps',forearm:'Forearms',forearms:'Forearms',adductors:'Adductors',abductors:'Abductors',obliques:'Obliques',neck:'Neck',rotatorcuff:'Rotator Cuff',shoulder:'Shoulders',chest:'Chest',back:'Back'};if(aliases[key])return aliases[key];return M.find(m=>m.toLowerCase().replace(/[^a-z]/g,'')===key)||null;}
 function rxRirValue(value){if(value===''||value==null)return 2;const n=Number(value);if(!Number.isFinite(n))return 2;return n>=4?5:Math.max(0,n);}
 function rxRirLabel(value){const n=rxRirValue(value);return n===0?'Failure':n===5?'4+':String(n);}
function rxDefaultMeta(name,group){
 const n=name.toLowerCase(),primary=[group],secondary=[];
 const add=(m,w=.35)=>{if(m&&m!==group&&!secondary.some(x=>x.m===m))secondary.push({m,w});};
 if(group==='Chest'){if(/fly|pec deck|squeeze|press-around|crossover/.test(n)){add('Shoulders',.12);}else if(/press|push.?up|dip/.test(n)){add('Triceps',.48);add('Shoulders',.32);}}
 if(/close.?grip bench press|close.?grip dumbbell press|jm press/.test(n)){primary[0]='Triceps';secondary.length=0;secondary.push({m:'Chest',w:.55},{m:'Shoulders',w:.2});}
 if(group==='Shoulders'){if(/press|push press|bradford/.test(n)){add('Triceps',.4);add('Chest',.18);}if(/rear delt|reverse|face pull|y raise|prone/.test(n)){add('Upper Back',.32);add('Back',.18);} }
 if(group==='Triceps'){if(/dip|close grip|jm press|diamond|floor press|bench press/.test(n))add('Chest',.42);if(/press/.test(n))add('Shoulders',.2);}
 if(['Back','Upper Back','Lats'].includes(group)){if(/pullover/.test(n)){primary[0]='Lats';add('Chest',.35);}else if(/row|pull|chin|pulldown|renegade/.test(n)){add('Biceps',.48);add('Forearms',.25);add('Shoulders',.18);}if(/deadlift|good morning|back extension|hyper|meadows|landmine/.test(n)){add('Erectors',.35);add('Glutes',.28);add('Hamstrings',.2);} }
 if(group==='Biceps'){if(/reverse|hammer|zottman|farmer/.test(n))add('Forearms',.5);}
 if(group==='Quads'){add('Glutes',/squat|lunge|step up|leg press|belt/.test(n)?.4:.18);if(/lunge|step up|split/.test(n))add('Hamstrings',.15);}
 if(group==='Hamstrings'){add('Glutes',.48);if(/deadlift|good morning|back extension|hyper|hinge/.test(n))add('Erectors',.28);}
 if(group==='Glutes'){add('Hamstrings',.3);if(/squat|lunge|step up|leg press/.test(n))add('Quads',.25);if(/deadlift|extension|hyper|hinge/.test(n))add('Erectors',.2);}
 if(group==='Calves'){if(/tibialis|toe raise/.test(n)){primary[0]='Calves';add('Quads',.08);}else if(/farmer|jump rope/.test(n))add('Quads',.15);}
 if(group==='Abs'){if(/woodchop|side|rotation|pallof|windshield/.test(n))add('Obliques',.6);if(/leg raise|knee raise|dragon|hollow/.test(n))add('Quads',.15);}
 if(group==='Forearms'){if(/farmer|dead hang|carry|pinch|hold/.test(n))add('Back',.15);}
 if(group==='Erectors'){add('Hamstrings',.3);add('Glutes',.3);}
 if(group==='Obliques'){add('Abs',.4);}
 if(group==='Adductors'){add('Glutes',.15);}
 if(group==='Abductors'){add('Glutes',.35);}
 if(group==='Rotator Cuff'){add('Shoulders',.35);add('Upper Back',.15);}
 if(group==='Trapezius'){add('Upper Back',.45);add('Forearms',.15);}
 if(group==='Cardio'){primary[0]=/row/.test(n)?'Back':/bike|treadmill|walk|stair|elliptical|jump/.test(n)?'Quads':'Quads';add('Calves',.25);add('Glutes',.2);}
 return {primary,secondary};
}
let rxCatalog=[];
function rxBuildCatalog(){
 const map=new Map();
 M.forEach(group=>(LIB[group]||'').split(',').map(x=>x.trim()).filter(Boolean).forEach(name=>{
   const key=name.toLowerCase();if(!map.has(key)){const meta=rxDefaultMeta(name,group);map.set(key,{n:name,group,groups:[group],primary:meta.primary,secondary:meta.secondary,custom:false});}else{const item=map.get(key);if(!item.groups.includes(group))item.groups.push(group);}
 }));
 (d.custom||[]).forEach(c=>{if(!c?.n)return;const key=c.n.toLowerCase(),rawPrimary=Array.isArray(c.primaryMuscles)?c.primaryMuscles:(Array.isArray(c.primary)?c.primary:String(c.primary||c.m||'').split(',').map(x=>x.trim()).filter(Boolean)),rawSecondary=Array.isArray(c.secondaryMuscles)?c.secondaryMuscles:(Array.isArray(c.secondary)?c.secondary:String(c.secondary||'').split(',').map(x=>x.trim()).filter(Boolean)),primary=rawPrimary.map(rxCanonicalMuscle).filter(Boolean),secondary=rawSecondary.map(m=>rxCanonicalMuscle(typeof m==='string'?m:m.m)).filter(Boolean),group=rxCanonicalMuscle(c.m)||primary[0]||'Other';if(map.has(key)){const existing=map.get(key);if(!existing.description&&c.description)existing.description=c.description;}else map.set(key,{n:c.n,group,groups:[group],primary:primary.length?primary:[group],secondary:secondary.map(m=>({m,w:.4})),custom:true,activityType:c.activityType,eq:c.eq||'Other',description:c.description||''});});
 rxCatalog=[...map.values()].map(item=>{
   const record=window.RepwiseExerciseCatalog?.find(item.n);
   return record&&!item.custom?{...item,...record.legacy,id:record.id,equipment:record.equipment,movementFamily:record.movementFamily,catalogRecord:record}:item;
 });
}

rxBuildCatalog();
function rxMeta(name,group){const item=rxCatalog.find(x=>x.n.toLowerCase()===String(name).toLowerCase());if(item)return item;const record=window.RepwiseExerciseCatalog?.find(name);if(record)return {n:record.name,group:record.category,...record.legacy,id:record.id,catalogRecord:record};return {n:name,group:group||'Other',primary:[group||'Other'],secondary:[],custom:false};}
function rxWeights(meta){
 const catalog=window.RepwiseExerciseCatalog;
 if(meta.catalogRecord)return meta.catalogRecord.mapping.contributions.map(c=>({
   m:catalog.groupNames[c.groupId],w:c.weight,role:c.role
 })).filter(c=>Object.values(catalog.groupNames).includes(c.m));
 const out=[];(meta.primary||[]).forEach(m=>{if(M.includes(m))out.push({m,w:1,role:'primary'});});
 (meta.secondary||[]).forEach(x=>{const m=typeof x==='string'?x:x.m,w=typeof x==='string'?.45:(+x.w||.4);if(M.includes(m)&&!out.some(y=>y.m===m))out.push({m,w,role:'secondary'});});return out;
}
function rxAttachExercise(ex){const meta=rxMeta(ex.n,ex.m);if(meta.activityType)ex.activityType=meta.activityType;if(!ex.exerciseId&&meta.id)ex.exerciseId=meta.id;ex.primaryMuscles=[...(meta.primary||[ex.m])];ex.secondaryMuscles=(meta.secondary||[]).map(x=>typeof x==='string'?x:x.m);ex.muscleWeights=rxWeights(meta);ex.m=ex.m||meta.group;return ex;}
// Build once per analytics pass. Repeatedly scanning all history for each set made
// recovery and Most Trained quadratic as the workout journal grew.
function rxAttributionContext(){
 const performances=[],metadata=new Map();
 for(const workout of d.past||[])for(const set of workout.sets||[]){
  if(!rxWorking(set)||set.ok===false)continue;
  const weight=rwWt(set),reps=+set.reps;
  if(weight>0&&reps>0)performances.push({name:set.ex,time:Date.parse(workout.date),estimate:weight*(1+reps/30)});
 }
 const bestBefore=SETVU_RECOVERY.priorBests(performances);
 const getMeta=(name,group)=>{
  const key=String(name)+'\\0'+String(group||'');
  if(!metadata.has(key)){const meta=rxMeta(name,group);metadata.set(key,{meta,weights:rxWeights(meta)});}
  return metadata.get(key);
 };
 return {bestBefore,getMeta};
}
function rxStimulus(set,exercise,meta,currentWorkout,context){
 const warm=!!(set.w||set.warmup),rir=set.rir===''||set.rir==null?2:+set.rir;
  const effort=rir<=0?1.28:rir===1?1.15:rir===2?1:rir===3?.88:.66;
 const reps=Math.max(1,+set.reps||8),repFactor=.82+.18*Math.min(reps,15)/15;
 let loadFactor=1;const weight=rwWt(set);if(weight>0){const best=(context||rxAttributionContext()).bestBefore(exercise,Date.parse(currentWorkout?.date));const est=weight*(1+reps/30);if(best>0)loadFactor=.86+.28*Math.min(1.15,est/best);}
 const movementFactor=/nordic|romanian|stiff leg|good morning|deep stretch|deficit/i.test(exercise)?1.12:1;
 return (warm?.2:1)*effort*repFactor*loadFactor*movementFactor;
}
const rxGroupKeys={Chest:'chest',Shoulders:'shoulders',Triceps:'triceps',Back:'back',Biceps:'biceps',
 Quads:'quads',Hamstrings:'hamstrings',Glutes:'glutes',Calves:'calves',Abs:'abs',
 Forearms:'forearms',Obliques:'obliques',Erectors:'lower_back',Trapezius:'traps',Lats:'lats','Upper Back':'upper_back'};
let rxTrainingPeriod='30';
function rxTrainingDistribution(period='30'){
 const context=rxAttributionContext();
 const now=new Date(),start=new Date(now);start.setHours(0,0,0,0);
 let end=Infinity;
 if(period==='week'||period==='previous'){
  start.setDate(start.getDate()-((start.getDay()+6)%7));
  if(period==='previous'){end=start.getTime();start.setDate(start.getDate()-7);}
 }else if(period!=='all')start.setDate(start.getDate()-Math.max(0,Number(period)-1));
 const from=period==='all'?-Infinity:start.getTime(),rows=new Map();
 for(const w of d.past||[]){
  const date=new Date(w.date).getTime();if(!Number.isFinite(date)||date<from||date>=end||date>now.getTime())continue;
  for(const s of w.sets||[]){
   if(!rxWorking(s))continue;
   const {meta,weights}=context.getMeta(s.ex,s.m),stim=rxStimulus(s,s.ex,meta,w,context);
   for(const weight of weights){
    const row=rows.get(weight.m)||{name:weight.m,group:rxGroupKeys[weight.m]||null,sets:0,stimulus:0,sessions:new Set(),exercises:new Set()};
    row.sets+=weight.w;row.stimulus+=weight.w*stim;row.sessions.add(w.id||w.date);row.exercises.add(s.ex);rows.set(weight.m,row);
   }
  }
 }
 return [...rows.values()].map(r=>({...r,sessions:r.sessions.size,exercises:[...r.exercises]})).sort((a,b)=>b.stimulus-a.stimulus);
}
window.RX_TRAINING_DISTRIBUTION=rxTrainingDistribution;

let rxUnifiedMode='recovery',rxUnifiedGroup=null,rxUnifiedHead=null,rxUnifiedExpanded=false;
function rxUnifiedWorked(){
 if(rxUnifiedMode!=='trained')return null;
 const rows=rxTrainingDistribution(rxTrainingPeriod),max=rows[0]?.stimulus||1,out={};
 for(const r of rows)if(r.group)out[r.group]={sets:r.sets.toFixed(1),ratio:r.stimulus/max,name:r.name};
 return out;
}
let rxOverviewPeriod='30';
function rxCardioData(){
 const now=Date.now(),span=rxOverviewPeriod==='all'?Infinity:+rxOverviewPeriod*864e5;
 return (d.past||[]).filter(w=>{const t=Date.parse(w.date);return t<=now&&t>now-span;});
}
function rxCardioInsights(){
 const all=RA.aggregate(rxCardioData(),units==='kg'?'km':'mi');
 return '<button class="c rw-shortcut" data-rx="open|cardio-insights"><b>Cardio</b><span>'+RA.clock(all.duration)+' ›</span></button>';
}
function rxCardioView(){
 const all=RA.aggregate(rxCardioData(),units==='kg'?'km':'mi'),distance=all.distanceKm==null?'—':(units==='kg'?all.distanceKm:all.distanceKm/1.609344).toFixed(1)+' '+(units==='kg'?'km':'mi');
 return rwHeader('Cardio')+'<section class="c"><div class="rw-overview-grid">'+[['Duration',RA.clock(all.duration)],['Distance',distance],['Training days',all.days],['Sessions',new Set(all.rows.map(r=>r.workoutId)).size]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div></section>'+
 '<section class="c"><h2>Activity progression</h2>'+(all.byActivity.size?[...all.byActivity.values()].map(rows=>'<button class="rw-list-row" data-rx="report-exercise|'+rxEsc(rows[0].exercise)+'"><b>'+rxEsc(rows[0].exercise)+'</b><span>'+rows.length+' entries ›</span></button>').join(''):'<p class="m">No cardio recorded in this period.</p>')+'</section>';
}
function rxInsightOverview(){
 const now=Date.now(),span=rxOverviewPeriod==='all'?Infinity:Number(rxOverviewPeriod)*864e5;
 const current=(d.past||[]).filter(w=>{const t=new Date(w.date).getTime();return t<=now&&t>now-span;});
 const previous=Number.isFinite(span)?(d.past||[]).filter(w=>{const t=new Date(w.date).getTime();return t<=now-span&&t>now-2*span;}):[];
 const sets=current.flatMap(w=>(w.sets||[]).filter(rxWorking)),reps=sets.filter(s=>+s.reps>0);
 const volume=sets.reduce((n,s)=>n+rwWt(s)*(+s.reps||0),0),avg=reps.length?(reps.reduce((n,s)=>n+(+s.reps),0)/reps.length).toFixed(1):'—';
 return '<section class="c rw-insight-overview"><div class="rw-section-head"><h2>Training overview</h2><select data-ia-period aria-label="Training overview period">'+
 [['30','30 days'],['90','90 days'],['all','All time']].map(([id,label])=>'<option value="'+id+'" '+(id===rxOverviewPeriod?'selected':'')+'>'+label+'</option>').join('')+'</select></div>'+
 '<div class="rw-overview-grid">'+[['Workouts',current.length],['Working sets',sets.length],['Volume',Math.round(volume).toLocaleString()+' '+units],['Average reps',avg]].map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')+'</div>'+
 (Number.isFinite(span)?'<p class="m">'+previous.length+' workouts in the previous period</p>':'')+'</section>'+
 '<div class="rw-insight-links">'+rxCardioInsights()+[['strength','Strength progression'],['insights','Exercise insights'],['bodyweight','Bodyweight history']].map(([id,label])=>'<button class="c rw-shortcut" data-rx="open|'+id+'"><b>'+label+'</b><span>&#8250;</span></button>').join('')+'</div><h2>Muscle analytics</h2>';
}
document.addEventListener('change',e=>{if(e.target.matches('[data-ia-period]')){rxOverviewPeriod=e.target.value;rxActivityBin=-1;draw();}});

function rxUnifiedView(){
 return '<h1>Insights</h1>'+rxInsightOverview()+'<div class="seg rx-insights-modes" role="group" aria-label="Insights mode">'+
 [['recovery','Recovery'],['trained','Most Trained']].map(([id,label])=>'<button data-insights-mode="'+id+'" aria-pressed="'+(rxUnifiedMode===id)+'" class="'+(rxUnifiedMode===id?'on':'')+'">'+label+'</button>').join('')+
 '</div><div id="rx-insights-period" '+(rxUnifiedMode==='trained'?'':'hidden')+'>'+[['week','This week'],['previous','Last week'],['30','30 days'],['90','90 days'],['all','All time']].map(([id,label])=>'<button data-insights-period="'+id+'" aria-pressed="'+(rxTrainingPeriod===id)+'">'+label+'</button>').join('')+'</div><div id="a3d" class="rw-3d"></div><div id="rx-insights-panel" aria-live="polite"></div><button class="rw-secondary-action" data-rx="open|insights">Exercise insights</button>';
}
function rxSternocostalSummary(rows){
 const parts=rows.filter(x=>['chest_mid','chest_lower'].includes(x.id)),exercises=new Map();
 for(const p of parts)for(const e of p.exercises)exercises.set(e.id,e);
 const list=[...exercises.values()];return {supported:parts.some(x=>x.supported),sets:list.reduce((n,e)=>n+e.sets,0),sessions:'—',exercises:list};
}
function rxUnifiedPanel(){
 const node=$('rx-insights-panel');if(!node)return;
 const group=rxUnifiedGroup,trained=rxUnifiedMode==='trained';
 if(!group){node.innerHTML='<p class="m">Select a muscle on the model or from the muscle list.</p>';return;}
 const name=rxAnatomyName(group),heads=window.REPWISE_ANATOMY_AUDIT.HEAD_DETAIL[group]||[];
 let html='<section class="c"><button class="rw-muscle-stat" data-insights-expand aria-expanded="'+rxUnifiedExpanded+'"><b>'+rxEsc(name)+'</b><span>'+(rxUnifiedExpanded?'Collapse −':'Details +')+'</span></button>';
 if(rxUnifiedExpanded&&!trained){
  const r=rxRecoveryForMuscle(name),status=!r.hasData?'No recorded training':r.p>=85?'Recovered':r.p>=50?'Partially recovered':'Needs recovery';
  html+='<div class="rw-detail-value">'+(r.hasData?r.p+'%':'—')+' <small>estimated recovery</small></div><p class="m">'+status+'</p>'+
   '<button class="rw-secondary-action" data-rx="muscle|'+rxEsc(name)+'">View recovery details</button>'+(r.hasData?'<p class="m">'+(r.h?'About '+r.h+' hours remaining in this estimate.':'No additional recovery time estimated.')+' · '+r.weeklySets+' effective sets in 7 days</p>':'<p class="m">No completed sets attributed to this muscle.</p>');
 }
 if(rxUnifiedExpanded&&trained){
  const row=rxTrainingDistribution(rxTrainingPeriod).find(r=>r.group===group);
  html+='<p class="m">'+(row?row.sets.toFixed(1)+' weighted sets · '+row.sessions+' sessions':'No mapped training in this period.')+'</p>';
  if(heads.length){
   const summary=rxHeadSummary(group);
   const sectionRow=id=>summary.rows.find(x=>x.id===id);
   html+='<div class="rx-head-list">'+heads.map(h=>{const r=sectionRow(h.id);return '<button data-insights-head="'+h.id+'" aria-pressed="'+(rxUnifiedHead===h.id)+'"><span>'+rxEsc(rxHeadLabel(h))+'</span><small>'+(r?.supported?r.sets+' mapped sets':'Mapping unavailable')+'</small></button>';}).join('')+'</div>';
   const h=heads.find(x=>x.id===rxUnifiedHead),r=sectionRow(rxUnifiedHead);
   if(h&&r)html+='<h3>'+rxEsc(rxHeadLabel(h))+'</h3><p class="m">'+rxEsc(h.note)+'</p>'+
    (!r.supported?'<p class="m">Section mapping unavailable.</p>':'<p>'+r.sets+' mapped working sets</p>'+
     r.exercises.map(x=>'<div class="rw-list-row"><span>'+rxEsc(x.name)+'</span><b>'+x.sets+' sets</b></div>').join(''))+
    '<p class="m">'+(r.shared?'Shared calf mapping. ':'')+'Tagged sets indicate possible emphasis, not measured activation.</p>';
  }
 }
 node.innerHTML=html+'</section>';
}
function rxMountUnified(){
 const el=$('a3d');if(!el)return;
 A3D.mount(el,d,rxUnifiedWorked(),group=>{rxUnifiedGroup=group;rxUnifiedHead=null;rxUnifiedExpanded=rxUnifiedMode==='trained';rxUnifiedPanel();},
  {mode:rxUnifiedMode,initialGroup:rxUnifiedGroup,onOpen:group=>{rxUnifiedGroup=group;rxUnifiedExpanded=!rxUnifiedExpanded||rxUnifiedMode==='trained';rxUnifiedPanel();},
   onHead:id=>{rxUnifiedHead=id;rxUnifiedExpanded=true;rxUnifiedPanel();}});
 rxUnifiedPanel();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-receipt-group]');if(b){rxReceiptGroup=b.dataset.receiptGroup;rxReceiptHead=null;A3D.selectGroup('a3d',rxReceiptGroup);rxReceiptPanel();}});
document.addEventListener('click',e=>{
 const mode=e.target.closest('[data-insights-mode]'),expand=e.target.closest('[data-insights-expand]'),head=e.target.closest('[data-insights-head]'),period=e.target.closest('[data-insights-period]');
 if(mode){if(rxUnifiedMode===mode.dataset.insightsMode)return;rxUnifiedMode=mode.dataset.insightsMode;rxUnifiedHead=null;rxUnifiedExpanded=rxUnifiedMode==='trained'&&!!rxUnifiedGroup;
  A3D.setInsightsMode('a3d',rxUnifiedMode,rxUnifiedWorked());
  document.querySelectorAll('[data-insights-mode]').forEach(b=>{const on=b.dataset.insightsMode===rxUnifiedMode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});if($('rx-insights-period'))$('rx-insights-period').hidden=rxUnifiedMode!=='trained';rxUnifiedPanel();}
 else if(expand){rxUnifiedExpanded=!rxUnifiedExpanded;rxUnifiedPanel();}
 else if(head){A3D.focusHead('a3d',head.dataset.insightsHead);rxUnifiedHead=head.dataset.insightsHead;rxUnifiedPanel();}
 else if(period){rxTrainingPeriod=period.dataset.insightsPeriod;document.querySelectorAll('[data-insights-period]').forEach(b=>b.setAttribute('aria-pressed',String(b===period)));A3D.setInsightsMode('a3d','trained',rxUnifiedWorked());rxUnifiedHead=null;rxUnifiedPanel();}
});

function rxMostTrainedView(){
 const rows=rxTrainingDistribution(rxTrainingPeriod),periods=[['week','This week'],['previous','Last week'],['30','30 days'],['90','90 days'],['all','All time']];
 return `<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back">‹</button><h1>Most Trained</h1></div>
 <div class="chips">${periods.map(([id,label])=>`<button data-rx="training-period|${id}" class="${rxTrainingPeriod===id?'on':''}">${label}</button>`).join('')}</div>
 <div id="a3d"></div><div id="rx-trained-selection"></div><section class="c"><b>Training contribution</b><p class="m">Estimated from working sets, repetitions, load, effort and muscle involvement.</p>
 ${rows.length?rows.map(r=>`<div class="rw-list-row"><div><b>${rxEsc(r.name)}</b><small>${r.sets.toFixed(1)} weighted sets · ${r.sessions} sessions</small><small>${r.exercises.map(rxEsc).join(', ')}</small></div><b>${r.stimulus.toFixed(1)}</b></div>`).join(''):'<p class="m">No workouts in this period.</p>'}</section>`;
}
function rxRecoveryForMuscle(muscle,context=rxAttributionContext()){
 const sessions=[];let totalNow=0,weightedTau=0,weighted=0,last=null,weeklySets=0,stimulusTotal=0;const now=Date.now();
 for(const w of (d.past||[])){
  const age=Math.max(0,(now-new Date(w.date).getTime())/36e5);let stim=0;const contrib=[];
  for(const s of (w.sets||[])){
   if(!RA.isStrength(s))continue;
   const attribution=context.getMeta(s.ex,s.m),meta=attribution.meta,weights=meta.catalogRecord?attribution.weights:Array.isArray(s.muscles)&&s.muscles.length?s.muscles:attribution.weights;
   const target=weights.find(x=>(typeof x==='string'?x:x.m)===muscle);if(!target)continue;
   const weight=typeof target==='string'?.45:(+target.w||.4),role=typeof target==='string'?'secondary':target.role;
   const v=rxStimulus(s,s.ex,meta,w,context)*weight;stim+=v;contrib.push(s);
   if(age<=168&&!s.w&&!s.warmup)weeklySets+=weight;
  }
  if(stim>0){const base=rxMuscleBase[muscle]||42;const need=base*(.55+.15*Math.sqrt(stim)+.10*Math.log1p(stim));const tau=Math.max(10,need*.5);const fatigue=(stim/3)*Math.exp(-age/tau);totalNow+=fatigue;weightedTau+=fatigue*tau;weighted+=fatigue;stimulusTotal+=stim;
    sessions.push({w,s:contrib,stimulus:stim,age,need,tau});if(!last||new Date(w.date)>new Date(last.w.date))last={w,s:contrib};
  }
 }
 const p=totalNow?Math.max(0,Math.min(100,Math.round(100/(1+totalNow)))):100;
 const tau=weighted?weightedTau/weighted:0,remaining=totalNow>.111?Math.ceil(tau*Math.log(totalNow/.111)):0;
 sessions.sort((a,b)=>new Date(b.w.date)-new Date(a.w.date));
 const recentExercises=[...new Set(sessions.slice(0,4).flatMap(x=>x.s.map(s=>s.ex)))];
 return {m:muscle,p,h:remaining,remainingHours:remaining,hasData:!!sessions.length,stimulus:Math.round(stimulusTotal*100)/100,weeklySets:Math.round(weeklySets*10)/10,last: last?.w||null,lastExercises:recentExercises,sessions,fatigue:totalNow,status:!sessions.length?'No data':p>=85?'Recovered':p>=50?'Partially recovered':'Needs recovery'};
}
let rxRecoveryCache=null;
function rxRecovery(){
 const revision=typeof repwiseSaveRevision==='number'?repwiseSaveRevision:null;
 const minute=Math.floor(Date.now()/60000),past=d.past;
 if(revision!==null&&rxRecoveryCache?.revision===revision&&rxRecoveryCache.minute===minute&&rxRecoveryCache.past===past)return rxRecoveryCache.rows.slice();
 const context=rxAttributionContext(),rows=svGroups().map(m=>rxRecoveryForMuscle(m,context));
 if(revision!==null)rxRecoveryCache={revision,minute,past,rows};
 return rows.slice();
}
recovery=rxRecovery;
window.RX_WEIGHTS=(n,m)=>rxWeights(rxMeta(n,m));
window.RX_RECOVERY_FOR_ANATOMY=(id)=>{
 const map={upper_back:['Upper Back','Back'],teres_major:['Lats'],infraspinatus:['Rotator Cuff'],chest:['Chest'],front_delts:['Shoulders'],side_delts:['Shoulders'],rear_delts:['Shoulders','Upper Back'],traps:['Trapezius'],obliques:['Obliques'],biceps:['Biceps'],triceps:['Triceps'],forearms:['Forearms'],abs:['Abs'],obliques:['Obliques'],quads:['Quads'],calves_front:['Calves'],mid_back:['Upper Back','Back'],lats:['Lats','Back'],lower_back:['Erectors'],glutes:['Glutes'],hamstrings:['Hamstrings'],calves_back:['Calves']};
 const rows=rxRecovery(),group=(map[id]||[]).map(name=>rows.find(x=>x.m===name&&x.hasData)).find(Boolean);if(!group)return null;
 return {p:group.p,h:group.h,stimulus:group.stimulus,weeklySets:group.weeklySets,hits:group.sessions.map(x=>({w:x.w,s:x.s})),status:group.status};
};
function rxRangeButtons(){return `<div class="chips rw-periods">${rxRangeLabels.map(([v,l])=>`<button class="${rxRange===v?'on':''}" data-rx="range|${v}">${l}</button>`).join('')}</div>`;}
function rxChart(values,label,suffix='',color='#8B5CF6'){
 const data=(values||[]).map(x=>typeof x==='number'?{v:x}:x).filter(x=>Number.isFinite(x?.v));
 if(data.length<2)return '<div class="rw-chart-empty">Log more entries to see a trend.</div>';
 const w=340,h=132,p=14,nums=data.map(x=>x.v),min=Math.min(...nums),max=Math.max(...nums),range=max-min||1;
 const pts=nums.map((v,i)=>`${(p+i*(w-2*p)/(nums.length-1)).toFixed(1)},${(h-p-(v-min)*(h-2*p)/range).toFixed(1)}`);
 const last=data.at(-1),caption=(last.date?rxFmtDate(last.date)+' · ':'')+last.v.toLocaleString(undefined,{maximumFractionDigits:2})+suffix;
 return '<div class="rw-trend" data-trend="'+rxEsc(JSON.stringify(data.map(x=>({v:x.v,date:x.date}))))+'" data-suffix="'+rxEsc(suffix)+'">'+
  `<svg class="rw-line-chart rx-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${rxEsc(label)} trend"><path d="M${p} ${p}V${h-p}H${w-p}" fill="none" stroke="currentColor" opacity=".14"/><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${pts.map((x,i)=>`<circle data-trend-dot="${i}" cx="${x.split(',')[0]}" cy="${x.split(',')[1]}" r="${i===data.length-1?4:2.5}" fill="${color}"/>`).join('')}<text x="${p}" y="10" font-size="9" fill="currentColor" opacity=".55">${Math.round(max)}${suffix}</text><text x="${p}" y="${h-1}" font-size="9" fill="currentColor" opacity=".55">${Math.round(min)}${suffix}</text></svg>`+
  '<label class="rw-trend-control"><span class="sr-only">Inspect '+rxEsc(label)+' entries</span><input type="range" min="0" max="'+(data.length-1)+'" value="'+(data.length-1)+'" data-trend-range></label><output>'+rxEsc(caption)+'</output></div>';
}
function rxTrendPoints(values,dates){return values.map((v,i)=>({v,date:dates[i]}));}
document.addEventListener('input',e=>{
 if(!e.target.matches('[data-trend-range]'))return;
 const root=e.target.closest('.rw-trend'),data=JSON.parse(root.dataset.trend),i=+e.target.value,p=data[i];
 if(!p)return;
 root.querySelector('output').textContent=(p.date?rxFmtDate(p.date)+' · ':'')+p.v.toLocaleString(undefined,{maximumFractionDigits:2})+root.dataset.suffix;
 root.querySelectorAll('[data-trend-dot]').forEach(dot=>dot.setAttribute('r',+dot.dataset.trendDot===i?'4':'2.5'));
});
function rxRangeWorkouts(){const now=Date.now(),span=rxRange?rxRange*864e5:Infinity;return (d.past||[]).filter(w=>now-new Date(w.date).getTime()<=span).sort((a,b)=>new Date(a.date)-new Date(b.date));}
function rxDailySeries(){const ws=rxRangeWorkouts(),map=new Map();ws.forEach(w=>{const k=rxLocalISO(w.date);const old=map.get(k)||{date:k,sets:0,volume:0,workouts:0};old.workouts++;(w.sets||[]).filter(rxWorking).forEach(s=>{old.sets++;old.volume+=rwWt(s)*(+s.reps||0);});map.set(k,old);});return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date));}
function rxInsightRows(){
 const seen=new Map();
 for(const w of (d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date))){
  for(const s of w.sets||[]){if(!rxWorking(s)||!s.ex)continue;const key=s.exerciseId||s.ex;
   if(!seen.has(key))seen.set(key,{name:s.ex,id:s.exerciseId||null,date:w.date,sessions:new Set()});
   seen.get(key).sessions.add(w.id||w.date);
  }
 }
 return [...seen.values()];
}
function rxInsightCards(rows){
 return rows.map(x=>'<button class="rw-history-session" data-rx="insight-detail|'+rxEsc(x.name)+'"><span><b>'+rxEsc(x.name)+'</b><small>'+x.sessions.size+' sessions · '+rxFmtDate(x.date)+'</small></span><span>›</span></button>').join('');
}
function rxInsightPreview(){
 const rows=rxInsightRows();
 return '<div class="f rx-section-head"><h2>Exercise Insights</h2><button data-rx="open|insights">View exercises ›</button></div>'+(rows.length?rxInsightCards(rows.slice(0,3)):'<section class="c"><p class="m">Complete a workout to see exercise insights.</p></section>');
}
function rxInsightsView(){
 const rows=rxInsightRows();
 return rwHeader('Exercise Insights')+(rows.length?'<section class="c">'+rxInsightCards(rows)+'</section>':rwEmpty('▥','No exercise insights yet','Complete a workout to see your performance history.'));
}
function rxCurrentPlanStrip(){
 const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 return '<section class="c"><b>Current weekly plan</b><p class="m">Recurring schedule · completed workouts are shown in the calendar.</p>'+labels.map((label,i)=>{
  const ix=d.week?.[i],day=ix==null||ix<0?null:d.days?.[ix];
  return '<div class="rw-list-row"><span>'+label+'</span><b>'+rxEsc(day?.n||'Rest / unplanned')+'</b></div>';
 }).join('')+'</section>';
}

function rxActivityAnalytics(name){
 const meta=rxMeta(name),matches=s=>meta.id&&s.exerciseId?s.exerciseId===meta.id:s.ex===name;
 const entries=(d.past||[]).map(w=>({date:w.date,sets:(w.sets||[]).filter(matches)})).filter(x=>x.sets.length).sort((a,b)=>new Date(a.date)-new Date(b.date));
 const points=entries.map(x=>{const a=RA.aggregate([{date:x.date,sets:x.sets}],units==='kg'?'km':'mi'),duration=x.sets.reduce((n,s)=>n+(RA.metrics(s).duration||0),0),dist=a.distanceKm;
 const unit=units==='kg'?'km':'mi',distance=dist==null?null:dist/(unit==='mi'?1.609344:1);
 return {...x,duration,distance,unit,pace:duration>0&&distance>0?duration/distance:null,speed:duration>0&&distance>0?distance*3600/duration:null};});
 const chart=(key,label,suffix)=>{const values=points.map(x=>x[key]).filter(x=>x!=null);return values.length?'<section class="c"><b>'+label+'</b>'+rxChart(rxTrendPoints(values,points.filter(x=>x[key]!=null).map(x=>x.date)),label,suffix)+'</section>':'';};
 return rwHeader(rxEsc(name)+' performance')+'<section class="c"><h2>Activity history</h2><p class="m">'+points.length+' recorded sessions</p></section>'+
 chart('duration','Duration',' s')+(RA.classify(meta)==='cardio'?chart('distance','Distance',' '+(units==='kg'?'km':'mi'))+chart('speed','Average speed',' '+(units==='kg'?'km':'mi')+'/h')+chart('pace','Average pace',' seconds per unit'):'')+
 '<section class="c"><b>Previous performances</b>'+(points.length?points.slice().reverse().map(p=>'<div class="rw-list-row"><div><b>'+rxFmtDate(p.date)+'</b>'+p.sets.map(s=>'<p class="m">'+rxActivitySummary(s)+'</p>').join('')+'</div></div>').join(''):'<p class="m">No activity recorded yet.</p>')+'</section>';
}
function rxExerciseModel(){
 const el=$('exercise-a3d'),meta=rxMeta(rxSelectedExercise);if(!el)return;
 const rows=RS.muscles({sets:[{ex:meta.n,exerciseId:meta.id,activityType:RA.classify(meta)}]}),worked={};for(const [id,r] of rows)worked[id]={role:r.role,ratio:1};
 A3D.mount(el,d,worked,id=>{const p=$('exercise-muscle-panel'),r=rows.get(id);if(p)p.textContent=r?rxAnatomyName(id)+' · '+r.role:'Select a mapped muscle.';},
 {mode:'trained',sessionRoles:true,allowedGroups:[...rows.keys()]});
}
document.addEventListener('toggle',e=>{const el=e.target;if(!el.matches('[data-exercise-anatomy]'))return;if(el.open)rxExerciseModel();else A3D.unmount?.('exercise-a3d');},true);
document.addEventListener('input',e=>{
 if(e.target.matches('[data-home-note-draft]')){rxNoteDraft=e.target.value;return;}
 const t=e.target;if(!t.dataset.rxEditSet)return;
 const [i,k]=t.dataset.rxEditSet.split(','),w=(d.past||[]).find(x=>(x.id||x.date)===rxSelectedExercise)||(d.past||[]).find(x=>x.date===rxSelectedExercise),s=w?.sets?.[+i];if(!s)return;
 if(k==='distance'&&!s.distanceUnit){s.distanceUnit=rxActivityUnit(s);save();}
 const out=t.closest('section')?.querySelector('[data-activity-edit-derived]');if(out)out.textContent=rxActivityDerived(s);
});

function rxAnalyticsDetailed(name){
 if(RA.classify(rxMeta(name))!=='strength')return rxActivityAnalytics(name);
 const meta=rxMeta(name),matches=s=>meta.id&&s.exerciseId?s.exerciseId===meta.id:s.ex===name;
 const workouts=(d.past||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
 const points=workouts.map(w=>{
  const sets=(w.sets||[]).filter(s=>matches(s)&&RepwisePerformance.valid(s));
  if(!sets.length)return null;
  const rec=RepwisePerformance.records(sets,rwWt);
  return {date:w.date,weight:rec.weight,reps:Math.max(...sets.map(s=>+s.reps)),best:rec.estimated,volume:sets.reduce((a,s)=>a+rwWt(s)*(+s.reps),0),sets:sets.length};
 }).filter(Boolean);
 const all=RepwisePerformance.records(workouts.flatMap(w=>(w.sets||[]).filter(matches)),rwWt);
 const chart=(title,key,suffix)=>'<section class="c"><b>'+title+'</b>'+rxChart(rxTrendPoints(points.map(x=>x[key]),points.map(x=>x.date)),title,suffix)+'</section>';
 return rwHeader(rxEsc(name)+' Performance')+'<section class="c rw-detail-hero"><div class="rw-eyebrow">EXERCISE PERFORMANCE</div><h2>'+rxEsc(name)+'</h2><p class="m">'+points.length+' logged sessions · best weight '+(all.weight?all.weight.toFixed(1)+' '+units:'—')+'</p><p class="m">Estimated strength '+(all.estimated?all.estimated.toFixed(1)+' '+units:'—')+' · Epley estimate, sets of 1–12 reps.</p></section>'+
  (points.length?chart('Weight progression','weight',' '+units)+chart('Repetition progression','reps',' reps')+chart('Estimated strength','best',' '+units)+chart('Training volume','volume',' '+units)+
   '<section class="c"><b>Previous performances</b>'+points.slice().reverse().map(x=>'<div class="rw-list-row"><div><b>'+rxFmtDate(x.date)+'</b><small>'+x.sets+' sets · '+x.weight.toFixed(1)+' '+units+' · up to '+x.reps+' reps</small></div></div>').join('')+'</section>':
   rwEmpty('▥','No performance history','Complete weighted sets to build a progression chart.'));
}
function rxPreferenceRows(){
 const prefs=d.trainingPreferences||{},options={goal:['General fitness','Strength','Muscle growth','Endurance'],experience:['Unspecified','Beginner','Intermediate','Advanced'],equipment:['Any equipment','Bodyweight','Dumbbell','Barbell','Machine','Cable'],preference:['No preference','Compound movements','Isolation movements']};
 return Object.entries(options).map(([key,values])=>'<div class="rw-setting-row"><div class="rw-setting-copy"><span>'+({goal:'Training goal',experience:'Experience level',equipment:'Available equipment',preference:'Exercise preference'}[key])+'</span></div><select class="rw-setting-select" data-rx-pref="'+key+'" aria-label="'+key+'">'+values.map(v=>'<option '+((prefs[key]||values[0])===v?'selected':'')+'>'+v+'</option>').join('')+'</select></div>').join('');
}

function rxHomeProgress(){
 const last=(d.weightLogs||[]).at(-1),weight=last?(last.value*(units==='lb'?2.20462:1)).toFixed(1)+' '+units:d.bw?rxEsc(d.bw)+' '+units:'Log weight';
 const cards=[['bodyweight','↗','Body Weight',weight],['strength','⌁','Strength Index',d.past?.length?'View progression':'Needs workout data'],['library','▤','Exercise Library','Browse movements'],['statistics','▥','Statistics','Volume &amp; balance']];
 return '<h2>Progress</h2><div class="rw-shortcut-grid rx-home-progress">'+cards.map(([id,icon,label,value])=>'<button class="rw-shortcut" data-rx="open|'+id+'"><span class="rw-shortcut-icon">'+icon+'</span><span>'+label+'</span><b>'+value+'</b></button>').join('')+'</div>';
}
function rxHomeCompact(){
 const now=Date.now(),today=(new Date().getDay()+6)%7,monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-today);
 const sessions=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date)),latest=sessions[0];
 const recent=sessions.filter(w=>{const age=now-new Date(w.date).getTime();return age>=0&&age<7*864e5;});
 const sets=recent.reduce((n,w)=>n+(w.sets||[]).filter(rxWorking).length,0),recovery=rxRecovery().filter(x=>x.hasData);
 const avg=recovery.length?Math.round(recovery.reduce((n,x)=>n+x.p,0)/recovery.length)+'%':'—';
 const days=latest?Math.max(0,Math.floor((now-new Date(latest.date).getTime())/864e5)):'—';
 const metric=(label,value,caption,target)=>'<button class="c rx-metric" data-rx="open|'+target+'"><small>'+label+'</small><b>'+value+'</b><span>'+caption+' ›</span></button>';
 const weekDays=new Set(sessions.map(w=>rxLocalISO(w.date)));
 const strip=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,i)=>{const date=new Date(monday);date.setDate(date.getDate()+i);const done=weekDays.has(rxLocalISO(date));return '<div class="'+(i===today?'today':'')+'"><small>'+label+'</small><b>'+date.getDate()+(done?' ·':'')+'</b></div>';}).join('');
 return '<div class="rx-compact-home"><div class="rx-compact-header"><div class="rx-brand"><h1>REPWISE</h1></div><button data-a="settings" aria-label="Settings">⚙</button></div>'+
  '<button class="go rx-start" data-rx="'+(d.now?'continue-session':'home-start')+'">'+(d.now?'Continue Workout':'▶ Start Workout')+'</button>'+
  (d.now?'':'<button class="rw-secondary-action" data-rx="unplanned-start">Start unplanned workout</button>')+
  '<div class="rx-metric-grid">'+metric('Recovery',avg,'Open muscle recovery','recovery')+metric('Sets · 7 days',sets,'Training volume','sets')+metric('Bodyweight · '+units,d.bw?rxEsc(d.bw):'—','Weight history','bodyweight')+metric('Days since workout',days,'Open calendar','history')+'</div>'+
  '<section class="c rx-home-week"><div class="f"><b>This week</b><button data-rx="open|history">Calendar ›</button></div><div class="rx-week-strip">'+strip+'</div></section>'+
  '<h2>Past Sessions</h2>'+((d.past||[]).length?(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,3).map(w=>'<button class="rw-history-session" data-rx="workout|'+rxEsc(w.id||w.date)+'"><span><b>'+rxEsc(w.name||'Workout')+'</b><small>'+rxFmtDate(w.date)+' · '+(w.sets||[]).filter(rxWorking).length+' working sets</small></span><span>›</span></button>').join(''):'<section class="c rx-empty-sessions"><b>No completed workouts yet</b><p class="m">Your recent sessions will appear here after you complete your first workout.</p></section>')+
  '<button class="rw-secondary-action" data-rx="open|sessions">View all sessions</button>'+
  rxHomeProgress()+'<button class="rw-secondary-action rx-home-insights-link" data-rx="open|recovery">Open Insights ›</button>'+rxInsightPreview()+'<button class="rw-secondary-action" data-rx="open|measurements">Body measurements</button></div>';
}
function rxCompactWeek(){
 const days=d.days||[];
 return '<div class="rx-week-strip">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,i)=>{
  const day=days[d.week?.[i]];return '<div><small>'+label+'</small><b title="'+rxEsc(day?.n||'Rest')+'">'+rxEsc(day?(day.n||'Day').slice(0,2).toUpperCase():'—')+'</b></div>';
 }).join('')+'</div>';
}
function rxCompactTraining(){
 const routine=(d.routines||[]).find(r=>r.id===d.rid),days=routine?.days||[],labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 return '<div class="rx-compact-training rw-training-overview"><div class="rw-section-head"><h1>Training</h1><button data-rx="open|history">Calendar &#8250;</button></div>'+
 '<h2>Routine</h2><section class="c rw-routine-selector">'+((d.routines||[]).map(r=>'<button class="rw-routine-choice '+(r.id===d.rid?'on':'')+'" data-rx="routine-activate|'+r.id+'" aria-pressed="'+(r.id===d.rid)+'">'+rxEsc(r.n||'Routine')+'</button>').join('')||'<p class="m">Create a routine to plan your week.</p>')+'</section>'+
 '<section class="c rw-training-plan"><div class="rw-section-head"><h2>Weekly plan</h2><button data-rx="open-active-routine">Edit &#8250;</button></div><div class="rx-week-strip">'+
 labels.map((n,i)=>'<div><small>'+n+'</small><b title="'+rxEsc(days[routine?.week?.[i]]?.n||'Rest')+'">'+rxEsc(days[routine?.week?.[i]]?.n||'Rest')+'</b></div>').join('')+'</div></section>'+
 '<h2>Workouts</h2>'+ (days.map((day,i)=>'<section class="c rw-training-day"><div><b>'+rxEsc(day.n||'Workout')+'</b><small>'+(day.e||[]).length+' exercises · '+rxRoutineCounts([day]).sets+' planned sets</small></div><div class="rw-tile-actions"><button data-rx="day-edit|'+i+'">Edit</button><button class="on" data-rx="start-day|'+i+'">Start</button></div></section>').join('')||'<section class="c"><p class="m">No workout days in this routine.</p></section>')+
 '<section class="c"><h2>Routine management</h2><button data-rx="open-active-routine">Manage active routine</button> <button data-rx="routine-new">New routine</button></section>'+
 '<button class="rw-shortcut" data-rx="open|library"><b>Exercise library &#8250;</b></button>'+
 (!d.now?'<button class="rw-secondary-action" data-rx="unplanned-start">Start unplanned workout</button>':'')+'</div>';
}
const rxAnatomyNames={upper_back:'Upper Back',chest:'Chest',shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',abs:'Abs',obliques:'Obliques',traps:'Trapezius',lats:'Lats',lower_back:'Erectors',quads:'Quads',hamstrings:'Hamstrings',glutes:'Glutes',calves:'Calves',teres_major:'Lats',infraspinatus:'Rotator Cuff'};
function rxAnatomyName(group){return rxAnatomyNames[group]||String(group||'').replaceAll('_',' ');}
function rxAnatomyReturn(mode){return '<button class="rw-secondary-action" data-rx="anatomy-return|'+mode+'">‹ Back to full anatomy</button>';}

function rxHeadLabel(h){return h.label||window.REPWISE_ANATOMY_AUDIT?.labels?.[h.id]||h.short;}
function rxHeadSummary(group,period=rxTrainingPeriod){
 const heads=window.REPWISE_ANATOMY_AUDIT?.HEAD_DETAIL?.[group]||[];
 const now=new Date(),start=new Date(now);start.setHours(0,0,0,0);let end=now.getTime()+1;
 if(period==='week'||period==='previous'){
  start.setDate(start.getDate()-((start.getDay()+6)%7));
  if(period==='previous'){end=start.getTime();start.setDate(start.getDate()-7);}
 }else if(period!=='all')start.setDate(start.getDate()-Math.max(0,Number(period)-1));
 return window.RepwiseHeadTargeting.summarize({catalog:window.RepwiseExerciseCatalog,workouts:d.past||[],group,heads,from:period==='all'?-Infinity:start.getTime(),to:end});
}
function rxHeadLinks(group,mode){
 const heads=window.REPWISE_ANATOMY_AUDIT?.HEAD_DETAIL?.[group]||[];
 if(!heads.length)return '';
 const summary=mode==='trained'?rxHeadSummary(group):null;
 return '<section class="c"><b>Muscle sections</b>'+(summary?'<p class="m">Mapped working sets in the selected period. A set can count for more than one section.</p>':'')+
 '<div class="rx-head-list">'+heads.map(h=>{
  const r=summary?.rows.find(x=>x.id===h.id);
  return '<button data-rx="head-open|'+mode+'|'+group+'|'+h.id+'"><span>'+rxEsc(rxHeadLabel(h))+(r?'<small>'+(!r.supported?'Mapping unavailable':r.sets+' mapped sets'+(r.shared?' · shared mapping':''))+'</small>':'')+'</span><span>&rsaquo;</span></button>';
 }).join('')+'</div>'+(summary?.unclassifiedSets?'<p class="m">'+summary.unclassifiedSets+' logged group sets lack a section mapping.</p>':'')+'</section>';
}
function rxHeadView(value){
 const [mode,group,id]=String(value).split('|'),heads=window.REPWISE_ANATOMY_AUDIT?.HEAD_DETAIL?.[group]||[],h=heads.find(x=>x.id===id);
 if(!h)return rwHeader('Muscle section')+'<p class="m">Section unavailable.</p>';
 const r=mode==='trained'?rxHeadSummary(group).rows.find(x=>x.id===id):null;
 return rwHeader(rxEsc(rxHeadLabel(h)))+'<button class="rw-secondary-action" data-rx="back">Back to overall '+rxEsc(rxAnatomyName(group))+' details</button>'+
 '<section class="c"><b>'+rxEsc(rxHeadLabel(h))+'</b><p class="m">'+rxEsc(h.note||'')+'</p></section>'+
 (mode==='trained'?'<section class="c"><b>Exercise targeting</b>'+
 (!r?.supported?'<p class="m">Section mapping unavailable in the exercise catalog.</p>':
 '<p>'+r.sets+' mapped working '+(r.sets===1?'set':'sets')+' · '+r.sessions+' '+(r.sessions===1?'session':'sessions')+'</p>'+
 (r.exercises.length?r.exercises.map(t=>'<div class="rw-list-row"><div><span>'+rxEsc(t.name)+'</span><small>'+rxEsc(t.role)+(t.note?' · '+rxEsc(t.note):'')+'</small></div><b>'+t.sets+' sets</b></div>').join(''):'<p class="m">No logged working sets with this section tag in the selected period.</p>'))+
 '<p class="m">'+(r?.shared?'This mapping covers the whole gastrocnemius; individual heads cannot be separated. ':'')+'Counts reflect tagged exercises, not measured activation or a percentage of training. Technique and other sections also contribute.</p></section>':
 '<section class="c"><p class="m">Recovery is shown for the overall muscle.</p><button class="rw-secondary-action" data-rx="open|most-trained">Explore targeting in Most Trained</button></section>')+
 '<section class="c"><b>Other sections</b><div class="rx-head-list">'+heads.map(x=>'<button aria-pressed="'+(x.id===id)+'" data-rx="head-switch|'+mode+'|'+group+'|'+x.id+'"><span>'+rxEsc(rxHeadLabel(x))+'</span><span>'+(x.id===id?'Selected':'&rsaquo;')+'</span></button>').join('')+'</div></section>';
}
function rxTrainedMuscleView(group){
 const rows=rxTrainingDistribution(rxTrainingPeriod).filter(r=>r.group===group);
 return rwHeader(rxEsc(rxAnatomyName(group))+' · Most Trained')+rxAnatomyReturn('most-trained')+
 '<section class="c"><b>Training contribution</b><p class="m">'+rxEsc(rxTrainingPeriod)+' · estimated from logged working sets.</p>'+
 (rows.map(r=>'<div class="rw-list-row"><div><b>'+rxEsc(r.name)+'</b><small>'+r.sets.toFixed(1)+' weighted sets · '+r.sessions+' sessions</small><small>'+r.exercises.map(rxEsc).join(', ')+'</small></div></div>').join('')||'<p class="m">No mapped training data is available for this muscle in this period.</p>')+'</section>';
}
function rxHome(){
 const now=new Date(),today=(now.getDay()+6)%7,dayIndex=d.week?.[today],planned=d.days?.[dayIndex];
 const monday=new Date(now);monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-today);
 const sessions=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
 const week=sessions.filter(w=>new Date(w.date)>=monday&&new Date(w.date)<=now);
 const activeDays=new Set(week.map(w=>rxLocalISO(w.date)));
 const latest=sessions[0],recovery=rxRecovery().filter(x=>x.hasData);
 const avg=recovery.length?Math.round(recovery.reduce((a,x)=>a+x.p,0)/recovery.length):null;
 const action=d.now?'<button class="go" data-rx="continue-session">Continue workout</button>':
   planned?'<button class="go" data-rx="start-day|'+dayIndex+'">Start planned workout</button>':
   '<button class="go" data-a="menu">Start workout</button>';
 return `<div class="f"><div class="f"><img class="rw-home-logo" src="icon-180.png" alt="REPWISE logo" width="38" height="38"><div><h1>REPWISE</h1><span class="m">Training, recovery &amp; progress</span></div></div><button data-a="settings" aria-label="Settings">⚙</button></div>
 <section class="c rx-dashboard-hero"><div class="rw-eyebrow">${rxEsc(now.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}))}</div>
 <h1>Home</h1><p class="m">${d.now?'Your workout is in progress.':planned?'Today’s plan · '+rxEsc(planned.n||'Workout day'):'No workout scheduled today.'}</p>
 ${action}${d.now||planned?'':'<button class="rw-secondary-action" data-rw="unplanned">Start an unplanned workout</button>'}</section>
 <section class="c"><div class="f"><b>This week</b><button data-rx="open|history">Calendar ›</button></div>
 <p class="m">${week.length} workouts · ${activeDays.size} training days</p>
 <div class="rx-week-strip">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,i)=>{const date=new Date(monday);date.setDate(date.getDate()+i);const done=activeDays.has(rxLocalISO(date));return `<div class="${i===today?'today':''}"><small>${label}</small><b>${done?'✓':date.getDate()}</b></div>`}).join('')}</div></section>
 <button class="rw-secondary-action" data-rx="open|recovery">Open Insights</button>
 <h2>Recent workout</h2>${latest?`<button class="rw-history-session" data-rx="workout|${rxEsc(latest.id||latest.date)}"><span><b>${rxEsc(latest.name||'Workout')}</b><small>${rxFmtDate(latest.date)} · ${(latest.sets||[]).filter(rxWorking).length} working sets</small></span><span>›</span></button>`:'<section class="c"><p class="m">Your completed workouts will appear here.</p></section>'}
 <button class="rw-secondary-action" data-rx="open|sessions">View all sessions</button>
 ${rxInsightPreview()}<h2>Progress</h2><div class="rw-shortcut-grid">
 ${[['bodyweight','Bodyweight'],['statistics','Statistics'],['measurements','Measurements'],['library','Exercise library']].map(([id,label])=>`<button class="rw-shortcut" data-rx="open|${id}"><b>${label} ›</b></button>`).join('')}</div>`;
}
const rxHomeBase=home;
home=rxHome;

function rxRecoveryView(){
 const all=rxRecovery(),has=all.filter(x=>x.hasData),avg=has.length?Math.round(has.reduce((a,x)=>a+x.p,0)/has.length):null;
 return `<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back">‹</button><h1>Muscle Recovery</h1></div><section class="c rw-detail-hero"><div class="rw-eyebrow">CURRENT RECOVERY</div><div class="rw-detail-value">${avg===null?'—':avg+'%'} <small>average of trained muscles</small></div><p class="m">Estimates are based on logged sets, effort, warm-ups, primary/secondary involvement and accumulated recent training. They are guidance, not a direct measurement of tissue recovery.</p></section><div id="a3d"></div><section class="c"><b>Muscle status</b>${all.map(x=>`<button class="rw-muscle-stat" data-rx="muscle|${rxEsc(x.m)}"><span>${rxEsc(x.m)}${x.hasData?'':' · no data'}</span><span>${x.hasData?x.p+'%':'—'}</span></button><div class="bar"><i style="width:${x.hasData?x.p:0}%;background:${!x.hasData?'#555':x.p>=85?'#22C55E':x.p>=50?'#F59E0B':'#EF4444'}"></i></div>`).join('')}</section><p class="m">Green: estimated ready · Amber: partial recovery · Red: allow more recovery · Grey: no training data.</p><section class="c"><b>How recovery is estimated</b><p class="m">REPWISE combines muscle-specific baseline time constants with accumulated set stimulus. Working sets contribute fully; warm-ups contribute a smaller amount. Repetitions, load relative to your logged exercise history, RIR / failure, exercise muscle involvement and repeated sessions affect the estimate. Primary muscles receive full attribution; secondary muscles receive fractional attribution.</p><p class="m">This is an evidence-informed training-load heuristic, not a direct measurement of muscle repair or readiness. Individual recovery varies with sleep, nutrition, stress, training history and other factors that this app cannot measure.</p><p class="m"><a href="https://pubmed.ncbi.nlm.nih.gov/38689583/" target="_blank" rel="noopener">2024 recovery review</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/41343037/" target="_blank" rel="noopener">2025 volume / fractional-set meta-regression</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/38970765/" target="_blank" rel="noopener">2024 RIR meta-regressions</a></p></section>`;
}
function rxRecoverySummary(selected){
 const anatomyMap={shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',chest:'Chest',abs:'Abs',traps:'Trapezius',lats:'Lats',lower_back:'Erectors',quads:'Quads',hamstrings:'Hamstrings',calves:'Calves',glutes:'Glutes',obliques:'Obliques',teres_major:'Teres major',infraspinatus:'Infraspinatus'};
 if(selected){const muscle=anatomyMap[selected];if(!muscle)return '<section class="c"><b>Body remainder</b><p class="m">This area is not segmented into an individual muscle in the supplied model, so REPWISE cannot report a specific recovery value for it.</p></section>';const x=rxRecoveryForMuscle(muscle),status=!x.hasData?'No recorded training':x.p>=85?'Recovered':x.p>=50?'Partially recovered':'Needs recovery';return '<section class="c rw-recovery-selection"><div class="f"><b>'+rxEsc(muscle)+'</b><span class="m">'+status+'</span></div><div class="rw-detail-value">'+(x.hasData?x.p+'%':'—')+' <small>estimated recovery</small></div><div class="bar"><i style="width:'+(x.hasData?x.p:0)+'%;background:'+(!x.hasData?'#555':x.p>=85?'#22C55E':x.p>=50?'#F59E0B':'#EF4444')+'"></i></div><p class="m">'+(x.hasData?(x.h?'About '+x.h+' hours remaining in this estimate.':'No additional recovery time estimated.'):'No completed sets have been attributed to this muscle.')+'</p><p class="m">'+(x.hasData?'Effective sets in the last 7 days: '+x.weeklySets+' · stimulus: '+x.stimulus+'.':'Complete a workout involving this muscle to populate its estimate.')+'</p></section>';}
 const needs=rxRecovery().filter(x=>x.hasData&&x.p<85).sort((a,b)=>a.p-b.p);if(!needs.length)return '<section class="c rw-recovery-selection"><b>Muscles needing recovery</b><p class="m">No recorded muscles currently need additional recovery.</p></section>';
 return '<section class="c rw-recovery-selection"><b>Muscles needing recovery</b><p class="m">Tap a listed muscle or select one on the model for details.</p>'+needs.map(x=>'<button class="rw-muscle-stat" data-rx="muscle|'+rxEsc(x.m)+'"><span>'+rxEsc(x.m)+'</span><span>'+x.p+'%</span></button><div class="bar"><i style="width:'+x.p+'%;background:'+(x.p>=50?'#F59E0B':'#EF4444')+'"></i></div>').join('')+'</section>';
}
const rxRecoveryViewBase=rxRecoveryView;
rxRecoveryView=function(){const html=rxRecoveryViewBase();return html.replace(/<section class="c"><b>Muscle status<\/b>[\s\S]*?<\/section>/,'<div id="rx-recovery-muscle-summary">'+rxRecoverySummary(null)+'</div>');};
function rxMuscleDetail(m){const x=rxRecoveryForMuscle(m);return `${rwHeader(rxEsc(m)+' Recovery')}<section class="c rw-detail-hero"><div class="rw-eyebrow">${rxEsc(x.status.toUpperCase())}</div><div class="rw-detail-value">${x.hasData?x.p+'%':'—'} <small>recovered estimate</small></div><p class="m">${x.hasData?x.h?`Approximately ${x.h} hours remaining in this estimate.`:'Estimated recovered.' :'No logged sets have been attributed to this muscle yet.'}</p><div class="rw-stat-grid"><div class="rw-stat-tile"><span class="m">Stimulus units</span><b>${x.hasData?x.stimulus:'—'}</b></div><div class="rw-stat-tile"><span class="m">Effective sets · 7D</span><b>${x.hasData?x.weeklySets:'—'}</b></div></div></section>${x.sessions.length?`<section class="c"><b>Exercises contributing to fatigue</b>${x.sessions.slice(0,8).map(s=>`<div class="rw-list-row"><div><b>${rxEsc(s.w.name||'Workout')}</b><small>${rxFmtDate(s.w.date)} · ${s.s.length} sets · stimulus ${s.stimulus.toFixed(1)}</small><small>${[...new Set(s.s.map(z=>z.ex))].map(rxEsc).join(', ')}</small></div></div>`).join('')}</section>`:rwEmpty('◌','No recovery history','Complete a workout with this muscle involved to populate this page.')}`;}
function rxSetsView(){const rows=rxDailySeries(),total=rows.reduce((a,x)=>a+x.sets,0),volume=rows.reduce((a,x)=>a+x.volume,0),last=rows.at(-1),first=rows[0];return `${rwHeader('Training Sets')}${rxRangeButtons()}<div class="rw-stat-grid"><div class="c rw-stat-tile"><span class="m">Working sets</span><b>${total}</b></div><div class="c rw-stat-tile"><span class="m">Training volume</span><b>${Math.round(volume).toLocaleString()} ${units}</b></div><div class="c rw-stat-tile"><span class="m">Training days</span><b>${rows.length}</b></div><div class="c rw-stat-tile"><span class="m">Volume change</span><b>${first&&last&&first.volume?`${last.volume>=first.volume?'+':''}${Math.round(last.volume-first.volume).toLocaleString()}`:'—'}</b></div></div><section class="c"><b>Working sets over time</b>${rxChart(rxTrendPoints(rows.map(x=>x.sets),rows.map(x=>x.date)),'Working sets',' sets')}<p class="m">Only completed working sets are counted. Warm-up sets are excluded.</p></section><section class="c"><b>Volume over time</b>${rxChart(rxTrendPoints(rows.map(x=>x.volume),rows.map(x=>x.date)),'Training volume',` ${units}`)}<p class="m">Volume is logged weight × reps, converted to your selected unit where possible.</p></section>${rows.length?`<section class="c"><b>Daily training log</b>${rows.slice().reverse().map(x=>`<div class="rw-list-row"><div><b>${rxFmtDate(x.date)}</b><small>${x.sets} working sets · ${Math.round(x.volume).toLocaleString()} ${units} volume</small></div></div>`).join('')}</section>`:rwEmpty('▥','No training data yet','Complete workouts to build your sets and volume trends.')}`;}
function rxBodyweightView(){const logs=(d.weightLogs||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).filter(x=>!rxRange||Date.now()-new Date(x.date).getTime()<=rxRange*864e5),factor=units==='lb'?2.20462:1,vals=logs.map(x=>x.value*factor),last=logs.at(-1),first=logs[0],delta=last&&first?last.value-first.value:0,current=last?(last.value*factor).toFixed(1):(d.bw!==''&&d.bw!=null?Number(d.bw).toFixed(1):'—');return `${rwHeader('Bodyweight')}${rxRangeButtons()}<section class="c rw-detail-hero"><div class="rw-eyebrow">CURRENT BODYWEIGHT</div><div class="rw-detail-value">${current} <small>${units}</small></div><p class="m">${last&&logs.length>1?`${delta>=0?'+':''}${(delta*factor).toFixed(1)} ${units} since first visible entry`:'Record weigh-ins to see your change over time.'}</p>${rxChart(rxTrendPoints(vals,logs.map(x=>x.date)),'Bodyweight',` ${units}`)}</section><section class="c"><b>Log bodyweight</b><div class="rw-form-row"><label class="rw-field">Weight (${units})<input id="rx-weight" type="number" min="0" step=".1" placeholder="e.g. 82.4"></label><label class="rw-field">Date<input id="rx-weight-date" type="date" value="${rxToday()}"></label></div><button class="go" data-rx="save-weight">Save measurement</button></section><section class="c"><b>Previous weigh-ins</b>${logs.length?logs.slice().reverse().map(x=>`<div class="rw-list-row"><div><b>${(x.value*factor).toFixed(1)} ${units}</b><small>${rxFmtDate(x.date)}</small></div><button class="rw-icon-button" data-rx="delete-weight|${rxEsc(x.id)}">×</button></div>`).join(''):rwEmpty('＋','No weigh-ins yet','Your weight history will appear here.')}</section>`;}
const rxMeasurements=['Chest','Left Arm','Right Arm','Left Forearm','Right Forearm','Waist','Hips','Left Thigh','Right Thigh','Left Calf','Right Calf','Neck'];
function rxMeasurementsView(){d.measurementLogs=Array.isArray(d.measurementLogs)?d.measurementLogs:[];const logs=d.measurementLogs.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)),metric=rxMeasurement,vals=logs.filter(x=>x.values?.[metric]!=null).map(x=>+x.values[metric]),latest=vals.at(-1),first=vals[0];return `${rwHeader('Body Measurements')}<section class="c rw-detail-hero"><div class="rw-eyebrow">MEASUREMENT TREND</div><div class="rw-detail-value">${latest!=null?latest.toFixed(1):'—'} <small>cm · ${rxEsc(metric)}</small></div><p class="m">${latest!=null&&vals.length>1?`${(latest-first)>=0?'+':''}${(latest-first).toFixed(1)} cm since first entry`:'Log measurements over time to see physical changes.'}</p>${rxChart(vals,metric,' cm')}</section><section class="c"><b>Choose measurement</b><div class="chips">${rxMeasurements.map(m=>`<button class="${m===metric?'on':''}" data-rx="measurement|${rxEsc(m)}">${rxEsc(m)}</button>`).join('')}</div></section><section class="c"><b>Record measurements</b><label class="rw-field">Date<input id="rx-measure-date" type="date" value="${rxToday()}"></label><div class="rw-form-row">${rxMeasurements.map(m=>`<label class="rw-field">${rxEsc(m)} (cm)<input type="number" min="0" step=".1" inputmode="decimal" data-rx-measure="${rxEsc(m)}" placeholder="Optional"></label>`).join('')}</div><button class="go" data-rx="save-measurements">Save measurements</button></section><section class="c"><b>Measurement history</b>${logs.length?logs.slice().reverse().map(x=>`<div class="rw-list-row"><div><b>${rxFmtDate(x.date)}</b><small>${rxMeasurements.filter(m=>x.values?.[m]!=null).map(m=>`${m}: ${x.values[m]} cm`).join(' · ')||'No values'}</small></div><button class="rw-icon-button" data-rx="delete-measure|${rxEsc(x.id)}">×</button></div>`).join(''):rwEmpty('⌁','No measurements recorded','Your measurements are stored alongside your workout history.')}</section>`;}
function rxYearActivity(byDay,selected){
 const end=new Date();end.setHours(12,0,0,0);const start=new Date(end);start.setDate(start.getDate()-364);
 const months=[];for(let cursor=new Date(start.getFullYear(),start.getMonth(),1,12);cursor<=end;cursor=new Date(cursor.getFullYear(),cursor.getMonth()+1,1,12)){
  const y=cursor.getFullYear(),m=cursor.getMonth(),count=new Date(y,m+1,0).getDate(),offset=(cursor.getDay()+6)%7;
  const cells=Array.from({length:offset},()=>'<span aria-hidden="true"></span>');
  for(let day=1;day<=count;day++){
   const date=new Date(y,m,day,12),key=date.toDateString(),n=byDay.get(key)||0;
   if(date<start||date>end){cells.push('<span aria-hidden="true"></span>');continue;}
   cells.push('<button type="button" class="'+(n?'hit ':'')+(key===end.toDateString()?'today ':'')+(key===selected?'sel':'')+'" data-rx="date|'+rxEsc(key)+'" aria-label="'+rxEsc(key)+(n?', '+n+' workouts':'')+'"></button>');
  }
  months.push('<div class="rw-year-month"><small>'+rxEsc(cursor.toLocaleDateString(undefined,{month:'short',year:'numeric'}))+'</small><div class="rw-year-days">'+cells.join('')+'</div></div>');
 }
 return '<div class="rw-year-months">'+months.join('')+'</div>';
}
function rxHistoryViewBase(){const y=month.getFullYear(),m=month.getMonth(),byDay=new Map();(d.past||[]).forEach(w=>{const k=rxDateKey(w.date);byDay.set(k,(byDay.get(k)||0)+1);});const done=new Set(byDay.keys()),selected=sel||'',list=selected?(d.past||[]).filter(w=>rxDateKey(w.date)===selected):(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,3);const blanks=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate();const monthCells=Array.from({length:blanks},()=>'<span></span>').join('')+Array.from({length:days},(_,i)=>{const key=new Date(y,m,i+1).toDateString(),n=byDay.get(key)||0,today=new Date().toDateString()===key;return `<button class="${n?'on':''} ${today?'today':''} ${selected===key?'sel':''}" data-rx="date|${rxEsc(key)}" aria-label="${rxEsc(key)}${n?`, ${n} workouts`:''}">${i+1}</button>`}).join('');const activity=rxYearActivity(byDay,selected);return `${rwHeader('History')}<section class="c"><div class="f"><button data-rx="month|prev" aria-label="Previous month">‹</button><b>${month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</b><button data-rx="month|next" aria-label="Next month">›</button></div><div class="g">${'SMTWTFS'.split('').map(x=>`<span class="m">${x}</span>`).join('')}${monthCells}</div></section><section class="c"><div class="f"><b>365-day activity</b><span class="m">${new Set([...byDay.keys()].filter(k=>{const age=Date.now()-new Date(k).getTime();return age>=0&&age<365*864e5})).size} active days</span></div>${activity}<p class="m">Select a date to view its workouts. Select it again to return to recent sessions.</p></section><div class="f"><h2>Workout Details</h2></div>${list.length?list.map(w=>`<button class="rw-history-session" data-rx="workout|${rxEsc(w.id||w.date)}"><span><b>${rxEsc(w.name||'Workout')}</b><small>${rxFmtDate(w.date)} · ${(w.sets||[]).filter(rxWorking).length} working sets · ${w.mins||0} min</small></span><span>›</span></button>`).join(''):rwEmpty('⌁',selected?'No workout on this date':'No workouts yet',selected?'Choose another date or clear the selection.':'Completed workouts will appear here.')}`;}
function rxSessionsViewBase(){const list=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date));return `${rwHeader('Previous Sessions')}${list.length?list.map(w=>`<button class="rw-history-session" data-rx="workout|${rxEsc(w.id||w.date)}"><span><b>${rxEsc(w.name||'Workout')}</b><small>${rxFmtDate(w.date)} · ${(w.sets||[]).filter(rxWorking).length} working sets · ${w.mins||0} min</small></span><span>›</span></button>`).join(''):rwEmpty('⌁','No sessions yet','Your last three sessions will appear here after you start training.')}`;}
function rxGroupedSessions(workouts){
 const years=new Map();
 for(const w of workouts.slice().sort((a,b)=>new Date(b.date)-new Date(a.date))){
  const d0=new Date(w.date);if(isNaN(d0))continue;const y=d0.getFullYear(),m=d0.getMonth();
  if(!years.has(y))years.set(y,new Map());const months=years.get(y);if(!months.has(m))months.set(m,[]);months.get(m).push(w);
 }
 return [...years].map(([year,months],yi)=>'<details class="rw-history-year" '+(yi===0?'open':'')+'><summary>'+year+'</summary>'+
 [...months].map(([m,ws],mi)=>'<details class="rw-history-month" '+(yi===0&&mi===0?'open':'')+'><summary>'+new Date(year,m,1).toLocaleDateString(undefined,{month:'long'})+' · '+ws.length+'</summary>'+
 ws.map(w=>'<button class="rw-history-session" data-rx="workout|'+rxEsc(w.id||w.date)+'"><span><b>'+rxEsc(w.name||'Workout')+'</b><small>'+rxFmtDate(w.date)+' · '+(w.sets||[]).filter(rxWorking).length+' working sets</small></span><span>›</span></button>').join('')+'</details>').join('')+'</details>').join('');
}
function rxHistoryView(){
 const html=rxHistoryViewBase(),marker='<div class="f"><h2>Workout Details</h2></div>',i=html.indexOf(marker);
 if(i<0||sel||!(d.past||[]).length)return html;
 return html.slice(0,i)+marker+rxGroupedSessions(d.past);
}
function rxSessionsView(){return ((d.past||[]).length?rwHeader('Previous Sessions')+rxGroupedSessions(d.past):rxSessionsViewBase())+((d.past||[]).length?rxClearWorkoutsControl():'');}
function rxWorkoutDetail(id){return rxReportDetail(id);}
function rxWorkoutEdit(id){
 const w=(d.past||[]).find(x=>(x.id||x.date)===id)||(d.past||[]).find(x=>x.date===id);if(!w)return rxWorkoutDetail(id);
 return window.SetvuWorkoutEditor.render(w,{unit:units,catalog:rxCatalog,equipment:(name)=>{const m=rxMeta(name);return m.equipment||m.eq||'';},
 makeSet:x=>{const m=rxMeta(x.n);return {ex:x.n,exerciseId:m.id||null,m:m.primary?.[0]||m.group,activityType:RA.classify(m),primaryMuscles:m.primary,secondaryMuscles:(m.secondary||[]).map(y=>typeof y==='string'?y:y.m),muscles:rxWeights(m),unit:units};},
 onSave:updated=>{const i=d.past.indexOf(w);if(i<0){window.REPWISE_TOAST('Workout no longer exists.','warning');return;}d.past[i]=updated;rxEditingWorkout=false;save();draw();$('v').scrollTop=0;window.REPWISE_TOAST('Workout saved.');},
 onCancel:()=>{rxEditingWorkout=false;draw();$('v').scrollTop=0;},
 onDelete:()=>{d.past=d.past.filter(x=>x!==w);if(d.completionReceiptId===(w.id||w.date)){d.completionReceiptId=null;d.pendingCompletion=null;}rxEditingWorkout=false;save();if(rxStack.length)rxBack();else{rxScreen='dashboard';tab='Home';view='';rwScreen='';subScreen=null;draw();$('v').scrollTop=0;}window.REPWISE_TOAST('Workout deleted.');}});
}
let rxReceiptGroup=null,rxReceiptHead=null,rxInsightWorkoutId=null,rxDiscardArmed=false,rxLiveDiscardArmed=false;

function rxInsightWorkout(){return (d.past||[]).find(w=>String(w.id||w.date)===String(rxInsightWorkoutId))||d.pendingCompletion||null;}
function rxWorkoutInsightRows(w=rxInsightWorkout()){
 const rows=new Map();
 for(const s of (w?.sets||[]).filter(rxWorking)){
  const record=window.RepwiseExerciseCatalog?.byId.get(s.exerciseId)||window.RepwiseExerciseCatalog?.find(s.ex);
  const parts=record?.mapping?.contributions||[];
  const seen=new Set();
  for(const p of parts){const group=p.groupId.replace(/^group\./,'');if(!rxAnatomyNames[group]||!(Number(p.weight)>0)||seen.has(group))continue;seen.add(group);
   const row=rows.get(group)||{name:rxAnatomyName(group),sets:0,exercises:new Map()};row.sets+=Number(p.weight)||0;
   const ex=row.exercises.get(s.ex)||{name:s.ex,sets:0,role:p.role};ex.sets++;row.exercises.set(s.ex,ex);rows.set(group,row);
  }
  if(!parts.length)for(const p of s.muscles||[]){const name=typeof p==='string'?p:p.m,group=rxGroupKeys[name];if(!rxAnatomyNames[group]||seen.has(group))continue;seen.add(group);
   const row=rows.get(group)||{name:rxAnatomyName(group),sets:0,exercises:new Map()};row.sets+=typeof p==='string'?.45:(+p.w||0);
   const ex=row.exercises.get(s.ex)||{name:s.ex,sets:0,role:'recorded'};ex.sets++;row.exercises.set(s.ex,ex);rows.set(group,row);
  }
 }
 return rows;
}
function rxReceiptHeads(group){
 const sourceGroup=group==='upper_back'?'traps':group,heads=window.REPWISE_ANATOMY_AUDIT?.HEAD_DETAIL?.[sourceGroup]||[];
 return window.RepwiseHeadTargeting.summarize({catalog:window.RepwiseExerciseCatalog,workouts:[rxInsightWorkout()].filter(Boolean),group:sourceGroup,heads}).rows;
}
function rxUnmappedWorkoutGroups(w=rxInsightWorkout()){
 const catalog=window.RepwiseExerciseCatalog,groups=new Set();
 for(const s of (w?.sets||[]).filter(rxWorking)){
  const record=catalog?.byId.get(s.exerciseId)||catalog?.find(s.ex);
  for(const part of record?.mapping?.contributions||[]){
   const group=part.groupId.replace(/^group\./,'');
   if(Number(part.weight)>0&&!rxAnatomyNames[group])groups.add(catalog.groupNames[part.groupId]||group.replaceAll('_',' '));
  }
 }
 return [...groups];
}
function rxWorkoutInsightView(){
 return '<div class="rw-page-head"><button class="rw-back" data-rx="workout-insights-back" aria-label="Back to workout">‹</button><h1>Workout insights</h1></div><p class="m">Explore muscles mapped to this workout’s working sets.</p><div id="a3d" class="rw-3d"></div><section class="c" id="rx-receipt-panel"></section><button class="rw-secondary-action" data-rx="workout-insights-back">Back to workout</button>';
}
function rxReceiptPanel(){
 const el=$('rx-receipt-panel');if(!el)return;
 const rows=rxWorkoutInsightRows(),row=rows.get(rxReceiptGroup);
 if(!row){const unmapped=rxUnmappedWorkoutGroups();el.innerHTML='<b>Worked muscles</b>'+(rows.size?[...rows].map(([g,r])=>'<button class="rw-muscle-stat" data-receipt-group="'+g+'">'+rxEsc(r.name)+' ›</button>').join(''):'<p class="m">No supported muscle mappings for this workout.</p>')+(unmapped.length?'<p class="m">No matching model region for: '+unmapped.map(rxEsc).join(', ')+'.</p>':'');return;}
 const heads=rxReceiptHeads(rxReceiptGroup),head=heads.find(h=>h.id===rxReceiptHead);
 el.innerHTML='<b>'+rxEsc(row.name)+'</b><p class="m">Mapped working-set contribution · '+row.sets.toFixed(1)+'</p>'+
 [...row.exercises.values()].map(x=>'<div class="rw-list-row"><span>'+rxEsc(x.name)+' · '+rxEsc(x.role)+'</span><b>'+x.sets+' sets</b></div>').join('')+
 (heads.length?'<h3>Muscle sections</h3><div class="rx-head-list">'+heads.map(h=>'<button data-rx="receipt-head|'+h.id+'" '+(!h.sets?'disabled':'')+' aria-pressed="'+(h.id===rxReceiptHead)+'"><span>'+rxEsc(window.REPWISE_ANATOMY_AUDIT.labels[h.id]||h.id)+'</span><small>'+(h.sets?h.sets+' tagged sets':'No mapped sets')+'</small></button>').join('')+'</div>':'')+
 (head?'<h3>'+rxEsc(window.REPWISE_ANATOMY_AUDIT.labels[head.id]||head.id)+'</h3><p>'+head.sets+' tagged working sets</p>'+(head.shared?'<p class="m">Shared calf mapping cannot distinguish these heads.</p>':'')+head.exercises.map(x=>'<div class="rw-list-row"><span>'+rxEsc(x.name)+'</span><b>'+x.sets+' sets</b></div>').join('')+'<p class="m">Tags indicate possible emphasis, not measured activation.</p>':'');
}
function rxMountWorkoutInsights(){
 const rows=rxWorkoutInsightRows(),max=Math.max(1,...[...rows.values()].map(r=>r.sets)),worked={},allowedHeads={};
 for(const [group,r] of rows){worked[group]={sets:r.sets.toFixed(1),ratio:r.sets/max,name:r.name};allowedHeads[group]=rxReceiptHeads(group).filter(h=>h.sets>0).map(h=>h.id);}
 const select=group=>{rxReceiptGroup=rows.has(group)?group:null;rxReceiptHead=null;rxReceiptPanel();};
 A3D.mount($('a3d'),d,worked,select,{mode:'trained',allowedGroups:[...rows.keys()],allowedHeads,initialGroup:rxReceiptGroup,onOpen:select,onHead:id=>{rxReceiptHead=id;rxReceiptPanel();}});
 rxReceiptPanel();
}
function rxCompletionView(){const w=d.pendingCompletion;if(!w)return `${rwHeader('Workout Complete')}${rwEmpty('✓','No completed workout','Return to Home to continue.')}`;const sets=w.sets||[],volume=sets.filter(rxWorking).reduce((a,s)=>a+(+s.wt||0)*(+s.reps||0),0);return `${rwHeader('Workout Complete')}<section class="c rw-complete-card"><div class="rw-complete-mark">✓</div><div class="rw-eyebrow">SAVED TO HISTORY</div><h2>${rxEsc(w.name)}</h2><p class="m">${rxFmtDate(w.date)} · ${w.mins} min · ${sets.filter(rxWorking).length} working sets</p><div class="rw-stat-grid"><div class="rw-stat-tile"><span class="m">Exercises</span><b>${new Set(sets.map(s=>s.ex)).size}</b></div><div class="rw-stat-tile"><span class="m">Volume</span><b>${Math.round(volume).toLocaleString()} ${units}</b></div></div></section><section class="c"><b>How recovered / ready did you feel?</b><p class="m">Rate your overall readiness today from 1 to 10.</p><div class="chips">${Array.from({length:10},(_,i)=>i+1).map(n=>`<button class="${w.recoveryRating===n?'on':''}" data-rx="rating|${n}">${n}</button>`).join('')}</div><label class="rw-field" style="margin-top:12px"><input type="checkbox" data-rx-complete="lowEnergy" ${w.lowEnergy?'checked':''}> Low energy during this session</label><label class="rw-field" style="margin-top:12px">How did it feel?<select data-rx-complete="feel"><option value="">Choose (optional)</option>${['Great','Good','Average','Tired','Low energy'].map(x=>`<option ${w.feel===x?'selected':''}>${x}</option>`).join('')}</select></label><label class="rw-field" style="margin-top:12px">Session notes<textarea rows="4" data-rx-complete="notes" placeholder="Performance, fatigue, anything to remember...">${rxEsc(w.notes||'')}</textarea></label></section><button class="go" data-rx="completion-insights">Workout insights</button><button class="rw-secondary-action" data-rx="completion-home">Return home</button><button class="rw-danger rx-discard-completion" data-rx="discard-completion">${rxDiscardArmed?'Confirm discard':'Discard workout'}</button>${rxDiscardArmed?'<button class="rw-secondary-action" data-rx="cancel-discard">Cancel</button>':''}`;}
function rxPlanSets(ex){if(!Array.isArray(ex.planSets)||!ex.planSets.length){const count=Math.max(1,Math.min(15,+ex.s||3)),reps=parseInt(ex.t,10)||8;ex.planSets=Array.from({length:count},()=>({wt:'',reps,rir:2,w:false}));}return ex.planSets;}
function rxExerciseSearch(context){const term=rxSearchTerm.toLowerCase(),items=window.RW_EQUIPMENT_PRIORITIZE(rxCatalog.filter(x=>!term||(`${x.n} ${x.group} ${x.equipment||''} ${x.movementFamily||''} ${(x.primary||[]).join(' ')} ${(x.secondary||[]).map(y=>y.m).join(' ')}`).toLowerCase().includes(term))).slice(0,80);return `<section class="c rx-search-box"><b>Add Exercise</b><input id="rx-ex-search" value="${rxEsc(rxSearchTerm)}" placeholder="Search the full exercise database" autocomplete="off"><div class="rx-search-results">${items.map(x=>`<button class="rw-list-row" data-rx="choose-exercise|${rxEsc(x.n)}"><span><b>${rxEsc(x.n)}</b><small>${rxEsc(x.group)} · ${(x.primary||[]).map(rxEsc).join(', ')}</small></span><span>＋</span></button>`).join('')||'<p class="m">No matches.</p>'}</div>${items.length===0?`<button class="rw-secondary-action" data-rx="create-open|${context}">＋ Create “${rxEsc(rxSearchTerm||'new exercise')}”</button>`:`<button class="rw-secondary-action" data-rx="create-open|${context}">Can’t find it? Create exercise</button>`}</section>`;}
let rxNewActivityType='strength';
function rxCreateForm(){return `<section class="c rx-create-form"><div class="f"><b>Create exercise</b><button data-rx="create-close">×</button></div><label class="rw-field">Exercise name<input id="rx-new-name" value="${rxEsc(rxSearchTerm)}" placeholder="Exercise name"></label><label class="rw-field">Activity type<select id="rx-new-type">${['strength','cardio','timed','mobility'].map(t=>`<option value="${t}" ${t===rxNewActivityType?'selected':''}>${t[0].toUpperCase()+t.slice(1)}</option>`).join('')}</select></label><label class="rw-field">Equipment<select id="rx-new-equip">${['Barbell','Dumbbell','Machine','Cable','Bodyweight','Bands','Other'].map(x=>`<option>${x}</option>`).join('')}</select></label><b class="rx-subtitle">Primary muscles</b><div class="chips">${M.filter(m=>m!=='Cardio').map(m=>`<button class="${rxSelectedPrimary.includes(m)?'on':''}" data-rx="select-primary|${rxEsc(m)}">${rxEsc(m)}</button>`).join('')}</div><b class="rx-subtitle">Secondary muscles (optional)</b><div class="chips">${M.filter(m=>m!=='Cardio'&&!rxSelectedPrimary.includes(m)).map(m=>`<button class="${rxSelectedSecondary.includes(m)?'on':''}" data-rx="select-secondary|${rxEsc(m)}">${rxEsc(m)}</button>`).join('')}</div><label class="rw-field">Description (optional)<input id="rx-new-description" placeholder="Movement notes"></label><button class="go" data-rx="create-save">${rxSearchContext==='library'?'Save exercise':'Save and add exercise'}</button></section>`;}
let rxRoutineReview=null,rxTemplate=null;
const rxTemplates={Push:['Bench Press','Shoulder Press','Tricep Extension'],
 Pull:['Lat Pulldown','Cable Row','Barbell Curl'],Legs:['Squat','Leg Curl','Calf Raise'],
 Upper:['Bench Press','Cable Row','Dumbbell Curl'],Lower:['Squat','Romanian Deadlift','Calf Raise'],
 'Full Body':['Squat','Bench Press','Cable Row']};
function rxRoutineCounts(days){
 const exercises=(days||[]).flatMap(x=>x.e||[]);
 return {exercises:exercises.length,sets:exercises.reduce((n,x)=>n+(x.planSets?.length||+x.s||3),0)};
}
function rxRoutineDialog(){return rxRoutineModal?`<section class="c"><b>Create routine</b><input id="rx-routine-name" placeholder="Enter routine name"><p class="m">Optional starting examples</p><div class="chips">${Object.keys(rxTemplates).map(n=>`<button data-rx="routine-template|${n}">${n}</button>`).join('')}</div><button class="go" data-rx="routine-create-save">Create routine</button><button class="rw-secondary-action" data-rx="routine-menu-close">Cancel</button></section>`:'';}
let rxRoutineManaging=false,rxRoutineStarting=false;
const rxExpandedDays=new Set();
document.addEventListener('toggle',e=>{const t=e.target;if(!t.matches?.('[data-rx-day-preview]'))return;if(t.open)rxExpandedDays.add(t.dataset.rxDayPreview);else rxExpandedDays.delete(t.dataset.rxDayPreview);},true);
function rxReviewedRoutine(){return (d.routines||[]).find(r=>r.id===rxRoutineReview)||(d.routines||[]).find(r=>r.id===d.rid);}
function rxDays(){return rxReviewedRoutine()?.days||d.days||[];}
function rxWeeks(){return rxReviewedRoutine()?.week||d.week||[];}
function rxTrainingHome(){
 if(rxRoutineModal)return rwHeader('Create routine')+rxRoutineDialog();
 if(rxRoutineStarting){
  const r=rxReviewedRoutine();
  return '<div class="rw-page-head"><button class="rw-back" data-rx="routine-home" aria-label="All routines">‹</button><h1>'+rxEsc(r?.n||'Routine')+'</h1></div><h2>Choose workout day</h2>'+rxPreRestControl()+
   (rxDays().map((day,i)=>'<section class="c rx-day-card"><div class="f"><div><b>'+rxEsc(day.n||'Workout day')+'</b><p class="m">'+(day.e||[]).length+' exercises</p></div><button class="on" data-rx="start-day|'+i+'">Start</button></div></section>').join('')||'<section class="c"><p class="m">This routine has no workout days yet.</p></section>');
 }
 if(rxRoutineReview!=null||rxRoutineManaging||rxRoutineModal){
  const html=rxTrainingEditor();
  return rxRoutineManaging&&rxRoutineReview==null?'<button class="rw-secondary-action" data-rx="routine-home">‹ Workout days</button>'+html:html;
 }
 return rxCompactTraining();
}
function rxTrainingEditor(){
 const routines=d.routines||[],days=rxDays()||[],current=routines.find(r=>r.id===rxRoutineReview);
 const shortcuts=`<h2>Training tools</h2><div class="rw-shortcut-grid"><button class="rw-shortcut" data-rx="open|library"><b>Exercise library ›</b></button><button class="rw-shortcut" data-rx="open|statistics"><b>Statistics ›</b></button></div>`;
 if(!current)return `<h1>Training</h1><p class="m">Choose a routine to review or edit it before starting.</p>
 ${routines.map(r=>{const counts=rxRoutineCounts(r.id===d.rid?days:r.days);return `<button class="c rx-routine-card" data-rx="routine-select|${r.id}"><span><b>${rxEsc(r.n||'Untitled routine')}</b><small>${(r.id===d.rid?days:r.days||[]).length} workout days · ${counts.exercises} exercises · ${counts.sets} planned sets</small></span><span>›</span></button>`;}).join('')||'<section class="c"><p class="m">Create your first routine.</p></section>'}
 <button class="go" data-rx="routine-new">＋ New routine</button>${rxRoutineDialog()}${shortcuts}`;
 const cards=days.map((x,i)=>`<section class="c"><div class="f"><div><b>${rxEsc(x.n||'Untitled day')}</b><p class="m">${rxRoutineCounts([x]).sets} planned sets · ${(x.e||[]).length} exercises</p></div><div class="f"><button data-rx="day-edit|${i}">Edit</button><button class="on" data-rx="start-day|${i}">Start</button></div></div>
 <details class="rx-day-preview" data-rx-day-preview="${current.id},${i}" ${rxExpandedDays.has(current.id+','+i)?'open':''}><summary>Exercises (${(x.e||[]).length})</summary><ul>${(x.e||[]).map(e=>'<li>'+rxEsc(e.n)+'</li>').join('')||'<li>No exercises yet</li>'}</ul></details>
 <div class="f"><button data-rx="day-duplicate|${i}">Duplicate</button><button data-rx="day-move|${i},-1" ${i===0?'disabled':''} aria-label="Move day up">↑</button><button data-rx="day-move|${i},1" ${i===days.length-1?'disabled':''} aria-label="Move day down">↓</button></div></section>`).join('');
 return `<div class="rw-page-head"><button class="rw-back" data-rx="routine-home" aria-label="All routines">‹</button><h1>${rxEsc(current.n||'Routine')}</h1></div>
 <section class="c"><div class="f"><button data-rx="routine-rename|${current.id}">Rename</button><button data-rx="routine-duplicate|${current.id}">Duplicate</button><button data-rx="routine-delete|${current.id}">Delete</button></div></section>
 ${current.id!==d.rid?'<button class="go" data-rx="routine-activate|'+current.id+'">Set as current routine</button>':''}<h2>Workout days</h2>${cards||'<section class="c"><p class="m">Add a workout day to begin.</p></section>'}
 <button class="go" data-rx="day-add">＋ Add workout day</button>
 <details class="c rx-week-preview" ${rxWeekModal?'open':''}><summary>Weekly plan</summary><div class="f"><span class="m">Recurring schedule</span><button data-rx="week-open">Edit days ›</button></div>
 <div class="rx-week-strip">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i)=>`<div><small>${n}</small><b>${days[rxWeeks()?.[i]]?rxEsc((days[rxWeeks()[i]].n||'Day').slice(0,2).toUpperCase()):'—'}</b></div>`).join('')}</div></details>
 ${rxWeekModal?`<section class="c"><div class="f"><b>Weekly plan</b><button data-rx="week-close">×</button></div>${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((n,i)=>`<label class="rw-field">${n}<select data-rx-week="${i}"><option value="-1">Rest day</option>${days.map((x,j)=>`<option value="${j}" ${rxWeeks()?.[i]===j?'selected':''}>${rxEsc(x.n||'Untitled day')}</option>`).join('')}</select></label>`).join('')}<button class="go" data-rx="week-save">Save weekly plan</button></section>`:''}${shortcuts}`;
}
function rxDayEditor(){const x=rxDays()[edit];if(!x)return rxTrainingHome();return `${rwHeader('Edit Workout Day')}<section class="c"><label class="rw-field">Day name<input id="rx-day-name" value="${rxEsc(x.n||'')}" placeholder="Type your own day name"></label></section>${(x.e||[]).map((ex,i)=>{const rows=rxPlanSets(ex);const meta=rxMeta(ex.n,ex.m);return `<section class="c"><div class="f"><b>${rxEsc(ex.n)}</b><div class="f"><button data-rx="routine-move-ex|${i},-1" ${i===0?'disabled':''} aria-label="Move exercise up">↑</button><button data-rx="routine-move-ex|${i},1" ${i===(x.e||[]).length-1?'disabled':''} aria-label="Move exercise down">↓</button><button class="rw-icon-button" data-rx="routine-remove-ex|${i}" aria-label="Remove exercise">×</button></div></div><p class="m">Primary: ${(meta.primary||[]).map(rxEsc).join(', ')}${meta.secondary?.length?' · Secondary: '+meta.secondary.map(x=>rxEsc(typeof x==='string'?x:x.m)).join(', '):''}</p>${rows.map((s,j)=>{const rir=rxRirValue(s.rir);return `<div class="rx-plan-row ${s.w?'rx-warmup':''}"><span>${s.w?'Warm-up':`Set ${j+1}`}</span><input type="number" min="0" step=".5" data-rx-plan="${i},${j},wt" placeholder="Weight" value="${rxEsc(s.wt||'')}"><input type="number" min="1" data-rx-plan="${i},${j},reps" placeholder="Reps" value="${rxEsc(s.reps||'')}"><select data-rx-plan="${i},${j},rir"><option value="0" ${rir===0?'selected':''}>Failure</option>${[1,2,3].map(v=>`<option value="${v}" ${rir===v?'selected':''}>${v}</option>`).join('')}<option value="5" ${rir===5?'selected':''}>4+</option></select><label><input type="checkbox" data-rx-plan="${i},${j},w" ${s.w?'checked':''}> WU</label><button class="rw-icon-button" data-rx="plan-remove|${i},${j}" aria-label="Remove planned set">×</button></div>`}).join('')}<div class="f"><button data-rx="plan-add|${i}">＋ Add set</button><button data-rx="plan-warmup|${i}">＋ Warm-up</button></div></section>`}).join('')}${rxExerciseSearch('routine')}${rxCreateOpen?rxCreateForm():''}<button class="go" data-rx="day-save">Save workout day</button><button class="rw-secondary-action" data-rx="day-delete">Delete day</button>`;}
let rxAddOpen=false;
/* older per-set notes are carried into the single exercise note */
function rxExNote(ex){return ex.note??(ex.sets||[]).map(s=>s.note).filter(Boolean).join('\n');}
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('rx-add'))rxAddOpen=e.target.open;},true);
document.addEventListener('input',e=>{if(e.target.id==='rx-day-name'&&edit!=null&&rxDays()[edit]){rxDays()[edit].n=e.target.value;rxSaveRoutineState();save();}const i=e.target.dataset?.rxExnote;if(i!==undefined&&d.now?.ex?.[i]){d.now.ex[i].note=e.target.value;save();}});
function rxExerciseHistory(ex){
 const meta=rxMeta(ex.n,ex.m);
 return (d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date)).map(w=>(w.sets||[]).filter(s=>(meta.id&&s.exerciseId?s.exerciseId===meta.id:s.ex===ex.n)&&RepwisePerformance.valid(s))).filter(s=>s.length);
}
function rxSessionInsights(ex){
 const sessions=rxExerciseHistory(ex),previous=sessions.flat(),records=[];
 for(const s of ex.sets||[]){if(!s.ok||!RepwisePerformance.valid(s))continue;for(const r of RepwisePerformance.compare(s,previous,rwWt))if(!records.includes(r))records.push(r);}
 return (sessions.length?'<button class="rw-rb-history-link" data-rx="exercise-detail|'+rxEsc(ex.n)+'">Exercise history ›</button>':'<p class="m">First recorded working set establishes a baseline.</p>')+(records.length?'<p class="rw-eyebrow">'+rxEsc(records.join(' · '))+'</p>':'');
}
function rxSessionProgress(w){
 const sets=(w.ex||[]).filter(x=>RA.classify(x)==='strength').flatMap(x=>x.sets||[]).filter(s=>!s.w&&!s.warmup),done=sets.filter(s=>s.ok).length,activities=(w.ex||[]).filter(x=>RA.classify(x)!=='strength').flatMap(x=>x.sets||[]),finished=activities.filter(s=>s.ok).length;
 return '<p class="m" role="status">'+done+' / '+sets.length+' strength sets completed'+(activities.length?' · '+finished+' / '+activities.length+' activities':'')+'</p>';
}
function rxHasEntered(s){return !!s&&(s.ok||(+s.wt>0&&+s.reps>0)||rxActivityValid(s)||!!s.activityTimer);}

const RA=window.RepwiseActivity,RS=window.RepwiseSessionReport;
function rxActivityValue(s,k){
 const m=RA.metrics(s,units==='kg'?'km':'mi');
 if(k==='durationSeconds')return m.duration==null?'':Math.round(m.duration*1000)/1000;
 if(k==='distance')return m.distance??'';
 return s[k]??'';
}
function rxActivityUnit(s){return RA.metrics(s,units==='kg'?'km':'mi').unit;}
function rxActivityFields(s,ex,binding,prefix=''){
 const labels={durationSeconds:'Duration (seconds)',distance:'Distance ('+rxActivityUnit(s)+')',incline:'Incline (%)',resistance:'Resistance level',floors:'Floors climbed',laps:'Laps',strokes:'Strokes',heartRate:'Heart rate (bpm)',effort:'Effort',activityNotes:'Notes'};
 return '<div class="rw-activity-fields">'+RA.fields(ex).map(k=>'<label class="rw-field">'+labels[k]+(k==='activityNotes'?'<textarea rows="2" data-rx-'+binding+'="'+prefix+k+'">'+rxEsc(rxActivityValue(s,k))+'</textarea>':'<input type="number" min="0" step="any" data-rx-'+binding+'="'+prefix+k+'" value="'+rxEsc(rxActivityValue(s,k))+'" placeholder="Optional">')+'</label>').join('')+'</div>';
}
function rxActivitySummary(s){
 const m=RA.metrics(s,units==='kg'?'km':'mi'),der=RA.derived(s,units==='kg'?'km':'mi'),parts=[];
 if(m.duration!=null)parts.push(RA.clock(m.duration));
 if(m.distance!=null)parts.push(m.distance+' '+m.unit);
 if(der&&RA.classify(s)==='cardio')parts.push(RA.clock(der.paceSeconds)+' / '+der.unit,der.speed.toFixed(1)+' '+der.unit+'/h');
 for(const [k,label] of [['incline','% incline'],['resistance','level'],['floors','floors'],['laps','laps'],['strokes','strokes'],['heartRate','bpm'],['effort','effort']])if(s[k]!==''&&s[k]!=null)parts.push(s[k]+' '+label);
 return parts.map(rxEsc).join(' · ')+(s.activityNotes?'<p class="m">'+rxEsc(s.activityNotes)+'</p>':'');
}
function rxActivitySession(ex,i){
 const type=RA.classify(ex),label=type==='cardio'?'Activity':type==='mobility'?'Stretch':'Hold';
 return '<section class="c rw-activity"><div class="f"><b>'+rxEsc(ex.n)+'</b><button class="rw-icon-button" data-rx="session-remove-ex|'+i+'" aria-label="Remove exercise">×</button></div>'+
 (ex.sets||[]).map((s,j)=>{
  const t=s.activityTimer,ms=RA.elapsed(t),running=!!t?.runningSince;
  const fields=rxActivityFields(s,ex,'set',i+','+j+',');
  return '<div class="rw-activity-entry"><div class="rw-activity-clock"><b data-activity-clock="'+i+','+j+'">'+RA.clock(t?ms/1000:RA.metrics(s).duration||0)+'</b><span class="m">'+(running?'Running':t?'Paused':label)+'</span>'+
 '<button data-rx="activity-'+(running?'pause':t?'resume':'start')+'|'+i+','+j+'">'+(running?'Pause':t?'Resume':'Start')+'</button>'+
 (t?'<button data-rx="activity-finish|'+i+','+j+'">Finish</button>':'')+'</div>'+
 '<details '+(!t?'open':'')+'><summary>Enter results</summary>'+fields+'<p class="m" data-activity-derived="'+i+','+j+'">'+rxActivityDerived(s)+'</p></details>'+
 '<div class="rw-activity-actions"><button class="'+(s.ok?'on':'')+'" data-rx="set-done|'+i+','+j+'">'+(s.ok?'Completed ✓':'Mark complete')+'</button>'+
 '<button class="rw-icon-button" data-rx="session-remove-set|'+i+','+j+'" aria-label="Remove entry">×</button></div></div>';
 }).join('')+'<button data-rx="session-add-set|'+i+'">＋ Add '+(type==='cardio'?'interval':'entry')+'</button></section>';
}
function rxActivityDerived(s){
 const d=RA.derived(s,units==='kg'?'km':'mi');
 return d?'Pace '+RA.clock(d.paceSeconds)+' / '+d.unit+' · Speed '+d.speed.toFixed(1)+' '+d.unit+'/h':'';
}
function rxActivityAction(action,v){
 if(!d.now)return;
 const [i,j]=v.split(',').map(Number),ex=d.now.ex?.[i],s=ex?.sets?.[j];if(!s)return;
 if(action==='start'||action==='resume'){
  if(!d.now.runningSince)rxResumeWorkout();
  s.activityType=RA.classify(ex);s.activityTimer=RA.transition(s.activityTimer,action);s.ok=false;
 }else if(action==='pause'||action==='finish'){
  s.activityTimer=RA.transition(s.activityTimer,action);
  s.durationSeconds=Math.floor(s.activityTimer.elapsedMs/1000);
  if(action==='finish'){delete s.activityTimer;s.ok=s.durationSeconds>0||RA.metrics(s).distance>0;s.completedAt=Date.now();}
 }
 save();draw();tick();
}
function rxActivityValid(s){const m=RA.metrics(s);return m.duration>0||m.distance>0||['floors','laps','strokes'].some(k=>+s[k]>0);}
function rxReportDetail(id){
 const w=(d.past||[]).find(x=>(x.id||x.date)===id)||(d.past||[]).find(x=>x.date===id);
 if(!w)return rwEmpty('⌁','Workout not found','This session may have been deleted.');
 const s=RS.summarize(w,units),cmp=RS.compare(w,d.past,units),prs=RS.records(w,d.past,units),groups=new Map(),muscles=RS.muscles(w,units);
 for(const x of w.sets||[]){const k=RS.key(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const weight=kg=>units==='lb'?kg/0.45359237:kg,fmt=n=>Number(n.toFixed(1)).toLocaleString();
 const delta=n=>(n>0?'+':'')+fmt(n);
 const when=new Date(w.date);
 return '<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back">‹</button><h1>Workout details</h1></div>'+
 '<section class="c rw-detail-hero"><h2>'+rxEsc(w.name||'Workout')+'</h2><p class="m">'+rxEsc(isNaN(when)?'Date unavailable':when.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}))+(w.routineName?' · '+rxEsc(w.routineName):'')+'</p>'+
 '<div class="rw-report-actions"><button data-rx="edit-workout|'+rxEsc(w.id||w.date)+'">Edit</button><button class="rw-secondary-action" data-rx="delete-workout|'+rxEsc(w.id||w.date)+'">Delete</button></div></section>'+
 '<section class="c"><h2>Session overview</h2><div class="rw-overview-grid">'+[['Duration',RA.clock(s.durationMs/1000)],['Strength sets',s.completed],...(s.activities?[['Activity entries',s.activities]]:[]),['Exercises',s.exercises],['Repetitions',s.reps],...(s.volumeKg>0?[['Volume',fmt(weight(s.volumeKg))+' '+units]]:[])].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div></section>'+
 '<section class="c"><h2>Session performance</h2>'+(cmp?'<p class="m">Compared across '+cmp.shared+' shared exercises with '+rxEsc(cmp.previous.name||'previous session')+' · '+rxFmtDate(cmp.previous.date)+'</p><div class="rw-overview-grid">'+[['Volume',delta(weight(cmp.volumeKg))+' '+units],['Repetitions',delta(cmp.reps)],['Max weight',delta(weight(cmp.weightKg))+' '+units]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>':'<p class="m">No comparable earlier session available.</p>')+
 (prs.length?'<h3>Personal records</h3>'+prs.map(p=>'<p>'+rxEsc(p.exercise)+' · '+rxEsc(p.kind)+'</p>').join(''):'')+
 '<h3>Recorded RIR</h3><p class="m">'+(Object.entries(s.rir).length?Object.entries(s.rir).sort((a,b)=>+a[0]-+b[0]).map(([k,n])=>(+k===5?'4+':k)+' RIR · '+n).join(' | '):'No RIR recorded.')+'</p></section>'+
 '<section class="c rw-session-anatomy"><div class="rw-session-anatomy-heading"><h2>Muscles trained</h2></div>'+
 (muscles.size?'<div id="session-a3d" class="rw-session-model"></div><div class="rw-session-legend" aria-label="Muscle role legend"><span><i class="primary"></i>Primary</span><span><i class="secondary"></i>Secondary</span></div><div id="session-muscle-panel"></div>':'<p class="m">No mapped strength muscles in this session.</p>')+'</section>'+
 '<h2>Exercise breakdown</h2>'+[...groups.values()].map(rows=>{const x=rows[0],type=RA.classify(x);return '<details class="c rw-report-exercise"><summary><b>'+rxEsc(x.ex)+'</b><small>'+rows.length+' '+(type==='strength'?'sets':'entries')+' · '+rxEsc(type)+'</small></summary>'+
 rows.map((r,i)=>type==='strength'?'<div class="rw-set-row"><span>Set '+(i+1)+'</span><span>'+rxEsc(r.wt||'—')+' '+rxEsc(r.unit||units)+'</span><span>'+rxEsc(r.reps||'—')+' reps</span><span>'+(r.rir==null||r.rir===''?'—':rxRirLabel(r.rir))+' RIR</span></div>'+(r.note?'<p class="m">'+rxEsc(r.note)+'</p>':''):'<div class="rw-activity-result">'+rxActivitySummary(r)+'</div>').join('')+
 (w.exerciseNotes||[]).filter(n=>n.ex===x.ex).map(n=>'<p class="m">'+rxEsc(n.note)+'</p>').join('')+
 '<button class="rw-secondary-action" data-rx="report-exercise|'+rxEsc(x.ex)+'">Exercise insights ›</button></details>';}).join('')+
 '<section class="c"><h2>Personal notes</h2><p class="m">'+rxEsc(w.notes||'No session notes recorded.')+'</p></section>'+
 '<section class="c"><h2>Session observations</h2><p class="m">'+(s.completed?'Recorded '+s.completed+' strength sets and '+s.reps+' repetitions.':'No strength sets recorded.')+(RA.aggregate([w]).rows.length?' Cardio activity was also recorded.':'')+'</p></section>';
}
let rxNoteEditing=null,rxNoteDraft='';
function rxHomeNotes(){const notes=[...(d.notes?[{id:'legacy',text:d.notes}]:[]),...(d.trainingNotes||[])];return '<section class="rw-home-notes"><div class="rw-section-head"><h2>Training notes</h2><button data-rx="note-new">Add</button></div>'+
 notes.map(n=>'<div class="rw-note-row"><p>'+rxEsc(n.text)+'</p><button data-rx="note-edit|'+rxEsc(n.id)+'">Edit</button><button data-rx="note-delete|'+rxEsc(n.id)+'">Delete</button></div>').join('')+
 (rxNoteEditing!=null?'<textarea data-home-note-draft aria-label="Training note">'+rxEsc(rxNoteDraft)+'</textarea><div class="rw-report-actions"><button data-rx="note-save">Save</button><button data-rx="note-cancel">Cancel</button></div>':!notes.length?'<p class="m">No personal notes yet.</p>':'')+'</section>';}
let rxSessionMuscle=null;
function rxMountSessionReport(){
 const w=(d.past||[]).find(x=>(x.id||x.date)===rxSelectedExercise)||(d.past||[]).find(x=>x.date===rxSelectedExercise),el=$('session-a3d');
 if(!w||!el)return;
 const rows=RS.muscles(w,units),worked={};for(const [id,r] of rows)worked[id]={role:r.role,ratio:1};
 const panel=()=>{const node=$('session-muscle-panel');if(!node)return;const row=rows.get(rxSessionMuscle);
 node.innerHTML=row?'<b>'+rxEsc(rxAnatomyName(row.id))+'</b>'+[...row.exercises.values()].map(x=>'<p class="m">'+rxEsc(x.name)+' · '+rxEsc(x.role)+' · '+x.sets+' sets · '+Math.round(units==='lb'?x.volumeKg/0.45359237:x.volumeKg)+' '+units+' attributed</p>').join(''):
 [...rows].map(([id,r])=>'<button data-session-muscle="'+id+'">'+rxEsc(rxAnatomyName(id))+'</button>').join('');};
 const select=id=>{rxSessionMuscle=rows.has(id)?id:null;panel();};
 A3D.mount(el,d,worked,select,{mode:'trained',sessionRoles:true,allowedGroups:[...rows.keys()],onOpen:select,initialGroup:rxSessionMuscle});panel();
}
document.addEventListener('click',e=>{
 const muscle=e.target.closest('[data-session-muscle]');
 if(muscle){rxSessionMuscle=muscle.dataset.sessionMuscle;A3D.selectGroup('session-a3d',rxSessionMuscle);const rows=RS.muscles((d.past||[]).find(x=>(x.id||x.date)===rxSelectedExercise));const row=rows.get(rxSessionMuscle),node=$('session-muscle-panel');if(row&&node)node.innerHTML='<b>'+rxEsc(rxAnatomyName(row.id))+'</b>'+[...row.exercises.values()].map(x=>'<p class="m">'+rxEsc(x.name)+' · '+rxEsc(x.role)+' · '+x.sets+' sets · '+Math.round(units==='lb'?x.volumeKg/0.45359237:x.volumeKg)+' '+units+' attributed</p>').join('');}
});
setInterval(()=>{document.querySelectorAll('[data-activity-clock]').forEach(el=>{
 const [i,j]=el.dataset.activityClock.split(',').map(Number),s=d.now?.ex?.[i]?.sets?.[j];if(!s?.activityTimer?.runningSince)return;
 const value=RA.clock(RA.elapsed(s.activityTimer)/1000);if(el.textContent!==value)el.textContent=value;
 });},250);
document.addEventListener('input',e=>{const t=e.target;if(!t.dataset.rxSet)return;const [i,j,k]=t.dataset.rxSet.split(','),s=d.now?.ex?.[+i]?.sets?.[+j];if(!s||!k)return;
 if(k==='distance'){s.distanceUnit=rxActivityUnit(s);save();}
 const out=document.querySelector('[data-activity-derived="'+i+','+j+'"]');if(out)out.textContent=rxActivityDerived(s);
});
function rxActiveWorkout(){const w=d.now;if(!w)return rxTrainingHome();rxSearchContext='session';const elapsed=rxSessionElapsed(),mins=Math.floor(elapsed/60000),secs=Math.floor(elapsed/1000)%60;return `<div class="f"><div><h1>${rxEsc(w.name||'Workout')}</h1><div class="m" id="rx-session-clock">${Math.floor(mins/60)}:${String(mins%60).padStart(2,'0')}:${String(secs).padStart(2,'0')} elapsed</div></div><div class="f"><button data-rx="session-pause">${w.runningSince?'Pause':'Resume'}</button><button class="on" data-rx="finish">Finish</button></div></div>${rxSessionProgress(w)}${(w.ex||[]).map((ex,i)=>{rxAttachExercise(ex);if(RA.classify(ex)!=='strength')return rxActivitySession(ex,i);const prior=rxExerciseHistory(ex)[0]?.at(-1);return `<section class="c"><div class="f"><b>${rxEsc(ex.n)}</b><button class="rw-icon-button" data-rx="session-remove-ex|${i}">×</button></div>${prior?`<p class="m">Previous: ${rxEsc(rwWt(prior).toFixed(1))} ${rxEsc(units)} × ${rxEsc(prior.reps)} reps</p>`:''}${rxSessionInsights(ex)}<div class="rx-session-head"><span>Set</span><span>Weight</span><span>Reps</span><span>RIR</span><span>Done</span><span></span></div>${(ex.sets||[]).map((s,j)=>`<div class="rx-session-row ${s.w?'rx-warmup':''}"><button class="num ${s.w?'w':''}" data-rx="warm-toggle|${i},${j}" aria-label="${s.w?'Mark as working set':'Mark as warm-up'}">${s.w?'W':j+1}</button><input type="number" min="0" step=".5" aria-label="Weight, set ${j+1}" data-rx-set="${i},${j},wt" value="${rxEsc(s.wt??'')}" placeholder="${rxEsc(prior?rwWt(prior).toFixed(1):units)}"><input type="number" min="1" aria-label="Repetitions, set ${j+1}" data-rx-set="${i},${j},reps" value="${rxEsc(s.reps??'')}" placeholder="${rxEsc(prior?.reps??'Reps')}"><select aria-label="Repetitions in reserve, set ${j+1}" data-rx-set="${i},${j},rir"><option value="0" ${+s.rir===0?'selected':''}>Failure</option>${[1,2,3].map(v=>`<option value="${v}" ${rxRirValue(s.rir)===v?'selected':''}>${v}</option>`).join('')}<option value="5" ${rxRirValue(s.rir)===5?'selected':''}>4+</option></select><button class="${s.ok?'on':''}" data-rx="set-done|${i},${j}" aria-label="Complete set" aria-pressed="${!!s.ok}">✓</button><button class="rw-icon-button" data-rx="session-remove-set|${i},${j}" aria-label="Remove set">×</button></div>`).join('')}<details class="rx-ex-note"><summary>Notes</summary><textarea rows="2" data-rx-exnote="${i}" aria-label="Exercise notes">${rxEsc(rxExNote(ex))}</textarea></details><div class="f"><button data-rx="session-add-set|${i}">＋ Set</button><button data-rx="session-add-warmup|${i}">＋ Warm-up</button></div></section>`}).join('')}${w.standaloneCardio?'':`<details class="rx-add" ${rxAddOpen?'open':''}><summary>Add Exercise</summary>${rxExerciseSearch('session')}${rxCreateOpen?rxCreateForm():''}</details>`}<button class="go" data-rx="finish">Finish workout</button><div class="rx-discard-actions"><button class="rw-danger" data-rx="discard-live">${rxLiveDiscardArmed?'Confirm discard':'Discard workout'}</button>${rxLiveDiscardArmed?'<button data-rx="cancel-live-discard">Cancel</button>':''}</div>`;}

function rxLibraryView(){const q=(rxSearchTerm||'').toLowerCase(),filtered=rxCatalog.filter(x=>{if(rxMuscleFilter&&x.group!==rxMuscleFilter&&!x.groups.includes(rxMuscleFilter))return false;if(q&&!(`${x.n} ${x.group} ${x.equipment||''} ${x.movementFamily||''} ${(x.primary||[]).join(' ')} ${(x.secondary||[]).map(y=>y.m).join(' ')}`).toLowerCase().includes(q))return false;if(rxLibraryFilter==='My equipment'&&!window.RW_EQUIPMENT_MATCH?.(x))return false;if(rxLibraryFilter==='Favorites'&&!d.fav?.includes(x.n))return false;if(rxLibraryFilter==='Custom'&&!x.custom)return false;if(!['All','Favorites','Custom','My equipment'].includes(rxLibraryFilter)&&(x.equipment||eq(x.n))!==rxLibraryFilter)return false;return true;});const all=window.RW_EQUIPMENT_PRIORITIZE(filtered);return `${rwHeader('Exercise Library')}<input id="rx-lib-search" value="${rxEsc(rxSearchTerm)}" placeholder="Search all exercises" autocomplete="off"><div class="chips">${['All','Favorites','Custom','My equipment','Barbell','Dumbbell','Machine','Cable','Bodyweight'].map(f=>`<button class="${rxLibraryFilter===f?'on':''}" data-rx="lib-filter|${f}">${f}</button>`).join('')}</div><p class="m">${rxCatalog.filter(x=>!x.custom).length} unique built-in exercises · custom exercises are additional</p><details class="rx-categories"><summary>Browse muscle groups</summary><div class="chips">${M.map(m=>`<button data-rx="lib-muscle|${rxEsc(m)}">${rxEsc(m)}</button>`).join('')}</div></details><button class="rw-secondary-action" data-rx="create-open|library">＋ Create custom exercise</button>${rxCreateOpen?rxCreateForm():''}<div id="rx-lib-results">${all.map(x=>`<div class="rw-library-card"><button class="rw-library-main" data-rx="exercise-detail|${rxEsc(x.n)}"><span class="rw-library-glyph">${rxEsc(x.group.slice(0,2).toUpperCase())}</span><span><b>${rxEsc(x.n)}</b><small>${rxEsc(x.group)} · ${rxEsc(x.equipment||eq(x.n))}</small><small>Primary: ${(x.primary||[]).map(rxEsc).join(', ')}${x.secondary?.length?' · Secondary: '+x.secondary.map(y=>rxEsc(typeof y==='string'?y:y.m)).join(', '):''}</small></span></button><button class="rw-favorite" data-rx="favorite|${rxEsc(x.n)}">${d.fav?.includes(x.n)?'★':'☆'}</button></div>`).join('')||rwEmpty('⌕','No exercises found','Try another name or create the exercise.')}</div>`;}
function rxCatalogReviewDetails(record){
 if(!record)return '';
 const m=record.mapping,c=window.RepwiseExerciseCatalog;
 const stabilizers=(m.stabilizers||[]).map(x=>c.groupNames[x.groupId]||x.groupId);
 const heads=(m.headTargets||[]).map(x=>x.label+' ('+x.role+')');
 return '<p class="m">Difficulty: '+rxEsc(record.difficulty)+' · '+rxEsc(record.laterality)+'</p>'+
 '<p class="m">Stabilizers: '+rxEsc(stabilizers.join(', ')||'No specific assignment')+'</p>'+
 '<p class="m">Subdivision mapping: '+rxEsc(heads.join(', ')||'Unavailable')+'</p>'+
 '<p class="m">'+rxEsc(m.reviewNote)+' Contributions are estimates.</p>';
}
function rxExerciseDetail(name){const x=rxMeta(name);return `${rwHeader('Exercise Details')}<section class="c rw-detail-hero"><div class="rw-eyebrow">${x.custom?'CUSTOM EXERCISE':'EXERCISE LIBRARY'}</div><h2>${rxEsc(x.n)}</h2><p class="m">${rxEsc(x.group)} · ${rxEsc(x.equipment||eq(x.n))} · ${rxEsc(x.movementFamily||'Unclassified')}</p>${x.catalogRecord?.instructions?`<p>${rxEsc(x.catalogRecord.instructions)}</p>` : ''}${rxCatalogReviewDetails(x.catalogRecord)}<div class="rw-exercise-anatomy"><span>${(x.primary||[]).map(rxEsc).join(', ')||'—'}</span><small>PRIMARY MUSCLES</small></div>${x.secondary?.length?`<div class="rw-exercise-anatomy secondary"><span>${x.secondary.map(y=>rxEsc(typeof y==='string'?y:y.m)).join(', ')}</span><small>SECONDARY MUSCLES</small></div>`:''}${x.description?`<p class="m">${rxEsc(x.description)}</p>`:''}</section>${RA.classify(x)!=='cardio'?'<details class="c" data-exercise-anatomy><summary>Muscles targeted</summary><div id="exercise-a3d" class="rw-3d"></div><p class="m" id="exercise-muscle-panel">Dark purple · Primary / Light purple · Secondary</p></details>':''}${x.group==='Cardio'?`<button class="go" data-rx="start-cardio|${rxEsc(name)}">Start cardio workout</button>`:''}<button class="${x.group==='Cardio'?'rw-secondary-action':'go'}" data-rx="add-exercise-to-training|${rxEsc(name)}">Add to current workout / routine</button>${rxExerciseAnalytics(name,true)}`;}

function rxExerciseAnalytics(name,embedded=false){if(rxMeta(name).group==='Cardio'){const sessions=(d.past||[]).map(w=>({date:w.date,entries:(w.sets||[]).filter(s=>s.ex===name&&s.ok!==false)})).filter(w=>w.entries.length).sort((a,b)=>new Date(b.date)-new Date(a.date));return (embedded?'<h2>Performance history</h2>':rwHeader(rxEsc(name)+' Progress'))+'<section class="c"><b>Session history</b>'+(sessions.length?sessions.map(w=>'<div class="rw-list-row"><span><b>'+rxFmtDate(w.date)+'</b><small>'+w.entries.reduce((n,s)=>n+(+s.cardioMinutes||0),0)+' min &#183; '+w.entries.reduce((n,s)=>n+(+s.cardioDistance||0),0)+' '+(units==='kg'?'km':'mi')+'</small></span></div>').join(''):'<p class="m">No cardio sessions logged yet.</p>')+'</section>';}const workouts=(d.past||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));const points=workouts.map(w=>{const sets=(w.sets||[]).filter(s=>s.ex===name&&rxWorking(s)&&+s.wt>0&&+s.reps>0);if(!sets.length)return null;return {date:w.date,best:Math.max(...sets.map(s=>rwWt(s)*(1+(+s.reps)/30))),volume:sets.reduce((a,s)=>a+rwWt(s)*(+s.reps),0),sets:sets.length};}).filter(Boolean);const best=points.length?Math.max(...points.map(x=>x.best)):0,totalSets=points.reduce((a,x)=>a+x.sets,0);return `${embedded?'<h2>Performance history</h2>':rwHeader(rxEsc(name)+' Progress')}<section class="c rw-detail-hero"><div class="rw-eyebrow">EXERCISE PERFORMANCE</div><div class="rw-detail-value">${best?best.toFixed(1):'—'} <small>estimated 1RM · ${units}</small></div><div class="rw-stat-grid"><div class="rw-stat-tile"><span class="m">Logged sessions</span><b>${points.length}</b></div><div class="rw-stat-tile"><span class="m">Working sets</span><b>${totalSets}</b></div></div></section><section class="c"><b>Estimated strength progression</b>${rxChart(points.map(x=>x.best),name,` ${units}`)}</section><section class="c"><b>Training volume progression</b>${rxChart(points.map(x=>x.volume),name,` ${units}`)}</section>${points.length?`<section class="c"><b>Session history</b>${points.slice().reverse().map(x=>`<div class="rw-list-row"><div><b>${rxFmtDate(x.date)}</b><small>${x.sets} working sets · ${Math.round(x.volume).toLocaleString()} ${units} · e1RM ${x.best.toFixed(1)}</small></div></div>`).join('')}</section>`:rwEmpty('▥','No performance history','Complete weighted sets for this exercise to build a progression chart.')}`;}

function rxSaveRoutineState(){}
function rxStartStandalone(name){
 rxLiveDiscardArmed=false;
 if(d.now){window.REPWISE_TOAST('A workout is already in progress.','warning');return;}
 const now=Date.now(),ex=name?[rxAttachExercise({n:name,m:rxMeta(name).group,sets:[{wt:'',reps:'',rir:2,w:false,ok:false}]})]:[];
 d.now={standaloneCardio:!!name,restSeconds:+d.preWorkoutRestSeconds||0,id:'wip-'+now,name:name||'Unplanned Workout',start:now,elapsedMs:0,runningSince:now,ex,notes:'',feel:'',lowEnergy:false,routineId:null,routineName:null,startWeight:d.bw||''};
 rxClearRest();rxRoutineReview=null;rxRoutineStarting=false;rxRoutineManaging=false;rxScreen='';subScreen=null;rwScreen='';view='';edit=null;tab='Training';save();draw();$('v').scrollTop=0;
}
let rxClearWorkoutsArmed=false;
function rxClearWorkoutsControl(){return '<div class="rw-setting-row"><div class="rw-setting-copy"><span>Clear past workouts</span><small>Remove completed sessions and their workout history.</small></div><div><button class="rw-danger" data-rx="clear-workouts">'+(rxClearWorkoutsArmed?'Confirm clear':'Clear workouts')+'</button>'+(rxClearWorkoutsArmed?'<button data-rx="clear-workouts-cancel">Cancel</button>':'')+'</div></div>';}
window.RW_CLEAR_WORKOUTS_CONTROL=rxClearWorkoutsControl;
function rxNewSessionFromDay(i){rxLiveDiscardArmed=false;const routine=rxReviewedRoutine(),x=(routine?.days||d.days)[i];if(!x)return;if(window.RW_WEEK.ensure(routine))save();rxSaveRoutineState();const ex=(x.e||[]).map(e=>{const meta=rxMeta(e.n,e.m),planned=rxPlanSets(e);return rxAttachExercise({n:e.n,m:e.m||meta.group,t:e.t,sets:planned.map(s=>({id:`s-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,wt:s.wt||'',reps:s.reps||'',rir:s.rir??2,w:!!s.w,ok:false}))});});d.now={restSeconds:+d.preWorkoutRestSeconds||0,id:`wip-${Date.now()}`,name:x.n||'Workout',start:Date.now(),elapsedMs:0,runningSince:Date.now(),ex,notes:'',feel:'',lowEnergy:false,routineId:routine?.id??null,routineDayId:x.rwDayId,routineName:routine?.n||null,startWeight:d.bw||''};rxRoutineStarting=false;rxRoutineReview=null;rxScreen='';tab='Training';edit=null;save();rxHaptic(18);draw();}
function rxAddExerciseToContext(name){const meta=rxMeta(name);if(rxSearchContext==='library'){rxSearchTerm='';rxCreateOpen=false;save();draw();return;}if(rxSearchContext==='session'&&d.now){if(!d.now.ex.some(x=>x.n===name))d.now.ex.push(rxAttachExercise({n:name,m:meta.group,sets:[{wt:'',reps:'',rir:2,ok:false,w:false}]}));}
 else if(rxSearchContext==='routine'&&edit!=null){const x=rxDays()[edit];if(x&&!x.e.some(e=>e.n===name)){const planSets=[{wt:'',reps:8,rir:2,w:false}];x.e.push({n:name,m:meta.group,s:1,t:'8 reps',planSets});}}
 else if(d.now){if(!d.now.ex.some(x=>x.n===name))d.now.ex.push(rxAttachExercise({n:name,m:meta.group,sets:[{wt:'',reps:'',rir:2,ok:false,w:false}]}));rxScreen='';}
 else {const dayPlan=d.days[0]||(d.days[0]={n:'Workout Day',e:[]});dayPlan.e=dayPlan.e||[];if(!dayPlan.e.some(e=>e.n===name))dayPlan.e.push({n:name,m:meta.group,s:1,t:'8 reps',planSets:[{wt:'',reps:8,rir:2,w:false}]});tab='Training';rxScreen='';view='';edit=null;rxRoutineReview=d.rid;rxSaveRoutineState();}
 rxSearchTerm='';rxCreateOpen=false;
rxBuildCatalog();save();draw();}
function rxCreateCustom(){const name=$('rx-new-name')?.value.trim();if(!name){$('rx-new-name')?.focus();return;}if(rxCatalog.some(x=>x.n.toLowerCase()===name.toLowerCase())){window.REPWISE_TOAST('An exercise with that name already exists.',"warning");return;}if((document.getElementById('rx-new-type')?.value||'strength')==='strength'&&!rxSelectedPrimary.length){window.REPWISE_TOAST('Select at least one primary muscle.',"warning");return;}const eqv=$('rx-new-equip')?.value||'Other',description=$('rx-new-description')?.value||'',activityType=$('rx-new-type')?.value||'strength',group=rxSelectedPrimary[0]||(activityType==='cardio'?'Cardio':'Other'),item={n:name,m:group,activityType,eq:eqv,primaryMuscles:[...rxSelectedPrimary],secondaryMuscles:[...rxSelectedSecondary],description};d.custom=d.custom||[];d.custom.push(item);
rxBuildCatalog();rxSelectedExercise=name;rxCreateOpen=false;rxSelectedPrimary=[];rxSelectedSecondary=[];rxAddExerciseToContext(name);}
// The elapsed shortcut shares the floating dock with the rest timer. Its
// clock reads the session's existing timestamp, including after navigation.
// Estimate a local finish time from comparable completed sessions. Historical
// minutes are a fallback for older records that lack millisecond durations.
function rwWorkoutDockSummary(workout,history,elapsed,now){
 const working=s=>!s.w&&!s.warmup;
 const all=(workout.ex||[]).flatMap(e=>e.sets||[]).filter(working);
 const remaining=all.filter(s=>!s.ok).length;
 const norm=x=>(x||'').trim().toLowerCase();
 // A workout is the named day within its routine. Do not substitute
 // similarly named days or workouts that merely share exercises.
 const sameWorkout=w=>{
  if(!norm(workout.name)||norm(w.name)!==norm(workout.name))return false;
  if(workout.routineId!=null&&w.routineId!=null)return String(workout.routineId)===String(w.routineId);
  if(norm(workout.routineName)&&norm(w.routineName))return norm(workout.routineName)===norm(w.routineName);
  return workout.routineId==null&&w.routineId==null&&!norm(workout.routineName)&&!norm(w.routineName);
 };
 const candidates=(history||[]).filter(sameWorkout).map(w=>({
  sets:(w.sets||[]).filter(working).length,duration:+w.durationMs||(+w.mins||0)*60000,date:Date.parse(w.date)||0
 })).filter(x=>x.sets>0&&Number.isFinite(x.duration)&&x.duration>0)
 .sort((a,b)=>b.date-a.date);
 if(workout.routineId==null||!remaining||candidates.length<3)return {remaining,finish:null,samples:candidates.length};
 const best=candidates.slice(0,8);
 const rates=best.map(x=>x.duration/x.sets).sort((a,b)=>a-b),mid=Math.floor(rates.length/2);
 const rate=rates.length%2?rates[mid]:(rates[mid-1]+rates[mid])/2;
 // Observed time per working set includes rest. Account for elapsed time
 // already spent on the current set so the finish clock stays stable.
 const spentOnRemaining=Math.max(0,elapsed-rate*(all.length-remaining));
 const timeLeft=Math.max(rate*.5,rate*remaining-spentOnRemaining);
 return {remaining,finish:now+timeLeft,samples:best.length};
}
function rwWorkoutDock(host){
 if(!d.now?.runningSince){host.innerHTML='';return;}
 let card=host.querySelector('[data-workout-dock]');
 if(!card){
  host.innerHTML='<div class="c rw-rest-card" data-workout-dock><div class="rw-rest-body"><button type="button" class="rw-workout-expand" data-workout-expand><span class="rw-workout-copy"><b data-workout-title></b><small data-workout-detail></small></span><span class="rw-workout-time"><b data-workout-clock></b><small data-workout-finish></small></span></button></div><button type="button" class="rw-rest-mini" data-rest-mini data-workout-return tabindex="-1"><b data-workout-mini></b></button></div>';
  card=host.querySelector('[data-workout-dock]');
 }
 const t=Math.floor(rxSessionElapsed()/1000),h=Math.floor(t/3600),m=Math.floor(t/60)%60,ss=String(t%60).padStart(2,'0');
 const label=(h?h+':'+String(m).padStart(2,'0'):m)+':'+ss;
 const elapsed=rxSessionElapsed(),stamp=Date.now();
 const key=[d.now.id,d.now.name,d.now.routineId,(d.past||[]).length,(d.now.ex||[]).map(e=>e.n+':'+(e.sets||[]).map(s=>s.w?'w':s.ok?'1':'0').join('')).join('|')].join('/');
 if(!rwWorkoutDockCache||rwWorkoutDockCache.key!==key||stamp-rwWorkoutDockCache.at>15000){
  rwWorkoutDockCache={key,at:stamp,summary:rwWorkoutDockSummary(d.now,d.past,elapsed,stamp)};
 }
 const summary=rwWorkoutDockCache.summary;
 const title=d.now.name||'Workout',routine=d.now.routineName||'';
 const detail=[routine&&routine!==title?routine:'',summary.remaining?summary.remaining+' sets left':'Ready to finish'].filter(Boolean).join(' · ');
 const finish=summary.finish?'Finish ~'+(rwDockTimeFormat||=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'})).format(new Date(summary.finish)):'';
 const put=(selector,value)=>{const el=card.querySelector(selector);if(el&&el.textContent!==value)el.textContent=value;};
 put('[data-workout-title]',title);put('[data-workout-detail]',detail);
 put('[data-workout-clock]',label);put('[data-workout-mini]',label);put('[data-workout-finish]',d.now.routineId==null?'':finish||(summary.remaining?'Needs 3 sessions':''));
 const expand=card.querySelector('[data-workout-expand]');
 expand.setAttribute('aria-label','Expand navigation. '+title+', '+detail+', '+label+' elapsed'+(finish?', '+finish+' based on '+summary.samples+' similar sessions':''));
 expand.title=d.now.routineId==null?'':summary.finish?'Finish estimate based on '+summary.samples+' matching saved sessions':'At least 3 matching saved sessions are required for a finish estimate';
 card.querySelector('[data-workout-return]').setAttribute('aria-label','Return to '+title+', '+label+' elapsed');
}
let rwWorkoutDockCache=null,rwDockTimeFormat=null;
window.RW_IS_WORKOUT_OPEN=()=>tab==='Training'&&!rxScreen&&!view&&edit==null;
window.RW_OPEN_ACTIVE_WORKOUT=()=>{
 if(!d.now)return;
 rxScreen='';tab='Training';view='';edit=null;subScreen=null;rwScreen='';
 draw();$('v').scrollTop=0;tick();
};
function rxFinalWorkoutSetDone(){const sets=(d.now?.ex||[]).flatMap(ex=>ex.sets||[]);return sets.length>0&&!!sets.at(-1).ok;}
function rxClearRest(){rest=0;rwPausedRemaining=0;d.restState=null;if(d.now)delete d.now.restPausedByWorkout;}
function rxPauseWorkout(){if(!d.now?.runningSince)return;for(const ex of d.now.ex||[])for(const s of ex.sets||[])if(s.activityTimer?.runningSince){s.activityTimer=RA.transition(s.activityTimer,'pause');s.activityTimer.pausedByWorkout=true;s.durationSeconds=Math.floor(s.activityTimer.elapsedMs/1000);}d.now.elapsedMs=rxSessionElapsed();d.now.runningSince=0;if(rest>0){rwPausedRemaining=Math.max(0,Math.ceil((rest-Date.now())/1000));rest=0;d.now.restPausedByWorkout=true;}rxPersistRest();}
function rxResumeWorkout(){if(!d.now||d.now.runningSince)return;for(const ex of d.now.ex||[])for(const s of ex.sets||[])if(s.activityTimer?.pausedByWorkout){s.activityTimer=RA.transition(s.activityTimer,'resume');}d.now.runningSince=Date.now();if(d.now.restPausedByWorkout){delete d.now.restPausedByWorkout;if(rwPausedRemaining>0){rest=Date.now()+rwPausedRemaining*1000;rwPausedRemaining=0;}}if(rxFinalWorkoutSetDone())rxClearRest();rxPersistRest();tick();}
function rxSaveCompletion(w){if(!w)return;if(!w.id)w.id='w-'+Date.now()+'-'+Math.random().toString(36).slice(2,8);const index=(d.past||[]).findIndex(x=>x.id===w.id);if(index<0)d.past.unshift(w);else d.past[index]=w;d.pendingCompletion=w;d.completionReceiptId=w.id;}
function rxCloseCompletion(){rxDiscardArmed=false;d.pendingCompletion=null;d.completionReceiptId=null;rxScreen='dashboard';tab='Home';rxStack=[];save();draw();$('v').scrollTop=0;}
function rxNewWorkoutId(){const base=`w-${Date.now()}`;let id=base,n=0;while((d.past||[]).some(w=>w.id===id))id=`${base}-${++n}`;return id;}
function rxFinish(){if(!d.now)return;rxLiveDiscardArmed=false;if((d.now.ex||[]).some(e=>(e.sets||[]).some(s=>!s.ok&&rxHasEntered(s)))&&!confirm('Some entered sets are not marked done. Finish without them?'))return;let setSequence=0;const sets=(d.now.ex||[]).flatMap(ex=>(ex.sets||[]).filter(s=>s.ok).map(s=>{const meta=rxMeta(ex.n,ex.m),muscles=rxWeights(meta);return {...s,activityType:RA.classify(ex),...(RA.classify(ex)==='cardio'?{distanceUnit:rxActivityUnit(s)}:{}),exerciseId:meta.id||s.exerciseId||null,id:s.id||`set-${Date.now()}-${setSequence++}`,ex:ex.n,m:meta.primary?.[0]||ex.m,primaryMuscles:meta.primary,secondaryMuscles:(meta.secondary||[]).map(x=>typeof x==='string'?x:x.m),muscles,unit:units,warmup:!!s.w};}));if(!sets.length){window.REPWISE_TOAST('Complete at least one set before finishing.',"warning");return;}const w={id:rxNewWorkoutId(),name:d.now.name||'Workout',date:new Date().toISOString(),start:d.now.start,durationMs:rxSessionElapsed(),mins:Math.max(0,Math.round(rxSessionElapsed()/60000)),sets,notes:d.now.notes||'',feel:d.now.feel||'',lowEnergy:!!d.now.lowEnergy,routineId:d.now.routineId??null,routineDayId:d.now.routineDayId??null,routineName:d.now.routineName||null,bodyWeight:d.now.startWeight||d.bw||'',recoveryRating:null};w.exerciseNotes=(d.now.ex||[]).map(x=>({ex:x.n,note:rxExNote(x).trim()})).filter(x=>x.note);rxClearRest();rxDiscardArmed=false;rxInsightWorkoutId=w.id;rxReceiptGroup=null;rxReceiptHead=null;rxSaveCompletion(w);d.now=null;rxReceiptGroup=null;save();rxScreen='completion';draw();$('v').scrollTop=0;}
function rxHaptic(pattern=10){try{if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(pattern);}catch(e){}}
window.RX_HAPTIC=rxHaptic;window.RX_MUSCLE_WEIGHTS=(name,group)=>rxWeights(rxMeta(name,group));
function rxBack(fromPop=false){if(rxScreen==='workout-detail'&&rxStack.length){const source=rxStack.at(-1);if(source.rxScreen==='completion'||(source.rxScreen==='workout-insights'&&d.pendingCompletion)){d.pendingCompletion=null;d.completionReceiptId=null;save();Object.assign(source,{rxScreen:'dashboard',tab:'Home',view:'',rwScreen:'',subScreen:null,edit:null,selectedExercise:'',scroll:0});}}if(rxEditingWorkout){if(fromPop){try{window.history.pushState({repwise:true},'','#workout');}catch{}}window.SetvuWorkoutEditor?.requestCancel();return;}if(rxCreateOpen){rxCreateOpen=false;draw();return;}if(rxWeekModal){rxWeekModal=false;draw();return;}if(rxRoutineModal||rxRoutineMenu!=null){rxRoutineModal=false;rxRoutineMenu=null;draw();return;}if(rxStack.length){const s=rxStack.pop();if(rxScreen==='exercise-detail'&&s.rxScreen==='library')s.search='';rxScreen=s.rxScreen;tab=s.tab;view=s.view;rwScreen=s.rwScreen;subScreen=s.subScreen;sel=s.sel;edit=s.edit;rxRange=s.range;rxSearchTerm=s.search;rxLibraryFilter=s.libraryFilter||'All';rxMuscleFilter=s.muscleFilter||'';rxMeasurement=s.measurement||'Chest';if(s.month)month=s.month;rxSelectedExercise=s.selectedExercise||'';rxEditingWorkout=false;draw();requestAnimationFrame(()=>{$('v').scrollTop=s.scroll||0;});if(!fromPop&&rxHistoryEntries>0){rxIgnorePop=true;rxHistoryEntries--;window.history.back();}return;}if(rxScreen){const was=rxScreen;rxScreen='';if(was==='history'&&tab==='History')tab='Home';draw();if(!fromPop&&rxHistoryEntries>0){rxIgnorePop=true;rxHistoryEntries--;window.history.back();}return;}if(tab==='History'){tab='Home';draw();return;}if(rwScreen){rwScreen='';draw();return;}if(view){view='';draw();return;}if(tab!=='Home'){tab='Home';draw();}}
function rxNavigate(screen){
 if(screen==='most-trained'){const mode=screen==='recovery'?'recovery':'trained';if(tab==='Insights'&&rxScreen==='unified-insights'){document.querySelector('[data-insights-mode="'+mode+'"]')?.click();}else{rxUnifiedMode=mode;rxSwitchSection('Insights');}return;}if(tab==='Home'&&(!rxScreen||rxScreen==='dashboard'))window.RX_HOME_SCROLL=$('v')?.scrollTop||0;if(screen==='library')rxSearchContext='library';rxStack.push({rxScreen,tab,view,rwScreen,subScreen,sel,edit,range:rxRange,search:rxSearchTerm,libraryFilter:rxLibraryFilter,muscleFilter:rxMuscleFilter,measurement:rxMeasurement,month:new Date(month.getFullYear(),month.getMonth(),1),selectedExercise:rxSelectedExercise,scroll:$('v')?.scrollTop||0});rxScreen=screen;if(screen==='library')rxSearchTerm='';rwScreen='';subScreen=null;view='';rxCreateOpen=false;draw();requestAnimationFrame(()=>{$('v').scrollTop=0;});try{window.history.pushState({repwise:true},'','#'+screen);rxHistoryEntries++;}catch(e){}}
function rxOpenWorkout(id){rxInsightWorkoutId=String(id);rxReceiptGroup=null;rxReceiptHead=null;rxStack.push({rxScreen,tab,view,rwScreen,subScreen,sel,edit,range:rxRange,search:rxSearchTerm,libraryFilter:rxLibraryFilter,muscleFilter:rxMuscleFilter,measurement:rxMeasurement,month:new Date(month.getFullYear(),month.getMonth(),1),selectedExercise:rxSelectedExercise,scroll:$('v')?.scrollTop||0});rxScreen='workout-detail';rxSelectedExercise=String(id);rxEditingWorkout=false;draw();requestAnimationFrame(()=>{$('v').scrollTop=0;});try{window.history.pushState({repwise:true},'','#workout');rxHistoryEntries++;}catch(e){}}

// Replace the old routine editor and active workout with explicit, per-set planning/logging controls.
const rxTrainOld=train;
train=function(){if(rxScreen==='library')return rxLibraryView();if(rxScreen==='exercise-detail')return rxExerciseDetail(rxSelectedExercise);if(d.now)return rxActiveWorkout();if(edit!=null)return rxDayEditor();if(view==='lib')return rxLibraryView();if(view==='stats')return rwStatsView();return rxTrainingHome();};
const rxHistoryOld=history;
history=function(){return rxHistoryView();};
const rxLibraryOld=libView;
libView=function(){return rxLibraryView();};
libList=function(){const q=(rxSearchTerm||'').toLowerCase();return rxCatalog.filter(x=>!q||x.n.toLowerCase().includes(q)).map(x=>`<div class="rw-library-card"><button class="rw-library-main" data-rx="exercise-detail|${rxEsc(x.n)}"><span><b>${rxEsc(x.n)}</b><small>${rxEsc(x.group)}</small></span></button></div>`).join('');};

function rxStrengthView(){const base=rwStrengthView();const names=[...new Set((d.past||[]).flatMap(w=>(w.sets||[]).filter(s=>rxWorking(s)&&+s.wt>0&&+s.reps>0).map(s=>s.ex)))].slice(0,5);const rows=names.map(name=>{const points=(d.past||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).flatMap(w=>(w.sets||[]).filter(s=>s.ex===name&&rxWorking(s)&&+s.wt>0&&+s.reps>0).map(s=>({date:w.date,value:rwWt(s)*(1+(+s.reps)/30)})));return points.length>1?`<section class="c"><b>${rxEsc(name)}</b>${rxChart(rxTrendPoints(points.map(x=>x.value),points.map(x=>x.date)),`${name} estimated 1RM`,` ${units}`)}</section>`:'';}).join('');return base+(rows?`<h2>Individual exercise progression</h2>${rows}`:'');}

// Add trend graphs to the existing Statistics screen without replacing its layout.
const rxStatsOld=rwStatsView;
rwStatsView=function(){rxRange=typeof per==='number'?per:30;const base=rxStatsOld();const rows=rxDailySeries();if(!rows.length)return base;const bw=(d.weightLogs||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));const weightTrend=bw.length>1?`<section class="c"><b>Bodyweight progression</b>${rxChart(rxTrendPoints(bw.map(x=>x.value*(units==='lb'?2.20462:1)),bw.map(x=>x.date)),'Bodyweight',` ${units}`)}</section>`:'';return base+weightTrend+`<section class="c"><b>Training trends</b><p class="m">Additional trends from the same completed workout records.</p><b class="rx-subtitle">Working sets over time</b>${rxChart(rxTrendPoints(rows.map(x=>x.sets),rows.map(x=>x.date)),'Working sets',' sets')}<b class="rx-subtitle">Training volume over time</b>${rxChart(rxTrendPoints(rows.map(x=>x.volume),rows.map(x=>x.date)),'Training volume',` ${units}`)}</section>`;};
const rxSettingsOld=rwSettingsView;
rwSettingsView=function(){let html=rxSettingsOld();html=html.replace('<div class="rw-settings-section-title">TRAINING PREFERENCES</div>','<div class="rw-settings-section-title">TRAINING PROFILE</div><section class="rw-settings-card">'+rxPreferenceRows()+'</section><div class="rw-settings-section-title">TRAINING PREFERENCES</div>');const row=`<div class="rw-setting-row"><div class="rw-setting-copy"><span>Recommended Rest Periods</span><small>Use exercise, effort, fatigue and your logged rest history to suggest rest time.</small></div><button class="rw-switch ${d.recommendedRestEnabled!==false?'enabled':''}" data-rx="toggle-recommended-rest" role="switch" aria-label="Recommended Rest Periods" aria-checked="${d.recommendedRestEnabled!==false}"><i></i></button></div>`;html=html.replace('<div class="rw-setting-row rw-rest-duration-row',row+'<div class="rw-setting-row rw-rest-duration-row');html=html.replace('v14.0','v16.2');html=html.replace('Your data stays in this browser on this device.','Your workout data is stored locally on this device. Cloud sync is not configured.');html=html.replace('</section>\n    <p class="rw-settings-foot">', '</section>\n    <section class="c rw-offline-availability"><b>Offline availability</b><p id="rx-network-status" class="m">'+(navigator.onLine?'Online · offline app shell is configured; open once online before going offline':'Offline · local workout logging remains available')+'</p><p class="m">This device stores workouts locally. Cross-device cloud sync requires a server account and is not configured.</p></section>\n    <p class="rw-settings-foot">');html=html.replace('REPWISE · v16.2<br>Your data stays in this browser on this device.','REPWISE · v16.2 · Created by Aidan James<br>Workout data is stored locally on this device.');return html;};

// A single rest model is used for all sets. It adapts from current effort and historical performance.
function rxRecommendedRest(ex,set){const n=(ex?.n||'').toLowerCase(),compound=/squat|deadlift|press|row|pull|dip|lunge|thrust|chin|hip hinge|push press/.test(n),isolation=/curl|raise|fly|extension|pushdown|kickback|calf|crunch/.test(n);let sec=compound?150:isolation?75:105;const rir=set?.rir===''||set?.rir==null?2:+set.rir;if(rir<=0)sec+=35;else if(rir===1)sec+=20;else if(rir>=4)sec-=10;if(+set?.reps<=5)sec+=20;const weight=rwWt(set||{});if(weight>0){const prevWeights=(d.past||[]).flatMap(w=>(w.sets||[]).filter(s=>s.ex===ex?.n&&!s.w&&!s.warmup&&rwWt(s)>0&&+s.reps>0).map(s=>rwWt(s)*(1+(+s.reps)/30)));if(prevWeights.length){const best=Math.max(...prevWeights);if(weight*(1+(+set.reps||8)/30)>=best*.9)sec+=15;}}
 const done=(ex?.sets||[]).filter(s=>s.ok&&!s.w),prev=done.at(-1);if(prev&&+prev.reps>0&&+set?.reps>0){const drop=(+prev.reps-(+set.reps))/(+prev.reps);if(drop>.2)sec+=30;else if(drop<.05)sec-=10;}
 const history=(d.past||[]).flatMap(w=>(w.sets||[]).filter(s=>s.ex===ex?.n&&s.actualRestSeconds>0));if(history.length){const avg=history.reduce((a,s)=>a+s.actualRestSeconds,0)/history.length;sec=Math.round(sec*.65+avg*.35);}
 const target=rxWeights(rxMeta(ex?.n,ex?.m)).map(x=>x.m);const fatigue=(d.now?.ex||[]).filter(x=>x.n!==ex?.n).reduce((a,x)=>a+(x.sets||[]).filter(s=>s.ok&&!s.w&&rxWeights(rxMeta(x.n,x.m)).some(y=>target.includes(y.m))).length,0);sec+=Math.min(40,fatigue*5);const shortDrop=history.filter(s=>s.actualRestSeconds<sec&&s.repDropPercent>.2),shortStable=history.filter(s=>s.actualRestSeconds<sec&&s.repDropPercent<=.1);if(shortDrop.length>=2)sec+=15;else if(shortStable.length>=3)sec-=10;return Math.max(45,Math.min(300,Math.round(sec/15)*15));}
restFor=(ex,set)=>d.recommendedRestEnabled===false?Math.max(15,+d.restDuration||180):rxRecommendedRest(ex,set);
let rxLastSetCompletedAt=0;
tick=function(){
 const now=Date.now();
 if(!d.now||rxFinalWorkoutSetDone()){const had=!!(rest||rwPausedRemaining||d.restState);rxClearRest();if(had)save();}
 if(rest>0&&rest<=now){rest=0;rwPausedRemaining=0;d.restState=null;if(d.now)delete d.now.restPausedByWorkout;save();rxHaptic(12);}
 const elapsed=Math.floor(rxSessionElapsed()/1000),hours=Math.floor(elapsed/3600),minutes=Math.floor(elapsed/60)%60,seconds=String(elapsed%60).padStart(2,'0');
 const clock=(hours?hours+':'+String(minutes).padStart(2,'0'):minutes)+':'+seconds;
 const left=rest>0?Math.max(0,Math.ceil((rest-now)/1000)):rwPausedRemaining;
 window.RW_DOCK?.render({workout:d.now?{time:clock,paused:!d.now.runningSince}:null,
  rest:d.now&&left>0?{time:Math.floor(left/60)+':'+String(left%60).padStart(2,'0'),paused:!rest,progress:restLen?100*left/restLen:0}:null});
};

// Persist data migrations without clearing existing local records or inserting demo sessions.
d.weightLogs=Array.isArray(d.weightLogs)?d.weightLogs:[];d.measurementLogs=Array.isArray(d.measurementLogs)?d.measurementLogs:[];d.recommendedRestEnabled=d.recommendedRestEnabled!==false;d.past=Array.isArray(d.past)?d.past:[];
const rxNormalizeSetRir=set=>{if(set&&set.rir!==''&&set.rir!=null)set.rir=rxRirValue(set.rir);};
d.past.forEach(w=>(w.sets||[]).forEach(rxNormalizeSetRir));
(d.days||[]).forEach(day=>(day.e||[]).forEach(ex=>rxPlanSets(ex).forEach(rxNormalizeSetRir)));
(d.now?.ex||[]).forEach(ex=>(ex.sets||[]).forEach(rxNormalizeSetRir));
(d.pendingCompletion?.sets||[]).forEach(rxNormalizeSetRir);
d.past.forEach(w=>(w.sets||[]).forEach(s=>{if(!s.muscles){const meta=rxMeta(s.ex,s.m);s.primaryMuscles=meta.primary;s.secondaryMuscles=(meta.secondary||[]).map(x=>typeof x==='string'?x:x.m);s.muscles=rxWeights(meta);}}));

// Keep the existing Home design but turn its overview cards into navigation and remove the two unwanted sections.
const rxHomeOriginal=home;
home=function(){return rxHome();};

// Render new pages while allowing the existing visual identity and tab bar to remain intact.
const rxDrawOriginal=draw;
draw=function(){
 if(!rxScreen)return rxDrawOriginal();
 if(rxScreen!=='recovery'&&svCompact){svSelected=null;svRemoveCompact();}
 let html='';
 if(rxScreen==='routine-builder')html=window.RepwiseRoutineBuilder.render(); else if(rxScreen==='muscle-analytics')html=rxProductMuscles(); else if(rxScreen==='plan-day')html=edit!=null?rxDayEditor():rxProductDayView(); else if(rxScreen==='training-notes')html=rwHeader('Training notes')+rxHomeNotes(); else if(rxScreen==='unified-insights')html=rxUnifiedView(); else if(rxScreen==='muscle-head')html=rxHeadView(rxSelectedExercise); else if(rxScreen==='dashboard')html=rxHomeCompact(); else if(rxScreen==='recovery-muscle')html=rxMuscleDetail(rxAnatomyName(rxSelectedExercise)); else if(rxScreen==='trained-muscle')html=rxTrainedMuscleView(rxSelectedExercise)+rxHeadLinks(rxSelectedExercise,'trained'); else if(rxScreen==='recovery')html=rxRecoveryView();
 else if(rxScreen==='recovery-history')html=svRecoveryHistory();
 else if(rxScreen==='muscle-balance')html=svMuscleBalance();
 else if(rxScreen==='most-trained')html=rxMostTrainedView();
 else if(rxScreen==='muscle-detail')html=rxMuscleDetail(rxSelectedExercise);
 else if(rxScreen==='sets')html=rxSetsView();
 else if(rxScreen==='bodyweight')html=rxBodyweightView();
 else if(rxScreen==='strength')html=rxStrengthView();
 else if(['settings','settings-appearance','settings-profile','settings-equipment'].includes(rxScreen))html=rwSettingsView(rxScreen==='settings'?'':rxScreen.slice(9));
 else if(rxScreen==='measurements')html=rxMeasurementsView();
 else if(rxScreen==='history')html=rxHistoryView();
 else if(rxScreen==='sessions')html=rxSessionsView();
 else if(rxScreen==='workout-detail')html=rxEditingWorkout?rxWorkoutEdit(rxSelectedExercise):rxWorkoutDetail(rxSelectedExercise);
 else if(rxScreen==='completion')html=rxCompletionView();
 else if(rxScreen==='workout-insights')html=rxWorkoutInsightView();
 else if(rxScreen==='cardio-insights')html=rxCardioView();
 else if(rxScreen==='library')html=rxLibraryView();
 else if(rxScreen==='exercise-detail')html=rxExerciseDetail(rxSelectedExercise);
 else if(rxScreen==='insights')html=rxInsightsView(); else if(rxScreen==='exercise-analytics')html=rxAnalyticsDetailed(rxSelectedExercise);
 else if(rxScreen==='statistics')html=rwStatsView();
 else html=rxHomeOriginal();
 const homeRecoveryKey=rxScreen==='dashboard'?Math.floor(Date.now()/60000)+'|'+repwiseSaveRevision:null;
 const existingHomeMap=homeRecoveryKey&&$('a3d')?.classList.contains('rw-home-anatomy')?$('a3d'):null;
 $('v').innerHTML=html;
 const impactPage=rxScreen==='recovery-muscle'||rxScreen==='muscle-detail'?'impact|'+rxSelectedExercise:'';
 if(impactPage&&impactPage!==rxImpactPage)document.querySelector('.rw-impact-card')?.classList.add('is-entering');rxImpactPage=impactPage;
 if(existingHomeMap&&$('a3d')?.classList.contains('rw-home-anatomy'))$('a3d').replaceWith(existingHomeMap);
 if(rxScreen==='workout-detail'&&rxEditingWorkout)window.SetvuWorkoutEditor.mount();
 if(rxScreen==='workout-detail'&&!rxEditingWorkout&&$('session-a3d'))rxMountSessionReport();
 if(rxScreen==='unified-insights'||rxScreen==='muscle-analytics'){rxMountUnified();} else if(rxScreen==='workout-insights'){rxMountWorkoutInsights();} else if($('a3d')){
  let worked=null,select=null;
  if(rxScreen==='dashboard')select=rxHomeRecoverySelection;
  if(rxScreen==='recovery')select=group=>svSelectMuscle(group);
  if(rxScreen==='most-trained'){
   const rows=rxTrainingDistribution(rxTrainingPeriod),max=rows[0]?.stimulus||1;worked={};
   for(const r of rows)if(r.group)worked[r.group]={sets:r.sets.toFixed(1),ratio:r.stimulus/max,name:r.name};
   select=group=>{const node=$('rx-trained-selection'),row=rows.find(r=>r.group===group);if(node)node.textContent=group?(row?row.name+': '+row.stimulus.toFixed(1)+' estimated contribution':'No mapped training for this group.'):'';};
  }
  if($('a3d')!==existingHomeMap){if(rxScreen==='dashboard'){$('a3d')._rwRecoveryKey=homeRecoveryKey;$('a3d')._rwPast=d.past;}if(rxScreen==='recovery'){
   const initial=svPendingGroup;svPendingGroup=null;
   A3D.mount($('a3d'),d,null,svSelectMuscle,{mode:'recovery',initialGroup:initial,onOpen:svSelectMuscle,onSettled:svMuscleSettled});
  }else if(rxScreen==='dashboard')A3D.mount($('a3d'),d,null,null,{mode:'preview',onSettled:g=>{if(g&&rxAnatomyNames[g])svGoRecovery(rxAnatomyName(g));},onOpen:g=>{if(rxAnatomyNames[g])svGoRecovery(rxAnatomyName(g));}});
  else if(rxScreen==='recovery-muscle')A3D.mount($('a3d'),d,null,null,{mode:'recovery',initialGroup:rxSelectedExercise,onOpen:g=>{rxSelectedExercise=g;draw();}});else A3D.mount($('a3d'),d,worked,select);}
  else {
   if(existingHomeMap._rwRecoveryKey!==homeRecoveryKey||existingHomeMap._rwPast!==d.past){
    existingHomeMap._rwRecoveryKey=homeRecoveryKey;existingHomeMap._rwPast=d.past;A3D.refreshColors('a3d');
   }
   rxHomeRecoverySelection(window.REPWISE_ANATOMY_AUDIT.state('a3d')?.selected||null);
  }
 }

};

// Navigation and app interactions use one delegated handler; Home/History/Training all share the same records.
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-rx]');if(!b)return;const raw=b.dataset.rx,[a,...rxParts]=raw.split('|'),v=rxParts.join('|');
 if(a==='head-open'){rxNavigate('muscle-head');rxSelectedExercise=v;draw();return;}
 if(a==='head-switch'){rxSelectedExercise=v;draw();return;}
 if(a==='anatomy-return'){if(rxStack.at(-1)?.rxScreen===v)rxBack();else rxNavigate(v);return;} if(a==='cancel-live-discard'){rxLiveDiscardArmed=false;draw();return;}
 if(a==='discard-live'){if(!d.now)return;if(!rxLiveDiscardArmed){rxLiveDiscardArmed=true;draw();return;}rxLiveDiscardArmed=false;rxClearRest();d.now=null;rxScreen='';tab='Training';view='';rwScreen='';subScreen=null;edit=null;save();draw();$('v').scrollTop=0;window.REPWISE_TOAST('Workout discarded.');return;}
 if(a==='unplanned-start'){rxStartStandalone();return;}
 if(a==='start-cardio'){rxStartStandalone(v);return;}
 if(a==='clear-workouts-cancel'){rxClearWorkoutsArmed=false;draw();return;}
 if(a==='clear-workouts'){if(!rxClearWorkoutsArmed){rxClearWorkoutsArmed=true;draw();return;}d.past=[];d.completionReceiptId=null;d.pendingCompletion=null;rxClearWorkoutsArmed=false;save();draw();window.REPWISE_TOAST('Past workouts cleared.');return;}
 if(a==='home-start'){tab='Training';rxScreen='';subScreen=null;rwScreen='';view='';edit=null;rxRoutineReview=null;rxRoutineManaging=false;draw();$('v').scrollTop=0;return;}
 if(a==='routine-home'){rxRoutineStarting=false;rxRoutineManaging=false;rxRoutineReview=null;draw();$('v').scrollTop=rxRoutineListScroll;return;}
 if(a==='routine-select'){rxSaveRoutineState();if(!d.routines.some(r=>r.id===+v))return;rxRoutineReview=+v;rxRoutineManaging=false;draw();$('v').scrollTop=0;return;}
 if(a==='routine-review'){rxRoutineStarting=false;rxRoutineManaging=false;rxSaveRoutineState();rxRoutineListScroll=$('v').scrollTop;rxRoutineReview=+v;draw();$('v').scrollTop=0;return;}
 if(a==='routine-template'){rxTemplate=v;const name=$('rx-routine-name');if(name)name.value=v;return;}
 if(a==='routine-list'){rxSaveRoutineState();rxRoutineManaging=true;rxRoutineReview=null;draw();return;}
 if(a==='routine-duplicate'){
  rxSaveRoutineState();const source=d.routines.find(r=>r.id===+v);if(!source)return;
  const id=Math.max(Date.now(),...d.routines.map(r=>+r.id+1)),copy=JSON.parse(JSON.stringify(source));copy.id=id;copy.n=(source.n||'Routine')+' copy';
  d.routines.push(copy);save();draw();return;
 }
 if(a==='day-duplicate'){
  const source=d.days[+v];if(!source)return;const copy=JSON.parse(JSON.stringify(source));copy.n=(source.n||'Day')+' copy';d.days.push(copy);rxSaveRoutineState();save();draw();return;
 }
 if(a==='day-move'){
  const [i,delta]=v.split(',').map(Number),j=i+delta;if(!rxDays()[i]||!rxDays()[j])return;
  [rxDays()[i],rxDays()[j]]=[rxDays()[j],rxDays()[i]];rxReviewedRoutine().week=rxWeeks().map(x=>x===i?j:x===j?i:x);if(rxReviewedRoutine().id===d.rid)link();rxSaveRoutineState();save();draw();return;
 }
 if(a==='routine-move-ex'){
  const [i,delta]=v.split(',').map(Number),j=i+delta,ex=rxDays()[edit]?.e;if(!ex?.[i]||!ex[j])return;
  [ex[i],ex[j]]=[ex[j],ex[i]];rxSaveRoutineState();save();draw();return;
 }
 if(a==='back'){e.preventDefault();rxBack();return;}
 if(a==='open'){e.preventDefault();if(v==='history'){rxNavigate('history');tab='History';draw();}else if(v==='sessions')rxNavigate('sessions');else if(v==='library')rxNavigate('library');else if(v==='statistics')rxNavigate('statistics');else rxNavigate(v);return;}
 if(a==='workout'){e.preventDefault();rxOpenWorkout(v);return;}
 if(a==='muscle'){const group=Object.keys(rxAnatomyNames).find(g=>rxAnatomyName(g)===v);rxSelectedExercise=group||v;rxNavigate(group?'recovery-muscle':'muscle-detail');return;}
 if(a==='range'){rxRange=+v;draw();return;}
 if(a==='continue-session'){if(d.now){rxScreen='';tab='Training';view='';edit=null;draw();$('v').scrollTop=0;tick();}return;}
 if(a==='training-period'){rxTrainingPeriod=v;draw();return;}
 if(a==='date'){sel=sel===v?'':v;const selectedDate=new Date(v);if(!isNaN(selectedDate))month=new Date(selectedDate.getFullYear(),selectedDate.getMonth(),1);draw();return;}
 if(a==='clear-date'){sel='';draw();return;}
 if(a==='month'){month=new Date(month.getFullYear(),month.getMonth()+(v==='prev'?-1:1),1);draw();return;}
 if(a==='rating'){d.pendingCompletion.recoveryRating=+v;save();draw();return;}
 if(a==='completion-home'){rxCloseCompletion();return;}
 if(a==='completion-insights'){rxInsightWorkoutId=d.pendingCompletion?.id;rxReceiptGroup=null;rxReceiptHead=null;rxScreen='workout-insights';draw();$('v').scrollTop=0;return;}
 if(a==='saved-workout-insights'){rxInsightWorkoutId=v;rxReceiptGroup=null;rxReceiptHead=null;rxNavigate('workout-insights');return;}
 if(a==='workout-insights-back'){if(d.pendingCompletion&&rxInsightWorkoutId===d.pendingCompletion.id){rxScreen='completion';draw();$('v').scrollTop=0;}else rxBack();return;}
 if(a==='receipt-head'){rxReceiptHead=v;A3D.focusHead('a3d',v);rxReceiptPanel();return;}
 if(a==='completion-back'){rxScreen='completion';draw();$('v').scrollTop=0;return;}
 if(a==='save-completion'){rxCloseCompletion();return;}
 if(a==='cancel-discard'){rxDiscardArmed=false;draw();return;}
 if(a==='discard-completion'){if(!rxDiscardArmed){rxDiscardArmed=true;draw();return;}const id=d.completionReceiptId;if(id)d.past=d.past.filter(w=>w.id!==id);rxDiscardArmed=false;rxCloseCompletion();return;}
 if(a==='save-weight'){const value=+($('rx-weight')?.value||0);if(!(value>0)){$('rx-weight')?.focus();return;}const date=$('rx-weight-date')?.value||rxToday();d.weightLogs=d.weightLogs||[];d.weightLogs.push({id:`bw-${Date.now()}`,date,value:units==='lb'?value/2.20462:value});d.weightLogs.sort((a,b)=>new Date(a.date)-new Date(b.date));d.bw=value;save();draw();return;}
 if(a==='delete-weight'){d.weightLogs=(d.weightLogs||[]).filter(x=>x.id!==v);save();draw();return;}
 if(a==='measurement'){rxMeasurement=v;draw();return;}
 if(a==='save-measurements'){const values={};document.querySelectorAll('[data-rx-measure]').forEach(el=>{if(el.value!==''&&+el.value>0)values[el.dataset.rxMeasure]=+el.value;});if(!Object.keys(values).length){window.REPWISE_TOAST('Enter at least one measurement.',"warning");return;}d.measurementLogs.push({id:`m-${Date.now()}`,date:$('rx-measure-date')?.value||rxToday(),values});save();draw();return;}
 if(a==='delete-measure'){d.measurementLogs=d.measurementLogs.filter(x=>x.id!==v);save();draw();return;}
 if(a==='exercise-detail'){rxSelectedExercise=v;rxNavigate('exercise-detail');return;}
 if(a==='favorite'){d.fav=d.fav||[];d.fav=d.fav.includes(v)?d.fav.filter(x=>x!==v):[...d.fav,v];save();draw();return;}
 if(a==='lib-filter'){rxLibraryFilter=v;draw();return;}
 if(a==='lib-muscle'){rxMuscleFilter=rxMuscleFilter===v?'':v;draw();return;}
 if(a==='create-open'){rxNewActivityType='strength';rxCreateContext=v||'library';rxSearchContext=v||'library';rxSelectedPrimary=[];rxSelectedSecondary=[];rxCreateOpen=true;draw();return;}
 if(a==='create-close'){rxCreateOpen=false;draw();return;}
 if(a==='select-primary'){rxSelectedPrimary=rxSelectedPrimary.includes(v)?rxSelectedPrimary.filter(x=>x!==v):[...rxSelectedPrimary,v];rxSelectedSecondary=rxSelectedSecondary.filter(x=>!rxSelectedPrimary.includes(x));draw();return;}
 if(a==='select-secondary'){rxSelectedSecondary=rxSelectedSecondary.includes(v)?rxSelectedSecondary.filter(x=>x!==v):[...rxSelectedSecondary,v];draw();return;}
 if(a==='create-save'){rxCreateCustom();return;}
 if(a==='choose-exercise'){rxHaptic(8);rxAddExerciseToContext(v);return;}
 if(a==='add-exercise-to-training'){rxSearchContext=d.now?'session':'routine';rxAddExerciseToContext(v);return;}
 if(a==='routine-new'){rxTemplate=null;rxRoutineReview=null;rxRoutineManaging=false;rxRoutineStarting=false;rxRoutineModal=true;draw();return;}
 if(a==='routine-create-save'){const name=$('rx-routine-name')?.value.trim();if(!name){$('rx-routine-name')?.focus();return;}rxSaveRoutineState();const id=Math.max(Date.now(),...(d.routines||[]).map(r=>+r.id+1));const days=rxTemplates[rxTemplate]?[{n:rxTemplate,e:rxTemplates[rxTemplate].filter(n=>window.RepwiseExerciseCatalog?.find(n)).map(n=>({n,m:rxMeta(n).group,s:2,t:'8 reps'}))}]:[{n:'Workout Day 1',e:[]}];d.routines.push({id,n:name,days,week:Array(7).fill(-1)});d.rid=id;d.days=days;d.week=Array(7).fill(-1);rxRoutineReview=id;rxTemplate=null;rxRoutineModal=false;rxRoutineManaging=false;rxRoutineStarting=false;tab='Training';rxScreen='';view='';edit=null;save();draw();$('v').scrollTop=0;return;}
 if(a==='routine'){rxSaveRoutineState();d.rid=+v;link();rxRoutineMenu=null;save();draw();return;}
 if(a==='routine-menu-close'){rxRoutineMenu=null;rxRoutineModal=false;draw();return;}
 if(a==='routine-rename'){const r=d.routines.find(x=>x.id===+v);if(r){const name=prompt('Rename routine',r.n);if(name&&name.trim())r.n=name.trim();}rxRoutineMenu=null;save();draw();return;}
 if(a==='routine-delete'){if(d.routines.length<=1){window.REPWISE_TOAST('Keep at least one routine.',"warning");return;}{d.routines=d.routines.filter(x=>x.id!==+v);if(d.rid===+v){d.rid=d.routines[0].id;link();}rxRoutineReview=null;}rxRoutineMenu=null;save();draw();return;}
 if(a==='day-add'){rxDays().push({n:'',e:[]});edit=rxDays().length-1;save();draw();return;}
 if(a==='day-edit'){edit=+v;rxSearchContext='routine';rxSearchTerm='';draw();return;}
 if(a==='day-save'){if(edit!=null){rxDays()[edit].n=$('rx-day-name')?.value.trim()||'Workout Day';rxSaveRoutineState();}edit=null;save();draw();return;}
 if(a==='day-delete'){if(edit==null)return;{const index=edit;rxDays().splice(index,1);rxReviewedRoutine().week=(rxWeeks()||[]).map(x=>x===index?-1:x>index?x-1:x);if(rxReviewedRoutine().id===d.rid)link();edit=null;rxSaveRoutineState();save();if(rxScreen==='plan-day')rxBack();else draw();}return;}
 if(a==='routine-remove-ex'){rxDays()[edit]?.e.splice(+v,1);save();draw();return;}
 if(a==='plan-remove'){const [i,j]=v.split(',').map(Number);const rows=rxPlanSets(rxDays()[edit].e[i]);if(rows.length>1)rows.splice(j,1);rxDays()[edit].e[i].s=rows.length;save();draw();return;}
 if(a==='plan-add'){const i=+v;rxPlanSets(rxDays()[edit].e[i]).push({wt:'',reps:8,rir:2,w:false});rxDays()[edit].e[i].s=rxDays()[edit].e[i].planSets.length;save();draw();return;}
 if(a==='plan-warmup'){const i=+v;rxPlanSets(rxDays()[edit].e[i]).unshift({wt:'',reps:6,rir:4,w:true});rxDays()[edit].e[i].s=rxDays()[edit].e[i].planSets.length;save();draw();return;}
 if(a==='week-open'){rxWeekModal=true;draw();return;}
 if(a==='week-close'){rxWeekModal=false;draw();return;}
 if(a==='week-save'){rxWeekModal=false;rxSaveRoutineState();save();draw();return;}
 if(a==='routine-start'){rxRoutineStarting=true;rxRoutineListScroll=$('v').scrollTop;rxRoutineReview=+v;rxRoutineManaging=false;draw();$('v').scrollTop=0;return;}
 if(a==='routine-activate'){d.rid=+v;link();save();draw();return;}
 if(a==='start-day'){if(d.now){window.REPWISE_TOAST('Finish your current workout before starting another.',"warning");return;}rxNewSessionFromDay(+v);if(d.now){d.now.elapsedMs=0;d.now.runningSince=Date.now();save();}return;}
 if(a==='finish'){rxFinish();return;}
 if(a==='session-pause'){if(!d.now)return;if(d.now.runningSince)rxPauseWorkout();else rxResumeWorkout();save();draw();tick();return;}
 if(a==='session-remove-set'){const [i,j]=v.split(',').map(Number);if(d.now.ex[i].sets.length>1)d.now.ex[i].sets.splice(j,1);save();draw();return;}
 if(a==='session-add-set'){d.now.ex[+v].sets.push({id:`set-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,wt:'',reps:'',rir:2,w:false,ok:false});save();draw();return;}
 if(a==='session-add-warmup'){d.now.ex[+v].sets.unshift({id:`set-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,wt:'',reps:'',rir:4,w:true,ok:false});save();draw();return;}
 if(a==='session-remove-ex'){d.now.ex.splice(+v,1);save();draw();return;}
 if(a==='warm-toggle'){const [i,j]=v.split(',').map(Number);d.now.ex[i].sets[j].w=!d.now.ex[i].sets[j].w;save();draw();return;}
 if(a.startsWith('activity-')){rxActivityAction(a.slice(9),v);return;}
 if(a==='note-new'){rxNoteEditing='new';rxNoteDraft='';draw();return;}
 if(a==='note-edit'){rxNoteEditing=v;rxNoteDraft=v==='legacy'?d.notes||'':(d.trainingNotes||[]).find(n=>n.id===v)?.text||'';draw();return;}
 if(a==='note-cancel'){rxNoteEditing=null;rxNoteDraft='';draw();return;}
 if(a==='note-save'){const text=rxNoteDraft.trim();if(!text){window.REPWISE_TOAST('Enter a note first.','warning');return;}d.trainingNotes=d.trainingNotes||[];if(rxNoteEditing==='legacy')d.notes=text;else if(rxNoteEditing==='new')d.trainingNotes.push({id:'note-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),text});else{const n=d.trainingNotes.find(x=>x.id===rxNoteEditing);if(n)n.text=text;}rxNoteEditing=null;rxNoteDraft='';save();draw();window.REPWISE_TOAST('Note saved.');return;}
 if(a==='note-delete'){if(v==='legacy')d.notes='';else d.trainingNotes=(d.trainingNotes||[]).filter(n=>n.id!==v);rxNoteEditing=null;save();draw();window.REPWISE_TOAST('Note deleted.');return;}
 if(a==='report-exercise'){rxNavigate('exercise-analytics');rxSelectedExercise=v;rwExerciseName=v;draw();return;}
 if(a==='remove-activity-record'){const w=(d.past||[]).find(x=>(x.id||x.date)===rxSelectedExercise)||(d.past||[]).find(x=>x.date===rxSelectedExercise);if(w){w.sets.splice(+v,1);save();draw();window.REPWISE_TOAST('Activity entry deleted.');}return;}
 if(a==='set-done'){if(!d.now)return;const [i,j]=v.split(',').map(Number),ex=d.now.ex[i],s=ex.sets[j];if(RA.classify(ex)!=='strength'){if(!s.ok&&!rxActivityValid(s)&&!(s.activityTimer&&RA.elapsed(s.activityTimer)>0)){window.REPWISE_TOAST('Enter a duration or activity result first.','warning');return;}if(s.activityTimer){s.durationSeconds=Math.floor(RA.elapsed(s.activityTimer)/1000);delete s.activityTimer;}s.activityType=RA.classify(ex);s.ok=!s.ok;s.completedAt=Date.now();save();draw();return;}if(!s.ok){if(rxMeta(ex.n,ex.m).group==='Cardio'&&!((+s.cardioMinutes>0)||(+s.cardioDistance>0))){window.REPWISE_TOAST('Enter minutes or distance first.','warning');return;}if(!d.now.runningSince)rxResumeWorkout();const previousWorkout=[...(d.past||[])].reverse().find(w=>(w.sets||[]).some(q=>q.ex===ex.n&&!q.w&&!q.warmup));const previousSets=(previousWorkout?.sets||[]).filter(q=>q.ex===ex.n&&!q.w&&!q.warmup);const workingSetIndex=ex.sets.slice(0,j).filter(q=>!q.w&&!q.warmup).length;const previousSet=previousSets[workingSetIndex];if(!s.wt&&previousSet?.wt!=null)s.wt=previousSet.wt;if(!s.reps&&previousSet?.reps!=null)s.reps=previousSet.reps;s.wt=s.wt||'';if(rxMeta(ex.n,ex.m).group!=='Cardio')s.reps=s.reps||8;s.ok=true;s.completedAt=Date.now();const prev=ex.sets.slice(0,j).reverse().find(x=>x.ok&&!x.w);if(prev?.completedAt){prev.actualRestSeconds=Math.round((s.completedAt-prev.completedAt)/1000);if(+prev.reps>0&&+s.reps>0)prev.repDropPercent=(+prev.reps-+s.reps)/+prev.reps;}restLen=rxChosenRest(ex,s);rest=s.w||rxMeta(ex.n,ex.m).group==='Cardio'||d.auto===false||rxFinalWorkoutSetDone()?0:Date.now()+restLen*1000;rwPausedRemaining=0;d.restState=null;rxPersistRest();if(!s.w){s.recommendedRestSeconds=restLen;rxHaptic(8);}}else{s.ok=false;rxClearRest();rxPersistRest();}save();draw();tick();return;}
 if(a==='rest-adjust'){if(rest)rest+=+v*1000;else if(rwPausedRemaining)rwPausedRemaining=Math.max(0,rwPausedRemaining+(+v));restLen=Math.max(15,restLen+(+v));rxPersistRest();tick();return;}
 if(a==='rest-pause'){if(rest){rwPausedRemaining=Math.max(0,Math.ceil((rest-Date.now())/1000));rest=0;}else if(rwPausedRemaining){rest=Date.now()+rwPausedRemaining*1000;rwPausedRemaining=0;if(d.now)delete d.now.restPausedByWorkout;}rxPersistRest();tick();return;}
 if(a==='rest-skip'){rest=0;rwPausedRemaining=0;d.restState=null;save();tick();return;}
 if(a==='start-rest'){if(!d.now||rxFinalWorkoutSetDone())return;if(!d.now.runningSince)rxResumeWorkout();let seconds=180;if(v==='manual'){const done=(d.now?.ex||[]).flatMap(ex=>(ex.sets||[]).filter(s=>s.ok&&!s.w).map(s=>({ex,s}))).at(-1);if(done)seconds=rxChosenRest(done.ex,done.s);}else{const ex=d.now?.ex?.[+v],last=(ex?.sets||[]).filter(s=>s.ok&&!s.w).at(-1);seconds=rxChosenRest(ex||{},last||{});}restLen=seconds;rwPausedRemaining=0;rest=Date.now()+seconds*1000;rxPersistRest();tick();return;}
 if(a==='toggle-recommended-rest'){d.recommendedRestEnabled=d.recommendedRestEnabled===false;save();draw();return;}
 if(a==='edit-workout'){rxSelectedExercise=v;rxEditingWorkout=true;draw();$('v').scrollTop=0;return;}
 if(a==='save-workout'){const w=d.past.find(x=>(x.id||x.date)===v)||d.past.find(x=>x.date===v);if(w){const fields=document.querySelectorAll('[data-rx-workout]');fields.forEach(el=>{const key=el.dataset.rxWorkout;w[key]=key==='lowEnergy'?el.checked:key==='recoveryRating'?(+el.value||null):key==='date'?(el.value&& !isNaN(new Date(el.value).getTime())?new Date(el.value).toISOString():w.date):el.value;});}rxEditingWorkout=false;save();draw();return;}
 if(a==='delete-workout'){{d.past=d.past.filter(x=>(x.id||x.date)!==v&&x.date!==v);if(d.completionReceiptId===v){d.completionReceiptId=null;d.pendingCompletion=null;}rxEditingWorkout=false;save();if(rxStack.length)rxBack();else{rxScreen='dashboard';tab='Home';view='';rwScreen='';subScreen=null;draw();$('v').scrollTop=0;}window.REPWISE_TOAST('Workout deleted.');}return;}
 if(a==='insight-detail'){rxSelectedExercise=v;rxNavigate('exercise-detail');return;} if(a==='exercise-analytics'){rwExerciseName=v;rxSelectedExercise=v;rxNavigate('exercise-analytics');return;}
 if(a==='open-stats'){rxNavigate('statistics');return;}
},false);

// Controlled input persistence and dynamic search rendering.
document.addEventListener('input',e=>{const t=e.target;if(t.id==='rx-lib-search'&&rxLibraryFilter==='My equipment'){rxSearchTerm=t.value;const y=$('v').scrollTop,selection=t.selectionStart;draw();$('v').scrollTop=y;const input=$('rx-lib-search');input?.focus();input?.setSelectionRange(selection,selection);return;}if(t.id==='rx-ex-search'){rxSearchTerm=t.value;const y=$('v').scrollTop;draw();$('v').scrollTop=y;const el=$('rx-ex-search');if(el){el.focus();el.setSelectionRange(el.value.length,el.value.length);}return;}if(t.id==='rx-lib-search'){rxSearchTerm=t.value;const y=$('v').scrollTop;const old=$('rx-lib-results');if(old){const all=rxCatalog.filter(x=>x.n.toLowerCase().includes(rxSearchTerm.toLowerCase()));old.innerHTML=all.slice(0,100).map(x=>`<div class="rw-library-card"><button class="rw-library-main" data-rx="exercise-detail|${rxEsc(x.n)}"><span><b>${rxEsc(x.n)}</b><small>${rxEsc(x.group)}</small></span></button><button data-rx="favorite|${rxEsc(x.n)}">${d.fav?.includes(x.n)?'★':'☆'}</button></div>`).join('');}return;}if(t.id==='rx-day-name'&&edit!=null){d.days[edit].n=t.value;save();return;}if(t.dataset.rxPlan){const [i,j,k]=t.dataset.rxPlan.split(',');const s=rxPlanSets(rxDays()[edit].e[+i])[+j];s[k]=k==='w'?t.checked:k==='rir'?rxRirValue(t.value):t.value;save();return;}if(t.dataset.rxSet){const [i,j,k]=t.dataset.rxSet.split(',');const s=d.now.ex[+i].sets[+j];s[k]=k==='rir'?rxRirValue(t.value):t.value;save();return;}if(t.dataset.rxNow){d.now[t.dataset.rxNow]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxComplete){d.pendingCompletion[t.dataset.rxComplete]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxWorkout){const w=d.past.find(x=>(x.id||x.date)===rxSelectedExercise)||d.past.find(x=>x.date===rxSelectedExercise);if(w&&t.dataset.rxWorkout!=='date')w[t.dataset.rxWorkout]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxEditSet){const [i,k]=t.dataset.rxEditSet.split(',');const w=d.past.find(x=>(x.id||x.date)===rxSelectedExercise)||d.past.find(x=>x.date===rxSelectedExercise);if(w){w.sets[+i][k]=k==='warmup'?t.checked:k==='rir'?rxRirValue(t.value):t.value;if(k==='warmup'){w.sets[+i].w=t.checked;w.sets[+i].warmup=t.checked;}}save();return;}});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='rx-new-type'){rxNewActivityType=t.value;return;}if(t.dataset.rxWeek!=null){rxWeeks()[+t.dataset.rxWeek]=+t.value;rxSaveRoutineState();save();return;}if(t.dataset.rxPlan){const [i,j,k]=t.dataset.rxPlan.split(',');const s=rxPlanSets(rxDays()[edit].e[+i])[+j];s[k]=k==='w'?t.checked:k==='rir'?rxRirValue(t.value):t.value;save();return;}if(t.dataset.rxSet){const [i,j,k]=t.dataset.rxSet.split(',');const s=d.now.ex[+i].sets[+j];s[k]=k==='rir'?rxRirValue(t.value):t.value;save();return;}if(t.dataset.rxNow){d.now[t.dataset.rxNow]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxComplete){d.pendingCompletion[t.dataset.rxComplete]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxWorkout){const w=d.past.find(x=>(x.id||x.date)===rxSelectedExercise)||d.past.find(x=>x.date===rxSelectedExercise);if(w&&t.dataset.rxWorkout!=='date')w[t.dataset.rxWorkout]=t.type==='checkbox'?t.checked:t.value;save();return;}if(t.dataset.rxEditSet){const [i,k]=t.dataset.rxEditSet.split(',');const w=d.past.find(x=>(x.id||x.date)===rxSelectedExercise)||d.past.find(x=>x.date===rxSelectedExercise);if(w){w.sets[+i][k]=k==='warmup'?t.checked:k==='rir'?rxRirValue(t.value):t.value;if(k==='warmup'){w.sets[+i].w=t.checked;w.sets[+i].warmup=t.checked;}}save();return;}});

// Existing library detail/back routes retain the originating tab and scroll context.
document.addEventListener('click',e=>{const b=e.target.closest('[data-rw]');if(b){const [a,v]=b.dataset.rw.split('|');if(a==='view'&&v==='lib'){e.preventDefault();e.stopImmediatePropagation();rxNavigate('library');}else if(a==='view'&&v==='stats'){e.preventDefault();e.stopImmediatePropagation();rxNavigate('statistics');}else if(a==='screen'&&['bodyweight','strength'].includes(v)){e.preventDefault();e.stopImmediatePropagation();rxNavigate(v);}else if(a==='workout'){e.preventDefault();e.stopImmediatePropagation();rxOpenWorkout(v);}else if(a==='edit-workout'){e.preventDefault();e.stopImmediatePropagation();rxOpenWorkout(v);rxEditingWorkout=true;draw();$('v').scrollTop=0;}else if(a==='muscle'){e.preventDefault();e.stopImmediatePropagation();rxSelectedExercise=v;rxNavigate('muscle-detail');}else if(a==='exercise'){e.preventDefault();e.stopImmediatePropagation();rxSelectedExercise=v;rxNavigate('exercise-detail');}else if(a==='back'&&(rxScreen||tab==='History')){e.preventDefault();e.stopImmediatePropagation();rxBack();}}const settings=e.target.closest('[data-a="settings"]');if(settings){e.preventDefault();e.stopImmediatePropagation();rxNavigate('settings');}},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-a^="tab,"]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();rxSwitchSection(b.dataset.a.split(',')[1]);
},true);
let rxRoutineListScroll=0;
function rxSwitchSection(next){
 if(next!==tab)window.dispatchEvent(new Event('repwise:section-change'));
 if(!['Home','Training','Insights','History'].includes(next))return;
 if(['completion','workout-insights'].includes(rxScreen)){d.pendingCompletion=null;d.completionReceiptId=null;rxScreen=({Home:'dashboard',Training:'',Insights:'unified-insights',History:'history'}[tab]||'');save();}
 if(next===tab){
  if(($("v")?.scrollTop||0)>2){$("v").scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});return;}
  if(next==='Insights'&&rxScreen==='unified-insights'){if(rxUnifiedGroup){rxUnifiedGroup=null;rxUnifiedHead=null;rxUnifiedExpanded=false;draw();$('v').scrollTop=0;}return;}
  if(rxStack.length){rxBack();return;}
  if(next==='Training'){
   if(edit!=null){edit=null;draw();$('v').scrollTop=0;return;}
   if(rxRoutineReview!=null||rxRoutineManaging||rxRoutineModal){rxRoutineStarting=false;rxRoutineReview=null;rxRoutineManaging=false;rxRoutineModal=false;draw();$('v').scrollTop=rxRoutineListScroll;return;}
  }
  return;
 }
 rxTabStates[tab]={rxScreen,view,rwScreen,subScreen,sel,edit,range:rxRange,search:rxSearchTerm,libraryFilter:rxLibraryFilter,muscleFilter:rxMuscleFilter,measurement:rxMeasurement,month:new Date(month),selectedExercise:rxSelectedExercise,scroll:$('v')?.scrollTop||0,routine:rxRoutineReview,managing:rxRoutineManaging,starting:rxRoutineStarting,modal:rxRoutineModal,weekModal:rxWeekModal};
 rxTabStacks[tab]=rxStack;tab=next;rxStack=rxTabStacks[next]||[];
 const state=rxTabStates[next];
 rxScreen=state?.rxScreen??({Home:'dashboard',Training:'',Insights:'unified-insights',History:'history'}[next]);
 view=state?.view||'';rwScreen=state?.rwScreen||'';subScreen=state?.subScreen||null;sel=state?.sel||'';edit=state?.edit??null;
 rxRange=state?.range||30;rxSearchTerm=state?.search||'';rxLibraryFilter=state?.libraryFilter||'All';rxMuscleFilter=state?.muscleFilter||'';rxMeasurement=state?.measurement||'Chest';if(state?.month)month=state.month;
 rxSelectedExercise=state?.selectedExercise||'';rxRoutineReview=state?.routine??null;rxRoutineManaging=state?.managing||false;rxRoutineStarting=state?.starting||false;rxRoutineModal=state?.modal||false;rxWeekModal=state?.weekModal||false;
 draw();requestAnimationFrame(()=>{$('v').scrollTop=state?.scroll||0;});
}

// Routine long-press opens management actions without persistent Edit/Delete buttons.
let rxHoldTimer=null,rxHoldTarget=null;
document.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-rx-routine]');if(!b)return;rxHoldTarget=+b.dataset.rxRoutine;rxHoldTimer=setTimeout(()=>{rxRoutineMenu=rxHoldTarget;rxSuppressRoutineClick=true;draw();rxHaptic(12);},550);});
document.addEventListener('pointerup',()=>{if(rxHoldTimer)clearTimeout(rxHoldTimer);rxHoldTimer=null;if(rxSuppressRoutineClick)setTimeout(()=>{rxSuppressRoutineClick=false;},0);});
document.addEventListener('pointercancel',()=>{if(rxHoldTimer)clearTimeout(rxHoldTimer);rxHoldTimer=null;});
document.addEventListener('click',e=>{const b=e.target.closest('[data-rx-routine]');if(!b||!rxSuppressRoutineClick)return;e.preventDefault();e.stopImmediatePropagation();rxSuppressRoutineClick=false;},true);

window.RW_OPEN_SETTINGS_PAGE=page=>{if(['appearance','profile','equipment'].includes(page))rxNavigate('settings-'+page);};
// The interactive edge gesture uses these same navigation actions.
window.RW_INTERACTIONS?.configure({
  canBack:()=>!!(rxStack.length||rxEditingWorkout||rxCreateOpen||rxWeekModal||rxRoutineModal||rxRoutineMenu!=null||rxRoutineReview!=null||rxRoutineManaging||(rxScreen==='unified-insights'&&rxUnifiedGroup)||rwScreen||view||edit!=null),
  back:()=>{
    if(rxEditingWorkout||rxCreateOpen||rxWeekModal||rxRoutineModal||rxRoutineMenu!=null||rxStack.length){rxBack();return;}
    if(rxRoutineReview!=null||rxRoutineManaging){rxSwitchSection('Training');return;}
    if(rxScreen==='unified-insights'&&rxUnifiedGroup){rxSwitchSection('Insights');return;}
    if(edit!=null){edit=null;draw();$('v').scrollTop=0;return;}
    rxBack();
  }
});
window.addEventListener('popstate',()=>{if(rxIgnorePop){rxIgnorePop=false;return;}if(rxHistoryEntries>0)rxHistoryEntries--;if(rxStack.length||rxScreen)rxBack(true);});
$('v').addEventListener('scroll',()=>{rxScrolls[`${tab}:${view}:${rxScreen}`]=$('v').scrollTop;},{passive:true});

// Enrich completed legacy records with a consistent muscle attribution model when saved again.
document.addEventListener('click',e=>{const b=e.target.closest('[data-a^="start,"]');if(!b||!d.now)return;const i=+b.dataset.a.split(',')[1],plan=d.days[i];if(plan){d.now.ex=(plan.e||[]).map(ex=>{const meta=rxMeta(ex.n,ex.m),rows=rxPlanSets(ex);return rxAttachExercise({n:ex.n,m:ex.m,t:ex.t,sets:rows.map(s=>({...s,ok:false}))});});d.now.name=plan.n||d.now.name;d.now.routineId=d.rid??null;const routine=(d.routines||[]).find(r=>r.id===d.rid);if(window.RW_WEEK.ensure(routine))save();d.now.routineDayId=plan.rwDayId||null;d.now.routineName=routine?.n||null;d.now.startWeight=d.bw||'';save();draw();rxHaptic(15);}},false);

const rxSaveOriginal=save;
// save is a const function; all new mutations call it after data changes.

// Restore timers after refresh/backgrounding. Rest countdowns use absolute timestamps.
if(d.pendingCompletion){const saved=d.pendingCompletion.id?(d.past||[]).find(w=>w.id===d.pendingCompletion.id):null;rxSaveCompletion(saved||d.pendingCompletion);save();}
 try{rxRestoreRest();}catch(e){}
if(d.now){if(d.now.runningSince==null)d.now.runningSince=d.now.paused?0:(d.now.start||Date.now());if(d.now.elapsedMs==null)d.now.elapsedMs=0;}
const rxUpdateClocks=()=>{if(d.now?.runningSince){const el=$('rx-session-clock');if(el){const t=rxSessionElapsed(),m=Math.floor(t/60000),ss=Math.floor(t/1000)%60;el.textContent=`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${String(ss).padStart(2,'0')} elapsed`;}}if(d.now||rest>0||rwPausedRemaining>0)tick();};
setInterval(rxUpdateClocks,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)rxUpdateClocks();});
window.addEventListener('pageshow',()=>{try{rxRestoreRest();tick();}catch(e){}});
window.addEventListener('pagehide',()=>{try{rxPersistRest();if(d.now?.runningSince){d.now.elapsedMs=rxSessionElapsed();d.now.runningSince=Date.now();save();}}catch(e){}});
// Request persistent browser storage where the platform supports it; this is best-effort.
try{if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});}catch(e){}
// Install a small status indicator when offline; no server-side sync is claimed.
window.addEventListener('online',()=>{const el=$('rx-network-status');if(el)el.textContent='Online · data remains stored locally';});
window.addEventListener('offline',()=>{const el=$('rx-network-status');if(el)el.textContent='Offline · local workout logging remains available';});

// Final data audit helpers are exposed for repeatable local checks.
window.REPWISE_AUDIT={getExerciseCount:()=>rxCatalog.filter(x=>!x.custom).length,getMuscleRecovery:rxRecoveryForMuscle,getRecovery:rxRecovery,getCatalogue:()=>rxCatalog.map(x=>({name:x.n,primary:x.primary,secondary:x.secondary})),getExerciseMeta:rxMeta,finishWorkout:rxFinish,getScreenHTML:(name)=>({home:home,training:train,history:history,recovery:rxRecoveryView,sets:rxSetsView,bodyweight:rxBodyweightView,measurements:rxMeasurementsView,settings:rwSettingsView,library:rxLibraryView}[name]||(()=>''))(),getData:()=>d};

document.addEventListener('change',e=>{const t=e.target;if(!t.matches('[data-rx-current-routine]'))return;const id=+t.value;if(!d.routines.some(r=>r.id===id))return;rxSaveRoutineState();d.rid=id;link();rxRoutineReview=null;rxRoutineManaging=false;save();draw();});
document.addEventListener('repwise-muscle-repeat',e=>{
 const {group,mode}=e.detail;if(!rxAnatomyNames[group])return;
 if(tab!=='Insights'){rxUnifiedMode=mode;rxSwitchSection('Insights');rxUnifiedGroup=group;rxUnifiedExpanded=true;draw();return;}
 rxSelectedExercise=group;
 rxNavigate(mode==='trained'?'trained-muscle':'recovery-muscle');
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.rxPref){d.trainingPreferences=d.trainingPreferences||{};d.trainingPreferences[t.dataset.rxPref]=t.value;save();}});
let rxLastPage='',rxLastDepth=0,rxTransition=null;
const rxDrawWithTransitions=draw;
draw=function(){
 const page=[tab,rxScreen,view,rwScreen,subScreen,edit,rxSelectedExercise].join('|'),depth=rxStack.length;
 if(!rxScreen&&tab==='Home'&&!subScreen&&!rwScreen)rxScreen='dashboard';
 const gestureKey=[tab,rxScreen,view,rwScreen,subScreen,edit,rxRoutineReview,rxRoutineManaging,rxRoutineStarting,rxUnifiedGroup,rxUnifiedHead,rxEditingWorkout,rxCreateOpen,rxWeekModal,rxRoutineModal,rxRoutineMenu,rxSelectedExercise].join('|');
 window.RW_INTERACTIONS?.beforeRender(gestureKey,tab);
 rxDrawWithTransitions();
 // The dock also renders paused workouts.
 const nav=$('n');let navChanged=false;
 if(nav&&!nav.querySelector('[data-a="tab,Insights"]')){
  navChanged=true;
  const icons=window.RW_NAV_PATHS;
  nav.innerHTML=Object.entries(icons).map(([name,icon])=>'<button class="'+(tab===name?'on':'')+'" data-a="tab,'+name+'" '+(tab===name?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icon+'"/></svg><span>'+name+'</span></button>').join('');
 }
 if(nav)for(const button of nav.querySelectorAll('[data-a^="tab,"]')){
  const selected=button.dataset.a==='tab,'+tab;if(button.classList.contains('on')!==selected)navChanged=true;button.classList.toggle('on',selected);
  if(selected)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 if(nav)window.dispatchEvent(new Event('repwise:nav-selection'));
 tick();
 if(page!==rxLastPage){
  const previous=rxLastPage,direction=depth<rxLastDepth?-1:1;
  rxLastPage=page;rxLastDepth=depth;
  if(previous&&!window.RW_INTERACTIONS?.isCommitting()&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&$('v')?.animate){
   rxTransition?.cancel();
   rxTransition=$('v').animate([{transform:'translate3d('+direction*12+'px,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:320,easing:'cubic-bezier(.22,.8,.25,1)'});
  }
 }
};
/* Shared controls and search behavior for the staging app. */
function rxPickerResults(context) {
  const q=(rxSearchTerm||'').trim().toLowerCase();
  const items=window.RW_EQUIPMENT_PRIORITIZE(rxCatalog.filter(x=>!q||[x.n,x.group,x.equipment,x.movementFamily,...(x.primary||[])].join(' ').toLowerCase().includes(q))).slice(0,80);
  return items.map(x=>'<button class="rw-list-row" data-rx="choose-exercise|'+rxEsc(x.n)+'"><span><b>'+rxEsc(x.n)+'</b><small>'+rxEsc(x.group)+'</small></span><span>+</span></button>').join('')||'<p class="m">No matches.</p>';
}
rxExerciseSearch=function(context) {
  return '<section class="c rx-search-box"><b>Add Exercise</b><input id="rx-ex-search" enterkeyhint="done" value="'+rxEsc(rxSearchTerm)+'" placeholder="Search exercises" autocomplete="off"><div class="rx-search-results">'+rxPickerResults(context)+'</div><button class="rw-secondary-action" data-rx="create-open|'+context+'">Create exercise</button></section>';
};
let rxLibraryLimit=60;
function rxLibraryResults(start=0) {
  const q=(rxSearchTerm||'').trim().toLowerCase();
  const filtered=rxCatalog.filter(x=>{
    if(rxMuscleFilter&&x.group!==rxMuscleFilter&&!x.groups.includes(rxMuscleFilter))return false;
    if(q&&![x.n,x.group,x.equipment,x.movementFamily,...(window.RepwiseExerciseAliases?.[x.n]||[]),...(x.primary||[]),...(x.secondary||[]).map(y=>y.m||y)].join(' ').toLowerCase().includes(q))return false;
    if(rxLibraryFilter==='My equipment'&&!window.RW_EQUIPMENT_MATCH?.(x))return false;
    if(rxLibraryFilter==='Favorites'&&!d.fav?.includes(x.n))return false;
    if(rxLibraryFilter==='Custom'&&!x.custom)return false;
    if(!['All','Favorites','Custom','My equipment'].includes(rxLibraryFilter)&&(x.equipment||eq(x.n))!==rxLibraryFilter)return false;
    return true;
  });
  const ranked=window.RW_EQUIPMENT_PRIORITIZE(filtered);
  const cards=ranked.slice(start,rxLibraryLimit).map(x=>'<div class="rw-library-card"><button class="rw-library-main" data-rx="exercise-detail|'+rxEsc(x.n)+'"><span class="rw-library-glyph">'+rxEsc(x.group.slice(0,2).toUpperCase())+'</span><span><b>'+rxEsc(x.n)+'</b><small>'+rxEsc(x.group)+' &#183; '+rxEsc(x.equipment||eq(x.n))+'</small><small>Primary: '+(x.primary||[]).map(rxEsc).join(', ')+'</small></span></button><button class="rw-favorite" data-rx="favorite|'+rxEsc(x.n)+'" aria-label="Toggle favorite">'+(d.fav?.includes(x.n)?'&#9733;':'&#9734;')+'</button></div>').join('');
  return (cards||(start===0?rwEmpty('','No exercises found','Try another search or category.'):''))+(rxLibraryLimit<ranked.length?'<button class="rw-secondary-action" data-rx="library-more">Show more exercises</button>':'');
}
rxLibraryView=function() {
  const filters=['All','Favorites','Custom','My equipment','Barbell','Dumbbell','Machine','Cable','Bodyweight'];
  return rwHeader('Exercise Library')+'<input id="rx-lib-search" enterkeyhint="done" value="'+rxEsc(rxSearchTerm)+'" placeholder="Search all exercises" autocomplete="off">'+
    '<div class="chips">'+filters.map(f=>'<button class="'+(rxLibraryFilter===f?'on':'')+'" data-rx="lib-filter|'+f+'">'+f+'</button>').join('')+'</div>'+
    '<div class="rx-library-categories"><button class="'+(rxMuscleFilter==='Cardio'?'on':'')+'" data-rx="lib-cardio">Cardio</button><details class="rx-categories"><summary>Muscle groups</summary><div class="chips">'+M.filter(m=>m!=='Cardio').map(m=>'<button data-rx="lib-muscle|'+rxEsc(m)+'">'+rxEsc(m)+'</button>').join('')+'</div></details></div>'+
    '<button class="rw-secondary-action" data-rx="create-open|library">Create custom exercise</button>'+(rxCreateOpen?rxCreateForm():'')+'<div id="rx-lib-results">'+rxLibraryResults()+'</div>';
};
function rxPreRestControl() {
  const value=+d.preWorkoutRestSeconds||0;
  return '<div class="rx-pre-rest"><label for="rx-pre-rest">Rest between sets</label><select id="rx-pre-rest" data-pre-rest><option value="0" '+(!value?'selected':'')+'>Automatic</option>'+
    [30,45,60,90,120,150,180,240,300].map(n=>'<option value="'+n+'" '+(value===n?'selected':'')+'>'+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+'</option>').join('')+'</select></div>';
}
function rxChosenRest(ex,s) {
  return +d.now?.restSeconds||restFor(ex,s);
}
window.addEventListener('input',e=>{
  const t=e.target;
  if(t.id!=='rx-ex-search'&&t.id!=='rx-lib-search')return;
  rxSearchTerm=t.value;
  if(t.id==='rx-lib-search')rxLibraryLimit=60;
  const results=t.id==='rx-ex-search'?t.closest('.rx-search-box')?.querySelector('.rx-search-results'):document.getElementById('rx-lib-results');
  if(results)results.innerHTML=t.id==='rx-ex-search'?rxPickerResults():rxLibraryResults();
  e.stopImmediatePropagation();
},true);

const rxTrainingCompactBase=rxCompactTraining;
rxCompactTraining=function(){
  return rxTrainingCompactBase().replace('<h2>Routines</h2>',rxPreRestControl()+'<h2>Routines</h2>')
    .replace('<h2>Training tools</h2>','<section class="c rx-cardio-entry"><div><h2>Cardio</h2><p class="m">Browse cardio exercises and start a cardio session.</p></div><button data-rx="open-cardio-library">Browse cardio</button></section><h2>Training tools</h2>');
};
window.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&['rx-ex-search','rx-lib-search'].includes(e.target.id)){e.preventDefault();e.target.blur();}
},true);
window.addEventListener('change',e=>{
  if(e.target.matches('[data-pre-rest]')){d.preWorkoutRestSeconds=+e.target.value||0;save();e.target.blur();e.stopImmediatePropagation();}
},true);
window.addEventListener('click',e=>{
  const b=e.target.closest('[data-rx]');if(!b)return;
  const [action]=b.dataset.rx.split('|');
  if(action==='library-more'){
    e.preventDefault();e.stopImmediatePropagation();
    const start=rxLibraryLimit;rxLibraryLimit+=60;b.outerHTML=rxLibraryResults(start);return;
  }
  if(action==='lib-cardio'||action==='open-cardio-library'){
    e.preventDefault();e.stopImmediatePropagation();
    rxLibraryLimit=60;rxMuscleFilter=action==='lib-cardio'&&rxMuscleFilter==='Cardio'?'':'Cardio';rxLibraryFilter='All';rxSearchTerm='';
    if(action==='open-cardio-library')rxNavigate('library');else draw();
    return;
  }
  if(['lib-filter','lib-muscle'].includes(action))rxLibraryLimit=60;
  if(action==='lib-filter'){rxMuscleFilter='';}
},true);

function rxWeekOverview(){
  const routine=(d.routines||[]).find(r=>r.id===d.rid);
  if(window.RW_WEEK.ensure(routine))save();
  return window.RW_WEEK_UI.render(routine,d.past||[],new Date());
}
window.RW_WEEK_UI.configure({get:()=>({routine:(d.routines||[]).find(r=>r.id===d.rid),records:d.past||[]}),start:index=>{
  if(d.now){window.REPWISE_TOAST('Finish your current workout before starting another.','warning');return;}
  rxRoutineReview=d.rid;rxNewSessionFromDay(index);
},view:id=>rxOpenWorkout(id)});
document.addEventListener('click',e=>{const b=e.target.closest('button.rw-recovery-info');if(!b)return;const p=$(b.getAttribute('aria-controls'));if(!p)return;p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));});
function rxRecoveryLegend(){return '<div class="rw-recovery-legend"><span><i class="ready"></i>Ready</span><span><i class="partial"></i>Partial recovery</span><span><i class="rest"></i>Needs rest</span><span><i class="unknown"></i>No data</span></div><p class="rw-recovery-hint">Drag to rotate · Tap a muscle to inspect</p>';}
function rxHomeRecoverySelection(group,panelId='rw-home-recovery-selection'){
 const panel=$(panelId);if(!panel)return;
 if(!group){panel.replaceChildren();panel.hidden=true;return;}
 const name=rxAnatomyName(group),x=rxRecoveryForMuscle(name);
 const status=!x.hasData?'No training recorded':x.p>=85?'Estimated ready':x.p>=50?'Partially recovered':'Needs recovery';
 const tone=!x.hasData?'unknown':x.p>=85?'ready':x.p>=50?'partial':'rest';
 let row=panel.querySelector('button');
 if(!row){row=document.createElement('button');row.type='button';row.className='rw-home-muscle-detail';panel.replaceChildren(row);}
 row.dataset.rx='muscle|'+name;
 row.innerHTML='<span class="rw-home-muscle-copy"><b>'+rxEsc(name)+'</b><small><i class="'+tone+'" aria-hidden="true"></i>'+status+(x.hasData?' · '+x.p+'%':'')+'</small></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
 panel.hidden=false;
}
const rwRecoveryViewWithSummary=rxRecoveryView;
rxRecoveryView=function(){return rwRecoveryViewWithSummary().replace('<div id="a3d"></div>','<section class="c rw-recovery-anatomy"><div id="a3d"></div></section>');};
rxHomeCompact=function(){
 const now=new Date(),sessions=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date)),latest=sessions[0];
 const weekStart=new Date(now);weekStart.setHours(0,0,0,0);weekStart.setDate(weekStart.getDate()-(weekStart.getDay()+6)%7);
 const recent=sessions.filter(w=>{const t=new Date(w.date);return t>=weekStart&&t<=now;});
 const todayStart=new Date(now);todayStart.setHours(0,0,0,0);const lastDay=latest?new Date(latest.date):null;if(lastDay)lastDay.setHours(0,0,0,0);const daysSince=lastDay?Math.max(0,Math.round((todayStart-lastDay)/864e5)):'—';
 const recovery=rxRecovery().filter(x=>x.hasData),avg=recovery.length?Math.round(recovery.reduce((n,x)=>n+x.p,0)/recovery.length)+'%':'—';
 const sets=recent.reduce((n,w)=>n+(w.sets||[]).filter(rxWorking).length,0);
 return '<div class="rx-compact-home rw-home-overview"><div class="rx-compact-header"><div class="rx-brand"><h1>REPWISE</h1></div><button data-a="settings" aria-label="Settings">&#9881;</button></div>'+
 '<div class="rw-home-date">'+rxEsc(now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+'</div>'+
 '<section class="rw-home-summary" aria-label="Recent training and recovery"><button class="c rx-metric" data-rx="open|recovery"><small>Estimated recovery</small><b>'+avg+'</b><span>Muscle recovery &#8250;</span></button>'+
 '<button class="c rx-metric" data-rx="open|sets"><small>Sets this week</small><b>'+sets+'</b><span>Training volume &#8250;</span></button><button class="c rx-metric" data-rx="open|history"><small>Days since workout</small><b>'+daysSince+'</b><span>History &#8250;</span></button></section>'+
 rxWeekOverview()+
 '<section class="rw-home-action"><button class="go rx-start" data-rx="'+(d.now?'continue-session':'home-start')+'">'+(d.now?'Continue workout':'Start workout')+'</button>'+
 (!d.now?'<button class="rw-secondary-action" data-rx="unplanned-start">Start unplanned workout</button>':'')+'</section>'+
 '<section class="rw-home-last"><h2>Last session</h2>'+(latest?'<button class="rw-history-session" data-rx="workout|'+rxEsc(latest.id||latest.date)+'"><span><b>'+rxEsc(latest.name||'Workout')+'</b><small>'+rxFmtDate(latest.date)+' · '+RA.clock((latest.durationMs||(+latest.mins||0)*60000)/1000)+' · '+(latest.sets||[]).filter(rxWorking).length+' strength sets · '+new Set((latest.sets||[]).map(RS.key)).size+' exercises</small></span><span>&#8250;</span></button>':'<div class="c"><p class="m">Your completed workouts will appear here.</p></div>')+'</section>'+
 '<section class="c rw-home-map"><div class="rw-map-heading"><h2>Muscle Recovery</h2><button class="rw-map-expand" data-rx="open|recovery" aria-label="Expand muscle recovery"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6m0 6 7-7"/></svg></button></div><div id="a3d" class="rw-3d rw-home-anatomy rw-recovery-view" aria-label="Interactive muscle recovery"></div><div class="rw-recovery-legend" aria-label="Recovery estimate colours"><span><i class="ready"></i>Ready</span><span><i class="partial"></i>Partial</span><span><i class="rest"></i>Needs rest</span><span><i class="unknown"></i>No data</span></div><div id="rw-home-recovery-selection" class="rw-recovery-selection" hidden></div></section>'+
 rxHomeNotes()+'</div>';
};
window.addEventListener('click',e=>{
  const b=e.target.closest('[data-rx="open-active-routine"]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  rxSwitchSection('Training');rxScreen='';rxRoutineReview=null;rxRoutineManaging=false;rxRoutineStarting=false;edit=null;window.RepwiseRoutineBuilder.open(d.rid);
},true);
// Confirm destructive actions in place. The underlying handlers run only on confirmation.
const rxConfirmActions=new Set(['note-delete','remove-activity-record','delete-workout','routine-delete','day-delete','session-remove-set','session-remove-ex']);
let rxConfirmControl=null,rxConfirmBypass=null;
function rxCancelInlineConfirm(){
  if(!rxConfirmControl)return;
  const {button,wrap,html,className}=rxConfirmControl;
  button.innerHTML=html;button.className=className;
  if(wrap.isConnected){wrap.before(button);wrap.remove();}
  rxConfirmControl=null;
}
window.addEventListener('click',e=>{
  const b=e.target.closest('[data-rx]'),action=b?.dataset.rx.split('|')[0];
  if(e.target.closest('[data-inline-cancel]')){e.preventDefault();e.stopImmediatePropagation();rxCancelInlineConfirm();return;}
  if(!b||!rxConfirmActions.has(action)){if(rxConfirmControl&&!rxConfirmControl.wrap.contains(e.target))rxCancelInlineConfirm();return;}
  if(rxConfirmBypass===b)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(rxConfirmControl?.button===b){
    rxCancelInlineConfirm();rxConfirmBypass=b;
    try{b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));}finally{rxConfirmBypass=null;}
    if(action!=='delete-workout')window.REPWISE_TOAST?.('Item removed.');
    return;
  }
  rxCancelInlineConfirm();
  const wrap=document.createElement('span'),cancel=document.createElement('button');
  wrap.className='rw-confirm-actions';cancel.type='button';cancel.dataset.inlineCancel='';cancel.textContent='Cancel';
  const html=b.innerHTML,className=b.className;b.before(wrap);wrap.append(b,cancel);b.textContent='Confirm delete';b.classList.add('rw-danger');
  rxConfirmControl={button:b,wrap,html,className};
},true);



// Product hierarchy uses the existing routines and records.
let rxProductDay=0;
const rxProductIcon=kind=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({
 calendar:'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16',plus:'M12 5v14M5 12h14',
 settings:'M9.671 4.136a2.34 2.34 0 0 1 4.658 0 2.34 2.34 0 0 0 3.318 1.916 2.34 2.34 0 0 1 2.329 4.033 2.34 2.34 0 0 0 0 3.83 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.317 1.916 2.34 2.34 0 0 1-4.658 0 2.34 2.34 0 0 0-3.318-1.916 2.34 2.34 0 0 1-2.329-4.033 2.34 2.34 0 0 0 0-3.83 2.34 2.34 0 0 1 2.33-4.033 2.34 2.34 0 0 0 3.317-1.916zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
 more:'M5 12h.1m6.9 0h.1m6.9 0h.1',chevron:'m9 6 6 6-6 6',strength:'M3 9v6m4-9v12m0-6h10m0-6v12m4-9v6',
 exercise:'M5 5h14v14H5zM8 9h8m-8 4h6',muscle:'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21c0-5 3-8 8-8s8 3 8 8',
 cardio:'M3 12h4l3-7 4 14 3-7h4'
 }[kind]||'m9 6 6 6-6 6')+'"/></svg>';
const rxProductButton=(action,label,icon)=>'<button type="button" class="rw-product-icon" data-rx="'+action+'" aria-label="'+rxEsc(label)+'">'+rxProductIcon(icon)+'</button>';
function rxProductRoutine(){return (d.routines||[]).find(r=>String(r.id)===String(d.rid))||null;}
function rxProductLast(w){
 if(!w)return '<div class="rw-product-empty">Your completed workouts will appear here.</div>';
 const sets=(w.sets||[]).filter(rxWorking),count=new Set((w.sets||[]).map(RS.key)).size;
 const ms=+w.durationMs||(+w.mins||0)*60000,elapsed=Math.max(0,Math.floor((Date.now()-new Date(w.date).getTime())/864e5));
 return '<button class="rw-history-session" data-rx="workout|'+rxEsc(w.id||w.date)+'"><span><b>'+rxEsc(w.name||'Workout')+'</b><small>'+rxEsc(rxFmtDate(w.date))+' · '+(elapsed===0?'Today':elapsed===1?'1 day ago':elapsed+' days ago')+'</small><small>'+(ms?RA.clock(ms/1000):'Duration unavailable')+' · '+count+' exercises · '+sets.length+' working sets</small></span><span>'+rxProductIcon('chevron')+'</span></button>';
}
rxHomeCompact=function(){
 const now=new Date(),routine=rxProductRoutine(),week=RW_WEEK.build(routine,d.past||[],now),today=week.slots.find(s=>s.today),day=today?.day;
 const latest=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0],recovery=rxRecovery().filter(x=>x.hasData);
 const avg=recovery.length?Math.round(recovery.reduce((n,x)=>n+x.p,0)/recovery.length)+'%':'No data';
 const action=d.now?'<button class="go" data-rx="continue-session">Continue workout</button>':
 day?'<button class="go" data-rx="product-start|'+routine.week[today.index]+'">Start workout</button><button class="rw-product-text-action" data-rx="unplanned-start">Start unplanned workout</button>':
 '<p class="m">No workout is scheduled today.</p><button class="rw-product-text-action" data-rx="unplanned-start">Start unplanned workout</button>';
 return '<div class="rw-product-home"><header class="rw-product-home-head"><div><h1>REPWISE</h1><p>'+rxEsc(now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+'</p></div><button class="rw-product-icon" data-a="settings" aria-label="Settings">'+rxProductIcon('settings')+'</button></header>'+
 '<section class="c rw-product-today"><div class="rw-product-eyebrow">Today’s workout</div><h2>'+rxEsc(d.now?d.now.name||'Active workout':day?.n||'Rest day')+'</h2><p class="m">'+rxEsc(routine?.n||'No active routine')+(day?' · '+(day.e||[]).length+' exercises':'')+'</p>'+action+'</section>'+
 rxWeekOverview()+
 '<section class="c rw-home-map"><div class="rw-map-heading"><div class="rw-map-title"><h2>Muscle recovery</h2><p class="rw-map-estimate"><span>Estimated recovery</span><strong>'+avg+'</strong></p></div><button class="rw-map-expand" data-rx="open|recovery" aria-label="Expand muscle recovery">'+rxProductIcon('chevron')+'</button></div>'+
 '<div id="a3d" class="rw-3d rw-home-anatomy rw-recovery-view" aria-label="Interactive muscle recovery"></div>'+rxRecoveryLegend()+
 '<p class="rw-product-caption">Recovery estimates are based on logged training and are not medical measurements.</p><div id="rw-home-recovery-selection" class="rw-recovery-selection" hidden></div></section>'+
 '<section class="rw-product-last"><div class="rw-section-head"><h2>Last session</h2><button class="rw-product-text-action" data-rx="open|sessions">All sessions</button></div>'+rxProductLast(latest)+'</section></div>';
};
rxCompactTraining=function(){
 const r=rxProductRoutine(),days=r?.days||[];
 return '<div class="rw-product-training"><header class="rw-section-head"><h1>Training</h1><div class="rw-product-actions">'+
 rxProductButton('open|history','Calendar','calendar')+(!d.now?rxProductButton('unplanned-start','Start unplanned workout','plus'):'')+'</div></header>'+
 '<section><h2>Active routine</h2><div class="c rw-product-routine"><select data-product-routine aria-label="Active routine">'+(d.routines||[]).map(x=>'<option value="'+rxEsc(x.id)+'" '+(String(x.id)===String(d.rid)?'selected':'')+'>'+rxEsc(x.n)+'</option>').join('')+'</select>'+
 '<button class="rw-product-text-action" data-rx="open-active-routine">Manage</button><button class="rw-product-text-action" data-rx="routine-new">New</button></div></section>'+
 '<section class="c rw-product-plan"><div class="rw-section-head"><h2>Weekly plan</h2><button class="rw-product-text-action" data-rx="open-active-routine">Edit</button></div>'+
 '<div class="rw-product-week">'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((label,i)=>'<button data-product-plan-day="'+i+'"><small>'+label+'</small><b>'+rxEsc(days[r?.week?.[i]]?.n||'Rest')+'</b></button>').join('')+'</div></section>'+
 '<section><div class="rw-section-head"><h2>Workouts</h2><button class="rw-product-text-action" data-product-add-day>Add workout</button></div><div class="rw-product-list">'+(days.length?days.map((x,i)=>'<article class="c rw-product-day"><button class="rw-product-day-main" data-product-day="'+i+'"><b>'+rxEsc(x.n||'Workout')+'</b><small>'+(x.e||[]).length+' exercises · '+rxRoutineCounts([x]).sets+' planned sets</small></button>'+
 '<details class="rw-product-menu"><summary aria-label="Workout options">'+rxProductIcon('more')+'</summary><div><button data-product-edit="'+i+'">Edit</button><button data-product-copy="'+i+'">Duplicate</button>'+
 (i?'<button data-product-move="'+i+',-1">Move up</button>':'')+(i<days.length-1?'<button data-product-move="'+i+',1">Move down</button>':'')+'</div></details><button class="on" data-rx="start-day|'+i+'">Start</button></article>').join(''):'<p class="m">Add a workout day to this routine.</p>')+'</div></section>'+
 '<section class="c rw-product-library"><div><h2>Exercise library</h2><p class="m">Search exercises and equipment.</p></div><button data-rx="open|library" aria-label="Open exercise library">'+rxProductIcon('chevron')+'</button></section>'+
 '<button class="rw-product-text-action" data-rx="open|training-notes">Training notes</button></div>';
};
function rxProductDayView(){
 const r=rxProductRoutine(),x=r?.days?.[rxProductDay];if(!x)return rwHeader('Workout')+'<p class="m">Workout unavailable.</p>';
 return rwHeader(x.n||'Workout')+'<section class="c"><p class="m">'+rxEsc(r.n)+' · '+(x.e||[]).length+' exercises · '+rxRoutineCounts([x]).sets+' planned sets</p>'+
 (x.e||[]).map(e=>'<button class="rw-list-row" data-rx="exercise-detail|'+rxEsc(e.n)+'"><b>'+rxEsc(e.n)+'</b><small>'+rxRoutineCounts([{e:[e]}]).sets+' sets</small></button>').join('')+
 '</section><button class="go" data-rx="start-day|'+rxProductDay+'">Start workout</button><button class="rw-secondary-action" data-product-edit="'+rxProductDay+'">Edit workout</button>';
}


let rxActivityMetric='sets',rxActivityBin=-1,rxActivityBars=[];
function rxChartFormat(n){return rxActivityMetric==='duration'?RA.clock(n/1000):rxActivityMetric==='volume'?Math.round(n).toLocaleString()+' '+units:n.toLocaleString()+' sets';}
function rxChartRange(b){return window.RepwiseActivityChart.label(b,undefined,rxActivityBars[0]?.start.slice(0,4)!==rxActivityBars.at(-1)?.end.slice(0,4));}
function rxChartDetail(b){
 if(!b)return '';
 return '<b>'+rxEsc(rxChartRange(b))+'</b><span>'+(b.known?rxChartFormat(b.value):'No recorded value')+'</span>'+(b.records.length?b.records.map(r=>'<button class="rw-chart-record" data-rx="workout|'+rxEsc(r.workout.id||r.workout.date)+'"><span>'+rxEsc(r.workout.name||'Workout')+' <small>'+rxEsc(rxFmtDate(r.workout.date))+'</small></span><span>›</span></button>').join(''):'<small>No workouts in this range.</small>');
}
rxInsightOverview=function(){
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(Number(rxOverviewPeriod)||1)+1);
 const current=(d.past||[]).filter(w=>{const t=Date.parse(w.date);return t<=Date.now()&&(rxOverviewPeriod==='all'||t>=start.getTime());});
 const sets=current.flatMap(w=>(w.sets||[]).filter(rxWorking));
 const duration=current.reduce((n,w)=>n+(+w.durationMs||(+w.mins||0)*60000),0);
 const value=w=>rxActivityMetric==='sets'?(w.sets||[]).filter(rxWorking).length:rxActivityMetric==='volume'?(w.sets||[]).filter(rxWorking).reduce((n,s)=>n+rwWt(s)*(+s.reps||0),0):(+w.durationMs||(+w.mins||0)*60000)||null;
 const bars=window.RepwiseActivityChart.series(current.map(w=>({day:rxLocalISO(w.date),value:value(w),workout:w})),rxOverviewPeriod,rxLocalISO(new Date()));
 rxActivityBars=bars;
 const max=Math.max(1,...bars.map(x=>x.value)),selected=rxActivityBin>=0&&rxActivityBin<bars.length?rxActivityBin:bars.findLastIndex(x=>x.records.length);
 const format=rxChartFormat,range=rxChartRange;
 return '<header class="rw-product-insight-head"><h1>Insights</h1><select data-ia-period aria-label="Insights period">'+
 [['7','1 week'],['30','1 month'],['90','3 months'],['180','6 months'],['365','1 year'],['all','All time']].map(([v,l])=>'<option value="'+v+'" '+(v===rxOverviewPeriod?'selected':'')+'>'+l+'</option>').join('')+'</select></header>'+
 '<section class="c rw-insight-overview"><h2>Training activity</h2><div class="rw-activity-summary">'+
 [['Workouts',current.length],['Working sets',sets.length],['Duration',duration?RA.clock(duration/1000):'—']].map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')+'</div>'+
 '<div class="rw-activity-metrics" role="group" aria-label="Chart metric">'+[['sets','Working sets'],['volume','Volume'],['duration','Duration']].map(([id,label])=>'<button data-chart-metric="'+id+'" aria-pressed="'+(id===rxActivityMetric)+'">'+label+'</button>').join('')+'</div>'+
 (bars.length?'<div class="rw-activity-chart" aria-label="Training activity chart">'+bars.map((b,i)=>'<button data-chart-bin="'+i+'" aria-pressed="'+(i===selected)+'" aria-label="'+rxEsc(range(b)+': '+(b.known?format(b.value):'No recorded value'))+'"><i style="height:'+Math.max(b.value?4:2,b.value/max*100)+'%"></i></button>').join('')+'</div><div class="rw-chart-ends"><span>'+rxEsc(range({start:bars[0].start,end:bars[0].start}))+'</span><span>'+rxEsc(range({start:bars.at(-1).end,end:bars.at(-1).end}))+'</span></div>'+
 '<div class="rw-chart-detail" aria-live="polite">'+rxChartDetail(bars[selected])+'</div>':'<p class="m">Activity appears after your first completed workout.</p>')+'</section>';
};
rxUnifiedView=function(){
 return rxInsightOverview()+'<div class="rw-product-insight-links">'+
 [['strength','Strength progression','strength'],['insights','Exercise insights','exercise'],['muscle-analytics','Muscle analytics','muscle'],['cardio-insights','Cardio','cardio'],['bodyweight','Bodyweight history','exercise'],['training-notes','Training notes','exercise']].map(([id,label,icon])=>
 '<button class="c rw-product-insight-link" data-rx="open|'+id+'"><span class="rw-product-link-icon">'+rxProductIcon(icon)+'</span><b>'+label+'</b><span>'+rxProductIcon('chevron')+'</span></button>').join('')+'</div>';
};
function rxSelectActivityBin(index){
 if(!rxActivityBars[index])return;
 rxActivityBin=index;
 document.querySelectorAll('[data-chart-bin]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.chartBin===index)));
 const detail=document.querySelector('.rw-chart-detail');if(detail)detail.innerHTML=rxChartDetail(rxActivityBars[index]);
}
let rxChartPointer=null;
document.addEventListener('click',e=>{
 const metric=e.target.closest('[data-chart-metric]'),bin=e.target.closest('[data-chart-bin]');
 if(metric){rxActivityMetric=metric.dataset.chartMetric;const old=document.querySelector('.rw-insight-overview');if(!old)return;
  const t=document.createElement('div');t.innerHTML=rxInsightOverview();old.replaceWith(t.querySelector('.rw-insight-overview'));
  document.querySelector('[data-chart-metric="'+rxActivityMetric+'"]')?.focus({preventScroll:true});
 }else if(bin)rxSelectActivityBin(+bin.dataset.chartBin);
});
document.addEventListener('pointerdown',e=>{
 const chart=e.target.closest('.rw-activity-chart'),bin=e.target.closest('[data-chart-bin]');if(!chart||!bin)return;
 rxChartPointer={id:e.pointerId,chart};rxSelectActivityBin(+bin.dataset.chartBin);chart.setPointerCapture?.(e.pointerId);
});
document.addEventListener('pointermove',e=>{
 if(!rxChartPointer||rxChartPointer.id!==e.pointerId)return;
 const bins=[...rxChartPointer.chart.querySelectorAll('[data-chart-bin]')];
 const b=bins.reduce((a,c)=>{const x=a.getBoundingClientRect(),y=c.getBoundingClientRect();return Math.abs(y.left+y.width/2-e.clientX)<Math.abs(x.left+x.width/2-e.clientX)?c:a;});
 if(+b.dataset.chartBin!==rxActivityBin)rxSelectActivityBin(+b.dataset.chartBin);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(rxChartPointer?.id===e.pointerId)rxChartPointer=null;});
function rxProductMuscles(){
 return rwHeader('Muscle analytics')+'<div class="seg rx-insights-modes" role="group" aria-label="Muscle view">'+
 [['recovery','Recovery'],['trained','Most trained']].map(([id,label])=>'<button data-insights-mode="'+id+'" aria-pressed="'+(rxUnifiedMode===id)+'" class="'+(rxUnifiedMode===id?'on':'')+'">'+label+'</button>').join('')+
 '</div><div id="rx-insights-period" '+(rxUnifiedMode==='trained'?'':'hidden')+'>'+[['week','This week'],['previous','Last week'],['30','30 days'],['90','90 days'],['all','All time']].map(([id,label])=>'<button data-insights-period="'+id+'" aria-pressed="'+(rxTrainingPeriod===id)+'">'+label+'</button>').join('')+
 '</div><section class="c rw-product-muscles"><div id="a3d" class="rw-3d"></div><div id="rx-insights-panel" aria-live="polite"></div></section>';
}
rxHistoryView=function(){return window.RepwiseHistory.render(d.past,sel,rxWorking);};
function rxProductNoteKey(name){return String(rxMeta(name).id||name).toLowerCase();}
function rxProductExerciseNote(name){
 const key=rxProductNoteKey(name),saved=d.exerciseNotes?.[key];
 if(typeof saved==='string')return saved;
 const latest=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date));
 for(const w of latest){const note=(w.exerciseNotes||[]).find(n=>n.ex===name)?.note;if(note)return note;}
 return '';
}
const rxProductExerciseBase=rxExerciseDetail;
rxExerciseDetail=function(name){
 const x=rxMeta(name);
 let html=rxProductExerciseBase(name).replace(rwHeader('Exercise Details'),'<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back"></button><h1>'+rxEsc(x.n)+'</h1></div>')
 .replace('<h2>'+rxEsc(x.n)+'</h2>','<h2>Overview</h2>');
 if(x.catalogRecord){const detail=rxCatalogReviewDetails(x.catalogRecord);if(detail)html=html.replace(detail,'<details class="rw-product-technical"><summary>Technical details</summary>'+detail+'</details>');}
 const mapping=x.catalogRecord?.mapping,catalog=window.RepwiseExerciseCatalog;
 if(mapping){
  const supporting=[...(mapping.tertiary||[]),...(mapping.stabilizers||[])];
  if(supporting.length){
   const section='<section class="c rw-product-note"><h2>Supporting muscles</h2>'+supporting.map(t=>'<p class="m">'+rxEsc(catalog.groupNames[t.groupId]||t.groupId)+' · '+rxEsc(t.role==='stabilizing'?'Stabilization':'Possible tertiary involvement')+'</p>').join('')+'<p class="m">Roles are estimates for typical technique.</p></section>';
   const i=html.indexOf('</section>');if(i>=0)html=html.slice(0,i+10)+section+html.slice(i+10);
  }
 }
 const note='<section class="c rw-product-note"><h2>Personal exercise note</h2><label><span class="sr-only">Exercise note</span><textarea data-product-ex-note="'+rxEsc(name)+'" placeholder="Add a note for next time">'+rxEsc(rxProductExerciseNote(name))+'</textarea></label></section>';
 const i=html.indexOf('<h2>Performance history</h2>');return i<0?html+note:html.slice(0,i)+note+html.slice(i);
};
const rxProductAttach=rxAttachExercise;
rxAttachExercise=function(ex){const result=rxProductAttach(ex);if(result.note==null)result.note=rxProductExerciseNote(result.n);return result;};
const rxProductReportBase=rxReportDetail;
rxReportDetail=function(id){
 const w=(d.past||[]).find(x=>String(x.id||x.date)===String(id));
 const note=w?'<section class="c rw-product-note"><h2>Session notes</h2><label><span class="sr-only">Session notes</span><textarea data-product-session-note="'+rxEsc(w.id||w.date)+'" placeholder="Add session notes">'+rxEsc(w.notes||'')+'</textarea></label></section>':'';
 return rxProductReportBase(id).replace(/<section class="c"><h2>Personal notes<\/h2>[\s\S]*?<\/section>/,note);
};
const rxProductResultsBase=rxLibraryResults;
rxLibraryResults=function(start=0){return rxProductResultsBase(start).replace(/<span class="rw-library-glyph">[\s\S]*?<\/span>/g,'').replace(/<small>Primary: [\s\S]*?<\/small>/g,'').replace(/ &#183; Unspecified/g,'');};
rxLibraryView=function(){
 const quick=['All','Favorites','Custom','My equipment'],equipment=['Barbell','Dumbbell','Machine','Cable','Bodyweight'];
 const filter=f=>'<button class="'+(rxLibraryFilter===f?'on':'')+'" data-rx="lib-filter|'+f+'">'+f+'</button>';
 return rwHeader('Exercise library')+'<div class="rw-product-library-tools"><input id="rx-lib-search" type="search" enterkeyhint="done" value="'+rxEsc(rxSearchTerm)+'" placeholder="Search exercises" autocomplete="off" aria-label="Search exercises">'+
 '<button data-rx="create-open|library" class="rw-product-text-action">Create exercise</button></div><div class="chips">'+quick.map(filter).join('')+'</div>'+
 '<details class="c rw-product-filters" '+(!quick.includes(rxLibraryFilter)||rxMuscleFilter?'open':'')+'><summary>Filters</summary><h3>Equipment</h3><div class="chips">'+equipment.map(filter).join('')+'</div><h3>Muscle group</h3><div class="chips">'+
 ['All',...M].map(m=>'<button data-rx="lib-muscle|'+(m==='All'?'':rxEsc(m))+'">'+rxEsc(m)+'</button>').join('')+'</div><button data-rx="lib-cardio">Cardio</button></details>'+
 (rxCreateOpen?rxCreateForm():'')+'<div id="rx-lib-results">'+rxLibraryResults()+'</div>';
};
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.matches('[data-product-routine]')){d.rid=+t.value;link();rxRoutineReview=null;save();draw();return;}
 if(t.matches('[data-product-ex-note]')){d.exerciseNotes=d.exerciseNotes||{};d.exerciseNotes[rxProductNoteKey(t.dataset.productExNote)]=t.value;save();window.REPWISE_TOAST?.('Exercise note saved.');}
 if(t.matches('[data-product-session-note]')){const w=(d.past||[]).find(x=>String(x.id||x.date)===t.dataset.productSessionNote);if(w){w.notes=t.value;save();window.REPWISE_TOAST?.('Session notes saved.');}}
},true);
document.addEventListener('input',e=>{
 const i=e.target.dataset?.rxExnote,ex=i!==undefined?d.now?.ex?.[i]:null;
 if(ex){d.exerciseNotes=d.exerciseNotes||{};d.exerciseNotes[rxProductNoteKey(ex.n)]=e.target.value;save();}
},true);
window.addEventListener('click',e=>{
 const b=e.target.closest('[data-product-day],[data-product-edit],[data-product-copy],[data-product-move],[data-product-plan-day],[data-product-add-day],[data-rx^="product-start|"],[data-rx^="start-day|"],[data-rx="open|muscle-analytics"]');if(!b)return;
 if(b.dataset.rx?.startsWith('start-day|')){rxRoutineReview=d.rid;return;}
 e.preventDefault();e.stopImmediatePropagation();
 const r=rxProductRoutine();
 if(b.hasAttribute('data-product-plan-day')){window.RepwiseRoutineBuilder.planDay(+b.dataset.productPlanDay);return;}
 if(b.hasAttribute('data-product-add-day')){window.RepwiseRoutineBuilder.addDay();return;}
 if(b.hasAttribute('data-product-day')){rxProductDay=+b.dataset.productDay;rxNavigate('plan-day');return;}
 if(b.hasAttribute('data-product-edit')){window.RepwiseRoutineBuilder.editDay(+b.dataset.productEdit);return;}
 if(b.hasAttribute('data-product-copy')&&r){const source=r.days[+b.dataset.productCopy];if(source){const copy=JSON.parse(JSON.stringify(source));delete copy.rwDayId;copy.n=(copy.n||'Workout')+' copy';r.days.push(copy);RW_WEEK.ensure(r);link();save();draw();}return;}
 if(b.hasAttribute('data-product-move')&&r){const [i,delta]=b.dataset.productMove.split(',').map(Number),j=i+delta;if(r.days[i]&&r.days[j]){[r.days[i],r.days[j]]=[r.days[j],r.days[i]];r.week=r.week.map(n=>n===i?j:n===j?i:n);link();save();draw();}return;}
 if(b.dataset.rx==='open|muscle-analytics'){rxUnifiedMode='recovery';rxUnifiedGroup=null;rxUnifiedHead=null;rxUnifiedExpanded=false;rxNavigate('muscle-analytics');return;}
 if(b.dataset.rx?.startsWith('product-start|')){if(d.now){window.REPWISE_TOAST?.('Finish your current workout first.','warning');return;}rxRoutineReview=d.rid;rxNewSessionFromDay(+b.dataset.rx.split('|')[1]);}
},true);


rxRecoveryView=function(){
 const rows=rxRecovery(),known=rows.filter(r=>r.hasData),avg=known.length?Math.round(known.reduce((n,r)=>n+r.p,0)/known.length):null;
 const needs=known.filter(r=>r.p<85).sort((a,b)=>a.p-b.p);
 const row=r=>'<button class="rw-muscle-stat rw-recovery-row" data-rx="muscle|'+rxEsc(r.m)+'"><span class="rw-recovery-row-main"><b>'+rxEsc(r.m)+'</b>'+(r.hasData?'<span class="rw-recovery-track" aria-hidden="true"><i class="'+(r.p>=85?'ready':r.p>=50?'partial':'rest')+'" style="width:'+r.p+'%"></i></span>':'')+'</span><span class="rw-recovery-row-end">'+(r.hasData?r.p+'%':'No data')+'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg></span></button>';
 return '<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back">‹</button><h1>Muscle recovery</h1></div>'+
 '<section class="c rw-detail-hero"><div class="rw-detail-value">'+(avg===null?'—':avg+'%')+' <small>estimated recovery</small></div><p class="m">A training-planning estimate from logged activity. Your symptoms and need for rest take priority.</p></section>'+
 '<section class="c rw-recovery-anatomy"><div id="a3d" class="rw-recovery-view"></div>'+rxRecoveryLegend()+'<div id="rx-recovery-muscle-summary" class="rw-recovery-selection" aria-live="polite" hidden></div></section>'+
 '<section class="c rw-recovery-activity"><div class="rw-recovery-activity-head"><h2>Muscles needing recovery</h2><button class="rw-recovery-info" type="button" aria-label="About recovery estimates" aria-expanded="false" aria-controls="rw-recovery-explanation"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8v1" stroke-linecap="round"/></svg></button><p id="rw-recovery-explanation" class="rw-recovery-explanation" hidden>Recovery is a training-load estimate, not a physiological measurement. Each strength session contributes fatigue based on attributed sets, effort, repetitions and relative load. Contributions decay over time and add together. The percentage is 100 ÷ (1 + total estimated fatigue), rounded. Green is 85% or higher, amber 50–84%, and red below 50%. Grey means no attributed training. The overall figure averages muscles with recorded data.</p></div>'+(needs.length?needs.map(row).join(''):'<p class="m">'+(known.length?'No muscles currently below the estimated recovery threshold.':'No logged training available for an estimate.')+'</p>')+'</section>'+
 '<details class="c"><summary>All muscle estimates</summary>'+rows.map(row).join('')+'</details>';
};
// Split the existing session fatigue across its attributed working sets.
// The score uses the same session decay constant as the recovery estimate.
function rxRecoveryImpactRows(m,x=rxRecoveryForMuscle(m),context=rxAttributionContext()){
 const groups=new Map();
 for(const session of x.sessions)for(const set of session.s){
  if(set.w||set.warmup||!RA.isStrength(set))continue;
  const attribution=context.getMeta(set.ex,set.m),meta=attribution.meta;
  const weights=meta.catalogRecord?attribution.weights:Array.isArray(set.muscles)&&set.muscles.length?set.muscles:attribution.weights;
  const target=weights.find(v=>(typeof v==='string'?v:v.m)===m);if(!target)continue;
  const weight=typeof target==='string'?.45:(+target.w||.4),role=typeof target==='string'?'secondary':target.role||'secondary';
  const score=rxStimulus(set,set.ex,meta,session.w,context)*weight/3*Math.exp(-session.age/session.tau);
  const id=set.exerciseId||meta.id||String(set.ex).trim().toLowerCase(),r=groups.get(id)||{name:set.ex,role,sets:0,score:0};
  r.sets++;r.score+=score;if(role==='primary')r.role=role;groups.set(id,r);
 }
 const rows=[...groups.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)),max=rows[0]?.score||0;
 return rows.map(r=>({...r,relative:max?100*r.score/max:0}));
}
rxMuscleDetail=function(m){
 const x=rxRecoveryForMuscle(m),recent=rxRecoveryImpactRows(m,x),tone=!x.hasData?'unknown':x.p>=85?'ready':x.p>=50?'partial':'rest';
 const elapsed=x.last?Math.max(0,(Date.now()-Date.parse(x.last.date))/36e5):0;
 const ago=elapsed<1?'Less than an hour ago':elapsed<24?Math.floor(elapsed)+'h ago':Math.floor(elapsed/24)+'d ago';
 const group=Object.keys(rxAnatomyNames).find(g=>rxAnatomyName(g)===m);
 return rwHeader(rxEsc(m)+' recovery')+
 '<section class="c rw-recovery-overview"><div class="rw-recovery-ring '+tone+'" style="--recovery-value:'+(x.hasData?x.p:0)+'%" role="img" aria-label="'+(x.hasData?x.p+' percent estimated recovery':'No recovery data')+'"><b>'+(x.hasData?x.p+'%':'—')+'</b></div>'+
 '<div><h2>Estimated recovery</h2><span class="rw-recovery-status '+tone+'"><i></i>'+(!x.hasData?'No data':x.p>=85?'Ready':x.p>=50?'Partial recovery':'Needs rest')+'</span>'+
 '<p class="m">'+(x.last?'Last trained '+rxEsc(rxFmtDate(x.last.date))+' · '+ago:'No training recorded')+'</p></div></section>'+
 (group&&rxScreen==='recovery-muscle'?'<section class="c rw-recovery-anatomy"><div id="a3d" class="rw-recovery-view" aria-label="Interactive muscle recovery"></div>'+rxRecoveryLegend()+'</section>':'')+
 '<section class="c rw-impact-card"><h2>Recent muscle activity</h2><p class="rw-impact-caption">By estimated impact. 100% is the highest contributor in this list, not total muscle fatigue.</p>'+
 (recent.length?recent.map(r=>'<button class="rw-impact-row" data-rx="exercise-detail|'+rxEsc(r.name)+'"><span class="rw-impact-name"><b>'+rxEsc(r.name)+'</b><small>'+rxEsc(r.role==='primary'?'Primary':'Secondary')+' · '+r.sets+' working '+(r.sets===1?'set':'sets')+'</small></span>'+
 '<span class="rw-impact-meter" aria-hidden="true"><i style="--impact:'+r.relative+'%"></i></span><span class="rw-impact-value">'+(r.relative>0&&r.relative<1?'&lt;1%':Math.round(r.relative)+'%')+'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m9 6 6 6-6 6"/></svg></span></button>').join(''):'<p class="m">No recorded working sets attributed to this muscle.</p>')+'</section>'+
 '<section class="c rw-recovery-group"><h2>Muscle group</h2><div><span><b>'+rxEsc(m)+'</b><small>Group estimate</small></span><strong>'+(x.hasData?x.p+'%':'—')+'</strong><i class="'+tone+'"></i></div></section>'+
 '<p class="rw-recovery-hint">Recovery is estimated from logged training and is not a medical measurement or guarantee of readiness.</p>';
};

rxBuildCatalog();
try {
  const releaseChannel=window.RepwiseReleases?.channelForPath(location.pathname);
  const pageBuild=window.RepwiseReleases?.entries(releaseChannel)[0]?.version;
  const firstLaunch=pageBuild && localStorage.getItem('repwise.update.home-version')!==pageBuild;
  const legacyUpgrade=firstLaunch && localStorage.getItem('repwise.update.installed')===pageBuild &&
    !!d.pendingCompletion?.id && (d.past||[]).some(w=>w.id===d.pendingCompletion.id);
  if(firstLaunch)localStorage.setItem('repwise.update.home-version',pageBuild);
  if(sessionStorage.getItem('repwise.update.return-home')==='1' || legacyUpgrade){
    sessionStorage.removeItem('repwise.update.return-home');
    if(!d.now){d.pendingCompletion=null;d.completionReceiptId=null;tab='Home';rxScreen='dashboard';}
  }
} catch(error) {}

/* Routine builder and active workout tools */
/* A local draft editor. Saved routines and workout history change only on Save. */
(function(){
 'use strict';
 window.RepwiseExerciseAliases={'Romanian Deadlift':['RDL'],'Overhead Press':['OHP','Military Press'],'Shoulder Press':['OHP','Overhead Press'],'Lat Pulldown':['Lat Pull Down'],'Dumbbell Fly':['Dumbbell Flye'],'Pull Up':['Pull-up','Pullup'],'Chin Up':['Chin-up','Chinup']};
 const key='repwise.routine-drafts.v1',daysOfWeek=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 const clone=x=>JSON.parse(JSON.stringify(x)),esc=rxEsc;
 let drafts={},active=null,expanded=new Set(),armed='',picker=null,undo=null;
 try{
  if(d.routineDrafts&&typeof d.routineDrafts==='object'&&!Array.isArray(d.routineDrafts)){
   drafts=d.routineDrafts;localStorage.setItem(key,JSON.stringify(drafts));delete d.routineDrafts;
  }else drafts=JSON.parse(localStorage.getItem(key)||'{}')||{};
 }catch{}
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(drafts));}catch{window.REPWISE_TOAST?.('Could not save the routine draft on this device.','warning');}};
 const id=()=>Date.now()+Math.floor(Math.random()*100000);
 const current=()=>drafts[active]?.routine;
 const sameSaved=(original,r)=>{if(!original||!r)return false;const copy=clone(original);for(const day of copy.days||[])for(const ex of day.e||[])rxPlanSets(ex);return JSON.stringify(copy)===JSON.stringify(r);};
 const refresh=()=>{persist();const y=$('v').scrollTop;draw();$('v').scrollTop=y;};
 function open(source,newDraft=false){
  let r=!newDraft&&(d.routines||[]).find(x=>String(x.id)===String(source));
  const rid=r?r.id:id();
  if(!drafts[rid])drafts[rid]={routine:r?clone(r):{id:rid,n:'',description:'',days:[],week:Array(7).fill(-1)},isNew:!r};
  active=String(rid);expanded=new Set();armed='';persist();rxNavigate('routine-builder');
 }
 function resume(rid){if(!drafts[rid])return;active=String(rid);expanded=new Set();armed='';rxNavigate('routine-builder');}
 const act=(action,label,extra='',cls='')=>'<button type="button" class="'+cls+'" data-rb="'+action+'" '+extra+'>'+label+'</button>';
 function planRows(i,j,sets){
  return '<details class="rw-rb-plan-details"><summary>Set details</summary><div class="rw-rb-plan-list">'+
   sets.map((s,k)=>'<div class="rw-rb-plan-row"><b>'+(s.w?'Warm-up':'Set '+(k+1))+'</b>'+
    '<label>Weight <input type="number" min="0" step=".5" value="'+esc(s.wt??'')+'" data-rb-plan="'+i+','+j+','+k+',wt"></label>'+
    '<label>Reps <input type="number" min="1" max="999" value="'+esc(s.reps??'')+'" data-rb-plan="'+i+','+j+','+k+',reps"></label>'+
    '<label>RIR <select data-rb-plan="'+i+','+j+','+k+',rir">'+[0,1,2,3,5].map(v=>'<option value="'+v+'" '+(rxRirValue(s.rir)===v?'selected':'')+'>'+(v===5?'4+':v)+'</option>').join('')+'</select></label>'+
    '<label class="rw-rb-warmup"><input type="checkbox" data-rb-plan="'+i+','+j+','+k+',w" '+(s.w?'checked':'')+'> Warm-up</label>'+
    act('plan-remove','Remove','data-index="'+i+'" data-ex="'+j+'" data-set="'+k+'"','rw-rb-quiet')+'</div>').join('')+
   act('plan-add','Add warm-up','data-index="'+i+'" data-ex="'+j+'"','rw-rb-quiet')+'</div></details>';
 }
 function render(){
  const r=current();if(!r)return rwHeader('Routine')+'<p class="m">This draft is unavailable.</p>';
  const workouts=(r.days||[]).map((w,i)=>{
   const exercises=(w.e||[]).map((ex,j)=>{
    const type=RA.classify(rxMeta(ex.n)),sets=rxPlanSets(ex);
    return '<div class="rw-rb-exercise"><div class="rw-rb-line"><b>'+esc(ex.n)+'</b><span class="rw-rb-tools">'+
      act('move-ex','↑','data-index="'+i+'" data-ex="'+j+'" data-delta="-1" aria-label="Move exercise up" '+(j===0?'disabled':''))+
      act('move-ex','↓','data-index="'+i+'" data-ex="'+j+'" data-delta="1" aria-label="Move exercise down" '+(j===w.e.length-1?'disabled':''))+
      act('remove-ex',armed==='ex'+i+','+j?'Confirm':'Remove','data-index="'+i+'" data-ex="'+j+'"','rw-rb-quiet')+'</span></div>'+
      (type==='strength'?'<div class="rw-rb-set"><label>Working sets <input type="number" min="1" max="30" value="'+sets.filter(s=>!s.w).length+'" data-rb-count="'+i+','+j+'"></label>'+
      '<label>Reps <input type="number" min="1" max="999" value="'+esc(sets.find(s=>!s.w)?.reps||8)+'" data-rb-reps="'+i+','+j+'"></label></div>'+planRows(i,j,sets):
      '<p class="m">'+esc(type)+' activity · results logged during workout</p>')+'</div>';
   }).join('');
   return '<section class="c rw-rb-workout"><div class="rw-rb-line"><button class="rw-rb-expand" data-rb="expand" data-index="'+i+'" aria-expanded="'+expanded.has(i)+'"><b>'+esc(w.n||'Workout '+(i+1))+'</b><small>'+(w.e||[]).length+' exercises · '+rxRoutineCounts([w]).sets+' planned sets</small></button><span class="rw-rb-tools">'+
    act('move-day','↑','data-index="'+i+'" data-delta="-1" aria-label="Move workout up" '+(i===0?'disabled':''))+
    act('move-day','↓','data-index="'+i+'" data-delta="1" aria-label="Move workout down" '+(i===r.days.length-1?'disabled':''))+'</span></div>'+
    (expanded.has(i)?'<div class="rw-rb-body"><label>Workout name<input data-rb-name="'+i+'" value="'+esc(w.n||'')+'" placeholder="Workout name"></label>'+exercises+
      act('pick','Add exercises','data-index="'+i+'"','rw-secondary-action')+act('copy-day','Duplicate workout','data-index="'+i+'"','rw-rb-quiet')+
      act('remove-day',armed==='day'+i?'Confirm removal':'Remove workout','data-index="'+i+'"','rw-rb-quiet')+'</div>':'')+'</section>';
  }).join('');
  return '<div class="rw-page-head"><button class="rw-back" data-rb="close" aria-label="Back">‹</button><h1>Routine builder</h1></div>'+
   '<p class="m">Your draft saves on this device as you work.</p><section class="c rw-rb-body"><label>Routine name<input data-rb-field="n" value="'+esc(r.n||'')+'" placeholder="Name your routine"></label>'+
   '<label>Description <small>Optional</small><textarea data-rb-field="description" rows="2" placeholder="Add a description">'+esc(r.description||'')+'</textarea></label>'+
   (drafts[active]?.isNew&&!r.days.length&&(d.routines||[]).length?'<label>Start from an existing routine<select data-rb-copy-source><option value="">Choose a routine</option>'+(d.routines||[]).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.n)+'</option>').join('')+'</select></label>':'')+'</section>'+
   '<div class="rw-section-head"><h2>Workouts</h2>'+act('add-day','Add workout','','rw-rb-quiet')+'</div>'+
   (workouts||'<p class="m">Add a workout to begin.</p>')+
   (r.days.length?'<section class="c rw-rb-body"><h2>Weekly plan</h2><div class="rw-rb-week">'+daysOfWeek.map((day,i)=>'<label><span>'+day+'</span><select data-rb-week="'+i+'"><option value="-1">Rest day</option>'+(r.days||[]).map((w,j)=>'<option value="'+j+'" '+(r.week?.[i]===j?'selected':'')+'>'+esc(w.n||'Workout '+(j+1))+'</option>').join('')+'</select></label>').join('')+'</div></section>':'')+
   '<div class="rw-rb-actions">'+act('save-active','Save and activate','','go')+act('save','Save for later','','rw-secondary-action')+
    (!drafts[active]?.isNew?act('duplicate','Duplicate routine','','rw-rb-quiet')+act('delete-routine',armed==='delete-routine'?'Confirm delete routine':'Delete routine','','rw-rb-quiet'):'')+
    act('abandon',armed==='abandon'?'Confirm discard draft':'Discard draft','','rw-rb-quiet')+'</div>';
 }
 function showPicker(context,index){
  if(picker)return;
  picker={context,index,selected:new Set(),dialog:document.createElement('dialog')};
  const dialog=picker.dialog;dialog.className='rw-rb-dialog';
  dialog.innerHTML='<header><h2>'+(context==='replace'?'Replace exercise':'Add exercises')+'</h2>'+act('close-picker','×','aria-label="Close"')+'</header>'+
   '<input type="search" placeholder="Search exercises" aria-label="Search exercises" data-rb-search enterkeyhint="done">'+
   '<div class="rw-rb-results"></div><footer>'+act('confirm-picker','Add selected','','go')+'</footer>';
  document.body.append(dialog);dialog.setAttribute('tabindex','-1');dialog.addEventListener('close',()=>{dialog.remove();picker=null;},{once:true});
  fillPicker('');RW_MODAL_SCROLL.open(dialog);dialog.focus();
 }
 function fillPicker(query){
  if(!picker)return;
  const q=query.trim().toLowerCase(),list=rxCatalog.filter(x=>[x.n,x.group,x.equipment,...(window.RepwiseExerciseAliases[x.n]||[])].join(' ').toLowerCase().includes(q));
  picker.dialog.querySelector('.rw-rb-results').innerHTML=list.slice(0,100).map(x=>'<label><input type="checkbox" data-rb-choice value="'+esc(x.n)+'" '+(picker.selected.has(x.n)?'checked':'')+'><span><b>'+esc(x.n)+'</b><small>'+esc(x.group)+(x.equipment&&x.equipment!=='Unspecified'?' · '+esc(x.equipment):'')+'</small></span></label>').join('')||'<p class="m">No matching exercises.</p>';
  updatePickerAction();
 }
 function updatePickerAction(){
  if(!picker)return;const button=picker.dialog.querySelector('[data-rb=confirm-picker]');
  button.textContent=picker.context==='replace'?'Replace exercise':'Add selected ('+picker.selected.size+')';
  button.disabled=picker.selected.size===0;
 }
 function addPicked(){
  const p=picker;if(!p)return;
  if(p.context==='replace'&&d.now?.ex[p.index]&&p.selected.size===1){
   const ex=d.now.ex[p.index],name=[...p.selected][0],workout=d.now;
   if((ex.sets||[]).some(s=>s.ok||s.activityTimer)){window.REPWISE_TOAST?.('Logged exercises cannot be replaced. Add another exercise instead.','warning');return;}
   if(workout.ex.some((x,i)=>i!==p.index&&x.n===name))return;
   const previous=ex,rows=(ex.sets||[]).map(s=>({wt:'',reps:'',rir:2,ok:false,w:!!s.w}));workout.ex[p.index]=rxAttachExercise({n:name,m:rxMeta(name).group,sets:rows.length?rows:[{wt:'',reps:'',rir:2,ok:false,w:false}]});
   undo={workout,label:'Exercise replaced',run:()=>{workout.ex[p.index]=previous;}};save();
  }else if(p.context==='session'&&d.now){
   for(const n of p.selected)if(!d.now.ex.some(x=>x.n===n))d.now.ex.push(rxAttachExercise({n,m:rxMeta(n).group,sets:[{wt:'',reps:'',rir:2,ok:false,w:false}]}));
   save();
  }else if(p.context==='builder'){
   const w=current()?.days[p.index];if(w)for(const n of p.selected)if(!w.e.some(x=>x.n===n))w.e.push({n,m:rxMeta(n).group,s:1,t:'8 reps',planSets:[{wt:'',reps:8,rir:2,w:false}]});
   persist();
  }
  p.dialog.close();if(p.context==='builder')expanded.add(p.index);refresh();
 }
 function saveRoutine(activate){
  const r=current();if(!r)return;
  if(!r.n.trim()){$('v').querySelector('[data-rb-field=n]')?.focus();return;}
  if(!r.days.length){window.REPWISE_TOAST?.('Add at least one workout first.','warning');return;}
  if(activate&&!r.week.some(i=>i>=0&&r.days[i]?.e?.length)){window.REPWISE_TOAST?.('Assign a workout with exercises to a day first.','warning');return;}
  const saved=clone(r);saved.n=saved.n.trim();RW_WEEK.ensure(saved);
  const index=d.routines.findIndex(x=>String(x.id)===String(saved.id));
  if(index<0)d.routines.push(saved);else d.routines[index]=saved;
  if(activate)d.rid=saved.id;
  if(String(d.rid)===String(saved.id))link();
  delete drafts[active];persist();save();rxBack();window.REPWISE_TOAST?.(activate?'Routine activated.':'Routine saved.');
 }
 function move(list,i,j){if(i<0||j<0||i>=list.length||j>=list.length)return false;[list[i],list[j]]=[list[j],list[i]];return true;}
 window.addEventListener('click',e=>{
  const target=e.target.closest('button');if(!target)return;
  if(target.matches('[data-rw=back]')&&edit!=null&&(rxScreen==='plan-day'||(!rxScreen&&tab==='Training'))){
   e.preventDefault();e.stopImmediatePropagation();edit=null;save();draw();$('v').scrollTop=0;return;
  }
  const legacy=target.dataset.rx||'';
  if(legacy==='routine-new'){e.preventDefault();e.stopImmediatePropagation();open(null,true);return;}
  if(legacy==='open-active-routine'){e.preventDefault();e.stopImmediatePropagation();open(d.rid);return;}
  if(target.hasAttribute('data-product-edit')){e.preventDefault();e.stopImmediatePropagation();open(d.rid);expanded.add(+target.dataset.productEdit);draw();return;}
  if(target.hasAttribute('data-product-add-day')){e.preventDefault();e.stopImmediatePropagation();open(d.rid);const r=current();r.days.push({n:'Workout '+(r.days.length+1),e:[]});expanded.add(r.days.length-1);refresh();return;}
  if(target.hasAttribute('data-product-plan-day')){
   e.preventDefault();e.stopImmediatePropagation();open(d.rid);document.querySelector('.rw-rb-week [data-rb-week="'+target.dataset.productPlanDay+'"]')?.focus();return;
  }
  if(target.dataset.rbResume){e.preventDefault();e.stopImmediatePropagation();resume(target.dataset.rbResume);return;}
  if(legacy.startsWith('session-remove-set|')&&d.now){
   e.preventDefault();e.stopImmediatePropagation();
   const [index,setIndex]=legacy.split('|')[1].split(',').map(Number),workout=d.now,sets=workout.ex[index]?.sets;
   if(sets?.length>1){const removed=sets.splice(setIndex,1)[0];undo={workout,label:'Set removed',run:()=>sets.splice(Math.min(setIndex,sets.length),0,removed)};save();draw();}return;
  }
  const action=target.dataset.rb;if(!action)return;
  e.preventDefault();e.stopImmediatePropagation();
  const r=current(),i=+target.dataset.index,j=+target.dataset.ex,delta=+target.dataset.delta;
  if(action==='close'){const original=(d.routines||[]).find(x=>String(x.id)===active);if(sameSaved(original,r)){delete drafts[active];persist();}rxBack();return;}
  if(action==='close-picker'){picker?.dialog.close();return;}
  if(action==='confirm-picker'){addPicked();return;}
  if(action==='pick-session'){showPicker('session');return;}
  if(action==='undo-session'){if(undo?.workout===d.now){undo.run();undo=null;save();draw();}return;}
  if(action.startsWith('session-')&&d.now){
   const index=+target.dataset.index,workout=d.now,ex=workout.ex[index];if(!ex)return;
   if(action==='session-replace'){if((ex.sets||[]).some(s=>s.ok||s.activityTimer)){window.REPWISE_TOAST?.('Logged exercises cannot be replaced. Add another exercise instead.','warning');return;}showPicker('replace',index);return;}
   if(action==='session-move'){move(workout.ex,index,index+delta);save();draw();return;}
   if(action==='session-remove'){workout.ex.splice(index,1);undo={workout,label:'Exercise removed',run:()=>workout.ex.splice(Math.min(index,workout.ex.length),0,ex)};save();draw();return;}
  }
  if(!r)return;
  if(action==='expand'){expanded.has(i)?expanded.delete(i):expanded.add(i);armed='';refresh();return;}
  if(action==='pick'){showPicker('builder',i);return;}
  if(action==='save'||action==='save-active'){saveRoutine(action==='save-active');return;}
  if(action==='add-day'){r.days.push({n:'Workout '+(r.days.length+1),e:[]});expanded.add(r.days.length-1);}
  if(action==='copy-day'){const copy=clone(r.days[i]);delete copy.rwDayId;copy.n+=' copy';r.days.push(copy);expanded.add(r.days.length-1);}
  if(action==='move-day'){if(move(r.days,i,i+delta)){r.week=r.week.map(n=>n===i?i+delta:n===i+delta?i:n);expanded=new Set([...expanded].map(n=>n===i?i+delta:n===i+delta?i:n));}}
  if(action==='plan-add'||action==='plan-remove'){
   const ex=r.days[i]?.e[j];if(!ex)return;const rows=rxPlanSets(ex);
   if(action==='plan-add')rows.unshift({wt:'',reps:8,rir:3,w:true});
   else if(rows.length>1)rows.splice(+target.dataset.set,1);
   ex.s=rows.length;
  }
  if(action==='move-ex')move(r.days[i].e,j,j+delta);
  if(action==='remove-ex'){const token='ex'+i+','+j;if(armed!==token){armed=token;refresh();return;}r.days[i].e.splice(j,1);}
  if(action==='remove-day'){const token='day'+i;if(armed!==token){armed=token;refresh();return;}r.days.splice(i,1);r.week=r.week.map(n=>n===i?-1:n>i?n-1:n);expanded=new Set([...expanded].filter(n=>n!==i).map(n=>n>i?n-1:n));}
  if(action==='delete-routine'){if(d.routines.length<=1){window.REPWISE_TOAST?.('Keep at least one routine.','warning');return;}if(armed!=='delete-routine'){armed='delete-routine';refresh();return;}d.routines=d.routines.filter(x=>String(x.id)!==String(r.id));if(String(d.rid)===String(r.id)){d.rid=d.routines[0].id;link();}delete drafts[active];persist();save();rxBack();window.REPWISE_TOAST?.('Routine deleted.');return;}
  if(action==='duplicate'){const original=(d.routines||[]).find(x=>String(x.id)===active);if(sameSaved(original,r))delete drafts[active];const copy=clone(r);copy.id=id();copy.n+=' copy';copy.days.forEach(w=>delete w.rwDayId);RW_WEEK.ensure(copy);active=String(copy.id);drafts[active]={routine:copy,isNew:true};expanded.clear();}
  if(action==='abandon'){if(armed!=='abandon'){armed='abandon';refresh();return;}delete drafts[active];persist();rxBack();return;}
  armed='';refresh();
 },true);
 document.addEventListener('input',e=>{
  const t=e.target;if(t.matches('[data-rb-search]')){fillPicker(t.value);return;}
  const r=current();if(!r||rxScreen!=='routine-builder')return;
  if(t.dataset.rbPlan!==undefined){
   const [i,j,k,field]=t.dataset.rbPlan.split(','),row=rxPlanSets(r.days[+i].e[+j])[+k];if(!row)return;
   if(field==='w')row.w=t.checked;
   else if(field==='wt')row.wt=t.value===''?'':Math.max(0,Math.min(99999,+t.value||0));
   else if(field==='reps')row.reps=Math.max(1,Math.min(999,Math.floor(+t.value||1)));
   else if(field==='rir')row.rir=+t.value;
   persist();return;
  }
  if(t.dataset.rbField)r[t.dataset.rbField]=t.value;
  if(t.dataset.rbName!==undefined)r.days[+t.dataset.rbName].n=t.value;
  if(t.dataset.rbCount!==undefined||t.dataset.rbReps!==undefined){
   const [i,j]=(t.dataset.rbCount??t.dataset.rbReps).split(',').map(Number),ex=r.days[i].e[j],rows=rxPlanSets(ex);
   if(t.dataset.rbCount!==undefined){const n=Math.max(1,Math.min(30,Math.floor(+t.value||1)));while(rows.filter(s=>!s.w).length<n)rows.push({wt:'',reps:8,rir:2,w:false});while(rows.filter(s=>!s.w).length>n)rows.splice(rows.findLastIndex(s=>!s.w),1);ex.s=rows.length;}
   else rows.filter(s=>!s.w).forEach(s=>s.reps=Math.max(1,Math.min(999,Math.floor(+t.value||1))));
  }
  persist();
 },true);
 document.addEventListener('change',e=>{
  const t=e.target;if(t.matches('[data-rb-choice]')&&picker){if(picker.context==='replace'&&t.checked){picker.selected.clear();picker.dialog.querySelectorAll('[data-rb-choice]').forEach(x=>{if(x!==t)x.checked=false;});}t.checked?picker.selected.add(t.value):picker.selected.delete(t.value);updatePickerAction();}
  if(t.matches('[data-rb-copy-source]')&&current()){
   const source=(d.routines||[]).find(x=>String(x.id)===t.value),r=current();
   if(source&&drafts[active]?.isNew&&!r.days.length){
    const copy=clone(source);copy.id=r.id;copy.n=r.n.trim()||source.n+' copy';copy.description=r.description||source.description||'';
    copy.days.forEach(day=>delete day.rwDayId);RW_WEEK.ensure(copy);drafts[active].routine=copy;refresh();
   }
   return;
  }
  if(t.dataset.rbPlan!==undefined&&current()&&t.tagName==='SELECT'){t.dispatchEvent(new Event('input',{bubbles:true}));return;}
  if(t.matches('[data-rb-week]')&&current()){current().week[+t.dataset.rbWeek]=+t.value;persist();}
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-rb-search]')){e.preventDefault();e.target.blur();}},true);
 const compact=rxCompactTraining;
 rxCompactTraining=function(){
  const items=Object.entries(drafts).map(([rid,x])=>'<button class="rw-rb-resume" data-rb-resume="'+esc(rid)+'"><span>Resume draft</span><b>'+esc(x.routine.n||'Untitled routine')+'</b><span>›</span></button>').join('');
  return compact().replace('<section><h2>Active routine</h2>',items+'<section><h2>Active routine</h2>');
 };
 const search=rxExerciseSearch;
 rxExerciseSearch=function(context){return context==='session'?'<div class="rw-rb-session-picker">'+act('pick-session','Choose exercises','','rw-secondary-action')+'</div>':search(context);};
 const activeWorkout=rxActiveWorkout,exerciseHistory=rxExerciseHistory;
 let historyIndex=null;
 rxExerciseHistory=function(ex){
  if(!historyIndex)return exerciseHistory(ex);
  const meta=rxMeta(ex.n,ex.m),byId=meta.id?historyIndex.ids.get(meta.id)||[]:[];
  const byName=historyIndex.names.get(ex.n)||[];
  const rows=(meta.id?[...byId,...byName.filter(s=>!s.exerciseId)]:byName.slice()).sort((a,b)=>Date.parse(b.session.date)-Date.parse(a.session.date));
  const grouped=new Map();
  for(const row of rows){if(!grouped.has(row.session))grouped.set(row.session,[]);grouped.get(row.session).push(row.set);}
  return [...grouped.values()];
 };
 rxActiveWorkout=function(){
  if(!d.now)return activeWorkout();
  const ids=new Map(),names=new Map();
  for(const w of (d.past||[]).slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))){
   for(const set of w.sets||[]){if(!RepwisePerformance.valid(set))continue;
    const row={session:w,set};
    if(set.exerciseId){if(!ids.has(set.exerciseId))ids.set(set.exerciseId,[]);ids.get(set.exerciseId).push({...row,exerciseId:set.exerciseId});}
    if(!names.has(set.ex))names.set(set.ex,[]);names.get(set.ex).push({...row,exerciseId:set.exerciseId});
   }
  }
  historyIndex={ids,names};let html;
  try{html=activeWorkout();}finally{historyIndex=null;}
  html=html.replace(/<button class="rw-icon-button" data-rx="session-remove-ex\|(\d+)"[^>]*>[\s\S]*?<\/button>/g,(_,n)=>
   '<details class="rw-rb-session-menu"><summary aria-label="Exercise options">···</summary><div>'+
   act('session-move','Move up','data-index="'+n+'" data-delta="-1"')+
   act('session-move','Move down','data-index="'+n+'" data-delta="1"')+
   act('session-replace','Replace','data-index="'+n+'"')+act('session-remove','Remove','data-index="'+n+'"','rw-rb-quiet')+'</div></details>');
  if(undo?.workout===d.now)html='<div class="rw-rb-undo"><span>'+esc(undo.label||'Change made')+'</span>'+act('undo-session','Undo','','rw-rb-quiet')+'</div>'+html;
  return html;
 };
 window.RepwiseRoutineBuilder={render,open,exportDrafts:()=>clone(drafts),clearDrafts(){drafts={};active=null;persist();},editDay(i){open(d.rid);expanded.add(i);draw();},planDay(i){open(d.rid);document.querySelector('[data-rb-week="'+i+'"]')?.focus();},addDay(){open(d.rid);const r=current();r.days.push({n:'Workout '+(r.days.length+1),e:[]});expanded.add(r.days.length-1);refresh();}};
})();

// Home is an overview of the same routine, history and recovery estimates.
let rxHomeRecoveryPage=1;
const homeIcon=(kind)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+({
 play:'m8 5 12 7-12 7z',chevron:'m9 6 6 6-6 6',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
 check:'m5 12 4 4L19 6',rest:'M6 12h12',circle:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z',wave:'M2 12h4l3-7 4 14 3-7h6'
 }[kind]||'')+'"/></svg>';
const homeTone=p=>p>=85?'ready':p>=50?'partial':'rest';
function homeRecoveryRing(avg){
 const tone=avg==null?'unknown':homeTone(avg);
 const length=2*Math.PI*45,portion=length*(avg??0)/100;
 return '<div class="setvu-home-ring '+tone+'" role="img" aria-label="'+(avg==null?'No recovery data':avg+' percent estimated recovery')+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring-track" cx="50" cy="50" r="45"/>'+(avg>0?'<circle class="ring-fill" cx="50" cy="50" r="45" stroke-dasharray="'+portion+' '+length+'" transform="rotate(-90 50 50)"/>':'')+'</svg><span><b>'+(avg==null?'—':avg+'%')+'</b><small>Estimated</small></span></div>';
}
function homeWeekCard(routine,week){
 const labels={scheduled:'Scheduled workout completed',other:'Other workout completed',pending:'Scheduled workout',rest:'Rest day'};
 const completed=week.slots.reduce((n,s)=>n+s.actual.length,0);
 return '<section class="c setvu-home-week"><div class="setvu-home-card-head"><h2>This Week</h2><span>'+completed+' / '+week.planned+' workouts</span><button class="setvu-home-chevron" data-home-week aria-label="Open weekly schedule">'+homeIcon('chevron')+'</button></div>'+
 '<div class="setvu-home-days">'+week.slots.map((s,i)=>'<button type="button" data-week-day="'+i+'" class="'+s.state+(s.today?' today':'')+'" aria-label="'+rxEsc(s.date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+', '+labels[s.state])+'"><small>'+['M','T','W','T','F','S','S'][i]+'</small><i>'+homeIcon(s.state==='scheduled'||s.state==='other'?'check':s.state==='rest'?'rest':'circle')+'</i></button>').join('')+'</div></section>';
}
function homeRecoveryCard(){
 const known=rxRecovery().filter(x=>x.hasData),avg=known.length?Math.round(known.reduce((a,x)=>a+x.p,0)/known.length):null;
 const needs=known.filter(x=>x.p<85).sort((a,b)=>a.p-b.p||a.m.localeCompare(b.m)).slice(0,3);
 const page=rxHomeRecoveryPage,ring=homeRecoveryRing(avg);
 const status=avg==null?'No data':needs.length?'Needs recovery':'Estimated ready',tone=avg==null?'unknown':needs.length?homeTone(needs[0].p):'ready';
 return '<section class="c setvu-home-recovery"><div class="setvu-home-card-head"><h2>Recovery</h2><button class="setvu-home-chevron" data-rx="open|recovery" aria-label="Open recovery details">'+homeIcon('chevron')+'</button></div>'+
 '<div class="setvu-home-carousel" data-page="'+page+'"><div class="setvu-home-track">'+
 '<div class="setvu-home-slide setvu-home-overview" '+(page?'inert aria-hidden="true"':'')+'>'+ring+
 '<div id="a3d" class="rw-home-anatomy rw-recovery-view setvu-home-model" aria-label="Interactive muscle recovery"></div></div>'+
 '<div class="setvu-home-slide setvu-home-needs" '+(!page?'inert aria-hidden="true"':'')+'>'+ring+
 '<div class="setvu-home-needs-list"><h3 class="setvu-home-status '+tone+'"><i></i>'+status+'</h3>'+
 (needs.length?needs.map(x=>'<button class="setvu-home-muscle" data-rx="muscle|'+rxEsc(x.m)+'"><span><b>'+rxEsc(x.m)+'</b><i class="setvu-home-meter '+homeTone(x.p)+'" aria-hidden="true"><em style="width:'+x.p+'%"></em></i></span><strong>'+x.p+'%</strong></button>').join(''):
 '<p>'+ (known.length?'No groups currently below the estimated recovery threshold.':'No training recorded yet.')+'</p>')+'</div></div></div></div>'+
 '<div class="setvu-home-pages" role="group" aria-label="Recovery views">'+[0,1].map(i=>'<button type="button" data-home-recovery-page="'+i+'" aria-label="'+(i?'Needs recovery':'Recovery overview')+'" aria-pressed="'+(page===i)+'"><i></i></button>').join('')+'</div>'+
 '<p class="setvu-home-estimate-note">Recovery is estimated from logged training.</p><div id="rw-home-recovery-selection" class="rw-recovery-selection" hidden></div></section>';
}
rxHomeCompact=function(){
 const now=new Date(),routine=rxProductRoutine(),week=RW_WEEK.build(routine,d.past||[],now),today=week.slots.find(x=>x.today),day=today?.day;
 const latest=(d.past||[]).slice().sort((a,b)=>new Date(b.date)-new Date(a.date))[0];
 const completed=today?.scheduled,record=completed?today.actual.find(w=>RW_WEEK.matches(w,routine,day)):null;
 const scheduled=!!day,weekday=week.slots.findIndex(s=>s.today),assignment=routine?.week?.[weekday];
 const rest=!!routine&&(assignment===-1||assignment===null);
 const title=d.now?d.now.name||'Workout in progress':scheduled?day.n||'Workout':rest?'Rest day':'No workout assigned';
 const sub=d.now?'Workout in progress':scheduled?(day.e||[]).length+' exercises · '+(routine?.n||'Routine'):routine?.n||'No active routine';
 // A weekday index and a routine day index can differ.
 const dayIndex=day?routine.days.indexOf(day):-1;
 const finalTarget=d.now?'continue-session':record?'workout|'+(record.id||record.date):scheduled?'product-start|'+dayIndex:'unplanned-start';
 return '<div class="rw-product-home setvu-home"><header class="rw-product-home-head"><div><h1 aria-label="SETVU">SET<span>V</span>U</h1><p>'+rxEsc(now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+'</p></div><button class="rw-product-icon" data-a="settings" aria-label="Settings">'+rxProductIcon('settings')+'</button></header>'+
 '<section class="c setvu-home-today"><div><div class="setvu-home-today-label"><span class="rw-product-eyebrow">Today’s Workout</span>'+(!d.now?'<button class="setvu-home-unplanned" data-rx="unplanned-start" aria-label="Start unplanned workout">Unplanned</button>':'')+'</div><h2>'+rxEsc(title)+'</h2><p>'+rxEsc(sub)+(completed&&!d.now?' · Completed':'')+'</p></div>'+
 (d.now||record||scheduled?'<button class="setvu-home-play" data-rx="'+rxEsc(finalTarget)+'" aria-label="'+(d.now?'Continue workout':record?'View completed workout':'Start scheduled workout')+'">'+(record||d.now?homeIcon(record&&!d.now?'check':'play'):'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M8 4.8c0-.7.8-1.1 1.4-.7l11 7.1a1 1 0 0 1 0 1.6l-11 7.1c-.6.4-1.4 0-1.4-.7z"/></svg>')+'</button>':'')+'</section>'+
 homeWeekCard(routine,week)+homeRecoveryCard()+
 '<section class="c setvu-home-last">'+
 (latest?'<button data-rx="workout|'+rxEsc(latest.id||latest.date)+'"><span class="setvu-home-session-icon">'+homeIcon('clock')+'</span><span class="setvu-home-session-copy"><small>Last Session</small><b>'+rxEsc(latest.name||'Workout')+'</b><em>'+new Set((latest.sets||[]).map(RS.key)).size+' exercises · '+(latest.sets||[]).filter(rxWorking).length+' working sets · '+rxEsc(rxFmtDate(latest.date))+'</em></span>'+homeIcon('chevron')+'</button>':
 '<span class="setvu-home-session-icon">'+homeIcon('clock')+'</span><div><small>Last Session</small><p>No completed workouts yet.</p></div>')+'</section></div>';
};
function setHomeRecoveryPage(page){
 const carousel=document.querySelector('.setvu-home-carousel');if(!carousel)return;
 rxHomeRecoveryPage=Math.max(0,Math.min(1,page));carousel.dataset.page=String(rxHomeRecoveryPage);
 carousel.querySelectorAll('.setvu-home-slide').forEach((s,i)=>{s.inert=i!==rxHomeRecoveryPage;s.setAttribute('aria-hidden',String(i!==rxHomeRecoveryPage));});
 document.querySelectorAll('[data-home-recovery-page]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.homeRecoveryPage===rxHomeRecoveryPage)));
}
let homeSwipe=null,homeSwipeClickUntil=0;
document.addEventListener('pointerdown',e=>{
 const el=e.target.closest('.setvu-home-carousel');if(!el||e.target.closest('#a3d,summary')||(e.pointerType==='mouse'&&e.button!==0))return;
 homeSwipe={id:e.pointerId,x:e.clientX,y:e.clientY,el,active:false,dx:0};
});
document.addEventListener('pointermove',e=>{
 const w=homeSwipe;if(!w||w.id!==e.pointerId)return;
 const dx=e.clientX-w.x,dy=e.clientY-w.y;
 if(!w.active){
  if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){homeSwipe=null;return;}
  if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.4)return;
  w.active=true;w.el.classList.add('is-dragging');w.el.setPointerCapture?.(e.pointerId);
 }
 w.dx=dx;const edge=(rxHomeRecoveryPage===0&&dx>0)||(rxHomeRecoveryPage===1&&dx<0);
 w.el.style.setProperty('--home-drag',(edge?dx*.16:Math.max(-w.el.clientWidth,Math.min(w.el.clientWidth,dx)))+'px');
});
function finishHomeSwipe(e,cancel=false){
 const w=homeSwipe;if(!w||w.id!==e.pointerId)return;homeSwipe=null;
 if(!w.active)return;
 w.el.classList.remove('is-dragging');w.el.style.removeProperty('--home-drag');
 homeSwipeClickUntil=performance.now()+300;
 if(!cancel&&Math.abs(w.dx)>38)setHomeRecoveryPage(rxHomeRecoveryPage+(w.dx<0?1:-1));
}
document.addEventListener('pointerup',e=>{
 finishHomeSwipe(e);
});
document.addEventListener('pointercancel',e=>finishHomeSwipe(e,true));
document.addEventListener('click',e=>{if(e.isTrusted&&performance.now()<homeSwipeClickUntil&&e.target.closest('.setvu-home-carousel')){e.preventDefault();e.stopImmediatePropagation();}},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-home-recovery-page]');if(b){e.preventDefault();setHomeRecoveryPage(+b.dataset.homeRecoveryPage);return;}
 if(e.target.closest('[data-home-week]')){
  e.preventDefault();rxSwitchSection('Training');rxScreen='';window.RepwiseRoutineBuilder.open(d.rid);
  requestAnimationFrame(()=>document.querySelector('.rw-rb-week')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}));
 }
});

// Attribute each working set once for all muscle groups in this analytics pass.
function svRecoveryInputs(context){
 if(context.recoveryInputs)return context.recoveryInputs;
 const now=Date.now(),groups=new Map();
 for(const w of d.past||[]){
  const time=Date.parse(w.date);if(!Number.isFinite(time)||time>now)continue;
  const byGroup=new Map();
  for(const s of w.sets||[]){
   if(!rxWorking(s)||s.ok===false)continue;
   const a=context.getMeta(s.ex,s.m),weights=a.meta.catalogRecord?a.weights:Array.isArray(s.muscles)&&s.muscles.length?s.muscles:a.weights;
   const base=rxStimulus(s,s.ex,a.meta,w,context),seen=new Set();
   for(const target of weights){
    const muscle=typeof target==='string'?target:target.m;if(!muscle||seen.has(muscle))continue;seen.add(muscle);
    const weight=typeof target==='string'?.45:(+target.w||.4),stimulus=base*weight;
    if(stimulus>0){if(!byGroup.has(muscle))byGroup.set(muscle,[]);
     const reps=Number(s.reps),rir=s.rir==null||s.rir===''?NaN:Number(s.rir),weightValue=rwWt(s);
     const performance=weightValue>0&&reps>0&&Number.isFinite(rir)?{value:weightValue*(1+reps/30),reps,rir}:null;
     byGroup.get(muscle).push({set:s,stimulus,performance,role:typeof target==='string'?'secondary':target.role||'secondary',weight});}
   }
  }
  for(const [muscle,entries] of byGroup){if(!groups.has(muscle))groups.set(muscle,[]);groups.get(muscle).push({w,time,entries,sets:entries,rating:w.recoveryRating,feel:w.feel,lowEnergy:w.lowEnergy});}
 }
 context.recoveryInputs=groups;return groups;
}
// Central recovery adapter. Only completed working sets contribute.
rxRecoveryForMuscle=function(muscle,context=rxAttributionContext()){
 const now=Date.now(),sessions=svRecoveryInputs(context).get(muscle)||[];
 const feedback=(d.muscleRecoveryFeedback||[]).filter(f=>f.muscle===muscle).map(f=>({...f,time:Date.parse(f.date)}));
 const result=SETVU_RECOVERY.estimate({sessions,feedback,baseHours:rxMuscleBase[muscle]||42,now});
 const parts=result.parts.sort((a,b)=>b.time-a.time),last=parts[0]?.w||null;
 const weeklySets=parts.filter(s=>now-s.time<=168*36e5).reduce((n,s)=>n+s.entries.reduce((a,e)=>a+e.weight,0),0);
 return {m:muscle,p:result.p??100,h:result.hours,remainingHours:result.hours,range:result.range,confidence:result.confidence,
  hasData:result.p!==null,last,weeklySets:Math.round(weeklySets*10)/10,stimulus:Math.round(parts.reduce((n,s)=>n+s.stimulus,0)*100)/100,
  fatigue:result.fatigue,sessions:parts.map(s=>({...s,s:s.entries.map(e=>e.set)})),
  status:result.p===null?'No data':result.p>=85?'Estimated ready':result.p>=50?'Partial recovery':'Needs rest'};
};
rxRecoveryCache=null;
rxRecoveryImpactRows=function(m,x=rxRecoveryForMuscle(m)){
 const rows=new Map();
 for(const session of x.sessions)for(const e of session.entries){
  const s=e.set,key=s.exerciseId||String(s.ex).trim().toLowerCase(),row=rows.get(key)||{name:s.ex,role:e.role,sets:0,score:0};
  row.sets++;row.score+=e.stimulus/3*Math.exp(-(Date.now()-session.time)/36e5/session.tau);
  if(e.role==='primary')row.role='primary';rows.set(key,row);
 }
 return SETVU_RECOVERY.normalize([...rows.values()]);
};
const svTone=p=>p==null?'unknown':p>=85?'ready':p>=50?'partial':'rest';
const svStatus=p=>p==null?'No data':p>=85?'Ready':p>=50?'Partial recovery':'Needs rest';
const svRange=r=>!r?'Insufficient data to estimate':r[1]===0?'No additional time estimated':'~'+r[0]+'–'+r[1]+' hours';
function svGroups(){
 return [...new Set([...M,...Object.values(window.RepwiseExerciseCatalog?.groupNames||{}),...Object.values(rxAnatomyNames)])]
  .filter(m=>m&&m!=='Cardio').sort((a,b)=>a.localeCompare(b));
}
homeWeekCard=function(routine,week){
 const logged=week.slots.reduce((n,s)=>n+s.actual.length,0);
 return '<section class="c setvu-home-week"><div class="setvu-home-card-head"><h2>This Week</h2><span aria-label="'+logged+' logged workouts, '+week.planned+' scheduled">'+logged+' / '+week.planned+' workouts</span><button class="setvu-home-chevron" data-home-week aria-label="Open weekly schedule">'+homeIcon('chevron')+'</button></div>'+
 '<div class="setvu-home-days">'+week.slots.map((s,i)=>{
  const state=s.scheduled?'scheduled':s.actual.length?'other':s.day?(s.future||s.today?'pending':'missed'):'rest';
  const label={scheduled:'Scheduled workout completed',other:'Other workout completed',pending:'Scheduled workout',missed:'Scheduled workout missed',rest:'Rest day'}[state];
  return '<button type="button" data-week-day="'+i+'" class="'+state+(s.today?' today':'')+'" aria-label="'+rxEsc(s.date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+', '+label)+'"><small>'+['M','T','W','T','F','S','S'][i]+'</small><i>'+homeIcon(state==='scheduled'||state==='other'?'check':state==='rest'?'rest':'circle')+'</i></button>';
 }).join('')+'</div></section>';
};
function svSummary(){
 const rows=rxRecovery().filter(x=>x.hasData&&x.m!=='Cardio');
 const p=rows.length?Math.round(rows.reduce((a,x)=>a+x.p,0)/rows.length):null;
 const ranges=rows.filter(x=>x.range).map(x=>x.range);
 return {rows,p,range:ranges.length?[Math.max(...ranges.map(r=>r[0])),Math.max(...ranges.map(r=>r[1]))]:null};
}
function svRing(p){
 const len=2*Math.PI*45;
 return '<div class="sv-ring '+svTone(p)+'" role="img" aria-label="'+(p==null?'No recovery data':p+' percent estimated recovery')+'"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="sv-track" cx="50" cy="50" r="45"/>'+(p>0?'<circle class="sv-fill" cx="50" cy="50" r="45" transform="rotate(-90 50 50)" stroke-dasharray="'+len*p/100+' '+len+'"/>':'')+'</svg><span><b>'+(p==null?'—':p+'%')+'</b><small>Estimated</small></span></div>';
}
function svHomeRange(r){return r&&r[1]>0?'~'+r[0]+'–'+r[1]+' h':svRange(r);}
function svMuscleRows(rows){
 return rows.map(x=>'<button class="sv-muscle-row" data-sv-muscle="'+rxEsc(x.m)+'"><i class="sv-dot '+svTone(x.p)+'"></i><b>'+rxEsc(x.m)+'</b><strong>'+x.p+'%</strong>'+homeIcon('chevron')+'</button>').join('');
}
homeRecoveryCard=function(){
 const {rows,p,range}=svSummary(),needs=rows.sort((a,b)=>a.p-b.p||a.m.localeCompare(b.m)).slice(0,3);
 return '<section class="c sv-home-recovery"><div class="sv-head"><h2>Recovery</h2><button class="sv-badge" data-rx="open|recovery">'+homeIcon('wave')+' Adaptive '+homeIcon('chevron')+'</button></div>'+
 '<div class="sv-home-anatomy-layout"><div id="a3d" class="rw-home-anatomy rw-recovery-view sv-home-model" aria-label="Interactive recovery anatomy"></div><div class="sv-home-data">'+
 '<div class="sv-home-summary">'+svRing(p)+'<div><b>Overall</b><strong>'+rxEsc(svHomeRange(range))+'</strong><small>For trained muscle groups</small></div></div>'+
 (needs.length?svMuscleRows(needs):'<p class="sv-muted">No training recorded yet.</p>')+'</div></div></section>';
};
function svWeightPreview(){
 const factor=units==='lb'?2.20462:1,logs=(d.weightLogs||[]).filter(x=>Number.isFinite(+x.value)&&+x.value>0&&Number.isFinite(Date.parse(x.date)))
  .slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 const recent=logs.filter(x=>Date.now()-Date.parse(x.date)<=7*864e5),last=logs.at(-1),first=recent[0],value=last?+last.value*factor:null,delta=last&&first&&recent.length>1?(last.value-first.value)*factor:null;
 const vals=recent.map(x=>+x.value),lo=Math.min(...vals),hi=Math.max(...vals);
 const points=vals.map((v,i)=>(4+92*i/Math.max(1,vals.length-1))+','+(28-22*(v-lo)/Math.max(.001,hi-lo))).join(' ');
 return '<section class="c sv-weight"><div class="sv-subhead"><h2>Body weight</h2><button data-rx="open|bodyweight">Last 7 days ›</button></div>'+
 '<div class="sv-weight-body"><div><b>'+(value==null?'—':value.toFixed(1)+' '+units)+'</b><small>'+(delta==null?'No change data':(delta>0?'+':'')+delta.toFixed(1)+' '+units+' in 7 days')+'</small></div>'+
 (vals.length>1?'<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-label="Body weight trend"><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>':'')+'</div></section>';
}
const svHomeBase=rxHomeCompact;
function svHomeInsight(){
 const needs=svSummary().rows.filter(x=>x.p<85).sort((a,b)=>a.p-b.p).slice(0,2);
 if(!needs.length)return '';
 return '<section class="c sv-home-insight"><div class="sv-subhead"><h2>Adaptive insights</h2><button data-rx="open|recovery">Recovery '+homeIcon('chevron')+'</button></div>'+
 needs.map(x=>'<button class="sv-insight-row" data-sv-muscle="'+rxEsc(x.m)+'"><i class="sv-dot '+svTone(x.p)+'"></i><span>'+rxEsc(x.m)+' · '+x.p+'% estimated recovery</span>'+homeIcon('chevron')+'</button>').join('')+'</section>';
}
rxHomeCompact=function(){
 const html=svHomeBase().replace(/<button class="setvu-home-unplanned"[^]*?[/]button>/,'');
 const actions=[['unplanned','Start unplanned','▷'],['log','Log workout','＋'],['weight','Update weight','↗'],['note','Add note','▤']];
 const extra=svHomeInsight()+svWeightPreview()+'<section class="c sv-actions"><h2>Quick actions</h2><div>'+actions.map(([id,label,icon])=>
  '<button data-sv-action="'+id+'"><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('')+'</div></section>';
 return html.slice(0,-6)+extra+'</div>';
};
function svRecoveryView(){
 const {p,range}=svSummary();
 return '<div class="rw-page-head"><button class="rw-back" data-rx="back" aria-label="Back">‹</button><h1>Recovery</h1></div>'+
 '<section class="c sv-recovery-summary">'+svRing(p)+'<div><b>Overall estimated recovery</b><strong>'+rxEsc(svRange(range))+'</strong><small>For trained muscle groups</small></div></section>'+
 '<section class="c rw-recovery-anatomy sv-anatomy"><div id="a3d" class="rw-recovery-view" aria-label="Interactive muscle recovery"></div>'+rxRecoveryLegend()+'</section>'+
 '<section class="c sv-recovery-list"><details class="sv-muscle-picker"><summary>Muscle groups</summary><div class="sv-list-tools"><input type="search" data-sv-search placeholder="Search muscles" aria-label="Search muscle groups"><select data-sv-sort aria-label="Sort muscle groups"><option value="recovery">Lowest recovery</option><option value="name">Name</option></select></div><div class="sv-group-list">'+svGroupRows()+'</div></details></section>'+
 '<section class="c sv-recovery-list"><button class="sv-history-row" data-rx="open|recovery-history"><span>'+homeIcon('clock')+'<b>Recovery history &amp; feedback</b></span>'+homeIcon('chevron')+'</button>'+
 '<details class="sv-method"><summary>How estimates work</summary><p>Logged working sets, exercise involvement, effort and elapsed time inform a training-load estimate. Feedback gradually adjusts the baseline. Estimates are informational, not medical measurements or guarantees that training is safe.</p></details></section>';
}
function svGroupRows(query='',sort='recovery'){
 const context=rxAttributionContext();
 const groups=[...new Set([...Object.values(rxAnatomyNames),...svSummary().rows.map(x=>x.m)])].map(m=>rxRecoveryForMuscle(m,context))
  .filter(x=>x.m.toLowerCase().includes(query.trim().toLowerCase()))
  .sort((a,b)=>sort==='name'?a.m.localeCompare(b.m):(a.hasData?a.p:Infinity)-(b.hasData?b.p:Infinity)||a.m.localeCompare(b.m));
 return groups.length?groups.map(x=>'<button class="sv-group-row" data-sv-pick="'+rxEsc(x.m)+'"><i class="sv-dot '+svTone(x.hasData?x.p:null)+'"></i><span><b>'+rxEsc(x.m)+'</b><small>'+rxEsc(svRange(x.range))+'</small></span><strong>'+(x.hasData?x.p+'%':'—')+'</strong>'+homeIcon('chevron')+'</button>').join(''):'<p class="sv-muted">No matching muscle groups.</p>';
}
rxRecoveryView=svRecoveryView;
let svLastTones='';
function svRefreshVisible(){
 if(document.hidden||svDialog?.open||!['dashboard','recovery'].includes(rxScreen))return;
 const tones=rxRecovery().map(x=>x.m+':'+(x.hasData?svTone(x.p):'unknown')).join('|');
 if(rxScreen==='dashboard'){
  const old=document.querySelector('.sv-home-recovery');if(!old||old.contains(document.activeElement))return;
  const box=document.createElement('div');box.innerHTML=homeRecoveryCard();const next=box.firstElementChild;
  if(next&&old.outerHTML!==next.outerHTML){const model=old.querySelector('#a3d');if(model)next.querySelector('#a3d')?.replaceWith(model);old.replaceWith(next);if(model)A3D.refreshColors('a3d');}
 }else{
  const box=document.createElement('div');box.innerHTML=svRecoveryView();
  for(const selector of ['.sv-recovery-summary','.sv-recovery-list']){
   const current=[...document.querySelectorAll('#v '+selector)],next=[...box.querySelectorAll(selector)];
   current.forEach((el,i)=>{if(next[i]&&!el.contains(document.activeElement)&&!el.querySelector('details[open]')&&el.outerHTML!==next[i].outerHTML)el.replaceWith(next[i]);});
  }
  if(tones!==svLastTones)A3D.refreshColors('a3d');
 }
 svLastTones=tones;
}
setInterval(svRefreshVisible,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)svRefreshVisible();});
function svRecoveryHistory(){
 const context=rxAttributionContext(),inputs=svRecoveryInputs(context),all=[...inputs.values()].flat();
 const dates=[...new Set(all.map(s=>RW_WEEK.dateKey(s.time)))].sort().slice(-8);
 const points=dates.map(date=>{
  const end=Math.min(Date.now(),new Date(date+'T23:59:59.999').getTime()),values=[];
  for(const [muscle,sessions] of inputs){
   const result=SETVU_RECOVERY.estimate({sessions:sessions.filter(s=>s.time<=end),feedback:(d.muscleRecoveryFeedback||[]).filter(f=>f.muscle===muscle).map(f=>({...f,time:Date.parse(f.date)})),baseHours:rxMuscleBase[muscle]||42,now:end});
   if(result.p!==null)values.push(result.p);
  }
  return {date,v:values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):null};
 }).filter(p=>p.v!==null);
 return rwHeader('Recovery history')+'<section class="c sv-recovery-list"><h2>Estimated recovery trend</h2><p class="sv-muted">End-of-day estimates for trained groups on recorded training dates.</p>'+
 (points.length>1?rxChart(points,'Estimated recovery','%'):'<p class="sv-muted">More training dates are needed for a trend.</p>')+'</section>'+
 '<section class="c sv-recovery-list"><h2>Feedback history</h2>'+
 ((d.muscleRecoveryFeedback||[]).length?(d.muscleRecoveryFeedback||[]).slice().sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).map(f=>'<button class="sv-history-row" data-sv-muscle="'+rxEsc(f.muscle)+'"><b>'+rxEsc(f.muscle)+'</b><span>'+rxEsc(f.feeling)+' · '+rxEsc(rxFmtDate(f.date))+'</span></button>').join(''):'<p class="sv-muted">Optional muscle feedback will appear here.</p>')+
 (d.musclePainReports||[]).slice().reverse().map(r=>'<button class="sv-history-row" data-sv-muscle="'+rxEsc(r.muscle)+'"><b>'+rxEsc(r.muscle)+'</b><span>'+(r.kind==='injury'?'Possible injury':'Pain')+' · '+(r.active?'Active':'Resolved')+' · '+rxEsc(rxFmtDate(r.date))+'</span></button>').join('')+
 '<p class="sv-muted">These estimates are informational and do not measure physiological recovery.</p></section>';
}
function svMuscleBalance(){
 const rows=rxTrainingDistribution('30'),max=rows[0]?.stimulus||1;
 return rwHeader('Muscle balance')+'<section class="c sv-recovery-list"><h2>Training distribution</h2><p class="sv-muted">Last 30 days · estimated involvement from working sets.</p>'+
 (rows.length?rows.map(r=>'<div class="sv-balance-row"><b>'+rxEsc(r.name)+'</b><span>'+r.sessions+' sessions</span><i class="sv-meter"><em style="width:'+Math.round(r.stimulus/max*100)+'%"></em></i></div>').join(''):'<p class="sv-muted">No mapped training in this period.</p>')+
 '<button class="sv-history-row" data-rx="open|recovery"><b>Open Recovery</b>'+homeIcon('chevron')+'</button></section>';
}
let svSelected=null,svDialog=null,svNeedsRefresh=false,svPendingGroup=null,svCompact=null,svFeedbackNotice=null;
function svPainActive(m){return (d.musclePainReports||[]).findLast(r=>r.muscle===m&&r.active);}
function svPainContent(m){
 const report=svPainActive(m);
 return report?'<div class="sv-pain-warning" role="status"><b>'+ (report.kind==='injury'?'Possible injury reported':'Pain reported')+'</b><p>Stop painful activity and seek guidance from a qualified healthcare professional. Recovery estimates cannot determine whether an injured muscle is safe to train.</p><button data-sv-pain-clear>Mark report resolved</button></div>':
 '<button class="sv-pain" data-sv-pain>Report pain or an injury</button><div class="sv-pain-warning" hidden><p>Pain and injury are recorded separately from soreness and do not improve recovery estimates.</p><button data-sv-pain-kind="pain">Report pain</button><button data-sv-pain-kind="injury">Report possible injury</button><button data-sv-pain-cancel>Cancel</button></div>';
}
function svPersist(){
 try{localStorage.setItem('wl',JSON.stringify(d));save();rxRecoveryCache=null;return true;}catch{return false;}
}
function svSheetContent(m){
 const x=rxRecoveryForMuscle(m),rows=rxRecoveryImpactRows(m,x),last=x.last,elapsed=last?Math.max(0,(Date.now()-Date.parse(last.date))/36e5):0;
 const feel=(d.muscleRecoveryFeedback||[]).filter(f=>f.muscle===m).at(-1);
 return '<div class="sv-sheet-head"><div><h2>'+rxEsc(m)+'</h2><small>Muscle recovery</small></div><button data-sv-close aria-label="Close recovery details">×</button></div>'+
 (svPainActive(m)?'<p class="sv-pain-alert" role="status">Pain or injury reported. Do not use this estimate to decide whether training is safe.</p>':'')+
 '<div class="sv-sheet-summary">'+svRing(x.hasData?x.p:null)+'<div><span class="sv-status '+svTone(x.hasData?x.p:null)+'">'+svStatus(x.hasData?x.p:null)+'</span><small>Estimated time remaining</small><strong>'+rxEsc(svRange(x.range))+'</strong><small>'+rxEsc(x.confidence==='Learning'?'Learning from your training':x.confidence)+' · '+(x.hasData?'Based on logged training':'No attributed sets')+'</small></div></div>'+
 '<div class="sv-facts"><div><small>Last trained</small><b>'+(last?rxEsc(rxFmtDate(last.date)):'No data')+'</b><small>'+(last?svElapsed(elapsed):'')+'</small></div>'+
 '<div><small>Recorded working sets</small><b>'+x.sessions.reduce((n,s)=>n+s.entries.length,0)+'</b></div></div>'+
 '<h3>Exercise contribution</h3><p class="sv-muted">Share of current estimated training impact on '+rxEsc(m.toLowerCase())+'.</p>'+
 (rows.length?rows.map(r=>'<button class="sv-impact-row" data-sv-exercise="'+rxEsc(r.name)+'"><span><b>'+rxEsc(r.name)+'</b><small>'+(r.role==='primary'?'Primary':'Secondary')+' · '+r.sets+' working sets</small><i class="sv-meter"><em style="width:'+r.percent+'%"></em></i></span><strong>'+r.percent+'%</strong></button>').join('')+
 '<div class="sv-total">Total contribution <b>100%</b></div>':'<p class="sv-muted">No attributable working sets to compare.</p>')+
 '<h3>How does your '+rxEsc(m.toLowerCase())+' feel?</h3><div class="sv-feelings">'+[['fresh','Fresh'],['slightly','Slightly sore'],['very','Very sore']].map(([id,label])=>
 '<button data-sv-feel="'+id+'" aria-pressed="'+(feel?.feeling===id)+'">'+label+'</button>').join('')+'</div>'+
 (svFeedbackNotice===m?'<p class="sv-feedback-saved" role="status">✓ Feedback saved. This can inform future estimates.</p>':feel?'<p class="sv-muted">Last feedback '+rxEsc(rxFmtDate(feel.date))+'</p>':'')+
 svPainContent(m)+
 '<p class="sv-muted">Estimates are informational and cannot measure recovery or guarantee safe training.</p>';
}
function svElapsed(hours){
 if(hours<1)return 'Less than an hour ago';
 const n=Math.floor(hours<24?hours:hours/24),unit=hours<24?'hour':'day';
 return n+' '+unit+(n===1?'':'s')+' ago';
}
function svSelectMuscle(group){
 if(!group||!rxAnatomyNames[group]){svSelected=null;svFeedbackNotice=null;svRemoveCompact();return;}
 const m=rxAnatomyName(group);
 if(svSelected!==m)svFeedbackNotice=null;
 svSelected=m;
}
function svRemoveCompact(){
 if(!svCompact)return;
 const old=svCompact;svCompact=null;old.classList.add('is-closing');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)old.remove();
 else setTimeout(()=>old.remove(),220);
}
function svMuscleSettled(group){
 if(rxScreen!=='recovery'||!group||!rxAnatomyNames[group]||svSelected!==rxAnatomyName(group))return;
 svPresentSummary(svSelected);
}
function svPresentSummary(m){
 const x=rxRecoveryForMuscle(m),p=x.hasData?x.p:null;
 if(!svCompact){
  svCompact=document.createElement('aside');svCompact.className='sv-compact';svCompact.setAttribute('aria-label','Selected muscle summary');
  document.body.append(svCompact);
 }
 svCompact.innerHTML='<div class="sv-compact-handle" aria-hidden="true"></div><button class="sv-compact-main" data-sv-details><span><b>'+rxEsc(m)+'</b><small>'+(svPainActive(m)?'Pain or injury reported': '<i class="sv-dot '+svTone(p)+'"></i>'+(p==null?'No training recorded':p+'% estimated · '+svStatus(p)))+'</small></span><span><small>Estimated time remaining</small><b>'+rxEsc(svRange(x.range))+'</b></span>'+homeIcon('chevron')+'</button><button class="sv-compact-close" data-sv-reset aria-label="Dismiss summary and reset anatomy">×</button>';
 svCompact.classList.remove('is-changing');
 svBindCompactDrag(svCompact,()=>svOpenSheet(m),()=>A3D.selectGroup('a3d',null));
}
function svBindCompactDrag(el,up,down){
 // Delegate a single gesture listener per element even when the summary changes.
 if(el._svDragBound)return;el._svDragBound=true;
 el.addEventListener('touchstart',e=>{el._svStart=[e.touches[0].clientX,e.touches[0].clientY];},{passive:true});
 el.addEventListener('touchend',e=>{if(!el._svStart)return;const [sx,sy]=el._svStart,t=e.changedTouches[0],dy=t.clientY-sy;el._svStart=null;if(Math.abs(dy)>38&&Math.abs(dy)>Math.abs(t.clientX-sx)){if(dy<0)svOpenSheet(svSelected);else A3D.selectGroup('a3d',null);}},{passive:true});
}
function svOpenSheet(m){
 if(!svGroups().includes(m)&&!svSummary().rows.some(x=>x.m===m))return;
 const same=svSelected===m;
 svSelected=m;
 if(svDialog?.open){const scroll=svDialog.querySelector('.sv-sheet-scroll'),top=scroll.scrollTop,focus=document.activeElement?.dataset.svFeel;scroll.innerHTML=svSheetContent(m);scroll.scrollTop=same?top:0;if(same&&focus)scroll.querySelector('[data-sv-feel="'+focus+'"]')?.focus({preventScroll:true});return;}
 const dialog=document.createElement('dialog');dialog.className='sv-sheet';dialog.setAttribute('aria-label','Muscle recovery details');
 dialog.classList.add('is-expanded');
 dialog.innerHTML='<div class="sv-sheet-handle"><button data-sv-expand aria-label="Collapse recovery details" aria-expanded="true"><i></i></button></div><div class="sv-sheet-scroll">'+svSheetContent(m)+'</div>';
 document.body.append(dialog);svDialog=dialog;
 let start=null,dragged=false,height=0,expanded=false;const handle=dialog.querySelector('[data-sv-expand]');
 handle.onclick=()=>{if(!dragged)svCloseSheet();dragged=false;};
 handle.addEventListener('pointerdown',e=>{start=e.clientY;height=dialog.getBoundingClientRect().height;expanded=dialog.classList.contains('is-expanded');dragged=false;handle.setPointerCapture(e.pointerId);});
 handle.addEventListener('pointermove',e=>{if(start==null)return;const dy=e.clientY-start;if(Math.abs(dy)<5&&!dragged)return;
  dragged=true;dialog.classList.add('is-dragging');const max=window.innerHeight*.90;
  dialog.style.height=Math.min(max,height)+'px';
  dialog.style.transform=dy>0?'translateY('+dy+'px)':'';
 });
 const settle=e=>{if(start==null)return;const dy=e.clientY-start;start=null;dialog.classList.remove('is-dragging');dialog.style.height='';dialog.style.transform='';
  if(!dragged||e.type==='pointercancel')return;
  if(dy>35)svCloseSheet();
 };
 handle.addEventListener('pointerup',settle);handle.addEventListener('pointercancel',settle);
 const scroll=dialog.querySelector('.sv-sheet-scroll');let touch=null;
 scroll.addEventListener('touchstart',e=>{touch=scroll.scrollTop<=0?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
 scroll.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dy=t.clientY-touch[1];if(dy>75&&dy>Math.abs(t.clientX-touch[0])&&scroll.scrollTop<=0)svCloseSheet();touch=null;},{passive:true});
 dialog.addEventListener('click',e=>{if(e.target===dialog)svCloseSheet();});
 dialog.addEventListener('cancel',e=>{e.preventDefault();svCloseSheet();});
 dialog.addEventListener('close',()=>{dialog.remove();svDialog=null;if(svNeedsRefresh){svNeedsRefresh=false;A3D.refreshColors('a3d');if(svCompact)svMuscleSettled(Object.keys(rxAnatomyNames).find(g=>rxAnatomyNames[g]===svSelected));}},{once:true});
 RW_MODAL_SCROLL.open(dialog);dialog.tabIndex=-1;dialog.focus({preventScroll:true});
}
function svCloseSheet(){
 const dialog=svDialog;if(!dialog?.open||dialog.classList.contains('is-closing'))return;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return;}
 dialog.classList.add('is-closing');setTimeout(()=>{if(dialog.open)dialog.close();},230);
}
function svGoRecovery(m){
 const group=Object.keys(rxAnatomyNames).find(g=>g===m.toLowerCase().replaceAll(' ','_')&&rxAnatomyNames[g]===m)||Object.keys(rxAnatomyNames).find(g=>rxAnatomyNames[g]===m)||null;
 if(rxScreen!=='recovery'){svPendingGroup=group;rxNavigate('recovery');}
 else if(group)A3D.selectGroup('a3d',group);
 if(!group&&(svGroups().includes(m)||svSummary().rows.some(x=>x.m===m))){A3D.selectGroup('a3d',null);svSelected=m;svPresentSummary(m);}
}
document.addEventListener('input',e=>{if(e.target.matches('[data-sv-search]')){const root=e.target.closest('.sv-muscle-picker');root.querySelector('.sv-group-list').innerHTML=svGroupRows(e.target.value,root.querySelector('[data-sv-sort]').value);}});
document.addEventListener('change',e=>{if(e.target.matches('[data-sv-sort]')){const root=e.target.closest('.sv-muscle-picker');root.querySelector('.sv-group-list').innerHTML=svGroupRows(root.querySelector('[data-sv-search]').value,e.target.value);}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sv-muscle],[data-sv-pick],[data-sv-details],[data-sv-reset],[data-sv-close],[data-sv-feel],[data-sv-pain],[data-sv-pain-kind],[data-sv-pain-cancel],[data-sv-pain-clear],[data-sv-action],[data-sv-exercise]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(b.hasAttribute('data-sv-pick')){svGoRecovery(b.dataset.svPick);return;}
 if(b.hasAttribute('data-sv-details')){if(svSelected)svOpenSheet(svSelected);return;}
 if(b.hasAttribute('data-sv-reset')){A3D.selectGroup('a3d',null);return;}
 if(b.hasAttribute('data-sv-muscle')){svGoRecovery(b.dataset.svMuscle);return;}
 if(b.hasAttribute('data-sv-close')){svCloseSheet();return;}
 if(b.hasAttribute('data-sv-exercise')){const name=b.dataset.svExercise;svDialog?.close();rxNavigate('exercise-detail');rxSelectedExercise=name;draw();return;}
 if(b.hasAttribute('data-sv-feel')){
  const feeling=b.dataset.svFeel,date=new Date().toISOString(),day=RW_WEEK.dateKey(new Date());
  const previous=d.muscleRecoveryFeedback;
  d.muscleRecoveryFeedback=(Array.isArray(previous)?previous:[]).filter(f=>!(f.muscle===svSelected&&RW_WEEK.dateKey(f.date)===day));
  d.muscleRecoveryFeedback.push({muscle:svSelected,feeling,date});
  if(!svPersist()){d.muscleRecoveryFeedback=previous;window.REPWISE_TOAST?.('Feedback could not be saved on this device.','warning');return;}
  svFeedbackNotice=svSelected;svNeedsRefresh=true;svOpenSheet(svSelected);return;
 }
 if(b.hasAttribute('data-sv-pain')){b.nextElementSibling.hidden=false;b.hidden=true;return;}
 if(b.hasAttribute('data-sv-pain-cancel')){b.parentElement.hidden=true;b.parentElement.previousElementSibling.hidden=false;return;}
 if(b.hasAttribute('data-sv-pain-kind')||b.hasAttribute('data-sv-pain-clear')){
  const old=d.musclePainReports;
  d.musclePainReports=(Array.isArray(old)?old:[]).map(r=>r.muscle===svSelected&&r.active?{...r,active:false,resolvedAt:new Date().toISOString()}:r);
  if(b.dataset.svPainKind)d.musclePainReports.push({muscle:svSelected,kind:b.dataset.svPainKind,date:new Date().toISOString(),active:true});
  if(!svPersist()){d.musclePainReports=old;window.REPWISE_TOAST?.('Report could not be saved on this device.','warning');return;}
  svOpenSheet(svSelected);return;
 }
 const action=b.dataset.svAction;
 if(action==='unplanned')rxStartStandalone();
 if(action==='weight'){rxNavigate('bodyweight');requestAnimationFrame(()=>$('rx-weight')?.focus());}
 if(action==='note'){rxNoteEditing='new';rxNoteDraft='';rxNavigate('training-notes');}
 if(action==='log')svOpenLog();
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-rx^="muscle|"],[data-rx="open|recovery"],[data-rx="open|muscle-analytics"]');if(!b)return;
 const raw=b.dataset.rx;
 if(raw==='open|recovery'||raw==='open|muscle-analytics'){svPendingGroup=null;if(raw==='open|muscle-analytics'){e.preventDefault();e.stopImmediatePropagation();rxNavigate('recovery');}return;}
 const m=raw.slice(7);if(!svGroups().includes(m))return;
 e.preventDefault();e.stopImmediatePropagation();svGoRecovery(m);
},true);
document.addEventListener('repwise-muscle-repeat',e=>{
 if(e.detail?.mode!=='recovery'||!rxAnatomyNames[e.detail.group])return;
 e.stopImmediatePropagation();svGoRecovery(rxAnatomyName(e.detail.group));
},true);
const svInsightsBase=rxUnifiedView;
rxUnifiedView=function(){
 return svInsightsBase().replace('data-rx="open|muscle-analytics"','data-rx="open|recovery"').replace('>Muscle analytics<','>Recovery<')+
 '<div class="rw-product-insight-links">'+[['muscle-balance','Muscle balance'],['recovery-history','Recovery history & feedback']].map(([id,label])=>'<button class="c rw-product-insight-link" data-rx="open|'+id+'"><span class="rw-product-link-icon">'+rxProductIcon('muscle')+'</span><b>'+label+'</b><span>'+rxProductIcon('chevron')+'</span></button>').join('')+'</div>';
};
function svOpenLog(){
 const dialog=document.createElement('dialog');dialog.className='sv-log-dialog';
 const today=RW_WEEK.dateKey(new Date());
 dialog.innerHTML='<form><div class="sv-sheet-head"><h2>Log workout</h2><button type="button" data-log-close aria-label="Close">×</button></div>'+
 '<label>Workout name<input name="name" required maxlength="100"></label>'+
 '<label>Date<input name="date" type="date" value="'+today+'" max="'+today+'" required></label>'+
 '<p class="sv-muted">Add completed strength sets from a previous workout.</p><div class="sv-log-sets"></div>'+
 '<button type="button" data-log-add>Add set</button><datalist id="sv-exercise-options">'+rxCatalog.filter(x=>RA.isStrength({ex:x.n,activityType:x.activityType})).map(x=>'<option value="'+rxEsc(x.n)+'"></option>').join('')+'</datalist>'+
 '<label>Session notes<textarea name="notes" rows="2"></textarea></label><p class="sv-log-error" role="status"></p><button class="go" type="submit">Save workout</button></form>';
 const sets=dialog.querySelector('.sv-log-sets');
 const add=()=>{const row=document.createElement('div');row.className='sv-log-set';row.innerHTML='<label>Exercise<input name="exercise" list="sv-exercise-options" required></label>'+
 '<div><label>Weight ('+units+')<input name="weight" type="number" min="0" step="any" inputmode="decimal"></label>'+
 '<label>Reps<input name="reps" type="number" min="1" step="1" inputmode="numeric" required></label>'+
 '<label>RIR<select name="rir">'+[0,1,2,3,4,5].map(n=>'<option '+(n===2?'selected':'')+'>'+n+'</option>').join('')+'</select></label></div>'+
 '<button type="button" data-log-remove>Remove set</button>';sets.append(row);};
 add();document.body.append(dialog);
 dialog.querySelector('[data-log-close]').onclick=()=>dialog.close();dialog.querySelector('[data-log-add]').onclick=add;
 sets.addEventListener('click',e=>{if(e.target.closest('[data-log-remove]')&&sets.children.length>1)e.target.closest('.sv-log-set').remove();});
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault();const f=e.currentTarget,err=dialog.querySelector('.sv-log-error'),records=[];
  for(const row of sets.children){
   const name=row.querySelector('[name=exercise]').value.trim(),meta=rxMeta(name);
   if(!rxCatalog.some(x=>x.n===name)||!RA.isStrength({ex:name,activityType:meta.activityType})){err.textContent='Choose a strength exercise from the library for each set.';return;}
   records.push({id:'set-'+Date.now()+'-'+records.length,ex:name,m:meta.group,exerciseId:meta.id||null,wt:+row.querySelector('[name=weight]').value||0,
    reps:+row.querySelector('[name=reps]').value,rir:+row.querySelector('[name=rir]').value,unit:units,w:false,warmup:false,
    primaryMuscles:meta.primary,secondaryMuscles:meta.secondary||[],muscles:rxWeights(meta)});
  }
  const date=f.elements.date.value===today?new Date():new Date(f.elements.date.value+'T12:00:00');if(!Number.isFinite(date.getTime())||f.elements.date.value>today){err.textContent='Choose a valid date through today.';return;}
  const id=rxNewWorkoutId();d.past.push({id,name:f.elements.name.value.trim()||'Workout',date:date.toISOString(),sets:records,notes:f.elements.notes.value,feel:'',recoveryRating:null});
  if(!svPersist()){d.past.pop();err.textContent='Workout could not be saved on this device. Your history is unchanged.';return;}
  dialog.close();rxOpenWorkout(id);
 };
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});RW_MODAL_SCROLL.open(dialog);
}

const svBodyweightBase=rxBodyweightView;
rxBodyweightView=function(){
 return '<div class="sv-bodyweight">'+svBodyweightBase().replace(/(<button[^>]+data-rx="delete-weight\|([^"]+)"[^>]*>)/g,(_,button,id)=>'<button class="rw-secondary-action" data-sv-weight-edit="'+id+'">Edit</button>'+button)+'</div>';
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-sv-weight-edit]');if(!b)return;
 e.preventDefault();e.stopImmediatePropagation();
 const row=(d.weightLogs||[]).find(x=>String(x.id)===b.dataset.svWeightEdit);if(!row)return;
 const dialog=document.createElement('dialog');dialog.className='sv-log-dialog';dialog.setAttribute('aria-label','Edit weigh-in');
 const factor=units==='lb'?2.20462:1;
 dialog.innerHTML='<form><h2>Edit weigh-in</h2><label>Weight ('+units+')<input name="weight" type="number" min="0.1" step="0.1" required value="'+(+row.value*factor).toFixed(1)+'"></label><label>Date<input name="date" type="date" required value="'+rxEsc(RW_WEEK.dateKey(row.date))+'"></label><p class="sv-log-error" role="alert"></p><button class="go" type="submit">Save changes</button><button type="button" data-weight-cancel>Cancel</button></form>';
 document.body.append(dialog);
 dialog.querySelector('[data-weight-cancel]').onclick=()=>dialog.close();
 dialog.querySelector('form').onsubmit=ev=>{
  ev.preventDefault();const f=ev.currentTarget,v=+f.elements.weight.value,date=f.elements.date.value;
  if(!(v>0)||!date)return;
  const old={...row};row.value=v/factor;row.date=date;
  if(!svPersist()){Object.assign(row,old);dialog.querySelector('[role=alert]').textContent='Could not save this weigh-in on this device.';return;}
  d.weightLogs.sort((a,b)=>new Date(a.date)-new Date(b.date));dialog.close();const top=$('v').scrollTop;draw();$('v').scrollTop=top;
 };
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});RW_MODAL_SCROLL.open(dialog);
},true);
// Suggestions are local and opt-in. Keep form values when muscle chips redraw.
const svCreateBase=rxCreateForm;
const svExistingAliases=window.RepwiseExerciseAliases||{};
window.RepwiseExerciseAliases=Object.fromEntries(rxCatalog.map(x=>[x.n,[...new Set([...(svExistingAliases[x.n]||[]),...SETVU_MATCH.aliases(x.n)])]]));
rxPickerResults=function(){
 const q=(rxSearchTerm||'').trim().toLowerCase();
 const items=window.RW_EQUIPMENT_PRIORITIZE(rxCatalog.filter(x=>!q||[x.n,x.group,x.equipment,x.movementFamily,...(x.primary||[]),...(window.RepwiseExerciseAliases[x.n]||[])].join(' ').toLowerCase().includes(q))).slice(0,80);
 return items.map(x=>'<button class="rw-list-row" data-rx="choose-exercise|'+rxEsc(x.n)+'"><span><b>'+rxEsc(x.n)+'</b><small>'+rxEsc(x.group)+'</small></span><span>+</span></button>').join('')||'<p class="m">No matches.</p>';
};
rxCreateForm=function(){
 const equipment=[...new Set(['Barbell','Dumbbell','Machine','Cable','Bodyweight','Bands','Other',...rxCatalog.map(x=>x.equipment).filter(x=>x&&x!=='Unspecified')])];
 return svCreateBase().replace('<label class="rw-field">Activity type','<div class="sv-match" aria-live="polite"></div><label class="rw-field">Activity type')
  .replace(/<select id="rx-new-equip">.*?<\/select>/,'<select id="rx-new-equip"><option value="">Choose equipment</option>'+equipment.map(x=>'<option>'+rxEsc(x)+'</option>').join('')+'</select>');
};
let svMatchChoice=null;
function svMatchRender(){
 const root=document.querySelector('.sv-match'),name=$('rx-new-name')?.value||'';
 if(!root)return;
 const matches=SETVU_MATCH.suggest(name,rxCatalog);
 const selected=matches.find(x=>x.record.n===svMatchChoice);
 if(!selected)svMatchChoice=null;
 if(!matches.length){root.innerHTML='';return;}
 if(!selected){
  root.innerHTML='<small>Possible library matches</small>'+matches.map((x,i)=>'<button type="button" data-sv-match-choice="'+i+'">'+rxEsc(x.record.n)+' · '+rxEsc(x.record.equipment||'Other')+'</button>').join('');
  return;
 }
 const r=selected.record,primary=r.primary||[],secondary=(r.secondary||[]).map(x=>typeof x==='string'?x:x.m);
 const fields=[
  ['equipment','Equipment',r.equipment||'Other',!!$('rx-new-equip')?.value],
  ['type','Activity type',RA.classify(r),false],
  ['primary','Primary muscles',primary.join(', '),rxSelectedPrimary.length>0],
  ['secondary','Secondary muscles',secondary.join(', '),rxSelectedSecondary.length>0]
 ].filter(x=>x[2]);
 root.innerHTML='<div class="sv-match-review"><b>'+rxEsc(r.n)+'</b><small>Choose which suggested fields to apply. Existing selections stay unchanged unless you opt in.</small>'+
 fields.map(([key,label,value,conflict])=>'<label><input type="checkbox" data-sv-match-field="'+key+'" '+(!conflict&&key!=='type'?'checked':'')+'><span>'+rxEsc(label)+': '+rxEsc(value)+(conflict?' · Existing value':'')+'</span></label>').join('')+
 '<button type="button" data-sv-match-apply>Apply selected fields</button><button type="button" data-sv-match-use>Use library exercise</button><button type="button" data-sv-match-back>Back to matches</button></div>';
}
document.addEventListener('input',e=>{if(e.target.id==='rx-new-name'){svMatchChoice=null;svMatchRender();}});
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-sv-match-choice],[data-sv-match-apply],[data-sv-match-use],[data-sv-match-back]');
 if(action){
  e.preventDefault();e.stopImmediatePropagation();
  const matches=SETVU_MATCH.suggest($('rx-new-name')?.value,rxCatalog),r=matches.find(x=>x.record.n===svMatchChoice)?.record;
  if(action.hasAttribute('data-sv-match-choice'))svMatchChoice=matches[+action.dataset.svMatchChoice]?.record.n||null;
  else if(action.hasAttribute('data-sv-match-back'))svMatchChoice=null;
  else if(action.hasAttribute('data-sv-match-use')&&r){
   svMatchChoice=null;
   if(rxSearchContext==='library'){rxCreateOpen=false;rxSelectedExercise=r.n;rxNavigate('exercise-detail');}
   else rxAddExerciseToContext(r.n);
   return;
  }
  else if(action.hasAttribute('data-sv-match-apply')&&r){
   const fields=new Set([...document.querySelectorAll('[data-sv-match-field]:checked')].map(x=>x.dataset.svMatchField));
   if(fields.has('equipment')&&[...$('rx-new-equip').options].some(o=>o.value===r.equipment))$('rx-new-equip').value=r.equipment;
   if(fields.has('type'))$('rx-new-type').value=RA.classify(r);
   if(fields.has('primary'))rxSelectedPrimary=[...(r.primary||[])];
   if(fields.has('secondary'))rxSelectedSecondary=(r.secondary||[]).map(x=>typeof x==='string'?x:x.m);
   rxSelectedSecondary=rxSelectedSecondary.filter(x=>!rxSelectedPrimary.includes(x));
   document.querySelectorAll('.rx-create-form [data-rx^="select-primary|"],.rx-create-form [data-rx^="select-secondary|"]').forEach(b=>{
    const [kind,m]=b.dataset.rx.split('|');b.classList.toggle('on',(kind==='select-primary'?rxSelectedPrimary:rxSelectedSecondary).includes(m));
   });
   document.querySelector('.sv-match').innerHTML='<small role="status">Suggested fields applied.</small>';return;
  }
  svMatchRender();return;
 }
 const b=e.target.closest('[data-rx]');if(!b)return;
 if(b.dataset.rx.startsWith('create-open|')){svMatchChoice=null;queueMicrotask(svMatchRender);return;}
 if(!b.dataset.rx.startsWith('select-primary|')&&!b.dataset.rx.startsWith('select-secondary|'))return;
 const values=['rx-new-name','rx-new-type','rx-new-equip','rx-new-description'].map(id=>[id,$(id)?.value]);
 queueMicrotask(()=>{for(const [id,value] of values)if($(id)&&value!=null)$(id).value=value;svMatchRender();});
},true);
if(d.pendingCompletion)rxScreen='completion';
save();
draw();
})();

document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='rx-routine-name'){e.preventDefault();document.querySelector('[data-rx="routine-create-save"]')?.click();}});
