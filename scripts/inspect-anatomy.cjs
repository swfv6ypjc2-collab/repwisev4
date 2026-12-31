// Extract only glTF metadata. Never writes or transforms geometry.
const fs = require('node:fs');
const input = process.argv[2];
if (!input) throw Error('Usage: node scripts/inspect-anatomy.cjs model.glb');
const data = fs.readFileSync(input);
if (data.readUInt32LE(0)!==0x46546c67 || data.readUInt32LE(4)!==2) throw Error('Expected GLB 2');
const json = JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString('utf8'));
const muscles = json.meshes.filter(m=>m.extras?.id).map(m=>({
  id:m.extras.id, label:m.extras.label, parentGroup:m.extras.parentGroup,
  subdivision:m.extras.subdivision||null, meshName:m.name
}));
if(new Set(muscles.map(m=>m.id)).size!==muscles.length)throw Error('Duplicate muscle IDs');
const registry={schemaVersion:1,source:'REPWISE-anatomy-v32-WIP-r4',status:'provisional',
  notes:'Mesh metadata only. Meshes cover both sides; no independent left/right IDs.',
  muscles};
fs.writeFileSync(require('node:path').join(__dirname,'..','anatomy-registry.json'),JSON.stringify(registry,null,2)+'\n');
console.log('Read '+json.meshes.length+' meshes and '+muscles.length+' selectable IDs');
