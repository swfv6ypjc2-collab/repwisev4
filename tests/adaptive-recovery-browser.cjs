const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(process.env.REPWISE_TEST_ROOT||path.join(__dirname,'..')),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-nav-')),headed=!!process.env.REPWISE_HEADED;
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
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(200);}throw Error('Timed out '+expression+' Browser errors: '+errors.join('; '));};
  const capture=async(name,selector)=>{
    if(!process.env.REPWISE_CAPTURE_DIR)return;
    const box=await ev("(()=>{let e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center'});let r=e.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height}})()");
    await sleep(350);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...box,scale:1}});
    fs.writeFileSync(path.join(process.env.REPWISE_CAPTURE_DIR,name+'.png'),Buffer.from(r.data,'base64'));
  };
  const base='http://127.0.0.1:'+server.address().port;
  const shot=async (name,preserve=false)=>{
   if(!process.env.REPWISE_CAPTURE_DIR)return;
   if(!preserve)await ev("document.querySelector('#v').scrollTop=0");await sleep(400);
   const r=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
   fs.mkdirSync(process.env.REPWISE_CAPTURE_DIR,{recursive:true});
   fs.writeFileSync(path.join(process.env.REPWISE_CAPTURE_DIR,name+'.png'),Buffer.from(r.data,'base64'));
  };

  await send('Page.navigate',{url:base+'/staging/'});
  if(process.env.REPWISE_BROWSER_DIAGNOSTIC){await sleep(2000);console.log('DIAGNOSTIC',errors,await ev("({title:document.title,body:document.body.innerText.slice(0,250),ready:document.readyState})"));}
  await until("!!document.querySelector('.sv-home-recovery')");
  check(await ev("!!document.querySelector('.sv-home-recovery #a3d')&&!document.querySelector('.setvu-home-carousel')"),'Home has modular anatomy without carousel');
  check(await ev("!!document.querySelector('.sv-actions')&&!!document.querySelector('.sv-weight')"),'Home progression and quick actions');
  check(await ev("document.querySelectorAll('.setvu-home-days button').length===7"),'Weekly days');
  check(await ev("document.querySelector('.sv-home-recovery').textContent.includes('No training recorded')"),'No invented recovery');
  await ev("d.past=[{id:'fixture1',name:'Push test',date:new Date(Date.now()-12*3600000).toISOString(),sets:[{ex:'Bench Press',wt:50,reps:8,rir:1},{ex:'Bench Press',wt:50,reps:8,rir:1},{ex:'Incline Dumbbell Fly',wt:15,reps:12,rir:2},{ex:'Bench Press',wt:10,reps:10,rir:4,warmup:true}]},{id:'fixture2',name:'Pull test',date:new Date(Date.now()-36*3600000).toISOString(),sets:[{ex:'Dumbbell Curl',wt:12,reps:10,rir:2}]}];d.weightLogs=[{id:'a',value:70,date:new Date(Date.now()-86400000).toISOString()},{id:'b',value:71,date:new Date().toISOString()}];save();draw();true");
  check(await ev("(()=>{let p=[...document.querySelectorAll('.sv-home-recovery .sv-muscle-row strong')].map(e=>parseInt(e.textContent));return p.length>0&&p.length<=3&&p.every((v,i)=>!i||v>=p[i-1])})()"),'Real groups sorted');
  await until("!!REPWISE_ANATOMY_AUDIT.state('a3d')");
  check(await ev("(()=>{let c=document.querySelector('.sv-home-recovery').getBoundingClientRect();return c.height/c.width>=.60&&c.height/c.width<=.70})()"),'Home Recovery matches compact aspect ratio');
  check(await ev("(()=>{let c=document.querySelector('.sv-home-model canvas').getBoundingClientRect(),s=document.querySelector('.sv-home-model .rw-anatomy-stage').getBoundingClientRect();return Math.abs(c.height-s.height)<2&&Math.abs(c.width-s.width)<2})()"),'Home canvas fits its actual viewport');
  check(await ev("!document.querySelector('.sv-home-recovery .sv-meter')&&document.querySelectorAll('.sv-home-recovery .sv-muscle-row .sv-dot').length===3"),'Home uses status rows without bars');
  if(process.env.REPWISE_HOME_VISUAL_ONLY){
   await until("!!REPWISE_ANATOMY_AUDIT.state('a3d')");
   console.log('HOME_GEOMETRY',await ev("(()=>{let q=s=>{let e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return {x:r.x,y:r.y,w:r.width,h:r.height,cssH:c.height,position:c.position}};return {state:REPWISE_ANATOMY_AUDIT.state('a3d'),card:q('.sv-home-recovery'),model:q('.sv-home-model'),stage:q('.sv-home-model .rw-anatomy-stage'),canvas:q('.sv-home-model canvas'),data:q('.sv-home-data')}})()"));
   await shot('approved-home-dark');await ev("document.documentElement.dataset.theme='light'");await shot('approved-home-light');return;
  }
  for(const theme of ['dark','light']){await ev("document.documentElement.dataset.theme='"+theme+"'");await shot('adaptive-home-'+theme);}
  await ev("document.documentElement.dataset.theme='dark'");
  await click('.sv-home-recovery .sv-muscle-row');await until("!!document.querySelector('.sv-compact:not(.is-closing)')");
  check(await ev("!!document.querySelector('.sv-anatomy')&&!document.querySelector('dialog.sv-sheet[open]')"),'Home muscle opens shared Recovery with compact summary');
  await click('[data-sv-details]');await until("!!document.querySelector('dialog.sv-sheet[open]')");
  check(await ev("(()=>{let t=document.querySelector('.sv-total');return !t||t.textContent.includes('100%')})()"),'Contribution total');
  await shot('adaptive-sheet-dark',true);
  await click('[data-sv-feel="slightly"]');
  check(await ev("JSON.parse(localStorage.getItem('wl')).muscleRecoveryFeedback.some(f=>f.feeling==='slightly')"),'Feedback persisted');
  await click('[data-sv-pain]');await click('[data-sv-pain-kind="injury"]');
  check(await ev("JSON.parse(localStorage.getItem('wl')).musclePainReports.some(r=>r.kind==='injury'&&r.active)&&!!document.querySelector('.sv-pain-warning [data-sv-pain-clear]')"),'Injury report stored separately');
  await click('[data-sv-pain-clear]');
  check(await ev("JSON.parse(localStorage.getItem('wl')).musclePainReports.every(r=>!r.active)&&JSON.parse(localStorage.getItem('wl')).muscleRecoveryFeedback.some(f=>f.feeling==='slightly')"),'Resolving report preserves soreness');
  await click('[data-sv-close]');await until("!document.querySelector('dialog.sv-sheet[open]')");
  await until("!!document.querySelector('.sv-anatomy canvas')");
  await ev("A3D.selectGroup('a3d',null);true");await until("!REPWISE_ANATOMY_AUDIT.state('a3d').busy");
  await ev("document.querySelector('.sv-anatomy').scrollIntoView({block:'center'});true");
  const beforeScroll=await ev("document.querySelector('#v').scrollTop");
  await ev("A3D.selectGroup('a3d','chest');true");
  check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').busy&&!document.querySelector('.sv-compact:not(.is-closing)')"),'Camera starts before summary');
  await until("document.querySelector('.sv-compact-main b')?.textContent==='Chest'");
  check(await ev("!REPWISE_ANATOMY_AUDIT.state('a3d').busy"),'Summary waits for camera completion');
  check(Math.abs((await ev("document.querySelector('#v').scrollTop"))-beforeScroll)<2,'Selection does not scroll page');
  await shot('adaptive-compact-dark',true);
  await click('[data-sv-reset]');await until("!REPWISE_ANATOMY_AUDIT.state('a3d').busy");
  for(const [width,height] of [[375,812],[430,932]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
   for(const group of ['shoulders','lats','quads']){
    await ev("A3D.selectGroup('a3d',"+JSON.stringify(group)+");true");
    await until("!REPWISE_ANATOMY_AUDIT.state('a3d').busy");
    check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected==="+JSON.stringify(group)),'Focused '+group+' at '+width);
   }
  }
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click('[data-sv-reset]');await until("!REPWISE_ANATOMY_AUDIT.state('a3d').busy");
  check(await ev("!!document.querySelector('.sv-anatomy [data-anatomy-view=back]')"),'Recovery front and back');
  await click('.sv-anatomy [data-anatomy-view=back]');
  await click('.sv-anatomy .rw-anatomy-reset, .sv-anatomy .rw-anatomy-reset-button, .sv-anatomy [aria-label*=reset i], .sv-anatomy [aria-label*=zoom i]').catch(()=>{});
  await shot('adaptive-recovery-dark');
  await until("!!document.querySelector('.sv-anatomy canvas')");
  await ev("A3D.selectGroup('a3d','chest');true");await until("document.querySelector('.sv-compact-main b')?.textContent==='Chest'");
  check(await ev("!document.querySelector('dialog.sv-sheet[open]')"),'Selection does not expand automatically');
  await ev("A3D.selectGroup('a3d','biceps');true");await until("document.querySelector('.sv-compact-main b')?.textContent==='Biceps'");
  check(await ev("document.querySelectorAll('.sv-compact:not(.is-closing)').length===1"),'Group changes reuse compact summary');
  await click('[data-sv-details]');check(await ev("document.querySelector('.sv-sheet').classList.contains('is-expanded')&&!document.querySelector('[data-sv-select]')"),'Details expand without redundant selector');
  await click('[data-sv-expand]');await until("!document.querySelector('dialog.sv-sheet[open]')");
  check(await ev("!!document.querySelector('.sv-compact-main')&&REPWISE_ANATOMY_AUDIT.state('a3d').selected==='biceps'"),'Collapse preserves camera selection');
  await click('[data-sv-reset]');await until("!document.querySelector('.sv-compact:not(.is-closing)')");
  check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected===null"),'Dismiss resets anatomy');
  await click('.sv-muscle-picker summary');await ev("(()=>{let s=document.querySelector('[data-sv-search]');s.value='chest';s.dispatchEvent(new Event('input',{bubbles:true}));})()");
  check(await ev("document.querySelectorAll('.sv-group-row').length===1"),'Muscle list search');
  await click('[data-sv-pick="Chest"]');await until("document.querySelector('.sv-compact-main b')?.textContent==='Chest'");
  await send('Page.reload');await until("!!document.querySelector('.sv-home-recovery')");
  check(await ev("JSON.parse(localStorage.getItem('wl')).muscleRecoveryFeedback.length===1&&d.past.length===2"),'Reload preserves feedback and workouts');
  await click('[data-sv-action="log"]');await until("!!document.querySelector('.sv-log-dialog[open]')");
  check(await ev("!!document.querySelector('.sv-log-dialog [name=exercise]')"),'Log workout action opens editor');
  await click('[data-log-close]');await until("!document.querySelector('.sv-log-dialog[open]')");
  await click('[data-a="tab,Insights"]');await until("!!document.querySelector('[data-rx=\"open|recovery\"]')");
  await click('[data-rx="open|recovery"]');await until("!!document.querySelector('.sv-anatomy')");
  check(true,'Insights links to shared Recovery');
  check(!errors.length,'No browser exceptions: '+errors.join('; '));
  console.log('ADAPTIVE_RECOVERY_BROWSER '+JSON.stringify({passed,failed,viewport:'390x844'}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
