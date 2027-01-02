const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),context={window:{},TextDecoder};
vm.runInNewContext(fs.readFileSync(path.join(root,'anatomy/viewer.js'),'utf8'),context);
const a=context.window.REPWISE_ANATOMY_AUDIT,b=fs.readFileSync(path.join(root,'anatomy/model.glb'));
const model=a.parseGLB(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
const groups=[...new Set(model.meshes.map(m=>a.groupOf(m.group)).filter(Boolean))];
assert.equal(groups.length,16);
for(const mode of ['recovery','trained']){
 for(const group of groups){
  assert.equal(a.tapIntent(null,null,group,mode),'select',mode+' first '+group);
  assert.equal(a.tapIntent(group,group,group,mode),mode==='trained'?'open-trained':'select',mode+' repeat '+group);
  assert.equal(a.tapIntent(group,null,group,mode),'select',mode+' after drag '+group);
  for(const other of groups.filter(x=>x!==group))assert.equal(a.tapIntent(group,group,other,mode),'select',mode+' switch '+group+' to '+other);
  assert.equal(a.tapIntent(group,group,null,mode),'clear');
 }
}
assert.equal(a.gestureIsTap(0,0,100,false),true);
assert.equal(a.gestureIsTap(8,0,100,false),false);
assert.equal(a.gestureIsTap(0,8,100,false),false);
assert.equal(a.gestureIsTap(0,0,800,false),false);
assert.equal(a.gestureIsTap(0,0,100,true),false);
const src=fs.readFileSync(path.join(root,'anatomy/viewer.js'),'utf8');
assert.match(src,/pointercancel/);assert.match(src,/wheel/);assert.match(src,/repeatGroup=null/);
console.log('PASS gesture decisions for all '+groups.length+' selectable groups in both modes, switching and gesture suppression');
