/* Coordinate the two independent glass overlays without changing the scrollport. */
(function () {
  const host=document.getElementById('r'), nav=document.getElementById('n');
  const root=document.documentElement, stage=document.getElementById('app-stage');
  if(!host||!nav||!stage)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=false, mode='timer', presence=0, share=0, frame=0, finishTimer=0, ghost=null;
  function paint(p=presence,s=share){
    const w=window.innerWidth, mobile=w<=600, circle=58, gap=8;
    const dock=Math.min(420,Math.max(0,w-28)), side=(w-dock)/2;
    const q=Math.max(0,Math.min(1,parseFloat(nav.style.getPropertyValue('--rw-nav-progress'))||0));
    const normalWidth=mobile?w-60+28*q:Math.min(390+30*q,w-60+24*q);
    const normalHeight=mobile?52+6*q:56+10*q;
    const navTarget=circle+Math.max(0,dock-2*circle-gap)*s;
    const timerTarget=Math.max(0,dock-gap-navTarget);
    const set=(key,value)=>root.style.setProperty(key,value.toFixed(2)+'px');
    // Navigation stays anchored on the left while the timer grows on the right.
    set('--rw-rest-nav-left',((w-normalWidth)/2)*(1-p)+side*p);
    set('--rw-rest-nav-width',normalWidth*(1-p)+navTarget*p);
    set('--rw-rest-timer-width',timerTarget*p);
    set('--rw-rest-side',side);
    set('--rw-rest-height',normalHeight*(1-p)+circle*p);
    set('--rw-rest-content-width',Math.max(0,dock-circle-gap));
  }
  function controls(){
    const compact=active&&mode==='timer';
    for(const button of nav.querySelectorAll('button')){
      const home=button.dataset.a==='tab,Home';
      button.inert=compact&&!home;
      if(compact&&home)button.setAttribute('aria-label','Expand navigation');
      else button.removeAttribute('aria-label');
    }
    const body=host.querySelector('.rw-rest-body'), mini=host.querySelector('[data-rest-mini]');
    if(body){body.inert=active&&mode==='navigation';body.setAttribute('aria-hidden',String(active&&mode==='navigation'));}
    if(mini){mini.inert=mode!=='navigation';mini.setAttribute('aria-hidden',String(mode!=='navigation'));mini.tabIndex=mode==='navigation'?0:-1;}
  }
  function animateTo(p,s){
    cancelAnimationFrame(frame);
    clearTimeout(finishTimer);
    const initial=!root.dataset.restMotion;
    if(initial){
      root.dataset.restInitial='true';
      paint(0,0);
      root.dataset.restMotion='true';
      // Establish the starting geometry once. CSS handles the transition.
      void nav.offsetWidth;
      delete root.dataset.restInitial;
    }
    function finish(){
      frame=0;finishTimer=0;
      delete root.dataset.restMoving;
      if(!active&&p===0){delete root.dataset.restNav;delete root.dataset.restMotion;delete root.dataset.restExiting;controls();ghost?.remove();ghost=null;}
      window.dispatchEvent(new Event('repwise:dock-settled'));
    }
    function target(){
      presence=p;share=s;paint();frame=0;
      if(reduced.matches){finish();return;}
      finishTimer=setTimeout(finish,360);
    }
    root.dataset.restMoving='true';
    if(initial&&!reduced.matches)frame=requestAnimationFrame(target);
    else target();
  }
  function setMode(next){
    if(!active||mode===next)return;
    mode=next;root.dataset.restNav=mode;controls();animateTo(1,mode==='navigation'?1:0);
  }
  function sync(){
    const card=host.querySelector('.rw-rest-card');
    if(card&&!active){
      ghost?.remove();ghost=null;active=true;mode='timer';
      root.dataset.restNav=mode;controls();animateTo(1,0);
    }else if(!card&&active){
      active=false;
      // Retain a noninteractive visual copy while the timer contracts away.
      if(!reduced.matches&&lastCard){
        ghost=lastCard.cloneNode(true);ghost.classList.add('rw-rest-exit');
        ghost.setAttribute('aria-hidden','true');ghost.inert=true;stage.appendChild(ghost);
      }
      root.dataset.restExiting='true';controls();animateTo(0,0);
    }
    if(card)lastCard=card;
  }
  let lastCard=null;
  // Capture before the application's delegated tab handler can navigate Home.
  document.addEventListener('click',event=>{
    const home=event.target.closest?.('#n [data-a="tab,Home"]');
    if(active&&mode==='timer'&&home){event.preventDefault();event.stopImmediatePropagation();setMode('navigation');return;}
    if(active&&event.target.closest?.('[data-rest-mini]')){
      event.preventDefault();event.stopImmediatePropagation();setMode('timer');
    }
  },true);
  new MutationObserver(sync).observe(host,{childList:true});
  new MutationObserver(controls).observe(nav,{childList:true});
  window.addEventListener('resize',()=>{if(root.dataset.restMotion)paint();});
  reduced.addEventListener?.('change',()=>{if(reduced.matches&&root.dataset.restMotion)animateTo(active?1:0,active&&mode==='navigation'?1:0);});
  sync();
})();
