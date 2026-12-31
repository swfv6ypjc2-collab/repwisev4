const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os');
const root=process.argv[2]||path.join(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-edge-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'');if(!p)p='index.html';const f=path.resolve(root,p);if(!f.startsWith(path.resolve(root)+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
const executable=process.env.REPWISE_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge=cp.spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
try{
 let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break}catch{}await sleep(200)}
 if(!port)throw Error('Edge debugging port unavailable');
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result)}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 await send('Runtime.enable');await send('Page.enable');
 if(process.env.REPWISE_MOBILE){
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 }
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(2500);
 console.log('TITLE',await ev('document.title'));
 const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS',m)};
 const waitModel=async id=>{for(let i=0;i<80;i++){if(await ev('!!document.querySelector('+JSON.stringify('#'+id+' canvas')+')&&!!window.REPWISE_ANATOMY_AUDIT?.state('+JSON.stringify(id)+')'))return;await sleep(200)}throw Error('Model did not render: '+id)};
 const locateMuscle=async group=>{
  const fn=async group=>{
   const a=REPWISE_ANATOMY_AUDIT,meshes=window.__gestureMeshes||=a.parseGLB(await(await fetch('anatomy/model.glb')).arrayBuffer()).meshes;
   const c=document.querySelector('#a3d canvas');c.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,250));
   const rect=c.getBoundingClientRect(),s=a.state('a3d'),aspect=c.height/c.width*.96;
   const fixtures=window.__pickFixtures||=await(await fetch('tests/anatomy-pick-points.json')).json();
   for(const side of ['front','back'])for(const p of fixtures[side+'|'+group]||[]){
    const q=a.project('a3d',p),x=rect.left+q[0]*rect.width,y=rect.top+q[1]*rect.height;
    if(q[0]<.03||q[0]>.97||q[1]<.03||q[1]>.97||document.elementFromPoint(x,y)!==c)continue;
    const hit=a.pickHit(meshes,(q[0]*2-1)/s.zoom,(1-q[1]*2)/s.zoom,aspect,s.yaw,s.pitch,[s.tx,s.ty,s.tz]);
    if(!hit.bone&&a.groupOf(hit.group)===group)return [x,y];
   }
   for(const m of meshes.filter(m=>a.groupOf(m.group)===group)){
    const step=Math.max(3,Math.floor(m.indices.length/120/3)*3);
    for(let i=0;i<m.indices.length;i+=step){
     const p=[0,1,2].map(k=>(m.positions[m.indices[i]*3+k]+m.positions[m.indices[i+1]*3+k]+m.positions[m.indices[i+2]*3+k])/3);
     const q=a.project('a3d',p);
     if(q[0]<.05||q[0]>.95||q[1]<.05||q[1]>.95)continue;
     const h=a.pickHit(meshes,(q[0]*2-1)/s.zoom,(1-q[1]*2)/s.zoom,aspect,s.yaw,s.pitch,[s.tx,s.ty,s.tz]);
     const x=rect.left+q[0]*rect.width,y=rect.top+q[1]*rect.height;
     if(h.bone||a.groupOf(h.group)!==group||document.elementFromPoint(x,y)!==c)continue;
     const nearby=[[.5,0],[-.5,0],[0,.5],[0,-.5]].every(([dx,dy])=>{
      const hit=a.pickHit(meshes,((q[0]+dx/rect.width)*2-1)/s.zoom,(1-(q[1]+dy/rect.height)*2)/s.zoom,aspect,s.yaw,s.pitch,[s.tx,s.ty,s.tz]);
      return !hit.bone&&a.groupOf(hit.group)===group;
     });
     if(nearby)return [x,y];
    }
   }
   throw Error('No visible point for '+group);
  };
  return ev('('+fn.toString()+')('+JSON.stringify(group)+')');
 };
 const tapMuscle=async group=>{const [x,y]=await locateMuscle(group);await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});await sleep(1100);for(let i=0;i<20;i++){if(!(await ev("!!REPWISE_ANATOMY_AUDIT.state('a3d')?.busy")))break;await sleep(200);}};
 if(process.env.REPWISE_ALL_MUSCLES){
  const groups=await ev("(async()=>{const a=REPWISE_ANATOMY_AUDIT,m=a.parseGLB(await(await fetch('anatomy/model.glb')).arrayBuffer());return [...new Set(m.meshes.map(x=>a.groupOf(x.group)).filter(Boolean))]})()");
  const failures=[];
  const fixtures=await ev("(async()=>await(await fetch('tests/anatomy-pick-points.json')).json())()");
  for(const mode of ['recovery','most-trained']){
   await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(250);
   const tab=mode==='recovery'?'Recovery':'Most Trained';
   await ev("document.querySelector('[data-a=\"tab,"+tab+"\"]').click()");await waitModel('a3d');
   for(const group of groups){
    try{
     const side=fixtures['front|'+group]?.length?'front':'back';
     await ev("document.querySelector('#a3d [data-anatomy-view="+side+"]').click()");await sleep(850);
     await tapMuscle(group);
     check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected==="+JSON.stringify(group)),mode+' mesh select '+group);
     await tapMuscle(group);
     check(await ev("!!document.querySelector('[data-rx=\"anatomy-return|"+mode+"\"]')"),mode+' mesh repeat '+group);
     const heads=await ev("Array.from(document.querySelectorAll('[data-rx^=\"head-open|\"]')).map(b=>b.dataset.rx)");
     for(const head of heads){
      await ev("Array.from(document.querySelectorAll('[data-rx^=\"head-open|\"]')).find(b=>b.dataset.rx==="+JSON.stringify(head)+").click()");
      check(await ev("!!document.querySelector('[data-rx^=\"head-switch|\"]')"),mode+' head detail '+head);
      await ev("document.querySelector('[data-rx^=\"head-switch|\"]:last-child')?.click()");
      await ev("Array.from(document.querySelectorAll('button[data-rx=\"back\"]')).at(-1).click()");await sleep(180);
     }
     await ev("document.querySelector('[data-rx=\"anatomy-return|"+mode+"\"]').click()");await waitModel('a3d');
     await ev("(()=>{const e=Array.from(document.querySelectorAll('#a3d .rw-muscle-list button')).find(b=>b.dataset.group==="+JSON.stringify(group)+");e.click()})()");
     check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected==="+JSON.stringify(group)),mode+' list selection '+group);
     await ev("document.querySelector('#a3d .muscle-detail button.rw-secondary-action').click()");
     check(await ev("!!document.querySelector('[data-rx=\"anatomy-return|"+mode+"\"]')"),mode+' details '+group);
     await ev("document.querySelector('[data-rx=\"anatomy-return|"+mode+"\"]').click()");await waitModel('a3d');
    }catch(err){failures.push(mode+' '+group+': '+err.message);break;}
   }
  }
  console.log('ALL MUSCLE FAILURES',failures);ws.close();if(failures.length)throw Error(failures.join('; '));return;
 }
 if(process.env.REPWISE_MOBILE){
  check(await ev("innerWidth===390&&innerHeight===844"),'390 Ã— 844 emulated viewport');
  check(await ev("document.querySelector('#v').scrollWidth<=document.querySelector('#v').clientWidth"),'Home has no horizontal overflow');
  check(await ev("Math.abs(document.querySelector('#n').getBoundingClientRect().bottom-innerHeight)<15"),'Bottom navigation fits viewport');
  await waitModel('a3d');
  await ev("document.querySelector('[data-rx=\"open|recovery\"]').click()");await sleep(400);await waitModel('a3d');
  const box=await ev("(()=>{const c=document.querySelector('#a3d canvas');c.scrollIntoView({block:'center',behavior:'instant'});const r=c.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()");
  const before=await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box[0],y:box[1]}]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box[0]+55,y:box[1]}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(400);
  check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw!=="+before),'Touch rotates anatomy');
  await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(200);
  check(await ev("!!document.querySelector('.rx-compact-home')"),'Home navigation returns to dashboard');
  await ev("navigator.serviceWorker.ready.then(()=>true)");
  for(let i=0;i<30&&!(await ev("!!navigator.serviceWorker.controller"));i++)await sleep(200);
  check(await ev("!!navigator.serviceWorker.controller"),'Service worker controls page');
  await ev("localStorage.setItem('repwise.mobile-test','persisted')");
  await send('Network.enable');await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
  await send('Page.reload');await sleep(1200);
  check(await ev("!!document.querySelector('.rx-compact-home')&&localStorage.getItem('repwise.mobile-test')==='persisted'"),'Offline reload and local data persistence');
  check(errors.length===0,'No mobile runtime exceptions');ws.close();return;
 }
 await waitModel('a3d');
 check(await ev("!!document.querySelector('.rx-week-strip')&&document.querySelectorAll('.rx-metric').length===4&&!!document.querySelector('.rx-compact-home')"),'Compact dashboard, metrics and weekly activity');
 check(await ev("document.querySelector('#a3d').innerText.includes('Claude v32 WIP r4')"),'Staging anatomy source label');
 check(!(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').detail")),'Home uses whole-muscle view');
 await ev("document.querySelector('[data-rx=\"open|recovery\"]').click()");await waitModel('a3d');
 check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').detail"),'Recovery enables subdivision view');
 await ev("document.querySelector('#a3d [data-anatomy-view=back]').click()");await sleep(1100);
 check(await ev("document.querySelector('#a3d [data-anatomy-view=back]').getAttribute('aria-pressed')==='true'"),'Anatomy back view');
 await ev("document.querySelector('#a3d [data-anatomy-view=front]').click()");await sleep(1100);
 const point=await ev("(async()=>{const a=REPWISE_ANATOMY_AUDIT,b=await (await fetch('anatomy/model.glb')).arrayBuffer(),meshes=a.parseGLB(b).meshes,m=meshes.find(x=>x.name==='CHEST_UPPER');const c=document.querySelector('#a3d canvas');c.scrollIntoView({block:'center',behavior:'instant'});const r=c.getBoundingClientRect(),aspect=c.height/c.width*.96;for(let i=0;i<m.positions.length;i+= ninety){const p=Array.from(m.positions.slice(i,i+3));if(p[0]<.04)continue;const q=a.project('a3d',p),hit=a.pickHit(meshes,q[0]*2-1,1-q[1]*2,aspect,0);if(hit.group==='chest_upper'&&!hit.bone){const x=r.left+q[0]*r.width,y=r.top+q[1]*r.height;if(document.elementFromPoint(x,y)===c)return [x,y];}}throw Error('No visible upper chest point')})()".replace('ninety','900'));
 await send('Input.dispatchMouseEvent',{type:'mousePressed',x:point[0],y:point[1],button:'left',clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:point[0],y:point[1],button:'left',clickCount:1});await sleep(1100);
 check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected==='chest'"),'Model tap selects chest group');
 await ev("document.querySelector('#a3d [data-head=chest_upper]').click()");await sleep(900);
 check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').head==='chest_upper'"),'Subdivision selection');
 await tapMuscle('chest');check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').repeatGroup==='chest'"),'Recovery repeat eligibility');await tapMuscle('chest');
 check(await ev("document.querySelector('#v').innerText.includes('Chest Recovery')&&!!document.querySelector('[data-rx=\"anatomy-return|recovery\"]')"),'Second tap opens recovery details');
 await ev("document.querySelector('[data-rx=\"anatomy-return|recovery\"]').click()");await waitModel('a3d');
 await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(300);
 await ev("document.querySelector('[data-rx=\"open|most-trained\"]').click()");await waitModel('a3d');
 await ev("document.querySelector('#a3d [data-anatomy-view=front]').click()");await sleep(1100);
 await tapMuscle('chest');check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').repeatGroup==='chest'"),'Training repeat eligibility');await tapMuscle('chest');
 if(!(await ev("!!document.querySelector('[data-rx=\"anatomy-return|most-trained\"]')")))console.log('GESTURE FAILURE',await ev("({state:REPWISE_ANATOMY_AUDIT.state('a3d'),text:document.querySelector('#v').innerText.slice(0,100)})"));
 check(await ev("document.querySelector('#v').innerText.includes('Chest · Most Trained')&&!!document.querySelector('[data-rx=\"anatomy-return|most-trained\"]')"),'Second tap opens training details');
 await ev("document.querySelector('[data-rx=\"anatomy-return|most-trained\"]').click()");await waitModel('a3d');
 await ev("document.querySelector('[data-rx-current-routine]')?.focus()");
 await ev("document.querySelector('[data-rx=back]').click()");await sleep(250);
 await ev("document.querySelector('[data-a=\"tab,Training\"]')?.click()");await sleep(300);
 await ev("document.querySelector('[data-rx^=\"routine-review|\"]').click()");await sleep(100);
 check(await ev("!d.now&&!!document.querySelector('[data-rx^=\"day-edit|\"]')"),'Routine card opens review without starting');
 await ev("document.querySelector('[data-rx^=\"routine-duplicate|\"]').click()");await sleep(100);
 check(await ev("d.routines.length>=2"),'Routine duplication');
 await ev("document.querySelector('[data-rx=routine-list]').click()");await sleep(100);
 await ev("document.querySelector('[data-rx^=\"routine-select|\"]').click()");await sleep(100);
 check(await ev("!!document.querySelector('[data-rx-current-routine]')&&!!document.querySelector('.rx-day-card')"),'Current routine and workout days visible');
 await ev("(()=>{const e=document.querySelector('[data-rx-current-routine]');e.value=e.options[1].value;e.dispatchEvent(new Event('change',{bubbles:true}))})()");await sleep(100);
 check(await ev("d.rid===+document.querySelector('[data-rx-current-routine]').value"),'Current routine switching');
 await ev("(()=>{const e=document.querySelector('[data-rx-current-routine]');e.value=e.options[0].value;e.dispatchEvent(new Event('change',{bubbles:true}))})()");await sleep(100);
 await ev("document.querySelector('[data-rx^=\"routine-review|\"]').click()");await sleep(100);
 await ev("document.querySelector('[data-rx=\"open|library\"]')?.click()");await sleep(300);
 await ev("document.querySelector('[data-rx=\"lib-filter|Dumbbell\"]').click()");
 check(await ev("Array.from(document.querySelectorAll('[data-rx^=\"exercise-detail|\"]')).every(b=>b.innerText.includes('Dumbbell'))"),'Dumbbell filter');
 await ev("(()=>{const e=document.querySelector('#rx-lib-search');e.value='incline dumbbell press';e.dispatchEvent(new Event('input',{bubbles:true}))})()");
 check(await ev("Array.from(document.querySelectorAll('[data-rx^=\"exercise-detail|\"]')).some(b=>b.innerText.includes('Incline Dumbbell Press'))"),'Library search');
 await ev("document.querySelector('[data-rx=\"exercise-detail|Incline Dumbbell Press\"]').click()");
 check(await ev("document.body.innerText.includes('Incline Dumbbell Press')"),'Exercise detail');
 await ev("document.querySelector('[data-rx^=\"add-exercise-to-training|\"]').click()");await sleep(200);
 await ev("document.querySelector('[data-rx=\"day-edit|0\"]')?.click()");await sleep(100);
 check(await ev("document.body.innerText.includes('Incline Dumbbell Press')"),'Exercise added to routine');
 const firstExercise=await ev("d.days[0].e[0].n");
 await ev("document.querySelector('[data-rx=\"routine-move-ex|0,1\"]').click()");await sleep(100);
 check(await ev("d.days[0].e[1].n==="+JSON.stringify(firstExercise)),'Exercise reordering');
 await ev("document.querySelector('[data-rx=\"routine-move-ex|1,-1\"]').click()");await sleep(100);
 await ev("document.querySelector('[data-rx=\"day-save\"]')?.click()");await sleep(100);
 await ev("document.querySelector('[data-rx=\"start-day|0\"]').click()");await sleep(200);
 check(await ev("document.body.innerText.includes('Incline Dumbbell Press')"),'Selected exercise in active workout');
 await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(200);
 check(await ev("!!document.querySelector('[data-rx=continue-session]')"),'Dashboard offers continue');
 await ev("document.querySelector('[data-rx=continue-session]').click()");await sleep(200);
 check(await ev("!!document.querySelector('[data-rx-set]')"),'Continue resumes active workout');
 console.log('SESSION CONTROLS',await ev("Array.from(document.querySelectorAll('[data-rx-set]')).slice(0,4).map(e=>[e.tagName,e.dataset.rxSet,e.value])"));
 await ev("(()=>{for(const [key,val] of [['wt','20'],['reps','8']]){const e=document.querySelector('[data-rx-set=\"6,0,'+key+'\"]');if(e){e.value=val;e.dispatchEvent(new Event('change',{bubbles:true}));}}})()");
 await ev("document.querySelector('[data-rx=\"set-done|6,0\"]').click()");await sleep(100);
 await ev("document.querySelector('[data-rx=\"finish\"]').click()");await sleep(100);
 await ev("document.querySelector('[data-rx=\"save-completion\"]').click()");await sleep(150);
 await ev("document.querySelector('[data-a=\"tab,History\"]').click()");await sleep(150);
 check(await ev("document.body.innerText.includes('Push A')"),'Saved workout appears in History');
 check(await ev("d.past.some(w=>(w.sets||[]).some(s=>s.ex==='Incline Dumbbell Press'&&+s.wt===20&&+s.reps===8))"),'Saved exact exercise, weight and reps');
 await send('Page.reload');await sleep(800);
 await ev("document.querySelector('[data-a=\"tab,History\"]').click()");await sleep(150);
 check(await ev("document.body.innerText.includes('Push A')"),'Workout persists after reload');
 check(await ev("d.past.some(w=>(w.sets||[]).some(s=>s.ex==='Incline Dumbbell Press'&&+s.wt===20&&+s.reps===8))"),'Exact set persists after reload');
 const historySnapshot=await ev("JSON.stringify(d.past)");
 await ev("document.querySelector('[data-a=\"tab,Training\"]').click()");await sleep(150);
 await ev("(()=>{const e=document.querySelector('[data-rx-current-routine]');e.value=e.options[1].value;e.dispatchEvent(new Event('change',{bubbles:true}))})()");await sleep(150);
 check(await ev("JSON.stringify(d.past)==="+JSON.stringify(historySnapshot)),'Routine switching preserves historical workouts and associations');
 check(await ev("RX_TRAINING_DISTRIBUTION('7').some(x=>x.name==='Chest'&&x.stimulus>0)"),'Workout contributes to Most Trained');
 check(await ev("!!RX_RECOVERY_FOR_ANATOMY('chest',d)"),'Workout contributes to recovery');
 await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(300);
 check(await ev("document.querySelectorAll('[data-rx^=\"insight-detail|\"]').length===1"),'Home exercise insight preview');
 await ev("document.querySelector('[data-rx=\"open|insights\"]').click()");await sleep(150);
 check(await ev("document.body.innerText.includes('Exercise Insights')&&!!document.querySelector('[data-rx^=\"insight-detail|\"]')"),'Full insights list');
 await ev("document.querySelector('[data-rx^=\"insight-detail|\"]').click()");await sleep(150);
 await ev("document.querySelector('[data-rx^=\"exercise-analytics|\"]').click()");await sleep(150);
 check(await ev("document.body.innerText.includes('Weight progression')&&document.body.innerText.includes('Repetition progression')"),'Exercise performance charts');
 await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(150);
 await ev("document.querySelector('[data-a=settings]').click()");await sleep(150);
 check(await ev("document.querySelectorAll('[data-rx-pref]').length===4"),'Training preferences visible');
 await ev("(()=>{const s=document.querySelector('[data-rx-pref=goal]');s.value='Strength';s.dispatchEvent(new Event('change',{bubbles:true}))})()");
 check(await ev("d.trainingPreferences.goal==='Strength'"),'Training goal saved');
 await ev("document.querySelector('[data-a=\"tab,Home\"]').click()");await sleep(150);
 await ev("document.querySelector('[data-rx=\"open|most-trained\"]').click()");await waitModel('a3d');
 check(await ev("document.body.innerText.includes('Training contribution')"),'Most Trained detail opens');
 await ev("document.querySelector('[data-rx=\"training-period|previous\"]').click()");await sleep(250);
 check(await ev("document.body.innerText.includes('No workouts in this period.')"),'Previous week filter');
 check(errors.length===0,'No runtime exceptions');
 console.log('ERRORS',errors);ws.close();
}finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
