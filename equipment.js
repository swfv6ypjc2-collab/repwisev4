/* Equipment labels describe the catalog's recorded requirements. */
(function(root){
  const types=['Bodyweight','Dumbbell','Barbell','Machine','Cable','Bench','Pull-up bar','Bands','Kettlebell','Rings','Ab wheel','Bike','Elliptical','Glute-ham developer','Jump rope','Landmine','Sliders','Smith machine','Stair climber','Treadmill','Other'];
  const aliases={'Band':'Bands','Pull-up bar or rings':['Pull-up bar','Rings'],'Cable or band':['Cable','Bands'],'Dumbbell or kettlebell':['Dumbbell','Kettlebell'],'Decline bench and load':['Bench'],'Smith machine':['Smith machine','Machine']};
  function normalize(value){
    const list=Array.isArray(value)?value:typeof value==='string'?[value]:[];
    return [...new Set(list.map(x=>typeof aliases[x]==='string'?aliases[x]:x).filter(x=>types.includes(x)))];
  }
  function matches(record,selection){
    const selected=normalize(selection);
    if(!selected.length)return true;
    const label=record?.equipment;
    if(!label||label==='Unspecified')return false;
    const mapped=aliases[label]||label;
    return (Array.isArray(mapped)?mapped:[mapped]).some(x=>selected.includes(x));
  }
  const api={types,normalize,matches};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RW_EQUIPMENT=api;
})(typeof globalThis==='object'?globalThis:this);
