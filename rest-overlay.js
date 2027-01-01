/* Coordinate the two independent glass overlays without changing the scrollport. */
(function () {
  const host=document.getElementById('r'), nav=document.getElementById('n');
  const root=document.documentElement, stage=document.getElementById('app-stage');
  if(!host||!nav||!stage)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let active=false, mode='timer', presence=0, share=0, frame=0, ghost=null;
  function paint(){
    const w=window.innerWidth, mobile=w<=600, circle=58, gap=8;
    const dock=Math.min(420,Math.max(0,w-28)), side=(w-dock)/2;
    const q=Math.max(0,Math.min(1,parseFloat(nav.style.getPropertyValue('--rw-nav-progress'))||0));
    const normalWidth=mobile?w-60+28*q:Math.min(390+30*q,w-60+24*q);
    const normalHeight=mobile?52+6*q:56+10*q;
    const navTarget=circle+Math.max(0,dock-2*circle-gap)*share;
    const timerTarget=Math.max(0,dock-gap-navTarget);
    const set=(key,value)=>root.style.setProperty(key,value.toFixed(2)+'px');
    // The Home control travels to the right edge as the timer grows on the left.
    set('--rw-rest-nav-left',((w-normalWidth)/2)*(1-presence)+(side+dock-navTarget)*presence);
    set('--rw-rest-nav-width',normalWidth*(1-presence)+navTarget*presence);
    set('--rw-rest-timer-width',timerTarget*presence);
    set('--rw-rest-side',side);
    set('--rw-rest-height',normalHeight*(1-presence)+circle*presence);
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
    const fromP=presence,fromS=share,start=performance.now();
    root.dataset.restMotion='true';
    function finish(){
      presence=p;share=s;paint();frame=0;
      if(!active&&p===0){delete root.dataset.restNav;delete root.dataset.restMotion;delete root.dataset.restExiting;controls();ghost?.remove();ghost=null;}
    }
    if(reduced.matches){finish();return;}
    function step(now){
      const t=Math.min(1,(now-start)/380);
      // Critically damped spring, normalized to land exactly at the target.
      const ease=(1-(1+7*t)*Math.exp(-7*t))/(1-8*Math.exp(-7));
      presence=fromP+(p-fromP)*ease;share=fromS+(s-fromS)*ease;paint();
      if(t<1)frame=requestAnimationFrame(step);else finish();
    }
    frame=requestAnimationFrame(step);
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
  document.getElementById('v')?.addEventListener('scroll',()=>{if(root.dataset.restMotion)paint();},{passive:true});
  reduced.addEventListener?.('change',()=>{if(reduced.matches&&root.dataset.restMotion)animateTo(active?1:0,active&&mode==='navigation'?1:0);});
  sync();
})();
