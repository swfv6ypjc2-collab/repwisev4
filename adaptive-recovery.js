/* Shared, deterministic training-load estimates. This is not a medical model. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SETVU_RECOVERY=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const HOUR=3600000, threshold=1/.85-1;
 const feelings={fresh:85,slightly:65,very:35};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function normalize(rows){
  const positive=rows.filter(r=>Number.isFinite(r.score)&&r.score>0);
  const total=positive.reduce((n,r)=>n+r.score,0);
  if(!total)return [];
  const result=positive.map(r=>({...r,share:r.score/total*100}));
  let remaining=100;
  for(const r of result){r.percent=Math.floor(r.share);remaining-=r.percent;}
  const order=result.map((r,i)=>({i,f:r.share-r.percent})).sort((a,b)=>b.f-a.f||a.i-b.i);
  for(let i=0;i<remaining;i++)result[order[i%order.length].i].percent++;
  return result.sort((a,b)=>b.score-a.score||String(a.name).localeCompare(String(b.name)));
 }
 function estimate({sessions=[],feedback=[],baseHours=42,now=Date.now()}){
  const valid=sessions.filter(s=>Number.isFinite(s.time)&&s.time<=now&&s.sets?.some(v=>Number.isFinite(v.stimulus)&&v.stimulus>0));
  // Only feedback following a session involving this group can inform its future window.
  const ordered=valid.slice().sort((a,b)=>a.time-b.time);
  const prior=(time,strict=false)=>{
   let lo=0,hi=ordered.length;
   while(lo<hi){const mid=(lo+hi)>>>1;if(ordered[mid].time<time||(!strict&&ordered[mid].time===time))lo=mid+1;else hi=mid;}
   const s=ordered[lo-1];return s&&time-s.time<=14*24*HOUR?s:null;
  };
  const observations=feedback.filter(f=>feelings[f.feeling]&&Number.isFinite(f.time)&&f.time<=now&&prior(f.time));
  const distinct=new Map();
  for(const f of observations){const key=Math.floor(f.time/(24*HOUR));if(!distinct.has(key)||distinct.get(key).time<f.time)distinct.set(key,f);}
  const signals=[...distinct.values()];
  const baselineTau=stimulus=>Math.max(10,baseHours*(.55+.15*Math.sqrt(stimulus)+.10*Math.log1p(stimulus))*.5);
  const load=s=>s.sets.reduce((n,v)=>n+(Number.isFinite(v.stimulus)?Math.max(0,v.stimulus):0),0);
  // Compare subjective feedback with the baseline at the time it was recorded.
  let logSum=signals.reduce((n,f)=>{
   const s=prior(f.time),stimulus=load(s),predicted=100/(1+stimulus/3*Math.exp(-(f.time-s.time)/HOUR/baselineTau(stimulus)));
   return n+clamp((predicted-feelings[f.feeling])/100,-.5,.5);
  },0);
  // Session readiness is a weaker observation of the preceding exposure, never of the session itself.
  let sessionSignals=0;
  for(const s of valid){if(!prior(s.time,true))continue;
   const labels={Great:9,Good:8,Average:6,Tired:4,'Low energy':3};
   const recorded=Number(s.rating),rating=recorded>=1&&recorded<=10?recorded:labels[s.feel]||(s.lowEnergy?3:0);
   if(rating>=1&&rating<=10){logSum+=.25*Math.log(1.15-(rating-1)*.025);sessionSignals++;}
  }
  const evidence=signals.length+.25*sessionSignals;
  const multiplier=clamp(Math.exp(logSum/(4+evidence)),.8,1.3);
  const parts=valid.map(s=>{
   const stimulus=load(s),tau=baselineTau(stimulus)*multiplier;
   return {...s,stimulus,tau,fatigue:stimulus/3*Math.exp(-(now-s.time)/HOUR/tau)};
  });
  const fatigue=parts.reduce((n,s)=>n+s.fatigue,0),p=parts.length?Math.round(100/(1+fatigue)):null;
  let hours=0;
  if(fatigue>threshold){let lo=0,hi=1;
   const at=t=>parts.reduce((n,s)=>n+s.fatigue*Math.exp(-t/s.tau),0);
   while(at(hi)>threshold&&hi<24*365)hi*=2;
   for(let i=0;i<36;i++){const mid=(lo+hi)/2;if(at(mid)>threshold)lo=mid;else hi=mid;}hours=hi;
  }
  const confidence=signals.length>=5&&new Set(parts.map(s=>Math.floor(s.time/(24*HOUR)))).size>=3?'More personalized estimate':
   signals.length>=2?'Limited data':'Learning';
  const uncertainty=confidence==='More personalized estimate'?.2:confidence==='Limited data'?.3:.4;
  const range=!parts.length?null:hours===0?[0,0]:[Math.max(0,Math.floor(hours*(1-uncertainty)/6)*6),Math.ceil(hours*(1+uncertainty)/6)*6];
  return {p,hours:Math.ceil(hours),range,confidence,multiplier,fatigue,parts};
 }
 return {estimate,normalize,HOUR};
});
