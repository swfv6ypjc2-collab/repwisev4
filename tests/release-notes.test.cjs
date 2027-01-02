const assert=require('node:assert/strict');
const fs=require('node:fs');
const releases=require('../release-notes.js');
const sw=fs.readFileSync('sw.js','utf8');
const update=fs.readFileSync('pwa-update.js','utf8');
const workflow=fs.readFileSync('.github/workflows/repwise.yml','utf8');
let count=0;
function check(name,fn){fn();count++;console.log('PASS '+name);}
function storage(){const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};}
check('each staging release has a unique version, real date and concise notes',()=>{
  const entries=releases.entries('staging');assert.ok(entries.length>=3);
  assert.equal(new Set(entries.map(x=>x.version)).size,entries.length);
  for(const x of entries){assert.match(x.version,/^v\d+(\.\d+)*$/);assert.match(x.date,/^\d{4}-\d\d-\d\d$/);assert.equal(new Date(x.date).toISOString().slice(0,10),x.date);assert.ok(x.summary);assert.ok(Object.values(x.changes).some(a=>a.length));}
});
check('staging build and worker assets include release metadata',()=>{
  const build=/const BUILD='([^']+)'/.exec(sw)[1];assert.ok(releases.find('staging',build));
  assert.equal(releases.entries('staging')[0].version,build);
  assert.ok(sw.includes("importScripts('./release-notes.js')"));assert.ok(sw.includes("'release-notes.js'"));
  assert.ok(fs.readFileSync('.github/workflows/deploy-setvu-production.yml','utf8').includes('build-setvu.cjs production'));
});
check('channel histories are independent',()=>{
  assert.equal(releases.channelForPath('/repwisev4/staging/'),'staging');
  assert.equal(releases.channelForPath('/repwisev4/'),'production');
  assert.equal(releases.find('production','v89'),null);
});
check('dismissal persists through reopening until exactly 24 hours',()=>{
  const s=storage(),now=1800000000000;releases.defer(s,'staging','v90',now);
  assert.equal(releases.due(s,'staging','v90',now+releases.DAY-1),false);
  assert.equal(releases.due(s,'staging','v90',now+releases.DAY),true);
  assert.equal(releases.due(s,'staging','v90',now+2*releases.DAY),true);
});
check('new releases and channels have independent reminders',()=>{
  const s=storage();releases.defer(s,'staging','v90',1000);
  assert.equal(releases.due(s,'staging','v91',1001),true);
  assert.equal(releases.due(s,'production','v90',1001),true);
  releases.defer(s,'staging','v91',1001);releases.clear(s,'staging','v90');
  assert.equal(releases.due(s,'staging','v91',1002),false);
  assert.equal(releases.due(s,'staging','v90',1002),true);
});
check('invalid storage and clock changes recover safely',()=>{
  const s=storage();s.setItem(releases.REMINDER_KEY,'invalid');assert.equal(releases.due(s,'staging','v90',100),true);
  releases.defer(s,'staging','v90',200);assert.equal(releases.due(s,'staging','v90',100),true);
  const blocked={getItem(){throw Error();},setItem(){throw Error();}};
  assert.equal(releases.due(blocked,'staging','v90',100),true);releases.defer(blocked,'staging','v90',100);
});
check('manual review, safety checks and return-home handoff remain wired',()=>{
  assert.match(update,/window\.checkRepwiseUpdate/);assert.match(update,/REPWISE_GET_RELEASE/);
  assert.match(update,/if \(!current\.safe\)/);assert.match(update,/repwise\.update\.return-home/);
  assert.match(update,/releases\.defer/);assert.match(update,/releases\.clear/);
});
console.log('RELEASE_NOTES '+JSON.stringify({passed:count,failed:0}));
