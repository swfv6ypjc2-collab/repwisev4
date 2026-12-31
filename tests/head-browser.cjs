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
 const click=async selector=>{let pos=await ev('(()=>{let b=document.querySelector('+JSON.stringify(selector)+');if(!b)return null;b.scrollIntoView({block:"center"});let r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');if(!pos)throw Error('Missing '+selector);await send('Input.dispatchMouseEvent',{type:'mousePressed',x:pos[0],y:pos[1],button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:pos[0],y:pos[1],button:'left',clickCount:1});await sleep(250);};
 const shot=async name=>{let r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(r.data,'base64'));};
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
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(2500);

 await sleep(1200);
 await ev(`(()=>{const d=REPWISE_AUDIT.getData();d.past.push({id:'target-test',date:new Date().toISOString(),sets:[{ex:'Incline Dumbbell Press',exerciseId:'exercise.incline-dumbbell-press'},{ex:'Flat Dumbbell Press',exerciseId:'exercise.flat-dumbbell-press'}]});localStorage.setItem('wl',JSON.stringify(d));})()`);
 await send('Page.reload');await sleep(1400);
 let count=0;
 for(const [tab,mode,groupScreen] of [['Recovery','recovery','recovery-muscle'],['Most Trained','trained','trained-muscle']]){
  for(const group of await ev("Object.keys(REPWISE_ANATOMY_AUDIT.HEAD_DETAIL)")){
   await click('[data-a="tab,'+tab+'"]');
   await ev("document.dispatchEvent(new CustomEvent('repwise-muscle-repeat',{detail:"+JSON.stringify({group,mode:mode==='trained'?'trained':'recovery'})+"}))");
   await sleep(100);
   let ids=await ev("Array.from(document.querySelectorAll('[data-rx^=\"head-open|\"]')).map(b=>b.dataset.rx.split('|')[3])");
   if(!ids.length)throw Error('No sections '+tab+' '+group);
   for(const id of ids){
    await ev("document.querySelector("+JSON.stringify('[data-rx="head-open|'+mode+'|'+group+'|'+id+'"]')+").click()");
    await sleep(30);
    if(!await ev("!!document.querySelector('[data-rx^=\"head-switch|\"]')"))throw Error('Missing head view '+id);
    if(mode==='trained'&&!await ev("document.body.innerText.includes('Exercise targeting')"))throw Error('Missing targeting '+id);
    if(mode==='trained'&&id==='chest_upper'&&!await ev("document.querySelector('#v').innerText.includes('1 mapped working set')&&document.querySelector('#v').innerText.includes('Incline Dumbbell Press')"))throw Error('Logged targeting count incorrect');
    if(mode==='recovery'&&await ev("document.body.innerText.includes('Estimated head recovery')"))throw Error('Head recovery shown');
    await ev("document.querySelector('[data-rx=back]').click()");await sleep(30);count++;
   }
  }
 }
 console.log('PASS browser head routes '+count+' across both modes');
 if(errors.length)throw Error('Runtime errors '+errors.join(','));
 ws.close();
}finally{edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1)});
