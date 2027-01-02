/* Local JSON backup validation and explicit restore. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {root.RW_BACKUP=api;api.mount();}
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 function validate(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(value.past))throw Error('Choose a REPWISE JSON backup with workout history.');
  const visit=(v,depth)=>{if(depth>50)throw Error('Backup is too deeply nested.');if(v&&typeof v==='object')for(const k of Object.keys(v)){if(['__proto__','prototype','constructor'].includes(k))throw Error('Unsupported backup field.');visit(v[k],depth+1);}};
  visit(value,0);
  if(value.past.some(w=>!w||typeof w!=='object'||!Array.isArray(w.sets)))throw Error('A workout record is invalid.');
  if(value.routines!=null&&(!Array.isArray(value.routines)||value.routines.some(r=>!r||!Array.isArray(r.days)||!Array.isArray(r.week))))throw Error('A routine is invalid.');
  if(value.routineDrafts!=null&&(typeof value.routineDrafts!=='object'||Array.isArray(value.routineDrafts)||Object.values(value.routineDrafts).some(x=>!x?.routine||!Array.isArray(x.routine.days)||!Array.isArray(x.routine.week))))throw Error('A routine draft is invalid.');
  if(value.muscleRecoveryFeedback!=null&&(!Array.isArray(value.muscleRecoveryFeedback)||value.muscleRecoveryFeedback.some(f=>!f||typeof f.muscle!=='string'||!f.muscle.trim()||!['fresh','slightly','very'].includes(f.feeling)||!Number.isFinite(Date.parse(f.date)))))throw Error('Muscle recovery feedback is invalid.');
  if(value.musclePainReports!=null){
   const invalid=r=>!r||typeof r.muscle!=='string'||!r.muscle.trim()||!['pain','injury'].includes(r.kind)||typeof r.active!=='boolean'||!Number.isFinite(Date.parse(r.date))||(r.resolvedAt&&!Number.isFinite(Date.parse(r.resolvedAt)));
   if(!Array.isArray(value.musclePainReports)||value.musclePainReports.some(invalid))throw Error('Pain reports are invalid.');
  }
  if(value.now||value.pendingCompletion)throw Error('Finish the workout before restoring a backup.');
  return value;
 }
 function mount(){
  document.addEventListener('click',e=>{
   if(!e.target.closest('[data-backup-restore]'))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(d.now||d.pendingCompletion){window.REPWISE_TOAST?.('Finish your workout before restoring.','warning');return;}
   if(document.querySelector('.rw-backup-dialog'))return;
   const dialog=document.createElement('dialog');dialog.className='rw-backup-dialog';
   dialog.setAttribute('aria-labelledby','rw-backup-title');
   dialog.innerHTML='<h2 id="rw-backup-title">Restore local backup</h2><p>Choose a REPWISE JSON export. Restoring replaces the data on this device.</p><label class="rw-backup-file">Backup file<input type="file" accept=".json,application/json"></label><p class="rw-backup-message" role="status"></p><div class="rw-backup-actions"><button data-backup-cancel>Cancel</button><button class="rw-danger" data-backup-confirm disabled>Restore backup</button></div>';
   document.body.append(dialog);let candidate=null;
   const message=dialog.querySelector('.rw-backup-message'),confirm=dialog.querySelector('[data-backup-confirm]');
   dialog.querySelector('input').addEventListener('change',async e=>{
    candidate=null;confirm.disabled=true;message.textContent='';
    const f=e.target.files?.[0];if(!f)return;
    try{if(f.size>10*1024*1024)throw Error('Backup exceeds the 10 MB limit.');
     candidate=validate(JSON.parse(await f.text()));message.textContent=candidate.past.length+' workouts · '+(candidate.routines||[]).length+' routines. This replaces local data.';confirm.disabled=false;
    }catch(err){message.textContent=err.message||'Unable to read backup.';}
   });
   dialog.querySelector('[data-backup-cancel]').onclick=()=>dialog.close();
   confirm.onclick=()=>{
    if(!candidate||d.now||d.pendingCompletion){message.textContent='Finish your workout before restoring.';return;}
    try{
     const restored={...JSON.parse(JSON.stringify(rwFreshBase)),...candidate,routineDrafts:candidate.routineDrafts||{}};
     const active=(restored.routines||[]).find(r=>String(r.id)===String(restored.rid));
     if(active){restored.days=active.days;restored.week=active.week;}
     // Storage writes are atomic. Keep the current data if storage is unavailable or full.
     localStorage.setItem('wl',JSON.stringify(restored));d=restored;dialog.close();location.reload();
    }catch(err){message.textContent='Restore could not be saved. Your current data is unchanged.';}
   };
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});RW_MODAL_SCROLL.open(dialog);
  },true);
 }
 return {validate,mount};
});
