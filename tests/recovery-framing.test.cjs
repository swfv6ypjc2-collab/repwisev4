const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const window={};vm.runInNewContext(fs.readFileSync('anatomy/viewer.js','utf8'),{window,TextDecoder});
const a=window.REPWISE_ANATOMY_AUDIT,b=fs.readFileSync('anatomy/model.glb'),m=a.parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
let count=0;
for(const id of ['chest','shoulders','biceps','triceps','forearms','abs','lats','traps','lower_back','quads','hamstrings','glutes','calves']){
 const parts=m.meshes.flatMap(a.splitCalf).filter(x=>a.groupOf(x.group)===id);if(!parts.length)continue;
 for(const yaw of [0,Math.PI])for(const aspect of [1.05,1.3,1.6]){
  const f=a.recoveryFraming(parts,m,aspect,yaw,0,1);
  assert.ok(Number.isFinite(f.zoom)&&f.zoom>=1&&f.zoom<=1.401);
  const target=a.toView(f.target,yaw,0);
  for(const x of [m.min[0],m.max[0]])for(const y of [m.min[1],m.max[1]])for(const z of [m.min[2],m.max[2]]){
   const p=a.toView([x,y,z],yaw,0);
   assert.ok(Math.abs((p[0]-target[0])*aspect*f.zoom)<=.981,'horizontal bounds');
   assert.ok((p[1]-target[1])*f.zoom<=.981,'head bounds');
  }
  count++;
 }
}
assert.ok(count>50);console.log('RECOVERY_FRAMING passed '+count+' poses');
