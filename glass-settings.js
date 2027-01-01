/* Shared material presets and a Settings appearance preview. */
(function(){
  const levels=['Off','Medium','Maximum'];
  const valid=v=>levels.includes(v)?v:'Medium';
  const root=document.documentElement;
  function apply(level){root.dataset.glass=valid(level);}
  apply(d.glassLevel);
  const original=rwSettingsView;
  const equipment=RW_EQUIPMENT.types;
  const normalizeEquipment=RW_EQUIPMENT.normalize;
  if(!Array.isArray(d.trainingProfiles)||!d.trainingProfiles.length){d.trainingProfiles=[{id:'default',name:'Default',preferences:{...(d.trainingPreferences||{}),equipment:normalizeEquipment(d.trainingPreferences?.equipment)}}];}
  let profile=d.trainingProfiles.find(p=>p.id===d.activeTrainingProfile)||d.trainingProfiles[0];
  for(const item of d.trainingProfiles){
    const prefs=item.preferences=item.preferences||{};
    prefs.equipment=normalizeEquipment(prefs.equipment);
    if(typeof prefs.equipmentRestricted!=='boolean')prefs.equipmentRestricted=!!prefs.equipment.length;
    prefs.equipmentOther=prefs.equipmentOther||'';
  }
  d.activeTrainingProfile=profile.id;d.trainingPreferences=profile.preferences;
  function current(){if(!Array.isArray(d.trainingProfiles)||!d.trainingProfiles.length){d.trainingProfiles=[{id:'default',name:'Default',preferences:{equipment:[],equipmentRestricted:false,equipmentOther:''}}];d.activeTrainingProfile='default';}const p=d.trainingProfiles.find(p=>p.id===d.activeTrainingProfile)||d.trainingProfiles[0];d.trainingPreferences=p.preferences;return p;}
  function activate(p){profile=p;d.activeTrainingProfile=p.id;d.trainingPreferences=p.preferences;save();draw();}
  window.RW_EQUIPMENT_MATCH=record=>!d.trainingPreferences?.equipmentRestricted||RW_EQUIPMENT.matches(record,d.trainingPreferences.equipment,d.trainingPreferences.equipmentOtherEnabled?d.trainingPreferences.equipmentOther:'');
  window.RW_EQUIPMENT_PRIORITIZE=records=>RW_EQUIPMENT.prioritize(records,{...d.trainingPreferences,equipmentOther:d.trainingPreferences?.equipmentOtherEnabled?d.trainingPreferences.equipmentOther:''});
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const icons={
    Appearance:'<path d="M12 3a9 9 0 1 0 0 18V3z"/>',
    'Training profile':'<path d="M4 8h16M4 16h16M8 5v6M16 13v6"/>',
    'Workout & rest':'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    'Data & storage':'<path d="M4 7c0-4 16-4 16 0v10c0 4-16 4-16 0zM4 7c0 4 16 4 16 0"/>',
    'About & updates':'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v1"/>'
  };
  function icon(name){return '<span class="rw-setting-symbol"><svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[name]||'')+'</svg></span>';}
  function section(name,html){return '<h2 class="rw-settings-group-title">'+esc(name)+'</h2><section class="rw-settings-card rw-settings-group">'+html+'</section>';}
  function category(name,detail,route){return '<button class="rw-category-row" data-settings-route="'+route+'">'+icon(name)+'<span><b>'+esc(name)+'</b><small>'+esc(detail)+'</small></span><span class="rw-disclosure" aria-hidden="true">›</span></button>';}
  function releaseRow(name,action,paths){return '<button type="button" class="rw-category-row rw-release-row" data-release-action="'+action+'"><span class="rw-setting-symbol"><svg viewBox="0 0 24 24" aria-hidden="true">'+paths+'</svg></span><span><b>'+name+'</b>'+(action==='check'?'<small class="rw-update-inline-status" role="status" aria-live="polite"></small>':'')+'</span>'+(action==='check'?'<i class="rw-update-dot" aria-label="Update available"></i><i class="rw-update-spinner" aria-hidden="true"></i>':'')+'<span class="rw-disclosure" aria-hidden="true">&#8250;</span></button>';}
  function appearance(){
    const level=valid(d.glassLevel),index=levels.indexOf(level);
    const modes=['system','dark','light'].map(mode=>'<button class="'+((d.theme||'system')===mode?'active':'')+'" aria-pressed="'+((d.theme||'system')===mode)+'" data-rw="theme|'+mode+'">'+mode[0].toUpperCase()+mode.slice(1)+'</button>').join('');
    return '<div class="rw-page-head rw-settings-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Appearance</h1></div>'+
      section('Color scheme','<div class="rw-setting-row"><div class="rw-setting-copy"><span>Theme</span></div><div class="rw-segment rw-appearance">'+modes+'</div></div>')+
      section('Liquid Glass','<div class="rw-glass-settings"><div class="rw-glass-preview" aria-label="Demonstration of REPWISE glass"><div class="rw-preview-heading">This week</div><div class="rw-preview-days"><i>M</i><i>T</i><i>W</i><i>T</i><i>F</i><i>S</i><i>S</i></div><div class="rw-preview-card"><small>Training volume</small><b>Weekly activity</b></div><div class="rw-preview-dock rw-material" aria-hidden="true"><span>⌂</span><span>▥</span><span>◫</span><span>▦</span></div></div>'+
      '<div class="rw-glass-slider" role="slider" tabindex="0" aria-label="Liquid Glass intensity" aria-valuemin="0" aria-valuemax="2" aria-valuenow="'+index+'" aria-valuetext="'+level+'" style="--position:'+index/2+'"><span class="rw-slider-end" aria-hidden="true">○</span><div class="rw-slider-track"><i></i><span class="rw-slider-mark"></span><span class="rw-slider-mark"></span><span class="rw-slider-mark"></span><span class="rw-slider-thumb"></span></div><span class="rw-slider-end" aria-hidden="true">◉</span></div>'+
      '<div class="rw-slider-labels"><span>Off</span><span>Medium</span><span>Maximum</span></div><p class="rw-glass-description">Adjust the material used on navigation and floating controls. This setting is specific to REPWISE.</p></div>');
  }
  let equipmentDraft='';
  function equipmentEditor(prefs){
    const entries=RW_EQUIPMENT.parseOther(prefs.equipmentOther);
    return '<div class="rw-equipment-other"><label for="rw-equipment-input">Add equipment</label>'+
      '<div class="rw-equipment-input-row"><input id="rw-equipment-input" value="'+esc(equipmentDraft)+'" placeholder="e.g. adjustable dumbbells" autocomplete="off"><button type="button" data-equipment-add>Add</button></div>'+
      '<small>Enter one item, then tap Add to review it.</small>'+
      entries.map((x,i)=>'<div class="rw-list-row"><span>'+esc(x)+'</span><button type="button" data-equipment-remove="'+i+'" aria-label="Remove '+esc(x)+'">Remove</button></div>').join('')+'</div>';
  }
  function finishEquipmentEntry(){
    const text=equipmentDraft.trim();if(!text){document.getElementById('rw-equipment-input')?.focus();return;}
    const prefs=current().preferences,entries=RW_EQUIPMENT.parseOther(prefs.equipmentOther);
    const suggestion=RW_EQUIPMENT.suggest(text),selected=normalizeEquipment(prefs.equipment);
    const duplicate=entries.some(x=>x.toLowerCase()===text.toLowerCase());
    const dialog=document.createElement('dialog');dialog.className='rw-equipment-dialog';
    const exact=!!suggestion&&(RW_EQUIPMENT.identify(text)===suggestion||suggestion.toLowerCase().startsWith(text.toLowerCase()));
    const title=document.createElement('h2');title.textContent=suggestion&&selected.includes(suggestion)?'Looks like you already have '+suggestion:suggestion?(exact?'Equipment match: '+suggestion:'Did you mean '+suggestion+'?'):'Review equipment';
    const detail=document.createElement('p');detail.textContent=suggestion&&selected.includes(suggestion)?'This equipment is already selected.':duplicate?'This item is already added.':suggestion?'Add the matching equipment to your profile.':'Add this as a custom equipment name.';
    dialog.append(title,detail);
    function close(){dialog.remove();}
    function commit(type){
      if(type){prefs.equipment=[...new Set([...selected,type])];}
      else if(!duplicate){prefs.equipmentOther=[...entries,text].join('; ');prefs.equipmentOtherEnabled=true;}
      equipmentDraft='';close();save();draw();
    }
    function button(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',action);dialog.append(b);}
    if(suggestion&&!selected.includes(suggestion))button('Add '+suggestion,()=>commit(suggestion));
    if(!duplicate&&(!suggestion||!selected.includes(suggestion)&&text.toLowerCase()!==suggestion.toLowerCase()))button('Add as custom',()=>commit(null));
    button('Cancel',close);
    dialog.addEventListener('close',close,{once:true});document.body.append(dialog);
    if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');
  }
  document.addEventListener('input',e=>{if(e.target.id==='rw-equipment-input')equipmentDraft=e.target.value;});
  document.addEventListener('keydown',e=>{if(e.target.id==='rw-equipment-input'&&e.key==='Enter'){e.preventDefault();finishEquipmentEntry();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-equipment-add],[data-equipment-remove]');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.hasAttribute('data-equipment-add')){finishEquipmentEntry();return;}
    const prefs=current().preferences,entries=RW_EQUIPMENT.parseOther(prefs.equipmentOther);
    entries.splice(+b.dataset.equipmentRemove,1);prefs.equipmentOther=entries.join('; ');save();draw();
  },true);
  rwSettingsView=function(page){
    if(page==='appearance')return appearance();
    if(page==='profile'){
      const p=current(),base=document.createElement('template');base.innerHTML=original();
      const rows=Array.from(base.content.querySelectorAll('.rw-setting-row')).filter(r=>['Training goal','Experience level','Exercise preference'].includes(r.querySelector('.rw-setting-copy span')?.textContent.trim())).map(r=>r.outerHTML).join('');
      return '<div class="rw-page-head rw-settings-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Training profiles</h1></div>'+section('Profiles',d.trainingProfiles.map(x=>'<button class="rw-category-row" data-profile-id="'+esc(x.id)+'" aria-pressed="'+(x.id===p.id)+'"><span><b>'+esc(x.name)+'</b></span><span class="rw-check">'+(x.id===p.id?'✓':'')+'</span></button>').join('')+'<button class="rw-category-row" data-profile-create>＋ Create profile</button>')+section('Preferences',rows+category('Available equipment',p.preferences.equipmentRestricted?([...normalizeEquipment(p.preferences.equipment),...(p.preferences.equipmentOtherEnabled&&p.preferences.equipmentOther?[p.preferences.equipmentOther]:[])].join(', ')||'Choose equipment'):'Any equipment','equipment'));
    }
    if(page==='equipment'){
      const prefs=current().preferences,selected=normalizeEquipment(prefs.equipment),restricted=!!prefs.equipmentRestricted;
      const row=(x,checked,attr)=>'<button class="rw-category-row" '+attr+'="'+esc(x)+'" aria-pressed="'+checked+'"><span><b>'+esc(x)+'</b></span><span class="rw-check">'+(checked?'&#10003;':'')+'</span></button>';
      const choices=restricted?section('Select all that apply',equipment.map(x=>row(x,selected.includes(x),'data-equipment')).join('')+row('Other',!!prefs.equipmentOtherEnabled,'data-equipment-other')+(prefs.equipmentOtherEnabled?equipmentEditor(prefs):'')) : '';
      return '<div class="rw-page-head rw-settings-head"><button class="rw-back" data-rw="back" aria-label="Back">&#8249;</button><h1>Available equipment</h1></div>'+section('Equipment access',row('Any equipment',!restricted,'data-equipment-any')+'<p class="rw-equipment-help">Turn off Any equipment to select what you have. Matching exercises appear first; all exercises remain available.</p>')+choices;
    }
    const template=document.createElement('template');template.innerHTML=original();
    const content=template.content,rows=Array.from(content.querySelectorAll('.rw-setting-row'));
    const groups={'Training profile':[],'Workout & rest':[],'Data & storage':[],'About & updates':[]};
    for(const row of rows){
      const name=row.querySelector('.rw-setting-copy span')?.textContent.trim();
      if(name==='Check for updates')continue;
      if(name==='Version'){
        const version=window.RepwiseUpdateUI?.installedVersion()||'Checking…';
        const latest=window.RepwiseUpdateUI?.availableVersion?.();
        groups['About & updates'].push('<div class="rw-setting-row"><div class="rw-setting-copy"><span>Installed version</span></div><span class="rw-value static">'+esc(version)+'</span></div>'+
          '<div class="rw-setting-row" data-rw-latest-row '+(latest?'':'hidden')+'><div class="rw-setting-copy"><span>Latest available</span></div><span class="rw-value static" data-rw-latest-version>'+esc(latest||'')+'</span></div>'+
          releaseRow('Check for updates','check','<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>')+
          releaseRow('What’s New','installed','<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>')+
          releaseRow('Update History','history','<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4-2v6l4 2"/>'));
        continue;
      }
      if(name==='Appearance'||name==='Units')continue;
      if(['Training goal','Experience level','Available equipment','Exercise preference'].includes(name))continue;
      const group=['Training goal','Experience level','Available equipment','Exercise preference'].includes(name)?'Training profile':
        ['Automatic Rest Time','Recommended Rest Periods','Default Rest Duration'].includes(name)?'Workout & rest':
        ['Version','Check for updates','PWA diagnostics'].includes(name)?'About & updates':'Data & storage';
      groups[group].push(row.outerHTML);
    }
    if(window.RW_CLEAR_WORKOUTS_CONTROL)groups['Data & storage'].push(window.RW_CLEAR_WORKOUTS_CONTROL());
    groups['Data & storage'].push('<button class="rw-category-row" data-backup-restore><span><b>Restore local backup</b><small>Import a REPWISE JSON export</small></span><span class="rw-disclosure">›</span></button>');
    const offline=content.querySelector('.rw-offline-availability')?.outerHTML||'';
    const header='<div class="rw-page-head rw-settings-head"><button class="rw-back" data-rw="back" aria-label="Back">‹</button><h1>Settings</h1></div>';
    return header+section('General',category('Appearance',(d.theme||'system')+' · '+valid(d.glassLevel)+' glass','appearance')+
      (rows.find(r=>r.querySelector('.rw-setting-copy span')?.textContent==='Units')?.outerHTML||'')+
      category('Training profile',current().name,'profile'))+
      Object.entries(groups).map(([name,items])=>items.length?section(name,items.join('')+(name==='Data & storage'?offline:'')):'').join('')+
      (location.pathname.includes('/staging/')?section('Staging tools','<a class="rw-category-row" href="responsive-preview.html" target="_blank" rel="noopener"><span><b>Responsive preview</b><small>Inspect mobile and desktop layouts</small></span><span class="rw-disclosure">›</span></a>'):'')+
      '<p class="rw-settings-foot">REPWISE · Workout data is stored locally on this device.</p>';
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-settings-route]');
    if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    window.RW_OPEN_SETTINGS_PAGE?.(b.dataset.settingsRoute);
  },true);
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-profile-id],[data-profile-create],[data-equipment],[data-equipment-any],[data-equipment-other]');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    if(b.hasAttribute('data-profile-id')){const p=d.trainingProfiles.find(x=>x.id===b.dataset.profileId);if(p&&p!==current())activate(p);return;}
    if(b.hasAttribute('data-profile-create')){const name=prompt('Profile name');if(!name?.trim())return;const p={id:'profile-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),name:name.trim().slice(0,60),preferences:{...current().preferences,equipment:[...normalizeEquipment(current().preferences.equipment)]}};d.trainingProfiles.push(p);activate(p);return;}
    const prefs=current().preferences;
    if(b.hasAttribute('data-equipment-any'))prefs.equipmentRestricted=!prefs.equipmentRestricted;
    else if(b.hasAttribute('data-equipment-other'))prefs.equipmentOtherEnabled=!prefs.equipmentOtherEnabled;
    else {const x=b.dataset.equipment,selected=normalizeEquipment(prefs.equipment);prefs.equipment=selected.includes(x)?selected.filter(v=>v!==x):[...selected,x];}
    save();draw();
  },true);
  let drag=null,frame=0,position=0,slider=null,trackRect=null,latestX=0;
  const clamp=v=>Math.max(0,Math.min(1,v));
  function preview(el,p){
    position=clamp(p);el.style.setProperty('--position',String(position));
    const endpoint=position<=.015?'left':position>=.985?'right':'';
    if(slider===el&&endpoint!==el.dataset.endpoint){
      el.dataset.endpoint=endpoint;
      if(endpoint&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        el.querySelectorAll('.rw-slider-end')[endpoint==='left'?0:1]?.animate([{scale:'1'},{scale:'.86'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'});
      }
    }
    const preview=el.closest('.rw-glass-settings')?.querySelector('.rw-glass-preview');
    if(preview){
      preview.style.setProperty('--preview-level',String(position));
      preview.dataset.glass=levels[Math.round(position*2)];
      // Interpolate material locally while the global preset stays unchanged.
      preview.style.setProperty('--preview-alpha',String(position<.5?1-position*.8:.6-(position-.5)*.5));
      preview.style.setProperty('--preview-blur',Math.max(0,position*20)+'px');
    }
  }
  function commit(el,p){
    const i=Math.round(clamp(p)*2),level=levels[i];
    el.classList.remove('is-dragging');el.classList.add('is-settling');
    preview(el,i/2);el.setAttribute('aria-valuenow',String(i));el.setAttribute('aria-valuetext',level);
    d.glassLevel=level;apply(level);save();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const thumb=el.querySelector('.rw-slider-thumb');
      thumb?.animate([{scale:'1'},{scale:'1.08 .93'},{scale:'1'}],{duration:300,easing:'cubic-bezier(.2,.8,.3,1)'});
      if(i===0||i===2)el.querySelectorAll('.rw-slider-end')[i===0?0:1]?.animate([{scale:'1'},{scale:'.88'},{scale:'1'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'});
    }
  }
  function fromX(el,x){const rect=trackRect||el.querySelector('.rw-slider-track').getBoundingClientRect();return clamp((x-rect.left)/Math.max(1,rect.width));}
  document.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.rw-glass-slider');if(!el||e.button!==0)return;
    e.preventDefault();slider=el;drag=e.pointerId;trackRect=el.querySelector('.rw-slider-track').getBoundingClientRect();el.classList.remove('is-settling');el.classList.add('is-dragging');
    try{el.setPointerCapture(drag);}catch{}
    preview(el,fromX(el,e.clientX));
  });
  document.addEventListener('pointermove',e=>{
    if(drag!==e.pointerId||!slider)return;
    latestX=e.clientX;
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(slider)preview(slider,fromX(slider,latestX));});
  },{passive:true});
  function end(e,cancel){
    if(drag!==e.pointerId||!slider)return;
    cancelAnimationFrame(frame);frame=0;
    const el=slider;slider=null;drag=null;
    commit(el,cancel?levels.indexOf(valid(d.glassLevel))/2:fromX(el,e.clientX));trackRect=null;
  }
  document.addEventListener('pointerup',e=>end(e,false));
  document.addEventListener('pointercancel',e=>end(e,true));
  document.addEventListener('lostpointercapture',e=>end(e,true));
  document.addEventListener('keydown',e=>{
    const el=e.target.closest('.rw-glass-slider');if(!el)return;
    const i=Number(el.getAttribute('aria-valuenow')),next=({ArrowLeft:i-1,ArrowDown:i-1,ArrowRight:i+1,ArrowUp:i+1,Home:0,End:2})[e.key];
    if(next==null)return;e.preventDefault();commit(el,Math.max(0,Math.min(2,next))/2);
  });
  window.RW_GLASS_PRESETS={apply,valid};
})();
