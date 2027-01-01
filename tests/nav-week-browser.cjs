const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-nav-')),headed=!!process.env.REPWISE_HEADED;
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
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
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(1200);
  check(await ev("!!document.querySelector('.rx-compact-home')"),'Home loaded');
  for(const width of [320,390,430,800])for(const theme of ['dark','light']){
   await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<600});
   await ev("document.documentElement.dataset.theme='"+theme+"'");
   for(const tab of ['Home','Training','Insights','History']){
    await click('[data-a="tab,'+tab+'"]');
    const settled=await ev(`(async()=>{const n=document.querySelector('#n'),start=performance.now();let stable=0,last=0;while(performance.now()-start<1800){await new Promise(requestAnimationFrame);const b=n.querySelector('button.on').getBoundingClientRect(),r=n.getBoundingClientRect(),p=getComputedStyle(n,'::before'),m=new DOMMatrix(p.transform),left=r.left+parseFloat(p.left)+m.m41;last=Math.abs(left+parseFloat(p.width)/2-b.left-b.width/2);if(last<.75){if(++stable>=3)return {ok:true,ms:performance.now()-start};}else stable=0;}return {ok:false,err:last,style:n.style.cssText,flags:n.dataset.tabAnimate||''};})()`);
    check(settled.ok,'selection settles '+width+' '+theme+' '+tab+' '+JSON.stringify(settled));
    for(const q of [0,.25,.5,.75,1]){
     const g=await ev("(()=>{const n=document.querySelector('#n');n.style.setProperty('--rw-nav-progress','"+q+"');const b=n.querySelector('button.on').getBoundingClientRect(),r=n.getBoundingClientRect(),p=getComputedStyle(n,'::before'),m=new DOMMatrix(p.transform),left=r.left+parseFloat(p.left)+m.m41;return {err:Math.abs(left+parseFloat(p.width)/2-(b.left+b.width/2)),width:b.width,highlight:parseFloat(p.width)}})()");
     check(g.err<1&&Math.abs(g.width-g.highlight)<1,'aligned '+width+' '+theme+' '+tab+' '+q+' '+JSON.stringify(g));
    }
   }progress('Navigation geometry '+width+' '+theme);
  }
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click('[data-a="tab,Home"]');
  await ev("(()=>{const f=document.createElement('div');f.id='rw-visual-fixture';f.style.cssText='position:fixed;inset:0;background:#20212b;z-index:20;pointer-events:none';document.body.append(f);})()");
  await sleep(400);
  for(const theme of ['dark','light']){
   await ev("document.documentElement.dataset.theme='"+theme+"'");await sleep(150);
   const rect=await ev("(()=>{const r=document.querySelector('#n').getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.floor(r.width),height:Math.floor(r.height),scale:1}})()");
   const shot=await send('Page.captureScreenshot',{format:'png',clip:rect,fromSurface:true});
   const file=path.join(__dirname,'baselines','nav-'+theme+'.png');
   if(process.env.REPWISE_UPDATE_BASELINES){fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,Buffer.from(shot.data,'base64'));}
   else {
    check(fs.existsSync(file),'Visual baseline exists '+theme);
    const ref=fs.readFileSync(file).toString('base64');
    const diff=await ev("(async()=>{const load=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='data:image/png;base64,'+s;});const [a,b]=await Promise.all([load('"+shot.data+"'),load('"+ref+"')]);if(a.width!==b.width||a.height!==b.height)return 1;const c=document.createElement('canvas');c.width=a.width;c.height=a.height;const x=c.getContext('2d');x.drawImage(a,0,0);const p=x.getImageData(0,0,c.width,c.height).data;x.clearRect(0,0,c.width,c.height);x.drawImage(b,0,0);const q=x.getImageData(0,0,c.width,c.height).data;let bad=0;for(let i=0;i<p.length;i+=4)if(Math.max(Math.abs(p[i]-q[i]),Math.abs(p[i+1]-q[i+1]),Math.abs(p[i+2]-q[i+2]))>35)bad++;return bad/(p.length/4)})()");
    check(diff<.16,'Visual difference '+theme+' '+diff);
   }
  }
  await ev("document.querySelector('#rw-visual-fixture').remove();document.documentElement.dataset.theme='dark'");
  await ev("d.routines=[{id:777,n:'Test routine',days:[{n:'Push',rwDayId:'push',e:[{n:'Bench'}]},{n:'Legs',rwDayId:'legs',e:[]}],week:[0,0,0,0,0,1,-1]}];d.rid=777;d.days=d.routines[0].days;d.week=d.routines[0].week;d.past=[];d.now=null;save();draw()");
  await click('[data-week-day="4"]');check(await ev("document.querySelector('.rw-week-sheet').open"),'Day sheet opens');
  check(await ev("document.querySelector('.rw-week-sheet').textContent.includes('Push')"),'Scheduled workout shown');
  await click('[data-week-action="close"]');await sleep(240);
  await ev("d.now={id:'test',name:'Push',routineId:777,routineDayId:'push',start:Date.now(),elapsedMs:0,runningSince:Date.now(),ex:[{n:'Bench',sets:[{ok:false}]}]};restLen=120;rest=Date.now()+120000;draw();tick()");
  check(await ev("document.querySelectorAll('[data-dock-kind]').length===1&&!!document.querySelector('[data-dock-kind=rest]')"),'Rest replaces workout clock');
  await click('[data-dock-toggle="rest"]');await sleep(350);
  check(await ev("document.documentElement.dataset.dockExpanded==='rest'&&document.querySelector('#n button.on').dataset.a==='tab,Home'"),'Expand rest without navigation');
  await click('[data-rx="rest-pause"]');check(await ev("document.querySelector('[data-rx=rest-pause]').getAttribute('aria-label')==='Resume rest'"),'Pause rest');
  await click('.rw-nav-toggle');await click('[data-a="tab,Insights"]');
  await click('[data-dock-toggle="rest"]');await sleep(350);
  await click('[data-rx="rest-skip"]');
  check(await ev("document.querySelectorAll('[data-dock-kind]').length===1&&!!document.querySelector('[data-dock-kind=workout]')"),'Skip restores workout clock');
  await click('[data-dock-toggle="workout"]');await sleep(350);
  await click('[data-rx="session-pause"]');
  check(await ev("!d.now.runningSince&&document.querySelector('[data-dock-kind=workout] [data-dock-pause]').getAttribute('aria-label')==='Resume workout'"),'Paused workout clock stays visible');
  await click('[data-rx="session-pause"]');await click('.rw-nav-toggle');
  check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Insights'"),'Timer toggles preserve page');
  // Exercise replacement, clock visibility and interrupted dock toggles across states.
  const matrix=await ev(`(()=>{
    const failures=[];let cases=0;
    for(const tab of ['Home','Training','Insights','History'])
    for(const paused of [false,true])for(const resting of [false,true])
    for(const restPaused of [false,true])for(const open of [false,true]){
      document.querySelector('#n [data-a="tab,'+tab+'"]').click();
      const workout={time:'1:02:03',paused},restData={time:'1:12',paused:restPaused,progress:60};
      window.RW_DOCK.render({workout,rest:resting?restData:null});
      const kind=resting?'rest':'workout',cards=[...document.querySelectorAll('[data-dock-kind]')];
      if(cards.length!==1||cards[0].dataset.dockKind!==kind)failures.push('visible '+[tab,paused,resting]);
      if(open)cards[0].querySelector('[data-dock-toggle]').click();
      const root=document.documentElement;
      if((root.dataset.dockExpanded||'')!==(open?kind:''))failures.push('open '+kind);
      if(open){document.querySelector('.rw-nav-toggle').click();cards[0].querySelector('[data-dock-toggle]').click();cards[0].querySelector('[data-dock-toggle]').click();}
      if(document.querySelector('#n button.on')?.dataset.a!=='tab,'+tab)failures.push('navigation '+tab);
      cases++;
    }
    tick();return {cases,failures};
  })()`);
  check(matrix.cases===64&&matrix.failures.length===0,'Dock state matrix '+JSON.stringify(matrix));
  await ev("rest=Date.now()-1;rwPausedRemaining=0;tick()");
  check(await ev("!!document.querySelector('[data-dock-kind=workout]')&&!document.querySelector('[data-dock-kind=rest]')"),'Rest completion restores clock');
  // Isolated mixed workout, activity timers, report and edit flows.
  await ev("d.now={id:'mixed-test',name:'Mixed',start:Date.now(),elapsedMs:0,runningSince:Date.now(),ex:[{n:'Bench Press',m:'Chest',sets:[{wt:50,reps:8,rir:2,ok:true}]},{n:'Treadmill Run',m:'Cardio',sets:[{ok:false}]},{n:'Plank',m:'Abs',sets:[{ok:false}]}]};rest=0;rwPausedRemaining=0;document.body.insertAdjacentHTML('beforeend','<button id=fixture-go data-rx=continue-session>Go</button>');document.querySelector('#fixture-go').click();document.querySelector('#fixture-go').remove()");
  check(await ev("!!document.querySelector('[data-rx=\"activity-start|1,0\"]')&&!document.querySelector('[data-rx-set=\"1,0,wt\"]')"),'Cardio uses activity fields');
  check(await ev("!!document.querySelector('[data-rx=\"activity-start|2,0\"]')"),'Timed activity available');
  await click('[data-rx="activity-start|1,0"]');
  check(await ev("!!d.now.ex[1].sets[0].activityTimer.runningSince"),'Activity timer starts');
  await click('[data-rx="activity-pause|1,0"]');
  check(await ev("!d.now.ex[1].sets[0].activityTimer.runningSince"),'Activity timer pauses');
  await click('[data-rx="activity-resume|1,0"]');
  await ev("d.now.ex[1].sets[0].activityTimer.runningSince=Date.now()-65000");
  await click('[data-rx="activity-finish|1,0"]');
  check(await ev("d.now.ex[1].sets[0].ok&&d.now.ex[1].sets[0].durationSeconds>=65"),'Activity finish records elapsed');
  await ev("(()=>{const t=document.querySelector('[data-rx-set=\"2,0,durationSeconds\"]');t.value='45';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await click('[data-rx="set-done|2,0"]');
  check(await ev("d.now.ex[2].sets[0].ok&&+d.now.ex[2].sets[0].durationSeconds===45"),'Manual timed entry');
  await ev("d.now=null;d.past=[{id:'report-test',name:'Mixed report',date:new Date().toISOString(),durationMs:600000,sets:[{ex:'Bench Press',wt:50,reps:8,rir:2,unit:'kg'},{ex:'Treadmill Run',activityType:'cardio',durationSeconds:600,distance:2,distanceUnit:'km'},{ex:'Plank',activityType:'timed',durationSeconds:45}]}];save();document.body.insertAdjacentHTML('beforeend','<button id=fixture-go data-rx=\"workout|report-test\">Go</button>');document.querySelector('#fixture-go').click();document.querySelector('#fixture-go').remove()");
  check(await ev("document.querySelector('#v').textContent.includes('Session overview')&&document.querySelector('#v').textContent.includes('Muscles trained')"),'Session report opens');
  check(await ev("document.querySelectorAll('.rw-report-exercise').length===3&&document.querySelector('#v').textContent.includes('No comparable earlier session')"),'Mixed report and no comparison state');
  await click('[data-session-expand]');
  check(await ev("document.querySelector('.rw-session-anatomy').classList.contains('expanded')"),'Anatomy expands');
  await click('[data-session-muscle="chest"]');
  check(await ev("document.querySelector('#session-muscle-panel').textContent.includes('Bench Press')"),'Session muscle selection');
  await click('[data-rx="edit-workout|report-test"]');
  check(await ev("!!document.querySelector('[data-rx-edit-set=\"1,durationSeconds\"]')&&!document.querySelector('[data-rx-edit-set=\"1,wt\"]')"),'Activity editor fields');
  await ev("(()=>{const t=document.querySelector('[data-rx-edit-set=\"1,durationSeconds\"]');t.value='900';t.dispatchEvent(new Event('input',{bubbles:true}));t.dispatchEvent(new Event('change',{bubbles:true}));})()");
  await click('[data-rx="save-workout|report-test"]');
  check(await ev("+d.past[0].sets[1].durationSeconds===900"),'Edited activity persists');
  await click('[data-rx="edit-workout|report-test"]');
  await click('[data-rx="remove-activity-record|1"]');
  await click('[data-rx="remove-activity-record|1"]');
  check(await ev("d.past[0].sets.length===2"),'Confirmed activity deletion');
  await click('[data-a="tab,Home"]');await ev("d.notes='';d.trainingNotes=[];draw()");
  await click('[data-rx="note-new"]');
  await ev("(()=>{const t=document.querySelector('[data-home-note-draft]');t.value='Test note';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rx="note-save"]');check(await ev("d.trainingNotes.length===1&&d.trainingNotes[0].text==='Test note'"),'Add personal note');
  await ev("document.querySelector('[data-rx^=\"note-edit|\"]').click()");
  await ev("(()=>{const t=document.querySelector('[data-home-note-draft]');t.value='Edited note';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-rx="note-save"]');check(await ev("d.trainingNotes[0].text==='Edited note'"),'Edit personal note');
  await ev("document.querySelector('[data-rx^=\"note-delete|\"]').click()");await ev("document.querySelector('[data-rx^=\"note-delete|\"]').click()");
  check(await ev("d.trainingNotes.length===0"),'Confirm note deletion');
  check(errors.length===0,'No runtime errors '+errors.join(';'));
  progress('Complete');console.log('NAV_WEEK_BROWSER '+JSON.stringify({passed,failed,headed}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
