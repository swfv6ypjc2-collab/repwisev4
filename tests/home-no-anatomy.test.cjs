const assert=require('node:assert/strict'),fs=require('node:fs');
const s=fs.readFileSync('enhancements.js','utf8');
const home=s.slice(s.indexOf('function rxHomeCompact(){'),s.indexOf('function rxCompactWeek(){'));
assert.doesNotMatch(home,/slides\(|id="a3d"|id="car"/);
for(const marker of ['rx-week-strip','rxHomeProgress()','rxInsightPreview()','open|most-trained','open|sessions','open|measurements'])assert.ok(home.includes(marker),marker);
assert.match(s,/function rxUnifiedView\(\)/);
console.log('PASS Home omits anatomy, retains calendar, progress, sessions and Insights access');
