const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context={window:{},TextDecoder};vm.runInNewContext(fs.readFileSync('anatomy/viewer.js','utf8'),context);
const api=context.window.REPWISE_ANATOMY_AUDIT,bytes=fs.readFileSync('anatomy/model.glb');
const model=api.parseGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
test('Home pose preserves original geometry and shared mesh boundaries',()=>{
 const p=new Float32Array([.4,.2,0,.1,.4,0]),n=new Float32Array([1,0,0,0,1,0]);
 const source={positions:p,normals:n},a=api.posePreview(source),b=api.posePreview({...source,group:'other'});
 assert.deepEqual([...p],[Math.fround(.4),Math.fround(.2),0,Math.fround(.1),Math.fround(.4),0]);
 assert.deepEqual([...a.positions],[...b.positions]);
 assert.ok(a.positions[0]<p[0]);assert.equal(a.positions[3],p[3]);
});
test('Home pose keeps the head and both arms within the iPhone preview frame',()=>{
 let x=0,y=-Infinity;
 for(const mesh of model.meshes){const p=api.posePreview(mesh).positions;
  for(let i=0;i<p.length;i+=3){x=Math.max(x,Math.abs(p[i])*176/134*.96*1.66);y=Math.max(y,(p[i+1]-.355)*1.66);}
 }
 assert.ok(x<=1.01,'horizontal bounds '+x);assert.ok(y<=1,'head bound '+y);
});
