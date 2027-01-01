/* Local-only test dashboard. Start with node dev/dashboard.cjs [--run] [--headed]. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),dir=process.env.REPWISE_DEV_DIR||path.join(os.tmpdir(),'repwise-dev-dashboard');
fs.mkdirSync(dir,{recursive:true});const progress=path.join(dir,'progress.json'),browserProgress=path.join(dir,'browser.json'),report=path.join(dir,'report.json');
let task='Idle',children=[],results=[];
function read(f){try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch{return null;}}
function run(){
 task='Activity, timer and weekly regression';const seed=crypto.randomInt(1,2147483647);
 const child=cp.spawn(process.execPath,['tests/activity-stress.cjs'],{cwd:root,env:{...process.env,REPWISE_SEED:String(seed),REPWISE_PROGRESS_FILE:progress}});children.push(child);
 let output='';child.stdout.on('data',x=>output+=x);child.stderr.pipe(process.stderr);
 child.on('exit',code=>{try{results.push(JSON.parse(output));}catch{results.push({exitCode:code});}fs.writeFileSync(report,JSON.stringify(results,null,2));task='Browser regression';
  const browser=cp.spawn(process.execPath,['tests/nav-week-browser.cjs'],{cwd:root,env:{...process.env,REPWISE_BROWSER_PROGRESS:browserProgress,...(process.argv.includes('--headed')?{REPWISE_HEADED:'1'}:{})},stdio:'inherit',windowsHide:false});children.push(browser);
  browser.on('exit',code=>{results.push({browserExitCode:code});fs.writeFileSync(report,JSON.stringify(results,null,2));task=code?'Browser regression failed':'Complete';});
 });
}
const html='<!doctype html><meta charset="utf-8"><title>REPWISE development tests</title><style>body{background:#11121a;color:#eee;font:16px system-ui;max-width:850px;margin:40px auto;padding:16px}section{background:#20212b;padding:18px;margin:12px 0;border-radius:16px}progress{width:100%;accent-color:#a78bfa}pre{white-space:pre-wrap;color:#bdb8d1}small{color:#aaa}</style><h1>REPWISE development tests</h1><small>Local development only</small><section><h2 id="task"></h2><progress id="bar" max="1000000"></progress><p id="counts"></p></section><section><h2>Browser checks</h2><pre id="browser"></pre></section><section><h2>Completed runs</h2><pre id="report"></pre></section><script>async function refresh(){try{const x=await(await fetch("/status")).json(),p=x.progress||{};document.querySelector("#task").textContent=x.task;document.querySelector("#bar").value=(p.passed||0)+(p.failed||0);document.querySelector("#counts").textContent="Passed "+(p.passed||0)+" · Failed "+(p.failed||0)+" · Target 1,000,000 · "+(p.task||"Waiting");document.querySelector("#browser").textContent=JSON.stringify(x.browser,null,2);document.querySelector("#report").textContent=JSON.stringify(x.report,null,2);}catch{}}refresh();setInterval(refresh,1000)</script>';
const server=http.createServer((req,res)=>{if(req.url==='/status'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({task,progress:read(progress),browser:read(browserProgress),report:read(report)}));}res.setHeader('Content-Type','text/html');res.end(html);});
server.listen(Number(process.env.REPWISE_DEV_PORT||4179),'127.0.0.1',()=>{console.log('Local dashboard http://127.0.0.1:'+server.address().port);if(process.argv.includes('--run'))run();});
process.on('SIGINT',()=>{for(const c of children)c.kill();server.close();process.exit();});
