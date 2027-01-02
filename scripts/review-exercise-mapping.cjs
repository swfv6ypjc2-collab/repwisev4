// Qualitative anatomy review. Weights are heuristic group contributions, never measured activation.
// Recipes describe typical execution. Setup, range and technique can change contributions.
const recipes={
 Chest:['Chest',['Triceps','Shoulders'],['Rotator Cuff']],
 Shoulders:['Shoulders',['Triceps'],['Rotator Cuff','Upper Back']],
 Triceps:['Triceps',[],['Shoulders']],
 Back:['Back',['Biceps','Forearms'],['Rotator Cuff']],
 Biceps:['Biceps',['Forearms'],[]],
 Quads:['Quads',['Glutes'],['Abs','Erectors']],
 Hamstrings:['Hamstrings',['Glutes'],['Erectors','Abs']],
 Glutes:['Glutes',['Hamstrings'],['Abs']],
 Calves:['Calves',[],[]],
 Abs:['Abs',[],[]],
 'Upper Back':['Upper Back',['Trapezius','Biceps'],['Rotator Cuff']],
 Lats:['Lats',['Biceps','Forearms'],['Rotator Cuff']],
 Forearms:['Forearms',[],[]],
 Adductors:['Adductors',[],[]],
 Abductors:['Abductors',['Glutes'],[]],
 Cardio:['Quads',['Glutes','Calves'],[]],
 Erectors:['Erectors',['Glutes','Hamstrings'],['Abs']],
 Obliques:['Obliques',['Abs'],[]],
 Neck:['Neck',[],[]],
 Trapezius:['Trapezius',[],[]],
 'Rotator Cuff':['Rotator Cuff',[],['Shoulders']]
};
const sources={
 anatomy:'https://openstax.org/books/anatomy-and-physiology/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs',
 lower:'https://openstax.org/books/anatomy-and-physiology/pages/11-6-muscles-of-the-pelvic-girdle-and-lower-limbs',
 squat:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10987311/',
 calf:'https://pubmed.ncbi.nlm.nih.gov/38156065/',
 press:'https://www.mdpi.com/2076-3417/13/8/5203/',
 triceps:'https://onlinelibrary.wiley.com/doi/10.1080/17461391.2022.2100279',
 pectoral:'https://www.ncbi.nlm.nih.gov/books/NBK545241/',
 incline:'https://pubmed.ncbi.nlm.nih.gov/20512064/',
 deltoid:'https://www.ncbi.nlm.nih.gov/books/NBK537056/',
 deltoidReview:'https://pubmed.ncbi.nlm.nih.gov/39593452/'
};
function review(name,category){
 const n=name.toLowerCase().replace(/[-]/g,' ');
 let [primary,secondary,stabilizers]=recipes[category]||[category,[],[]];
 let refs=[sources.anatomy,sources.lower],heads=[],note='Typical execution; contributions vary with technique.';
 const set=(p,s=[],t=[])=>{primary=p;secondary=s;stabilizers=t};
 const head=(id,role='participating',note='Anatomical participation; no isolated activation estimate.')=>heads.push({muscleId:'muscle.'+id,role,weight:null,confidence:'qualitative estimate',note});
 if(/tibialis|toe raise/.test(n)){set('Tibialis anterior',[],[]);note='Ankle dorsiflexion; the supplied model has no tibialis anterior mesh.';}
 else if(/calf raise|calf press|calf bounce|walk on toes/.test(n)){
  set('Calves',[],[]);refs.push(sources.calf);
  if(/seated|bent knee/.test(n))head('soleus','participating','Knee flexion shortens gastrocnemius. Soleus also contributes.');
  else {head('gastrocnemius');head('soleus');}
 }
 else if(/step up glute bias/.test(n)){set('Glutes',['Quads'],['Abs']);head('glute_max');}
 else if(/deadlift|good morning|hip hinge|pull through/.test(n)){
  set('Glutes',['Hamstrings'],['Erectors','Abs']);
  if(/romanian|stiff leg|good morning|hip hinge/.test(n))set('Hamstrings',['Glutes'],['Erectors','Abs']);
 }else if(/squat|lunge|step up|leg press|pistol/.test(n)){
  set('Quads',['Glutes'],/machine|smith|leg press|belt/.test(n)?[]:['Abs','Erectors']);refs.push(sources.squat);
  if(/sumo|wide stance/.test(n))secondary.push('Adductors');
  for(const id of ['rectus_femoris','vastus_lateralis','vastus_medialis'])head(id);
 }else if(/leg extension|reverse nordic/.test(n)){
  set('Quads',[],[]);for(const id of ['rectus_femoris','vastus_lateralis','vastus_medialis'])head(id);
 }else if(/leg curl|nordic curl|glute ham raise/.test(n)){
  set('Hamstrings',/glute ham/.test(n)?['Glutes']:[],[]);
  for(const id of ['biceps_femoris','semitendinosus','semimembranosus'])head(id);
 }else if(/hip abduction|hip raise|lateral walk|clamshell|abductor/.test(n)){
  set('Abductors',['Glutes'],[]);head('glute_med');
 }else if(/hip thrust|glute bridge|frog pump|hip extension|kickback|reverse hyper/.test(n)&&category==='Glutes'){
  set('Glutes',['Hamstrings'],[]);head('glute_max');
 }else if(/calf|calf press|rope calf|walk on toes/.test(n)){
  set('Calves',[],[]);refs.push(sources.calf);
  if(/seated|bent knee/.test(n)){head('soleus','participating','Knee flexion shortens gastrocnemius. Soleus also contributes.');}
  else {head('gastrocnemius');head('soleus');}
 }else if(category==='Chest'){
  if(/fly|pec deck|squeeze|svend|press around|crossover|press around/.test(n))set('Chest',['Shoulders'],['Rotator Cuff']);
  if(/close grip/.test(n))set('Triceps',['Chest','Shoulders'],['Rotator Cuff']);
  refs.push(sources.press);
  refs.push(sources.pectoral,sources.incline);
  const incline=(/incline|low to high/.test(n)&&!/push up/.test(n)),decline=/decline|high to low/.test(n);
  head('chest_upper',incline?'possible emphasis':'regional participation','Clavicular fibers contribute to arm adduction and flexion.');
  head('chest_mid',!incline&&!decline?'possible emphasis':'regional participation','Middle sternocostal region; a regional model label.');
  head('chest_lower',decline?'possible emphasis':'regional participation','Lower sternocostal region; a regional model label.');
  note='Regional labels approximate pectoralis major fiber regions. Technique and angle affect demand.';
 }else if(category==='Shoulders'){
  if(/lateral raise|lu raise|scaption/.test(n)){set('Shoulders',[],['Rotator Cuff']);head('delt_lateral','possible emphasis');}
  else if(/front raise/.test(n)){set('Shoulders',[],['Rotator Cuff']);head('delt_anterior','possible emphasis');}
  else if(/rear delt|reverse pec|face pull/.test(n)){set('Shoulders',['Upper Back'],['Rotator Cuff']);head('delt_posterior','possible emphasis');}
  else if(/external rotation|cuban/.test(n)){set('Rotator Cuff',['Shoulders'],[]);}
  else if(/y raise/.test(n)){set('Trapezius',['Shoulders'],['Rotator Cuff']);}
  else if(/press|jerk/.test(n)){set('Shoulders',['Triceps'],['Rotator Cuff','Upper Back']);
    head('delt_anterior','possible emphasis','Anterior fibers assist shoulder flexion during typical presses.');
    head('delt_lateral','participating','Lateral fibers assist abduction; contribution varies with arm path.');}
  refs.push(sources.deltoid,sources.deltoidReview);
 }else if(category==='Triceps'){
  if(/dip|press|push up/.test(n))set('Triceps',['Chest','Shoulders'],['Rotator Cuff']);
  else {for(const id of ['triceps_long','triceps_lateral','triceps_medial'])head(id);}
  if(/overhead/.test(n)){heads=[];head('triceps_long','possible emphasis','Overhead elbow extension lengthens the biarticular long head.');refs.push(sources.triceps);}
 }else if(category==='Back'||category==='Lats'||category==='Upper Back'){
  if(/pullover|straight arm/.test(n))set('Lats',['Chest'],['Rotator Cuff']);
  else if(/pull up|chin up|pulldown/.test(n))set('Lats',['Biceps','Forearms'],['Rotator Cuff']);
  else if(/shrug|trap 3/.test(n))set('Trapezius',['Upper Back'],[]);
  else set('Upper Back',['Lats','Biceps','Forearms'],/chest supported|seal|machine/.test(n)?['Rotator Cuff']:['Rotator Cuff','Erectors']);
 }else if(category==='Biceps'){
  if(/hammer|reverse|zottman/.test(n))set('Biceps',['Forearms'],[]);
  else {set('Biceps',['Forearms'],[]);head('biceps_long');head('biceps_short');}
 }else if(category==='Abs'&&/leg raise|knee raise|windshield/.test(n)){
  set('Abs',['Obliques'],[]);note='Trunk control depends on pelvic motion; hip flexors also contribute and are not segmented in the model.';
 }else if(category==='Abs'&&/pallof|woodchop|rotation|side plank/.test(n))set('Obliques',['Abs'],[]);
 else if(category==='Cardio'){
  if(/rowing/.test(n))set('Back',['Quads','Glutes','Biceps'],[]);
  note='Cyclic conditioning movement; contribution varies with intensity and technique.';
 }
 // Cross-category associations make secondary regions discoverable in Most Trained.
 if(category==='Chest'&&secondary.includes('Shoulders'))head('delt_anterior','secondary participation','Anterior deltoid assists shoulder motion in pressing and fly variations.');
 if(category==='Triceps'&&secondary.includes('Shoulders'))head('delt_anterior','secondary participation','Shoulder demand varies with the dip or press technique.');
 if(['Back','Upper Back'].includes(category)&&/row/.test(n)&&!(/rowing machine|cardio/.test(n))){
  head('delt_posterior','possible supporting involvement','Posterior deltoid contribution varies with elbow path.');
  refs.push(sources.deltoidReview);
 }
 const tertiary=['Back','Upper Back'].includes(category)&&/row/.test(n)&&!(/rowing machine|cardio/.test(n))&&!secondary.includes('Shoulders')?['Shoulders']:[];
 const primaries=[primary];
 if(/squat|lunge|leg press|step up/.test(n)&&primary==='Quads')primaries.push('Glutes');
 if(/deadlift|good morning|hip hinge|pull through/.test(n)&&!(/romanian|stiff leg|good morning|hip hinge/.test(n)))primaries.push('Hamstrings');
 if(/romanian|stiff leg|good morning|hip hinge/.test(n)&&primary==='Hamstrings')primaries.push('Glutes');
 if(/close grip.*press/.test(n)&&primary==='Triceps')primaries.push('Chest');
 if(/chin up/.test(n)&&primary==='Lats')primaries.push('Biceps');
 if(/glute ham raise/.test(n)&&primary==='Hamstrings')primaries.push('Glutes');
 return {primary,primaries:[...new Set(primaries)],secondary:[...new Set(secondary)].filter(x=>!primaries.includes(x)),tertiary,
  stabilizers:[...new Set(stabilizers)].filter(x=>!primaries.includes(x)&&!secondary.includes(x)),
  heads,refs:[...new Set(refs)],note};
}
module.exports={review};
