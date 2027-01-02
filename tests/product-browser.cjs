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
  const seed=Number(process.env.REPWISE_SEED||872341)>>>0;let state=seed||1;
  const rand=n=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)%n;};
  const sizes=[[390,844],[320,700],[430,932],[768,1024],[1024,768]];
  const [width,height]=sizes[seed%sizes.length];
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  await send('Emulation.setTouchEmulationEnabled',{enabled:width<600,maxTouchPoints:5});
  const until=async expression=>{for(let i=0;i<120;i++){try{if(await ev(expression))return;}catch{}await sleep(100);}throw Error('Timed out '+expression+'; runtime errors: '+errors.slice(-3).join(' | ')+'; screen: '+await ev("document.querySelector('#v')?.textContent.slice(0,180)"));};
  const base='http://127.0.0.1:'+server.address().port;
  await send('Page.navigate',{url:base+'/staging/'});
  await until("!!document.querySelector('.rw-product-home')");
  check(await ev("(()=>{const b=document.querySelector('.rw-product-home-head [data-a=settings]'),s=b?.querySelector('svg');if(!s)return false;const a=b.getBoundingClientRect(),r=s.getBoundingClientRect(),c=getComputedStyle(s);return b.getAttribute('aria-label')==='Settings'&&Math.abs(r.x+r.width/2-a.x-a.width/2)<1&&Math.abs(r.y+r.height/2-a.y-a.height/2)<1&&r.width===21&&r.height===21&&c.stroke===getComputedStyle(b).color&&parseFloat(c.strokeWidth)===1.8})()"),'Home settings outline size, color and alignment');
  check(await ev("!!document.querySelector('.setvu-home-today .setvu-home-play')"),'today action');
  check(await ev("!!document.querySelector('.rw-product-home .setvu-home-recovery')&&!document.querySelector('.rw-product-home .rw-home-notes')"),'home hierarchy');
  await until("!!window.REPWISE_ANATOMY_AUDIT.state('a3d')");
  check(await ev("!document.querySelector('.rw-anatomy-reset')?.hidden===false"),'initial reset hidden');
  const measure=await ev("(async()=>{let frames=[],last=0,done=false;function frame(t){if(last)frames.push(t-last);last=t;if(!done)requestAnimationFrame(frame)}requestAnimationFrame(frame);await new Promise(r=>setTimeout(r,500));done=true;frames.sort((a,b)=>a-b);return {frames:frames.length,p95:frames[Math.floor(frames.length*.95)]||0,slow:frames.filter(n=>n>25).length,heap:performance.memory?.usedJSHeapSize||null}})()");
  await click('[data-rx="open|recovery"]');await until("!!document.querySelector('.rw-recovery-anatomy canvas')");
  const seg=' .rw-recovery-anatomy .rw-segmented'.trim();
  await until("!!document.querySelector("+JSON.stringify(seg)+")");
  await click('[data-anatomy-view="back"]');
  await until("Math.abs(Math.cos(window.REPWISE_ANATOMY_AUDIT.state('a3d').yaw)+1)<.02");
  check(await ev("!document.querySelector('.rw-anatomy-reset').hidden"),'back reset visible');
  await click('.rw-anatomy-reset');
  await until("Math.abs(Math.cos(window.REPWISE_ANATOMY_AUDIT.state('a3d').yaw)-1)<.02");
  check(await ev("document.querySelector('[data-anatomy-view=front]').getAttribute('aria-pressed')==='true'"),'reset front');
  if(width<600){
   const p=await ev("(()=>{let b=document.querySelector('[data-anatomy-view=front]');b.scrollIntoView({block:'center'});let r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
   await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
   for(let i=1;i<=6;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.x+i*10,y:p.y}]});await sleep(16);}
   await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await until("document.querySelector('[data-anatomy-view=back]').getAttribute('aria-pressed')==='true'");
   check(true,'drag segment to back');
  }
  await click('.rw-muscle-picker summary');
  await until("document.querySelector('.rw-muscle-picker').open");
  const groups=await ev("[...document.querySelectorAll('.rw-muscle-list button')].map(b=>b.dataset.group)");
  check(groups.length>=16,'muscle list');
  const group=groups[rand(groups.length)];
  await click('.rw-muscle-list button[data-group="'+group+'"]');
  await until("window.REPWISE_ANATOMY_AUDIT.state('a3d')?.selected==="+JSON.stringify(group));
  check(await ev("!document.querySelector('#rx-recovery-muscle-summary').hidden"),'recovery selection');
  await until("window.REPWISE_ANATOMY_AUDIT.state('a3d').zoom>1.01");
  check(await ev("!document.querySelector('.rw-anatomy-reset').hidden"),'home contextual reset');
  await until("!!document.querySelector('.rw-recovery-anatomy canvas')");
  check(await ev("(()=>{let a=document.querySelector('.rw-recovery-anatomy').getBoundingClientRect(),b=document.querySelector('.rw-recovery-activity').getBoundingClientRect();return b.top-a.bottom>=12})()"),'recovery card gap');
  await click('[data-rx="back"]');
  await until("!!document.querySelector('.rw-product-home')");
  for(const tab of ['Training','Insights','History','Home'].sort(()=>rand(3)-1)){
   await ev("document.querySelectorAll('#n button').length");
   const ok=await ev("(()=>{let b=[...document.querySelectorAll('#n button')].find(b=>b.textContent.trim()==="+JSON.stringify(tab)+");if(!b)return false;b.click();return true})()");
   check(ok,'tab '+tab);
   await sleep(150);
   check(await ev("!!document.querySelector('#v')?.textContent.trim()"),'render '+tab);
  }
  // Rotate real workflows across seeded sessions, keeping each browser profile isolated.
  const tabClick=async name=>ev("(()=>{const b=[...document.querySelectorAll('#n button')].find(b=>b.textContent.trim()==="+JSON.stringify(name)+");if(!b)return false;b.click();return true})()");
  await tabClick('History');
  await until("!!document.querySelector('.rw-history-page')");
  await ev("window.__historyPast=d.past;d.past=[{id:'hc-a',name:'First session',date:new Date(2024,1,15,12).toISOString(),sets:[]},{id:'hc-b',name:'Second session',date:new Date(2024,1,15,13).toISOString(),sets:[]}];sel='';draw();true");
  check(await ev("document.querySelectorAll('.rw-hc-month').length===12&&!document.querySelector('.rw-history-page .g')"),'History shows only the calendar-year activity');
  for(let i=0;i<10&&(await ev("+document.querySelector('.rw-hc-nav b').textContent"))>2024;i++)await click('[data-hc="year-prev"]');
  const historyDay='2024-02-15';
  await click('[data-hc="day"][data-value="'+historyDay+'"]');
  check(await ev("document.querySelector('.rw-hc-picker b').textContent.includes('2024')&&document.querySelectorAll('.rw-hc-results .rw-history-session').length===2"),'Annual date synchronizes selector and all sessions');
  await click('[data-hc="open"]');
  check(await ev("document.querySelector('.rw-hc-dialog').open"),'Date picker opens in a sheet');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  const previousTheme=await ev("document.documentElement.dataset.theme");
  for(const theme of ['light','dark']){
   await ev("document.documentElement.dataset.theme='"+theme+"';true");await sleep(300);
   const clip=await ev("(()=>{const r=document.querySelector('.rw-hc-dialog').getBoundingClientRect();return {x:Math.ceil(r.x)+12,y:Math.ceil(r.y)+12,width:340,height:260,scale:1}})()");
   const shot=await send('Page.captureScreenshot',{format:'png',clip,fromSurface:true});
   const file=path.join(__dirname,'baselines','history-picker-'+theme+'.png');
   if(process.env.REPWISE_UPDATE_BASELINES){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(shot.data,'base64'));}
   else{
    check(fs.existsSync(file),'History picker baseline '+theme);
    const ref=fs.readFileSync(file).toString('base64');
    const diff=await ev("(async()=>{const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='data:image/png;base64,'+s});const [a,b]=await Promise.all([load('"+shot.data+"'),load('"+ref+"')]);if(a.width!==b.width||a.height!==b.height)return 1;const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const x=c.getContext('2d');x.drawImage(a,0,0);const p=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(b,0,0);const q=x.getImageData(0,0,c.width,c.height).data;let bad=0;for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>35)bad++;return bad/(p.length/4)})()");
    check(diff<.20,'History picker visual difference '+theme+' '+diff);
   }
  }
  await ev("document.documentElement.dataset.theme="+JSON.stringify(previousTheme||'dark')+";true");
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
  await click('[data-hc="month-next"]');
  await click('[data-hc="month-prev"]');
  await click('[data-hc="pick"][data-value="'+historyDay+'"]');
  await until("!document.querySelector('.rw-hc-dialog').open");
  check(await ev("document.querySelectorAll('.rw-hc-results .rw-history-session').length===2"),'Picker selection preserves matching sessions');
  await click('[data-hc="clear"]');
  check(await ev("document.querySelector('.rw-hc-results h2').textContent==='Recent workouts'"),'Clear returns to recent workouts');
  await ev("d.past=window.__historyPast;delete window.__historyPast;draw();true");
  await ev("window.__chartPast=d.past;d.past=[{id:'chart-a',name:'A',date:new Date().toISOString(),sets:[]},{id:'chart-b',name:'B',date:new Date().toISOString(),sets:[]}];true");
  await tabClick('Insights');
  check(await ev("document.querySelector('[data-chart-metric=sets]').getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.rw-chart-record').length===2"),'Insights defaults to working sets and lists associated workouts');
  await click('[data-chart-metric=volume]');
  check(await ev("document.querySelector('[data-chart-metric=volume]').getAttribute('aria-pressed')==='true'&&document.querySelector('.rw-chart-detail').textContent.includes('kg')"),'Volume chart is selectable');
  await ev("d.past=window.__chartPast;delete window.__chartPast;draw();true");
  await tabClick('Training');
  await until("!!document.querySelector('[data-rx=routine-new]')");
  await ev("window.__originalPastRef=d.past;true");
  await click('[data-rx=routine-new]');await until("!!document.querySelector('[data-rb-field=n]')");
  await ev("(()=>{const t=document.querySelector('[data-rb-field=n]');t.value='Isolated routine';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rb=add-day]');await click('[data-rb=pick]');
  await until("!!document.querySelector('.rw-rb-dialog[open]')");
  await ev("(()=>{let t=document.querySelector('[data-rb-search]');t.value='Bench Press';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rb-choice]');await click('[data-rb=confirm-picker]');
  await until("!document.querySelector('.rw-rb-dialog')");
  await ev("(()=>{const x=document.querySelector('[data-rb-count]');x.value='3';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rb=plan-add]');
  const plannedFields=await ev("document.querySelectorAll('[data-rb-plan]').length");
  check(plannedFields===16,'Planned working sets and warm-up are editable: '+plannedFields);
  await click('[data-rb=add-day]');
  await ev("(()=>{const x=document.querySelector('[data-rb-name=\"1\"]');x.value='Legs';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rb=move-day][data-index="1"][data-delta="-1"]');
  check(await ev("document.querySelector('[data-rb-name=\"0\"]').value==='Legs'"),'Workout reorder preserves the draft');
  await ev("(()=>{let t=document.querySelector('[data-rb-week=\"0\"]');t.value='0';t.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await click('[data-rb=close]');await until("!!document.querySelector('[data-rb-resume]')");
  await click('[data-rb-resume]');await until("!!document.querySelector('[data-rb-field=n]')");
  check(await ev("document.querySelector('[data-rb-field=n]').value==='Isolated routine'&&document.querySelector('[data-rb-week=\"0\"]').value==='0'"),'Routine draft resumes with schedule');
  await click('[data-rb=save]');await until("!!d.routines.find(r=>r.n==='Isolated routine')");
  check(await ev("d.routines.find(r=>r.n==='Isolated routine').days[1].e[0].n==='Bench Press'&&d.routines.find(r=>r.n==='Isolated routine').days[1].e[0].planSets.some(s=>s.w)&&d.rid!==d.routines.find(r=>r.n==='Isolated routine').id"),'Saved routine is independent and inactive');
  await ev("(()=>{const x=document.querySelector('[data-product-routine]');x.value=String(d.routines.find(r=>r.n==='Isolated routine').id);x.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await click('[data-rx=open-active-routine]');await until("!!document.querySelector('[data-rb=delete-routine]')");
  await click('[data-rb=delete-routine]');await click('[data-rb=delete-routine]');
  await until("!d.routines.some(r=>r.n==='Isolated routine')");
  check(await ev("d.routines.some(r=>r.id===d.rid)&&d.past===window.__originalPastRef"),'Deleting a routine switches safely without changing history');
  await click('[data-rx="open|library"]');await click('[data-rx="create-open|library"]');
  await ev("(()=>{document.querySelector('#rx-new-name').value='Isolated custom interval';const x=document.querySelector('#rx-new-type');x.value='cardio';x.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await click('[data-rx=create-save]');
  check(await ev("d.custom.some(x=>x.n==='Isolated custom interval'&&x.activityType==='cardio')&&!d.now&&REPWISE_AUDIT.getExerciseMeta('Isolated custom interval').activityType==='cardio'"),'Custom cardio remains classified and does not start a workout');
  await click('[data-rw=back]');await until("!!document.querySelector('[data-rx=\"open|training-notes\"]')");
  await click('[data-rx=open-active-routine]');await until("!!document.querySelector('[data-rb=duplicate]')");
  await click('[data-rb=duplicate]');await until("document.querySelector('[data-rb-field=n]').value.includes('copy')");
  await click('[data-rb=abandon]');await click('[data-rb=abandon]');
  await until("!document.querySelector('[data-rb-field=n]')");
  await click('[data-rx="open|training-notes"]');
  await until("!!document.querySelector('[data-rx=note-new]')");
  await click('[data-rx=note-new]');
  await ev("(()=>{const t=document.querySelector('[data-home-note-draft]');t.value='Synthetic note';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rx=note-save]');
  check(await ev("d.trainingNotes.some(n=>n.text==='Synthetic note')"),'training note saved');
  await ev("document.querySelector('[data-rx^=note-delete]').click();document.querySelector('[data-rx^=note-delete]').click()");
  await until("!!document.querySelector('[data-rw=back]')");
  await click('[data-rw=back]');
  await until("!!document.querySelector('[data-rx=unplanned-start]')");
  const scenario=Math.floor(seed/5)%4;
  if(scenario===0){
   await click('[data-rx="open|library"]');
   await until("!!document.querySelector('#rx-lib-search')");
   await ev("(()=>{let x=document.querySelector('#rx-lib-search');x.value='incline dumbbell';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
   check(await ev("document.querySelectorAll('#rx-lib-results .rw-library-card').length>0"),'filtered library');
   await ev("document.querySelector('#rx-lib-results [data-rx^=exercise-detail]').click()");
   await until("!!document.querySelector('[data-product-ex-note]')");
   await ev("(()=>{let x=document.querySelector('[data-product-ex-note]');x.value='Synthetic test note';x.dispatchEvent(new Event('change',{bubbles:true}));})()");
   check(await ev("Object.values(d.exerciseNotes||{}).includes('Synthetic test note')"),'exercise note saved');
  }else if(scenario===1){
   await click('[data-rx="unplanned-start"]');
   await until("!!d.now&&!!document.querySelector('.rx-add')");
   await click('.rx-add summary');await click('[data-rb=pick-session]');
   await until("!!document.querySelector('[data-rb-search]')");
   await ev("(()=>{let x=document.querySelector('[data-rb-search]');x.value='Bench Press';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
   await click('[data-rb-choice]');await click('[data-rb=confirm-picker]');
   await until("d.now?.ex?.length===1&&!!document.querySelector('[data-rx^=set-done]')");
   await ev("(()=>{for(let x of document.querySelectorAll('[data-rx-set]'))if(/,(wt|reps)$/.test(x.dataset.rxSet)){x.value=x.dataset.rxSet.endsWith('wt')?'20':'8';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));}})()");
   await ev("document.querySelector('[data-rx^=set-done]').click()");
   check(await ev("d.now.ex[0].sets[0].ok===true"),'set completed');
   await click('[data-rx="session-pause"]');
   check(await ev("!d.now.runningSince"),'workout paused');
   await tabClick('Home');await tabClick('Training');
   await click('[data-rx="session-pause"]');
   check(await ev("!!d.now.runningSince"),'workout resumed');
   await click('[data-rx="finish"]');
   await until("!d.now&&d.past.length===1");
   check(await ev("d.past[0].sets.some(s=>s.ex==='Bench Press')"),'workout persisted');
  }else if(scenario===2){
   await tabClick('History');
   check(await ev("!!document.querySelector('#v h1')&&document.querySelector('#v h1').textContent==='History'"),'history root');
   await tabClick('Insights');
   check(await ev("document.querySelectorAll('.rw-product-insight-link').length===4"),'insight destinations');
   await click('[data-rx="open|muscle-analytics"]');
   await until("!!document.querySelector('[data-insights-mode=trained]')");
   await click('[data-insights-mode=trained]');
   check(await ev("document.querySelector('[data-insights-mode=trained]').getAttribute('aria-pressed')==='true'"),'trained mode');
  }else{
   await tabClick('Home');
   await ev("document.querySelector('[data-a=settings]').click()");
   await until("!!document.querySelector('[data-backup-restore]')");
   await click('[data-backup-restore]');
   check(await ev("document.querySelector('.rw-backup-dialog').open"),'restore confirmation dialog');
   await click('[data-backup-cancel]');
   await until("!document.querySelector('.rw-backup-dialog')");
   check(await ev("!document.querySelector('.rw-backup-dialog')"),'restore cancel');
  }
  check(errors.length===0,'runtime errors '+errors.slice(0,2).join(';'));
  console.log('PRODUCT_BROWSER '+JSON.stringify({seed,width,height,passed,failed,measure,heap:await ev("performance.memory?.usedJSHeapSize||null")}));
 
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
