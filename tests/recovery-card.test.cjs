const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={RX_RECOVERY_FOR_ANATOMY:id=>({p:id==='chest'?64:92})};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../anatomy/viewer.js'),'utf8'),{window,TextDecoder});
const a=window.REPWISE_ANATOMY_AUDIT,arr=x=>Array.from(x);
assert.deepEqual(arr(a.statusColor(null)),[.49,.49,.49]);
for(const [p,tone] of [[0,[.94,.27,.27]],[49,[.94,.27,.27]],[50,[.96,.62,.04]],[84,[.96,.62,.04]],[85,[.13,.77,.37]],[100,[.13,.77,.37]]])assert.deepEqual(arr(a.statusColor({p})),tone);
for(const [parent,heads] of Object.entries({chest:['chest_upper','chest_mid','chest_lower'],biceps:['biceps_long','biceps_short'],triceps:['triceps_long','triceps_lateral','triceps_medial'],shoulders:['delt_anterior','delt_lateral','delt_posterior'],quads:['rectus_femoris','vastus_lateralis','vastus_medialis'],calves:['gastrocnemius','soleus'],glutes:['glute_max','glute_med']})){
 const tone=a.statusColor(a.recoveryFor(parent));
 for(const head of heads){assert.equal(a.groupOf(head),parent);assert.deepEqual(arr(a.meshTone(true,parent,parent,tone,()=>{throw Error('Recovery must not use head tint')})),arr(tone));}
}
assert.deepEqual(arr(a.meshTone(false,'chest','chest',[0],()=>[1])),[1]);
assert.deepEqual(arr(a.meshTone(true,'chest','chest',[.96,.62,.04],()=>[1])),[.96,.62,.04]);
console.log('PASS recovery palette thresholds, parent groups and selection color isolation');
