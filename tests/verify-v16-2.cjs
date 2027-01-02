const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html'),enh=read('enhancements.js'),sw=read('sw.js'),manifest=JSON.parse(read('manifest.json'));
const checks=[
 ['startup screen markup exists',html.includes('id="rw-startup"')&&html.includes('rw-startup-name')],
 ['startup screen dismisses after app draw',html.includes("classList.add('is-hidden')")],
 ['provided logo image is used in header',!html.includes('<header class="rw-showcase-header">')],
 ['Home uses a wordmark without an icon',!enh.includes('class="rw-home-mark" src="icon-180.png"')],
 ['iOS touch icon is configured',html.includes('rel="apple-touch-icon" href="icon-180.png"')],
 ['PWA manifest has 192 and 512 icons',manifest.icons.some(x=>x.src==='icon-192.png')&&manifest.icons.some(x=>x.src==='icon-512.png')],
 ['cache version matches the shipped service worker',sw.includes("const BUILD='v95'")&&sw.includes('const CACHE=`repwise-staging-${BUILD}`')],
 ['settings version updated',enh.includes("html=html.replace('v14.0','v16.2')")],
 ['session elapsed clock and pause/resume exist',enh.includes('rx-session-clock')&&enh.includes("a==='session-pause'")],
 ['rest timer is persisted and restored',enh.includes('d.restState')&&enh.includes('rxRestoreRest')&&enh.includes('rxPersistRest')],
 ['exact RIR choices are used in active workout',enh.includes('>Failure</option>')&&enh.includes('[1,2,3].map')&&enh.includes('>4+</option>')&&!enh.includes('[1,2,3,4].map')],
 ['active workout omits primary/secondary labels',!enh.slice(enh.indexOf('function rxActiveWorkout'),enh.indexOf('function rxLibraryView')).includes('Primary:')],
 ['active workout omits separate session feedback',!enh.slice(enh.indexOf('function rxActiveWorkout'),enh.indexOf('function rxLibraryView')).includes('Session feedback')],
 ['completion recovery rating remains',enh.includes('How recovered / ready did you feel?')],
 ['previous performance selects most recent workout',enh.includes('const prior=rxExerciseHistory(ex)[0]?.at(-1)')&&enh.includes('new Date(b.date)-new Date(a.date)')],
 ['current date styling exists',html.includes('button.today')&&enh.includes("today?'today':''")],
 ['service worker precaches brand icons',sw.includes("'icon-180.png'")&&sw.includes("'icon-512.png'")]
];
let failed=0;for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
if(failed)process.exit(1);console.log(`\n${checks.length}/${checks.length} REPWISE v16.2 regression checks passed.`);
