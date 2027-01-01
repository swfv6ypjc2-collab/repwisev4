const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'repwise-equipment-'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{
 const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/staging\/?/,'')||'index.html',f=path.resolve(root,p);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));
});
const sleep=n=>new Promise(r=>setTimeout(r,n));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const edge=cp.spawn(process.env.REPWISE_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true});
 let ws;
 try{
  let port;for(let i=0;i<100;i++){try{port=+fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0];break;}catch{}await sleep(200);}
  if(!port)throw Error('Edge unavailable');
  const pages=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map(),errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;};
  const click=async selector=>{assert.ok(await ev('!!document.querySelector('+JSON.stringify(selector)+')'),selector);await ev('document.querySelector('+JSON.stringify(selector)+').click()');await sleep(180);};
  await send('Runtime.enable');await send('Page.enable');await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:3,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(navigator,'standalone',{value:true,configurable:true})"});
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/staging/'});await sleep(1200);
  assert.ok(await ev("(()=>{const h=document.querySelector('.rx-compact-header h1'),r=h.getBoundingClientRect();return Math.abs(document.querySelector('.rx-brand').getBoundingClientRect().left+document.querySelector('.rx-brand').getBoundingClientRect().width/2-innerWidth/2)<2&&!!document.querySelector('.rw-home-mark')})()"),'centered name without logo');
  await ev("REPWISE_TOAST('Finish your workout before updating.')");await sleep(350);
  const notice=await ev("(()=>{const r=document.querySelector('.rw-glass-toast').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,top:r.top}})()");
  assert.ok(await ev("parseFloat(getComputedStyle(document.querySelector('.rw-glass-toast')).top)>=24"),'notice clears top');
  const touch=(type,y)=>send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:notice.x,y}]});
  await touch('touchStart',notice.y);await touch('touchMove',notice.y+55);await touch('touchEnd',0);await sleep(100);
  assert.ok(await ev("document.querySelector('.rw-glass-toast')?.style.getPropertyValue('--rw-toast-dy')==='0px'"),'downward swipe does not drag');
  await touch('touchStart',notice.y);await touch('touchMove',notice.y-55);await touch('touchEnd',0);await sleep(350);
  assert.ok(await ev("!document.querySelector('.rw-glass-toast')"),'upward swipe dismisses');
  assert.ok(await ev("(()=>{const n=document.querySelector('#n'),b=n.querySelector('button.on').getBoundingClientRect(),r=n.getBoundingClientRect();return b.left-r.left>=5})()"),'selected tab inset');
  await click('[data-a="settings"]');await click('[data-settings-route="appearance"]');
  const gap=await ev("(()=>{const s=document.querySelector('.rw-appearance').getBoundingClientRect(),t=document.querySelector('.rw-setting-row:has(.rw-appearance) .rw-setting-copy').getBoundingClientRect();return s.top-t.bottom})()");
  assert.ok(gap>=0&&gap<=16,'compact theme gap '+gap);
  await click('[data-rw="back"]');await click('[data-settings-route="profile"]');await click('[data-settings-route="equipment"]');
  assert.equal(await ev("document.querySelectorAll('[data-equipment]').length"),0);
  await click('[data-equipment-any]');await click('[data-equipment="Dumbbell"]');await click('[data-equipment="Cable"]');await click('[data-equipment-other]');
  await ev("(()=>{const t=document.querySelector('#rw-equipment-input');t.value='dumbbel';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  assert.ok(await ev("!document.querySelector('dialog')"),'No suggestions while typing');
  await click('[data-equipment-add]');
  assert.ok(await ev("document.querySelector('dialog h2').textContent.includes('Dumbbell')"),'Spelling suggestion');
  assert.ok(await ev("document.querySelector('dialog p').textContent.includes('already selected')"),'Duplicate selection');
  await ev("document.querySelector('dialog button:last-child').click()");
  await ev("(()=>{const t=document.querySelector('#rw-equipment-input');t.value='Leg press machine';t.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await click('[data-equipment-add]');
  await ev("Array.from(document.querySelectorAll('dialog button')).find(b=>b.textContent==='Add as custom').click()");
  assert.deepEqual(await ev("window.REPWISE_AUDIT.getData().trainingPreferences.equipment"),['Dumbbell','Cable']);
  assert.ok(await ev("window.RW_EQUIPMENT_PRIORITIZE([{n:'Curl',equipment:'Barbell'},{n:'Row',equipment:'Cable'}])[0].n==='Row'"));
  await click('[data-rw="back"]');await click('[data-settings-route="equipment"]');
  assert.ok(await ev("document.querySelector('[data-equipment-remove]').parentElement.textContent.includes('Leg press machine')"));
  await click('[data-equipment-remove]');
  assert.equal(await ev("document.querySelectorAll('[data-equipment][aria-pressed=true]').length"),2);
  assert.deepEqual(errors,[]);
  console.log('PASS mobile theme spacing, nav inset, equipment multi-select, custom text and prioritization');
 }finally{ws?.close();edge.kill();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
