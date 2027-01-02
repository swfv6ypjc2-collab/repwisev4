const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const channel=process.argv[2];if(!['beta','production'].includes(channel))throw Error('Choose beta or production');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.argv[3]||path.join(root,'dist-setvu',channel));
if(out===root||out.startsWith(root+path.sep)&&!out.startsWith(path.join(root,'dist-setvu')+path.sep))throw Error('Invalid output');
fs.mkdirSync(out,{recursive:true});
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const assets=vm.runInNewContext(sw.match(/const ASSETS=(\[[^\n]+?\]);/)[1]);
for(const asset of [...assets,'sw.js']){if(asset==='./')continue;let src=asset,dst=asset;
 if(asset==='repwise-logo.svg'){src='branding/setvu-logo.svg';dst='setvu-logo.svg';}
 if(/^icon-(180|192|512)\.png$/.test(asset))src='branding/'+channel+'/'+asset;
 if(asset==='manifest.json')src='branding/'+channel+'/manifest.json';
 let data=fs.readFileSync(path.join(root,src));
 if(/\.(html|js|css|json|svg)$/.test(dst)&&dst!=='body.js'){
  let s=data.toString('utf8').replace(/REPWISE\b/g,'SETVU').replaceAll('repwise-logo.svg','setvu-logo.svg').replaceAll('repwise-data.json','setvu-data.json');
  if(dst==='sw.js')s=s.replace(/const BUILD='[^']+'/,"const BUILD='"+(channel==='beta'?'v102':'v97')+"'").replaceAll('repwise-staging-','setvu-'+channel+'-');
  if(dst==='release-notes.js'){
   s=s.replace(/function channelForPath\(path\) \{[^\n]+\}/,"function channelForPath(path) { return '"+(channel==='beta'?'staging':'production')+"'; }");
   if(channel==='beta')s=s.replace('    staging: [',"    staging: [{version:'v99',date:'2027-01-02',summary:'A simpler Home, improved workout editing and clearer recovery details.',changes:{features:['Switch between Recovery Overview and Needs Recovery on Home.','Edit sets, warm-ups and session feedback in a compact editor.','Review estimated muscle recovery and relative exercise impact.'],visual:['Simplified Today’s Workout, the weekly overview and Last Session.','Refined workout editing controls and swipe-to-delete with undo.','Improved anatomy framing and added recovery summaries with impact-ranked activity.'],performance:[],fixes:[]}},{version:'v98',date:'2027-01-02',summary:'Refined recovery views and workout detail presentation.',changes:{features:[],visual:['Matched Home and Recovery anatomy sizing and unified their legends and controls.' ,'Opened session anatomy at full size with a compact muscle-role legend.' ,'Added compact recovery progress rows and an explanation of the estimate.'],performance:[],fixes:[]}},{version:'v97',date:'2027-01-02',summary:'Reliable workout recovery after reload.',changes:{features:[],visual:[],performance:[],fixes:['Corrected offline navigation on the Beta host.']}},{version:'v96',date:'2027-01-02',summary:'Introducing SETVU Beta.',changes:{features:[],visual:['New SETVU branding.'],performance:[],fixes:[]}},");
  }
  if(dst==='release-notes.js'&&channel==='beta')s=s.replace("{version:'v99'", "{version:'v100',date:'2027-01-02',summary:'A simpler Home and a centralized, adaptive recovery experience.',changes:{features:['Review proportional exercise contributions and record optional soreness feedback.','Access body weight and quick actions from Home.'],visual:['Removed the Home anatomy preview and added compact recovery summaries.','Added shared Recovery details and restored group-focused anatomy framing.'],performance:[],fixes:['Aligned weekly completion indicators with the logged workout count.']}},{version:'v99'");
  if(dst==='release-notes.js'&&channel==='beta')s=s.replace("{version:'v100'", "{version:'v101',date:'2027-01-02',summary:'Refined recovery selection and anatomy transitions.',changes:{features:['Search and sort muscle groups in Recovery.'],visual:['See a compact summary after the camera settles, then open details when needed.','Refined contribution bars and bodyweight controls.'],performance:[],fixes:['Restored original group-focused camera framing and preserved selection when collapsing details.']}},{version:'v100'");
  if(dst==='release-notes.js'&&channel==='beta')s=s.replace("{version:'v101'", "{version:'v102',date:'2027-01-02',summary:'A compact interactive Home Recovery card and clearer recovery estimates.',changes:{features:['Suggest local exercise matches during custom exercise creation.','Record pain separately from soreness feedback.'],visual:['Matched the Home Recovery card proportions and framed the anatomy preview.','Aligned the recovery ring, estimated time and compact muscle status rows.'],performance:[],fixes:['Keep recovery ranges conservative and compare check-ins before describing estimates as personalized.','Preserve selection when switching muscles and improve exercise mapping.']}},{version:'v101'");  if(dst==='product.css')s+='\n.rw-product-home-head h1{display:inline-block}.rw-product-home-head h1::after{content:"";display:block;width:42%;height:3px;border-radius:3px;background:#8B5CF6;margin-top:3px}\n';
  data=Buffer.from(s);
 }
 const target=path.join(out,dst);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data);
}
console.log('Built SETVU '+channel+' at '+out);
