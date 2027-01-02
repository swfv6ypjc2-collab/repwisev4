(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.SetvuWorkoutEditor=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x));
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const warm=s=>!!(s.w||s.warmup);
 const key=s=>String(s.exerciseId||s.ex||'Exercise');
 const activity=root.RepwiseActivity||(typeof require==='function'?require('./activity-types.js'):null);
 const strength=s=>!activity||activity.isStrength(s);
 const uid=()=>('edit-'+Date.now()+'-'+Math.random().toString(36).slice(2,9));
 function createDraft(workout){
  const original=clone(workout),groups=[];
  for(const set of original.sets||[]){
   let g=groups[groups.length-1];
   if(!g||key(g.sets[0])!==key(set)){g={id:uid(),name:set.ex||'Exercise',sets:[]};groups.push(g);}
   g.sets.push(clone(set));
  }
  const data=clone(original);delete data.sets;
  return {data,groups,original:JSON.stringify(original)};
 }
 function materialize(draft){return {...clone(draft.data),sets:draft.groups.flatMap(g=>g.sets.map(s=>clone(s)))};}
 function numbers(sets){let n=0;return sets.map(s=>warm(s)?'W':strength(s)?String(++n):'•');}
 function toggleWarm(s){const v=!warm(s);s.w=v;s.warmup=v;return v;}
 function moveGroup(groups,from,to){if(from<0||to<0||from>=groups.length||to>=groups.length||from===to)return false;groups.splice(to,0,groups.splice(from,1)[0]);return true;}
 function localParts(value){const d=new Date(value);if(!Number.isFinite(d.getTime()))return {date:'',time:''};const pad=n=>String(n).padStart(2,'0');return {date:d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),time:pad(d.getHours())+':'+pad(d.getMinutes())};}
 function localTimestamp(date,time){if(!date||!time)return null;const d=new Date(date+'T'+time);const p=localParts(d);return p.date===date&&p.time===time?d.toISOString():null;}
 let state=null;
 const icons={
  back:'<path d="m15 5-7 7 7 7"/>',down:'<path d="m6 9 6 6 6-6"/>',grip:'<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>'
 };
 const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
 const button=(action,label,content,extra='')=>'<button type="button" data-we-action="'+action+'" aria-label="'+esc(label)+'" '+extra+'>'+content+'</button>';
 const feels=['Poor','Below Average','Average','Good','Great'];
 function render(workout,options={}){
  if(!state||state.source!==workout)state={source:workout,draft:createDraft(workout),options,closed:new Set(),manage:new Set(),openRow:null,undo:null,undoTimer:0,drag:null,swipe:null,picker:false,query:'',root:null};
  if(state.source===workout&&!state.initialized){state.draft.groups.slice(1).forEach(g=>state.closed.add(g.id));state.initialized=true;}
  return '<div class="we-editor" aria-label="Edit workout"></div>';
 }
 function dirty(){return !!state&&JSON.stringify(materialize(state.draft))!==state.draft.original;}
 function summary(g){const w=g.sets.filter(s=>strength(s)&&!warm(s)).length,h=g.sets.filter(s=>strength(s)&&warm(s)).length,a=g.sets.filter(s=>!strength(s)).length;return [w?w+' working':'',h?h+' warm-up':'',a?a+' activity':''].filter(Boolean).join(' · ')||'No sets';}
 function field(label,name,value,type,attrs=''){return '<label class="we-field"><span>'+label+'</span><input type="'+type+'" data-we-meta="'+name+'" value="'+esc(value)+'" '+attrs+'></label>';}
 function row(g,i,s,j,num){
  const attr=' data-we-group="'+i+'" data-we-set="'+j+'"';
  if(!strength(s)){
   const fields=activity?.fields(s)||[];
   return '<div class="we-activity-row"><b>Activity '+(j+1)+'</b>'+fields.map(k=>'<label class="we-field"><span>'+esc(({durationSeconds:'Duration (seconds)',distance:'Distance',incline:'Incline',resistance:'Resistance',floors:'Floors',laps:'Laps',strokes:'Strokes',heartRate:'Heart rate',effort:'Effort',activityNotes:'Notes'})[k]||k)+'</span><input '+attr+' data-we-value="'+k+'" type="'+(k==='activityNotes'?'text':'number')+'" min="0" step="any" value="'+esc(s[k]??'')+'"></label>').join('')+
    button('delete-set','Delete activity','Delete',attr+' class="we-danger-text"')+'</div>';
  }
  const rir=s.rir==null||s.rir===''?'':Number(s.rir)>=4?'5':String(s.rir);
  return '<div class="we-row-wrap"'+attr+'><div class="we-delete-under">'+button('delete-set','Delete set '+num,'Delete',attr+' tabindex="-1"')+'</div><div class="we-row"'+attr+'>'+
   button('warm','Toggle warm-up for set '+num,esc(num),attr+' class="we-number '+(warm(s)?'is-warm':'')+'" aria-pressed="'+warm(s)+'"')+
   ['wt','reps'].map((k,n)=>'<input aria-label="'+(n?'Repetitions':'Weight')+' set '+num+'" data-we-value="'+k+'"'+attr+' type="number" inputmode="'+(n?'numeric':'decimal')+'" min="'+(n?'1':'0')+'" step="'+(n?'1':'any')+'" value="'+esc(s[k]??'')+'" placeholder="—">').join('')+
   '<select aria-label="RIR set '+num+'" data-we-value="rir"'+attr+'><option value="" '+(rir===''?'selected':'')+'>—</option>'+
    [0,1,2,3,5].map(n=>'<option value="'+n+'" '+(rir===String(n)?'selected':'')+'>'+(n===5?'4+':n)+'</option>').join('')+'</select></div></div>'+
    (state.manage.has(g.id)?button('delete-set','Delete set '+num,'Delete set '+num,attr+' class="we-manage-delete"'):'');
 }
 function card(g,i){
  const collapsed=state.closed.has(g.id),nums=numbers(g.sets),eq=state.options.equipment?.(g.name,g.sets[0])||'';
  const unit=g.sets.find(s=>strength(s))?.unit||state.options.unit||'kg';
  return '<article class="we-exercise" data-we-card="'+i+'"><header class="we-ex-head">'+
   button('drag','Reorder '+g.name,icon('grip'),'class="we-grip" data-we-group="'+i+'"')+
   button('expand',collapsed?'Expand '+g.name:'Collapse '+g.name,'<span><b>'+esc(g.name)+'</b><small>'+esc(collapsed?summary(g):eq||summary(g))+'</small></span>'+icon('down'),'class="we-ex-toggle" data-we-group="'+i+'" aria-expanded="'+!collapsed+'"')+
   '<details class="we-menu"><summary aria-label="Options for '+esc(g.name)+'">'+icon('more')+'</summary><div>'+
    button('up','Move up','Move up','data-we-group="'+i+'" '+(i===0?'disabled':''))+
    button('down','Move down','Move down','data-we-group="'+i+'" '+(i===state.draft.groups.length-1?'disabled':''))+
    button('manage','Manage sets',state.manage.has(g.id)?'Done managing sets':'Manage sets','data-we-group="'+i+'"')+
    button('remove-ex','Remove exercise','Remove exercise','class="we-danger-text" data-we-group="'+i+'"')+'</div></details></header>'+
   (collapsed?'':'<div class="we-ex-body">'+(g.sets.some(strength)?'<div class="we-table-head"><span>Set</span><span>Weight ('+esc(unit)+')</span><span>Reps</span><span>RIR</span></div>':'')+
    g.sets.map((s,j)=>row(g,i,s,j,nums[j])).join('')+
    button('add-set','Add set',icon('plus')+' Add set','class="we-add-set" data-we-group="'+i+'"')+'</div>')+'</article>';
 }
 function picker(){
  if(!state.picker)return '';
  const q=state.query.toLowerCase(),items=(state.options.catalog||[]).filter(x=>x.n.toLowerCase().includes(q)).slice(0,60);
  return '<div class="we-picker"><div class="we-picker-head"><b>Add exercise</b>'+button('close-picker','Close exercise search','Done')+'</div>'+
   '<input type="search" data-we-search placeholder="Search exercises" aria-label="Search exercises" value="'+esc(state.query)+'"><div class="we-results">'+
   items.map(x=>button('add-exercise',x.n,esc(x.n)+' <small>'+esc(x.equipment||x.eq||x.group||'')+'</small>','data-we-name="'+esc(x.n)+'"')).join('')+'</div></div>';
 }
 function content(){
  const d=state.draft.data,p=localParts(d.date),counts=state.draft.groups.reduce((a,g)=>a+g.sets.filter(strength).length,0);
  const rating=d.recoveryRating==null||d.recoveryRating===''?'':String(d.recoveryRating);
  return '<header class="we-header">'+button('cancel','Back',''+icon('back'),'class="we-back"')+'<h1>Edit Workout</h1>'+button('save','Save workout','Save','class="we-save"')+'</header>'+
   '<section class="we-card"><h2>Workout details</h2>'+field('Workout name','name',d.name||'','text','maxlength="200"')+
   '<div class="we-datetime">'+field('Date','date',p.date,'date','')+field('Time','time',p.time,'time','')+'</div>'+
   '<label class="we-field"><span>Session notes</span><textarea data-we-meta="notes" rows="1" placeholder="Add a note">'+esc(d.notes||'')+'</textarea></label>'+
   '<p class="we-meta-summary">'+state.draft.groups.length+' exercises · '+counts+' strength sets including warm-ups</p></section>'+
   '<section class="we-card"><h2>Session feedback</h2><div class="we-field"><span>How it felt</span><div class="we-feel" role="group" aria-label="How it felt">'+
    [...new Set([...feels,...(d.feel&&!feels.includes(d.feel)?[d.feel]:[])])].map(f=>button('feel',f,esc(f),'data-we-feel="'+esc(f)+'" aria-pressed="'+(d.feel===f)+'"')).join('')+'</div></div>'+
   '<label class="we-field we-rating"><span>Recovery rating <b data-we-rating>'+(rating?esc(rating)+'/10':'Not rated')+'</b></span>'+
    '<input type="range" min="1" max="10" step="1" data-we-meta="recoveryRating" value="'+esc(rating||5)+'" style="--we-progress:'+((+(rating||5)-1)/9*100)+'%"></label>'+
   '<small class="we-caption">Your subjective readiness, separate from muscle recovery estimates.</small>'+
   '<label class="we-switch"><span>Low energy</span><input type="checkbox" role="switch" data-we-meta="lowEnergy" '+(d.lowEnergy?'checked':'')+'><i aria-hidden="true"></i></label></section>'+
   '<section class="we-exercises"><div class="we-section-head"><h2>Exercises <small>('+state.draft.groups.length+')</small></h2>'+button('picker','Add exercise',icon('plus')+' Add exercise','class="we-add"')+'</div>'+
   picker()+state.draft.groups.map(card).join('')+'</section><div class="we-undo" role="status" '+(state.undo?'':'hidden')+'><span>Change removed</span>'+button('undo','Undo removal','Undo')+'</div>'+
   (state.options.onDelete?button('delete-workout','Delete workout','Delete workout','class="we-danger-text we-delete-workout"'):'')+'<p class="we-error" role="alert" hidden></p>';
 }
 function animateIn(el){if(el?.animate&&!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:0,transform:'translateY(-3px)'},{opacity:1,transform:'translateY(0)'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'});}
 function resizeNotes(){const el=state?.root?.querySelector('textarea');if(el){el.style.height='auto';el.style.height=el.scrollHeight+'px';}}
 function paint(focus){
  if(!state?.root?.isConnected)return;
  const view=document.getElementById('v'),top=view?.scrollTop||0;
  state.root.innerHTML=content();resizeNotes();if(view)view.scrollTop=top;
  if(focus)state.root.querySelector(focus)?.focus({preventScroll:true});
 }
 function notify(){root.dispatchEvent?.(new Event('repwise:statechange'));}
 function changed(){notify();}
 function undoOffer(fn){clearTimeout(state.undoTimer);state.undo=fn;state.undoTimer=setTimeout(()=>{if(state){state.undo=null;const t=state.root?.querySelector('.we-undo');if(t)t.hidden=true;}},6500);}
 function closeSwipe(){if(state?.openRow){state.openRow.classList.remove('is-open');state.openRow.parentElement.querySelector('.we-delete-under button').tabIndex=-1;state.openRow=null;}}
 function animatedRemove(i,j){
  const row=state.root.querySelector('.we-row-wrap[data-we-group="'+i+'"][data-we-set="'+j+'"],.we-activity-row[data-we-group="'+i+'"][data-we-set="'+j+'"]');
  if(!row||!row.animate||root.matchMedia?.('(prefers-reduced-motion: reduce)').matches){removeSet(i,j);return;}
  if(row.dataset.removing)return;row.dataset.removing='true';
  const a=row.animate([{height:row.getBoundingClientRect().height+'px',opacity:1},{height:'0px',opacity:0}],{duration:170,easing:'ease-out'});
  a.finished.then(()=>{if(state&&row.isConnected)removeSet(i,j);},()=>{});
 }
 function removeSet(i,j){
  const g=state.draft.groups[i];if(!g||!g.sets[j])return;
  const removed=g.sets.splice(j,1)[0],groupRemoved=!g.sets.length;
  if(groupRemoved)state.draft.groups.splice(i,1);
  undoOffer(()=>{if(groupRemoved)state.draft.groups.splice(Math.min(i,state.draft.groups.length),0,g);g.sets.splice(Math.min(j,g.sets.length),0,removed);});
  closeSwipe();paint();changed();
 }
 function error(msg){const el=state.root.querySelector('.we-error');el.textContent=msg;el.hidden=false;}
 function cleanup(){if(state?.viewportHandler){root.visualViewport?.removeEventListener('resize',state.viewportHandler);document.getElementById('v')?.style.removeProperty('--we-keyboard-inset');}}
 function saveDraft(){
  const data=materialize(state.draft);
  if(!String(data.name||'').trim()){error('Enter a workout name.');state.root.querySelector('[data-we-meta="name"]').focus();return;}
  if(state.invalidDate){error('Choose a valid local date and time.');return;}
  if(!state.draft.groups.length){error('Keep at least one exercise in the workout.');return;}
  for(const input of state.root.querySelectorAll('input[type="number"]'))if(!input.checkValidity()){input.reportValidity();return;}
  const callback=state.options.onSave;clearTimeout(state.undoTimer);cleanup();callback(data);state=null;notify();
 }
 function requestCancel(){
  if(!state)return;
  if(dirty()&&!root.confirm('Discard unsaved workout changes?'))return;
  const callback=state.options.onCancel;clearTimeout(state.undoTimer);cleanup();callback();state=null;notify();
 }
 function click(e){
  const b=e.target.closest('[data-we-action]');if(!b||!state.root.contains(b))return;
  e.preventDefault();e.stopPropagation();
  const a=b.dataset.weAction,i=+b.dataset.weGroup,j=+b.dataset.weSet,g=state.draft.groups[i];
  if(a==='cancel'){requestCancel();return;}if(a==='save'){saveDraft();return;}
  if(a==='delete-workout'){
   if(!root.confirm('Delete this completed workout permanently?'))return;
   const callback=state.options.onDelete;clearTimeout(state.undoTimer);cleanup();state=null;callback?.();notify();return;
  }
  if(a==='delete-set'){animatedRemove(i,j);return;}if(a==='undo'){const fn=state.undo;state.undo=null;clearTimeout(state.undoTimer);if(fn)fn();paint();changed();return;}
  closeSwipe();
  if(a==='warm'&&g?.sets[j]){toggleWarm(g.sets[j]);paint('[data-we-action="warm"][data-we-group="'+i+'"][data-we-set="'+j+'"]');}
  else if(a==='expand'&&g){state.closed.has(g.id)?state.closed.delete(g.id):state.closed.add(g.id);paint();if(!state.closed.has(g.id))animateIn(state.root.querySelector('[data-we-card="'+i+'"] .we-ex-body'));}
  else if(a==='manage'&&g){state.manage.has(g.id)?state.manage.delete(g.id):state.manage.add(g.id);state.closed.delete(g.id);paint();}
  else if((a==='up'||a==='down')&&g){moveGroup(state.draft.groups,i,i+(a==='up'?-1:1));paint();}
  else if(a==='remove-ex'&&g){if(!root.confirm('Remove '+g.name+' from this workout?'))return;state.draft.groups.splice(i,1);undoOffer(()=>state.draft.groups.splice(Math.min(i,state.draft.groups.length),0,g));paint();}
  else if(a==='add-set'&&g){const last=g.sets.at(-1)||{};const s={...clone(last),id:uid(),w:false,warmup:false};delete s.completedAt;g.sets.push(s);paint();animateIn(state.root.querySelector('[data-we-card="'+i+'"] .we-row-wrap:last-of-type'));}
  else if(a==='feel'){state.draft.data.feel=b.dataset.weFeel;paint('[data-we-feel="'+b.dataset.weFeel+'"]');}
  else if(a==='picker'||a==='close-picker'){state.picker=a==='picker';state.query='';paint(state.picker?'[data-we-search]':null);}
  else if(a==='add-exercise'){const x=(state.options.catalog||[]).find(x=>x.n===b.dataset.weName);if(!x)return;
   const meta=state.options.makeSet?.(x)||{ex:x.n,exerciseId:x.id,m:x.group,activityType:x.activityType||'strength',unit:state.options.unit};
   state.draft.groups.push({id:uid(),name:x.n,sets:[{...meta,id:uid(),wt:'',reps:'',rir:2,w:false,warmup:false}]});state.picker=false;paint();}
  else return;
  changed();
 }
 function input(e){
  const t=e.target,d=state.draft.data;
  if(t.hasAttribute('data-we-search')){state.query=t.value;const p=t.selectionStart;const view=document.getElementById('v'),top=view.scrollTop;paint('[data-we-search]');const n=state.root.querySelector('[data-we-search]');try{n.setSelectionRange(p,p);}catch{}view.scrollTop=top;return;}
  if(t.dataset.weMeta){const k=t.dataset.weMeta;
   if(k==='date'||k==='time'){const p=localParts(d.date);p[k]=t.value;state.dateParts={...(state.dateParts||localParts(d.date)),[k]:t.value};const stamp=localTimestamp(state.dateParts.date,state.dateParts.time);state.invalidDate=!stamp;if(stamp)d.date=stamp;}
   else if(k==='recoveryRating'){d[k]=+t.value;const r=state.root.querySelector('[data-we-rating]');r.textContent=t.value+'/10';t.style.setProperty('--we-progress',((+t.value-1)/9*100)+'%');}
   else d[k]=t.type==='checkbox'?t.checked:t.value;
   if(k==='notes')resizeNotes();changed();return;
  }
  if(t.dataset.weValue){const s=state.draft.groups[+t.dataset.weGroup]?.sets[+t.dataset.weSet];if(s){s[t.dataset.weValue]=t.value===''?'':t.dataset.weValue==='rir'?+t.value:t.type==='number'?+t.value:t.value;changed();}}
 }
 function mount(){
  if(!state)return;state.root=document.querySelector('.we-editor');if(!state.root)return;
  paint();state.root.addEventListener('click',click);state.root.addEventListener('input',input);state.root.addEventListener('change',input);
  const el=state.root;
  const viewport=root.visualViewport,view=document.getElementById('v');
  if(viewport&&!state.viewportHandler){state.viewportHandler=()=>{const inset=Math.max(0,root.innerHeight-viewport.height-viewport.offsetTop);view.style.setProperty('--we-keyboard-inset',inset+'px');};viewport.addEventListener('resize',state.viewportHandler);state.viewportHandler();}

  el.addEventListener('pointerdown',e=>{
   const grip=e.target.closest('.we-grip');
   if(grip){state.drag={id:e.pointerId,from:+grip.dataset.weGroup,to:+grip.dataset.weGroup,y:e.clientY};grip.setPointerCapture(e.pointerId);return;}
   if(state.openRow&&!state.openRow.contains(e.target))closeSwipe();
   const row=e.target.closest('.we-row');if(!row||e.target.closest('textarea,input:focus,select:focus'))return;
   state.swipe={id:e.pointerId,row,x:e.clientX,y:e.clientY,active:false};
  });
  el.addEventListener('pointermove',e=>{
   if(state.drag?.id===e.pointerId){const card=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-we-card]');if(card){state.drag.to=+card.dataset.weCard;el.querySelectorAll('.we-drag-target').forEach(n=>n.classList.remove('we-drag-target'));card.classList.add('we-drag-target');}return;}
   const w=state.swipe;if(!w||w.id!==e.pointerId)return;const dx=e.clientX-w.x,dy=e.clientY-w.y;
   if(!w.active){if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){state.swipe=null;return;}if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return;w.active=true;closeSwipe();w.row.parentElement.classList.add('is-swiping');w.row.setPointerCapture(e.pointerId);}
   w.row.style.transition='none';w.row.style.transform='translateX('+Math.max(-84,Math.min(0,dx))+'px)';
  });
  const end=e=>{
   if(state?.drag?.id===e.pointerId){const x=state.drag;state.drag=null;el.querySelectorAll('.we-drag-target').forEach(n=>n.classList.remove('we-drag-target'));if(moveGroup(state.draft.groups,x.from,x.to)){paint();changed();}return;}
   const w=state?.swipe;if(!w||w.id!==e.pointerId)return;state.swipe=null;if(!w.active)return;
   state.suppressClickUntil=performance.now()+350;
   w.row.parentElement.classList.remove('is-swiping');w.row.style.transition='';w.row.style.transform='';const open=e.type!=='pointercancel'&&e.clientX-w.x<-35;
   if(open){w.row.classList.add('is-open');w.row.parentElement.querySelector('.we-delete-under button').tabIndex=0;state.openRow=w.row;}else w.row.classList.remove('is-open');
  };
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('click',e=>{if(e.isTrusted&&state?.suppressClickUntil>performance.now()){e.preventDefault();e.stopImmediatePropagation();state.suppressClickUntil=0;}},true);
  el.addEventListener('keydown',e=>{if(e.key==='Escape'&&state.openRow){closeSwipe();e.stopPropagation();}});
 }
 if(root.addEventListener)root.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
 return {createDraft,materialize,numbers,toggleWarm,moveGroup,localParts,localTimestamp,render,mount,isDirty:dirty,requestCancel};
});
