const assert=require('node:assert/strict'),chart=require('../activity-chart.js');
assert.deepEqual(chart.build([]),[]);
assert.deepEqual(chart.build([['bad',3],['2026-01-01',0]]),[]);
assert.deepEqual(chart.build([['2026-01-02',2],['2026-01-01',1]]),[
  {start:'2026-01-01',end:'2026-01-01',count:1},
  {start:'2026-01-02',end:'2026-01-02',count:2}
]);
const entries=Array.from({length:31},(_,i)=>['2026-01-'+String(i+1).padStart(2,'0'),i+1]);
const rows=chart.build(entries);
assert.equal(rows.length,7);
assert.equal(rows.reduce((n,r)=>n+r.count,0),496);
assert.equal(rows[0].start,'2026-01-01');assert.equal(rows.at(-1).end,'2026-01-31');
assert.match(chart.label({start:'2026-12-31',end:'2027-01-01'},'en-US'),/2026.*2027/);
assert.match(chart.label({start:'2026-01-01',end:'2026-01-01'},'en-US',true),/2026/);
const records=[
  {day:'2026-03-07',value:4},{day:'2026-03-08',value:6},
  {day:'2026-03-08',value:2},{day:'2026-03-10',value:null},
  {day:'2026-03-11',value:99},{day:'invalid',value:99}
];
const bins=chart.series(records,7,'2026-03-10',8);
assert.equal(bins.length,7);
assert.equal(bins[0].start,'2026-03-04');
assert.equal(bins.at(-1).end,'2026-03-10');
assert.equal(bins.reduce((n,b)=>n+b.value,0),12);
assert.equal(bins.reduce((n,b)=>n+b.records.length,0),4);
assert.equal(bins.at(-1).known,false);
assert.equal(bins.find(b=>b.start==='2026-03-08').value,8);
const years=chart.series([{day:'2024-02-29',value:0},{day:'2026-12-31',value:10}],'all','2027-01-01',10);
assert.equal(years[0].start,'2024-02-29');
assert.equal(years.at(-1).end,'2027-01-01');
assert.equal(years.reduce((n,b)=>n+b.value,0),10);
assert.equal(years[0].known,true);
assert.deepEqual(chart.series([{day:'2028-01-01',value:1}],30,'2027-01-01'),[]);
assert.deepEqual(chart.series([{day:'2026-01-01',value:1}],7,'2027-01-01'),[]);
console.log('PASS labelled activity chart, sparse and grouped histories, counts and year boundaries');
