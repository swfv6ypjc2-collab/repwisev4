const a=require('node:assert/strict'),fs=require('node:fs'),read=f=>fs.readFileSync(f,'utf8');
const dock=read('rest-overlay.js'),css=read('refinements.css'),app=read('enhancements.js');
for(const token of ['data-dock-toggle','setExpanded','mini.inert','detail.inert','RW_DOCK','aria-expanded','rest-pause','session-pause'])a.ok(dock.includes(token),token);
a.doesNotMatch(dock,/RW_OPEN_ACTIVE_WORKOUT/);
a.match(app,/workout:d\.now\?\{time:clock,paused:!d\.now\.runningSince\}/);
a.match(app,/rest:d\.now&&left>0/);
a.match(css,/--rw-nav-inset:5px/);a.match(css,/width:calc\(\(100% - 2 \* var\(--rw-nav-inset\)\)\/4\)/);
a.match(css,/prefers-reduced-motion:reduce/);a.match(css,/cubic-bezier\(\.22,1\.08,\.36,1\)/);
console.log('PASS independent timer state, aligned navigation geometry, subtle spring and reduced motion');