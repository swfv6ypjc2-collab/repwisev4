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
  nav?.addEventListener('pointerdown',expand,{capture:true});
  nav?.addEventListener('focusin',expand);
  paint(1);
  // Keep a single selection surface alive while the app re-renders its tabs.
  // Its position follows the selected button, including during dock resizing.
  let selectedTab = '', tabTimer = 0, tabAnimatingUntil = 0;
  function placeTabIndicator(animate = false) {
    const button=nav?.querySelector('button.on');
    if(!button)return;
    const index=Array.from(nav.querySelectorAll('button')).indexOf(button);
    if(index<0)return;
    const name=button.dataset.a,changed=!!selectedTab&&name!==selectedTab;
    if(animate&&name===selectedTab)return;
    if(!changed&&!nav.dataset.tabSettle)nav.dataset.tabSnap='true';
    nav.style.setProperty('--rw-tab-x',(index*100)+'%');
    nav.dataset.tabReady='true';
    if(nav.dataset.tabSnap){getComputedStyle(nav,'::before').transform;delete nav.dataset.tabSnap;}
    if(animate&&changed){
      clearTimeout(tabTimer);button.classList.remove("rw-tab-bounce");void button.offsetWidth;
      button.classList.add("rw-tab-bounce");tabTimer=setTimeout(()=>button.classList.remove("rw-tab-bounce"),340);
    }
    selectedTab=name;
  }
  if (nav) {
    new MutationObserver(() => placeTabIndicator(true)).observe(nav, { childList: true });
    if (window.ResizeObserver) new ResizeObserver(() => {
      if(!root.dataset.restMoving)placeTabIndicator();
    }).observe(nav);
    window.addEventListener('repwise:dock-settled',()=>placeTabIndicator());
    window.addEventListener('resize', () => placeTabIndicator());
    placeTabIndicator();
    let press=null, hold=0, suppressUntil=0, settleTimer=0, dragFrame=0, geometry=null, dragX=0;
    window.addEventListener('resize',()=>{geometry=null;});
    if(window.ResizeObserver)new ResizeObserver(()=>{geometry=null;}).observe(nav);
    const haptic=()=>{try{navigator.vibrate?.(8);}catch{}};
    function paintDrag() {
      dragFrame=0;
      if(!press?.held)return;
      if(!geometry){
        const box=nav.getBoundingClientRect(), buttons=Array.from(nav.querySelectorAll('button:not([inert])'));
        geometry={left:box.left+nav.clientLeft,rects:buttons.map(b=>b.getBoundingClientRect())};
      }
      const {left,rects}=geometry;if(!rects.length)return;
      const width=rects[0].width, min=rects[0].left-left;
      const max=rects.at(-1).right-left-width;
      const x=Math.max(min,Math.min(max,dragX-left-width/2));
      const nearest=rects.reduce((best,r,i)=>Math.abs(r.left+r.width/2-dragX)<Math.abs(rects[best].left+rects[best].width/2-dragX)?i:best,0);
      if(press.nearest!==nearest){press.nearest=nearest;haptic();}
      nav.style.setProperty('--rw-drag-x',x+'px');
      nav.style.setProperty('--rw-drag-stretch',String(1.04+Math.min(.06,Math.abs(dragX-press.lastX)/1800)));
      press.lastX=dragX;
    }
    function moveGlass(x){
      dragX=x;
      if(!dragFrame)dragFrame=requestAnimationFrame(paintDrag);
    }
    function finishPress(cancel) {
      clearTimeout(hold);
      if(!press)return;
      if(dragFrame){cancelAnimationFrame(dragFrame);paintDrag();} dragFrame=0;geometry=null;
      const p=press;press=null;
      if(!p.held)return;
      suppressUntil=performance.now()+500;
      const x=nav.style.getPropertyValue('--rw-drag-x');
      nav.dataset.tabSnap='true';
      nav.style.setProperty('--rw-tab-x',x);
      delete nav.dataset.tabDrag;
      getComputedStyle(nav,'::before').transform;
      delete nav.dataset.tabSnap;
      nav.dataset.tabSettle='true';
      tabAnimatingUntil=performance.now()+350;
      const buttons=Array.from(nav.querySelectorAll('button:not([inert])'));
      const destination=buttons[p.nearest];
      if(!cancel&&destination&&!destination.classList.contains('on'))destination.click();
      placeTabIndicator(true);
      // Cancelling or releasing on the same tab still settles the glass.
      if(cancel||!destination||destination.classList.contains('on'))placeTabIndicator();
      clearTimeout(settleTimer);
      settleTimer=setTimeout(()=>{delete nav.dataset.tabSettle;},360);
    }
    nav.addEventListener('pointerdown',e=>{
      if(e.button!==0||document.documentElement.dataset.restNav==='timer'||!e.target.closest('button'))return;
      clearTimeout(hold);geometry=null;
      press={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,held:false,nearest:0};
      hold=setTimeout(()=>{
        if(!press)return;
        press.held=true;nav.dataset.tabDrag='true';
        try{nav.setPointerCapture(press.id);}catch{}
        haptic();moveGlass(press.lastX);
      },120);
    });
    document.addEventListener('pointermove',e=>{
      if(!press||e.pointerId!==press.id)return;
      if(!press.held&&Math.abs(e.clientX-press.x)>8&&Math.abs(e.clientX-press.x)>Math.abs(e.clientY-press.y)*1.4){clearTimeout(hold);press.held=true;nav.dataset.tabDrag='true';try{nav.setPointerCapture(press.id);}catch{}haptic();}
      else if(!press.held&&Math.abs(e.clientY-press.y)>10){finishPress(true);return;}
      if(press.held){if(e.cancelable)e.preventDefault();moveGlass(e.clientX);}
    },{passive:false});
    document.addEventListener('pointerup',e=>{if(press?.id===e.pointerId)finishPress(false);});
    document.addEventListener('pointercancel',e=>{if(press?.id===e.pointerId)finishPress(true);});
    nav.addEventListener('lostpointercapture',()=>{if(press)finishPress(true);});
    nav.addEventListener('contextmenu',e=>{if(press?.held)e.preventDefault();});
    document.addEventListener('click',e=>{
      if(e.isTrusted&&performance.now()<suppressUntil&&nav.contains(e.target)){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
  }
  scroller?.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  nav?.addEventListener('focusin', () => { target = 1; paint(1); });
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
