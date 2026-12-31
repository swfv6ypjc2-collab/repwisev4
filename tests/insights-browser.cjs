const fs=require('fs'),path=require('path'),http=require('http'),cp=require('child_process'),os=require('os');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-review-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html';let f=path.resolve(root,p);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const edge=cp.spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
try{
 let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(150)}if(!port)throw Error('No debug port');
 const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json(),ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map(),errors=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);};
 const send=(method,params={})=>new Promise((resolve,reject)=>{let n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{let r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
 const click=async selector=>{await ev('(()=>{let b=document.querySelector('+JSON.stringify(selector)+');if(!b)throw Error("Missing control");b.click()})()');await sleep(100);};
 const shot=async name=>{console.log('Capturing '+name);let r=await send('Page.captureScreenshot',{format:'png',fromSurface:true});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));};
 const dragViewer=async label=>{
  for(let i=0;i<80&&!await ev("!!window.REPWISE_ANATOMY_AUDIT?.state('a3d')");i++)await sleep(150);
  const box=await ev(`(()=>{let c=document.querySelector('#a3d canvas');c.scrollIntoView({block:'center'});let r=c.getBoundingClientRect();return [r.left+r.width*.35,r.top+r.height*.5]})()`);
  const before=await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box[0],y:box[1]}]});
  for(let i=1;i<=6;i++){await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box[0]+i*9,y:box[1]}]});await sleep(16);}
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(350);
  if(!await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw!=="+before+" && !REPWISE_ANATOMY_AUDIT.state('a3d').selected"))throw Error('Drag selected a muscle or failed: '+label);
  console.log('PASS shared viewer drag',label);
 };
 const audit=async name=>{let r=await ev(`(()=>{let v=document.querySelector('#v'),n=document.querySelector('#n'),r=n.getBoundingClientRect();return {width:innerWidth,height:innerHeight,contentWidth:v.clientWidth,scrollWidth:v.scrollWidth,navBottom:r.bottom,contentBottom:v.getBoundingClientRect().bottom,overflow:[...v.querySelectorAll('*')].filter(e=>{let b=e.getBoundingClientRect();return b.width>0&&(b.left < -1||b.right>innerWidth+1)}).slice(0,8).map(e=>e.className?.toString().slice(0,50))}})()`);console.log(name,JSON.stringify(r));if(r.scrollWidth>r.contentWidth+1||r.navBottom>844+1)throw Error('Viewport overflow '+name);};
 await send('Runtime.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(7500);

 const check=(v,msg)=>{if(!v)throw Error(msg);console.log('PASS '+msg);};
 await sleep(1500);
 await click('[data-a="tab,Home"]');
 check(await ev("!document.querySelector('#v #a3d,#v #car,#v canvas')&&!!document.querySelector('.rx-week-strip')&&document.querySelectorAll('.rx-home-progress .rw-shortcut').length===4"),'Home has no anatomy and retains calendar and progress cards');
 await click('[data-rx="open|recovery"]');
 for(let i=0;i<100&&!await ev("!!REPWISE_ANATOMY_AUDIT.state('a3d')");i++)await sleep(150);
 console.log('NAV',await ev("({nav:document.querySelector('#n').innerText,view:document.querySelector('#v').innerText.slice(0,180),errors:document.querySelector('#n').innerHTML.slice(0,500)})"));
 check(await ev("!!document.querySelector('[data-a=\"tab,Insights\"]')&&!document.querySelector('[data-a=\"tab,Recovery\"],[data-a=\"tab,Most Trained\"]')"),'Unified navigation from Home');
 await ev("window.testCanvas=document.querySelector('#a3d canvas')");
 await click('[data-insights-mode=trained]');
 check(await ev("document.querySelector('#a3d canvas')===window.testCanvas&&REPWISE_ANATOMY_AUDIT.state('a3d').detail"),'Training mode retains canvas');
 const groups=await ev("Array.from(document.querySelectorAll('#a3d [data-group]')).map(b=>b.dataset.group)");
 for(const group of groups){
  await ev("document.querySelector("+JSON.stringify('#a3d [data-group="'+group+'"]')+").click()");
  if(!await ev("REPWISE_ANATOMY_AUDIT.state('a3d').selected==="+JSON.stringify(group)))throw Error('Select '+group);
  const heads=await ev("Array.from(document.querySelectorAll('[data-insights-head]')).map(b=>b.dataset.insightsHead)");
  for(const head of heads){
   await ev("document.querySelector("+JSON.stringify('[data-insights-head="'+head+'"]')+").click()");
   if(!await ev("REPWISE_ANATOMY_AUDIT.state('a3d').head==="+JSON.stringify(head)))throw Error('Head '+head);
  }
 }
 check(groups.length>=10,'All '+groups.length+' muscle groups and section controls');
 await ev("document.querySelector('[data-insights-mode=recovery]').click()");
 check(await ev("document.querySelector('#a3d canvas')===window.testCanvas&&!REPWISE_ANATOMY_AUDIT.state('a3d').detail&&!document.querySelector('[data-insights-head]')"),'Recovery retains canvas without head controls');
 for(const group of groups){
  await ev("document.querySelector("+JSON.stringify('#a3d [data-group="'+group+'"]')+").click()");
  await ev("document.querySelector("+JSON.stringify('#a3d [data-group="'+group+'"]')+").click()");
  if(!await ev("!!document.querySelector('[data-insights-expand][aria-expanded=true]')&&!document.querySelector('[data-insights-head]')"))throw Error('Recovery '+group);
  await ev("document.querySelector('[data-insights-expand]').click()");
 }
 check(true,'Recovery expansion and collapse for all groups');
 const box=await ev("(()=>{let c=document.querySelector('#a3d canvas');c.scrollIntoView({block:'center'});let r=c.getBoundingClientRect();return [r.x+r.width*.4,r.y+r.height*.5]})()");
 const yaw=await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw");
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box[0],y:box[1]}]});
 await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box[0]+45,y:box[1]}]});
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 check(await ev("REPWISE_ANATOMY_AUDIT.state('a3d').yaw!=="+yaw),'Touch rotation');
 await ev("document.querySelector('[data-insights-mode=trained]').click();document.querySelector('#a3d [data-anatomy-view=back]').click();Array.from(document.querySelectorAll('#a3d [data-turn]')).find(b=>b.dataset.turn==='0').click();");
 check(await ev("document.querySelector('#a3d canvas')===window.testCanvas&&REPWISE_ANATOMY_AUDIT.state('a3d').detail"),'Training camera controls retain canvas');
 await click('[data-a="tab,Home"]');await click('[data-a="tab,Insights"]');
 check(await ev("!!document.querySelector('.rx-insights-modes')&&innerWidth===390&&innerHeight===844"),'Home and Insights navigation at 390x844');
 check(errors.length===0,'No runtime exceptions');
 ws.close();
}finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
