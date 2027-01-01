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
  const result=await ev(`(async()=>{
   let seed=71631,checks=0;const failures=[],frames=[];
   const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const check=(ok,label)=>{checks++;if(!ok&&failures.length<20)failures.push(label)};
   const click=s=>{const el=document.querySelector(s);if(el)el.click();return !!el};
   const raf=()=>new Promise(requestAnimationFrame);let last=await raf();
   for(let i=0;i<120;i++){
    const tab=['Home','Training','Insights','History'][Math.floor(rand()*4)];
    check(click('[data-a="tab,'+tab+'"]'),'tab available');
    const active=document.querySelectorAll('#n button.on');
    check(active.length===1&&active[0].dataset.a==='tab,'+tab,'selected '+tab);
    const v=document.querySelector('#v');v.scrollTop=rand()*Math.max(0,v.scrollHeight-v.clientHeight);
    if(i%3===0){const now=await raf();frames.push(now-last);last=now;}
   }
   click('[data-a="tab,Training"]');click('[data-rx="open|library"]');
   const results=document.querySelector('#rx-lib-results');
   const initial=results.querySelectorAll('.rw-library-card').length;
   check(initial===60,'initial batch');
   const more=results.querySelector('[data-rx="library-more"]');if(more){more.click();check(results.querySelectorAll('.rw-library-card').length>initial,'load more');}
   for(let i=0;i<50;i++){
    const input=document.querySelector('#rx-lib-search'),current=document.querySelector('#rx-lib-results'),term=['bench','run','curl','squat','row','treadmill'][Math.floor(rand()*6)];
    input.value=term;input.dispatchEvent(new Event('input',{bubbles:true}));
    check(document.querySelector('#rx-lib-search')===input,'input retained');
    check(current.querySelectorAll('.rw-library-card').length<=60,'search batch bounded');
    const first=current.querySelector('.rw-library-main');
    if(first){first.click();click('[data-rw="back"]');await raf();check(document.querySelector('#rx-lib-search')?.value==='','search cleared');}
   }
   return {checks,failures,frames:frames.length,over25ms:frames.filter(x=>x>25).length,maxFrameMs:Math.max(...frames)};
  })()`);
  console.log('STRESS '+JSON.stringify(result));assert.deepEqual(result.failures,[]);assert.deepEqual(errors,[]);
 }finally{ws?.close();edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
