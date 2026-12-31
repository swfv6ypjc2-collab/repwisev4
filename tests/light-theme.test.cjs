const assert=require('node:assert/strict'),fs=require('node:fs');
const css=fs.readFileSync('mobile.css','utf8'),viewer=fs.readFileSync('anatomy/viewer.js','utf8'),history=fs.readFileSync('enhancements.js','utf8');
for(const selector of ['.rx-week-strip .today','.seg button:not(.on)','.rx-year-band button','.g button.sel','#rx-insights-panel .c'])assert.ok(css.includes(':root[data-theme="light"] #v '+selector),selector);
assert.ok(viewer.includes("dataset.theme==='light')gl.clearColor"));
assert.ok(!history.includes('data-rx="clear-date"'));assert.ok(history.includes("sel=sel===v?'':v"));
console.log('PASS light-only surfaces, anatomy background and reversible date selection');
