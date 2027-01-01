(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./exercise-catalog.js'):root.RepwiseExerciseCatalog);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.RepwiseActivity=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(catalog){
 'use strict';
 const types=['strength','cardio','timed','mobility'];
 const finite=v=>v!==''&&v!=null&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
 function classify(value){
  const x=typeof value==='string'?{ex:value}:value||{};
  const explicit=x.activityType||x.type;
  if(types.includes(explicit))return explicit;
  if(x.cardioMinutes!=null||x.cardioDistance!=null)return 'cardio';
  const name=String(x.ex||x.n||x.name||'').trim();
  const record=catalog?.byId?.get(x.exerciseId||x.id)||catalog?.find(name);
  if(record?.category==='Cardio'||x.m==='Cardio'||x.group==='Cardio')return 'cardio';
  if(/\b(stretch(?:ing)?|mobility|cat cow|world.s greatest|pigeon pose|child.s pose)\b/i.test(name))return 'mobility';
  if(/\b(plank|isometric|wall sit|dead hang|static hold|hollow body hold|neck .*hold)\b/i.test(name))return 'timed';
  if(/\b(treadmill|stair climber|elliptical|stationary bike|air bike|rowing machine|jump rope|swim(?:ming)?|cycling|jogging|running)\b/i.test(name))return 'cardio';
  return 'strength';
 }
 function fields(ex){
  const type=classify(ex);
  if(type==='strength')return [];
  if(type!=='cardio')return ['durationSeconds','effort','activityNotes'];
  const name=String(typeof ex==='string'?ex:ex.ex||ex.n||ex.name||'').toLowerCase();
  const f=['durationSeconds'];
  if(/stair|stepmill/.test(name))f.push('floors','resistance');
  else if(/rope/.test(name)){}
  else if(/swim/.test(name))f.push('distance','laps','strokes');
  else if(/row/.test(name))f.push('distance','strokes','resistance');
  else if(/bike|cycl/.test(name))f.push('distance','resistance');
  else if(/elliptical/.test(name))f.push('distance','resistance','incline');
  else f.push('distance','incline');
  return [...f,'heartRate','effort','activityNotes'];
 }
 function metrics(s={},defaultUnit='mi'){
  const duration=Object.prototype.hasOwnProperty.call(s,'durationSeconds')?finite(s.durationSeconds):(finite(s.cardioMinutes)==null?null:finite(s.cardioMinutes)*60);
  const distance=Object.prototype.hasOwnProperty.call(s,'distance')?finite(s.distance):finite(s.cardioDistance);
  const unit=['km','mi','m','yd'].includes(s.distanceUnit||s.cardioDistanceUnit)?(s.distanceUnit||s.cardioDistanceUnit):defaultUnit;
  return {duration,distance,unit};
 }
 const kmFactor={km:1,mi:1.609344,m:.001,yd:.0009144};
 function derived(s,unit='mi'){
  const m=metrics(s,unit),distanceKm=m.distance==null?null:m.distance*kmFactor[m.unit];
  if(!(m.duration>0&&distanceKm>0))return null;
  const perUnit=m.unit==='mi'?1.609344:1;
  return {paceSeconds:m.duration/(distanceKm/perUnit),speed:distanceKm/perUnit/(m.duration/3600),unit:m.unit==='mi'?'mi':'km'};
 }
 function elapsed(timer,now=Date.now()){
  if(!timer)return 0;
  return Math.max(0,Number(timer.elapsedMs)||0)+(timer.runningSince?Math.max(0,now-Number(timer.runningSince)):0);
 }
 function transition(timer,action,now=Date.now()){
  const t=timer||{},ms=elapsed(t,now);
  if(action==='start'||action==='resume')return t.runningSince?t:{elapsedMs:ms,runningSince:now};
  if(action==='pause'||action==='finish')return {elapsedMs:ms,runningSince:0};
  return t;
 }
 function isStrength(s){return classify(s)==='strength';}
 function aggregate(workouts,unit='mi'){
  const rows=[],byActivity=new Map(),dates=new Set();let duration=0,distanceKm=0,hasDistance=false;
  for(const w of workouts||[])for(const s of w.sets||[]){
   if(classify(s)!=='cardio')continue;
   const m=metrics(s,unit),key=s.exerciseId||s.ex||'Cardio',date=w.date;
   if(m.duration!=null)duration+=m.duration;
   if(m.distance!=null){distanceKm+=m.distance*kmFactor[m.unit];hasDistance=true;}
   const row={date,workoutId:w.id||w.date,exercise:s.ex||'Cardio',duration:m.duration,distance:m.distance,unit:m.unit,derived:derived(s,unit)};
   rows.push(row);if(date){const d=new Date(date);if(!isNaN(d))dates.add(d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate());}
   if(!byActivity.has(key))byActivity.set(key,[]);byActivity.get(key).push(row);
  }
  return {duration,distanceKm:hasDistance?distanceKm:null,days:dates.size,rows,byActivity};
 }
 function clock(seconds){const n=Math.max(0,Math.floor(seconds||0)),h=Math.floor(n/3600),m=Math.floor(n/60)%60,s=n%60;return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');}
 return {types,classify,fields,metrics,derived,elapsed,transition,isStrength,aggregate,clock};
});