/* Compact, labelled workout-count buckets for the Insights overview. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RepwiseActivityChart=api;
})(globalThis,function(){
  'use strict';
  function build(entries,limit=7){
    const rows=entries.filter(([key,count])=>/^\d{4}-\d{2}-\d{2}$/.test(key)&&Number.isFinite(count)&&count>0)
      .slice().sort(([a],[b])=>a.localeCompare(b));
    if(!rows.length)return [];
    const size=Math.min(rows.length,Math.max(1,Math.floor(limit))),result=[];
    for(let i=0;i<size;i++){
      const group=rows.slice(Math.floor(i*rows.length/size),Math.floor((i+1)*rows.length/size));
      result.push({start:group[0][0],end:group[group.length-1][0],count:group.reduce((n,row)=>n+row[1],0)});
    }
    return result;
  }
  function label(row,locale,includeYear=false){
    const date=key=>new Date(key+'T12:00:00');
    const format=new Intl.DateTimeFormat(locale,{month:'short',day:'numeric',...(includeYear||row.start.slice(0,4)!==row.end.slice(0,4)?{year:'numeric'}:{})});
    return row.start===row.end?format.format(date(row.start)):format.format(date(row.start))+' – '+format.format(date(row.end));
  }
  const dayNumber=key=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  const dayKey=n=>new Date(n*86400000).toISOString().slice(0,10);
  // Records are already filtered to the selected period and carry a local date.
  function series(records,period,today,limit=10){
    const end=dayNumber(today),span=period==='all'?Infinity:Math.max(1,Math.floor(Number(period)||1));
    const valid=records.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&Number.isFinite(dayNumber(r.day))&&r.day<=today&&dayNumber(r.day)>=end-span+1);
    if(!valid.length)return [];
    const earliest=valid.reduce((n,r)=>Math.min(n,dayNumber(r.day)),end);
    const first=period==='all'?earliest:end-span+1,days=end-first+1,size=Math.min(Math.max(1,limit),days);
    const bins=Array.from({length:size},(_,i)=>({start:dayKey(first+Math.floor(i*days/size)),end:dayKey(first+Math.floor((i+1)*days/size)-1),records:[],value:0,known:false}));
    for(const r of valid){const n=dayNumber(r.day);const i=Math.min(size-1,Math.floor(((n-first+1)*size-1)/days));const bin=bins[i];bin.records.push(r);if(Number.isFinite(r.value)&&r.value>=0){bin.value+=r.value;bin.known=true;}}
    return bins;
  }
  return {build,label,series};
});
