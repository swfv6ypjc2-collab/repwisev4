// Rebuild the catalog from the existing exercise library without changing saved records.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const {review}=require('./review-exercise-mapping.cjs');
const root = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const enhancements = fs.readFileSync(path.join(root, 'enhancements.js'), 'utf8');
const extra = fs.readFileSync(path.join(root, 'extra.js'), 'utf8');
const upgrade = fs.readFileSync(path.join(root, 'upgrade.js'), 'utf8');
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
  `for(const [g,names] of Object.entries(MORE))LIB[g]+=","+names;`,
  section(upgrade, 'const rwExtraLibrary=', 'Object.assign(BASE,'),
  `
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
  const conventional=[
    [/rope (triceps )?pushdown|straight bar (triceps )?pushdown|reverse grip pushdown/i,'Cable'],
    [/plate loaded/i,'Machine'], [/treadmill|incline walk/i,'Treadmill'],
    [/stationary bike|air bike/i,'Bike'], [/elliptical/i,'Elliptical'], [/stair climber/i,'Stair climber'],
    [/jump rope/i,'Jump rope'], [/dead hang/i,'Pull-up bar or rings'],
    [/^(lat pulldown|wide.grip lat pulldown|neutral.grip lat pulldown|close.grip lat pulldown|straight arm pulldown|leg extension|single.leg leg extension|leg curl|seated leg curl|lying leg curl|seated calf raise)$/i,'Machine'],
    [/^(dips|bench dip|quadruped hip extension|tibialis wall raise|hanging knee raise|hanging leg raise|hanging windshield wiper|crunch)$/i,'Bodyweight'],
    [/sliding leg curl|slider leg curl/i,'Sliders'], [/ab wheel/i,'Ab wheel'],
    [/glute.ham raise/i,'Glute-ham developer'], [/goblet squat/i,'Dumbbell or kettlebell'],
    [/face pull/i,'Cable or band'], [/weighted decline sit.up/i,'Decline bench and load']
  ];
  for(const [pattern,value] of conventional)if(pattern.test(n))return value;
  for (const [pattern, value] of [
    [/smith/i,'Smith machine'], [/dumbbell|\bdb\b/i,'Dumbbell'], [/barbell|\bez.bar/i,'Barbell'],
    [/cable/i,'Cable'], [/machine|hack squat|leg press|pec deck|belt squat/i,'Machine'],
    [/kettlebell/i,'Kettlebell'], [/band/i,'Band'], [/landmine/i,'Landmine'],
    [/pull.?up|chin.?up|push.?up|plank|dead bug|hollow body|nordic|dragon flag|frog pump|clamshell|bird dog|glute bridge/i,'Bodyweight']
  ]) if (pattern.test(n)) return value;
  return 'Unspecified';
};
const family = (n,category) => {
  if(/pullover/i.test(n))return 'Shoulder extension';
  if(/shrug|trap 3 raise/i.test(n))return 'Scapular movement';
  if(/bird dog|superman|russian twist|side bend/i.test(n))return 'Core';
  if(/pull through/i.test(n))return 'Hip extension';
  if(category==='Chest'&&/press|svend/i.test(n))return 'Horizontal press';
  if(category==='Abs')return 'Core';
  if(category==='Calves'&&/tibialis|toe raise/i.test(n))return 'Ankle dorsiflexion';
  if(category==='Calves'&&/calf|walk on toes/i.test(n))return 'Calf raise';
  if(/reverse nordic/i.test(n))return 'Knee extension';
  if(/glute.ham raise/i.test(n))return 'Knee flexion';
  if(/back extension|reverse hyper|hip extension/i.test(n))return 'Hip extension';
  if(category==='Shoulders'){
    if(/rotation|cuban/i.test(n))return 'Shoulder rotation';
    if(/raise|fly|face pull/i.test(n))return 'Shoulder raise';
    return 'Vertical press';
  }
  if(category==='Triceps')return 'Elbow extension';
  if(category==='Glutes'&&!/squat|lunge|leg press|step up|deadlift|abduction/i.test(n))return 'Hip extension';
  if(category==='Abductors'||/hip abduction|abductor|lateral walk|clamshell|side lying leg raise/i.test(n))return 'Hip abduction';
  if(category==='Adductors')return 'Hip adduction';
  if(category==='Cardio')return 'Conditioning';
  if(category==='Neck')return 'Neck movement';
  if(category==='Forearms')return 'Grip and wrist';
  if(category==='Rotator Cuff')return 'Shoulder rotation';
  for (const [pattern, value] of [
    [/fly|crossover|pec deck/i,'Chest fly'], [/bench press|chest press|push.?up|(?:incline|decline|flat).*press|floor press/i,'Horizontal press'],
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
  'Calf raise':'Rise through the forefoot and lower under control.',
  'Shoulder rotation':'Use a light resistance and rotate the shoulder through a comfortable range.',
  'Hip extension':'Extend the hips under control while keeping the trunk stable.',
  'Hip abduction':'Move the thigh away from the midline without rocking the pelvis.',
  'Hip adduction':'Bring the thigh toward the midline through a comfortable range.',
  'Conditioning':'Use a comfortable pace and maintain controlled technique.',
  'Neck movement':'Use gentle, controlled movement within a comfortable range.',
  'Grip and wrist':'Maintain a controlled grip and move the wrist only as intended.',
  'Shoulder extension':'Move the arms through a comfortable arc while keeping the trunk stable.',
  'Scapular movement':'Move the shoulder blades under control through the intended range.',
  'Core':'Brace the trunk and perform the movement with control.'
  ,'Ankle dorsiflexion':'Lift the forefoot toward the shin under control, then lower slowly.'
};
const groupIds = {
  Chest:'chest',Shoulders:'shoulders',Triceps:'triceps',Back:'back',Biceps:'biceps',Quads:'quads',
  Hamstrings:'hamstrings',Glutes:'glutes',Calves:'calves',Abs:'abs',Forearms:'forearms',
  Obliques:'obliques',Erectors:'lower_back','Upper Back':'upper_back',Lats:'lats',
  Trapezius:'traps','Rotator Cuff':'rotator_cuff',Adductors:'adductors',Abductors:'abductors',Neck:'neck',Cardio:'cardio','Tibialis anterior':'tibialis_anterior'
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
const baseline = JSON.parse(fs.readFileSync(path.join(__dirname,'catalog-id-baseline.json'),'utf8'));
const baselineByName = new Map(baseline.map(x=>[x.name.toLowerCase(),x.id]));
const reserved = new Set(baseline.map(x=>x.id));
const records = JSON.parse(catalog).map(r => {
  let id = baselineByName.get(r.name.toLowerCase()) || 'exercise.' + slug(r.name);
  if(!baselineByName.has(r.name.toLowerCase()) && (reserved.has(id)||ids.has(id)))
    id += '-' + require('node:crypto').createHash('sha256').update(r.name.toLowerCase()).digest('hex').slice(0,8);
  if(ids.has(id))throw Error('Duplicate ID ' + id);
  ids.add(id);
  const movementFamily=family(r.name,r.category), eq=equipment(r.name);
  const audit=review(r.name,r.category);
  for(const h of audit.heads)if(!anatomy.muscles.some(m=>m.id===h.muscleId))throw Error('Unknown head '+h.muscleId);
  const groupId=m=>'group.'+(groupIds[m]||slug(m));
  const secondary=audit.secondary.map(m=>({m,w:r.secondary.find(x=>x.m===m)?.w||.35}));
  const contributions=[
    {groupId:groupId(audit.primary),role:'primary',weight:1,anatomyCandidates:anatomyCandidates(groupIds[audit.primary]||slug(audit.primary))},
    ...secondary.map(x=>({groupId:groupId(x.m),role:'secondary',weight:x.w,anatomyCandidates:anatomyCandidates(groupIds[x.m]||slug(x.m))}))
  ];
  const n=r.name.toLowerCase().replace(/-/g,' ');
  const laterality=/single arm|single leg|one arm|one leg|unilateral|split squat|lunge|alternating|pistol|step up|cross body|side plank|side lying|side bend|copenhagen/.test(n)?'unilateral':
    /barbell|smith|machine|bench press|leg press|push up|pull up|chin up|plank|squat|deadlift|hip thrust|glute bridge|crunch|sit up|leg raise|shoulder press|lateral raise|front raise|pulldown|pushdown|leg curl|leg extension|calf raise/.test(n)?'bilateral':'unspecified';
  const difficulty=/pistol|dragon flag|ab wheel|nordic|renegade|cuban press|landmine rotation/.test(n)?'advanced':
    /machine|pec deck|leg press|pushdown|pulldown|cable curl|seated.*curl|supported.*row/.test(n)?'beginner':
    /barbell|deadlift|squat|press|row|lunge|hip thrust|curl|extension|raise|plank|push up|pull up/.test(n)?'intermediate':'unspecified';
  return {id,name:r.name,category:r.category,equipment:eq,movementFamily,
    movementType:movementFamily==='Unclassified'?'Unspecified':movementFamily,
    laterality,difficulty,instructions:cues[movementFamily]||null,
    metadataNote:'Difficulty estimates setup and coordination demands for typical execution. Unspecified fields require user clarification.',
    mapping:{confidence:'mechanics-based estimate',headAvailability:audit.heads.length?'qualitative estimate':'unavailable',headTargets:audit.heads.map(h=>({...h,label:anatomy.muscles.find(m=>m.id===h.muscleId).label})),contributions,
      tertiary:audit.tertiary.map(m=>({groupId:groupId(m),role:'supporting',weight:null})),
      stabilizers:audit.stabilizers.map(m=>({groupId:groupId(m),role:'stabilizing',weight:null})),reviewNote:audit.note,references:audit.refs},
    legacy:{primary:[audit.primary],secondary}};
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
