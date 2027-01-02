/* The sheet reads the same model as the Home tracker and never edits history. */
(function(root){
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icons={scheduled:'<span class="rw-week-check" aria-hidden="true">&#10003;</span>',
    other:'<svg class="rw-week-weight" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 9v6m4-9v12m0-6h10m0-6v12m4-9v6"/></svg>',
    pending:'<span class="rw-week-dot" aria-hidden="true"></span>',rest:'<span aria-hidden="true">&#8211;</span>'};
  const stateLabel={scheduled:'Scheduled workout completed',other:'Different workout completed',pending:'Scheduled workout incomplete',rest:'Rest day'};
  let config={},dialog=null,active=null,startY=null,offset=0,dragging=false,previousFocus=null;
  function render(routine,records,now){
    const week=RW_WEEK.build(routine,records,now);
    const count=week.completed,planned=week.planned;
    return '<section class="c rx-week-overview"><div class="rx-week-heading"><div><div class="rw-eyebrow">THIS WEEK</div><h2>'+esc(routine?.n||'No active routine')+'</h2></div><button class="rw-week-link" data-rx="open-active-routine">Routine &#8250;</button></div>'+
      '<div class="rx-week-progress"><b>'+count+' of '+planned+'</b><span>scheduled workouts completed</span></div>'+
      '<div class="rx-week-track"><i style="width:'+(planned?100*count/planned:0)+'%"></i></div>'+
      '<div class="rx-week-days">'+week.slots.map((s,i)=>'<button type="button" class="rw-week-day '+s.state+(s.today?' today':'')+'" data-week-day="'+i+'" aria-label="'+esc(s.date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+', '+stateLabel[s.state])+'"><small>'+['M','T','W','T','F','S','S'][i]+'</small>'+icons[s.state]+'</button>').join('')+'</div>'+
      '<div class="rw-week-active">'+week.activeDays+' active training '+(week.activeDays===1?'day':'days')+' this week</div>'+
      (!planned?'<p class="m">Set a weekly plan in your routine to track progress.</p>':'')+'</section>';
  }
  function close(){if(!dialog?.open)return Promise.resolve();if(dialog.classList.contains('closing'))return Promise.resolve();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return Promise.resolve();}
 dialog.classList.add('closing');return new Promise(resolve=>setTimeout(()=>{dialog.close();dialog.classList.remove('closing');resolve();},190));}
  function duration(w){
    const ms=Number(w.durationMs)||Number(w.mins)*60000||0;
    if(!ms)return 'Duration unavailable';
    const minutes=Math.max(1,Math.round(ms/60000));return minutes+' min';
  }
  function summary(w){
    const sets=Array.isArray(w.sets)?w.sets:[],exercises=new Set(sets.map(s=>s.exerciseId||s.ex).filter(Boolean)).size;
    return duration(w)+' · '+exercises+' exercises · '+sets.filter(s=>!s.w&&!s.warmup).length+' working sets';
  }
  function ensureDialog(){
    if(dialog)return;
    dialog=document.createElement('dialog');dialog.className='rw-week-sheet';dialog.setAttribute('aria-labelledby','rw-week-sheet-title');
    document.body.append(dialog);
    dialog.addEventListener('click',e=>{
      if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)close();return;}
      const b=e.target.closest('[data-week-action]');if(!b)return;
      const action=b.dataset.weekAction;
      if(action==='close'){close();return;}
      if(action==='start'){const index=active.index;close().then(()=>config.start?.(index));}
      if(action==='view'){const id=active.actual[+b.dataset.index]?.id;if(id!=null){close().then(()=>config.view?.(id));}}
    });
    dialog.addEventListener('close',()=>{dialog.style.removeProperty('--rw-sheet-drag');dialog.classList.remove('dragging');startY=null;dragging=false;offset=0;previousFocus?.focus({preventScroll:true});});
    dialog.addEventListener('touchstart',e=>{startY=dialog.scrollTop<=0?e.touches[0].clientY:null;offset=0;dragging=false;},{passive:true});
    dialog.addEventListener('touchmove',e=>{
      if(startY==null)return;
      const dy=e.touches[0].clientY-startY;
      if(dy>5&&(dragging||dialog.scrollTop<=0)){
        dragging=true;offset=dy;dialog.classList.add('dragging');dialog.style.setProperty('--rw-sheet-drag',dy+'px');if(e.cancelable)e.preventDefault();
      }
    },{passive:false});
    const end=()=>{if(dragging&&offset>80)close();else{dialog.classList.remove('dragging');dialog.style.removeProperty('--rw-sheet-drag');}startY=null;dragging=false;offset=0;};
    dialog.addEventListener('touchend',end);dialog.addEventListener('touchcancel',()=>{offset=0;end();});
  }
  function open(index){
    const data=config.get?.();if(!data)return;
    const slot=RW_WEEK.build(data.routine,data.records,new Date()).slots[index];if(!slot)return;
    active=slot;ensureDialog();previousFocus=document.activeElement;
    const date=slot.date.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const plan=slot.day,ex=plan?.e||[];
    const planned=plan?'<section class="rw-sheet-section"><div class="rw-sheet-label">Scheduled workout</div><b>'+esc(plan.n||'Workout')+'</b><p class="rw-sheet-status"><i class="'+esc(slot.state)+'" aria-hidden="true"></i>'+esc(stateLabel[slot.state])+'</p>'+
      '<details><summary>Preview workout</summary><ul>'+ex.map(x=>'<li>'+esc(x.n||'Exercise')+'</li>').join('')+'</ul></details>'+
      (!slot.future&&!slot.scheduled?'<button type="button" class="go rw-sheet-primary" data-week-action="start">Start scheduled workout</button>':'')+'</section>':
      '<section class="rw-sheet-section"><div class="rw-sheet-label">Schedule</div><b>Rest day</b></section>';
    const actual='<section class="rw-sheet-section"><div class="rw-sheet-label">Completed workouts</div>'+
      (slot.actual.length?slot.actual.map((w,i)=>'<article class="rw-sheet-workout"><b>'+esc(w.name||'Workout')+'</b><p>'+esc(summary(w))+'</p>'+
      (w.id!=null?'<button type="button" data-week-action="view" data-index="'+i+'">View workout details</button>':'')+'</article>').join(''):
      '<p>'+ (slot.future?'No workouts yet.':'No completed workouts on this date.')+'</p>')+'</section>';
    dialog.innerHTML='<div class="rw-sheet-grab" aria-hidden="true"></div><header><div><div class="rw-sheet-label">This week</div><h2 id="rw-week-sheet-title" tabindex="-1" autofocus>'+esc(date)+'</h2></div><button type="button" class="rw-sheet-close" data-week-action="close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></header>'+planned+actual;
    RW_MODAL_SCROLL.open(dialog);
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-week-day]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();open(+b.dataset.weekDay);},true);
  root.RW_WEEK_UI={render,configure:c=>{config=c;},open};
})(globalThis);
