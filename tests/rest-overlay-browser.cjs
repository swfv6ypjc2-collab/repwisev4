const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-rest-edge-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html';const f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const edge=cp.spawn(process.env.REPWISE_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break}catch{}await sleep(200)}
  if(!port)throw Error('Browser debugging port unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  const check=(ok,msg)=>{if(!ok)throw Error(msg);console.log('PASS',msg)};
  const click=async selector=>{check(await ev('!!document.querySelector('+JSON.stringify(selector)+')'),'found '+selector);await ev('document.querySelector('+JSON.stringify(selector)+').click()');await sleep(220)};
  await send('Runtime.enable');await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(2200);
  await click('[data-a="tab,Training"]');
  await click('[data-rx^="routine-review|"]');
  await click('[data-rx="start-day|0"]');
  const bounds=()=>ev("(()=>{const v=document.getElementById('v');const r=v.getBoundingClientRect();return [r.top,r.bottom,v.clientHeight]})()");
  const before=await bounds();
  await click('[data-rx="set-done|0,0"]');
  check(await ev("document.documentElement.dataset.restNav==='collapsed'"),'rest collapses navigation');
  check(JSON.stringify(await bounds())===JSON.stringify(before),'rest does not resize scrollport');
  check(await ev("getComputedStyle(document.getElementById('r')).position==='fixed'&&document.querySelector('[data-rx=\"rest-adjust|-30\"]').textContent==='−30'"),'floating timer and minus label');
  check(await ev("(()=>{const a=document.getElementById('r').getBoundingClientRect(),b=document.getElementById('rw-rest-nav-toggle').getBoundingClientRect();return a.right<=b.left&&b.bottom<=innerHeight&&a.left>=0})()"),'timer and toggle fit side by side');
  await click('#rw-rest-nav-toggle');
  check(await ev("document.documentElement.dataset.restNav==='expanded'&&!document.getElementById('n').inert"),'toggle expands without navigation');
  await click('[data-a="tab,Home"]');
  check(await ev("!!document.querySelector('[data-rest-clock]')"),'timer persists on Home');
  await click('#rw-rest-nav-toggle');
  check(await ev("document.documentElement.dataset.restNav==='collapsed'"),'can collapse after navigation');
  await click('[data-rx="rest-adjust|30"]');
  await click('[data-rx="rest-pause"]');
  check(await ev("document.querySelector('[data-rx=rest-pause]').textContent==='Resume'"),'rest pause');
  await click('[data-rx="rest-pause"]');
  await click('[data-rx="rest-skip"]');
  check(await ev("!document.documentElement.dataset.restNav&&!document.querySelector('[data-rest-clock]')&&!document.getElementById('n').inert"),'skip restores normal navigation');
  check(JSON.stringify(await bounds())===JSON.stringify(before),'scrollport remains full height after skip');
  check(errors.length===0,'no runtime exceptions');
  ws.close();
 }finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});