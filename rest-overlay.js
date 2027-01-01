/* Independent, interruptible timer controls. No navigation or scroll changes on toggle. */
(function(){
  const root=document.documentElement,host=document.getElementById('r'),nav=document.getElementById('n');
  if(!host||!nav)return;
  let expanded='',state={workout:null,rest:null},toggle=null,iconPage='';
  // The dock and the navigation share the same paths, even during a redraw.
  const navPaths=window.RW_NAV_PATHS=Object.freeze({
    Home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',
    Training:'M3 9v6M7 6v12M7 12h10M17 6v12M21 9v6',
    Insights:'M5 20v-7h3v7M10 20V8h3v12M15 20V4h3v16',
    History:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4'
  });
  const icons={
    pause:'<path d="M8 5v14m8-14v14"/>',play:'<path d="m8 5 11 7-11 7z"/>',
    skip:'<path d="m5 5 10 7-10 7zM19 5v14"/>'};
  const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';
  function syncNav(){
    if(!toggle||!toggle.isConnected){
      toggle=document.createElement('button');toggle.type='button';toggle.className='rw-nav-toggle';toggle.setAttribute('aria-label','Expand navigation');nav.append(toggle);iconPage='';
    }
    const current=nav.querySelector('button[aria-current="page"][data-a],button.on[data-a]');
    const selected=current?.dataset.a?.split(',')[1];
    const page=navPaths[selected]?selected:navPaths[iconPage]?iconPage:'Home';
    if(page!==iconPage||!toggle.querySelector('svg')){
      toggle.innerHTML=svg('<path d="'+navPaths[page]+'"/>');iconPage=page;
      toggle.setAttribute('aria-label','Expand navigation, current page: '+page);
    }
    for(const b of nav.querySelectorAll('button[data-a]'))b.inert=!!expanded;
    toggle.inert=!expanded;toggle.tabIndex=expanded?0:-1;
  }
  function setExpanded(next){
    expanded=next&&state[next]?next:'';
    if(expanded)root.dataset.dockExpanded=expanded;else delete root.dataset.dockExpanded;
    for(const card of host.querySelectorAll('[data-dock-kind]')){
      const open=card.dataset.dockKind===expanded;
      card.dataset.open=String(open);
      const mini=card.querySelector('.rw-dock-mini'),detail=card.querySelector('.rw-dock-detail');
      mini.inert=open;mini.tabIndex=open?-1:0;detail.inert=!open;
      mini.setAttribute('aria-expanded',String(open));detail.setAttribute('aria-hidden',String(!open));
    }
    syncNav();
  }
  function make(kind){
    const card=document.createElement('section');card.className='rw-dock-card';card.dataset.dockKind=kind;
    const rest=kind==='rest';
    card.innerHTML='<button type="button" class="rw-dock-mini" data-dock-toggle="'+kind+'"><b data-dock-time></b></button>'+
      '<div class="rw-dock-detail"><button type="button" class="rw-dock-readout" data-dock-toggle="'+kind+'" aria-label="Collapse '+(rest?'rest timer':'workout clock')+'"><b data-dock-time></b>'+(rest?'<small data-dock-status></small>':'')+'</button>'+
      '<div class="rw-dock-actions">'+(rest?'<button data-rx="rest-adjust|-30" aria-label="Subtract 30 seconds">&#8722;30</button><button data-rx="rest-adjust|30" aria-label="Add 30 seconds">+30</button>':'')+
      '<button type="button" data-rx="'+(rest?'rest-pause':'session-pause')+'" data-dock-pause></button>'+
      (rest?'<button type="button" data-rx="rest-skip" aria-label="Skip rest">'+svg(icons.skip)+'</button>':'')+'</div>'+
      (rest?'<div class="rw-dock-progress" role="progressbar" aria-label="Rest remaining" aria-valuemin="0" aria-valuemax="100"><i></i></div>':'')+'</div>';
    host.append(card);return card;
  }
  function render(next){
    state=next;
    const kinds=state.rest?['rest']:state.workout?['workout']:[];
    const previousExpanded=expanded;
    if(!kinds.includes(expanded))expanded='';
    let added=false;
    for(const card of host.querySelectorAll('[data-dock-kind]'))if(!kinds.includes(card.dataset.dockKind))card.remove();
    for(const kind of kinds){
      const data=state[kind];let card=host.querySelector('[data-dock-kind="'+kind+'"]');
      if(!card){card=make(kind);added=true;}
      for(const time of card.querySelectorAll('[data-dock-time]'))if(time.textContent!==data.time)time.textContent=data.time;
      const mini=card.querySelector('.rw-dock-mini');mini.setAttribute('aria-label',(kind==='rest'?'Rest timer':'Workout clock')+', '+data.time+(data.paused?', paused':'')+'. Expand');
      const status=card.querySelector('[data-dock-status]'),label=data.paused?'Paused':'Rest';
      if(status&&status.textContent!==label)status.textContent=label;
      card.classList.toggle('rw-clock-long',data.time.length>5);
      const pause=card.querySelector('[data-dock-pause]'),mode=data.paused?'play':'pause';
      if(pause.dataset.mode!==mode){pause.dataset.mode=mode;pause.innerHTML=svg(icons[mode]);pause.setAttribute('aria-label',(data.paused?'Resume ':'Pause ')+kind);}
      if(kind==='rest'){
        const track=card.querySelector('.rw-dock-progress'),pct=Math.max(0,Math.min(100,data.progress||0)),v=String(Math.round(pct));
        if(track.getAttribute('aria-valuenow')!==v){track.setAttribute('aria-valuenow',v);track.firstElementChild.style.transform='scaleX('+pct/100+')';}
      }
    }
    if(kinds.length){if(root.dataset.dockCount!==String(kinds.length))root.dataset.dockCount=String(kinds.length);}else delete root.dataset.dockCount;
    if(added||previousExpanded!==expanded)setExpanded(expanded);
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-dock-toggle],.rw-nav-toggle');if(!b)return;
    e.preventDefault();e.stopImmediatePropagation();
    const kind=b.dataset.dockToggle||'';setExpanded(kind&&kind!==expanded?kind:'');
  },true);
  window.addEventListener('repwise:nav-selection',syncNav);
  new MutationObserver(syncNav).observe(nav,{childList:true});
  syncNav();window.RW_DOCK={render};
})();
