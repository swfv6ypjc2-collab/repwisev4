// Isolated, seeded interaction soak. Use --minutes=60 or --rounds=20.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),args=Object.fromEntries(process.argv.slice(2).map(x=>x.replace(/^--/,'').split('=')));
const minutes=Number(args.minutes||0),limit=Number(args.rounds||0),seed=Number(args.seed||83721)>>>0;
if(!minutes&&!limit)throw Error('Specify --minutes or --rounds');
let random=seed||1;const rand=n=>{random^=random<<13;random^=random>>>17;random^=random<<5;return (random>>>0)%n;};
const sleep=n=>new Promise(r=>setTimeout(r,n));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
// Freeze the application snapshot for the entire run.
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8'),assets=[...sw.match(/const ASSETS=\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]);
const files=new Map([['sw.js',Buffer.from(sw)]]);for(const asset of assets){const key=asset==='./'?'index.html':asset;files.set(key,fs.readFileSync(path.join(root,key)));}
const server=http.createServer((req,res)=>{
 const key=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html';
 const data=files.get(key);if(!data){console.error('Missing asset',key);res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(key)]||'application/octet-stream');res.setHeader('Cache-Control','no-store');res.end(data);
});
const report={seed,startedAt:new Date().toISOString(),snapshot:sw.match(/const BUILD='([^']+)'/)[1],rounds:0,passed:0,failed:0,scenarios:{},failures:[],samples:[]};
const reportFile=process.env.REPWISE_SOAK_REPORT;
function publish(){if(reportFile)fs.writeFileSync(reportFile,JSON.stringify(report,null,2));}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'rw-soak-'));
 const browser=cp.spawn(process.env.REPWISE_BROWSER||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome'),
 ['--headless=new','--no-first-run','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let ws;
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Browser unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),exceptions=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')exceptions.push(m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(100);}throw Error('Timeout '+expression);};
  const click=async selector=>{const ok=await ev("(()=>{const b=document.querySelector("+JSON.stringify(selector)+");if(!b)return false;b.click();return true})()");if(!ok)throw Error('Missing '+selector);};
  const tab=async name=>{
   await until("!document.querySelector('#app-stage').inert");
   await ev("document.querySelector('.rw-nav-toggle:not([inert])')?.click();true");
   await click('[data-a="tab,'+name+'"]');await sleep(300);
   await until("document.querySelector('#n button.on')?.dataset.a==="+JSON.stringify('tab,'+name));
   // Root tabs retain their previous subpages. Return through the same back
   // action used by the UI before testing a root screen.
   for(let i=0;i<10;i++){
    const back=await ev("(()=>{const b=[...document.querySelectorAll('#v [data-rw=back],#v [data-rx=back],#v .rw-back')].find(x=>x.getClientRects().length);if(!b)return false;b.click();return true})()");
    if(!back)break;await sleep(150);
   }
  };
  const check=(ok,label)=>{if(ok){report.passed++;return;}throw Error(label);};
  const fixture=async()=>{await ev("d.now=null;d.pendingCompletion=null;d.past=[];d.routines=[{id:777,n:'Test routine',days:[{n:'Push',rwDayId:'push',e:[{n:'Bench Press'}]},{n:'Legs',rwDayId:'legs',e:[]}],week:[0,0,0,0,0,1,-1]}];d.rid=777;d.days=d.routines[0].days;d.week=d.routines[0].week;save();draw();true");await tab('Home');};
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');await send('Performance.enable');
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'standalone',{value:true,configurable:true})"});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await until("!!document.querySelector('.rw-product-home')&&!!navigator.serviceWorker.controller&&!!window.RepwiseUpdateUI?.installedVersion()");
  const scenarios={
   navigation:async()=>{
    const names=['Home','Training','Insights','History'];
    for(let i=0;i<4;i++){const name=names[rand(4)];await tab(name);check(await ev("document.querySelectorAll('#n button.on').length===1&&document.querySelector('#n button.on').dataset.a==="+JSON.stringify('tab,'+name)),'selected tab');}
    await ev("document.querySelector('#v').scrollTop=100+Math.floor(Math.random()*300);true");await sleep(360);
    check(await ev("(()=>{const n=document.querySelector('#n'),b=n.querySelector('button.on'),r=n.getBoundingClientRect(),t=b.getBoundingClientRect(),p=getComputedStyle(n,'::before'),m=new DOMMatrix(p.transform);return Math.abs(r.left+parseFloat(p.left)+m.m41+parseFloat(p.width)/2-t.left-t.width/2)<2})()"),'highlight geometry');
   },
   week:async()=>{await fixture();const day=rand(7);await click('[data-week-day="'+day+'"]');check(await ev("!!document.querySelector('.rw-week-sheet[open]')"),'week sheet');await click('[data-week-action="close"]');await until("!document.querySelector('.rw-week-sheet[open]')&&!document.querySelector('#app-stage').inert");},
   timers:async()=>{
    await fixture();await ev("d.now={id:'fixture',name:'Push',routineId:777,routineDayId:'push',start:Date.now(),elapsedMs:0,runningSince:Date.now(),ex:[{n:'Bench',sets:[{ok:false}]}]};restLen=120;rest=Date.now()+120000;save();draw();tick();true");
    await click('[data-dock-toggle="rest"]');await click('[data-rx="rest-pause"]');check(await ev("document.querySelectorAll('[data-dock-kind]').length===1&&document.querySelector('[data-dock-pause]').getAttribute('aria-label')==='Resume rest'"),'paused rest');
    await click('[data-rx="rest-pause"]');await click('[data-rx="rest-skip"]');await click('[data-dock-toggle="workout"]');await click('[data-rx="session-pause"]');check(await ev("!d.now.runningSince&&!!document.querySelector('[data-dock-kind=workout]')"),'paused workout');
    await click('[data-rx="session-pause"]');await ev("d.now=null;save();draw();tick();true");
   },
   anatomy:async()=>{
    await tab('Home');await until("!!document.querySelector('[data-rx=\"open|recovery\"]')");await click('[data-rx="open|recovery"]');await until("!!document.querySelector('.rw-recovery-anatomy .rw-muscle-picker')");
    const view=rand(2)?'front':'back';await click('[data-anatomy-view="'+view+'"]');
    await ev("document.querySelector('.rw-muscle-picker').open=true;true");
    const groups=await ev("[...document.querySelectorAll('.rw-muscle-list button')].map(b=>b.dataset.group)");
    await click('.rw-muscle-list button[data-group="'+groups[rand(groups.length)]+'"]');check(await ev("!document.querySelector('#rx-recovery-muscle-summary').hidden"),'muscle selection');
    // A selected muscle can have a front-facing full-body view. Force a changed
    // orientation before asserting that the contextual reset is available.
    await click('[data-anatomy-view="back"]');
    await until("!!document.querySelector('.rw-anatomy-reset:not([hidden])')");
    await click('.rw-anatomy-reset:not([hidden])');check(await ev("!window.REPWISE_ANATOMY_AUDIT.state('a3d').selected"),'reset anatomy');
   },
   library:async()=>{
    await tab('Training');await click('[data-rx="open|library"]');await until("!!document.querySelector('#rx-lib-search')");
    const term=['incline','press','row','squat','treadmill','plank'][rand(6)];
    await ev("(()=>{const x=document.querySelector('#rx-lib-search');x.value="+JSON.stringify(term)+";x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    check(await ev("document.querySelectorAll('#rx-lib-results .rw-library-card').length>0"),'library results');
   },
   updates:async()=>{await tab('Home');await click('[data-a="settings"]');await until("!!document.querySelector('[data-release-action=check]')");await ev("window.checkRepwiseUpdate()");const status=await ev("document.querySelector('.rw-update-inline-status')?.textContent");check(status?.includes('up to date'),'inline update result: '+status);await tab('Home');},
   history:async()=>{await tab('History');check(await ev("document.querySelector('#v h1')?.textContent==='History'"),'history root');await tab('Insights');check(await ev("document.querySelectorAll('.rw-product-insight-link').length===6"),'insights links');},
   calendar:async()=>{
    await fixture();await tab('History');
    await ev("sel='';d.past=[{id:'calendar-a',name:'First',date:new Date().toISOString(),sets:[]},{id:'calendar-b',name:'Second',date:new Date().toISOString(),sets:[]}];draw();true");
    await click('[data-hc="open"]');
    const day=await ev("RepwiseHistory.dayKey(new Date())");
    await click('[data-hc="pick"][data-value="'+day+'"]');
    await until("!document.querySelector('.rw-hc-dialog').open");
    check(await ev("document.querySelectorAll('.rw-hc-month').length===12&&document.querySelectorAll('.rw-hc-results .rw-history-session').length===2"),'calendar selection');
    await click('[data-hc="clear"]');
    check(await ev("document.querySelector('.rw-hc-results h2').textContent==='Recent workouts'"),'calendar clear');
    await ev("d.past=[];save();draw();true");
   },
   logging:async()=>{
    await fixture();await tab('Training');await click('[data-rx="unplanned-start"]');
    await until("!!d.now&&!!document.querySelector('.rx-add')");await click('.rx-add summary');await click('[data-rb=pick-session]');
    await until("!!document.querySelector('[data-rb-search]')");
    await ev("(()=>{let x=document.querySelector('[data-rb-search]');x.value='Bench Press';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await click('[data-rb-choice]');await click('[data-rb=confirm-picker]');await until("!!document.querySelector('[data-rx^=set-done]')");
    await ev("(()=>{for(let x of document.querySelectorAll('[data-rx-set]'))if(/,(wt|reps)$/.test(x.dataset.rxSet)){x.value=x.dataset.rxSet.endsWith('wt')?'20':'8';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));}})()");
    await click('[data-rx^=set-done]');check(await ev("d.now.ex[0].sets[0].ok"),'completed set');
    await click('[data-rx="finish"]');await until("!d.now&&d.past.length===1");
    check(await ev("d.past[0].sets.some(s=>s.ex==='Bench Press')"),'saved workout');
   },
   routineBuilder:async()=>{
    await fixture();await tab('Training');await click('[data-rx=routine-new]');
    await ev("(()=>{const x=document.querySelector('[data-rb-field=n]');x.value='Soak routine';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await click('[data-rb=add-day]');await click('[data-rb=pick]');
    const term=rand(2)?'Bench Press':'Squat';
    await ev("(()=>{const x=document.querySelector('[data-rb-search]');x.value="+JSON.stringify(term)+";x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await click('[data-rb-choice]');await click('[data-rb=confirm-picker]');
    await until("!document.querySelector('.rw-rb-dialog')");
    const day=rand(7);
    await ev("(()=>{const x=document.querySelector('[data-rb-week=\""+day+"\"]');x.value='0';x.dispatchEvent(new Event('change',{bubbles:true}));})()");
    await click('[data-rb=save-active]');
    await until("d.routines.some(r=>r.n==='Soak routine')");
    check(await ev("d.routines.find(r=>r.id===d.rid)?.week["+day+"]===0&&d.past.length===0"),'routine activation and independent history');
    await click('[data-rx=open-active-routine]');await click('[data-rb=delete-routine]');await click('[data-rb=delete-routine]');
    check(await ev("!d.routines.some(r=>r.n==='Soak routine')&&d.rid===777"),'routine deletion restores active routine');
   },
   activityChart:async()=>{
    await fixture();
    await ev("d.past=Array.from({length:12},(_,i)=>({id:'chart-'+i,name:'Session '+i,date:new Date(Date.now()-i*86400000).toISOString(),durationMs:(i+1)*60000,sets:Array.from({length:i%4+1},()=>({ex:'Bench Press',wt:20,reps:8,ok:true}))}));save();draw();true");
    await tab('Insights');
    const metric=['sets','volume','duration'][rand(3)];
    await click('[data-chart-metric="'+metric+'"]');
    await ev("(()=>{const x=document.querySelector('[data-ia-period]');x.value='7';x.dispatchEvent(new Event('change',{bubbles:true}));})()");
    await click('[data-chart-bin="'+rand(7)+'"]');
    check(await ev("document.querySelector('[data-chart-metric="+metric+"]')?.getAttribute('aria-pressed')==='true'&&document.querySelectorAll('[data-chart-bin]').length===7&&!!document.querySelector('.rw-chart-detail b')"),'activity chart range and selection');
   },
   activeWorkout:async()=>{
    await fixture();await tab('Training');await click('[data-rx="unplanned-start"]');
    await until("!!document.querySelector('.rx-add')");await click('.rx-add summary');await click('[data-rb=pick-session]');
    await ev("(()=>{const x=document.querySelector('[data-rb-search]');x.value='Bench Press';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await click('[data-rb-choice]');await click('[data-rb=confirm-picker]');
    await until("!!document.querySelector('[data-rx^=set-done]')");
    await click('[data-rb=session-remove]');await click('[data-rb=undo-session]');
    check(await ev("d.now.ex[0].n==='Bench Press'"),'undo exercise removal');
    await ev("(()=>{for(const x of document.querySelectorAll('[data-rx-set]'))if(/,(wt|reps)$/.test(x.dataset.rxSet)){x.value=x.dataset.rxSet.endsWith('wt')?'25':'8';x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}));}})()");
    await click('[data-rx^=set-done]');await click('[data-rx=session-pause]');
    const elapsed=await ev("d.now.elapsedMs");
    const origin=await ev("performance.timeOrigin");await send('Page.reload');await until("performance.timeOrigin!=="+origin+"&&typeof d!=='undefined'&&!!d.now");
    check(await ev("!d.now.runningSince&&d.now.elapsedMs==="+elapsed),'paused workout survives reopening');
    await tab('Training');await click('[data-rx=session-pause]');await click('[data-rx=finish]');
    await until("!d.now&&d.past.length===1");
    check(await ev("d.past[0].sets.some(s=>s.ex==='Bench Press'&&+s.wt===25&&+s.reps===8)"),'resumed workout saves exact set');
   },
   visualLayout:async()=>{
    const theme=rand(2)?'light':'dark';await ev("d.theme="+JSON.stringify(theme)+";save();rwApplyAppearance(d.theme);true");
    const name=['Home','Training','Insights','History'][rand(4)];await tab(name);
    check(await ev("(()=>{const v=document.querySelector('#v'),n=document.querySelector('#n'),r=n.getBoundingClientRect(),b=n.querySelector('button.on').getBoundingClientRect();return r.width>0&&b.left>=r.left&&b.right<=r.right&&v.scrollWidth<=v.clientWidth+2&&document.documentElement.dataset.theme==="+JSON.stringify(theme)+"})()"),'responsive layout '+name+' '+theme);
   },
   journal:async()=>{
    await tab('Training');await click('[data-rx="open|training-notes"]');await until("!!document.querySelector('[data-rx=note-new]')");
    await click('[data-rx=note-new]');await ev("(()=>{let x=document.querySelector('[data-home-note-draft]');x.value='Isolated note';x.dispatchEvent(new Event('input',{bubbles:true}));})()");
    await click('[data-rx=note-save]');check(await ev("d.trainingNotes.some(n=>n.text==='Isolated note')"),'saved journal');
    await ev("document.querySelector('[data-rx^=note-delete]').click();document.querySelector('[data-rx^=note-delete]').click();true");
    check(await ev("!d.trainingNotes.some(n=>n.text==='Isolated note')"),'deleted journal');
   },
   appearance:async()=>{await tab('Home');const theme=rand(2)?'light':'dark';await ev("d.theme="+JSON.stringify(theme)+";save();rwApplyAppearance(d.theme);true");check(await ev("document.documentElement.dataset.theme==="+JSON.stringify(theme)),'theme');await click('[data-a="settings"]');await until("!!document.querySelector('[data-release-action=installed]')");await click('[data-release-action=installed]');await until("document.querySelectorAll('.rw-release-group h3').length>0");check(await ev("[...document.querySelectorAll('.rw-release-group h3')].every(h=>{const a=h.querySelector('svg').getBoundingClientRect(),b=h.querySelector('span').getBoundingClientRect();return Math.abs(b.left-a.right-8)<2})"),'release notes alignment');await click('#rw-pwa-update-later');await sleep(180);}
  };
  const names=Object.keys(scenarios),started=Date.now(),duration=minutes*60000;
  report.activeStartedAt=new Date(started).toISOString();report.cycles=0;report.scenarioCount=names.length;
  let bag=[];
  const nextScenario=()=>{if(!bag.length){bag=names.slice();for(let i=bag.length-1;i>0;i--){const j=rand(i+1);[bag[i],bag[j]]=[bag[j],bag[i]];}}return bag.pop();};
  while((!limit||report.rounds<limit)&&(!duration||Date.now()-started<duration)){
   const name=nextScenario(),sizes=[[390,844],[320,700],[430,932],[768,1024]],size=sizes[rand(sizes.length)];
   await send('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:1,mobile:size[0]<600});
   const frameSample=report.rounds%10===0;
   if(frameSample)await ev("window.__rwFrames=[];window.__rwFrameOn=true;window.__rwFrameLast=0;requestAnimationFrame(function f(t){if(__rwFrameLast)__rwFrames.push(t-__rwFrameLast);__rwFrameLast=t;if(__rwFrameOn)requestAnimationFrame(f)});true");
   try{await scenarios[name]();}catch(e){report.failed++;if(report.failures.length<100)report.failures.push({round:report.rounds,name,error:String(e)});publish();try{const origin=await ev('performance.timeOrigin');await send('Page.reload');await until("performance.timeOrigin!=="+origin+"&&!!document.querySelector('.rw-product-home')");}catch{}}
   if(frameSample){
    const frames=await ev("(()=>{window.__rwFrameOn=false;const a=(window.__rwFrames||[]).slice().sort((x,y)=>x-y);return {count:a.length,p95:a[Math.floor(a.length*.95)]||0,over25:a.filter(x=>x>25).length}})()");
    report.samples.push({round:report.rounds,name,frames});
   }
   report.rounds++;report.scenarios[name]=(report.scenarios[name]||0)+1;
   report.cycles=Math.floor(report.rounds/names.length);report.elapsedMs=Date.now()-started;
   if(report.rounds%25===0){
    const metrics=Object.fromEntries((await send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
    const sample={round:report.rounds,elapsedMs:Date.now()-started,heap:metrics.JSHeapUsedSize,layoutCount:metrics.LayoutCount,taskDuration:metrics.TaskDuration,exceptions:exceptions.length};
    report.samples.push(sample);publish();console.log(JSON.stringify({round:report.rounds,passed:report.passed,failed:report.failed,...sample}));
   }
  }
  report.elapsedMs=Date.now()-started;report.finishedAt=new Date().toISOString();report.runtimeExceptions=exceptions.slice(0,20);publish();
  console.log('SOAK_COMPLETE '+JSON.stringify({rounds:report.rounds,passed:report.passed,failed:report.failed,elapsedMs:report.elapsedMs,scenarios:report.scenarios}));
  if(report.failed||exceptions.length){const detail=JSON.stringify({failures:report.failures,exceptions:exceptions.slice(0,20)});console.error('SOAK_FAILURES '+detail);if(process.env.GITHUB_ACTIONS)console.error('::error title=Seeded browser smoke failed::'+detail.replaceAll('%','%25').replaceAll('\n','%0A').slice(0,1500));process.exitCode=1;}
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);if(process.env.GITHUB_ACTIONS)console.error('::error title=Browser smoke startup failed::'+String(e).replaceAll('%','%25').replaceAll('\n','%0A'));process.exitCode=1;});
