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

  await send('Page.navigate',{url:base+'/staging/'});await until("!!document.querySelector('.setvu-home-recovery')");
  await ev("d.past=[{id:'edit-fixture',name:'Pull B',date:'2027-01-02T12:30:00.000Z',notes:'Original',feel:'Good',recoveryRating:9,lowEnergy:true,sets:[{id:'s1',ex:'Pull Up',m:'Lats',wt:0,reps:8,rir:1,unit:'kg'},{id:'s2',ex:'Pull Up',m:'Lats',wt:0,reps:7,rir:0,unit:'kg'},{id:'s3',ex:'Dumbbell Curl',m:'Biceps',wt:12,reps:10,rir:2,unit:'kg'}]}];save();draw();true");
  await click('[data-a="tab,History"]');await until("!!document.querySelector('.rw-history-page')");
  await click('[data-rx="workout|edit-fixture"]');await until("!!document.querySelector('[data-rx^=edit-workout]')");
  await click('[data-rx="edit-workout|edit-fixture"]');await until("!!document.querySelector('.we-editor .we-row')");
  check(await ev("getComputedStyle(document.querySelector('#n')).display==='none'"),'Navigation hidden');
  check(await ev("(()=>{let v=document.querySelector('#v'),e=document.querySelector('.we-editor');return e.scrollWidth<=v.clientWidth&&document.querySelector('.we-header').getBoundingClientRect().width<=v.clientWidth})()"),'Mobile width');
  await capture('workout-editor','.we-editor');
  await click('[data-we-action="warm"][data-we-group="0"][data-we-set="0"]');
  check(await ev("document.querySelector('[data-we-action=warm][data-we-group=\"0\"][data-we-set=\"0\"]').textContent==='W'&&document.querySelector('[data-we-action=warm][data-we-group=\"0\"][data-we-set=\"1\"]').textContent==='1'"),'Warm-up and renumber');
  check(await ev("JSON.parse(localStorage.getItem('wl')).past[0].sets[0].w!==true"),'Draft does not modify history');
  await click('[data-we-action="add-set"][data-we-group="0"]');
  check(await ev("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===3"),'Add set');
  await click('.we-exercise[data-we-card="0"] .we-menu summary');
  await click('[data-we-action="manage"][data-we-group="0"]');
  await click('.we-exercise[data-we-card="0"] .we-manage-delete');
  await until("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===2");
  check(await ev("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===2&&!document.querySelector('.we-undo').hidden"),'Delete with undo');
  await click('[data-we-action="undo"]');
  check(await ev("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===3"),'Undo restores set');
  await ev("(()=>{let t=document.querySelector('[data-we-meta=name]');t.value='Edited Pull';t.dispatchEvent(new Event('input',{bubbles:true}));window.confirm=()=>false;})()");
  await click('[data-we-action="cancel"]');
  check(await ev("!!document.querySelector('.we-editor')&&JSON.parse(localStorage.getItem('wl')).past[0].name==='Pull B'"),'Cancel warning protects original');
  await click('[data-we-action="save"]');await until("!document.querySelector('.we-editor')");
  check(await ev("(()=>{let p=JSON.parse(localStorage.getItem('wl')).past;return p.length===1&&p[0].id==='edit-fixture'&&p[0].name==='Edited Pull'&&p[0].sets[0].w&&p[0].sets[0].warmup&&p[0].sets.length===4&&p[0].recoveryRating===9&&p[0].lowEnergy})()"),'Save updates same record with feedback and warm-ups');
  await send('Page.reload');await until("!!document.querySelector('.setvu-home-recovery')");
  check(await ev("JSON.parse(localStorage.getItem('wl')).past[0].sets[0].warmup===true"),'Warm-up survives reload');
  await click('[data-a="tab,History"]');await until("!!document.querySelector('.rw-history-page')");
  await click('[data-rx="workout|edit-fixture"]');await until("!!document.querySelector('[data-rx^=edit-workout]')");
  await click('[data-rx="edit-workout|edit-fixture"]');await until("!!document.querySelector('.we-row')");
  const point=await ev("(()=>{let r=document.querySelector('.we-row');r.scrollIntoView({block:'center'});let b=r.getBoundingClientRect();return {x:b.right-12,y:b.top+1}})()");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  for(let n=1;n<=6;n++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x-n*10,y:point.y}]});await sleep(20);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(350);
  check(await ev("!!document.querySelector('.we-row.is-open')"),'Horizontal swipe reveals delete');
  await click('.we-row-wrap:has(.is-open) .we-delete-under button');
  await until("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===2");
  check(await ev("document.querySelectorAll('.we-exercise[data-we-card=\"0\"] .we-row').length===2"),'Swipe delete removes only one set');
  await click('[data-we-action="undo"]');
  await click('.we-exercise[data-we-card="0"] .we-menu summary');await click('[data-we-action="down"][data-we-group="0"]');
  check(await ev("document.querySelector('.we-exercise[data-we-card=\"0\"] .we-ex-toggle b').textContent==='Dumbbell Curl'"),'Reorder exercises');
  await ev("window.confirm=()=>true");await click('[data-we-action="cancel"]');await until("!document.querySelector('.we-editor')");
  check(await ev("JSON.parse(localStorage.getItem('wl')).past[0].sets[0].ex==='Pull Up'"),'Discard leaves saved workout unchanged');
  console.log('WORKOUT_EDITOR_BROWSER '+JSON.stringify({passed,failed,viewport:'390x844'}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
