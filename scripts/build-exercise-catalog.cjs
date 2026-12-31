// Rebuild the catalog from the existing exercise library without changing saved records.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const enhancements = fs.readFileSync(path.join(root, 'enhancements.js'), 'utf8');
const extra = fs.readFileSync(path.join(root, 'extra.js'), 'utf8');
const additions = JSON.parse(fs.readFileSync(path.join(__dirname, 'exercise-additions.json'), 'utf8'));
const anatomy = JSON.parse(fs.readFileSync(path.join(root, 'anatomy-registry.json'), 'utf8'));
const line = (source, prefix) => {
  const result = source.split(/\r?\n/).find(x => x.startsWith(prefix));
  if (!result) throw Error('Missing ' + prefix);
  return result;
};
const section = (source, start, end) => {
  const a = source.indexOf(start), b = source.indexOf(end, a);
  if (a < 0 || b < 0) throw Error('Missing section ' + start);
  return source.slice(a, b);
};
const catalog = vm.runInNewContext([
  line(index, 'const M='), line(index, 'const LIB='),
  line(extra, 'const MORE='),
  section(enhancements, 'const rxNewExercises=', 'function rxCanonicalMuscle'),
  section(enhancements, 'function rxDefaultMeta(', 'let rxCatalog='),
  `for(const [g,names] of Object.entries(MORE))LIB[g]+=","+names;
  for(const [g,names] of Object.entries(${JSON.stringify(additions)}))LIB[g]+=","+names.join(',');
  Object.entries(rxNewExercises).forEach(([g,ns])=>{
    const names=(LIB[g]||'').split(',').map(x=>x.trim()).filter(Boolean);
    ns.forEach(n=>{if(!names.some(x=>x.toLowerCase()===n.toLowerCase()))names.push(n)});
    LIB[g]=names.join(',');
  });
  const seen=new Set(), rows=[];
  for(const g of M)for(const n of (LIB[g]||'').split(',').map(x=>x.trim()).filter(Boolean)){
    if(seen.has(n.toLowerCase()))continue;
    seen.add(n.toLowerCase());rows.push({name:n,category:g,...rxDefaultMeta(n,g)});
  }
  JSON.stringify(rows);`
].join('\n'), {window:{}});
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const equipment = n => {
  for (const [pattern, value] of [
    [/smith/i,'Smith machine'], [/dumbbell|\bdb\b/i,'Dumbbell'], [/barbell|\bez.bar/i,'Barbell'],
    [/cable/i,'Cable'], [/machine|hack squat|leg press|pec deck|belt squat/i,'Machine'],
    [/kettlebell/i,'Kettlebell'], [/band/i,'Band'], [/pull.?up|chin.?up|push.?up|plank|dip|nordic/i,'Bodyweight']
  ]) if (pattern.test(n)) return value;
  return 'Unspecified';
};
const family = n => {
  for (const [pattern, value] of [
    [/fly|crossover|pec deck/i,'Chest fly'], [/bench press|chest press|push.?up|incline press/i,'Horizontal press'],
    [/shoulder press|overhead press|bradford|military press/i,'Vertical press'],
    [/pulldown|pull.?up|chin.?up/i,'Vertical pull'], [/row/i,'Horizontal pull'],
    [/deadlift|good morning|hip hinge/i,'Hip hinge'], [/squat|leg press|lunge|split squat|step.up/i,'Squat and lunge'],
    [/leg curl|nordic/i,'Knee flexion'], [/leg extension/i,'Knee extension'],
    [/curl/i,'Elbow flexion'], [/pushdown|skull crusher|tricep.*extension/i,'Elbow extension'],
    [/lateral raise|front raise|rear delt/i,'Shoulder raise'], [/calf raise/i,'Calf raise'],
    [/crunch|sit.up|plank|leg raise/i,'Core']
  ]) if(pattern.test(n))return value;
  return 'Unclassified';
};
const cues = {
  'Horizontal press':'Lower under control, then press away without bouncing.',
  'Vertical press':'Press overhead through a comfortable range, then lower under control.',
  'Chest fly':'Keep a slight elbow bend and bring the arms together under control.',
  'Vertical pull':'Pull through a comfortable range without swinging, then return slowly.',
  'Horizontal pull':'Pull toward the torso without jerking, then lower under control.',
  'Hip hinge':'Brace and move through the hips, keeping the load close.',
  'Squat and lunge':'Bend at the hips and knees through a comfortable range, then stand or press back.',
  'Knee flexion':'Bend the knees against resistance, then return slowly.',
  'Knee extension':'Extend the knees under control, then lower slowly.',
  'Elbow flexion':'Bend the elbows without swinging, then lower under control.',
  'Elbow extension':'Straighten the elbows against resistance, then return slowly.',
  'Shoulder raise':'Raise the arms in the intended direction without swinging.',
  'Calf raise':'Rise through the forefoot and lower under control.'
};
const groupIds = {
  Chest:'chest',Shoulders:'shoulders',Triceps:'triceps',Back:'back',Biceps:'biceps',Quads:'quads',
  Hamstrings:'hamstrings',Glutes:'glutes',Calves:'calves',Abs:'abs',Forearms:'forearms',
  Obliques:'obliques',Erectors:'lower_back','Upper Back':'upper_back',Lats:'lats',
  Trapezius:'traps','Rotator Cuff':'rotator_cuff',Adductors:'adductors',Abductors:'abductors',Neck:'neck',Cardio:'cardio'
};
const anatomyParents = {
  chest:['chest'],shoulders:['shoulders'],triceps:['triceps'],back:['lats','traps','infraspinatus','teres_major'],
  biceps:['biceps'],quads:['quads'],hamstrings:['hamstrings'],glutes:['glutes'],calves:['calves'],
  abs:['abs'],forearms:['forearms'],obliques:['obliques'],lower_back:['lower_back'],
  upper_back:['traps','infraspinatus'],lats:['lats'],traps:['traps']
};
const anatomyCandidates = group => anatomy.muscles.filter(m=>(anatomyParents[group]||[]).includes(m.parentGroup)).map(m=>m.id);
// Qualitative targets only. These labels do not imply measured activation or isolation.
const headTargets = name => {
  const rules = [
    [/lateral raise/i,'muscle.delt_lateral'], [/front raise/i,'muscle.delt_anterior'],
    [/rear delt fly|reverse pec deck/i,'muscle.delt_posterior'],
    [/seated (machine )?calf raise/i,'muscle.soleus'],
    [/leg extension/i,''], [/overhead.*triceps extension/i,'muscle.triceps_long']
  ];
  const match=rules.find(([pattern])=>pattern.test(name));
  if(!match||!match[1]||!anatomy.muscles.some(m=>m.id===match[1]))return [];
  return [{muscleId:match[1],role:'target',weight:null,confidence:'qualitative estimate',
    note:'Movement emphasis only. Other heads can contribute.'}];
};
const ids = new Set();
const records = JSON.parse(catalog).map(r => {
  const id = 'exercise.' + slug(r.name);
  if(ids.has(id))throw Error('Duplicate ID ' + id);
  ids.add(id);
  const movementFamily=family(r.name), eq=equipment(r.name);
  const contributions=[
    ...r.primary.map(m=>({groupId:'group.'+(groupIds[m]||slug(m)),role:'primary',weight:1,anatomyCandidates:anatomyCandidates(groupIds[m]||slug(m))})),
    ...r.secondary.map(x=>({groupId:'group.'+(groupIds[x.m]||slug(x.m)),role:'secondary',weight:x.w,anatomyCandidates:anatomyCandidates(groupIds[x.m]||slug(x.m))}))
  ];
  return {id,name:r.name,category:r.category,equipment:eq,movementFamily,
    movementType:movementFamily==='Unclassified'?'Unspecified':movementFamily,
    laterality:/single.arm|single.leg|one.arm|one.leg|unilateral|split squat|lunge|alternating/i.test(r.name)?'unilateral':eq==='Barbell'||eq==='Machine'||eq==='Smith machine'?'bilateral':'unspecified',
    difficulty:'unspecified',instructions:cues[movementFamily]||null,
    mapping:{confidence:'estimated group mapping',headAvailability:headTargets(r.name).length?'qualitative estimate':'unavailable',headTargets:headTargets(r.name),contributions},
    legacy:{primary:r.primary,secondary:r.secondary}};
});
const output = '// Generated by scripts/build-exercise-catalog.cjs. Stable IDs are based on exact exercise names.\n' +
  '(function(root){\nconst records=' + JSON.stringify(records, null, 2) + ';\n' +
  `const byId=new Map(records.map(r=>[r.id,r]));
const byName=new Map(records.map(r=>[r.name.toLowerCase(),r]));
const groupNames=${JSON.stringify(Object.fromEntries(Object.entries(groupIds).map(([name,id])=>['group.'+id,name])))};
const api={records,byId,groupNames,find:name=>byName.get(String(name||'').trim().toLowerCase())||null};
if(typeof module==='object'&&module.exports)module.exports=api;else root.RepwiseExerciseCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);\n`;
fs.writeFileSync(path.join(root,'exercise-catalog.js'),output);
console.log('Generated '+records.length+' exercises');
