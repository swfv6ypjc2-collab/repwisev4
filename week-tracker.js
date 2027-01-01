/* Local calendar dates and stable routine/day identities drive the weekly tracker. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RW_WEEK=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  function dateKey(value){
    if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
    const d=value instanceof Date?value:new Date(value);
    if(!value||!Number.isFinite(d.getTime()))return '';
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  function ensure(routine,makeId){
    if(!routine)return false;
    let changed=false;
    const used=new Set();
    for(const day of routine.days||[]){
      if(!day.rwDayId||used.has(String(day.rwDayId))){
        day.rwDayId=makeId?makeId():'day-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
        changed=true;
      }
      used.add(String(day.rwDayId));
    }
    return changed;
  }
  function matches(workout,routine,day){
    if(!routine||!day||workout.routineId==null||String(workout.routineId)!==String(routine.id))return false;
    if(workout.routineDayId!=null)return day.rwDayId!=null&&String(workout.routineDayId)===String(day.rwDayId);
    // Older records have no day ID. Only resolve a unique name within the same routine.
    const norm=x=>String(x||'').trim().toLowerCase(),name=norm(workout.name);
    return !!name&&name===norm(day.n)&&(routine.days||[]).filter(x=>norm(x.n)===name).length===1;
  }
  function build(routine,records,now){
    const today=new Date(now||Date.now()),monday=new Date(today);
    monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
    const todayKey=dateKey(today),byDate=new Map();
    for(const w of records||[]){
      const key=dateKey(w.date);
      if(!key||key>todayKey)continue;
      if(!byDate.has(key))byDate.set(key,[]);
      byDate.get(key).push(w);
    }
    const slots=Array.from({length:7},(_,i)=>{
      const date=new Date(monday);date.setDate(date.getDate()+i);
      const index=routine?.week?.[i],day=Number.isInteger(index)&&index>=0?routine?.days?.[index]||null:null;
      const key=dateKey(date),actual=byDate.get(key)||[],scheduled=!!day&&actual.some(w=>matches(w,routine,day));
      return {date,key,index,day,actual,scheduled,future:key>todayKey,today:key===todayKey,
        state:scheduled?'scheduled':actual.length?'other':day?'pending':'rest'};
    });
    return {slots,planned:slots.filter(s=>s.day).length,completed:slots.filter(s=>s.scheduled).length,
      activeDays:slots.filter(s=>s.actual.length).length};
  }
  return {dateKey,ensure,matches,build};
});
