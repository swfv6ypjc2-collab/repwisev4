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
  const until=async expression=>{for(let i=0;i<150;i++){try{if(await ev(expression))return;}catch{}await sleep(200);}throw Error('Timed out '+expression);};
  const capture=async(name,selector)=>{
    if(!process.env.REPWISE_CAPTURE_DIR)return;
    const box=await ev("(()=>{let e=document.querySelector("+JSON.stringify(selector)+");e.scrollIntoView({block:'center'});let r=e.getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height}})()");
    await sleep(350);const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...box,scale:1}});
    fs.writeFileSync(path.join(process.env.REPWISE_CAPTURE_DIR,name+'.png'),Buffer.from(r.data,'base64'));
  };
  const base='http://127.0.0.1:'+server.address().port;
  const shot=async name=>{
   if(!process.env.REPWISE_CAPTURE_DIR)return;
   await ev("document.querySelector('#v').scrollTop=0");await sleep(400);
   const r=await send('Page.captureScreenshot',{format:'png',fromSurface:true});
   fs.mkdirSync(process.env.REPWISE_CAPTURE_DIR,{recursive:true});
   fs.writeFileSync(path.join(process.env.REPWISE_CAPTURE_DIR,name+'.png'),Buffer.from(r.data,'base64'));
  };

  await send('Page.navigate',{url:base+'/staging/'});await until("!!document.querySelector('.setvu-home-model canvas')");
  check(await ev("(()=>{let e=[...document.querySelector('.setvu-home').querySelectorAll(':scope > section')];return ['setvu-home-today','setvu-home-week','setvu-home-recovery','setvu-home-last'].every((c,i)=>e[i]?.classList.contains(c))})()"),'Home section order');
  check(await ev("document.querySelectorAll('.setvu-home-days button').length===7&&!document.querySelector('.setvu-home-week .rx-week-track')"),'Seven days without progress bar');
  check(await ev("!!document.querySelector('[data-home-week]')&&!!document.querySelector('.setvu-home-unplanned')"),'Schedule and unplanned actions available');
  check(await ev("document.querySelector('.setvu-home-carousel').dataset.page==='1'&&document.querySelector('.setvu-home-overview').inert"),'Recovery summary initially selected');
  const geometry=await ev("(()=>{let a=document.querySelector('.setvu-home-overview').getBoundingClientRect(),b=document.querySelector('.setvu-home-needs').getBoundingClientRect();return [a.width,a.height,b.width,b.height]})()");
  check(Math.abs(geometry[0]-geometry[2])<1&&Math.abs(geometry[1]-geometry[3])<1,'Equal slide dimensions '+JSON.stringify(geometry));
  check(await ev("!document.querySelector('.setvu-home-muscle')&&document.querySelector('.setvu-home-needs p').textContent.includes('No training')"),'Empty recovery does not invent values');
  const point=await ev("(()=>{let e=document.querySelector('.setvu-home-needs .setvu-home-ring');e.scrollIntoView({block:'center'});let r=e.getBoundingClientRect();return {x:r.left+8,y:r.top+r.height/2}})()");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  for(let i=1;i<=6;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+i*8,y:point.y}]});await sleep(20);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await until("document.querySelector('.setvu-home-carousel').dataset.page==='0'");
  check(await ev("document.querySelector('.setvu-home-needs').inert&&!document.querySelector('.setvu-home-overview').inert"),'Swipe changes accessible view');
  await click('[data-home-recovery-page="1"]');check(await ev("document.querySelector('.setvu-home-carousel').dataset.page==='1'"),'Pagination returns to summary');
  await ev("d.past=[{id:'home-fixture',name:'Bench day',date:new Date().toISOString(),sets:[{ex:'Bench Press',wt:50,reps:8,rir:1},{ex:'Dumbbell Curl',wt:12,reps:10,rir:2}]}];save();draw();true");
  check(await ev("getComputedStyle(document.querySelector('.setvu-home-needs .setvu-home-ring')).backgroundColor==='rgba(0, 0, 0, 0)'"),'Recovery ring has transparent background');
  if(process.env.REPWISE_DEBUG_HOME)console.log(await ev("(()=>{return ['.setvu-home-recovery','.setvu-home-recovery .setvu-home-card-head','.setvu-home-carousel','.setvu-home-needs','.setvu-home-pages','.setvu-home-needs .setvu-home-ring'].map(s=>{let e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [s,[r.x,r.y,r.width,r.height],c.display,c.gap,c.padding,c.margin,c.minHeight]})})()"));
  for(const theme of ['dark','light']){await ev("document.documentElement.dataset.theme='"+theme+"'");await shot('home-needs-'+theme);}
  await ev("document.documentElement.dataset.theme='dark'");
  await click('[data-home-recovery-page="0"]');await shot('home-anatomy-dark');
  await click('[data-home-recovery-page="1"]');
  check(await ev("(()=>{let rows=[...document.querySelectorAll('.setvu-home-muscle')],p=rows.map(r=>parseInt(r.querySelector('strong').textContent));return rows.length>0&&rows.length<=3&&p.every((v,i)=>!i||v>=p[i-1])})()"),'Real recovery groups sorted');
  await click('.setvu-home-muscle');await until("!!document.querySelector('.rw-recovery-overview')");
  check(true,'Muscle opens recovery details');await click('.rw-back');await until("!!document.querySelector('.setvu-home')");
  await click('[data-home-recovery-page="0"]');
  await click('.setvu-home-last button');await until("!!document.querySelector('[data-rx^=edit-workout]')");check(true,'Last session opens');
  await click('.rw-back');await until("!!document.querySelector('.setvu-home')");
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));r.week=Array(7).fill(-1);save();draw()})()");
  check(await ev("document.querySelector('.setvu-home-today h2').textContent==='Rest day'"),'Scheduled rest day');
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));r.week=[];save();draw()})()");
  check(await ev("document.querySelector('.setvu-home-today h2').textContent==='No workout assigned'"),'Unassigned day');
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));r.days=[{n:'Test schedule',e:[{n:'Bench Press',s:2}],rwDayId:'test-day'}];r.week=Array(7).fill(0);d.past=[];save();draw()})()");
  check(await ev("document.querySelector('.setvu-home-today h2').textContent==='Test schedule'"),'Scheduled workout shown');
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));d.past=[{id:'done',name:'Test schedule',date:new Date().toISOString(),routineId:r.id,routineDayId:'test-day',sets:[]}];save();draw()})()");
  check(await ev("document.querySelector('.setvu-home-play').getAttribute('aria-label')==='View completed workout'&&document.querySelector('.setvu-home-days .scheduled')!==null"),'Completed scheduled workout');
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));r.week=[0,0,0,0,0,0,-1];d.past=[{id:'other',name:'Unplanned',date:new Date().toISOString(),sets:[]}];save();draw()})()");
  check(await ev("document.querySelector('.setvu-home-week .setvu-home-card-head>span').textContent==='1 / 6 workouts'&&!!document.querySelector('.setvu-home-days .other')"),'Logged workout check and weekly count agree');
  await ev("(()=>{let r=d.routines.find(x=>String(x.id)===String(d.rid));r.week=Array(7).fill(0);save();draw()})()");
  await ev("d.past=[];save();draw();true");
  await click('.setvu-home-play');await until("!!d.now");check(await ev("d.now.name==='Test schedule'"),'Starts correct scheduled workout');
  await click('[data-a="tab,Home"]');await until("!!document.querySelector('.setvu-home')");
  check(await ev("document.querySelector('.setvu-home-play').getAttribute('aria-label')==='Continue workout'"),'Active workout continuation');
  await click('.setvu-home-play');await until("!document.querySelector('.setvu-home')");check(await ev("!!d.now"),'Continuation preserves workout');
  for(const theme of ['light','dark']){await ev("document.documentElement.dataset.theme='"+theme+"';document.querySelector('#n [data-a=\"tab,Home\"]').click()");await until("!!document.querySelector('.setvu-home')");check(await ev("(()=>{let a=document.querySelector('.setvu-home'),v=document.querySelector('#v');return a.scrollWidth<=v.clientWidth})()"),theme+' no overflow');}
  await click('[data-home-week]');await until("!!document.querySelector('.rw-rb-week')");
  check(true,'Weekly schedule navigation');
  console.log('HOME_OVERVIEW_BROWSER '+JSON.stringify({passed,failed,viewport:'390x844'}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
