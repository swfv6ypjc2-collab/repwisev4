const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-nav-')),headed=!!process.env.REPWISE_HEADED;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
let version=94;
const server=http.createServer((req,res)=>{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');let data=fs.readFileSync(f);if(p==='sw.js')data=Buffer.from(data.toString().replace("const BUILD='v94'","const BUILD='v"+version+"'"));if(p==='release-notes.js'&&version===95)data=Buffer.from(data.toString().replace("version: 'v94'","version: 'v95'").replace('More reliable scrolling in sheets and dialogs.','Fixture release for testing'));res.end(data);});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const bin=process.env.REPWISE_BROWSER||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome');
 const args=['--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=440,940','about:blank'];
 if(!headed)args.unshift('--headless=new','--disable-gpu');
 const browser=cp.spawn(bin,args,{stdio:'ignore',windowsHide:!headed});let ws,passed=0,failed=0;
 const check=(condition,label)=>{if(condition)passed++;else{failed++;throw Error(label);}if(headed)console.log('PASS',label);};
 const progress=task=>{const f=process.env.REPWISE_BROWSER_PROGRESS;if(f)fs.writeFileSync(f,JSON.stringify({task,passed,failed,total:passed+failed,status:task==='Complete'?'complete':'running',updatedAt:new Date().toISOString()}));};
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Browser unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const click=async s=>{await ev('document.querySelector('+JSON.stringify(s)+').click()');if(headed)await sleep(550);};

  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(200);}throw Error('Timed out '+expression);};
  await until("!!navigator.serviceWorker.controller&&!!window.checkRepwiseUpdate");
  await until("!document.querySelector('#rw-startup')||document.querySelector('#rw-startup').classList.contains('is-hidden')");
  check(await ev("!!document.querySelector('#v').children.length"),'Startup opens application');
  await click('[data-a="settings"]');
  await until("!!document.querySelector('[data-release-action=check]')");
  await ev("window.__checks=0;window.__update=ServiceWorkerRegistration.prototype.update;ServiceWorkerRegistration.prototype.update=function(){__checks++;return __update.call(this)};window.checkRepwiseUpdate();window.checkRepwiseUpdate();true");
  check(await ev("document.querySelector('[data-release-action=check]').getAttribute('aria-busy')==='true'"),'Check uses an inline busy state');
  await until("document.querySelector('.rw-update-inline-status')?.textContent.includes('up to date')");
  check(await ev("__checks<=1&&!document.querySelector('#rw-pwa-update-layer:not([hidden])')"),'Repeated taps share the current check and show no notification');
  await ev("ServiceWorkerRegistration.prototype.update=__update;true");
  await ev("window.__timeout=window.setTimeout;window.setTimeout=(fn,ms,...args)=>__timeout(fn,ms===15000?50:ms,...args);ServiceWorkerRegistration.prototype.update=()=>new Promise(()=>{});window.checkRepwiseUpdate();true");
  await until("document.querySelector('.rw-update-inline-status')?.textContent.includes('check')");
  check(await ev("document.querySelector('[data-release-action=check]').getAttribute('aria-busy')==='false'"),'Stalled checks return an inline error');
  await ev("window.setTimeout=__timeout;ServiceWorkerRegistration.prototype.update=__update;true");
  await click('[data-a="tab,Home"]');
  await ev("window.__updates=[];navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='REPWISE_UPDATE_PROGRESS')__updates.push(e.data)});d.past=[{id:'safe-test',name:'Test session',date:new Date().toISOString(),sets:[]}];save()");
  version=95;
  await ev("window.__noticeEntrances=0;document.addEventListener('animationstart',e=>{if(e.animationName==='rw-update-in'&&document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='notice')__noticeEntrances++});navigator.serviceWorker.getRegistration().then(r=>r.update())");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='notice'");
  check(await ev("document.querySelector('#rw-pwa-update-title').textContent==='Update available'"),'Update notice');
  check(await ev("__updates.length>1&&__updates.every(x=>x.completed>=0&&x.completed<=x.total)"),'Actual cached-file progress');
  await ev("Promise.all([navigator.serviceWorker.getRegistration().then(r=>r.update()),...Array.from({length:5},()=>Promise.resolve(window.dispatchEvent(new Event('pageshow'))))])");
  await sleep(300);
  check(await ev("__noticeEntrances===1"),'Repeated detection has one entrance');
  const fastReview=await ev("(async()=>{ServiceWorkerRegistration.prototype.update=()=>new Promise(()=>{});try{return await Promise.race([window.checkRepwiseUpdate().then(()=>true),new Promise(r=>setTimeout(()=>r(false),2000))])}finally{ServiceWorkerRegistration.prototype.update=__update}})()");
  check(fastReview,'A waiting update can be reviewed while the network check is stalled');
  check(await ev("document.querySelector('#rw-pwa-update-layer').dataset.mode==='confirm'"),'Review opens confirmation');
  check(await ev("document.querySelector('#app-stage').inert&&document.documentElement.classList.contains('rw-modal-locked')"),'Review locks the background');
  check(await ev("document.querySelector('.rw-release-meta').textContent.includes('v95')&&document.querySelector('.rw-release-content').textContent.includes('Fixture release')"),'Review uses waiting worker release notes');
  for(const theme of ['light','dark']){
    await ev("rwApplyAppearance("+JSON.stringify(theme)+");true");
    check(await ev("[...document.querySelectorAll('.rw-release-group h3')].every(h=>{const a=h.querySelector('svg').getBoundingClientRect(),b=h.querySelector('span').getBoundingClientRect();return Math.abs(b.left-a.right-8)<2&&Math.abs((a.top+a.bottom)-(b.top+b.bottom))<4})"),'Release headings align in '+theme+' at 390px');
    await sleep(300);
    const clip=await ev("(()=>{const r=document.querySelector('#rw-pwa-update-card').getBoundingClientRect();return {x:Math.ceil(r.x)+12,y:Math.ceil(r.y)+12,width:340,height:300,scale:1}})()");
    const shot=await send('Page.captureScreenshot',{format:'png',clip,fromSurface:true});
    const baseline=path.join(__dirname,'baselines','release-'+theme+'.png');
    if(process.env.REPWISE_UPDATE_BASELINES){fs.mkdirSync(path.dirname(baseline),{recursive:true});fs.writeFileSync(baseline,Buffer.from(shot.data,'base64'));}
    else {
      check(fs.existsSync(baseline),'Release baseline exists '+theme);
      const ref=fs.readFileSync(baseline).toString('base64');
      const diff=await ev("(async()=>{const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='data:image/png;base64,'+s});const [a,b]=await Promise.all([load('"+shot.data+"'),load('"+ref+"')]);if(a.width!==b.width||a.height!==b.height)return 1;const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const x=c.getContext('2d');x.drawImage(a,0,0);const p=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(b,0,0);const q=x.getImageData(0,0,c.width,c.height).data;let bad=0;for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>35)bad++;return bad/(p.length/4)})()");
      check(diff<.20,'Release visual difference '+theme+' '+diff);
    }
  }
  await click('#rw-pwa-update-later');
  await until("document.querySelector('#rw-pwa-update-layer').hidden");
  check(await ev("!!JSON.parse(localStorage.getItem('repwise.update.reminders.v1'))['staging:v95']"),'Maybe Later persists reminder');
  await send('Page.reload');
  await until("document.readyState==='complete'&&!!window.RepwiseUpdateUI&&!!navigator.serviceWorker.controller");
  await sleep(1300);
  check(await ev("document.querySelector('#rw-pwa-update-layer')?.hidden!==false&&document.documentElement.hasAttribute('data-repwise-update-available')"),'Reload suppresses reminder but retains available indicator');
  await click('[data-a="settings"]');
  await until("!!document.querySelector('[data-release-action=check]')");
  check(await ev("!!document.querySelector('[data-release-action=installed]')&&!!document.querySelector('[data-release-action=history]')&&getComputedStyle(document.querySelector('.rw-update-dot')).display!=='none'"),'Settings exposes release controls and indicator');
  await ev("d.now={id:'active-test',name:'Active',start:Date.now(),runningSince:Date.now(),elapsedMs:0,ex:[]};save()");
  await ev("window.checkRepwiseUpdate()");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='confirm'");
  check(await ev("!!d.now&&!!navigator.serviceWorker.controller&&document.querySelector('#rw-pwa-update-accept').disabled"),'Manual review remains available while active, but installation is blocked');
  check(await ev("document.querySelector('#rw-pwa-update-message').textContent.includes('workout')"),'Installation explains the workout safeguard');
  await ev("d.now=null;save();window.__field=document.createElement('textarea');document.body.append(__field);__field.focus();__field.value='Unsaved draft';__field.dispatchEvent(new Event('input',{bubbles:true}));true");
  await sleep(80);
  check(await ev("RepwiseUpdateBridge.state().unsavedChanges&&!RepwiseUpdateBridge.state().safe"),'A genuinely edited field blocks installation');
  await ev("window.checkRepwiseUpdate()");
  check(await ev("document.querySelector('#rw-pwa-update-layer').dataset.mode==='confirm'&&document.querySelector('#rw-pwa-update-accept').disabled&&__field.value==='Unsaved draft'"),'Checking preserves an unsaved draft and still opens notes');
  await ev("__field.value='';__field.dispatchEvent(new Event('input',{bubbles:true}));__field.remove();true");
  await sleep(80);
  check(await ev("RepwiseUpdateBridge.state().safe"),'Reverted and detached fields do not leave a dirty flag');
  await ev("d.now=null;d.pendingCompletion=d.past[0];d.completionReceiptId=d.past[0].id;save()");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='confirm'&&!document.querySelector('#rw-pwa-update-accept').disabled");
  await ev("setTimeout(()=>document.querySelector('#rw-pwa-update-accept').click(),50);true");
await until("!!navigator.serviceWorker.controller&&localStorage.getItem('repwise.update.installed')==='v95'&&!!document.querySelector('#v')&&typeof d!=='undefined'");
  await until("document.readyState==='complete'&&typeof d!=='undefined'&&d.past.some(w=>w.id==='safe-test')");
  check(await ev("d.past.some(w=>w.id==='safe-test')"),'Saved workout survives update');
  check(await ev("!d.pendingCompletion&&tab==='Home'"),'Update returns to Home without reopening completion');
  check(await ev("!JSON.parse(localStorage.getItem('repwise.update.reminders.v1')||'{}')['staging:v95']&&!document.documentElement.hasAttribute('data-repwise-update-available')"),'Installed update clears reminder and indicator');
  await ev("window.RepwiseUpdateUI.openInstalled()");
  check(await ev("document.querySelector('.rw-release-content').textContent.includes('v95')"),'Installed release notes');
  await click('#rw-pwa-update-later');
  await ev("window.RepwiseUpdateUI.openHistory()");
  check(await ev("document.querySelectorAll('.rw-release-content details').length>=2"),'Expandable release history');
  console.log('UPDATE_BROWSER '+JSON.stringify({passed,failed}));

 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
