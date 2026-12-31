(function(root){
'use strict';
// Count logged working sets associated with qualitative catalog tags. These are
// exposure counts, not muscle activation, percentages or recovery estimates.
function summarize({catalog,workouts=[],group,heads=[],from=-Infinity,to=Infinity}){
 const targetId=id=>id.startsWith('gastrocnemius_')?'muscle.gastrocnemius':'muscle.'+id;
 const rows=heads.map(h=>({id:h.id,targetId:targetId(h.id),shared:h.id.startsWith('gastrocnemius_'),supported:false,sets:0,sessions:0,exercises:[]}));
 const records=catalog?.records||[], byTarget=new Map(), totals=new Map();
 for(const row of rows){
  if(!byTarget.has(row.targetId))byTarget.set(row.targetId,[]);
  byTarget.get(row.targetId).push(row);
  row.supported=records.some(r=>(r.mapping?.headTargets||[]).some(t=>t.muscleId===row.targetId));
  totals.set(row.id,{sessions:new Set(),exercises:new Map()});
 }
 let groupSets=0,unclassifiedSets=0;
 for(const w of workouts){
  const date=new Date(w.date).getTime();
  if(!Number.isFinite(date)||date<from||date>=to)continue;
  for(const s of w.sets||[]){
   if(s.w||s.warmup)continue;
   const record=catalog?.byId?.get(s.exerciseId)||catalog?.find(s.ex);
   if(!record)continue;
   const targets=record.mapping?.headTargets||[];
   const matched=new Set();
   for(const t of targets)for(const row of byTarget.get(t.muscleId)||[]){
    if(matched.has(row.id))continue;
    matched.add(row.id);row.sets++;
    const total=totals.get(row.id),key=record.id;
    total.sessions.add(w.id||w.date);
    const ex=total.exercises.get(key)||{id:key,name:record.name,role:t.role,note:t.note||'',confidence:t.confidence||'',sets:0};
    ex.sets++;total.exercises.set(key,ex);
   }
   const inGroup=(record.mapping?.contributions||[]).some(c=>c.groupId==='group.'+group);
   if(inGroup||matched.size){groupSets++;if(!matched.size)unclassifiedSets++;}
  }
 }
 for(const row of rows){
  const total=totals.get(row.id);
  row.sessions=total.sessions.size;
  row.exercises=[...total.exercises.values()].sort((a,b)=>b.sets-a.sets||a.name.localeCompare(b.name));
 }
 return {rows,groupSets,unclassifiedSets};
}
const api={summarize};
if(typeof module==='object'&&module.exports)module.exports=api;else root.RepwiseHeadTargeting=api;
})(typeof globalThis!=='undefined'?globalThis:this);
