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
  await send('Performance.enable');
  const metrics=async()=>Object.fromEntries((await send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const before=await metrics();
  const sample=await ev(`(async()=>{
   const nav=document.querySelector('#n'),button=nav.querySelector('button.on'),r=nav.getBoundingClientRect(),b=button.getBoundingClientRect();
   const y=b.top+b.height/2,x=b.left+b.width/2,raf=()=>new Promise(requestAnimationFrame);
   button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:51,button:0,clientX:x,clientY:y}));
   let last=await raf(),frames=[];
   for(let i=0;i<120;i++){
    document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,cancelable:true,pointerId:51,clientX:r.left+15+(r.width-30)*(1-Math.cos(i/12))/2,clientY:y}));
    const now=await raf();frames.push(now-last);last=now;
   }
   document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:51,clientX:x,clientY:y}));
   return {frames:frames.length,over25ms:frames.filter(x=>x>25).length,maxMs:Math.max(...frames)};
  })()`);
  const after=await metrics(),delta={};for(const key of ['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration'])delta[key]=+(after[key]-before[key]).toFixed(5);
  await click('[data-a="tab,Home"]');
  const points=await ev("(()=>{const a=document.querySelector('[data-a=\"tab,Home\"]').getBoundingClientRect(),b=document.querySelector('[data-a=\"tab,History\"]').getBoundingClientRect();return {x:a.left+a.width/2,y:a.top+a.height/2,end:b.left+b.width/2}})()");
  const touch=(type,x)=>send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:points.y}]});
  await touch('touchStart',points.x);
  for(let i=1;i<=12;i++){await touch('touchMove',points.x+(points.end-points.x)*i/12);await sleep(18);}
  await touch('touchEnd',0);await sleep(450);
  assert.ok(await ev("document.querySelector('#n button.on')?.dataset.a==='tab,History'"),'touch drag selects History');
  assert.equal(await ev("document.querySelector('#n').style.getPropertyValue('--rw-tab-x')"),'300%','indicator follows selected tab');
  assert.deepEqual(errors,[]);console.log('DRAGBENCH '+JSON.stringify({sample,delta}));
 }finally{ws?.close();edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
