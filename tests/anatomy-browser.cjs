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

  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(200);}throw Error('Timed out '+expression);};
  const capture=async(name,selector)=>{
    if(!process.env.REPWISE_CAPTURE_DIR)return;
    const box=await ev("(()=>{let e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center'});let r=e.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height}})()");
    await sleep(350);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...box,scale:1}});
    fs.writeFileSync(path.join(process.env.REPWISE_CAPTURE_DIR,name+'.png'),Buffer.from(r.data,'base64'));
  };
  const base='http://127.0.0.1:'+server.address().port;
  if(process.env.REPWISE_CAPTURE_DIR&&process.env.REPWISE_CAPTURE_BEFORE){
    await send('Page.navigate',{url:base+'/before/'});await until("!!document.querySelector('.rw-home-map')");
    await sleep(2500);await capture('recovery-before','.rw-home-map');
  }
  await send('Page.navigate',{url:base+'/staging/'});
  await until("!!document.querySelector('.rw-home-anatomy canvas')");
  check(await ev("!!window.REPWISE_ANATOMY_AUDIT.state('a3d')"),'WebGL renderer loaded');
  check(await ev("(()=>{let c=document.querySelector('.rw-home-anatomy canvas');return c.getBoundingClientRect().height>=340&&c.getBoundingClientRect().height<=500})()"),'Mobile model height');
  check(await ev("getComputedStyle(document.querySelector('.rw-home-anatomy canvas')).touchAction.includes('pan-y')"),'Vertical scroll preserved');
  check(await ev("(()=>{const h=document.querySelector('.rw-map-title h2'),c=document.querySelector('.rw-home-map'),p=document.querySelector('.rw-map-estimate'),a=h.getBoundingClientRect(),b=c.getBoundingClientRect(),q=p.getBoundingClientRect();return Math.abs(a.x+a.width/2-b.x-b.width/2)<2&&Math.abs(q.x+q.width/2-b.x-b.width/2)<2})()"),'Centered recovery title and estimate');
  check(await ev("document.querySelector('.rw-home-map .rw-product-caption').textContent==='Recovery estimates are based on logged training and are not medical measurements.'"),'Concise recovery disclaimer');
  const homeHeight=await ev("document.querySelector('.rw-home-anatomy canvas').getBoundingClientRect().height");
  await capture('recovery-after','.rw-home-map');
  await click('[data-anatomy-view="back"]');await sleep(900);
  check(await ev("document.querySelector('[data-anatomy-view=back]').getAttribute('aria-pressed')==='true'"),'Back view');
  await click('.rw-muscle-list button[data-group="chest"]');
  await until("window.REPWISE_ANATOMY_AUDIT.state('a3d')?.selected==='chest'");
  await until("window.REPWISE_ANATOMY_AUDIT.state('a3d').zoom>1.05");
  check(await ev("window.REPWISE_ANATOMY_AUDIT.state('a3d').selected==='chest'&&!document.querySelector('.rw-anatomy-reset').hidden"),'Home muscle selection zooms and offers a full-body reset');
  check(await ev("!document.querySelector('#rw-home-recovery-selection').hidden"),'Selected muscle summary');
  check(await ev("(()=>{const b=document.querySelector('.rw-home-muscle-detail'),r=b.getBoundingClientRect(),z=document.querySelector('.rw-home-anatomy .rw-anatomy-reset'),s=z.getBoundingClientRect();return b.dataset.rx==='muscle|Chest'&&!!b.querySelector('small i')&&r.height>=44&&s.width>=44&&s.height>=44})()"),'Compact tappable muscle details and accessible reset');
  await capture('recovery-selected','.rw-home-map');
  await ev("window.__mapCanvas=document.querySelector('.rw-home-anatomy canvas');draw()");
  const redraw=await ev("({same:window.__mapCanvas===document.querySelector('.rw-home-anatomy canvas'),state:window.REPWISE_ANATOMY_AUDIT.state('a3d'),stored:!!document.querySelector('#a3d')?._rwRecoveryKey})");
  check(redraw.same&&redraw.state?.selected==='chest','Canvas retained on redraw '+JSON.stringify(redraw));
  await ev("window.__priorPast=d.past;d.past=[{id:'cache-test',date:new Date().toISOString(),sets:[{ex:'Bench Press',wt:50,reps:8,rir:2}]}];save();draw()");
  check(await ev("window.__mapCanvas===document.querySelector('.rw-home-anatomy canvas')&&window.REPWISE_ANATOMY_AUDIT.state('a3d')?.selected==='chest'&&!!window.RX_RECOVERY_FOR_ANATOMY('chest')"),'Saved recovery refresh preserves selection');
  await ev("d.past=window.__priorPast;save();draw()");
  check(await ev("window.__mapCanvas===document.querySelector('.rw-home-anatomy canvas')&&!window.RX_RECOVERY_FOR_ANATOMY('chest')"),'Removed history invalidates recovery');
  await click('[data-anatomy-view="front"]');
  await until("!window.REPWISE_ANATOMY_AUDIT.state('a3d')?.selected&&Math.abs(window.REPWISE_ANATOMY_AUDIT.state('a3d').zoom-1)<.01");
  check(await ev("!window.REPWISE_ANATOMY_AUDIT.state('a3d').selected&&Math.abs(window.REPWISE_ANATOMY_AUDIT.state('a3d').zoom-1)<.01"),'Front resets framing');
  const box=await ev("(()=>{let c=document.querySelector('.rw-home-anatomy canvas');c.scrollIntoView({block:'center'});let r=c.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[box]});
  for(let i=1;i<=6;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+i*10,y:box.y}]});await sleep(20);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(900);
  check(await ev("Math.abs(window.REPWISE_ANATOMY_AUDIT.state('a3d').yaw)>.1"),'Horizontal drag rotates');
  await click('[data-rx="open|recovery"]');await until("!!document.querySelector('.rw-recovery-anatomy canvas')");
  check(await ev("!window.__mapCanvas.isConnected"),'Dedicated recovery releases home canvas');
  check(await ev("document.querySelector('.rw-recovery-anatomy canvas').getBoundingClientRect().height")===homeHeight,'Home and recovery use identical model sizing');
  check(await ev("document.querySelectorAll('.rw-recovery-anatomy .rw-recovery-legend span').length===4&&document.querySelector('.rw-recovery-hint').textContent==='Drag to rotate · Tap a muscle to inspect'"),'Shared recovery legend and hint');
  await click('[data-rx="back"]');await until("!!document.querySelector('.rw-home-anatomy canvas')");
  check(await ev("!!document.querySelector('.rw-home-anatomy canvas')"),'Return to Home');
  for(const theme of ['light','dark']){await ev("document.documentElement.dataset.theme='"+theme+"'");check(await ev("!!document.querySelector('.rw-home-anatomy canvas')"),theme+' canvas');}
  await ev("window.__getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:window.__getContext.call(this,type,...args)}");await click('[data-rx="open|recovery"]');
  await until("!!document.querySelector('.rw-anatomy-fallback-note')");
  check(await ev("document.querySelectorAll('.rw-muscle-list button').length>=16"),'WebGL fallback offers muscles');
  await click('.rw-muscle-list button[data-group="chest"]');
  check(await ev("document.querySelector('.rw-muscle-list button[data-group=chest]').getAttribute('aria-pressed')==='true'&&!!document.querySelector('#rx-recovery-muscle-summary')?.textContent"),'Fallback selection displays recovery information');
  await ev("HTMLCanvasElement.prototype.getContext=window.__getContext");
  await ev("d.past=[{id:'anatomy-session-test',name:'Test session',date:new Date().toISOString(),sets:[{ex:'Bench Press',wt:50,reps:8,rir:2}]}];draw();true");
  await click('[data-a="tab,History"]');await until("!!document.querySelector('.rw-history-page')");
  await click('[data-rx="workout|anatomy-session-test"]');
  await until("!!document.querySelector('.rw-session-model canvas')");
  check(await ev("(()=>{const c=document.querySelector('.rw-session-model canvas'),r=c.getBoundingClientRect();return r.height>=320&&r.width>250&&getComputedStyle(c).pointerEvents!=='none'&&!document.querySelector('[data-session-expand]')})()"),'Session anatomy is full size and interactive by default');
  await click('.rw-session-model [data-anatomy-view=back]');
  check(await ev("document.querySelector('.rw-session-model [data-anatomy-view=back]').getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.rw-session-legend span').length===2"),'Session view and role legend');
  await capture('session-anatomy','.rw-session-anatomy');
  await send('Page.navigate',{url:base+'/staging/'});await until("!!document.querySelector('.rw-home-map')");
  await ev("d.past=[{id:'recovery-test',date:new Date().toISOString(),sets:[{ex:'Bench Press',wt:50,reps:8,rir:2}]}];save();draw();true");
  await click('[data-rx="open|recovery"]');await until("!!document.querySelector('.rw-recovery-activity')");
  check(await ev("(()=>{let r=[...document.querySelectorAll('.rw-recovery-activity .rw-recovery-row')];return r.length>0&&r.every(b=>!!b.querySelector('.rw-recovery-track i')&&!!b.querySelector('.rw-recovery-row-end svg'))})()"),'Recovery rows have progress and aligned chevrons');
  check(await ev("(()=>{let p=[...document.querySelectorAll('.rw-recovery-activity .rw-recovery-row-end')].map(e=>parseInt(e.textContent));return p.every((v,i)=>!i||v>=p[i-1])})()"),'Recovery rows sorted lowest first');
  await click('.rw-recovery-info');
  check(await ev("!document.querySelector('#rw-recovery-explanation').hidden&&document.querySelector('.rw-recovery-info').getAttribute('aria-expanded')==='true'"),'Estimate explanation opens accessibly');
  await click('.rw-recovery-activity .rw-recovery-row');
  check(await ev("!!document.querySelector('.rw-detail-hero')"),'Recovery row opens muscle details');
  console.log('ANATOMY_BROWSER '+JSON.stringify({passed,failed}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
