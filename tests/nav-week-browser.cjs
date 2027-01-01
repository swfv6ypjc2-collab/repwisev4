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
 const progress=task=>{const f=process.env.REPWISE_BROWSER_PROGRESS;if(f)fs.writeFileSync(f,JSON.stringify({task,passed,failed,total:passed+failed,status:'running',updatedAt:new Date().toISOString()}));};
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
    await click('[data-a="tab,'+tab+'"]');await sleep(500);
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
  check(await ev("document.querySelectorAll('[data-dock-kind]').length===2"),'Both timers visible');
  await click('[data-dock-toggle="rest"]');await sleep(350);
  check(await ev("document.documentElement.dataset.dockExpanded==='rest'&&document.querySelector('#n button.on').dataset.a==='tab,Home'"),'Expand rest without navigation');
  await click('[data-rx="rest-pause"]');check(await ev("document.querySelector('[data-rx=rest-pause]').getAttribute('aria-label')==='Resume rest'"),'Pause rest');
  await click('.rw-nav-toggle');await click('[data-a="tab,Insights"]');
  await click('[data-dock-toggle="workout"]');await sleep(350);
  await click('[data-rx="session-pause"]');
  check(await ev("document.querySelectorAll('[data-dock-kind]').length===2&&document.querySelector('[data-dock-kind=workout] [data-dock-status]').textContent==='Paused'"),'Paused timers stay visible');
  await click('[data-rx="session-pause"]');await click('.rw-nav-toggle');
  check(await ev("document.querySelector('#n button.on').dataset.a==='tab,Insights'"),'Timer toggles preserve page');
  check(errors.length===0,'No runtime errors '+errors.join(';'));
  progress('Complete');console.log('NAV_WEEK_BROWSER '+JSON.stringify({passed,failed,headed}));
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
