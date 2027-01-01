const a=require('node:assert/strict'),fs=require('node:fs');const s=fs.readFileSync('enhancements.js','utf8');const home=s.slice(s.indexOf('rxHomeCompact=function(){'),s.indexOf("window.addEventListener('click'",s.indexOf('rxHomeCompact=function(){')));
for(const x of ['rxWeekOverview()','rw-home-summary','Last session','Muscle recovery','id="a3d"','rxHomeNotes()','daysSince','continue-session'])a.ok(home.includes(x),x);
for(const x of ['rxHomeProgress()','rxInsightPreview()','open|bodyweight'])a.ok(!home.includes(x),x);
a.ok(s.includes('function rxHomeNotes()')&&s.includes('note-save')&&s.includes('note-delete'));
console.log('PASS concise Home overview, weekly tracker, recovery map, notes and primary action');
