const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-gestures-edge-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));
});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const edge=cp.spawn(process.env.REPWISE_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Browser debugging port unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const check=(ok,msg)=>{if(!ok)throw Error(msg);console.log('PASS',msg);};
  const click=async selector=>{await ev("document.querySelector("+JSON.stringify(selector)+").click()");await sleep(400);};
  const touch=async(type,x,y)=>Promise.race([
   send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]}),
   new Promise((_,reject)=>setTimeout(()=>reject(Error('Timed out: '+type)),5000))
  ]);
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(2200);
  // Dispatch a controllable edge gesture, including a reversal and cancellation.
  const edge=async(type,x)=>ev("(()=>{const v=document.getElementById('v'),t=new Touch({identifier:1,target:v,clientX:"+x+",clientY:240});v.dispatchEvent(new TouchEvent('"+type+"',{bubbles:true,cancelable:true,touches:'"+type+"'==='touchend'?[]:[t],changedTouches:[t]}));})()");
  await ev("document.getElementById('v').scrollTop=100");
  await click('[data-a="settings"]');
  await touch('touchStart',8,240);
  await touch('touchMove',35,240);await touch('touchMove',90,240);await touch('touchMove',165,240);
  check(await ev("document.querySelector('#app-stage').classList.contains('rw-swipe-active')"),'emulated touch starts interactive edge preview');
  await touch('touchMove',65,240);await touch('touchCancel');await sleep(420);
  check(await ev("!document.querySelector('.rw-swipe-preview')"),'cancelled touch clears preview');
  await edge('touchstart',8);await edge('touchmove',180);
  check(await ev("document.getElementById('app-stage').classList.contains('rw-swipe-active')&&!!document.querySelector('.rw-swipe-preview')"),'previous screen preview mounts');
  const position=()=>ev("new DOMMatrix(getComputedStyle(document.getElementById('v')).transform).m41");
  const half=await position();await edge('touchmove',90);const reverse=await position();
  check(half>100&&reverse>0&&reverse<half,'edge preview tracks and reverses');
  await edge('touchend',90);await sleep(420);
  check(await ev("!document.querySelector('.rw-swipe-preview')&&document.querySelector('#v h1')?.textContent==='Settings'"),'short swipe cancels');
  await edge('touchstart',8);await edge('touchmove',260);await edge('touchend',260);await sleep(500);
  check(await ev("!document.querySelector('.rw-swipe-preview')&&!!document.querySelector('.rx-compact-home')"),'completed swipe returns to Home');
  check(await ev("Math.abs(document.getElementById('v').scrollTop-100)<3"),'previous scroll position restored');
  const tabs=await ev("Array.from(document.querySelectorAll('#n button')).map(b=>{const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})");
  await touch('touchStart',...tabs[0]);await sleep(390);
  check(await ev("document.getElementById('n').dataset.tabDrag==='true'"),'long press lifts glass');
  await touch('touchMove',...tabs[2]);await sleep(100);
  check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Home'"),'drag does not navigate before release');
  await touch('touchEnd');await sleep(500);
  check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Insights'"),'release selects nearest tab');
  await touch('touchStart',...tabs[1]);await sleep(390);await touch('touchMove',...tabs[3]);await touch('touchCancel');await sleep(450);
  check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Insights'&&!document.getElementById('n').dataset.tabDrag"),'cancel restores selected tab');
  await click('[data-a="tab,Training"]');await click('[data-rx^="routine-review|"]');await click('[data-rx="start-day|0"]');
  await ev("window.checkRepwiseUpdate?.()");
  check(await ev("document.querySelector('.rw-glass-toast')?.textContent.includes('Finish your workout')"),'active workout update notice is compact glass');
  const point=await ev("(()=>{const r=document.querySelector('.rw-glass-toast').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");
  await touch('touchStart',...point);await touch('touchMove',point[0],point[1]+55);await touch('touchEnd');await sleep(300);
  check(await ev("!document.querySelector('.rw-glass-toast')"),'swipe down dismisses notice');
  check(errors.length===0,'no runtime exceptions');ws.close();
 }finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
