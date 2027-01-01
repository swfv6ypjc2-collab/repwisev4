const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-modal-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(fs.readFileSync(f));
});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const bin=process.env.REPWISE_BROWSER||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome');
 const browser=cp.spawn(bin,['--headless=new','--no-first-run','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let ws,passed=0;
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Browser unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(100);}throw Error('Timeout '+expression);};
  const check=(ok,label)=>{if(!ok)throw Error(label);passed++;};
  const click=async selector=>ev("document.querySelector("+JSON.stringify(selector)+").click();true");
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});
  await until("!!window.RW_MODAL_SCROLL&&!!navigator.serviceWorker.controller&&!!window.RepwiseUpdateUI");
  await ev("(()=>{const v=document.querySelector('#v');const spacer=document.createElement('div');spacer.style.height='1800px';v.append(spacer);v.scrollTop=420;window.__top=v.scrollTop;return true})()");
  await ev("window.RepwiseUpdateUI.openInstalled();true");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='installed'");
  check(await ev("document.querySelector('#app-stage').inert&&document.documentElement.classList.contains('rw-modal-locked')&&getComputedStyle(document.querySelector('#v')).overflowY==='hidden'"),'Release sheet locks the app scroller');
  check(await ev("document.querySelector('#v').scrollTop===__top"),'Opening preserves position');
  await ev("(()=>{const c=document.querySelector('#rw-pwa-update-card');const p=document.createElement('div');p.style.height='1800px';c.append(p);return true})()");
  const bounds=await ev("(()=>{const r=document.querySelector('#rw-pwa-update-card').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()");
  await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:bounds.x,y:bounds.y,deltaX:0,deltaY:350});await sleep(300);
  check(await ev("document.querySelector('#rw-pwa-update-card').scrollTop>0&&document.querySelector('#v').scrollTop===__top"),'Wheel scrolls sheet only');
  await send('Input.dispatchMouseEvent',{type:'mouseWheel',x:5,y:100,deltaX:0,deltaY:350});await sleep(200);
  check(await ev("document.querySelector('#v').scrollTop===__top"),'Backdrop wheel cannot scroll background');
  check(await ev("(()=>{const c=document.querySelector('#rw-pwa-update-card');c.scrollTop=100;const t=c.querySelector('h2'),touch=y=>new Touch({identifier:3,target:t,clientX:100,clientY:y});t.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[touch(140)]}));const m=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[touch(100)]});t.dispatchEvent(m);return !m.defaultPrevented})()"),'Sheet touch scrolling remains available inside its bounds');
  const edge=await ev("(()=>{const c=document.querySelector('#rw-pwa-update-card');c.scrollTop=0;const t=c.querySelector('h2');const touch=y=>new Touch({identifier:1,target:t,clientX:100,clientY:y});const start=new TouchEvent('touchstart',{bubbles:true,touches:[touch(100)]});t.dispatchEvent(start);const move=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[touch(140)]});t.dispatchEvent(move);return move.defaultPrevented})()");
  check(edge,'Top boundary stops touch chaining');
  check(await ev("(()=>{const c=document.querySelector('#rw-pwa-update-card');c.scrollTop=c.scrollHeight;const t=c.querySelector('h2');const touch=y=>new Touch({identifier:2,target:t,clientX:100,clientY:y});t.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[touch(140)]}));const m=new TouchEvent('touchmove',{bubbles:true,cancelable:true,touches:[touch(100)]});t.dispatchEvent(m);return m.defaultPrevented})()"),'Bottom boundary stops touch chaining');
  check(await ev("(()=>{const b=document.querySelector('#n button');let hits=0;b.addEventListener('click',()=>hits++);b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));return hits===0})()"),'Background actions are blocked');
  await click('#rw-pwa-update-later');await until("document.querySelector('#rw-pwa-update-layer').hidden");
  check(await ev("!document.querySelector('#app-stage').inert&&!document.documentElement.classList.contains('rw-modal-locked')&&document.querySelector('#v').scrollTop===__top"),'Closing restores exact position');
  await ev("(()=>{const a=document.createElement('dialog'),b=document.createElement('dialog');a.id='test-a';b.id='test-b';a.textContent='A';b.textContent='B';document.body.append(a,b);RW_MODAL_SCROLL.open(a);RW_MODAL_SCROLL.open(b);b.close();return true})()");
  await sleep(150);
  check(await ev("document.querySelector('#app-stage').inert&&document.querySelector('#test-a').open"),'Nested dialog retains lock');
  check(await ev("document.querySelector('#test-a').close();!document.querySelector('#app-stage').inert"),'Programmatic close releases immediately');
  await sleep(150);
  check(await ev("!document.querySelector('#app-stage').inert&&document.querySelector('#v').scrollTop===__top"),'Last dialog restores position');
  await ev("(()=>{const d=document.createElement('dialog');document.body.append(d);RW_MODAL_SCROLL.open(d);d.remove();return true})()");await sleep(100);
  check(await ev("!document.documentElement.classList.contains('rw-modal-locked')"),'Removed dialog releases lock');
  // Exercise actual app dialogs as well as the shared primitive.
  await ev("document.querySelector('[data-a=\"tab,Home\"]').click();true");
  await until("!!document.querySelector('[data-week-day]')");
  await click('[data-week-day]');await until("!!document.querySelector('.rw-week-sheet[open]')");
  check(await ev("document.querySelector('#app-stage').inert"),'Weekly sheet uses shared lock');
  await click('[data-week-action=close]');await until("!document.querySelector('.rw-week-sheet').open&&!document.querySelector('#app-stage').inert");
  await ev("window.RepwiseUpdateUI.openHistory();true");await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='history'");
  check(await ev("document.querySelector('#app-stage').inert"),'Update history uses shared lock');
  await click('#rw-pwa-update-later');await until("document.querySelector('#rw-pwa-update-layer').hidden&&!document.querySelector('#app-stage').inert");
  check(errors.length===0,'No runtime errors');
  console.log('MODAL_SCROLL_BROWSER '+JSON.stringify({passed,failed:0,viewport:'390x844'}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
