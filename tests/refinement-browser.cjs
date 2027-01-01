const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-refine-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const edge=cp.spawn(process.env.REPWISE_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break}catch{}await sleep(200)}
  if(!port)throw Error('Edge unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  const check=(v,msg)=>{assert.ok(v,msg);console.log('PASS',msg)};
  const click=async s=>{check(await ev('!!document.querySelector('+JSON.stringify(s)+')'),'found '+s);await ev('document.querySelector('+JSON.stringify(s)+').click()');await sleep(180)};
  const mouse=(type,x,y,extra={})=>send('Input.dispatchMouseEvent',{type,x,y,...extra});
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});await send('Performance.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'standalone',{value:true,configurable:true})"});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(1500);
  const capture=async name=>{if(!process.env.REPWISE_SCREENSHOT_DIR)return;const shot=await send('Page.captureScreenshot',{format:'png'});fs.mkdirSync(process.env.REPWISE_SCREENSHOT_DIR,{recursive:true});fs.writeFileSync(path.join(process.env.REPWISE_SCREENSHOT_DIR,name+'.png'),Buffer.from(shot.data,'base64'));};
  const metrics=async()=>Object.fromEntries((await send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const sample=async()=>{
   const before=await metrics();
   await ev("window.__frames=[];window.__sampling=true;requestAnimationFrame(function tick(t){__frames.push(t);if(__sampling)requestAnimationFrame(tick)})");
   await ev("document.querySelector('#n [data-a=\"tab,Home\"]').click()");await sleep(80);
   await ev("document.querySelector('[data-rest-mini]').click()");await sleep(550);
   const frames=await ev("__sampling=false;__frames"),after=await metrics();
   const dt=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
   console.log('METRICS dock',JSON.stringify({frames:dt.length,p95Ms:dt.length?+dt[Math.min(dt.length-1,Math.floor(dt.length*.95))].toFixed(2):null,layouts:after.LayoutCount-before.LayoutCount,layoutMs:+((after.LayoutDuration-before.LayoutDuration)*1000).toFixed(2)}));
  };
  if(!process.argv.includes('--baseline')){
   await click('[data-a="settings"]');await capture('settings');
   check(await ev("['Units','Data Mode'].every(n=>[...document.querySelectorAll('.rw-setting-copy span')].filter(e=>e.textContent.trim()===n).length===1)"),'unique Units and Data Mode');
   const size=await ev("(()=>{const s=document.querySelector('[data-rw=rest-duration]'),r=s.getBoundingClientRect();return {w:r.width,scroll:document.querySelector('#v').scrollWidth,disabled:s.disabled}})()");
   check(size.w>=100&&size.scroll<=391&&size.disabled,'automatic duration fully sized');
   await click('[data-rw="auto"]');await click('[data-rw="auto"]');
   const rec=await ev("[...document.querySelectorAll('[role=switch]')].map(e=>({a:e.dataset.rw,checked:e.getAttribute('aria-checked')}))");console.log('INFO switches',JSON.stringify(rec));
   await click('[data-settings-route="appearance"]');
   const touch=(type,x,y)=>send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
   await touch('touchStart',5,350);await touch('touchMove',55,350);await touch('touchMove',160,350);await sleep(80);
   check(await ev("document.querySelector('#app-stage').classList.contains('rw-swipe-active')"),'edge swipe previews previous screen');
   await touch('touchMove',12,350);await touch('touchEnd',0,0);await sleep(400);
   check(await ev("!!document.querySelector('.rw-glass-slider')&&!document.querySelector('.rw-swipe-preview')"),'edge swipe cancellation retains page');
   await touch('touchStart',5,350);await touch('touchMove',60,350);await touch('touchMove',250,350);await touch('touchEnd',0,0);await sleep(450);
   check(await ev("!!document.querySelector('[data-settings-route=appearance]')&&!document.querySelector('.rw-swipe-preview')"),'edge swipe commits back to Settings');
   await click('[data-rw="back"]');
   await ev("window.REPWISE_TOAST('Test notification')");await sleep(350);
   const notice=await ev("(()=>{const r=document.querySelector('.rw-glass-toast').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,top:r.top}})()");
   await mouse('mousePressed',notice.x,notice.y,{button:'left',clickCount:1});await mouse('mouseMoved',notice.x,notice.y+55,{button:'left',buttons:1});await mouse('mouseReleased',notice.x,notice.y+55,{button:'left',clickCount:1});await sleep(300);
   check(await ev("!document.querySelector('.rw-glass-toast')"),'downward dismissal');
   check(await ev("getComputedStyle(document.body,'::before').pointerEvents==='none'"),'decorative blur ignores touches');
   await ev("window.repwiseViewportDiagnostics.setColors(true)");
   await click('#rw-viewport-color-tools button');
   await ev("window.repwiseViewportDiagnostics.setColors(false)");
   await ev("window.openRepwiseDiagnostics()");
   check(await ev("!!document.querySelector('#rw-pwa-diagnostics [role=dialog]')"),'diagnostic dialog opens above blur');
   await ev("[...document.querySelectorAll('#rw-pwa-diagnostics button')].find(b=>b.textContent==='Close').click()");
   check(await ev("!document.querySelector('#rw-pwa-diagnostics')"),'diagnostic dialog closes');
   const tabs=await ev("[...document.querySelectorAll('#n button')].map(b=>{const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})");
   await mouse('mousePressed',tabs[0].x,tabs[0].y,{button:'left',clickCount:1});
   await mouse('mouseMoved',tabs[2].x,tabs[2].y,{button:'left',buttons:1});await sleep(80);
   check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Home'&&document.querySelector('#n').dataset.tabDrag==='true'"),'immediate drag previews selection without navigating');
   await mouse('mouseReleased',tabs[2].x,tabs[2].y,{button:'left',clickCount:1});await sleep(400);
   check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Insights'"),'release navigates to dragged tab');
   const edge=await ev("(()=>{const n=document.querySelector('#n'),a=n.getBoundingClientRect(),b=n.querySelector('button.on').getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,right:a.right}})()");
   await mouse('mousePressed',edge.x,edge.y,{button:'left',clickCount:1});
   await mouse('mouseMoved',edge.right+18,edge.y,{button:'left',buttons:1});await sleep(60);
   check(await ev("document.querySelector('#n').dataset.dragEdge==='end'&&getComputedStyle(document.querySelector('#n')).userSelect==='none'"),'edge stretch and text selection suppression');
   await mouse('mouseReleased',edge.right+18,edge.y,{button:'left',clickCount:1});await sleep(500);
   check(await ev("(()=>{const n=document.querySelector('#n'),p=getComputedStyle(n,'::before'),x=new DOMMatrix(p.transform).m41;return n.querySelector('button.on').dataset.a==='tab,History'&&Math.abs(x-3*parseFloat(p.width))<2&&!n.dataset.tabDrag})()"),'highlight rebounds to the History slot');
      await click('[data-a="tab,Home"]');
   await ev("window.REPWISE_TOAST('Automatic dismissal')");await sleep(3000);check(await ev("!document.querySelector('.rw-glass-toast')"),'automatic dismissal');
  }
  await send('Page.bringToFront');await sleep(300);
  await click('[data-a="tab,Training"]');await click('[data-rx^="routine-review|"]');await click('[data-rx="start-day|0"]');await click('[data-rx="set-done|0,0"]');await sleep(400);
  if(!process.argv.includes('--baseline')){
   const layout=await ev("(()=>{const b=[...document.querySelectorAll('.rw-rest-actions button')].map(e=>e.getBoundingClientRect()),r=document.querySelector('.rw-rest-readout').getBoundingClientRect(),t=document.querySelector('.rw-rest-track').getBoundingClientRect(),c=document.querySelector('.rw-rest-card').getBoundingClientRect();return {widths:b.map(x=>x.width),ys:b.map(x=>x.y+x.height/2),readY:r.y+r.height/2,readX:r.x,trackX:t.x,trackRight:c.right-t.right,cardX:c.x}})()");
   check(Math.max(...layout.widths)-Math.min(...layout.widths)<1&&Math.max(...layout.ys)-Math.min(...layout.ys)<1&&Math.abs(layout.readY-layout.ys[0])<2&&Math.abs(layout.readX-layout.trackX)<2&&Math.abs(layout.trackRight-(layout.trackX-layout.cardX))<2,'countdown, controls and track align evenly');
  }
  await capture('rest-timer');await sample();
  if(!process.argv.includes('--baseline')){
   check(await ev("document.documentElement.dataset.restNav==='timer'&&!!document.querySelector('[data-rest-clock]')"),'interrupted dock retains timer');
   await send('Emulation.setDeviceMetricsOverride',{width:320,height:700,deviceScaleFactor:3,mobile:true});await sleep(400);
   const narrow=await ev("(()=>{const c=document.querySelector('.rw-rest-card').getBoundingClientRect(),b=[...document.querySelectorAll('.rw-rest-actions button')].map(e=>e.getBoundingClientRect()),r=document.querySelector('.rw-rest-readout').getBoundingClientRect();return {left:c.left,right:c.right,readRight:r.right,buttons:b.map(x=>({left:x.left,right:x.right,y:x.y}))}})()");
   check(narrow.readRight<=narrow.buttons[0].left&&narrow.buttons.every(b=>b.left>=narrow.left&&b.right<=narrow.right&&b.y===narrow.buttons[0].y),'narrow timer controls fit and align');
   await click('[data-rx="rest-pause"]');
   check(await ev("document.querySelector('[data-rest-status]').textContent==='Paused'"),'paused label remains available');
   await click('[data-rx="rest-pause"]');
   await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});await sleep(400);
   await click('[data-rx="rest-skip"]');
   await sleep(400);
   check(await ev("!!document.querySelector('[data-workout-clock]')&&!document.querySelector('[data-rest-clock]')"),'workout elapsed dock replaces skipped rest');
   await ev("document.querySelector('[data-workout-expand]').click()");await sleep(400);
   check(await ev("document.documentElement.dataset.restNav==='navigation'"),'first elapsed tap expands navigation');
   await ev("document.querySelector('[data-workout-return]').click()");await sleep(400);
   check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Training'&&!!document.querySelector('#rx-session-clock')"),'second elapsed tap returns to active workout');
   await ev("document.querySelector('#n button:first-child').click()");await sleep(400);
   await ev("document.querySelector('[data-workout-return]').click()");await sleep(400);
   await ev("document.querySelector('[data-a=\"tab,History\"]').click()");await sleep(400);
   check(await ev("document.querySelector('.rw-dock-current-icon').dataset.page==='tab,History'"),'compact dock shows current History icon');
   check(errors.length===0,'no runtime exceptions');
  }
  ws.close();
 }finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
