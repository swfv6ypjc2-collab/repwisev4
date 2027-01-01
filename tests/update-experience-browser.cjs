const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-nav-')),headed=!!process.env.REPWISE_HEADED;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
let version=86;
const server=http.createServer((req,res)=>{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');let data=fs.readFileSync(f);if(p==='sw.js')data=Buffer.from(data.toString().replace("const BUILD='v86'","const BUILD='v"+version+"'"));res.end(data);});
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
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(200);}throw Error('Timed out '+expression);};
  await until("!!navigator.serviceWorker.controller&&!!window.checkRepwiseUpdate");
  await until("!document.querySelector('#rw-startup')||document.querySelector('#rw-startup').classList.contains('is-hidden')");
  check(await ev("!!document.querySelector('#v').children.length"),'Startup opens application');
  await ev("window.__updates=[];navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='REPWISE_UPDATE_PROGRESS')__updates.push(e.data)});d.past=[{id:'safe-test',name:'Test session',date:new Date().toISOString(),sets:[]}];save()");
  version=87;
  await ev("window.checkRepwiseUpdate()");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='notice'");
  check(await ev("document.querySelector('#rw-pwa-update-title').textContent==='Update available'"),'Update notice');
  check(await ev("__updates.length>1&&__updates.every(x=>x.completed>=0&&x.completed<=x.total)"),'Actual cached-file progress');
  await click('#rw-pwa-update-accept');
  check(await ev("document.querySelector('#rw-pwa-update-layer').dataset.mode==='confirm'"),'Review opens confirmation');
  await click('#rw-pwa-update-later');
  check(await ev("document.querySelector('#rw-pwa-update-layer').dataset.mode==='notice'"),'Cancel returns to notice');
  await ev("d.now={id:'active-test',name:'Active',start:Date.now(),runningSince:Date.now(),elapsedMs:0,ex:[]};save()");
  check(await ev("document.querySelector('#rw-pwa-update-layer').hidden"),'Active workout hides update');
  await ev("window.checkRepwiseUpdate()");
  check(await ev("!!d.now&&!!navigator.serviceWorker.controller"),'Active workout prevents update');
  await ev("d.now=null;save()");
  await until("document.querySelector('#rw-pwa-update-layer')?.dataset.mode==='notice'&&!document.querySelector('#rw-pwa-update-layer').hidden");
  await click('#rw-pwa-update-accept');
  await ev("setTimeout(()=>document.querySelector('#rw-pwa-update-accept').click(),50);true");
  await until("!!navigator.serviceWorker.controller&&localStorage.getItem('repwise.update.installed')==='v87'&&!!document.querySelector('#v')&&typeof d!=='undefined'");
  await until("document.readyState==='complete'&&typeof d!=='undefined'&&d.past.some(w=>w.id==='safe-test')");
  check(await ev("d.past.some(w=>w.id==='safe-test')"),'Saved workout survives update');
  console.log('UPDATE_BROWSER '+JSON.stringify({passed,failed}));

 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
