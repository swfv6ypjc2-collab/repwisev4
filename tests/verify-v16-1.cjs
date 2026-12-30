const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const e = read('enhancements.js');
const checks = [
  ['session clock exists', e.includes('rx-session-clock')],
  ['session pause/resume action exists', e.includes("a==='session-pause'")],
  ['rest state persistence and restoration exist', e.includes('d.restState') && e.includes('rxRestoreRest')],
  ['RIR offers the exact Failure, 1, 2, 3, and 4+ choices', e.includes('>Failure</option>') && e.includes('[1,2,3].map') && e.includes('>4+</option>') && !e.includes('[1,2,3,4].map')],
  ['active workout hides primary/secondary labels', !e.slice(e.indexOf('function rxActiveWorkout'), e.indexOf('function rxLibraryView')).includes('Primary:')],
  ['active workout removes separate session feedback', !e.slice(e.indexOf('function rxActiveWorkout'), e.indexOf('function rxLibraryView')).includes('Session feedback')],
  ['previous performance is surfaced', e.includes('Previous:')],
  ['previous performance is only copied on explicit set completion', e.includes('if(!s.wt&&previousSet?.wt!=null)')],
  ['today state is styled in History', e.includes("today?'today':''") && read('index.html').includes('button.today')],
  ['completion readiness rating remains', e.includes('How recovered / ready did you feel?')],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log(`\n${checks.length}/${checks.length} static regression checks passed.`);
