const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../sw.js'),'utf8');
const handlers={},scope='https://beta.example/';
const context={URL,Response,Request,importScripts(){},self:{registration:{scope},addEventListener(type,fn){handlers[type]=fn;}},caches:{async open(){return {async match(key){const url=String(key);return {url,redirected:url.endsWith('index.html')};}};}}};
vm.runInNewContext(source,context);
async function navigate(url){let response;handlers.fetch({request:{url,method:'GET',mode:'navigate'},respondWith(p){response=p;}});assert(response,'navigation must be handled');return await response;}
(async()=>{for(const url of [scope,scope+'index.html',scope+'?refresh=1']){const response=await navigate(url);assert.equal(response.url,scope);assert.equal(response.redirected,false);}console.log('PASS navigation uses the canonical non-redirected cached response');})().catch(e=>{console.error(e);process.exitCode=1;});
