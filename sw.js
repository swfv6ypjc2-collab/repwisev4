importScripts('./release-notes.js');
const BUILD='v95';
const CACHE=`repwise-staging-${BUILD}`;
const ASSETS=['exercise-recognition.js','adaptive-recovery.js','adaptive-recovery.css','workout-editor.js','workout-editor.css','modal-scroll.js','modal-scroll.css','routine-builder.css','activity-chart.js','./','index.html','release-notes.js','product.css','history-calendar.js','history-calendar.css','segments.css','segments.js','disclosures.css','disclosures.js','data-backup.js','pwa-update.js','exercise-catalog.js','body.js','anatomy.js','anatomy/viewer.js','anatomy/model.glb','repwise_grouped_muscles.glb','extra.js','upgrade.js','week-tracker.js','week-tracker-ui.js','refinements.css','update-ui.css','mobile.css','glass.css','motion-settings.css','glass-settings.js','equipment.js','responsive-preview.html','mobile.js','glass.js','interactions.js','rest-overlay.js','viewport-diagnostics.js','activity-types.js','session-report.js','performance.js','head-targeting.js','enhancements.js','v17.js','manifest.json','repwise-logo.svg','icon-180.png','icon-192.png','icon-512.png'];

const APP_SCOPE=new URL(self.registration.scope);
const APP_PATHS=new Set(ASSETS.map(asset=>new URL(asset,APP_SCOPE).pathname));

async function reportInstallProgress(completed,total){
  try{
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    for(const client of clients){
      try{
        const url=new URL(client.url);
        if(url.origin===APP_SCOPE.origin&&url.pathname.startsWith(APP_SCOPE.pathname))
          client.postMessage({type:'REPWISE_UPDATE_PROGRESS',completed,total});
      }catch(error){}
    }
  }catch(error){}
}

async function fillBuildCache(cache){
  let next=0,completed=0,failure=null;
  await reportInstallProgress(0,ASSETS.length);
  async function download(){
    while(!failure&&next<ASSETS.length){
      const asset=ASSETS[next++];
      try{
        const request=new Request(new URL(asset,APP_SCOPE),{cache:'reload'});
        const response=await fetch(request);
        if(!response.ok)throw new Error('Could not cache '+asset);
        await cache.put(request,response);
        completed++;
        if(completed%4===0||completed===ASSETS.length)await reportInstallProgress(completed,ASSETS.length);
      }catch(error){failure=error;}
    }
  }
  await Promise.all(Array.from({length:Math.min(6,ASSETS.length)},()=>download()));
  if(failure)throw failure;
}

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const existed=(await caches.keys()).includes(CACHE);
  if(existed)throw new Error(`Build cache ${CACHE} already exists; increment BUILD before deploying another worker.`);
  try{const cache=await caches.open(CACHE);await fillBuildCache(cache);}
  catch(error){await caches.delete(CACHE);throw error;}
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('repwise-staging-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));

async function askClientToPrepare(client){
  return new Promise(resolve=>{
    const channel=new MessageChannel();let done=false;
    const finish=value=>{if(done)return;done=true;clearTimeout(timer);channel.port1.close();resolve(value)};
    const timer=setTimeout(()=>finish({safe:false,reason:'no response'}),1800);
    channel.port1.onmessage=event=>finish(event.data||{safe:false,reason:'empty response'});
    channel.port1.onmessageerror=()=>finish({safe:false,reason:'message error'});
    channel.port1.start?.();
    try{client.postMessage({type:'REPWISE_UPDATE_SAFETY_CHECK',build:BUILD},[channel.port2]);}
    catch(error){finish({safe:false,reason:'message failed'});}
  });
}

self.addEventListener('message',event=>{
  const type=event.data?.type,port=event.ports?.[0];
  if(type==='REPWISE_GET_BUILD'){port?.postMessage({build:BUILD});return;}
  if(type==='REPWISE_GET_RELEASE'){
    const channel=RepwiseReleases.channelForPath(APP_SCOPE.pathname);
    port?.postMessage({build:BUILD,channel,release:RepwiseReleases.find(channel,BUILD)});return;
  }
  if(type!=='REPWISE_ACTIVATE_UPDATE')return;
  event.waitUntil((async()=>{
    const openClients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(client=>{try{return new URL(client.url).origin===APP_SCOPE.origin&&new URL(client.url).pathname.startsWith(APP_SCOPE.pathname);}catch(error){return false;}});
    if(!openClients.length){port?.postMessage({ok:false,reason:'No open REPWISE page could confirm it is safe.'});return;}
    const checks=await Promise.all(openClients.map(askClientToPrepare));
    if(checks.some(check=>!check?.safe)){
      for(const client of openClients)client.postMessage({type:'REPWISE_CANCEL_UPDATE_HOLD'});
      port?.postMessage({ok:false,reason:'A REPWISE page has a workout or unsaved changes. Save or finish it, close older REPWISE tabs, then try again.'});
      return;
    }
    try{await self.skipWaiting();port?.postMessage({ok:true,build:BUILD});}
    catch(error){for(const client of openClients)client.postMessage({type:'REPWISE_CANCEL_UPDATE_HOLD'});port?.postMessage({ok:false,reason:'The new version could not be activated.'});}
  })());
});

self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url);if(url.origin!==APP_SCOPE.origin)return;
  const knownAsset=APP_PATHS.has(url.pathname);
  const appNavigation=request.mode==='navigate'&&(url.pathname===APP_SCOPE.pathname||url.pathname===new URL('index.html',APP_SCOPE).pathname);
  if(appNavigation||knownAsset){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      // Use the canonical scope URL: some hosts redirect index.html, and a redirected
      // cached response cannot satisfy a navigation request with redirect mode manual.
      const key=appNavigation?new URL('./',APP_SCOPE):request;
      const cached=await cache.match(key,{ignoreSearch:request.mode==='navigate'});
      if(cached)return cached;
      if(knownAsset||request.mode==='navigate')return Response.error();
      return fetch(request);
    })());
    return;
  }
  event.respondWith(fetch(request));
});
