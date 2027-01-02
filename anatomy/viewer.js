/* REPWISE anatomy renderer — uses the supplied grouped-muscle GLB.
   The source meshes are preserved; smooth vertex normals, antialiased rendering,
   a subtle selected-mesh contour and pointer rotation improve presentation. */
(()=>{
'use strict';
const GLB_URL='anatomy/model.glb';
const GROUPS=[
 ['SHOULDERS','shoulders','Shoulders'],['BICEPS','biceps','Biceps'],['TRICEPS','triceps','Triceps'],
 ['FOREARMS','forearms','Forearms'],['CHEST','chest','Chest'],['ABS','abs','Abs'],
 ['TRAPS','traps','Traps'],['LATS','lats','Lats'],['LOWER_BACK','lower_back','Lower Back'],
 ['QUADS','quads','Quads'],['HAMSTRINGS','hamstrings','Hamstrings'],['CALVES','calves','Calves'],
 ['CHEST_UPPER','chest_upper','Upper Chest'],
 ['CHEST_MID','chest_mid','Middle Chest'],
 ['CHEST_LOWER','chest_lower','Lower Chest'],
 ['DELT_ANTERIOR','delt_anterior','Front Deltoid'],
 ['DELT_LATERAL','delt_lateral','Side Deltoid'],
 ['DELT_POSTERIOR','delt_posterior','Rear Deltoid'],
 ['GLUTE_MAX','glute_max','Gluteus Maximus'],
 ['GLUTE_MED','glute_med','Gluteus Medius'],
 ['BICEPS_LONG','biceps_long','Biceps Long Head'],
 ['BICEPS_SHORT','biceps_short','Biceps Short Head'],
 ['TRICEPS_LONG','triceps_long','Triceps Long Head'],
 ['TRICEPS_LATERAL','triceps_lateral','Triceps Lateral Head'],
 ['TRICEPS_MEDIAL','triceps_medial','Triceps Medial Head'],
 ['RECTUS_FEMORIS','rectus_femoris','Rectus Femoris'],
 ['VASTUS_LATERALIS','vastus_lateralis','Vastus Lateralis'],
 ['VASTUS_MEDIALIS','vastus_medialis','Vastus Medialis'],
 ['BICEPS_FEMORIS','biceps_femoris','Biceps Femoris'],
 ['SEMITENDINOSUS','semitendinosus','Semitendinosus'],
 ['SEMIMEMBRANOSUS','semimembranosus','Semimembranosus'],
 ['GASTROCNEMIUS','gastrocnemius','Gastrocnemius'],
 ['SOLEUS','soleus','Soleus'],
 ['TRAPS_UPPER','traps_upper','Upper Trapezius'],
 ['TRAPS_MIDDLE','traps_middle','Middle Trapezius'],
 ['TRAPS_LOWER','traps_lower','Lower Trapezius'],
 ['TERES_MAJOR','teres_major','Teres Major'],
 ['INFRASPINATUS','infraspinatus','Infraspinatus'],
 ['OBLIQUES','obliques','Obliques'],
 ['BRACHIORADIALIS','brachioradialis','Brachioradialis'],
 ['FOREARM_FLEXORS','forearm_flexors','Forearm Flexors'],
 ['FOREARM_EXTENSORS','forearm_extensors','Forearm Extensors'],
 ['BODY_REMAINDER','body_remainder','Other']
];
const RECOVERY_ID={upper_back:'upper_back',obliques:'obliques',teres_major:'teres_major',infraspinatus:'infraspinatus',glutes:'glutes',shoulders:'front_delts',biceps:'biceps',triceps:'triceps',forearms:'forearms',chest:'chest',abs:'abs',traps:'traps',lats:'lats',lower_back:'lower_back',quads:'quads',hamstrings:'hamstrings',calves:'calves_back'};
const LABEL={shoulders:'Shoulders',biceps:'Biceps',triceps:'Triceps',forearms:'Forearms',chest:'Chest',abs:'Abs',traps:'Traps',lats:'Lats',lower_back:'Lower Back',quads:'Quads',hamstrings:'Hamstrings',calves:'Calves',body_remainder:'Other'};
const PARENT={brachioradialis:'forearms',forearm_flexors:'forearms',forearm_extensors:'forearms',traps_upper:'traps',traps_middle:'traps',traps_lower:'traps',rectus_femoris:'quads',vastus_lateralis:'quads',vastus_medialis:'quads',biceps_femoris:'hamstrings',semitendinosus:'hamstrings',semimembranosus:'hamstrings',gastrocnemius:'calves',soleus:'calves',biceps_long:'biceps',biceps_short:'biceps',triceps_long:'triceps',triceps_lateral:'triceps',triceps_medial:'triceps',chest_upper:'chest',chest_mid:'chest',chest_lower:'chest',delt_anterior:'shoulders',delt_lateral:'shoulders',delt_posterior:'shoulders',glute_max:'glutes',glute_med:'glutes'};
Object.assign(LABEL,{obliques:'Obliques',brachioradialis:'Brachioradialis',forearm_flexors:'Forearm Flexors',forearm_extensors:'Forearm Extensors',traps_upper:'Upper Trapezius',traps_middle:'Middle Trapezius',traps_lower:'Lower Trapezius',teres_major:'Teres Major',infraspinatus:'Infraspinatus',rectus_femoris:'Rectus Femoris',vastus_lateralis:'Vastus Lateralis',vastus_medialis:'Vastus Medialis',biceps_femoris:'Biceps Femoris',semitendinosus:'Semitendinosus',semimembranosus:'Semimembranosus',gastrocnemius:'Gastrocnemius',soleus:'Soleus',biceps_long:'Biceps Long Head',biceps_short:'Biceps Short Head',triceps_long:'Triceps Long Head',triceps_lateral:'Triceps Lateral Head',triceps_medial:'Triceps Medial Head',chest_upper:'Upper Chest',chest_mid:'Middle Chest',chest_lower:'Lower Chest',delt_anterior:'Front Deltoid',delt_lateral:'Side Deltoid',delt_posterior:'Rear Deltoid',glute_max:'Gluteus Maximus',glute_med:'Gluteus Medius'});
const GRAY=[.49,.49,.49], BASE=[.49,.49,.55], READY=[.13,.77,.37], PARTIAL=[.96,.62,.04], REST=[.94,.27,.27], SELECTED=[.68,.48,1];
LABEL.glutes='Glutes';LABEL.teres_major='Teres Major';
/* A selection is always a whole parent group; head IDs stay on the meshes for analytics. */
const groupOf=g=>g&&g!=='body_remainder'?PARENT[g]||g:null;
// A repeat is eligible only after a clean tap on the same selected group.
function tapIntent(selected,eligible,group,mode){
 return !group?'clear':mode==='trained'&&selected===group&&eligible===group?'open-'+mode:'select';
}
function gestureIsTap(dx,dy,elapsed,multiple){
 return !multiple&&Math.hypot(dx,dy)<=7&&elapsed<=700;
}
const headsOf=(meshes,id)=>meshes.filter(m=>groupOf(m.group)===id);
/* One camera: yaw and pitch turn the model around a 3D target, zoom is orthographic. */
const DEG=Math.PI/180;
function toView(p,yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),x=c*p[0]+s*p[2],z=-s*p[0]+c*p[2];return [x,cp*p[1]-sp*z,sp*p[1]+cp*z];}
function toModel(v,yaw,pitch){const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),y=cp*v[1]+sp*v[2],z=-sp*v[1]+cp*v[2];return [c*v[0]-s*z,y,s*v[0]+c*z];}
/* Arm muscles sit far apart, so the close-up takes one arm (the tapped side). */
const isPaired=parts=>parts.every(m=>{for(let i=0;i<m.positions.length;i+=3)if(Math.abs(m.positions[i])<=.18)return false;return true;});
function framing(parts,aspect,yaw,pitch,side,maxZoom){
 const only=isPaired(parts)?side:0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const m of parts){const p=m.positions;for(let i=0;i<p.length;i+=3){if(only&&p[i]*only<0)continue;const v=toView([p[i],p[i+1],p[i+2]],yaw,pitch);for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}}}
 const mid=lo.map((v,k)=>(v+hi[k])/2),zoom=Math.max(1,Math.min(maxZoom,.8/((hi[0]-lo[0])/2*aspect),.78/((hi[1]-lo[1])/2)));
 return {zoom,target:toModel(mid,yaw,pitch)};
}
// Preserve the complete body while biasing the camera toward the selected group.
function recoveryFraming(parts,bounds,aspect,yaw,pitch,side){
 const focus=framing(parts,aspect,yaw,pitch,side,1.12),corners=[];
 for(const x of [bounds.min[0],bounds.max[0]])for(const y of [bounds.min[1],bounds.max[1]])for(const z of [bounds.min[2],bounds.max[2]])corners.push(toView([x,y,z],yaw,pitch));
 const lo=[0,1,2].map(k=>Math.min(...corners.map(p=>p[k]))),hi=[0,1,2].map(k=>Math.max(...corners.map(p=>p[k])));
 const wanted=toView(focus.target,yaw,pitch),upper=wanted[1]>.15;
 const zoom=Math.max(1,Math.min(upper?1.4:1.12,1.96/((hi[0]-lo[0])*aspect),upper?1.4:1.96/(hi[1]-lo[1])));
 const lx=.98/(aspect*zoom),ly=.98/zoom;
 wanted[0]=Math.max(hi[0]-lx,Math.min(lo[0]+lx,wanted[0]));
 wanted[1]=upper?Math.max(hi[1]-ly,Math.min(hi[1]-.3,wanted[1])):Math.max(hi[1]-ly,Math.min(lo[1]+ly,wanted[1]));
 return {zoom,target:toModel(wanted,yaw,pitch)};
}
/* Turn away from straight-on towards the tapped side, so that side comes forward. */
const shotYaw=(face,side,turn)=>face-Math.sign(Math.cos(face)||1)*side*turn*DEG;
/* The one table of detailed groups. deep: listed in the panel, no surface drawn. shot: close-up in
   degrees; a negative turn looks from the inner side. */
const HEAD_DETAIL={
 chest:[
  {id:'chest_upper',short:'Upper',label:'Upper Chest (clavicular)',tint:[.68,.48,1],shot:{turn:20,tilt:14},note:'Starts on the collarbone. It helps raise the arm forward and across the body.'},
  {id:'chest_mid',short:'Middle',label:'Middle Chest',tint:[.36,.62,1],shot:{turn:20,tilt:2},note:'The middle sternocostal region helps bring the upper arm across the body.'},
  {id:'chest_lower',short:'Lower',label:'Lower Chest',tint:[.96,.5,.82],shot:{turn:20,tilt:-8},note:'The lower sternocostal region helps bring the upper arm down and across the body.'}],
 shoulders:[
  {id:'delt_anterior',short:'Anterior',tint:[.68,.48,1],shot:{turn:20,tilt:8},note:'The front of the shoulder. It raises the arm forward.'},
  {id:'delt_lateral',short:'Lateral',tint:[.36,.62,1],shot:{turn:68,tilt:10},note:'The side of the shoulder. It raises the arm out to the side.'},
  {id:'delt_posterior',short:'Posterior',tint:[.96,.5,.82],shot:{turn:28,tilt:8},note:'The back of the shoulder. It draws the arm backwards.'}],
 biceps:[
  {id:'biceps_long',short:'Long',tint:[.68,.48,1],shot:{turn:38,tilt:7},note:'The outer head of the biceps. It bends the elbow and turns the palm up.'},
  {id:'biceps_short',short:'Short',tint:[.36,.62,1],shot:{turn:-18,tilt:7},note:'The inner head of the biceps. It bends the elbow and turns the palm up.'}],
 triceps:[
  {id:'triceps_long',short:'Long',tint:[.68,.48,1],shot:{turn:-12,tilt:6},note:'Runs down the inner back of the arm. It crosses the shoulder as well as the elbow, so it is stretched most with the arm overhead.'},
  {id:'triceps_lateral',short:'Lateral',tint:[.36,.62,1],shot:{turn:48,tilt:8},note:'The outer side of the back of the arm. Its job is to straighten the elbow.'},
  {id:'triceps_medial',short:'Medial',tint:[.96,.5,.82],shot:{turn:-34,tilt:-6},note:'Lies largely under the other two and shows near the elbow. Its job is to straighten the elbow.'}],
 forearms:[
  {id:'brachioradialis',short:'Brachioradialis',tint:[.68,.48,1],shot:{turn:45,tilt:6},note:'Runs along the thumb side. It helps bend the elbow.'},
  {id:'forearm_flexors',short:'Flexors',tint:[.36,.62,1],shot:{turn:-20,tilt:6},note:'The palm side of the forearm. They bend the wrist and fingers.'},
  {id:'forearm_extensors',short:'Extensors',tint:[.96,.5,.82],shot:{turn:24,tilt:6},note:'The back of the forearm. They straighten the wrist and fingers.'}],
 traps:[
  {id:'traps_upper',short:'Upper',tint:[.68,.48,1],shot:{turn:14,tilt:22},note:'Runs from the neck to the shoulder. It lifts the shoulder blade.'},
  {id:'traps_middle',short:'Middle',tint:[.36,.62,1],shot:{turn:14,tilt:7},note:'Across the upper back. It draws the shoulder blades together.'},
  {id:'traps_lower',short:'Lower',tint:[.96,.5,.82],shot:{turn:14,tilt:4},note:'Runs down towards the mid back. It pulls the shoulder blade down.'}],
 quads:[
  {id:'rectus_femoris',short:'Rectus femoris',label:'Rectus Femoris',tint:[.68,.48,1],shot:{turn:12,tilt:7},note:'Down the front of the thigh. It straightens the knee and helps lift the hip.'},
  {id:'vastus_lateralis',short:'Lateralis',tint:[.36,.62,1],shot:{turn:40,tilt:7},note:'The outer thigh. It straightens the knee.'},
  {id:'vastus_medialis',short:'Medialis',tint:[.96,.5,.82],shot:{turn:-22,tilt:7},note:'The inner thigh above the knee. It straightens the knee.'},
  {id:'vastus_intermedius',short:'Intermedius',label:'Vastus Intermedius',deep:true,note:'Lies deep, under the rectus femoris, so it is listed but not drawn. It straightens the knee.'}],
 hamstrings:[
  {id:'biceps_femoris',short:'Biceps femoris',tint:[.68,.48,1],shot:{turn:32,tilt:7},note:'The outer back of the thigh. It bends the knee and helps extend the hip.'},
  {id:'semitendinosus',short:'Semitendinosus',tint:[.36,.62,1],shot:{turn:-14,tilt:7},note:'Inner back of the thigh. It bends the knee and helps extend the hip.'},
  {id:'semimembranosus',short:'Semimembranosus',tint:[.96,.5,.82],shot:{turn:-28,tilt:4},note:'Deeper on the inner back of the thigh. It bends the knee and helps extend the hip.'}],
 glutes:[
  {id:'glute_max',short:'Maximus',tint:[.68,.48,1],shot:{turn:18,tilt:7},note:'The largest buttock muscle. It drives the hip back and straightens it.'},
  {id:'glute_med',short:'Medius',tint:[.36,.62,1],shot:{turn:48,tilt:10},note:'On the upper side of the hip. It steadies the pelvis and moves the leg outwards.'},
  {id:'glute_min',short:'Minimus',label:'Gluteus Minimus',deep:true,note:'Lies under the gluteus medius, so it is listed but not drawn. It helps steady the pelvis.'}],
 calves:[
  {id:'gastrocnemius_medial',short:'Medial gastroc',label:'Gastrocnemius Medial Head',tint:[.68,.48,1],shot:{turn:-22,tilt:6},note:'The inner head of the calf. It points the foot and helps bend the knee.'},
  {id:'gastrocnemius_lateral',short:'Lateral gastroc',label:'Gastrocnemius Lateral Head',tint:[.36,.62,1],shot:{turn:34,tilt:6},note:'The outer head of the calf. It points the foot and helps bend the knee.'},
  {id:'soleus',short:'Soleus',tint:[.96,.5,.82],shot:{turn:26,tilt:2},note:'Lies under the gastrocnemius and shows low on the calf. It points the foot.'}]};
Object.values(HEAD_DETAIL).flat().forEach(h=>{if(h.label)LABEL[h.id]=h.label;});
/* Viewer-only head keys. Mesh names, mesh IDs and the GLB are untouched. */
const MERGED={};
const keyOf=m=>m.head||MERGED[m.group]||m.group;
// Home uses a closer-to-neutral arm pose. Apply the same continuous deformation
// to every mesh, including the body remainder, so shared boundaries stay joined.
function posePreview(m){
 const positions=new Float32Array(m.positions),normals=new Float32Array(m.normals);
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
 for(let i=0;i<positions.length;i+=3){
  const x=m.positions[i],y=m.positions[i+1],sign=x<0?-1:1,ax=Math.abs(x);
  const inner=.19+Math.max(0,Math.min(.20,(.50-y)*.32));
  const weight=smooth(inner-.025,inner+.06,ax)*(1-smooth(.51,.65,y));
  if(!weight)continue;
  const angle=-sign*10*DEG*weight,c=Math.cos(angle),s=Math.sin(angle),dx=x-sign*.255,dy=y-.51;
  positions[i]=sign*.255+c*dx-s*dy;positions[i+1]=.51+s*dx+c*dy;
  const nx=normals[i],ny=normals[i+1];normals[i]=c*nx-s*ny;normals[i+1]=s*nx+c*ny;
 }
 return {...m,positions,normals};
}
/* The calf is one mesh: split a copy of its triangles down the middle of each calf. */
function splitCalf(m){
 if(m.group!=='gastrocnemius')return [m];
 const P=m.positions,ix=m.indices,par=Array.from({length:P.length/3},(_,i)=>i);
 const find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;};
 for(let t=0;t<ix.length;t+=3){par[find(ix[t+1])]=find(ix[t]);par[find(ix[t+2])]=find(ix[t]);}
 const sum=new Map();for(let t=0;t<ix.length;t+=3){const r=find(ix[t]),s=sum.get(r)||[0,0,0];s[0]+=Math.abs(P[ix[t]*3]);s[1]++;s[2]=Math.sign(P[ix[t]*3]);sum.set(r,s);}
 const medial=new Set([1,-1].map(leg=>[...sum].filter(e=>e[1][2]===leg).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1])[0]?.[0]));
 return ['medial','lateral'].map(side=>{const map=new Map(),pos=[],nor=[],idx=[];
  for(let t=0;t<ix.length;t+=3){if(medial.has(find(ix[t]))!==(side==='medial'))continue;
   for(const i of [ix[t],ix[t+1],ix[t+2]]){if(!map.has(i)){map.set(i,map.size);for(let k=0;k<3;k++){pos.push(P[i*3+k]);nor.push(m.normals[i*3+k]);}}idx.push(map.get(i));}}
  return {...m,head:'gastrocnemius_'+side,positions:new Float32Array(pos),normals:new Float32Array(nor),indices:new m.indices.constructor(idx)};});
}
/* Which way the camera should face: front muscles 0, back muscles PI, side-facing ones keep the current side. */
function facingYaw(meshes,id,current){
 let z=0,n=0;for(const m of headsOf(meshes,id))for(let i=2;i<m.normals.length;i+=3){z+=m.normals[i];n++;}
 const T=Math.PI*2,mean=z/(n||1),face=Math.abs(mean)<.25?(Math.cos(current)>=0?0:Math.PI):mean<0?Math.PI:0;
 return face+T*Math.round((current-face)/T);
}
let model=null,loadPromise=null;
// The supplied model's anterior muscles have larger Z coordinates. The
// renderer maps +Z to the WebGL near plane, so the visible hit has max depth.
function isNearerDepth(candidate,current){return candidate>current;}
function settleYaw(value,threshold=.11){const step=Math.PI/2,nearest=Math.round(value/step)*step;if(Math.abs(nearest-value)>threshold)return value;return Object.is(nearest,-0)?0:nearest;}
/* Tap-only rules: bony spots that a region paints over but that are not muscle. Geometry is unchanged.
   Coordinates are model space, mirrored left/right (ax = |x|). */
function isBone(group,p){
 const ax=Math.abs(p[0]);
 if(group.startsWith('chest'))return ax<.012; /* breastbone */
 if(group==='gastrocnemius')return p[2]<0&&((ax-.157)/.042)**2+((p[1]+.495)/.027)**2<1; /* hollow at the back of the knee */
 if(group.startsWith('forearm'))return Math.hypot(ax-.37,p[1]-.285,p[2]+.092)<.025; /* point of the elbow */
 return false;
}
function pickHit(meshes,x,y,aspect,yaw,pitch=0,target=[0,0,0]){
 const c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);let best=-Infinity,hit=null,head=null,point=null;
 const project=(m,i)=>{const k=i*3,px=m.positions[k]-target[0],py=m.positions[k+1]-target[1],pz=m.positions[k+2]-target[2],vx=c*px+s*pz,vz=-s*px+c*pz;return [vx*aspect,cp*py-sp*vz,sp*py+cp*vz];};
 for(const m of meshes){const ix=m.indices;for(let t=0;t<ix.length;t+=3){const a=project(m,ix[t]),b=project(m,ix[t+1]),d=project(m,ix[t+2]),den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1]);if(Math.abs(den)<1e-10)continue;const u=((b[1]-d[1])*(x-d[0])+(d[0]-b[0])*(y-d[1]))/den,v=((d[1]-a[1])*(x-d[0])+(a[0]-d[0])*(y-d[1]))/den;if(u<0||v<0||u+v>1)continue;const z=u*a[2]+v*b[2]+(1-u-v)*d[2];if(isNearerDepth(z,best)){best=z;hit=m.group;head=keyOf(m);const q=m.positions;point=[0,1,2].map(k=>u*q[ix[t]*3+k]+v*q[ix[t+1]*3+k]+(1-u-v)*q[ix[t+2]*3+k]);}}}
 return {group:hit,head,point,bone:!!hit&&isBone(hit,point)};
}
// The non-muscle remainder still hides what is behind it, but is never selectable.
function pickProjectedMesh(meshes,x,y,aspect,yaw,pitch,target){const h=pickHit(meshes,x,y,aspect,yaw,pitch,target);return h.bone||h.group==='body_remainder'?null:h.group;}
function parseGLB(buffer){
 const view=new DataView(buffer);if(view.getUint32(0,true)!==0x46546c67)throw Error('Not a glTF binary file');
 const version=view.getUint32(4,true),total=view.getUint32(8,true);if(version!==2||total>buffer.byteLength)throw Error('Unsupported or truncated GLB');
 let offset=12,json=null,bin=null;
 while(offset+8<=total){const len=view.getUint32(offset,true),type=view.getUint32(offset+4,true);offset+=8;if(offset+len>total)throw Error('Invalid GLB chunk length');if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset,len)).replace(/[\u0000\s]+$/,''));else if(type===0x004e4942)bin=new DataView(buffer,offset,len);offset+=len;}
 if(!json||!bin)throw Error('GLB is missing JSON or binary data');
 const readAccessor=(index)=>{const a=json.accessors[index],bv=json.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],bytes={5121:1,5123:2,5125:4,5126:4}[a.componentType];if(!components||!bytes)throw Error('Unsupported accessor');const stride=bv.byteStride||components*bytes,start=(bv.byteOffset||0)+(a.byteOffset||0),out=new (a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:a.componentType===5123?Uint16Array:Uint8Array)(a.count*components);for(let i=0;i<a.count;i++)for(let c=0;c<components;c++){const p=start+i*stride+c*bytes;out[i*components+c]=a.componentType===5126?bin.getFloat32(p,true):a.componentType===5125?bin.getUint32(p,true):a.componentType===5123?bin.getUint16(p,true):bin.getUint8(p);}return out;};
 const meshes=[];let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],totalTriangles=0;
 for(const mesh of json.meshes||[]){const primitive=mesh.primitives?.[0];if(!primitive||primitive.mode!==undefined&&primitive.mode!==4)continue;const raw=readAccessor(primitive.attributes.POSITION),indices=readAccessor(primitive.indices),positions=new Float32Array(raw.length);positions.set(raw);const normals=new Float32Array(positions.length);const baked=primitive.attributes.NORMAL;
  if(baked!==undefined)normals.set(readAccessor(baked));else{for(let i=0;i<indices.length;i+=3){const ia=indices[i]*3,ib=indices[i+1]*3,ic=indices[i+2]*3;const ax=positions[ib]-positions[ia],ay=positions[ib+1]-positions[ia+1],az=positions[ib+2]-positions[ia+2],bx=positions[ic]-positions[ia],by=positions[ic+1]-positions[ia+1],bz=positions[ic+2]-positions[ia+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const k of [ia,ib,ic]){normals[k]+=nx;normals[k+1]+=ny;normals[k+2]+=nz;}}
  for(let i=0;i<normals.length;i+=3){const l=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;normals[i]/=l;normals[i+1]/=l;normals[i+2]/=l;}}
  const center=[0,0,0];for(let i=0;i<positions.length;i+=3){center[0]+=positions[i];center[1]+=positions[i+1];center[2]+=positions[i+2];for(let c=0;c<3;c++){min[c]=Math.min(min[c],positions[i+c]);max[c]=Math.max(max[c],positions[i+c]);}}for(let c=0;c<3;c++)center[c]/=positions.length/3;
  const name=mesh.name||'MUSCLE',group=GROUPS.find(x=>x[0]===name)?.[1]||name.toLowerCase();meshes.push({name,group,label:LABEL[group]||name,positions,normals,indices,center});totalTriangles+=indices.length/3;
 }
 if(!meshes.length)throw Error('The GLB contains no supported triangle meshes');
 return {meshes,min,max,totalTriangles,version:2};
}
async function getModel(){if(model)return model;if(!loadPromise)loadPromise=fetch(GLB_URL).then(r=>{if(!r.ok)throw Error(`GLB request failed (${r.status})`);return r.arrayBuffer();}).then(parseGLB).then(x=>(model=x,x)).catch(error=>{loadPromise=null;throw error;});return loadPromise;}
function recoveryFor(group,data){const id=RECOVERY_ID[group];if(!id||!window.RX_RECOVERY_FOR_ANATOMY)return null;return window.RX_RECOVERY_FOR_ANATOMY(id,data);}
function statusColor(s){if(!s)return GRAY;if(s.p>=85)return READY;if(s.p>=50)return PARTIAL;return REST;}
// Selection must not replace a recovery status with a head-specific tint.
function meshTone(recovery,selected,group,statusTone,highlight){return !recovery&&selected&&selected===group?highlight():statusTone;}
function createRenderer(el,data,meshData,worked,onSelect,insights=null){
 const home=el.classList.contains('rw-home-anatomy');
 const canvas=document.createElement('canvas');canvas.className='rw-anatomy-canvas';canvas.style.cssText='width:100%;height:clamp(310px,82vw,430px);max-height:430px;display:block;touch-action:pan-y pinch-zoom;cursor:grab';canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','Interactive 3D muscle model. Drag to rotate and tap a muscle group to view recovery.');
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'default'});if(!gl)throw Error('WebGL is unavailable on this device');
 const onContextLost=e=>{e.preventDefault();if(raf)cancelAnimationFrame(raf);if(inputFrame)cancelAnimationFrame(inputFrame);renderFallback(el,onSelect,worked);};
 canvas.addEventListener('webglcontextlost',onContextLost);
const vs=`attribute vec3 aPosition;attribute vec3 aNormal;attribute vec3 aColor;uniform mat3 uRot;uniform vec3 uTarget;uniform float uAspect;uniform float uZoom;varying vec3 vNormal;varying vec3 vColor;void main(){vec3 q=uRot*(aPosition-uTarget);vNormal=uRot*aNormal;vColor=aColor;/* Front anatomy is +Z in the supplied GLB. Map it to near depth. */gl_Position=vec4(q.x*uAspect*uZoom,q.y*uZoom,-q.z*.42,1.0);}`;
const fs=`precision mediump float;uniform float uPreview;varying vec3 vNormal;varying vec3 vColor;void main(){vec3 n=normalize(vNormal);vec3 light=normalize(vec3(.35,.68,.72));float diffuse=max(dot(n,light),0.0);float fill=max(dot(n,normalize(vec3(-.6,.18,.5))),0.0);float rim=pow(1.0-max(dot(n,vec3(0.0,0.0,1.0)),0.0),2.2);float shade=.55+.38*diffuse+.10*fill;vec3 color=vColor*shade+vec3(.035,.025,.055)*rim;if(uPreview>.5){float spec=pow(max(dot(n,normalize(light+vec3(0.,0.,1.))),0.),18.);color=vColor*(.43+.51*diffuse+.09*fill)+vec3(.075)*spec+vec3(.025,.018,.04)*rim;}color=pow(max(color,vec3(0.0)),vec3(.94));gl_FragColor=vec4(color,1.0);}`;
 const compile=(type,source)=>{const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh)||'Shader compile failed');return sh;};
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Shader link failed');gl.useProgram(program);
 const loc={p:gl.getAttribLocation(program,'aPosition'),n:gl.getAttribLocation(program,'aNormal'),c:gl.getAttribLocation(program,'aColor'),rot:gl.getUniformLocation(program,'uRot'),target:gl.getUniformLocation(program,'uTarget'),aspect:gl.getUniformLocation(program,'uAspect'),zoom:gl.getUniformLocation(program,'uZoom'),preview:gl.getUniformLocation(program,'uPreview')};
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.clearColor(0,0,0,0);
 /* Every view uses the same camera and head interaction behavior. */
 let detail=insights?insights.mode==="trained":true;
 const displayGroup=g=>{const id=groupOf(g);return insights?.allowedGroups?.includes('upper_back')&&!insights.allowedGroups.includes(id)&&['traps','infraspinatus'].includes(id)?'upper_back':id;};
 const headsOf=(meshes,id)=>meshes.filter(m=>displayGroup(m.group)===id);
 const headsFor=id=>detail?(id==='upper_back'?HEAD_DETAIL.traps:HEAD_DETAIL[id]):undefined;
 const gpu=meshData.meshes.flatMap(splitCalf).map(source=>{const m=insights?.mode==='preview'?posePreview(source):source,color=new Float32Array(m.positions.length);for(let i=0;i<color.length;i+=3)color.set(BASE,i);const make=(target,arr)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,arr,gl.STATIC_DRAW);return b;};return {...m,color,pb:make(gl.ARRAY_BUFFER,m.positions),nb:make(gl.ARRAY_BUFFER,m.normals),cb:make(gl.ARRAY_BUFFER,color),ib:make(gl.ELEMENT_ARRAY_BUFFER,m.indices),count:m.indices.length,indexType:m.indices instanceof Uint32Array?gl.UNSIGNED_INT:m.indices instanceof Uint16Array?gl.UNSIGNED_SHORT:gl.UNSIGNED_BYTE};});
 const uintExt=gl.getExtension('OES_element_index_uint');if(gpu.some(m=>m.indexType===gl.UNSIGNED_INT)&&!uintExt)throw Error('This browser does not support the model index format');
 const preview=insights?.mode==='preview',previewZoom=1.66,previewY=.355,view={yaw:0,pitch:0,zoom:preview?previewZoom:1,tx:0,ty:preview?previewY:0,tz:0},tweens={};
 let targetYaw=0,selected=null,repeatGroup=null,head=null,side=1,drag=null,dragged=false,raf=0,inputFrame=0,resizeObserver=null,resetButton=null;
 const setAttr=(m)=>{gl.bindBuffer(gl.ARRAY_BUFFER,m.pb);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.nb);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,m.cb);gl.enableVertexAttribArray(loc.c);gl.vertexAttribPointer(loc.c,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);};
 let sizeDirty=true;
 function resize(){if(!sizeDirty)return;sizeDirty=false;const dpr=Math.min(2,window.devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;} }
 /* Detailed groups tint each head; a focused head stays bright and its neighbours dim. */
 const matchesHead=g=>head===g;
 const allowed=g=>!insights?.allowedGroups||insights.allowedGroups.includes(g);
 function lit(g){if(insights?.allowedHeads){const permitted=insights.allowedHeads[selected]||[];if(!permitted.length)return SELECTED;if(!permitted.includes(g))return BASE;}const heads=headsFor(selected);if(!heads)return worked?[.92,.86,1]:SELECTED;const h=heads.find(x=>x.id===g);const tint=h?.tint||SELECTED;return head&&!matchesHead(g)?tint.map((v,i)=>BASE[i]+(v-BASE[i])*.28):tint;}
 const tones=new Map();
 function paintColors(){gpu.forEach(m=>{const group=displayGroup(m.group)||m.group;if(!tones.has(group)){const state=recoveryFor(group,data),w=worked&&worked[group];tones.set(group,insights?.sessionRoles?(w?(w.role==='primary'?[.51,.26,.82]:[.76,.62,.98]):BASE):worked?(w?BASE.map((v,i)=>v+(SELECTED[i]-v)*(.3+.7*w.ratio)):BASE):statusColor(state));}
  /* Recovery is always painted by parent group, including selected heads. Selection uses framing and the information panel. */
  const tone=meshTone(!worked||!!insights?.sessionRoles,selected,displayGroup(m.group),tones.get(group),()=>lit(keyOf(m))),key=tone.join(',');
  if(m.toneKey===key)return;m.toneKey=key;
  for(let i=0;i<m.color.length;i+=3)m.color.set(tone,i);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.cb);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.color);
 });}
 const aspectNow=()=>canvas.height/canvas.width*.96;
 function draw(){if(resetButton){const changed=Math.abs(Math.sin(view.yaw/2))>.012||Math.abs(view.pitch)>.012||Math.abs(view.zoom-(preview?previewZoom:1))>.012;if(resetButton.hidden===changed)resetButton.hidden=!changed;}resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
  const c=Math.cos(view.yaw),n=Math.sin(view.yaw),cp=Math.cos(view.pitch),sp=Math.sin(view.pitch);
  /* column-major pitch * yaw */
  gl.uniformMatrix3fv(loc.rot,false,[c,sp*n,-cp*n,0,cp,sp,n,-sp*c,cp*c]);gl.uniform3f(loc.target,view.tx,view.ty,view.tz);gl.uniform1f(loc.aspect,aspectNow());gl.uniform1f(loc.zoom,view.zoom);gl.uniform1f(loc.preview,preview?1:0);
  // Keep the complete surface opaque. Scope selection separately in pointHit.
  gpu.forEach(m=>{setAttr(m);gl.drawElements(gl.TRIANGLES,m.count,m.indexType,0);});
 }
 /* Timed, eased moves. Each property tweens on its own, so dragging can take over the turn mid-flight. */
 const still=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,easeOut=t=>1-Math.pow(1-t,3);
 function move(goal,ms,ease=easeInOut){const t0=performance.now(),travel='tx' in goal?Math.hypot(goal.tx-view.tx,goal.ty-view.ty,goal.tz-view.tz):0,lift=view.zoom>1.5&&goal.zoom>1.5&&travel>.25?Math.min(1.2,travel*1.4):0;for(const [key,to] of Object.entries(goal)){if(Math.abs(view[key]-to)<.0001){delete tweens[key];continue;}tweens[key]={from:view[key],to,t0,ms:still()?0:ms,ease,lift:key==='zoom'?lift:0};}if(!raf)tick();}
 let pendingSelection=null;
 function tick(){const now=performance.now();let live=false;
  for(const [key,w] of Object.entries(tweens)){const t=w.ms?Math.min(1,(now-w.t0)/w.ms):1,k=w.ease(t);
   view[key]=key==='zoom'?Math.max(1,w.from*Math.pow(w.to/w.from,k)/(1+w.lift*Math.sin(Math.PI*k))):w.from+(w.to-w.from)*k;
   if(t<1)live=true;else{view[key]=w.to;delete tweens[key];}}
  draw();raf=live?requestAnimationFrame(tick):0;
  if(!live&&pendingSelection){const id=pendingSelection.id;pendingSelection=null;insights?.onSettled?.(id);}}
 /* Where the camera should end up for the current selection. */
 function shot(){
  if(!selected)return {yaw:targetYaw,pitch:0,zoom:preview?previewZoom:1,tx:0,ty:preview?previewY:0,tz:0};
  const parts=selected==='upper_back'&&insights?.mode==='recovery'?gpu.filter(m=>['traps','infraspinatus'].includes(displayGroup(m.group))):headsOf(gpu,selected),own=head?parts.filter(m=>matchesHead(keyOf(m))):[],focus=own.length?own:parts;
  if(!focus.length)return {yaw:targetYaw,pitch:0,zoom:1,tx:0,ty:0,tz:0};
  // Group framing and timing from the original 3281947 anatomy viewer.
  const spec=own.length?(headsFor(selected)?.find(x=>x.id===head)?.shot||{turn:14,tilt:7}):{turn:isPaired(parts)?24:14,tilt:7};
  const yaw=shotYaw(facingYaw(own.length&&selected!=='triceps'?own:gpu,selected,targetYaw),side,spec.turn),pitch=spec.tilt*DEG;
  const f=framing(focus,aspectNow(),yaw,pitch,side,own.length?3.5:2.7);
  return {yaw,pitch,zoom:f.zoom,tx:f.target[0],ty:f.target[1],tz:f.target[2]};
 }
 function go(ms=950){const goal=shot();targetYaw=goal.yaw;move(goal,ms);}
 function markView(back){el.querySelectorAll('[data-anatomy-view]').forEach(b=>{const on=(b.dataset.anatomyView==='back')===back;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});}
 function select(id){if(id&&!allowed(id))return;repeatGroup=null;if(!id&&selected){const face=Math.round(targetYaw/Math.PI)*Math.PI;if(Math.abs(targetYaw-face)<.9)targetYaw=face;}selected=id;head=null;if(id)targetYaw=facingYaw(gpu,id==='upper_back'?'traps':id,targetYaw);if(musclePicker){musclePicker.value=id||'';pickerList.querySelectorAll('button').forEach(b=>{const active=b.dataset.group===id;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));});}paintColors();showInfo();pendingSelection={id};onSelect?.(id);go();if(id)markView(Math.cos(targetYaw)<0);}
 function focusHead(id){if(id&&(!headsFor(selected)?.some(h=>h.id===id)||(insights?.allowedHeads&&!insights.allowedHeads[selected]?.includes(id))))return;repeatGroup=null;head=id;insights?.onHead?.(id);paintColors();showInfo();go(800);markView(Math.cos(targetYaw)<0);}
 function setView(back){const b0=back?Math.PI:0;targetYaw=b0+Math.PI*2*Math.round((targetYaw-b0)/(Math.PI*2));markView(back);select(null);}
 function pointHit(clientX,clientY){const rect=canvas.getBoundingClientRect(),x=(clientX-rect.left)/rect.width*2-1,y=1-(clientY-rect.top)/rect.height*2;return pickHit(gpu.filter(m=>allowed(displayGroup(m.group))||m.group==='body_remainder'),x/view.zoom,y/view.zoom,aspectNow(),view.yaw,view.pitch,[view.tx,view.ty,view.tz]);}
 const info=document.createElement('div');info.className='muscle-detail';info.setAttribute('aria-live','polite');info.setAttribute('aria-atomic','true');
 function openMuscle(group){
  if(!group)return;
  repeatGroup=null;
  if(insights){insights.onOpen?.(group);return;}
  el.dispatchEvent(new CustomEvent('repwise-muscle-repeat',{bubbles:true,detail:{group,mode:worked?'trained':'recovery'}}));
 }
 function showInfo(){
  if(home||el.classList.contains('rw-recovery-view')){info.hidden=true;return;}
  if(insights){info.hidden=true;return;}
  showSummary();if(worked&&headsFor(selected))showHeads();
  if(selected){const button=document.createElement('button');button.type='button';button.className='rw-secondary-action';button.textContent='Open '+(worked?'training':'recovery')+' details';button.addEventListener('click',()=>openMuscle(selected));info.append(button);}
 }
 function showSummary(){if(worked){const w=selected&&worked[selected];info.innerHTML='<p class="m">'+(selected?LABEL[selected]+': '+(w?w.sets+' weighted sets':'no mapped sets')+' in this period':'Brighter purple means greater estimated contribution. Drag to rotate, tap a muscle for details.')+'</p>';return;}if(!selected){info.innerHTML='<p class="m">Drag to rotate. Select a muscle group to inspect recovery. Green: recovered · amber: partial · red: needs recovery · grey: no data.</p>';return;}const s=recoveryFor(selected,data);if(!s){info.innerHTML=`<b>${LABEL[selected]||selected}</b><p class="m">No training data yet.</p>`;return;}const status=s.p>=85?'Recovered':s.p>=50?'Partially recovered':'Needs recovery';const rows=[['Status',status],['Estimated recovery',s.p>=85?`${s.p}% · ready`:`${s.p}% · about ${s.h}h remaining`],['Effective sets · 7 days',(+s.weeklySets||0).toFixed(1)],['Training stimulus',(+s.stimulus||0).toFixed(2)]];info.innerHTML=`<b>${LABEL[selected]||selected}</b>${rows.map(([a,b])=>`<div class="f m"><span>${a}</span><span>${b}</span></div>`).join('')}`;}
 function showHeads(){
  const heads=headsFor(selected),h=heads.find(x=>x.id===head),css=t=>`rgb(${t.map(v=>Math.round(v*255)).join(',')})`;
  const chip=(id,text,tint)=>{const color=!worked?statusColor(recoveryFor(selected,data)):tint;return `<button type="button" data-head="${id}" aria-pressed="${(head||'')===id}" class="${(head||'')===id?'on':''}">${tint?`<i style="background:${css(color)}"></i>`:''}${text}</button>`;};
  let body='<p class="m">Choose a section here, or tap it on the model.</p>';
  if(h)body='<b>'+LABEL[h.id]+'</b><p class="m">'+h.note+'</p><p class="m">Open muscle details to explore sections and exercise targeting.</p>';
  info.insertAdjacentHTML('afterbegin',`<div class="rw-heads"><div class="rw-head-chips" role="group" aria-label="${LABEL[selected]} heads">${chip('','All heads')}${heads.map(x=>chip(x.id,x.short,x.tint)).join('')}</div>${body}</div>${head?'':`<p class="m">Whole ${LABEL[selected].toLowerCase()}:</p>`}`);
  if(head)while(info.children.length>1)info.lastElementChild.remove(); /* no group figures beside a head */

 }
 info.addEventListener('click',e=>{const b=e.target.closest('[data-head]');if(!b)return;const id=b.dataset.head;focusHead(id||null);info.querySelector(`[data-head="${id}"]`)?.focus({preventScroll:true});});
 function choose(x,y){
  const h=pointHit(x,y),g=h.bone?null:displayGroup(h.group);if(g&&!allowed(g))return;const intent=tapIntent(selected,repeatGroup,g,worked?'trained':'recovery');
  if(intent.startsWith('open-')){
   openMuscle(g);return;
  }
  if(g)side=h.point[0]<0?-1:1;
  select(g);repeatGroup=g;
  if(window.RX_HAPTIC)window.RX_HAPTIC(8);
 }
 const pointers=new Set(),points=new Map();let pinch=null;
 canvas.style.touchAction='pan-y';
 function queueDraw(){if(!raf&&!inputFrame)inputFrame=requestAnimationFrame(()=>{inputFrame=0;if(!raf)draw();});}
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse')e.preventDefault();
  pointers.add(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointers.size>1){const [a,b]=[...points.values()];pinch={distance:Math.hypot(a[0]-b[0],a[1]-b[1])||1,zoom:view.zoom,y:(a[1]+b[1])/2};canvas.setPointerCapture?.(e.pointerId);drag=null;repeatGroup=null;dragged=true;return;}
  if(e.button!==0&&e.pointerType==='mouse')return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,start:e.timeStamp,velocity:0};
  dragged=false;canvas.setPointerCapture?.(e.pointerId);canvas.style.cursor='grabbing';
 });
 canvas.addEventListener('pointermove',e=>{
  if(points.has(e.pointerId))points.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&points.size>=2){const [a,b]=[...points.values()],distance=Math.hypot(a[0]-b[0],a[1]-b[1])||1,y=(a[1]+b[1])/2;delete tweens.zoom;delete tweens.pitch;view.zoom=Math.max(1,Math.min(5,pinch.zoom*distance/pinch.distance));view.pitch=Math.max(-1,Math.min(1,view.pitch+(y-pinch.y)*.006));pinch.y=y;queueDraw();return;}
  if(!drag||drag.id!==e.pointerId)return;
  if(e.pointerType==='touch'&&!dragged){const dx=Math.abs(e.clientX-drag.x),dy=Math.abs(e.clientY-drag.y);if(dy>8&&dy>dx){drag=null;return;}if(dx<8||dx<dy)return;}
  const dx=e.clientX-drag.last,dt=Math.max(1,e.timeStamp-drag.time);
  if(!dragged&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4){dragged=true;repeatGroup=null;drag.last=drag.x;}
  if(dragged){const step=(e.clientX-drag.last)*.009;delete tweens.yaw;view.yaw+=step;targetYaw=view.yaw;drag.velocity=drag.velocity*.62+(step/dt)*.38;queueDraw();}
  drag.last=e.clientX;drag.time=e.timeStamp;
 });
 canvas.addEventListener('pointerup',e=>{
  const multiple=pointers.size>1;pointers.delete(e.pointerId);points.delete(e.pointerId);if(pinch){pinch=null;drag=null;repeatGroup=null;canvas.style.cursor='grab';return;}
  if(drag&&drag.id===e.pointerId){
   if(!dragged&&gestureIsTap(e.clientX-drag.x,e.clientY-drag.y,e.timeStamp-drag.start,multiple))choose(e.clientX,e.clientY);
   else{repeatGroup=null;if(dragged){targetYaw+=Math.max(-.35,Math.min(.35,drag.velocity*35));move({yaw:targetYaw},300,easeOut);}}
  }
  if(dragged)markView(Math.cos(targetYaw)<0);
  drag=null;canvas.style.cursor='grab';
 });
 canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);points.delete(e.pointerId);pinch=null;drag=null;repeatGroup=null;canvas.style.cursor='grab';});
 canvas.addEventListener('wheel',e=>{repeatGroup=null;if(!e.ctrlKey)return;e.preventDefault();delete tweens.zoom;view.zoom=Math.max(1,Math.min(5,view.zoom*Math.exp(-e.deltaY*.008)));queueDraw();},{passive:false});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){repeatGroup=null;targetYaw+=(e.key==='ArrowLeft'?.12:-.12);delete tweens.yaw;view.yaw=targetYaw;draw();e.preventDefault();}});
 el.innerHTML='<div class="seg" role="group" aria-label="Anatomy view"><button type="button" data-anatomy-view="front" class="on" aria-pressed="true">Front</button><button type="button" data-anatomy-view="back" aria-pressed="false">Back</button></div>';
 const stage=document.createElement('div');stage.className='rw-anatomy-stage';
 resetButton=document.createElement('button');resetButton.type='button';resetButton.className='rw-anatomy-reset';resetButton.hidden=true;resetButton.setAttribute('aria-label','Reset to full body, front view');resetButton.title='Reset view';
 resetButton.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M7.5 10.5h6m2 5 5 5"/></svg>';
 resetButton.onclick=()=>{repeatGroup=null;targetYaw=2*Math.PI*Math.round(targetYaw/(2*Math.PI));markView(false);select(null);go(450);};
 stage.append(canvas,resetButton);
 const pickerDetails=document.createElement('details');pickerDetails.className='rw-muscle-picker';
 const pickerSummary=document.createElement('summary');pickerSummary.innerHTML='<span class="rw-disclosure-list-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1"/></svg></span>Muscle groups';pickerDetails.append(pickerSummary);
 const musclePicker=document.createElement('select');musclePicker.hidden=true;musclePicker.setAttribute('aria-label','Select muscle group');
 const pickerList=document.createElement('div');pickerList.className='rw-muscle-list';pickerList.setAttribute('role','group');pickerList.setAttribute('aria-label','Muscle groups');
 musclePicker.add(new Option('Full anatomy',''));
 for(const group of [...new Set(gpu.map(m=>displayGroup(m.group)).filter(g=>g&&allowed(g)))].sort((a,b)=>(LABEL[a]||a).localeCompare(LABEL[b]||b))){
  musclePicker.add(new Option(LABEL[group]||group,group));
 }
 musclePicker.addEventListener('change',()=>select(musclePicker.value||null));
 for(const opt of [...musclePicker.options].filter(o=>o.value)){
  const b=document.createElement('button');b.type='button';b.dataset.group=opt.value;b.textContent=opt.textContent;b.setAttribute('aria-pressed','false');
  b.addEventListener('click',()=>{if(selected===opt.value)openMuscle(opt.value);else select(opt.value);});pickerList.append(b);
 }
 pickerDetails.append(musclePicker,pickerList);
 el.append(stage,info,pickerDetails);el.querySelectorAll('[data-anatomy-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.anatomyView==='back')));
 el.addEventListener('pointerup',e=>{if(e.target===canvas||e.target.closest('button,summary,details,.rw-heads'))return;select(null);});
  paintColors();showInfo();draw();if(window.ResizeObserver){let last='';resizeObserver=new ResizeObserver(()=>{const size=canvas.clientWidth+'x'+canvas.clientHeight;if(size===last)return;sizeDirty=true;resize();if(selected&&last){const g=shot();g.yaw=targetYaw;move(g,0);}else draw();last=size;});resizeObserver.observe(canvas);}
 return {selectGroup:select,refreshColors(){tones.clear();paintColors();draw();},setInsightsMode(mode,values){if(!insights)return;insights.mode=mode;worked=values;detail=mode==="trained";head=null;repeatGroup=null;tones.clear();paintColors();showInfo();go();},state:()=>({selected,head,side,repeatGroup,...view,highlighted:[...new Set(gpu.filter(m=>selected&&displayGroup(m.group)===selected).map(m=>m.group))],bright:[...new Set(gpu.filter(m=>head&&matchesHead(keyOf(m))).map(keyOf))],detail,busy:!!raf}),focusHead,
 /* canvas position (0-1) of a model-space point under the current camera, for tests */
 project:p=>{const v=toView([p[0]-view.tx,p[1]-view.ty,p[2]-view.tz],view.yaw,view.pitch);return [(v[0]*aspectNow()*view.zoom+1)/2,(1-v[1]*view.zoom)/2];},destroy(){canvas.removeEventListener('webglcontextlost',onContextLost);if(raf)cancelAnimationFrame(raf);if(inputFrame)cancelAnimationFrame(inputFrame);resizeObserver?.disconnect();gpu.forEach(m=>{gl.deleteBuffer(m.pb);gl.deleteBuffer(m.nb);gl.deleteBuffer(m.cb);gl.deleteBuffer(m.ib);});gl.getExtension('WEBGL_lose_context')?.loseContext();}};
}
function renderFallback(el,onSelect,worked,insights){
  el.replaceChildren();
  const note=document.createElement('p');note.className='rw-anatomy-fallback-note';note.textContent='Explore recovery by muscle.';el.append(note);
  const list=document.createElement('div');list.className='rw-muscle-list';list.setAttribute('role','group');list.setAttribute('aria-label','Muscle groups');
  const groups=[...new Set(GROUPS.map(x=>groupOf(x[1])).filter(Boolean))].sort((a,b)=>(LABEL[a]||a).localeCompare(LABEL[b]||b));
  let selected=null;
  function select(group){
    selected=group;
    for(const item of list.children){const active=item.dataset.group===group;item.classList.toggle('on',active);item.setAttribute('aria-pressed',String(active));}
    detail.hidden=!group;detail.textContent='Open '+(LABEL[group]||group||'')+' details';
    onSelect?.(group);insights?.onSettled?.(group);
  }
  for(const group of groups){
    const b=document.createElement('button');b.type='button';b.dataset.group=group;b.textContent=LABEL[group]||group;b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>select(group));list.append(b);
  }
  const detail=document.createElement('button');detail.type='button';detail.className='rw-secondary-action';detail.hidden=true;
  detail.addEventListener('click',()=>{if(selected){if(insights)insights.onOpen?.(selected);else el.dispatchEvent(new CustomEvent('repwise-muscle-repeat',{bubbles:true,detail:{group:selected,mode:worked?'trained':'recovery'}}));}});
  el.append(list,detail);
  return {selectGroup:select,refreshColors(){},destroy(){}};
}
const live=new Map();
window.A3D={refreshColors(id){live.get(id)?.renderer?.refreshColors();},unmount(id){live.get(id)?.renderer?.destroy();live.delete(id);},selectGroup(id,group){live.get(id)?.renderer?.selectGroup(group);},setInsightsMode(id,mode,values){const x=live.get(id);if(x?.insights)x.insights.mode=mode;if(x)x.worked=values;x?.renderer?.setInsightsMode(mode,values);},focusHead(id,head){live.get(id)?.renderer?.focusHead(head);},prune(){for(const [id,inst] of live)if(!inst.el.isConnected){inst.renderer?.destroy();live.delete(id);}},mount(el,data,worked,onSelect,insights=null){live.get(el.id)?.renderer?.destroy();const inst={el,renderer:null,insights,worked};live.set(el.id,inst);el.innerHTML='<p class="m">Loading 3D model…</p>';
getModel().then(mesh=>{if(!el.isConnected||live.get(el.id)!==inst)return;inst.renderer=createRenderer(el,data,mesh,inst.worked,onSelect,insights);if(insights?.initialGroup)inst.renderer.selectGroup(insights.initialGroup);
}).catch(()=>{if(el.isConnected&&live.get(el.id)===inst){inst.renderer=renderFallback(el,onSelect,worked,insights);if(insights?.initialGroup)inst.renderer.selectGroup(insights.initialGroup);}});}};
window.REPWISE_ANATOMY_AUDIT={labels:LABEL,getModel:()=>getModel().then(m=>({meshCount:m.meshes.length,triangleCount:m.totalTriangles,groups:m.meshes.map(x=>x.name),bounds:{min:m.min,max:m.max}})),isNearerDepth,settleYaw,pickProjectedMesh,pickHit,parseGLB,groupOf,statusColor,recoveryFor,meshTone,tapIntent,gestureIsTap,HEAD_DETAIL,keyOf,splitCalf,posePreview,framing,recoveryFraming,facingYaw,toView,toModel,state:id=>live.get(id)?.renderer?.state(),project:(id,p)=>live.get(id)?.renderer?.project(p)};
})();
