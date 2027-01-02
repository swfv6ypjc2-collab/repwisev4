/* Local suggestions only. Matching never changes a saved exercise. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SETVU_MATCH=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const phrases={'rdl':'romanian deadlift','ohp':'overhead press','db':'dumbbell','bb':'barbell','kb':'kettlebell',
  'pullup':'pull up','chinup':'chin up','pushup':'push up','pulldown':'pull down','pushdown':'push down',
  'flye':'fly','flyes':'fly','flies':'fly','presses':'press','squatts':'squat'};
 const qualifiers=['incline','decline','flat','seated','standing','dumbbell','barbell','cable','machine','smith','kettlebell','single','unilateral','wide','close','neutral','reverse','underhand','overhand'];
 function normalize(s){
  let words=String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g,' ').trim().split(/\s+/).filter(Boolean);
  return words.map(w=>phrases[w]||w).join(' ').replace(/\s+/g,' ').trim();
 }
 function aliases(name){
  const n=normalize(name),out=new Set([n]);
  for(const [full,short] of [['dumbbell','db'],['barbell','bb'],['kettlebell','kb']])if(n.includes(full))out.add(n.replace(full,short));
  if(n==='romanian deadlift'||n==='barbell romanian deadlift'||n==='dumbbell romanian deadlift')out.add(n.replace('romanian deadlift','rdl'));
  if(n==='overhead press'||n==='barbell overhead press')out.add(n.replace('overhead press','ohp'));
  if(n.includes('bench press'))out.add(n.replace('bench press','press'));
  return [...out];
 }
 function distance(a,b){
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=row;}return prev[b.length];
 }
 function suggest(query,records,limit=3){
  const q=normalize(query);if(q.length<3)return [];
  const qt=new Set(q.split(' ')),explicit=qualifiers.filter(w=>qt.has(w));
  return records.flatMap(record=>{
   const n=normalize(record.name||record.n),nt=new Set(n.split(' '));
   if(explicit.some(w=>!nt.has(w)))return [];
   let score=0;
   for(const alias of aliases(n)){
    const a=normalize(alias),at=new Set(a.split(' ')),overlap=[...qt].filter(w=>at.has(w)).length;
    const token=2*overlap/(qt.size+at.size),edit=1-distance(q,a)/Math.max(q.length,a.length);
    score=Math.max(score,q===a?1:Math.max(token*.92,edit*.92));
   }
   return score>=.68?[{record,score}]:[];
  }).sort((a,b)=>b.score-a.score||String(a.record.name||a.record.n).localeCompare(String(b.record.name||b.record.n))).slice(0,limit);
 }
 return {normalize,aliases,suggest};
});
