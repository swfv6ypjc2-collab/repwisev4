/* REPWISE anatomy renderer — uses the supplied grouped-muscle GLB.
   The source meshes are preserved; smooth vertex normals, antialiased rendering,
   a subtle selected-mesh contour and pointer rotation improve presentation. */
(()=>{
'use strict';
const GLB_URL='repwise_grouped_muscles.glb';
const GROUPS=[
 ['SHOULDERS','shoulders','Shoulders'],['BICEPS','biceps','Biceps'],['TRICEPS','triceps','Triceps'],
 ['FOREARMS','forearms','Forearms'],['CHEST','chest','Chest'],['ABS','abs','Abs'],
 ['TRAPS','traps','Traps'],['LATS','lats','Lats'],['LOWER_BACK','lower_back','Lower Back'],
 ['QUADS','quads','Quads'],['HAMSTRINGS','hamstrings','Hamstrings'],['CALVES','calves','Calves'],
 ['BODY_REMAINDER','body_remainder','Other']
];
const RECOVERY_ID={shoulders:'front_delts',biceps:'biceps',triceps:'triceps',forearms:'forearms',chest:'chest',abs:'abs',traps:'traps',lats:'lats',lower_back:'lower_back',quads:'quads',hamstrings:'hamstrings',calves:'calves_back'};
const LABEL={shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',chest:'Chest',abs:'Abs',traps:'Traps',lats:'Lats',lower_back:'Lower Back',quads:'Quads',hamstrings:'Hamstrings',calves:'Calves',body_remainder:'Other'};
const BASE=[.34,.34,.38], READY=[.13,.77,.37], PARTIAL=[.96,.62,.04], REST=[.94,.27,.27], SELECTED=[.68,.48,1];
let model=null,loadPromise=null;
// The supplied model's anterior muscles have larger Z coordinates. The
// renderer maps +Z to the WebGL near plane, so the visible hit has max depth.
function isNearerDepth(candidate,current){return candidate>current;}
function settleYaw(value,threshold=.11){const step=Math.PI/2,nearest=Math.round(value/step)*step;if(Math.abs(nearest-value)>threshold)return value;return Object.is(nearest,-0)?0:nearest;}
function pickProjectedMesh(meshes,x,y,aspect,yaw){
 const c=Math.cos(yaw),s=Math.sin(yaw);let best=-Infinity,hit=null;
 const project=(m,i)=>{const k=i*3,px=m.positions[k],py=m.positions[k+1],pz=m.positions[k+2];return [(c*px+s*pz)*aspect,py,-s*px+c*pz];};
 for(const m of meshes){const ix=m.indices;for(let t=0;t<ix.length;t+=3){const a=project(m,ix[t]),b=project(m,ix[t+1]),d=project(m,ix[t+2]),den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(den)<1e-10)continue;const u=((b[1]-d[1])*(x-d[0])+(d[0]-b[0])*(y-d[1]))/den,v=((d[1]-a[1])*(x-d[0])+(a[0]-d[0])*(y-d[1]))/den;if(u<0||v<0||u+v>1)continue;const z=u*a[2]+v*b[2]+(1-u-v)*d[2];if(isNearerDepth(z,best)){best=z;hit=m.group;}}}
 return hit;
}
function parseGLB(buffer){
 const view=new DataView(buffer);if(view.getUint32(0,true)!==0x46546c67)throw Error('Not a glTF binary file');
 const version=view.getUint32(4,true),total=view.getUint32(8,true);if(version!==2||total>buffer.byteLength)throw Error('Unsupported or truncated GLB');
 let offset=12,json=null,bin=null;
 while(offset+8<=total){const len=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;if(offset+len>total)throw Error('Invalid GLB chunk length');if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset,len)).replace(/[\u0000\s]+$/,''));else if(type===0x004e4942)bin=new DataView(buffer,offset,len);offset+=len;}
 if(!json||!bin)throw Error('GLB is missing JSON or binary data');
 const readAccessor=(index)=>{const a=json.accessors[index],bv=json.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!components||!bytes)throw Error('Unsupported accessor');const stride=bv.byteStride||components*bytes,start=(bv.byteOffset||0)+(a.byteOffset||0),out=new (a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:a.componentType===5123?Uint16Array:Uint8Array)(a.count*components);for(let i=0;i<a.count;i++)for(let c=0;c<components;c++){const p=start+i*stride+c*bytes;out[i*components+c]=a.componentType===5126?bin.getFloat32(p,true):a.componentType===5125?bin.getUint32(p,true):a.componentType===5123?bin.getUint16(p,true):bin.getUint8(p);}return out;};
 const meshes=[];let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],totalTriangles=0;
 for(const mesh of json.meshes||[]){const primitive=mesh.primitives?.[0];if(!primitive||primitive.mode!==undefined&&primitive.mode!==4)continue;const raw=readAccessor(primitive.attributes.POSITION),indices=readAccessor(primitive.indices),positions=new Float32Array(raw.length);positions.set(raw);const normals=new Float32Array(positions.length);
  for(let i=0;i<indices.length;i+=3){const ia=indices[i]*3,ib=indices[i+1]*3,ic=indices[i+2]*3;const ax=positions[ib]-positions[ia],ay=positions[ib+1]-positions[ia+1],az=positions[ib+2]-positions[ia+2],bx=positions[ic]-positions[ia],by=positions[ic+1]-positions[ia+1],bz=positions[ic+2]-positions[ia+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const k of [ia,ib,ic]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}}
  for(let i=0;i<normals.length;i+=3){const l=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l;}
  const center=[0,0,0];for(let i=0;i<positions.length;i+=3){center[0]+=positions[i];center[1]+=positions[i+1];center[2]+=positions[i+2];for(let c=0;c<3;c++){min[c]=Math.min(min[c],positions[i+c]);max[c]=Math.max(max[c],positions[i+c]);}}for(let c=0;c<3;c++)center[c]/=positions.length/3;
  const name=mesh.name||'MUSCLE',group=GROUPS.find(x=>x[0]===name)?.[1]||name.toLowerCase();meshes.push({name,group,label:LABEL[group]||name,positions,normals,indices,center});totalTriangles+=indices.length/3;
 }
 if(!meshes.length)throw Error('The GLB contains no supported triangle meshes');
 return {meshes,min,max,totalTriangles,version:2};
}
async function getModel(){if(model)return model;if(!loadPromise)loadPromise=fetch(GLB_URL).then(r=>{if(!r.ok)throw Error(`GLB request failed (${r.status})`);return r.arrayBuffer();}).then(parseGLB).then(x=>(model=x,x));return loadPromise;}
function recoveryFor(group,data){const id=RECOVERY_ID[group];if(!id||!window.RX_RECOVERY_FOR_ANATOMY)return null;return window.RX_RECOVERY_FOR_ANATOMY(id,data);}
function statusColor(s){if(!s)return BASE;if(s.p>=85)return READY;if(s.p>=50)return PARTIAL;return REST;}
function createRenderer(el,data,meshData,worked,onSelect){
 const canvas=document.createElement('canvas');canvas.className='rw-anatomy-canvas';canvas.style.cssText='width:100%;height:clamp(310px,82vw,430px);max-height:430px;display:block;touch-action:pan-y;cursor:grab';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','Interactive 3D muscle model. Drag to rotate and tap a muscle group to view recovery.');
 const gl=canvas.getContext('webgl',{antialias:true,alpha:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(!gl)throw Error('WebGL is unavailable on this device');
const vs=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;uniform float uYaw;uniform float uAspect;uniform float uExpand;uniform vec3 uCenter;varying vec3 vNormal;varying vec3 vColor;void main(){vec3 p=aPosition;if(uExpand>0.0){p+=aNormal*uExpand;}float c=cos(uYaw),s=sin(uYaw);mat3 rot=mat3(c,0.0,-s,0.0,1.0,0.0,s,0.0,c);vec3 q=rot*p;vNormal=rot*aNormal;vColor=aColor;/* Front anatomy is +Z in the supplied GLB. Map it to near depth. */gl_Position=vec4(q.x*uAspect,q.y*1.0,-q.z*.42,1.0);}`;
 const fs=`precision mediump float;varying vec3 vNormal;varying vec3 vColor;uniform float uOutline;void main(){if(uOutline>0.5){gl_FragColor=vec4(.055,.035,.095,1.0);return;}vec3 n=normalize(vNormal);vec3 light=normalize(vec3(.35,.68,.72));float diffuse=max(dot(n,light),0.0);float fill=max(dot(n,normalize(vec3(-.6,.18,.5))),0.0);float rim=pow(1.0-max(dot(n,vec3(0.0,0.0,1.0)),0.0),2.2);float shade=.40+.52*diffuse+.12*fill;vec3 color=vColor*shade+vec3(.055,.035,.09)*rim;color=pow(max(color,vec3(0.0)),vec3(.94));gl_FragColor=vec4(color,1.0);}`;
 const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'Shader compile failed');return sh;};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Shader link failed');gl.useProgram(program);
 const loc={p:gl.getAttribLocation(program,'aPosition'),n:gl.getAttribLocation(program,'aNormal'),c:gl.getAttribLocation(program,'aColor'),yaw:gl.getUniformLocation(program,'uYaw'),aspect:gl.getUniformLocation(program,'uAspect'),expand:gl.getUniformLocation(program,'uExpand'),center:gl.getUniformLocation(program,'uCenter'),outline:gl.getUniformLocation(program,'uOutline')};
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.clearColor(.035,.035,.055,1);
 const gpu=meshData.meshes.map(m=>{const color=new Float32Array(m.positions.length);for(let i=0;i<color.length;i+=3)color.set(BASE,i);const make=(target,arr)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,arr,gl.STATIC_DRAW);return b;};return {...m,color,pb:make(gl.ARRAY_BUFFER,m.positions),nb:make(gl.ARRAY_BUFFER,m.normals),cb:make(gl.ARRAY_BUFFER,color),ib:make(gl.ELEMENT_ARRAY_BUFFER,m.indices),count:m.indices.length,indexType:m.indices instanceof Uint32Array?gl.UNSIGNED_INT:m.indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE};});
 const uintExt=gl.getExtension('OES_element_index_uint');if(gpu.some(m=>m.indexType===gl.UNSIGNED_INT)&&!uintExt)throw Error('This browser does not support the model index format');
 let yaw=0,targetYaw=0,selected=null,drag=null,dragged=false,raf=0,resizeObserver=null;
 const setAttr=(m)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.pb);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.nb);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.cb);gl.enableVertexAttribArray(loc.c);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);};
 function resize(){const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;} }
 function paintColors(){gpu.forEach(m=>{const s=recoveryFor(m.group,data),w=worked&&worked[RECOVERY_ID[m.group]==='front_delts'?'shoulders':m.group=='calves'?'calves':m.group],tone=worked?(w?BASE.map((v,i)=>v+(SELECTED[i]-v)*(.3+.7*w.ratio)):BASE):statusColor(s),color=new Float32Array(m.positions.length);for(let i=0;i<color.length;i+=3)color.set(selected===m.group?(worked?[.92,.86,1]:SELECTED):tone,i);m.color=color;gl.bindBuffer(gl.ARRAY_BUFFER,m.cb);gl.bufferData(gl.ARRAY_BUFFER,color,gl.DYNAMIC_DRAW);});}
 function draw(){resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform1f(loc.yaw,yaw);gl.uniform1f(loc.aspect,canvas.height/canvas.width*.96);gl.uniform1f(loc.outline,0);gl.uniform1f(loc.expand,0);
  gpu.forEach(m=>{setAttr(m);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0);});
  if(false){const m=null;if(m){setAttr(m);gl.uniform3fv(loc.center,m.center);gl.uniform1f(loc.expand,.0045);gl.uniform1f(loc.outline,1);gl.depthMask(false);gl.cullFace(gl.FRONT);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0);gl.cullFace(gl.BACK);gl.depthMask(true);gl.uniform1f(loc.expand,0);gl.uniform1f(loc.outline,0);}}
 }
 function animate(){const d=targetYaw-yaw;if(Math.abs(d)>.001){yaw+=d*.22;draw();raf=requestAnimationFrame(animate);}else{yaw=targetYaw;draw();raf=0;}}
 function setView(back){const b0=back?Math.PI:0;targetYaw=b0+Math.PI*2*Math.round((targetYaw-b0)/(Math.PI*2));if(raf)cancelAnimationFrame(raf);animate();const buttons=el.querySelectorAll('[data-anatomy-view]');buttons.forEach(b=>{const on=(b.dataset.anatomyView==='back')===back;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});}
 function pointHit(clientX,clientY){const rect=canvas.getBoundingClientRect(),x=(clientX-rect.left)/rect.width*2-1,y=1-(clientY-rect.top)/rect.height*2,aspect=canvas.height/canvas.width*.96;return pickProjectedMesh(gpu,x,y,aspect,yaw);}
 const info=document.createElement('div');info.className='muscle-detail';info.setAttribute('aria-live','polite');info.setAttribute('aria-atomic','true');
 function showInfo(){if(worked){const w=selected&&worked[selected];info.innerHTML='<p class="m">'+(selected?LABEL[selected]+': '+(w?w.sets+' '+w.name+' sets':'no sets')+' in the last 7 days':'Brighter purple means more sets. Drag to rotate, tap a muscle for details.')+'</p>';return;}if(!selected){info.innerHTML='<p class="m">Drag to rotate. Select a muscle group to inspect recovery. Green: recovered · amber: partial · red: needs recovery · grey: no data.</p>';return;}const m=gpu.find(x=>x.group===selected),s=m&&recoveryFor(m.group,data);if(!s){info.innerHTML=`<b>${LABEL[selected]||selected}</b><p class="m">No training data yet.</p>`;return;}const status=s.p>=85?'Recovered':s.p>=50?'Partially recovered':'Needs recovery';const rows=[['Status',status],['Estimated recovery',s.p>=85?`${s.p}% · ready`:`${s.p}% · about ${s.h}h remaining`],['Effective sets · 7 days',(+s.weeklySets||0).toFixed(1)],['Training stimulus',(+s.stimulus||0).toFixed(2)]];info.innerHTML=`<b>${LABEL[selected]||selected}</b>${rows.map(([a,b])=>`<div class="f m"><span>${a}</span><span>${b}</span></div>`).join('')}`;}
 function choose(x,y){selected=pointHit(x,y);paintColors();showInfo();draw();onSelect?.(selected);if(window.RX_HAPTIC)window.RX_HAPTIC(8);}
 canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,velocity:0};dragged=false;canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';});
 canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.last,dt=Math.max(1,e.timeStamp-drag.time);if(Math.abs(e.clientX-drag.x)>5)dragged=true;if(dragged){const step=dx*.009;targetYaw+=step;drag.velocity=drag.velocity*.62+(step/dt)*.38;if(!raf)animate();}drag.last=e.clientX;drag.time=e.timeStamp;});
 canvas.addEventListener('pointerup',e=>{if(drag&&!dragged)choose(e.clientX,e.clientY);else if(drag){targetYaw+=Math.max(-.45,Math.min(.45,drag.velocity*45));targetYaw=settleYaw(targetYaw);if(!raf)animate();}drag=null;canvas.style.cursor='grab';});canvas.addEventListener('pointercancel',()=>{drag=null;canvas.style.cursor='grab';});
 canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){targetYaw+=(e.key==='ArrowLeft'?.12:-.12);yaw=targetYaw;draw();e.preventDefault();}});
 el.innerHTML='<div class="seg" role="group" aria-label="Anatomy view"><button type="button" data-anatomy-view="front" class="on" aria-pressed="true">Front</button><button type="button" data-anatomy-view="back" aria-pressed="false">Back</button></div>';
 const turns=document.createElement('div');turns.className='rw-turns';turns.innerHTML='<button type="button" aria-label="Rotate left" data-turn="-1">↺ 90°</button><button type="button" data-turn="0">Reset</button><button type="button" aria-label="Rotate right" data-turn="1">↻ 90°</button>';
 turns.onclick=e=>{const b=e.target.closest('[data-turn]');if(!b)return;const k=+b.dataset.turn,T=Math.PI*2;if(k)targetYaw+=k*Math.PI/2;else{const back=el.querySelector('[data-anatomy-view="back"]').classList.contains('on')?Math.PI:0;targetYaw=back+T*Math.round((targetYaw-back)/T);}if(raf)cancelAnimationFrame(raf);animate();};
 el.append(canvas,turns,info);el.querySelectorAll('[data-anatomy-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.anatomyView==='back')));
 el.addEventListener('pointerup',e=>{if(e.target===canvas||e.target.closest('button'))return;selected=null;paintColors();showInfo();draw();onSelect?.(null);});
 paintColors();showInfo();draw();if(window.ResizeObserver){resizeObserver=new ResizeObserver(draw);resizeObserver.observe(el);}
 return {destroy(){if(raf)cancelAnimationFrame(raf);resizeObserver?.disconnect();gpu.forEach(m=>{gl.deleteBuffer(m.pb);gl.deleteBuffer(m.nb);gl.deleteBuffer(m.cb);gl.deleteBuffer(m.ib);});gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
const live=new Map();
window.A3D={mount(el,data,worked,onSelect){live.get(el.id)?.renderer?.destroy();const inst={el,renderer:null};live.set(el.id,inst);el.innerHTML='<p class="m">Loading 3D model…</p>';
getModel().then(mesh=>{if(!el.isConnected||live.get(el.id)!==inst)return;inst.renderer=createRenderer(el,data,mesh,worked,onSelect);
if(/\/staging(?:\/|$)/.test(window.location.pathname)){
 const badge=document.createElement('p');badge.className='m';badge.textContent='Staging anatomy · grouped model · SHA-256 88aaac79';el.append(badge);
}}).catch(err=>{el.innerHTML='<p class="m">The 3D model could not be shown: '+String(err.message||err)+'</p>';});}};
window.REPWISE_ANATOMY_AUDIT={getModel:()=>getModel().then(m=>({meshCount:m.meshes.length,triangleCount:m.totalTriangles,groups:m.meshes.map(x=>x.name),bounds:{min:m.min,max:m.max}})),isNearerDepth,settleYaw,pickProjectedMesh,parseGLB};
})();
