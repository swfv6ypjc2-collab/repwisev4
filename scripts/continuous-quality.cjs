// Local opt-in quality run. Browser profiles and all generated data are isolated.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const duration=Number(process.env.REPWISE_DURATION_MS||1200000);
const log=process.env.REPWISE_QUALITY_LOG||path.join(require('node:os').tmpdir(),'repwise-quality.jsonl');
const start=Date.now();let active=0,cases=0,browsers=0,passed=0,failed=0,round=0;
function record(data){fs.appendFileSync(log,JSON.stringify({at:new Date().toISOString(),...data})+'\n');}
function run(file,seed,extra={}){
 const t=Date.now(),r=cp.spawnSync(process.execPath,[file],{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:4e6,env:{...process.env,REPWISE_SEED:String(seed),...extra}});
 const ms=Date.now()-t;active+=ms;
 const output=(r.stdout||'')+'\n'+(r.stderr||'');
 const ok=r.status===0&&!r.error;
 if(ok)passed++;else failed++;
 const line=output.split('\n').find(x=>x.startsWith('QUALITY_SIMULATION ')||x.startsWith('PRODUCT_BROWSER '));
 let result=null;try{if(line)result=JSON.parse(line.slice(line.indexOf(' ')+1));}catch{}
 if(result?.cases)cases+=result.cases;
 if(result?.passed)browsers++;
 record({round,file,seed,ms,ok,result,error:ok?undefined:output.slice(-2500),activeMs:active,cases,browserChecks:undefined,passedRuns:passed,failedRuns:failed});
}
record({event:'start',duration,seed:Number(process.env.REPWISE_SEED||872340)});
while(Date.now()-start<duration){
 const seed=(Number(process.env.REPWISE_SEED||872340)+round*7919)>>>0;
 run('tests/quality-simulation.cjs',seed,{REPWISE_CASES:'25000'});
 run('tests/product-browser.cjs',seed);
 round++;
}
const summary={event:'complete',wallMs:Date.now()-start,activeMs:active,rounds:round,cases,browserSessions:browsers,passedRuns:passed,failedRuns:failed,log};
record(summary);console.log(JSON.stringify(summary));process.exitCode=failed?1:0;
