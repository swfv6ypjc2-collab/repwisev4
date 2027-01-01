/* Equipment preferences are local to each training profile. */
(function(root){
  const types=['Bodyweight','Dumbbell','Barbell','Machine','Cable','Bench','Pull-up bar','Bands','Kettlebell','Rings','Ab wheel','Bike','Elliptical','Glute-ham developer','Jump rope','Landmine','Sliders','Smith machine','Stair climber','Treadmill'];
  const alternatives={
    'Band':['Bands'],'Bands':['Bands'],'Pull-up bar or rings':['Pull-up bar','Rings'],
    'Cable or band':['Cable','Bands'],'Dumbbell or kettlebell':['Dumbbell','Kettlebell'],
    'Decline bench and load':['Bench'],'Smith machine':['Smith machine']
  };
  const clean=x=>String(x||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const typeNames=new Map(types.map(x=>[clean(x),x]));
  function normalize(value){
    const list=Array.isArray(value)?value:typeof value==='string'?[value]:[];
    return [...new Set(list.map(x=>typeNames.get(clean(x))||(x==='Band'?'Bands':null)).filter(Boolean))];
  }
  function parseOther(value){
    return String(value||'').split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
  }
  // Recognize common names and variations while retaining the original text.
  // Specific machines should not silently match every machine in the gym.
  function identify(value){
    const s=clean(value);
    const rules=[
      [/\bsmith\b/,'Smith machine'],[/\b(pull up|chin up|pullup|chinup) (bar|station)\b/,'Pull-up bar'],
      [/\b(resistance|elastic|loop) bands?\b|\bband(s)?\b/,'Bands'],
      [/\b(dumbbells?|dumb bells?|dbs?)\b/,'Dumbbell'],[/\b(barbells?|bar bells?|ez bar|e z bar|olympic bar)\b/,'Barbell'],
      [/\b(kettlebells?|kettle bells?|kbs?)\b/,'Kettlebell'],[/\b(cables?|crossover|cross over)\b/,'Cable'],
      [/\b(gymnastic rings|rings)\b/,'Rings'],[/\b(ab wheel|ab roller)\b/,'Ab wheel'],
      [/\b(treadmills?)\b/,'Treadmill'],[/\b(ellipticals?)\b/,'Elliptical'],
      [/\b(stair climber|stairmaster)\b/,'Stair climber'],[/\b(stationary bike|exercise bike|bike|bicycle)\b/,'Bike'],
      [/\b(jump rope|skipping rope)\b/,'Jump rope'],[/\b(landmine)\b/,'Landmine'],
      [/\b(sliders?|sliding discs?)\b/,'Sliders'],[/\b(glute ham developer|ghd)\b/,'Glute-ham developer'],
      [/\b(bench|benches)\b/,'Bench'],[/\bbody ?weight\b/,'Bodyweight']
    ];
    for(const [pattern,type] of rules)if(pattern.test(s))return type;
    if(s==='machine'||s==='machines')return 'Machine';
    return null;
  }
  function distance(a,b){
    let row=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){
      const next=[i];
      for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
      row=next;
    }
    return row[b.length];
  }
  function suggest(value){
    const text=clean(value);
    if(/\b(press|curl|extension|row|squat|pulldown)\b/.test(text))return null;
    const known=identify(value);
    if(known)return known;
    // Match a misspelled equipment word conservatively. Do not turn a named
    // machine into a generic machine or guess from very short fragments.
    if(!text||text.length>40||/\b(press|curl|extension|row|squat|pulldown)\b/.test(text))return null;
    const aliases=[...types.map(x=>[clean(x),x]),['dumbbells','Dumbbell'],['barbells','Barbell'],['kettlebells','Kettlebell'],['band','Bands'],['resistance bands','Bands'],['treadmills','Treadmill'],['exercise bike','Bike']];
    const prefix=aliases.filter(([label])=>text.length>=3&&label.startsWith(text)).sort((a,b)=>a[0].length-b[0].length);
    if(prefix.length)return prefix[0][1];
    const candidates=aliases.map(([label,type])=>({type,d:distance(text,label),label})).filter(x=>x.label.length>=4&&x.d<=2&&x.d/Math.max(text.length,x.label.length)<=.27).sort((a,b)=>a.d-b.d);
    return candidates[0]?.type||null;
  }
  function matches(record,selection,other=''){
    const chosen=normalize(selection), entries=parseOther(other);
    if(!chosen.length&&!entries.length)return true;
    const label=record?.equipment||'', mapped=alternatives[label]||[label];
    const available=new Set([...chosen,...entries.map(identify).filter(Boolean)]);
    if(mapped.some(x=>available.has(x)))return true;
    if(available.has('Machine')&&label==='Smith machine')return true;
    const name=clean(record?.n||record?.name), equipment=clean(label);
    if((!label||label==='Unspecified')&&available.has(identify(name)))return true;
    return entries.some(entry=>{
      const term=clean(entry);
      const specific=term.replace(/\b(machine|station|equipment)\b/g,'').replace(/\s+/g,' ').trim();
      return term.length>=3&&(name.includes(term)||equipment.includes(term)||
        (specific.length>=4&&specific!==term&&name.includes(specific)));
    });
  }
  function prioritize(records,preferences){
    if(!preferences?.equipmentRestricted)return records;
    return records.map((record,index)=>({record,index,match:matches(record,preferences.equipment,preferences.equipmentOther)}))
      .sort((a,b)=>Number(b.match)-Number(a.match)||a.index-b.index).map(x=>x.record);
  }
  const api={types,normalize,parseOther,identify,suggest,matches,prioritize};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RW_EQUIPMENT=api;
})(typeof globalThis==='object'?globalThis:this);
