(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./activity-types.js'):root.RepwiseActivity,typeof module==='object'&&module.exports?require('./exercise-catalog.js'):root.RepwiseExerciseCatalog);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RepwiseSessionReport=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(activity,catalog){
 'use strict';
 const working=s=>activity.isStrength(s)&&!s.w&&!s.warmup;
 const key=s=>s.exerciseId||catalog?.find(s.ex)?.id||String(s.ex||'').trim().toLowerCase();
 const kg=(s,unit='kg')=>Math.max(0,Number(s.wt)||0)*((s.unit||unit)==='lb'?0.45359237:1);
 function summarize(w,unit='kg'){
  const sets=w?.sets||[],strength=sets.filter(working),rir={};
  for(const s of strength)if(s.rir!==''&&s.rir!=null&&Number.isFinite(+s.rir)){const k=String(+s.rir);rir[k]=(rir[k]||0)+1;}
  return {durationMs:Math.max(0,Number(w?.durationMs)||Number(w?.mins)*60000||0),completed:strength.length,
   activities:sets.filter(s=>!activity.isStrength(s)).length,exercises:new Set(sets.map(key)).size,
   reps:strength.reduce((n,s)=>n+(+s.reps||0),0),volumeKg:strength.reduce((n,s)=>n+kg(s,unit)*(+s.reps||0),0),rir};
 }
 function comparable(a,b){
  if(!a||!b)return false;
  if(a.routineId&&b.routineId&&a.routineDayId&&b.routineDayId)return a.routineId===b.routineId&&a.routineDayId===b.routineDayId;
  if(a.templateId&&b.templateId)return a.templateId===b.templateId;
  if(a.routineId||b.routineId||a.templateId||b.templateId)return false;
  const signature=w=>[...new Set((w.sets||[]).map(key))].sort().join('|');
  return !!signature(a)&&signature(a)===signature(b);
 }
 function previous(w,history){
  const t=Date.parse(w.date);return (history||[]).filter(x=>x!==w&&(x.id||x.date)!==(w.id||w.date)&&Date.parse(x.date)<t&&comparable(w,x)).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date))[0]||null;
 }
 function records(w,history,unit='kg'){
  const result=[],time=Date.parse(w.date),past=(history||[]).filter(x=>(x.id||x.date)!==(w.id||w.date)&&Date.parse(x.date)<time);
  const grouped=new Map();for(const s of (w.sets||[]).filter(working)){const k=key(s);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(s);}
  for(const [k,ss] of grouped){
   const old=past.flatMap(x=>(x.sets||[]).filter(s=>working(s)&&key(s)===k&&kg(s,unit)>0&&+s.reps>0));if(!old.length)continue;
   const best=old.reduce((n,s)=>Math.max(n,kg(s,unit)),0),current=ss.reduce((n,s)=>Math.max(n,kg(s,unit)),0);
   if(best>0&&current>best+.0001)result.push({exercise:ss[0].ex,kind:'Weight record'});
   const weights=new Map();for(const s of old){const k=kg(s,unit).toFixed(4);weights.set(k,Math.max(weights.get(k)||0,+s.reps||0));}
   if(ss.some(s=>weights.has(kg(s,unit).toFixed(4))&&+s.reps>weights.get(kg(s,unit).toFixed(4))))result.push({exercise:ss[0].ex,kind:'Rep record at recorded weight'});
  }return result;
 }
 function muscles(w,unit='kg'){
  const out=new Map();
  for(const s of (w?.sets||[]).filter(s=>activity.classify(s)!=='cardio'&&!s.w&&!s.warmup)){
   const rec=catalog?.byId?.get(s.exerciseId)||catalog?.find(s.ex);
   const parts=rec?.mapping?.contributions||((s.muscles||[]).map(p=>typeof p==='string'?{groupId:'group.'+p.toLowerCase().replaceAll(' ','_'),role:'secondary',weight:.45}:{groupId:'group.'+String(p.m).toLowerCase().replaceAll(' ','_'),role:p.role||'secondary',weight:+p.w||0}));
   const seen=new Set();for(const p of parts){
    const id=String(p.groupId).replace(/^group\./,'');if(seen.has(id)||!(p.weight>0))continue;seen.add(id);
    const row=out.get(id)||{id,role:'secondary',sets:0,volumeKg:0,exercises:new Map()};
    if(p.role==='primary')row.role='primary';row.sets++;const vol=activity.isStrength(s)?kg(s,unit)*(+s.reps||0)*p.weight:0;row.volumeKg+=vol;
    const ek=key(s),ex=row.exercises.get(ek)||{name:s.ex,role:p.role,sets:0,volumeKg:0};
    ex.sets++;ex.volumeKg+=vol;row.exercises.set(ek,ex);out.set(id,row);
   }
  }return out;
 }
 function bestWeight(w,unit){return (w?.sets||[]).filter(working).reduce((n,s)=>Math.max(n,kg(s,unit)),0);}
 function compare(w,history,unit='kg'){
  const prev=previous(w,history);if(!prev)return null;
  const keys=x=>new Set((x.sets||[]).filter(working).map(key)),a=keys(w),b=keys(prev),shared=[...a].filter(k=>b.has(k));
  if(!shared.length)return null;const subset=x=>({...x,sets:(x.sets||[]).filter(s=>shared.includes(key(s)))});
  const x=subset(w),y=subset(prev),sx=summarize(x,unit),sy=summarize(y,unit);
  return {previous:prev,shared:shared.length,volumeKg:sx.volumeKg-sy.volumeKg,reps:sx.reps-sy.reps,weightKg:bestWeight(x,unit)-bestWeight(y,unit)};
 }
 return {working,key,summarize,comparable,previous,records,muscles,compare,kg};
});