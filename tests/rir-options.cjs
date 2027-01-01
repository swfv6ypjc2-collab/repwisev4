const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..'),e=fs.readFileSync(path.join(root,'enhancements.js'),'utf8');
const checks=[
  ['RIR has the five required values',e.includes('Failure')&&e.includes('[1,2,3].map')&&e.includes('value="5"')],
  ['active workout has no standalone 4 choice',!e.includes('[1,2,3,4].map')],
  ['routine editor has no standalone 4 choice',e.includes('const rir=rxRirValue(s.rir)')&&!e.includes('[1,2,3,4].map')],
  ['history editing uses the same RIR select',e.includes('data-rx-edit-set="${i},rir"><option value="0"')],
  ['legacy 4 values normalize to 4+',e.includes('return n>=4?5:Math.max(0,n)')&&e.includes('d.past.forEach(w=>(w.sets||[]).forEach(rxNormalizeSetRir))')],
  ['set edits normalize RIR values before saving',e.includes("k==='rir'?rxRirValue(t.value):t.value")],
  ['history displays the normalized label',e.includes("n===5?'4+':String(n)")&&e.includes('rxRirLabel(r.rir)')],
  ['recovery stimulus treats 4+ as one effort band',e.includes('rir===3?.88:.66')&&!e.includes('rir===4?.76')],
];
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
if(failed)process.exit(1);console.log(`\n${checks.length}/${checks.length} RIR regression checks passed.`);
