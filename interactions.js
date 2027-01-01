/* Local, non-blocking notices and an interactive preview of the previous view. */
(function () {
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let notice=null,noticeTimer=0;
  function dismissNotice(el){
    if(!el||el.dataset.closing)return;el.dataset.closing='true';clearTimeout(noticeTimer);
    el.classList.remove('rw-toast-dragging');el.classList.add('rw-toast-out');
    setTimeout(()=>{el.remove();if(notice===el)notice=null;},reduced.matches?0:260);
  }
  function toast(message,kind='info'){
    const text=String(message);
    // Repeated events describe the same visible notice and must not remount it.
    if(notice && notice.dataset.message===text && notice.dataset.kind===kind)return;
    if(notice){notice.remove();clearTimeout(noticeTimer);}
    const el=document.createElement('div');notice=el;el.className='rw-glass-toast';el.setAttribute('role',kind==='warning'||kind==='error'?'alert':'status');
    el.dataset.kind=kind;el.dataset.message=text;el.textContent=text;document.body.appendChild(el);
    let start=null,pointer=null,dy=0,previous=0,lastTime=0,velocity=0;
    const schedule=()=>{clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>dismissNotice(el),Math.max(2600,Math.min(5000,String(message).length*45)));};
    el.addEventListener('pointerdown',e=>{if(e.button!==0||start!==null)return;pointer=e.pointerId;start=e.clientY;previous=e.clientY;lastTime=performance.now();dy=0;velocity=0;clearTimeout(noticeTimer);try{el.setPointerCapture(e.pointerId);}catch{}el.classList.add('rw-toast-dragging');});
    el.addEventListener('pointermove',e=>{if(start===null||e.pointerId!==pointer)return;const now=performance.now();velocity=(e.clientY-previous)/Math.max(1,now-lastTime);previous=e.clientY;lastTime=now;dy=Math.min(0,e.clientY-start);el.style.setProperty('--rw-toast-dy',dy+'px');});
    function end(cancel,e){if(start===null||e.pointerId!==pointer)return;start=null;pointer=null;el.classList.remove('rw-toast-dragging');if(!cancel&&(dy < -36||(dy < -12&&velocity < -.65&&performance.now()-lastTime<100))){dismissNotice(el);return;}el.style.setProperty('--rw-toast-dy','0px');schedule();}
    el.addEventListener('pointerup',e=>end(false,e));el.addEventListener('pointercancel',e=>end(true,e));el.addEventListener('lostpointercapture',e=>end(true,e));
    el.addEventListener('contextmenu',e=>e.preventDefault());
    el.tabIndex=0;el.setAttribute('aria-label',String(message)+'. Press Escape to dismiss.');
    el.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter'||e.key===' '){e.preventDefault();dismissNotice(el);}});
    schedule();
  }
  let actions={},key='',section='',trail=[],gesture=null,preview=null,previewCopy=null,settleTimer=0,committing=false;
  const trails=new Map();
  const clamp=n=>Math.max(0,Math.min(1,n));
  const scroller=()=>document.getElementById('v');
  const stage=()=>document.getElementById('app-stage');
  function snapshot(){
    const view=scroller();if(!view)return null;
    const copy=view.cloneNode(true);
    const source=view.querySelectorAll('input,textarea,select,canvas');
    const dest=copy.querySelectorAll('input,textarea,select,canvas');
    source.forEach((el,i)=>{
      const target=dest[i];if(!target)return;
      if(el.tagName==='CANVAS'){
        try{target.getContext('2d')?.drawImage(el,0,0);}catch{}
      }else{
        target.value=el.value;
        if('checked' in el)target.checked=el.checked;
      }
    });
    copy.querySelectorAll('script,iframe').forEach(el=>el.remove());
    return {copy,scroll:view.scrollTop,key};
  }
  function beforeRender(next,tab){
    if(!key){key=next;section=tab;return;}
    if(next===key)return;
    if(tab!==section){
      trails.set(section,trail);trail=trails.get(tab)||[];
      section=tab;key=next;return;
    }
    const earlier=trail.findLastIndex(x=>x.key===next);
    if(earlier>=0)trail=trail.slice(0,earlier);
    else{
      const prior=snapshot();
      if(prior){trail.push(prior);if(trail.length>8)trail.shift();}
    }
    key=next;
  }
  let previewStyles='',previewSheet=null;
  function prepareStyles(){
    if(previewSheet||!window.CSSStyleSheet||!('adoptedStyleSheets' in document))return;
    try{const sheet=new CSSStyleSheet();sheet.replaceSync(styles()+'\n#v{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;overflow:auto!important;transform:none!important;animation:none!important}');previewSheet=sheet;}catch{}
  }
  window.addEventListener('load',()=>{
    if(window.requestIdleCallback)requestIdleCallback(prepareStyles,{timeout:2500});
    else setTimeout(prepareStyles,600);
  },{once:true});
  function styles(){
    if(previewStyles)return previewStyles;
    for(const sheet of document.styleSheets){
      try{previewStyles+=Array.from(sheet.cssRules,r=>r.cssText).join('\n')+'\n';}catch{}
    }
    // Theme selectors in the preview inherit the current document's variables.
    previewStyles=previewStyles.replace(/:root(\[data-theme[^\]]*\])/g,':host($1)').replace(/:root\b/g,':host');
    return previewStyles;
  }
  function mountPreview(){
    const prior=trail.at(-1),shell=stage(),view=scroller();
    if(!prior||!shell||!view)return false;
    preview=document.createElement('div');preview.className='rw-swipe-preview';
    preview.inert=true;preview.setAttribute('aria-hidden','true');
    preview.dataset.theme=document.documentElement.dataset.theme;
    preview.dataset.glass=document.documentElement.dataset.glass;
    const shadow=preview.attachShadow({mode:'closed'}),style=document.createElement('style');
    if(!previewSheet)style.textContent=styles()+'\n#v{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;overflow:auto!important;transform:none!important;animation:none!important}';
    if(previewSheet&&'adoptedStyleSheets' in shadow)shadow.adoptedStyleSheets=[previewSheet];
    else {if(previewSheet)style.textContent=previewSheet.cssRules?Array.from(previewSheet.cssRules,r=>r.cssText).join('\n'):styles();shadow.append(style);}
    previewCopy=prior.copy;shadow.append(previewCopy);
    shell.insertBefore(preview,view);
    shadow.querySelector('#v').scrollTop=prior.scroll||0;
    shell.classList.add('rw-swipe-active');
    return true;
  }
  function progress(p){
    const shell=stage();if(!shell)return;
    p=clamp(p);
    shell.style.setProperty('--rw-swipe-x',p*100+'%');
    shell.style.setProperty('--rw-swipe-radius',24*p+'px');
    shell.style.setProperty('--rw-swipe-parallax',-24*(1-p)+'%');
    shell.style.setProperty('--rw-swipe-dim',.18*(1-p));
  }
  function cleanup(){
    const shell=stage();
    shell?.classList.remove('rw-swipe-active','rw-swipe-settle');
    for(const prop of ['--rw-swipe-x','--rw-swipe-radius','--rw-swipe-parallax','--rw-swipe-dim'])shell?.style.removeProperty(prop);
    previewCopy?.remove();previewCopy=null;preview?.remove();preview=null;gesture=null;committing=false;
  }
  function settle(complete){
    if(!gesture?.started){gesture=null;return;}
    const shell=stage();shell.classList.add('rw-swipe-settle');
    progress(complete?1:0);
    clearTimeout(settleTimer);
    settleTimer=setTimeout(()=>{
      if(complete){
        committing=true;
        try{actions.back?.();}finally{
          requestAnimationFrame(()=>requestAnimationFrame(cleanup));
        }
      }else cleanup();
    },reduced.matches?0:340);
  }
  document.addEventListener('touchstart',e=>{
    if(e.touches.length!==1||committing||!actions.canBack?.()||!trail.length)return;
    const t=e.touches[0],target=e.target;
    if(t.clientX>20||!scroller()?.contains(target)||target.closest('input,textarea,select,canvas,svg,[role="slider"],.rw-3d,.rw-anatomy'))return;
    for(let el=target;el&&el!==scroller();el=el.parentElement){
      if(el.scrollWidth>el.clientWidth+2&&/(auto|scroll)/.test(getComputedStyle(el).overflowX))return;
    }
    let base=0,started=false;
    if(preview){
      if(!stage().classList.contains('rw-swipe-settle'))return;
      clearTimeout(settleTimer);
      const transform=getComputedStyle(scroller()).transform;
      base=transform==='none'?0:clamp(new DOMMatrix(transform).m41/Math.max(1,scroller().clientWidth));
      stage().classList.remove('rw-swipe-settle');progress(base);started=true;
    }
    gesture={x:t.clientX,y:t.clientY,lastX:t.clientX,lastTime:performance.now(),velocity:0,started,p:base,base};
  },{passive:true});
  document.addEventListener('touchmove',e=>{
    if(!gesture||e.touches.length!==1)return;
    const t=e.touches[0],dx=t.clientX-gesture.x,dy=t.clientY-gesture.y;
    if(!gesture.started){
      if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){gesture=null;return;}
      if(dx<9||dx<Math.abs(dy)*1.35)return;
      if(!e.cancelable||!mountPreview()){gesture=null;return;}
      gesture.started=true;
    }
    if(e.cancelable)e.preventDefault();
    const now=performance.now(),dt=Math.max(1,now-gesture.lastTime);
    gesture.velocity=(t.clientX-gesture.lastX)/dt;
    gesture.lastX=t.clientX;gesture.lastTime=now;
    gesture.p=clamp(gesture.base+dx/Math.max(1,scroller().clientWidth));progress(gesture.p);
  },{passive:false});
  document.addEventListener('touchend',()=>{
    if(!gesture)return;
    const velocity=performance.now()-gesture.lastTime<100?gesture.velocity:0;
    settle(gesture.p>.42||(gesture.p>.12&&velocity>.55));
  },{passive:true});
  document.addEventListener('touchcancel',()=>{if(gesture)settle(false);},{passive:true});
  // Let the existing popstate handler process a browser-initiated back once.
  window.addEventListener('popstate',()=>{
    if(!committing&&(gesture||preview)){clearTimeout(settleTimer);cleanup();}
  },true);
  window.REPWISE_TOAST=toast;
  window.RW_INTERACTIONS={configure(value){actions=value;},beforeRender,isCommitting:()=>committing};
})();
