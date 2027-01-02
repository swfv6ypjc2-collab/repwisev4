const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const catalog=require('../exercise-catalog.js'),match=require('../exercise-recognition.js');
const root=path.join(__dirname,'..'),out=path.join(root,'docs','exercise-audit.csv');
const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const group=c=>catalog.groupNames[c.groupId]||c.groupId;
const rows=catalog.records.map(r=>{
 const c=r.mapping.contributions,primary=c.filter(x=>x.role==='primary'),secondary=c.filter(x=>x.role==='secondary');
 assert.ok(primary.length,r.name+' missing primary');
 assert.equal(new Set(c.map(x=>x.groupId)).size,c.length,r.name+' duplicate groups');
 assert.ok(c.every(x=>catalog.groupNames[x.groupId]&&x.weight>0),r.name+' invalid mapping');
 const flags=[];
 if(r.equipment==='Unspecified')flags.push('Equipment unspecified');
 if(!secondary.length)flags.push('No weighted secondary');
 if(r.movementFamily==='Unclassified')flags.push('Movement needs review');
 if(primary.length>1)flags.push('Multiple primary groups');
 return [r.id,r.name,match.aliases(r.name).join(' | '),r.equipment,r.category,r.movementFamily,r.laterality,
  primary.map(group).join(' | '),secondary.map(group).join(' | '),
  [...r.mapping.tertiary,...r.mapping.stabilizers].map(group).join(' | '),
  r.mapping.confidence,r.mapping.reviewNote,r.mapping.references.join(' | '),flags.join(' | ')];
});
assert.equal(new Set(catalog.records.map(x=>x.id)).size,rows.length);
const header=['ID','Name','Generated aliases','Equipment','Category','Movement','Laterality','Primary','Secondary','Supporting or stabilizing','Confidence','Review note','References','Review flags'];
fs.writeFileSync(out,[header,...rows].map(r=>r.map(quote).join(',')).join('\n')+'\n');
console.log('Audited '+rows.length+' catalog entries; '+catalog.records.filter(r=>r.equipment==='Unspecified').length+' have unspecified equipment. '+out);
