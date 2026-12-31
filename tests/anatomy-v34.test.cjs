const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),bytes=fs.readFileSync(path.join(root,'anatomy/model.glb'));
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),'14a9edd6cb9c91866b7bbdf7622b2735de2e1b1fe860afa74aeab548c51437dd');
const context={window:{},TextDecoder};vm.runInNewContext(fs.readFileSync(path.join(root,'anatomy/viewer.js'),'utf8'),context);
const api=context.window.REPWISE_ANATOMY_AUDIT;
const model=api.parseGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
assert.equal(model.meshes.length,34);
const registry=require('../anatomy-registry.json');
for(const row of registry.muscles){
 const mesh=model.meshes.find(m=>m.name===row.meshName);
 assert.ok(mesh,row.id+' missing');
 assert.equal(api.groupOf(mesh.group),row.parentGroup,row.id+' parent');
}
assert.equal(api.groupOf('body_remainder'),null);
assert.ok(api.HEAD_DETAIL.triceps.some(x=>x.id==='triceps_long'));
const calf=model.meshes.find(m=>m.group==='gastrocnemius'),parts=api.splitCalf(calf);
assert.equal(parts.length,2);assert.equal(parts.reduce((n,m)=>n+m.indices.length,0),calf.indices.length);
const index=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
assert.ok(index.includes('src="anatomy/viewer.js"'));
for(const f of ['anatomy/viewer.js','anatomy/model.glb'])assert.ok(sw.includes("'"+f+"'"));
console.log('PASS v34 GLB hash, registry compatibility, viewer-only calf partition and offline assets');
