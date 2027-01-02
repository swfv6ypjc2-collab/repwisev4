/* Shared, deterministic training-load estimates. This is not a medical model. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.SETVU_RECOVERY=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const HOUR=3600000, threshold=1/.85-1;
 const feelings={fresh:85,slightly:65,very:35};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 // Prefix maxima allow historical estimates to use only earlier performances.
 function priorBests(rows){
  const byName=new Map();
  for(const r of rows)if(r.name&&Number.isFinite(r.time)&&Number.isFinite(r.estimate)&&r.estimate>0){
   if(!byName.has(r.name))byName.set(r.name,[]);byName.get(r.name).push({...r});
  }
  for(const list of byName.values()){
   list.sort((a,b)=>a.time-b.time);let best=0;
   for(const row of list){best=Math.max(best,row.estimate);row.best=best;}
  }
  return (name,time)=>{
   const list=byName.get(name)||[];let lo=0,hi=list.length;
   while(lo<hi){const mid=(lo+hi)>>>1;if(list[mid].time<time)lo=mid+1;else hi=mid;}
   return lo?list[lo-1].best:0;
  };
 }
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
  const signals=[...distinct.values()].sort((a,b)=>a.time-b.time);
  const baselineTau=stimulus=>Math.max(10,baseHours*(.55+.15*Math.sqrt(stimulus)+.10*Math.log1p(stimulus))*.5);
  const load=s=>s.sets.reduce((n,v)=>n+(Number.isFinite(v.stimulus)?Math.max(0,v.stimulus):0),0);
  // A modest, optional performance signal. Compare only prior sessions of the
  // same exercise with similar repetitions and recorded effort.
  const performanceHistory=new Map(),performanceFactor=new Map();
  for(const s of ordered){
   const current=new Map(),changes=[];
   for(const v of s.sets){
    const p=v.performance,name=v.set?.ex;
    if(!name||!p||!Number.isFinite(p.value)||p.value<=0||!Number.isFinite(p.rir)||!Number.isFinite(p.reps))continue;
    if(!current.has(name)||current.get(name).value<p.value)current.set(name,p);
   }
   for(const [name,p] of current){
    const history=performanceHistory.get(name)||[];
    const comparable=history.filter(h=>h.time<s.time&&s.time-h.time<=56*24*HOUR&&Math.abs(h.rir-p.rir)<=1&&Math.abs(h.reps-p.reps)<=2).slice(-3).map(h=>h.value).sort((a,b)=>a-b);
    if(comparable.length===3)changes.push(clamp((comparable[1]-p.value)/comparable[1],0,.2));
   }
   performanceFactor.set(s,1+.25*(changes.length?changes.reduce((a,b)=>a+b,0)/changes.length:0));
   for(const [name,p] of current){if(!performanceHistory.has(name))performanceHistory.set(name,[]);performanceHistory.get(name).push({...p,time:s.time});}
  }
  const sessionTau=(s,scale)=>baselineTau(load(s))*(performanceFactor.get(s)||1)*scale;
  const signature=s=>new Set(s.sets.map(v=>v.set?.ex||v.ex||v.exercise).filter(Boolean));
  const similarity=(a,b)=>{
   const x=signature(a),y=signature(b),union=new Set([...x,...y]);
   const overlap=union.size?[...x].filter(k=>y.has(k)).length/union.size:.5;
   const ratio=Math.min(load(a),load(b))/Math.max(load(a),load(b),.01);
   return (.5+.5*overlap)*Math.sqrt(ratio);
  };
  // Evaluate each check-in using only earlier observations. This measures
  // agreement with subjective check-ins, never physiological recovery.
  let logSum=0,evidenceWeight=0,baselineError=0,personalError=0,heldOut=0;
  for(const f of signals){
   const latest=prior(f.time),mult=clamp(Math.exp(logSum/(4+evidenceWeight)),.8,1.3);
   const predict=scale=>100/(1+ordered.filter(s=>s.time<=f.time).reduce((n,s)=>{
    const stimulus=load(s);return n+stimulus/3*Math.exp(-(f.time-s.time)/HOUR/sessionTau(s,scale));
   },0));
   const baseline=predict(1),personal=predict(mult),target=feelings[f.feeling];
   if(evidenceWeight>0){baselineError+=Math.abs(baseline-target);personalError+=Math.abs(personal-target);heldOut++;}
   // Similar exercise selection and load give a check-in more influence.
   const previous=latest?prior(latest.time,true):null;
   const weight=latest?(previous?similarity(latest,previous):.75):0;
   logSum+=weight*clamp((personal-target)/100,-.5,.5);
   evidenceWeight+=weight;
  }
  // Session readiness is a weaker observation of the preceding exposure, never of the session itself.
  let sessionSignals=0;
  for(const s of valid){if(!prior(s.time,true))continue;
   const labels={Great:9,Good:8,Average:6,Tired:4,'Low energy':3};
   const recorded=Number(s.rating),rating=recorded>=1&&recorded<=10?recorded:labels[s.feel]||(s.lowEnergy?3:0);
   if(rating>=1&&rating<=10){logSum+=.25*Math.log(1.15-(rating-1)*.025);sessionSignals++;}
  }
  const evidence=evidenceWeight+.25*sessionSignals;
  const multiplier=clamp(Math.exp(logSum/(4+evidence)),.8,1.3);
  const parts=valid.map(s=>{
   const stimulus=load(s),tau=sessionTau(s,multiplier);
   return {...s,stimulus,tau,fatigue:stimulus/3*Math.exp(-(now-s.time)/HOUR/tau)};
  });
  const fatigue=parts.reduce((n,s)=>n+s.fatigue,0),p=parts.length?Math.round(100/(1+fatigue)):null;
  let hours=0;
  if(fatigue>threshold){let lo=0,hi=1;
   const at=t=>parts.reduce((n,s)=>n+s.fatigue*Math.exp(-t/s.tau),0);
   while(at(hi)>threshold&&hi<24*365)hi*=2;
   for(let i=0;i<36;i++){const mid=(lo+hi)/2;if(at(mid)>threshold)lo=mid;else hi=mid;}hours=hi;
  }
  const confidence=heldOut>=4&&new Set(parts.map(s=>Math.floor(s.time/(24*HOUR)))).size>=3&&baselineError>0&&personalError<baselineError*.95?'Personalized from check-ins':
   signals.length>=2?'Limited data':'Learning';
  // Check-ins describe feelings, not time to physiological recovery. No
  // narrower time interval is justified by these observations alone.
  const uncertainty=.4;
  const range=!parts.length?null:hours===0?[0,0]:[Math.max(0,Math.floor(hours*(1-uncertainty)/6)*6),Math.ceil(hours*(1+uncertainty)/6)*6];
  return {p,hours:Math.ceil(hours),range,confidence,multiplier,fatigue,parts,
   calibration:{heldOut,baselineError,personalError}};
 }
 return {estimate,normalize,priorBests,HOUR};
});
