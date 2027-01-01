// Viewport handling stays independent of workout data and service worker updates.
(function () {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const scroller = document.getElementById('v');
  const nav = document.getElementById('n');
  // One unit of travel spans the full size range. Keep the current value on
  // reversal and when scrolling stops, so the pill tracks the finger.
  const navTravel = 140;
  let progress = 1, target = 1, lastY = scroller?.scrollTop || 0, frame = 0, lastTime = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  function paint(value) {
    progress = clamp(value);
    nav?.style.setProperty('--rw-nav-progress', String(progress));
  }
  function tick(time) {
    frame = 0;
    if (!scroller || !nav) return;
    const y = Math.max(0, Math.min(scroller.scrollTop, scroller.scrollHeight - scroller.clientHeight));
    const delta = restoring ? 0 : y - lastY;
    lastY = y;
    if (delta) target = clamp(Math.max(1 - y / navTravel, target - delta / navTravel));
    // A short time-based filter softens noisy scroll samples while retaining
    // proportional positioning and immediate reversal from the current value.
    const elapsed = lastTime ? Math.min(32, Math.max(1, time - lastTime)) : 16;
    lastTime = time;
    const next = progress + (target - progress) * (1 - Math.exp(-elapsed / 32));
    if (Math.abs(target - next) < .001) { paint(target); lastTime = 0; return; }
    paint(next);
    frame = requestAnimationFrame(tick);
  }
  function expand(){target=1;lastY=scroller?.scrollTop||0;if(!frame)frame=requestAnimationFrame(tick);}
  let restoring=false;
  window.addEventListener('repwise:section-change',()=>{restoring=true;target=1;paint(1);requestAnimationFrame(()=>requestAnimationFrame(()=>{lastY=scroller?.scrollTop||0;restoring=false;}));});
  // Pointer gestures keep the current dock size while dragging.
  nav?.addEventListener('focusin',e=>{if(e.target?.matches?.(':focus-visible')){expand();paint(1);}});

  paint(1);
  // The highlight and the buttons share four equal, relative slots. The same
  // transform is used for dragging and settling, even while the dock resizes.
  const navInset=()=>parseFloat(getComputedStyle(nav).getPropertyValue('--rw-nav-inset'))||0;
  let selectedTab='', press=null, dragFrame=0, dragX=0, suppressUntil=0;
  function placeTabIndicator(animate=false){
    const button=nav?.querySelector('button.on');if(!button)return;
    const index=Array.from(nav.querySelectorAll('button')).indexOf(button);if(index<0)return;
    const changed=selectedTab!==button.dataset.a;selectedTab=button.dataset.a;
    if(!press?.held){
      nav.style.setProperty('--rw-tab-x',(index*100)+'%');
      nav.style.setProperty('--rw-tab-stretch','1');
    }
    nav.dataset.tabReady='true';
    // A selection can slide once between slots. Expanding the dock never
    // animates the selection away from its current slot.
    if(animate&&changed&&!press?.held&&root.dataset.restNav!=='timer'&&!root.dataset.restMoving&&!nav.dataset.tabSettle){
      nav.dataset.tabAnimate='true';clearTimeout(nav._tabAnimateTimer);
      nav._tabAnimateTimer=setTimeout(()=>delete nav.dataset.tabAnimate,260);
    }

  }
  if(nav){
    new MutationObserver(()=>placeTabIndicator(true)).observe(nav,{childList:true});
    window.addEventListener('repwise:nav-selection',()=>placeTabIndicator(true));
    window.addEventListener('resize',()=>placeTabIndicator());
    placeTabIndicator();
    function measureNav(){const box=nav.getBoundingClientRect(),inset=navInset();return {left:box.left+nav.clientLeft+inset,width:box.width-nav.clientLeft*2-inset*2};}
    if(window.ResizeObserver)new ResizeObserver(()=>{if(press)press.geometry=null;}).observe(nav);
    window.addEventListener("resize",()=>{if(press)press.geometry=null;});
    function paintDrag(){
      dragFrame=0;if(!press?.held)return;
      const geometry=root.dataset.restMoving?measureNav():(press.geometry||=measureNav());
      if(geometry.width<=0)return;
      const raw=(dragX-geometry.left)/geometry.width*4-.5-press.offset;
      const clamped=Math.max(0,Math.min(3,raw)), nearest=Math.round(clamped);
      if(press.nearest!==nearest){press.nearest=nearest;try{navigator.vibrate?.(8);}catch{}}
      const distance=Math.abs(clamped-nearest);
      const magnet=distance<.18 ? .55*Math.pow(1-distance/.18,2) : 0;
      const position=clamped+(nearest-clamped)*magnet;
      const overshoot=Math.abs(raw-clamped);
      nav.style.setProperty('--rw-tab-x',(position*100)+'%');
      nav.style.setProperty('--rw-tab-stretch',String(1+Math.min(.14,overshoot*.16)));
    }
    function finish(cancel){
      if(!press)return;
      if(dragFrame){cancelAnimationFrame(dragFrame);paintDrag();}dragFrame=0;
      const p=press;press=null;
      if(!p.held)return;
      suppressUntil=performance.now()+400;
      const buttons=Array.from(nav.querySelectorAll('button:not([inert])'));
      const destination=buttons[p.nearest];
      // Retarget the same transform from the painted drag position.
      delete nav.dataset.tabDrag;
      nav.dataset.tabSettle='true';
      if(!cancel&&destination&&!destination.classList.contains('on'))destination.click();
      placeTabIndicator(true);
      clearTimeout(nav._settleTimer);
      nav._settleTimer=setTimeout(()=>delete nav.dataset.tabSettle,360);
    }
    nav.addEventListener('pointerdown',e=>{
      const button=e.target.closest('button');
      if(e.button!==0||!button?.matches('[data-a]')||root.dataset.dockExpanded)return;
      const box=nav.getBoundingClientRect(),inset=navInset(),w=box.width-nav.clientLeft*2-inset*2;
      if(w<=0)return;
      const slot=(e.clientX-box.left-nav.clientLeft-inset)/w*4-.5;
      const nearest=Math.max(0,Math.min(3,Math.round(slot)));
      press={id:e.pointerId,x:e.clientX,y:e.clientY,offset:slot-nearest,nearest,held:false,button,geometry:{left:box.left+nav.clientLeft+inset,width:w}};
      // Capture on the original button. Moving capture to the nav fires a
      // bubbling lostpointercapture on iOS and used to cancel the drag.
      try{button.setPointerCapture(e.pointerId);}catch{}
    });
    document.addEventListener('pointermove',e=>{
      if(!press||e.pointerId!==press.id)return;
      if(!press.held&&Math.abs(e.clientX-press.x)>3&&Math.abs(e.clientX-press.x)>Math.abs(e.clientY-press.y)){
        press.held=true;nav.dataset.tabDrag='true';delete nav.dataset.tabSettle;delete nav.dataset.tabAnimate;
      }else if(!press.held&&Math.abs(e.clientY-press.y)>12){finish(true);return;}
      if(press.held){if(e.cancelable)e.preventDefault();dragX=e.clientX;if(!dragFrame)dragFrame=requestAnimationFrame(paintDrag);}
    },{passive:false});
    document.addEventListener('pointerup',e=>{if(press?.id===e.pointerId)finish(false);});
    document.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)finish(true);});
    nav.addEventListener('lostpointercapture',e=>{if(press?.id===e.pointerId&&e.target===press.button)finish(true);});
    nav.addEventListener('contextmenu',e=>e.preventDefault());
    document.addEventListener('click',e=>{
      if(e.isTrusted&&performance.now()<suppressUntil&&nav.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}
    },true);
  }
  scroller?.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: true });

  function syncDisplayMode() {
    root.classList.toggle('rx-standalone', !!navigator.standalone || !!window.matchMedia?.('(display-mode: standalone)').matches);
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.content = root.dataset.theme === 'light' ? '#F4F4F7' : '#09090D';
  }
  syncDisplayMode();
  new MutationObserver(syncDisplayMode).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  function sync() {
    const editing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    const keyboard = !!viewport && editing && window.innerHeight - viewport.height > 100;
    root.classList.toggle('rx-keyboard', keyboard);
    if (keyboard) {
      root.style.setProperty('--rx-visual-height', viewport.height + 'px');
      root.style.setProperty('--rx-visual-top', viewport.offsetTop + 'px');
    } else {
      root.style.removeProperty('--rx-visual-height');
      root.style.removeProperty('--rx-visual-top');
    }
  }
  viewport?.addEventListener('resize', sync);
  viewport?.addEventListener('scroll', sync);
  window.addEventListener('resize', sync);
  document.addEventListener('focusin', sync);
  document.addEventListener('focusout', () => setTimeout(sync, 0));
})();
