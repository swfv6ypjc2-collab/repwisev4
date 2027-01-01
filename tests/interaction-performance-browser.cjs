const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-nav-')),headed=!!process.env.REPWISE_HEADED;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const baseline=new Map();
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost'),before=url.pathname.startsWith('/before/'),p=decodeURIComponent(url.pathname.split('/').slice(2).join('/')||'index.html'),f=path.resolve(root,p);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');
 let data=fs.readFileSync(f);
 if(before){if(!baseline.has(p)){try{baseline.set(p,cp.execFileSync('C:/Program Files/Git/cmd/git.exe',['show','HEAD:'+p],{cwd:root,stdio:['ignore','pipe','ignore']}));}catch{baseline.set(p,data);}}data=baseline.get(p);}
 res.end(data);
});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const bin=process.env.REPWISE_BROWSER||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome');
 const args=['--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=440,940','about:blank'];
 if(!headed)args.unshift('--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader');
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


  await send('Runtime.enable');await send('Page.enable');await send('Performance.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(100);}throw Error('Timeout '+expression);};
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});
  await until("!!document.querySelector('.rw-product-home canvas')");
  await sleep(1000);
  const metrics=async()=>{await send('HeapProfiler.collectGarbage');const r=await send('Performance.getMetrics');return Object.fromEntries(r.metrics.filter(x=>['JSHeapUsedSize','Nodes','Documents','LayoutCount','RecalcStyleCount','TaskDuration'].includes(x.name)).map(x=>[x.name,x.value]));};
  const before=await metrics();
  const navigation=await ev("(async()=>{const frames=[],latency=[];let last=0,run=true;function frame(t){if(last)frames.push(t-last);last=t;if(run)requestAnimationFrame(frame)}requestAnimationFrame(frame);const nav=['Training','Insights','History','Home'];for(let i=0;i<24;i++){const b=document.querySelector('#n [data-a=\"tab,'+nav[i%4]+'\"]');const t=performance.now();b.click();await new Promise(r=>requestAnimationFrame(()=>{latency.push(performance.now()-t);r()}));await new Promise(r=>setTimeout(r,160));}run=false;const p=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*q))]||0;return {frames:frames.length,p50:p(frames,.5),p95:p(frames,.95),over25:frames.filter(x=>x>25).length,inputToNextFrameP95:p(latency,.95),actions:latency.length}})()");
  await until("!!document.querySelector('.rw-product-home canvas')");
  const point=await ev("(()=>{const c=document.querySelector('.rw-product-home canvas');c.scrollIntoView({block:'center'});const r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await ev("window.__rwFrames=[];window.__rwSampling=true;requestAnimationFrame(function f(t){if(window.__rwLast)window.__rwFrames.push(t-window.__rwLast);window.__rwLast=t;if(window.__rwSampling)requestAnimationFrame(f)})");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  for(let i=1;i<=20;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+i*3,y:point.y}]});await sleep(16);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(400);
  const anatomy=await ev("(()=>{window.__rwSampling=false;const a=window.__rwFrames.sort((x,y)=>x-y);return {frames:a.length,p50:a[Math.floor(a.length*.5)]||0,p95:a[Math.floor(a.length*.95)]||0,over25:a.filter(x=>x>25).length,state:window.REPWISE_ANATOMY_AUDIT.state('a3d')?.yaw}})()");
  await ev("document.querySelector('#n [data-a=\"tab,Training\"]').click();document.querySelector('#n [data-a=\"tab,Home\"]').click()");
  await sleep(500);const after=await metrics();
  console.log('INTERACTION_PERFORMANCE '+JSON.stringify({environment:'Chromium 390x844, software WebGL, local concurrent workload',before,after,navigation,anatomy}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});