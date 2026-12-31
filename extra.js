let view='',ew=null,q='',flt='All',per=30,arm='';
const MORE={Chest:'Decline Press,Pec Deck,Dumbbell Bench Press,Smith Incline Press',Shoulders:'Arnold Press,Cable Lateral Raise,Machine Shoulder Press,Front Raise',Triceps:'Overhead Cable Extension,Bench Dip',Back:'Seated Cable Row,T-Bar Row,Dumbbell Row,Straight Arm Pulldown,Chin Up',Biceps:'Dumbbell Curl,Spider Curl,Machine Curl',Quads:'Front Squat,Bulgarian Split Squat,Smith Squat,Goblet Squat',Hamstrings:'Seated Leg Curl,Nordic Curl,Good Morning',Glutes:'Barbell Glute Bridge,Cable Pull Through',Calves:'Leg Press Calf Raise,Smith Calf Raise',Abs:'Crunch,Hanging Knee Raise,Ab Wheel'};
for(const m in MORE)LIB[m]+=','+MORE[m];
d.fav=d.fav||[];d.custom=d.custom||[];
for(const c of d.custom)LIB[c.m]+=','+c.n;
if(!d.routines){d.routines=[{id:1,n:'My Routine',days:d.days,week:d.week}];d.rid=1}
const rt=()=>d.routines.find(r=>r.id===d.rid)||d.routines[0];
const link=()=>{d.days=rt().days;d.week=rt().week};link();
const eq=n=>window.RepwiseExerciseCatalog?.find(n)?.equipment||(d.custom.find(c=>c.n===n)||{}).eq||(/dumbbell|hammer|arnold|goblet|lateral raise|front raise/i.test(n)&&!/cable/i.test(n)?'Dumbbell':/cable|pushdown|pulldown|face pull/i.test(n)?'Cable':/machine|press calf|pec deck|leg |hack|smith|seated/i.test(n)?'Machine':/push up|pull up|chin|dip|plank|crunch|raise$|nordic|ab wheel|lunge/i.test(n)&&!/calf|leg raise$/i.test(n)?'Bodyweight':'Barbell');
const B=(x,l,on)=>`<button class="${on?'on':''}" data-x="${x}">${l}</button>`;
function libList(){const all=M.flatMap(m=>LIB[m].split(',').map(n=>({n,m})));
const l=all.filter(e=>q?(e.n+' '+e.m).toLowerCase().includes(q.toLowerCase()):flt==='All'||(flt==='Favorites'?d.fav.includes(e.n):flt==='Custom'?d.custom.some(c=>c.n===e.n):eq(e.n)===flt));
return l.map(e=>`<div class="c f"><div><b>${esc(e.n)}</b><p class="m">${e.m} · ${eq(e.n)}</p></div><button data-x="fav|${esc(e.n)}" aria-label="Favorite">${d.fav.includes(e.n)?'★':'☆'}</button></div>`).join('')||'<p class="m">Nothing found.</p>'}
function libView(){const o=a=>a.map(v=>`<option>${v}</option>`).join('');return `<h1>Exercises</h1><input id="q" placeholder="Search name or muscle" value="${esc(q)}"><div class="chips">${['All','Favorites','Custom','Barbell','Dumbbell','Machine','Cable','Bodyweight'].map(f=>B('flt|'+f,f,flt===f)).join('')}</div>
<div class="c" style="margin-top:12px"><b>New exercise</b><input id="cn" placeholder="Name"><div class="f"><select id="cm">${o(M)}</select><select id="ce">${o(['Dumbbell','Barbell','Machine','Cable','Bodyweight'])}</select>${B('new','Add')}</div></div><div id="ll">${libList()}</div>`}
function statsView(){const now=Date.now(),span=per*864e5;
const inR=(a,b)=>d.past.filter(w=>{const t=now-new Date(w.date);return t>=a&&t<b}),cur=per?inR(0,span):d.past,prev=per?inR(span,span*2):[];
const sets=w=>w.flatMap(x=>x.sets),vol=w=>sets(w).reduce((a,s)=>a+s.wt*s.reps,0),count=(a,k)=>Object.entries(a.reduce((o,s)=>(o[s[k]]=(o[s[k]]||0)+1,o),{})).sort((x,y)=>y[1]-x[1]);
const s=sets(cur),mus=count(s,'m'),ex=count(s,'ex'),best={};sets(d.past).forEach(x=>{const e=x.wt*(1+x.reps/30);if(e>(best[x.ex]||0))best[x.ex]=e});
const tile=(l,v)=>`<div class="c" style="margin:0"><span class="m">${l}</span><b>${v}</b></div>`;
return `<h1>Statistics</h1><div class="chips">${[[7,'1W'],[30,'1M'],[91,'3M'],[182,'6M'],[365,'1Y'],[0,'All']].map(([v,l])=>B('per|'+v,l,per===v)).join('')}</div>
${s.length?`<div class="kpis" style="margin:12px 0">${tile('Workouts',cur.length)}${tile('Volume, lb',vol(cur).toLocaleString())}${tile('Exercises',ex.length)}${tile('Avg reps',(s.reduce((a,x)=>a+ +x.reps,0)/s.length).toFixed(1))}</div>
<p class="m">${per?`Previous period: ${prev.length} workouts, ${vol(prev).toLocaleString()} lb`:'All time'}</p>
<div class="c"><p class="m">Most trained: <b>${mus[0][0]}</b></p><p class="m">Most performed: <b>${esc(ex[0][0])}</b></p><p class="m">Favorites: ${esc(d.fav.join(', ')||'none yet')}</p></div>
<div class="c"><b>Muscle balance</b>${mus.map(([m,n])=>`<div class="f m"><span>${m}</span><span>${Math.round(n/s.length*100)}%</span></div>${bar(n/s.length*100,'#8B5CF6')}`).join('')}</div>
<div class="c"><b>Best estimated 1RM, all time</b>${Object.entries(best).filter(x=>x[1]).map(([n,v])=>`<div class="f m"><span>${esc(n)}</span><span>${Math.round(v)} lb</span></div>`).join('')}<p class="m">Epley formula: weight × (1 + reps ÷ 30).</p></div>`:'<p class="m" style="margin-top:12px">No workouts in this period.</p>'}`}
const train0=train,hist0=history;
train=()=>{if(d.now||edit!=null)return train0()+(edit!=null&&!d.now?`<button class="p" data-x="delday">${arm==='day'?'Tap again to delete day':'Delete day'}</button>`:'');
if(view==='lib')return libView();if(view==='stats')return statsView();
return `<div class="kpis" style="margin-bottom:12px">${B('v|lib','Exercises')}${B('v|stats','Statistics')}</div><div class="chips" style="margin-bottom:12px">${d.routines.map(r=>B('rt|'+r.id,esc(r.n),r.id===d.rid)).join('')}${B('rnew','+ Routine')}</div><div class="c"><label class="m">Routine name<input id="rn" value="${esc(rt().n)}"></label>${d.routines.length>1?B('rdel',arm==='r'?'Tap again to delete':'Delete routine'):''}</div>`+train0()};
history=()=>{const w=d.past.find(x=>x.date===ew);if(w)return `<h1>${esc(w.name||'Workout')}</h1><p class="m">${day(w.date)}. Weight, reps, RIR.</p>${w.sets.map((s,i)=>`<div class="c"><b>${esc(s.ex)}</b><div class="f">${['wt','reps','rir'].map(k=>`<input inputmode="decimal" aria-label="${k}" data-ws="${i}|${k}" value="${esc(s[k]??'')}">`).join('')}${B('sdel|'+i,'✕')}</div></div>`).join('')}${B('ew','Done',true)} ${B('wdel',arm==='w'?'Tap again to delete':'Delete workout')}`;
return hist0()+(d.past.length?`<h2>Edit workouts</h2>${d.past.map(x=>`<button class="row" data-x="ew|${x.date}">${esc(x.name||'Workout')} · ${day(x.date)}</button>`).join('')}`:'')};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a^="tab,"]');if(t){view='';ew=null;scrollTo(0,0);draw();return}
const b=e.target.closest('[data-x]');if(!b)return;const i=b.dataset.x.indexOf('|'),a=i<0?b.dataset.x:b.dataset.x.slice(0,i),v=i<0?'':b.dataset.x.slice(i+1),was=arm;arm='';
if(a==='v')view=v;if(a==='flt'){flt=v;q=''}if(a==='per')per=+v;
if(a==='fav')d.fav=d.fav.includes(v)?d.fav.filter(n=>n!==v):[...d.fav,v];
if(a==='new'){const n=$('cn').value.replace(/[,|<>"]/g,'').trim(),m=$('cm').value;if(!n||M.some(k=>LIB[k].split(',').includes(n)))return;d.custom.push({n,m,eq:$('ce').value});LIB[m]+=','+n}
if(a==='rt'){d.rid=+v;link()}
if(a==='rnew'){const id=Date.now();d.routines.push({id,n:'Routine '+(d.routines.length+1),days:[],week:[-1,-1,-1,-1,-1,-1,-1]});d.rid=id;link()}
if(a==='rdel'){if(was!=='r')arm='r';else{d.routines=d.routines.filter(r=>r.id!==d.rid);d.rid=d.routines[0].id;link()}}
if(a==='delday'){if(was!=='day')arm='day';else{const x=edit;d.days.splice(x,1);d.week.forEach((k,j)=>d.week[j]=k===x?-1:k>x?k-1:k);edit=null}}
if(a==='ew'){ew=v||null;scrollTo(0,0)}
if(a==='sdel')d.past.find(x=>x.date===ew).sets.splice(+v,1);
if(a==='wdel'){if(was!=='w')arm='w';else{d.past=d.past.filter(x=>x.date!==ew);ew=null}}
save();draw()});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='q'){q=t.value;$('ll').innerHTML=libList()}
if(t.id==='rn'){rt().n=t.value;save()}
if(t.dataset.ws){const[i,k]=t.dataset.ws.split('|');d.past.find(x=>x.date===ew).sets[i][k]=t.value;save()}});
draw();
