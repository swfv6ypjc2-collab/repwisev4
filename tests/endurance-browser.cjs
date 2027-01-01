const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-equipment-'));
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
 let ws;
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Edge unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const click=async selector=>{console.log('Click',selector);assert.ok(await ev('!!document.querySelector('+JSON.stringify(selector)+')'),selector);await ev('document.querySelector('+JSON.stringify(selector)+').click()');await sleep(180);};
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'standalone',{value:true,configurable:true})"});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(1200);
  await send('Performance.enable');await send('HeapProfiler.enable');
  const memory=async()=>{await send('HeapProfiler.collectGarbage');const m=Object.fromEntries((await send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return {heap:m.JSHeapUsedSize,dom:await send('Memory.getDOMCounters')};};
  const samples=[await memory()];let checks=0,seed=83721;const failures=[];
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<120;i++){
   const tab=['Home','Training','Insights','History'][Math.floor(rand()*4)];
   const ok=await ev("(()=>{const b=document.querySelector('[data-a=\"tab,"+tab+"\"]');b?.click();const v=document.querySelector('#v');v.scrollTop=0;return document.querySelectorAll('#n button.on').length===1&&document.querySelector('#n button.on').dataset.a==='tab,"+tab+"';})()");
   checks++;if(!ok)failures.push('tab '+i);
   if(tab==='Home'&&rand()<.35){
    const cleared=await ev("(()=>{document.querySelector('[data-a=\"settings\"]')?.click();document.querySelector('[data-a=\"tab,Home\"]')?.click();return !!document.querySelector('.rx-compact-header');})()");
    checks++;if(!cleared)failures.push('settings '+i);
   }
   if(i%30===29)samples.push(await memory());
   await sleep(500);
  }
  assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);console.log('ENDURANCE '+JSON.stringify({rounds:120,checks,failures,samples}));
 }finally{ws?.close();edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
