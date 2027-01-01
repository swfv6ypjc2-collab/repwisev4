const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const H=require('../history-calendar.js');
let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name);}
check('calendar months include leap days and Monday alignment',()=>{
  assert.equal(H.calendarMonth(2024,1).days.length,29);
  assert.equal(H.calendarMonth(2023,1).days.length,28);
  assert.equal(H.calendarMonth(2024,0).offset,0);
  assert.equal(H.calendarMonth(2023,0).offset,6);
});
check('local date strings and invalid records are handled safely',()=>{
  assert.equal(H.dayKey('2024-02-29'),'2024-02-29');
  for(const value of ['2023-02-29','2024-13-01',null,undefined,'bad'])assert.equal(H.dayKey(value),'');
  const records=[{date:'2024-02-29'},{date:'2024-02-29'},{date:'bad'}];
  assert.equal(H.groupRecords(records).get('2024-02-29').length,2);
  assert.equal(H.groupRecords(records).size,1);
});
check('local midnight and DST boundaries follow the device time zone',()=>{
  const code="const H=require('./history-calendar.js');console.log(JSON.stringify(['2024-03-10T07:30:00Z','2024-03-10T05:30:00Z','2024-11-03T06:30:00Z'].map(H.dayKey)))";
  const run=TZ=>JSON.parse(execFileSync(process.execPath,['-e',code],{cwd:process.cwd(),env:{...process.env,TZ},encoding:'utf8'}));
  assert.deepEqual(run('America/New_York'),['2024-03-10','2024-03-10','2024-11-03']);
  assert.deepEqual(run('America/Los_Angeles'),['2024-03-09','2024-03-09','2024-11-02']);
});
check('annual view has twelve months, real records and escaped names',()=>{
  const year=new Date().getFullYear(), records=[{id:'x',name:'<unsafe>',date:year+'-01-01',sets:[{}, {w:true}]},{id:'y',name:'Second',date:year+'-01-01',sets:[]}];
  const html=H.render(records,new Date(year,0,1).toDateString());
  assert.equal((html.match(/class="rw-hc-month"/g)||[]).length,12);
  assert.equal((html.match(/data-hc="day"/g)||[]).length,(new Date(year+1,0,1)-new Date(year,0,1))/86400000);
  assert.ok(html.includes('&lt;unsafe&gt;')&&!html.includes('<unsafe>'));
  assert.ok(html.includes('2 workouts')&&html.includes('1 active day')&&html.includes('Workouts on this date'));
  assert.ok(html.includes('Second')&&html.includes('1 working set'));
});
check('selected empty days and recent history remain distinct',()=>{
  const html=H.render([],new Date(2024,1,29).toDateString());
  assert.ok(html.includes('No workouts recorded on this date.')&&html.includes('Show recent'));
  assert.ok(H.render([],'').includes('Recent workouts'));
});
console.log('HISTORY_CALENDAR '+JSON.stringify({passed,failed:0}));
