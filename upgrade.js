/* REPWISE visual parity pass: complete prototype app destinations + real-data detail screens. */
let rwScreen = '';
let rwPreviousView = '';
let rwResetArmed = false;
const rwHomeBase = home;
const rwTrainBase = train;


function rwWt(set){const value=+(set?.wt||0),from=set?.unit||units;if(from===units)return value;return units==='kg'?value*0.45359237:value/0.45359237;}
function rwHeader(title){return `<div class="rw-page-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>${title}</h1></div>`}
function rwEmpty(icon,title,copy){return `<section class="c rw-empty"><div class="rw-empty-icon">${icon}</div><b>${title}</b><p class="m">${copy}</p></section>`}
// Shape-preserving cubic interpolation keeps the recorded points unchanged.
function rwSmoothPath(nums,w,h,p,min,range){
 const pts=nums.map((v,i)=>[p+i*(w-2*p)/(nums.length-1),h-p-(v-min)*(h-2*p)/range]);
 const slopes=pts.slice(1).map((q,i)=>(q[1]-pts[i][1])/(q[0]-pts[i][0]));
 const tangent=pts.map((_,i)=>i===0?slopes[0]:i===pts.length-1?slopes.at(-1):slopes[i-1]*slopes[i]<=0?0:2/(1/slopes[i-1]+1/slopes[i]));
 let d='M'+pts[0].join(' ');
 for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i],dx=(x1-x0)/3;d+=' C'+[x0+dx,y0+dx*tangent[i-1],x1-dx,y1-dx*tangent[i],x1,y1].join(' ');}
 return d;
}
function rwMiniChart(values,color='#8B5CF6',suffix=''){
  if(!values||values.length<2)return `<div class="rw-chart-empty">Add at least two entries to see a trend.</div>`;
  const w=320,h=112,p=12,min=Math.min(...values),max=Math.max(...values),range=max-min||1;
  const pts=values.map((v,i)=>`${p+i*(w-2*p)/(values.length-1)},${h-p-(v-min)*(h-2*p)/range}`).join(' ');
  return `<svg class="rw-line-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Progress chart"><path d="M${p} ${h-p}H${w-p}" stroke="currentColor" opacity=".12"/><path d="${rwSmoothPath(values,w,h,p,min,range)}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts.split(' ').at(-1).split(',')[0]}" cy="${pts.split(' ').at(-1).split(',')[1]}" r="4" fill="${color}"/></svg>`;
}
function rwWeightView(){
  d.weightLogs=Array.isArray(d.weightLogs)?d.weightLogs:[];
  const logs=[...d.weightLogs].sort((a,b)=>new Date(a.date)-new Date(b.date));
  const latest=logs.at(-1); const first=logs[0]; const delta=latest&&first?latest.value-first.value:0;
  const factor=units==='lb'?2.20462:1;
  const fmt=v=>(v*factor).toFixed(1);
  return `${rwHeader('Body Weight')}
    <section class="c rw-detail-hero"><div class="rw-eyebrow">LATEST MEASUREMENT</div><div class="rw-detail-value">${latest?fmt(latest.value):'—'} <small>${units}</small></div><div class="rw-detail-change ${delta<=0?'positive':''}">${latest&&logs.length>1?`${delta>0?'+':''}${fmt(delta)} ${units} since first entry`:'Your personal weight trend appears here as you log entries.'}</div>
    ${logs.length>1?rwMiniChart(logs.map(x=>x.value*factor),'#C4B5FD',units):rwEmpty('↗','Build your trend','Log at least two weigh-ins to see your progress over time.')}</section>
    <section class="c"><b>Log body weight</b><p class="m">Measurements are saved on this device.</p><div class="rw-form-row"><label class="rw-field">Weight (${units})<input id="rw-weight-input" type="number" step="0.1" min="0" placeholder="e.g. 82.4"></label><label class="rw-field">Date<input id="rw-weight-date" type="date" value="${new Date().toISOString().slice(0,10)}"></label></div><button class="go" data-rw="add-weight">Save measurement</button></section>
    <h2>Measurement history</h2>${logs.length?logs.slice().reverse().map(x=>`<div class="rw-list-row"><div><b>${fmt(x.value)} ${units}</b><small>${new Date(x.date+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</small></div><button class="rw-icon-button" data-rw="delete-weight|${x.id}" aria-label="Delete measurement">×</button></div>`).join(''):rwEmpty('＋','No weigh-ins yet','Your entries will appear here after you save your first measurement.')}`;
}
function rwStrengthView(){
  const all=d.past.flatMap(w=>w.sets||[]).filter(s=>!s.w&&!s.warmup&&+s.wt>0&&+s.reps>0);
  const best={}; all.forEach(s=>{const e=rwWt(s)*(1+(+s.reps)/30);if(!best[s.ex]||e>best[s.ex].value)best[s.ex]={value:e,unit:units};});
  const lifts=Object.entries(best).sort((a,b)=>b[1].value-a[1].value);
  const score=Math.round(lifts.reduce((a,[,v])=>a+v.value,0));
  return `${rwHeader('Strength Progression')}
    <section class="c rw-detail-hero"><div class="rw-eyebrow">ESTIMATED STRENGTH INDEX</div><div class="rw-detail-value">${all.length?score.toLocaleString():'—'} <small>pts</small></div><div class="rw-detail-change">Calculated from your logged working sets using the Epley estimate.</div></section>
    <h2>Best estimated 1RM</h2>${lifts.length?lifts.map(([name,v])=>`<div class="rw-list-row"><div><b>${esc(name)}</b><small>${v.value.toFixed(1)} ${v.unit}</small></div><span class="rw-best-pill">BEST</span></div>`).join(''):rwEmpty('↗','No strength data yet','Log weights and reps during workouts. REPWISE will calculate estimated 1RM values from your sets.')}
    <section class="c"><b>How this is calculated</b><p class="m">Estimated 1RM = weight × (1 + reps ÷ 30). This is an estimate, not a tested maximum. Values are based only on recorded workouts.</p></section>`;
}
function rwRestDurationRow(row){
 const presets=[15,30,60,90,120,150,180,240],seconds=Math.max(15,Number(d.restDuration)||180),custom=!presets.includes(seconds),disabled=d.recommendedRestEnabled!==false;
 const options=presets.map(n=>'<option value="'+n+'" '+(seconds===n?'selected':'')+'>'+Math.floor(n/60)+':'+String(n%60).padStart(2,'0')+'</option>').join('');
 const controls='<div class="rw-rest-controls"><select class="rw-setting-select" aria-label="Default Rest Duration" data-rw="rest-duration" '+(disabled?'disabled':'')+'>'+(disabled?'<option selected>Automatic</option>':options+'<option value="custom" '+(custom?'selected':'')+'>Custom</option>')+'</select><label data-rest-custom-label '+(custom&&!disabled?'':'hidden')+'>Seconds<input type="number" min="15" step="1" inputmode="numeric" data-rest-custom value="'+seconds+'" '+(disabled?'disabled':'')+'></label><small data-rest-message role="status"></small></div>';
 return row('Default Rest Duration',disabled?'Turn off recommendations to set a default.':'Fixed rest time. Minimum 15 seconds.',controls).replace('class="rw-setting-row"','class="rw-setting-row rw-rest-duration-row '+(disabled?'is-disabled':'')+'"');
}
function rwSettingsView(){
  const row=(name,desc,control)=>`<div class="rw-setting-row"><div class="rw-setting-copy"><span>${name}</span><small>${desc}</small></div>${control}</div>`;
  const toggle=(key,on)=>`<button class="rw-switch ${on?'enabled':''}" data-rw="${key}" role="switch" aria-checked="${!!on}"><i></i></button>`;
  return `${rwHeader('Settings')}
    <div class="rw-settings-section-title">GENERAL</div><section class="rw-settings-card">
      ${row('Appearance','Follow system appearance or choose a theme',`<div class="rw-segment rw-appearance">${['system','dark','light'].map(mode=>`<button class="${(d.theme||'system')===mode?'active':''}" aria-pressed="${(d.theme||'system')===mode}" data-rw="theme|${mode}">${mode[0].toUpperCase()+mode.slice(1)}</button>`).join('')}</div>`)}
      ${row('Units','Weight and workout measurements',`<div class="rw-segment"><button class="${units==='kg'?'active':''}" data-rw="unit|kg">kg</button><button class="${units==='lb'?'active':''}" data-rw="unit|lb">lb</button></div>`)}
      ${row('Data Mode','Use your own recorded workouts and measurements',`<span class="rw-value static">Personal data</span>`)}
      ${row('Version','REPWISE app version',`<span class="rw-value static">v16.2</span>`)}
    </section>
    <div class="rw-settings-section-title">TRAINING PREFERENCES</div><section class="rw-settings-card">
      ${row('Automatic Rest Time','Start a rest timer when you complete a set',toggle('auto',d.auto!==false))}
      ${rwRestDurationRow(row)}
    </section>
    <div class="rw-settings-section-title">YOUR DATA</div><section class="rw-settings-card">
      ${row('Export Data','Download your workouts, routines and measurements',`<button class="rw-value" data-rw="export">Export JSON ↗</button>`)}
      ${row('Reset App Data','Permanently clear locally saved workout data',`<span class="rw-confirm-actions"><button class="rw-danger" data-rw="reset">${rwResetArmed?'Confirm reset':'Reset data'}</button>${rwResetArmed?'<button data-rw="reset-cancel">Cancel</button>':''}</span>`)}
    </section>
    ${new URL(document.baseURI).pathname.includes('/staging/') ? `<div class="rw-settings-section-title">STAGING TOOLS · Deferred update retry</div><section class="rw-settings-card">
      ${row('Check for updates','Check for a newer installed update',`<button type="button" class="rw-value" onclick="window.checkRepwiseUpdate?.()">Check for updates</button>`)}
      ${row('PWA diagnostics','View service worker versions',`<button type="button" class="rw-value" onclick="window.openRepwiseDiagnostics?.()">PWA diagnostics</button>`)}
    </section>` : ''}
    <p class="rw-settings-foot">REPWISE · v16.2 · Created by Aidan James<br>Workout data is stored locally on this device.</p>`;
}

// Add the prototype's progress-detail cards while preserving the original workout/anatomy behavior.
home = function(){
  const html=rwHomeBase();
  const shortcuts=`<h2>Progress</h2><div class="rw-shortcut-grid"><button class="rw-shortcut" data-rw="screen|bodyweight"><span class="rw-shortcut-icon">↗</span><span>Body Weight</span><b>${d.weightLogs&&d.weightLogs.length?`${(d.weightLogs.at(-1).value*(units==='lb'?2.20462:1)).toFixed(1)} ${units}`:'Log weight'}</b></button><button class="rw-shortcut" data-rw="screen|strength"><span class="rw-shortcut-icon">⌁</span><span>Strength Index</span><b>${d.past.length?'View progression':'Needs workout data'}</b></button></div><div class="rw-shortcut-grid"><button class="rw-shortcut" data-rw="view|lib"><span class="rw-shortcut-icon">▤</span><span>Exercise Library</span><b>Browse movements</b></button><button class="rw-shortcut" data-rw="view|stats"><span class="rw-shortcut-icon">▥</span><span>Statistics</span><b>Volume &amp; balance</b></button></div>`;
  return html+shortcuts;
};

function rwStatsView(){
  const now=Date.now(), span=per?per*864e5:Infinity;
  const cur=d.past.filter(w=>now-new Date(w.date)<span), sets=cur.flatMap(w=>w.sets||[]), vol=sets.reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  const byMuscle={},byExercise={}; sets.forEach(s=>{if(s.m)byMuscle[s.m]=(byMuscle[s.m]||0)+1;if(s.ex)byExercise[s.ex]=(byExercise[s.ex]||0)+1});
  const muscles=Object.entries(byMuscle).sort((a,b)=>b[1]-a[1]),exercises=Object.entries(byExercise).sort((a,b)=>b[1]-a[1]);
  const tile=(label,value)=>`<div class="c rw-stat-tile"><span class="m">${label}</span><b>${value}</b></div>`;
  return `<div class="rw-page-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Statistics</h1></div><div class="chips rw-periods">${[[7,'7D'],[30,'30D'],[90,'90D'],[180,'6M'],[365,'1Y'],[0,'All']].map(([v,l])=>`<button class="${per===v?'on':''}" data-rw="period|${v}">${l}</button>`).join('')}</div>
    ${sets.length?`<div class="rw-stat-grid">${tile('Workouts',cur.length)}${tile('Total Volume',`${Math.round(vol).toLocaleString()} ${units}`)}${tile('Exercises',exercises.length)}${tile('Avg Reps',(sets.reduce((a,s)=>a+(+s.reps||0),0)/sets.length).toFixed(1))}</div>
    <section class="c"><div class="rw-card-heading"><b>Training Overview</b><span class="m">${per?`Last ${per} days`:'All time'}</span></div><div class="rw-stat-highlight"><span>Most trained muscle</span><b>${muscles[0]?.[0]||'—'}</b></div><div class="rw-stat-highlight"><span>Most performed exercise</span><b>${esc(exercises[0]?.[0]||'—')}</b></div></section>
    <section class="c rw-muscle-balance"><b>Muscle Balance</b>${muscles.map(([m,n])=>`<button class="rw-muscle-stat" data-rw="muscle|${esc(m)}"><span>${esc(m)}</span><span>${Math.round(n/sets.length*100)}%</span></button><div class="rw-balance-track" aria-hidden="true"><i style="width:${n/sets.length*100}%"></i></div>`).join('')}</section>
    <section class="c"><b>Exercise Volume</b>${exercises.slice(0,8).map(([n,k])=>`<button class="rw-list-row rw-click-row" data-rw="exercise|${esc(n)}"><div><b>${esc(n)}</b><small>${k} working sets</small></div><span>›</span></button>`).join('')}</section>`:rwEmpty('▥','No Analytics Yet','Complete workouts to populate volume, muscle balance and strength progression metrics.')}`;
}

// Keep the prototype's Training entry points while using only the user's saved data.
train = function(){
  if(d.now||edit!=null)return rwTrainBase();
  if(view==='stats')return rwStatsView();
  return rwTrainBase();
};

// All nine prototype app views route through the existing bottom navigation and saved app state.
draw=function(){
  const scroll=$('v')?.scrollTop||0;
  let html;
  if(rwScreen==='bodyweight')html=rwWeightView();
  else if(rwScreen==='strength')html=rwStrengthView();
  else if(subScreen==='settings')html=rwSettingsView();
  else if(tab==='Training'&&view==='stats')html=rwStatsView();
  else html=({Home:home,Training:train,History:history}[tab]||home)();
  $('v').innerHTML=html;
  if($('a3d'))A3D.mount($('a3d'),d);
  $('n').innerHTML=['Home','Training','History'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab,${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',Training:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6',History:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'}[t]}"/></svg>${t}</button>`).join('');
  if(scroll&&rwScreen)$('v').scrollTop=0;
};

// Route changes and preferences. The main app's existing listeners continue to own workout logging.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]'); if(!b)return;
  const [action,value]=b.dataset.rw.split('|');
  if(['save-goal','edit-weight','exercise','muscle','workout','edit-workout','priority','unplanned','add-workout-exercise','rest-plus','rest-minus','rest-toggle','manual-rest','summary-done','summary-details'].includes(action))return;
  if(action==='rest-duration')return;
  if(action==='back'){const prior=rwScreen;rwScreen='';subScreen=null;view=rwPreviousView|| (prior==='library-exercise'?'lib':'');rwPreviousView='';rwResetArmed=false;scrollTo(0,0)}
  if(action==='screen'){rwScreen=value;subScreen=null;scrollTo(0,0)}
  if(action==='view'){rwScreen='';subScreen=null;view=value;tab='Training';scrollTo(0,0)}
  if(action==='theme'){d.theme=value;rwApplyAppearance(value);}
  if(action==='unit'){if(d.bw!==''&&d.bw!=null&&units!==value)d.bw=(+d.bw*(value==='lb'?2.20462:1/2.20462)).toFixed(1);if(d.goal!==''&&d.goal!=null&&units!==value)d.goal=(+d.goal*(value==='lb'?2.20462:1/2.20462)).toFixed(1);units=value;d.unit=value;}
  if(action==='auto'){d.auto=d.auto===false;}
  if(action==='rest-duration'){d.restDuration=+(b.value||180);}
  if(action==='period'){per=+value;view='stats';tab='Training';}
  if(action==='add-weight'){
    const input=$('rw-weight-input'),date=$('rw-weight-date'),v=+(input?.value||0);
    if(!v||v<=0){input?.focus();return;}
    d.weightLogs=Array.isArray(d.weightLogs)?d.weightLogs:[];
    const kg=units==='lb'?v/2.20462:v;
    d.weightLogs.push({id:String(Date.now()),value:kg,date:date?.value||new Date().toISOString().slice(0,10)});d.bw=v;
  }
  if(action==='delete-weight'){d.weightLogs=(d.weightLogs||[]).filter(x=>x.id!==value);}
  if(action==='export'){
    const backup={...d,routineDrafts:window.RepwiseRoutineBuilder?.exportDrafts()||{}};
    const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='repwise-data.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  if(action==='reset-cancel'){rwResetArmed=false;draw();return;}
  if(action==='reset'){
    if(!rwResetArmed){rwResetArmed=true;draw();return;}
    window.rxClearRest?.();
    window.RepwiseRoutineBuilder?.clearDrafts();
    d={...JSON.parse(JSON.stringify(rwFreshBase)),weightLogs:[],theme:d.theme||'system',unit:units,auto:true,restDuration:180};
    d.routines=[{id:1,n:'Default routine',days:d.days,week:d.week}];d.rid=1;
    window.REPWISE_TOAST?.('App data reset.');
    view='';edit=null;rwScreen='';subScreen=null;rwResetArmed=false;localStorage.removeItem('wl');
  }
  if(action!=='rest-duration')save();
  draw();
});
document.addEventListener('change',e=>{
  const t=e.target,box=t.closest('.rw-rest-controls');if(!box||t.disabled)return;
  const label=box.querySelector('[data-rest-custom-label]'),input=box.querySelector('[data-rest-custom]'),message=box.querySelector('[data-rest-message]');
  if(t.matches('[data-rw="rest-duration"]')){
    message.textContent='';
    if(t.value==='custom'){label.hidden=false;save();input.focus();try{input.select()}catch{}return;}
    label.hidden=true;d.restDuration=+t.value;input.value=t.value;save();return;
  }
  if(t===input){const value=Number(input.value);if(!Number.isSafeInteger(value)||value<15){message.textContent='Enter a whole number of seconds, at least 15.';input.value=String(d.restDuration||180);save();return;}message.textContent='';d.restDuration=value;save();}
});

// Add a screen-level shortcut from Settings without duplicating the native tab bar.

document.addEventListener('click',e=>{if(e.target.closest('[data-a^=\"tab,\"]')){rwScreen='';view='';rwResetArmed=false;draw();}});

// Apply the configurable rest baseline to the existing exercise-sensitive rest estimate.
const rwRestForBase=restFor;
restFor=(exercise,set)=>Math.max(30,Math.round((d.restDuration||180)*(rwRestForBase(exercise,set)/180)));

draw();

// Additional prototype detail destinations: workout records, exercise insights and muscle analytics.
let rwWorkoutId='';
let rwExerciseName='';
function rwWorkoutDetail(){
  const w=d.past.find(x=>(x.id||x.date)===rwWorkoutId)||d.past.find(x=>x.date===rwWorkoutId);
  if(!w)return `${rwHeader('Workout Details')}${rwEmpty('⌁','Workout not found','This workout may have been deleted.')}`;
  const grouped={};(w.sets||[]).forEach(s=>(grouped[s.ex]=grouped[s.ex]||[]).push(s));
  const volume=(w.sets||[]).reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  return `${rwHeader('Workout Details')}<section class="c rw-detail-hero"><div class="rw-eyebrow">COMPLETED WORKOUT</div><h2 style="margin:5px 0">${esc(w.name||'Workout')}</h2><p class="m">${day(w.date)}</p><div class="rw-stat-grid">${[['Duration',`${w.mins||0} min`],['Working Sets',(w.sets||[]).length],['Exercises',Object.keys(grouped).length],['Volume',`${Math.round(volume).toLocaleString()} ${units}`]].map(([a,b])=>`<div class="rw-stat-tile"><span class="m">${a}</span><b>${b}</b></div>`).join('')}</div></section>
  <h2>Exercises</h2>${Object.entries(grouped).map(([name,sets])=>`<section class="c"><b>${esc(name)}</b><div class="rw-set-table"><div class="rw-set-head"><span>Set</span><span>Weight</span><span>Reps</span><span>RIR</span></div>${sets.map((s,i)=>`<div class="rw-set-row"><span>${i+1}</span><span>${s.wt?rwWt(s).toFixed(1):'—'} ${units}</span><span>${s.reps||'—'}</span><span>${s.rir??'—'}</span></div>`).join('')}</div></section>`).join('')}
  ${w.notes?`<section class="c"><b>Session Notes</b><p class="m">${esc(w.notes)}</p></section>`:''}<button class="rw-secondary-action" data-rw="edit-workout|${esc(w.id||w.date)}">Edit workout</button>`;
}
function rwExerciseDetail(){
  const sets=d.past.flatMap(w=>(w.sets||[]).filter(s=>!s.w&&!s.warmup&&s.ex===rwExerciseName).map(s=>({...s,date:w.date}))).filter(s=>+s.wt>0&&+s.reps>0);
  const best=sets.reduce((a,s)=>{const e=rwWt(s)*(1+(+s.reps)/30);return !a||e>a.e?{e,s}:a},null);
  const volume=sets.reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  const rir={0:0,1:0,'2+':0};sets.forEach(s=>{const r=s.rir===''||s.rir==null?2:+s.rir;rir[r<=0?0:r===1?1:'2+']++});
  const pct=k=>sets.length?Math.round(rir[k]/sets.length*100):0;
  const points=sets.slice().sort((a,b)=>new Date(a.date)-new Date(b.date)).map(s=>rwWt(s)*(1+(+s.reps)/30));
  return `${rwHeader('Exercise Insights')}<section class="c"><div class="rw-eyebrow">EXERCISE</div><h2 style="margin:5px 0">${esc(rwExerciseName)}</h2><div class="rw-stat-grid"><div class="rw-stat-tile"><span class="m">Total Sets</span><b>${sets.length}</b></div><div class="rw-stat-tile"><span class="m">Total Volume</span><b>${Math.round(volume).toLocaleString()} ${units}</b></div><div class="rw-stat-tile"><span class="m">Heaviest Weight</span><b>${sets.length?Math.max(...sets.map(s=>rwWt(s))).toFixed(1):'—'} ${units}</b></div><div class="rw-stat-tile"><span class="m">Estimated 1RM</span><b>${best?best.e.toFixed(1):'—'} ${units}</b></div></div></section>
  <section class="c"><b>Estimated 1RM Trend</b>${points.length>1?rwMiniChart(points,'#8B5CF6'):rwEmpty('↗','Not enough data','Log this exercise across multiple sessions to see a progression trend.')}</section>
  <section class="c"><b>Effort Distribution</b>${[['Failure · 0 RIR',0,'#6D28D9'],['1 rep left · 1 RIR',1,'#8B5CF6'],['2+ reps left', '2+','#C4B5FD']].map(([l,k,c])=>`<div class="rw-progress-label"><span>${l}</span><span>${pct(k)}%</span></div><div class="bar"><i style="width:${pct(k)}%;background:${c}"></i></div>`).join('')}<p class="m">RIR = repetitions in reserve. Percentages use your recorded sets.</p></section>
  ${best?`<section class="c"><b>Best Recorded Set</b><p class="m">${best.s.wt} ${best.s.unit||units} × ${best.s.reps} reps · ${day(best.s.date)}</p><p class="m">Estimated 1RM uses Epley: weight × (1 + reps ÷ 30).</p></section>`:''}`;
}
function rwMuscleDetail(){
  const muscle=rwExerciseName;
  const sets=d.past.flatMap(w=>(w.sets||[]).filter(s=>s.m===muscle).map(s=>({...s,date:w.date}))).filter(s=>new Date(s.date)>Date.now()-30*864e5);
  const workouts=new Set(sets.map(s=>s.date)).size,volume=sets.reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  return `${rwHeader(`${esc(muscle)} Statistics`)}<div class="rw-stat-grid"><div class="rw-stat-tile c"><span class="m">Sets · 30D</span><b>${sets.length}</b></div><div class="rw-stat-tile c"><span class="m">Training Days</span><b>${workouts}</b></div><div class="rw-stat-tile c"><span class="m">Volume</span><b>${Math.round(volume).toLocaleString()}</b></div><div class="rw-stat-tile c"><span class="m">Exercises</span><b>${new Set(sets.map(s=>s.ex)).size}</b></div></div>${sets.length?sets.slice().reverse().map(s=>`<div class="rw-list-row"><div><b>${esc(s.ex)}</b><small>${day(s.date)} · ${s.wt||'—'} ${s.unit||units} × ${s.reps||'—'}</small></div></div>`).join(''):rwEmpty('↗','No recent muscle data','This group will appear here after you log training sets attributed to it.')}`;
}

// Extend the detailed measurement history with goal and edit controls.
const rwWeightViewBase=rwWeightView;
rwWeightView=function(){
  let html=rwWeightViewBase();
  const goal=+(d.weightGoalKg||0),factor=units==='lb'?2.20462:1;
  html=html.replace('<div class="rw-detail-change', `<div class="rw-goal-line">Goal: ${goal?(goal*factor).toFixed(1)+' '+units:'Not set'}</div><div class="rw-detail-change`);
  html=html.replace("${rwMiniChart(logs.map(x=>x.value*factor),'#C4B5FD',units)}", "${rwMiniChart(logs.map(x=>x.value*factor),'#C4B5FD',units,goal?goal*factor:null)}");
  html=html.replace('<button class="go" data-rw="add-weight">Save measurement</button>', '<label class="rw-field" style="margin-top:9px">Goal weight ('+units+')<input id="rw-goal-input" type="number" step="0.1" min="0" value="'+(goal?(goal*factor).toFixed(1):'')+'" placeholder="Optional goal"></label><button class="rw-secondary-action" data-rw="save-goal">Save goal</button><button class="go" data-rw="add-weight">Save measurement</button>');
  html=html.replace(/<button class="rw-icon-button" data-rw="delete-weight\|([^"]+)" aria-label="Delete measurement">×<\/button>/g, '<button class="rw-icon-button" data-rw="edit-weight|$1" aria-label="Edit measurement">✎</button><button class="rw-icon-button" data-rw="delete-weight|$1" aria-label="Delete measurement">×</button>');
  return html;
};

// Expand the existing home screen with the six most recent exercise insights.
const rwHomeWithProgress=home;
home=function(){
  let html=rwHomeWithProgress();
  const recent=[];const seen=new Set();
  for(const w of d.past){for(const s of w.sets||[]){if(s.ex&&!seen.has(s.ex)){seen.add(s.ex);recent.push(s.ex);if(recent.length===6)break;}}if(recent.length===6)break;}
  const insight=`<h2>Exercise Insights</h2>${recent.length?`<div class="rw-insight-list">${recent.map(n=>{const count=d.past.flatMap(w=>w.sets||[]).filter(s=>s.ex===n).length;return `<button class="rw-insight-row" data-rw="exercise|${esc(n)}"><span><b>${esc(n)}</b><small>${count} recorded sets</small></span><span>›</span></button>`}).join('')}</div>`:rwEmpty('⌁','No exercise insights yet','Complete workouts to see your six most recently performed exercises.')}`;
  return html+insight;
};

// Keep routine state isolated: save the active routine before switching to another one.
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-x^="rt|"]'); if(!t)return;
  const current=d.routines?.find(r=>r.id===d.rid);
  if(current){current.days=JSON.parse(JSON.stringify(d.days));current.week=[...d.week];save();}
},true);

// Attach stable identifiers to newly completed workouts and sets.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a="finish"]');if(!b)return;
  setTimeout(()=>{if(d.past[0]){d.past[0].id=d.past[0].id||`w-${Date.now()}`;d.past[0].sets=(d.past[0].sets||[]).map((s,i)=>({...s,id:s.id||`s-${Date.now()}-${i}`}));save();draw();}},0);
});

// Add route cases to the main enhanced renderer.
const rwDrawComplete=draw;
draw=function(){
  if(rwScreen==='workout-detail'){$('v').innerHTML=rwWorkoutDetail();}
  else if(rwScreen==='exercise-detail'){$('v').innerHTML=rwExerciseDetail();}
  else if(rwScreen==='muscle-detail'){$('v').innerHTML=rwMuscleDetail();}
  else return rwDrawComplete();
  $('n').innerHTML=['Home','Training','History'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab,${t}">${t}</button>`).join('');
};

// Extra actions for editable measurements and drill-down analytics.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]');if(!b||b.matches('select,input,textarea'))return;
  const [a,v]=b.dataset.rw.split('|');
  if(a==='save-goal'){
    const x=+($('rw-goal-input')?.value||0);d.weightGoalKg=x>0?(units==='lb'?x/2.20462:x):0;d.goal=x>0?x:'';
  }
  if(a==='edit-weight'){
    const x=d.weightLogs?.find(z=>z.id===v);if(x){const n=prompt(`Edit weight (${units})`,(x.value*(units==='lb'?2.20462:1)).toFixed(1));if(n!==null&&+n>0)x.value=units==='lb'?+n/2.20462:+n;}
  }
  if(a==='exercise'){rwExerciseName=v;rwPreviousView=view;rwScreen='exercise-detail';}
  if(a==='muscle'){rwExerciseName=v;rwPreviousView=view;rwScreen='muscle-detail';}
  if(a==='workout'){rwWorkoutId=v;rwPreviousView=view;rwScreen='workout-detail';}
  if(a==='edit-workout'){ew=v;rwScreen='';tab='History';}
  if(a==='save-goal'||a==='edit-weight'){save();}
  save();draw();
});

// A tappable latest-session card and workout detail shortcut on Training.
const rwTrainWithRecent=train;
train=function(){
  let html=rwTrainWithRecent();
  if(d.now||edit!=null||view==='lib'||view==='stats')return html;
  const w=d.past[0];
  const card=w?`<section class="c rw-latest-session" data-rw="workout|${esc(w.id||w.date)}"><div class="rw-eyebrow">MOST RECENT WORKOUT</div><div class="rw-card-heading"><b>${esc(w.name||'Workout')}</b><span class="rw-chevron">›</span></div><p class="m">${day(w.date)} · ${w.mins||0} min · ${(w.sets||[]).length} sets · ${new Set((w.sets||[]).map(s=>s.ex)).size} exercises</p></section>`:rwEmpty('⌁','No completed workouts yet','Finish your first session and it will appear here.');
  return html+`<h2>Most Recent Workout</h2>${card}`;
};

// Make workout dates and history summaries open the shared workout-detail screen.
const rwHistoryBase=history;
history=function(){
  let html=rwHistoryBase();
  const rows=d.past.map(w=>`<button class="rw-history-session" data-rw="workout|${esc(w.id||w.date)}"><span><b>${esc(w.name||'Workout')}</b><small>${day(w.date)} · ${(w.sets||[]).length} sets · ${w.mins||0} min</small></span><span>›</span></button>`).join('');
  return html+`<h2>Workout Details</h2>${rows||rwEmpty('⌁','No workout history','Completed workouts will appear here.')}`;
};

// The latest render function now includes all detail routes and the enriched Home/Training/History screens.
draw=function(){
  if(rwScreen==='workout-detail')$('v').innerHTML=rwWorkoutDetail();
  else if(rwScreen==='exercise-detail')$('v').innerHTML=rwExerciseDetail();
  else if(rwScreen==='muscle-detail')$('v').innerHTML=rwMuscleDetail();
  else {
    const scroll=$('v')?.scrollTop||0;
    let html;
    if(rwScreen==='bodyweight')html=rwWeightView();
    else if(rwScreen==='strength')html=rwStrengthView();
    else if(subScreen==='settings')html=rwSettingsView();
    else if(tab==='Training'&&view==='stats')html=rwStatsView();
    else html=({Home:home,Training:train,History:history}[tab]||home)();
    $('v').innerHTML=html;
    if($('a3d'))A3D.mount($('a3d'),d);
    if(scroll&&rwScreen)$('v').scrollTop=0;
  }
  $('n').innerHTML=['Home','Training','History'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab,${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',Training:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6',History:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'}[t]}"/></svg>${t}</button>`).join('');
};

draw();

// Unplanned sessions and exercise additions are available from the same workout logger.
const rwHomeFull=home;
home=function(){return rwHomeFull()+`<button class="rw-secondary-action" data-rw="unplanned">＋ Start an unplanned workout</button>`;};
function rwWorkoutSummary(){
  const w=d.past.find(x=>(x.id||x.date)===rwWorkoutId)||d.past[0];
  if(!w)return `${rwHeader('Workout Complete')}${rwEmpty('✓','Session saved','Your completed workout has been saved.')}`;
  const sets=w.sets||[],volume=sets.reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  return `${rwHeader('Workout Complete')}<section class="c rw-complete-card"><div class="rw-complete-mark">✓</div><div class="rw-eyebrow">SESSION SAVED</div><h2>${esc(w.name||'Workout')}</h2><p class="m">${day(w.date)}</p><div class="rw-stat-grid"><div class="rw-stat-tile"><span class="m">Duration</span><b>${w.mins||0} min</b></div><div class="rw-stat-tile"><span class="m">Exercises</span><b>${new Set(sets.map(s=>s.ex)).size}</b></div><div class="rw-stat-tile"><span class="m">Working Sets</span><b>${sets.length}</b></div><div class="rw-stat-tile"><span class="m">Volume</span><b>${Math.round(volume).toLocaleString()} ${units}</b></div></div></section><button class="go" data-rw="summary-done">Done</button><button class="rw-secondary-action" data-rw="summary-details">View workout details</button>`;
}

// Enhance the active workout view with a searchable add-exercise control.
const rwTrainWithControls=train;
train=function(){
  const html=rwTrainWithControls();
  if(!d.now)return html;
  const options=M.flatMap(m=>(LIB[m]||'').split(',').map(n=>({n:n.trim(),m}))).filter(x=>x.n);
  return html+`<section class="c rw-session-context"><b>Session Context</b><div class="rw-form-row"><label class="rw-field">How do you feel?<select id="rw-feel"><option value="">Choose (optional)</option><option>Great</option><option>Good</option><option>Average</option><option>Tired</option><option>Low energy</option></select></label><label class="rw-field">Starting body weight<input value="${esc(d.bw||'')}" disabled placeholder="Not recorded"></label></div><label class="rw-field" style="margin-top:9px">Session notes<textarea id="rw-session-notes" rows="2" placeholder="Energy, sleep, cues...">${esc(d.now.notes||'')}</textarea></label></section><section class="c rw-add-exercise"><b>Add Exercise</b><p class="m">Add another movement to this session.</p><select id="rw-workout-exercise">${options.map(x=>`<option value="${esc(x.n)}" data-muscle="${esc(x.m)}">${esc(x.n)} · ${esc(x.m)}</option>`).join('')}</select><button class="rw-secondary-action" data-rw="add-workout-exercise">＋ Add to workout</button><div class="rw-manual-rest"><label class="rw-field">Manual rest<select id="rw-manual-rest-seconds"><option value="60">1:00</option><option value="90">1:30</option><option value="120">2:00</option><option value="180" selected>3:00</option><option value="240">4:00</option></select></label><button class="rw-secondary-action" data-rw="manual-rest">Start rest timer</button></div></section>`;
};

// Replace the simple rest panel with adjustable, pausable controls while preserving the timer.
let rwPausedRemaining=0;
tick=function(){
  const running=rest>0,l=running?Math.max(0,Math.ceil((rest-Date.now())/1000)):rwPausedRemaining;
  if(!running&&!rwPausedRemaining){$('r').innerHTML='';return;}
  $('r').innerHTML=`<div class="c rw-rest-card"><div class="f"><span>Rest <b>${Math.floor(l/60)}:${String(l%60).padStart(2,'0')}</b>${running?'':' · Paused'}</span><div class="rw-rest-actions"><button data-rw="rest-minus">−30</button><button data-rw="rest-plus">+30</button><button data-rw="rest-toggle">${running?'Pause':'Resume'}</button><button data-a="skip">Skip</button></div></div>${bar(restLen?Math.max(0,l/restLen*100):0,'#8B5CF6')}</div>`;
};

// Keep the active routine's edits durable on every navigation or refresh.
document.addEventListener('click',e=>{
  const current=d.routines?.find(r=>r.id===d.rid);
  if(current){current.days=JSON.parse(JSON.stringify(d.days));current.week=[...d.week];save();}
},true);
window.addEventListener('beforeunload',()=>{
  const current=d.routines?.find(r=>r.id===d.rid);
  if(current){current.days=JSON.parse(JSON.stringify(d.days));current.week=[...d.week];save();}
});

// Workout and rest controls.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]');if(!b)return;
  const [a,v]=b.dataset.rw.split('|');
  if(a==='unplanned'){
    d.now={id:`wip-${Date.now()}`,name:'Unplanned Workout',start:Date.now(),ex:[],notes:'',routineId:null};
    tab='Training';subScreen=null;rwScreen='';view='';rest=0;rwPausedRemaining=0;scrollTo(0,0);
  }
  if(a==='add-workout-exercise'&&d.now){
    const select=$('rw-workout-exercise'),name=select?.value||'';
    const muscle=select?.selectedOptions?.[0]?.dataset.muscle||'Other';
    if(name&&!d.now.ex.some(x=>x.n===name))d.now.ex.push({n:name,m:muscle,t:'8-12 reps',sets:[{id:`s-${Date.now()}`,wt:'',reps:'',rir:'',note:''}]});
  }
  if(a==='rest-plus'&&rest){rest+=30000;restLen+=30;}
  if(a==='rest-minus'&&rest){rest=Math.max(Date.now()+1000,rest-30000);restLen=Math.max(30,restLen-30);}
  if(a==='rest-toggle'){
    if(rest){rwPausedRemaining=Math.max(0,Math.ceil((rest-Date.now())/1000));rest=0;}
    else if(rwPausedRemaining){rest=Date.now()+rwPausedRemaining*1000;rwPausedRemaining=0;}
  }
  if(a==='summary-done'){rwScreen='';rwWorkoutId='';tab='Home';subScreen=null;}
  if(a==='summary-details'){rwScreen='workout-detail';}
  if(a==='workout')rwWorkoutId=v;
  if(a==='exercise'){rwExerciseName=v;rwPreviousView=view;rwScreen='exercise-detail';}
  if(a==='muscle'){rwExerciseName=v;rwPreviousView=view;rwScreen='muscle-detail';}
  if(a==='edit-workout'){ew=v;rwScreen='';tab='History';}
  if(['unplanned','add-workout-exercise','rest-plus','rest-minus','rest-toggle','manual-rest','summary-done','summary-details','workout','exercise','muscle','edit-workout'].includes(a)){save();tick();draw();}
});

// After a completed session, attach stable IDs and show a completion summary.
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-a="finish"]'))return;
  setTimeout(()=>{
    const w=d.past[0];if(!w)return;
    w.id=w.id||`w-${Date.now()}`;w.sets=(w.sets||[]).map((s,i)=>({...s,id:s.id||`s-${Date.now()}-${i}`}));
    rwWorkoutId=w.id;rwScreen='workout-summary';save();draw();
  },0);
});

// Final draw dispatcher includes the completion summary and all drill-down screens.
const rwDrawBeforeSummary=draw;
draw=function(){
  if(rwScreen==='workout-summary')$('v').innerHTML=rwWorkoutSummary();
  else if(rwScreen==='workout-detail')$('v').innerHTML=rwWorkoutDetail();
  else if(rwScreen==='exercise-detail')$('v').innerHTML=rwExerciseDetail();
  else if(rwScreen==='muscle-detail')$('v').innerHTML=rwMuscleDetail();
  else {
    let html;
    if(rwScreen==='bodyweight')html=rwWeightView();
    else if(rwScreen==='strength')html=rwStrengthView();
    else if(subScreen==='settings')html=rwSettingsView();
    else if(tab==='Training'&&view==='stats')html=rwStatsView();
    else html=({Home:home,Training:train,History:history}[tab]||home)();
    $('v').innerHTML=html;
    if($('a3d'))A3D.mount($('a3d'),d);
  }
  $('n').innerHTML=['Home','Training','History'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab,${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',Training:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6',History:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'}[t]}"/></svg>${t}</button>`).join('');
};

// Ensure the app redraws when a secondary action changes its route.
draw();

// Broaden the built-in movement catalogue and muscle filters without adding a Nutrition tab.
const rwExtraLibrary={
  Chest:'Flat Dumbbell Press,Decline Barbell Bench Press,Decline Dumbbell Press,Smith Machine Bench Press,Smith Incline Bench Press,Single Arm Cable Fly,Low to High Cable Fly,High to Low Cable Fly,Plate Loaded Chest Press,Wide Grip Bench Press,Close Grip Bench Press,Barbell Floor Press,Neutral Grip Dumbbell Press,Ring Push Up,Svend Press',
  Shoulders:'Seated Barbell Press,Standing Barbell Press,Machine Lateral Raise,Cable Rear Delt Fly,Reverse Pec Deck,Leaning Cable Lateral Raise,Lu Raise,Bradford Press,Push Press,Landmine Shoulder Press,High Incline Dumbbell Press,Prone Y Raise,External Rotation,Cuban Press,Scaption Raise',
  Triceps:'Rope Pushdown,Straight Bar Pushdown,Single Arm Cable Pushdown,Overhead Dumbbell Extension,JM Press,Close Grip Bench Press,Diamond Push Up,Reverse Grip Pushdown,Cable Kickback,Dumbbell Kickback,Machine Dip,Rolling Dumbbell Extension,Incline Skull Crusher, Tate Press, Cross Body Cable Extension',
  Back:'Chest Supported T-Bar Row,Seal Row,Meadows Row,Single Arm Cable Row,Wide Grip Seated Row,Close Grip Pulldown,Neutral Grip Pulldown,Straight Arm Pulldown,Assisted Pull Up,Weighted Pull Up,Inverted Row,Machine High Row,Machine Low Row,Landmine Row,Renegade Row',
  Biceps:'EZ Bar Curl,Preacher Machine Curl,Concentration Curl,Cable Bayesian Curl,High Cable Curl,Spider Dumbbell Curl,Reverse Curl,Zottman Curl,Cross Body Hammer Curl,Drag Curl,Incline Hammer Curl,Machine Preacher Curl,Behind Body Cable Curl,Single Arm Cable Curl,21s Curl',
  Quads:'Front Squat,Pause Squat,Tempo Squat,Bulgarian Split Squat,Walking Lunge,Reverse Lunge,Step Up,Smith Machine Squat,Leg Press Narrow Stance,Leg Press High Foot,Spanish Squat,Sissy Squat,Heels Elevated Goblet Squat,Single Leg Extension,Assisted Pistol Squat',
  Hamstrings:'Seated Leg Curl,Lying Leg Curl,Single Leg Curl,Good Morning,Stiff Leg Deadlift,Deficit Romanian Deadlift,Single Leg Romanian Deadlift,Nordic Curl,Glute Ham Raise,Slider Leg Curl,Cable Pull Through,45 Degree Back Extension,Reverse Hyper,Single Leg Hip Hinge,Barbell Good Morning',
  Glutes:'Barbell Glute Bridge,Single Leg Hip Thrust,Cable Hip Abduction,Machine Hip Abduction,Smith Machine Hip Thrust,Step Up Glute Bias,Curtsy Lunge,Reverse Hyperextension,45 Degree Hip Extension,Single Leg Glute Bridge,Quadruped Kickback,Standing Cable Kickback,Deficit Reverse Lunge,Sumo Deadlift,Wide Stance Leg Press',
  Calves:'Standing Calf Raise,Donkey Calf Raise,Leg Press Calf Press,Single Leg Calf Raise,Seated Dumbbell Calf Raise,Smith Machine Calf Raise,Calf Press on Hack Squat,Bodyweight Calf Raise,Deficit Calf Raise,Bent Knee Calf Raise, Tibialis Raise,Toe Raise,Single Leg Seated Calf Raise,Jump Rope Calf Bounce,Farmer Walk on Toes',
  Abs:'Decline Sit Up,Weighted Crunch,Hanging Leg Raise,Captains Chair Knee Raise,Reverse Crunch,Ab Wheel Rollout,Dead Bug,Hollow Body Hold,Plank,Side Plank,Pallof Press,Cable Woodchop,Landmine Rotation,Dragon Flag,Stability Ball Crunch'
};
Object.entries(rwExtraLibrary).forEach(([muscle,list])=>{const existing=(LIB[muscle]||'').split(',').map(x=>x.trim()).filter(Boolean);const seen=new Set(existing.map(x=>x.toLowerCase()));list.split(',').map(x=>x.trim()).forEach(x=>{if(!seen.has(x.toLowerCase())){existing.push(x);seen.add(x.toLowerCase());}});LIB[muscle]=existing.join(',');});
const rwNewGroups={
  'Upper Back':'Barbell Shrug,Dumbbell Shrug,Chest Supported Row,Seal Row,Face Pull,Reverse Pec Deck,High Row,Wide Grip Cable Row,Prone Y Raise,Trap 3 Raise',
  Lats:'Lat Pulldown,Neutral Grip Pulldown,Close Grip Pulldown,Straight Arm Pulldown,Pull Up,Chin Up,Single Arm Pulldown,Machine Pullover,Cable Pullover,Assisted Pull Up',
  Forearms:'Wrist Curl,Reverse Wrist Curl,Farmer Carry,Dead Hang,Plate Pinch,Reverse Curl,Behind Back Wrist Curl,Gripper Hold,Barbell Finger Curl,Thick Grip Hold',
  Adductors:'Adductor Machine,Copenhagen Plank,Standing Cable Adduction,Side Lying Adduction,Sumo Squat',
  Abductors:'Abductor Machine,Standing Cable Abduction,Side Lying Leg Raise,Banded Lateral Walk,Clamshell',
  Cardio:'Treadmill Run,Incline Walk,Stationary Bike,Rowing Machine,Elliptical,Stair Climber,Jump Rope,Air Bike',
  Erectors:'Back Extension,45 Degree Back Extension,Good Morning,Deadlift,Bird Dog,Reverse Hyper,Superman Hold',
  Obliques:'Side Plank,Cable Woodchop,Landmine Rotation,Pallof Press,Russian Twist,Side Bend',
  Neck:'Neck Flexion,Neck Extension,Neck Lateral Flexion,Neck Isometric Hold',
  Trapezius:'Barbell Shrug,Dumbbell Shrug,Smith Machine Shrug,Trap 3 Raise,Prone Y Raise,Farmer Carry',
  'Rotator Cuff':'Cable External Rotation,Band External Rotation,Side Lying External Rotation,Face Pull,Prone W Raise'
};
Object.entries(rwNewGroups).forEach(([m,list])=>{if(!M.includes(m))M.push(m);LIB[m]=list;});
Object.assign(BASE,{'Upper Back':42,Lats:42,Forearms:30,Adductors:42,Abductors:42,Cardio:24,Erectors:48,Obliques:28,Neck:24,Trapezius:42,'Rotator Cuff':24});

// Statistics include all requested time windows, previous-period comparison, favorites and priority muscles.
function rwCompactRows(items,render,label){
 const first=items.slice(0,3).map(render).join(''),rest=items.slice(3);
 return first+(rest.length?'<details class="rw-more-rows"><summary>See all '+label+'</summary>'+rest.map(render).join('')+'</details>':'');
}
rwStatsView=function(){
  const now=Date.now(),span=per?per*864e5:Infinity;
  const inRange=(a,b)=>d.past.filter(w=>{const age=now-new Date(w.date).getTime();return age>=a&&age<b;});
  const cur=per?inRange(0,span):d.past,prev=per?inRange(span,span*2):[];
  const sets=cur.flatMap(w=>(w.sets||[]).filter(s=>!s.w&&!s.warmup)),allSets=d.past.flatMap(w=>(w.sets||[]).filter(s=>!s.w&&!s.warmup)),volume=ss=>ss.reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);
  const byMuscle={},byMuscleVolume={},byEx={};sets.forEach(s=>{const parts=Array.isArray(s.muscles)&&s.muscles.length?s.muscles:(window.RX_MUSCLE_WEIGHTS?window.RX_MUSCLE_WEIGHTS(s.ex,s.m):[{m:s.m,w:1}]);parts.forEach(part=>{const muscle=typeof part==='string'?part:part.m,weight=typeof part==='string'?.45:(+part.w||.45);if(muscle){byMuscle[muscle]=(byMuscle[muscle]||0)+weight;byMuscleVolume[muscle]=(byMuscleVolume[muscle]||0)+rwWt(s)*(+s.reps||0)*weight;}});if(s.ex)byEx[s.ex]=(byEx[s.ex]||0)+1;});
  const muscles=Object.entries(byMuscle).sort((a,b)=>b[1]-a[1]),exercises=Object.entries(byEx).sort((a,b)=>b[1]-a[1]);

  const priorities=d.priorityMuscles||[];
  const orderedMuscles=muscles.slice().sort((a,b)=>Number(priorities.includes(b[0]))-Number(priorities.includes(a[0]))||b[1]-a[1]);
  const tile=(l,v)=>`<div class="c rw-stat-tile"><span class="m">${l}</span><b>${v}</b></div>`;
  const periodLabels=[[7,'1W'],[30,'1M'],[90,'3M'],[180,'6M'],[365,'1Y'],[0,'All']];
  return `<div class="rw-page-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Statistics</h1></div><div class="chips rw-periods">${periodLabels.map(([v,l])=>`<button class="${per===v?'on':''}" data-rw="period|${v}">${l}</button>`).join('')}</div>
  ${sets.length?`<div class="rw-stat-grid">${tile('Total Workouts',cur.length)}${tile('Total Volume',`${Math.round(volume(sets)).toLocaleString()} ${units}`)}${tile('Total Exercises',new Set(sets.map(s=>s.ex)).size)}${tile('Average Reps / Set',(sets.reduce((a,s)=>a+(+s.reps||0),0)/sets.length).toFixed(1))}</div><p class="m rw-period-compare">${per?`Previous equivalent period: ${prev.length} workouts · ${Math.round(volume(prev.flatMap(w=>(w.sets||[]).filter(s=>!s.w&&!s.warmup)))).toLocaleString()} ${units} volume`:'All recorded time'}</p>
  <section class="c"><b>Training Highlights</b><div class="rw-stat-highlight"><span>Most trained muscle</span><b>${esc(muscles[0]?.[0]||'—')}</b></div><div class="rw-stat-highlight"><span>Most performed exercise</span><b>${esc(exercises[0]?.[0]||'—')}</b></div></section>
  <section class="c"><b>Priority Muscles</b><p class="m">Choose the muscle groups you want to monitor. This does not change your routines.</p><div class="rw-priority-grid">${M.map(m=>`<button class="rw-priority-chip ${priorities.includes(m)?'selected':''}" data-rw="priority|${esc(m)}">${esc(m)}</button>`).join('')}</div></section>
  <section class="c rw-muscle-balance"><b>Muscle Balance</b>${rwCompactRows(muscles,([m,n])=>`<button class="rw-muscle-stat" data-rw="muscle|${esc(m)}"><span>${esc(m)}</span><span>${Math.round(n/sets.length*100)}%</span></button><div class="rw-balance-track" aria-hidden="true"><i style="width:${n/sets.length*100}%"></i></div>`,'muscle balance')}</section>
  <section class="c"><b>Muscle Group Statistics</b>${rwCompactRows(orderedMuscles,([m,n])=>`<button class="rw-list-row rw-click-row" data-rw="muscle|${esc(m)}"><span><b>${esc(m)}</b><small>${n.toFixed(1)} effective sets · ${Math.round(byMuscleVolume[m]||0).toLocaleString()} ${units} weighted volume</small></span><span>›</span></button>`,'muscle group statistics')}</section>
  <section class="c"><b>Exercise Frequency</b>${rwCompactRows(exercises,([n,k])=>`<button class="rw-list-row rw-click-row" data-rw="exercise|${esc(n)}"><span><b>${esc(n)}</b><small>${k} working sets</small></span><span>›</span></button>`,'exercise frequency')}</section>`:rwEmpty('▥','No Analytics Yet','Complete workouts to populate volume, exercise frequency, muscle balance and effort metrics.')}`;
};

// Update the recorded-weight summary and retain goal information in the same unit as the visible input.

// Priority selections, unit-aware weight goals, and paused-rest skip behavior.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]');if(b){const [a,v]=b.dataset.rw.split('|');
    if(a==='priority'){d.priorityMuscles=Array.isArray(d.priorityMuscles)?d.priorityMuscles:[];d.priorityMuscles=d.priorityMuscles.includes(v)?d.priorityMuscles.filter(x=>x!==v):[...d.priorityMuscles,v];save();draw();}
  }
  if(e.target.closest('[data-a="skip"]')){rwPausedRemaining=0;rest=0;tick();}
});

// Render a goal reference and a simple progress-to-goal indicator on the body-weight chart.
const rwWeightViewBeforeGoal=rwWeightView;
rwWeightView=function(){
  let html=rwWeightViewBeforeGoal();
  const logs=(d.weightLogs||[]).slice().sort((a,b)=>new Date(a.date)-new Date(b.date));
  const goal=+(d.weightGoalKg||0),factor=units==='lb'?2.20462:1;
  if(goal&&logs.length){
    const current=logs.at(-1).value*factor,g=goal*factor;
    html=html.replace(/<div class="rw-goal-line">[^<]*<\/div>/,`<div class="rw-goal-line">Goal: ${g.toFixed(1)} ${units} · ${Math.abs(current-g).toFixed(1)} ${units} ${current>g?'above':'below'} goal</div>`);
    const vals=logs.map(x=>x.value*factor),min=Math.min(...vals,g),max=Math.max(...vals,g),range=max-min||1,y=112-12-(g-min)*(112-24)/range;
    html=html.replace('</svg>',`<line x1="12" y1="${y.toFixed(1)}" x2="308" y2="${y.toFixed(1)}" stroke="#22C55E" stroke-width="1.5" stroke-dasharray="5 4"/><\/svg>`);
  }
  return html;
};

// Make the last completed session on Home open the same full detail view as History.
const rwHomeBeforeLastCard=home;
home=function(){
  const html=rwHomeBeforeLastCard();
  const w=d.past[0];
  if(!w)return html;
  return html+`<button class="rw-home-last-session" data-rw="workout|${esc(w.id||w.date)}"><span><small>OPEN LAST SESSION</small><b>${esc(w.name||'Workout')}</b><em>${day(w.date)} · ${(w.sets||[]).length} sets · ${w.mins||0} min</em></span><span>›</span></button>`;
};

// Ensure the selected routine remains independent even when a user refreshes immediately after editing.
window.addEventListener('pagehide',()=>{const r=d.routines?.find(x=>x.id===d.rid);if(r){r.days=JSON.parse(JSON.stringify(d.days));r.week=[...d.week];save();}});

draw();

// Exercise Library: searchable across all groups, with richer custom-exercise fields.
libView=function(){
  const options=M.map(m=>`<option>${esc(m)}</option>`).join('');
  return `<div class="rw-page-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Exercise Library</h1></div>
    <input id="q" value="${esc(q)}" placeholder="Search exercise or muscle group" aria-label="Search all exercises">
    <div class="chips">${['All','Favorites','Custom','Barbell','Dumbbell','Machine','Cable','Bodyweight'].map(f=>B('flt|'+f,f,flt===f)).join('')}</div>
    <div class="rw-library-count m">${M.flatMap(m=>(LIB[m]||'').split(',')).length} movements across ${M.length} muscle groups</div>
    <section class="c rw-custom-form"><b>Create Custom Exercise</b><input id="cn" placeholder="Exercise name"><div class="rw-form-row"><label class="rw-field">Main muscle group<select id="cm">${options}</select></label><label class="rw-field">Equipment<select id="ce"><option>Dumbbell</option><option>Barbell</option><option>Machine</option><option>Cable</option><option>Bodyweight</option></select></label></div><div class="rw-form-row"><label class="rw-field">Primary muscles<input id="cp" placeholder="e.g. chest, triceps"></label><label class="rw-field">Secondary muscles<input id="cs" placeholder="e.g. front delts"></label></div><label class="rw-field">Description (optional)<input id="cd" placeholder="Movement notes"></label>${B('new','＋ Add Exercise',true)}</section>
    <div id="ll">${libList()}</div>`;
};

// Attach optional custom exercise metadata after the existing library handler creates the record.
let rwCustomMetadata={};
document.addEventListener('click',e=>{const b=e.target.closest('[data-x="new"]');if(!b)return;rwCustomMetadata={primary:$('cp')?.value||'',secondary:$('cs')?.value||'',description:$('cd')?.value||''};},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-x="new"]');if(!b)return;
  setTimeout(()=>{
    const item=d.custom?.at(-1);if(!item)return;
    item.primary=rwCustomMetadata.primary||item.m;item.secondary=rwCustomMetadata.secondary;item.description=rwCustomMetadata.description;
    save();draw();
  },0);
});

// Save session notes and perceived readiness as part of the centralized workout record.
document.addEventListener('input',e=>{
  if(e.target.id==='rw-session-notes'&&d.now){d.now.notes=e.target.value;save();}
});
document.addEventListener('change',e=>{
  if(e.target.id==='rw-feel'&&d.now){d.now.feel=e.target.value;save();}
});
let rwPendingNotes='',rwPendingFeel='';
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]');if(!b)return;
  const [a,v]=b.dataset.rw.split('|');
  if(a==='manual-rest'){
    const seconds=+($('rw-manual-rest-seconds')?.value||180);restLen=seconds;rwPausedRemaining=0;rest=Date.now()+seconds*1000;tick();
  }
  if(a==='unplanned'&&d.now){d.now.notes='';d.now.feel='';}
  if(a==='add-workout-exercise'||a==='manual-rest'){save();tick();draw();}
});

// Add completion metadata that the original finish handler cannot retain after it clears the active session.
document.addEventListener('click',e=>{if(e.target.closest('[data-a="finish"]')){rwPendingNotes=d.now?.notes||'';rwPendingFeel=d.now?.feel||'';}},true);
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-a="finish"]'))return;
  setTimeout(()=>{const w=d.past[0];if(w){w.notes=rwPendingNotes;w.feel=rwPendingFeel;save();}},0);
});

// Keep the most recent workout card and Home shortcuts available after the final screen overrides.
draw();

// Preserve a usable Priority Muscles control even before the first workout is logged.
const rwStatsBeforeEmptyPriority=rwStatsView;
rwStatsView=function(){
  let html=rwStatsBeforeEmptyPriority();
  if(!d.past.flatMap(w=>w.sets||[]).length){
    const priorities=d.priorityMuscles||[];
    html+=`<section class="c"><b>Priority Muscles</b><p class="m">Choose groups to monitor. This does not change your routines.</p><div class="rw-priority-grid">${M.map(m=>`<button class="rw-priority-chip ${priorities.includes(m)?'selected':''}" data-rw="priority|${esc(m)}">${esc(m)}</button>`).join('')}</div></section>`;
  }
  return html;
};

// Library cards expose equipment, primary/secondary attribution, favorite state and descriptions.
libList=function(){
  const all=M.flatMap(m=>(LIB[m]||'').split(',').map(n=>({n:n.trim(),m}))).filter(x=>x.n);
  const filtered=all.filter(x=>{
    if(q&&!(`${x.n} ${x.m}`).toLowerCase().includes(q.toLowerCase()))return false;
    if(flt==='Favorites'&&!d.fav?.includes(x.n))return false;
    if(flt==='Custom'&&!d.custom?.some(c=>c.n===x.n))return false;
    if(!['All','Favorites','Custom'].includes(flt)&&eq(x.n)!==flt)return false;
    return true;
  });
  return filtered.map(x=>{
    const custom=d.custom?.find(c=>c.n===x.n),primary=custom?.primary||x.m,secondary=custom?.secondary||'',favorite=d.fav?.includes(x.n);
    return `<div class="rw-library-card"><button class="rw-library-main" data-rw="library-exercise|${esc(x.n)}"><span class="rw-library-glyph">${x.m.slice(0,2).toUpperCase()}</span><span><b>${esc(x.n)}</b><small>${esc(x.m)} · ${eq(x.n)}</small><small>Primary: ${esc(primary)}${secondary?' · Secondary: '+esc(secondary):''}</small></span></button><button class="rw-favorite" data-x="fav|${esc(x.n)}" aria-label="${favorite?'Remove favorite':'Add favorite'}">${favorite?'★':'☆'}</button></div>`;
  }).join('')||'<p class="m">Nothing found. Try a different name, muscle group or equipment filter.</p>';
};
function rwLibraryExerciseDetail(){
  const item=M.flatMap(m=>(LIB[m]||'').split(',').map(n=>({n:n.trim(),m}))).find(x=>x.n===rwExerciseName);
  const custom=d.custom?.find(c=>c.n===rwExerciseName);if(!item)return `${rwHeader('Exercise Details')}${rwEmpty('⌁','Exercise not found','This movement is no longer in your library.')}`;
  const favorite=d.fav?.includes(item.n),primary=custom?.primary||item.m,secondary=custom?.secondary||'Not specified';
  return `${rwHeader('Exercise Details')}<section class="c rw-detail-hero"><div class="rw-eyebrow">${custom?'CUSTOM EXERCISE':'EXERCISE LIBRARY'}</div><h2>${esc(item.n)}</h2><p class="m">${esc(item.m)} · ${eq(item.n)}</p><div class="rw-exercise-anatomy"><span>${esc(String(primary))}</span><small>PRIMARY MUSCLE</small></div><div class="rw-exercise-anatomy secondary"><span>${esc(String(secondary))}</span><small>SECONDARY MUSCLES</small></div>${custom?.description?`<p class="m">${esc(custom.description)}</p>`:''}<button class="rw-secondary-action" data-x="fav|${esc(item.n)}">${favorite?'★ Remove from Favorites':'☆ Add to Favorites'}</button></section><section class="c"><b>Your Performance</b>${d.past.some(w=>(w.sets||[]).some(s=>s.ex===item.n))?`<button class="rw-secondary-action" data-rw="exercise|${esc(item.n)}">Open exercise analytics</button>`:rwEmpty('↗','No performance data yet','Add this exercise to a workout and log sets to see your progress.')}</section><button class="go" data-rw="library-add|${esc(item.n)}">Add to Training</button>`;
}

// Library drill-down and add-to-training behavior.
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-rw]');if(!b)return;const [a,v]=b.dataset.rw.split('|');
  if(a==='library-exercise'){rwExerciseName=v;rwPreviousView=view;rwScreen='library-exercise';save();draw();}
  if(a==='library-add'){
    const item=M.flatMap(m=>(LIB[m]||'').split(',').map(n=>({n:n.trim(),m}))).find(x=>x.n===v);
    if(item){if(d.now){d.now.ex.push({n:item.n,m:item.m,t:'8-12 reps',sets:[{id:`s-${Date.now()}`,wt:'',reps:'',rir:'',note:''}]});tab='Training';rwScreen='';}
      else{const dayPlan=d.days[0]||(d.days[0]={n:'New Workout',e:[]});dayPlan.e.push({s:3,n:item.n,m:item.m,t:'8-12 reps'});tab='Training';view='';rwScreen='';}}
    save();draw();
  }
});

// Final route dispatch for the exercise-library detail screen.
const rwDrawBeforeLibraryDetail=draw;
draw=function(){
  if(rwScreen==='library-exercise')$('v').innerHTML=rwLibraryExerciseDetail();
  else return rwDrawBeforeLibraryDetail();
  $('n').innerHTML=['Home','Training','History'].map(t=>`<button class="${t===tab?'on':''}" data-a="tab,${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${{Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',Training:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6',History:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'}[t]}"/></svg>${t}</button>`).join('');
};

draw();


// Migrate older local records to stable IDs and preserve routine/session context.
d.weightLogs=Array.isArray(d.weightLogs)?d.weightLogs:[];
d.priorityMuscles=Array.isArray(d.priorityMuscles)?d.priorityMuscles:[];
d.restDuration=+(d.restDuration||180);
d.past.forEach((w,wi)=>{w.id=w.id||`legacy-w-${wi}-${new Date(w.date).getTime()}`;w.sets=(w.sets||[]).map((s,si)=>({...s,id:s.id||`legacy-s-${wi}-${si}`}));});
let rwPendingRoutine=null,rwPendingBodyWeight='';
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a^="start,"]');if(!b||!d.now)return;
  d.now.id=d.now.id||`wip-${Date.now()}`;d.now.routineId=d.rid??null;d.now.startWeight=d.bw||'';
  rwPendingRoutine=d.now.routineId;rwPendingBodyWeight=d.now.startWeight;save();
});
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-a="finish"]'))return;
  setTimeout(()=>{const w=d.past[0];if(w){w.routineId=rwPendingRoutine;w.bodyWeight=rwPendingBodyWeight;w.totalReps=(w.sets||[]).reduce((a,s)=>a+(+s.reps||0),0);w.totalVolume=(w.sets||[]).reduce((a,s)=>a+rwWt(s)*(+s.reps||0),0);save();}},0);
});
save();
draw();
