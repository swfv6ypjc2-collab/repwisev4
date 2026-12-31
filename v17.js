/* Home anatomy shares the same renderer as the full-screen anatomy views.
   Only one WebGL context is mounted on Home at a time. */
(()=>{
let mode='recovery';
slides=()=>`<section class="c rx-home-anatomy" id="car">
 <div class="seg" role="group" aria-label="Home anatomy mode">
  <button data-home-anatomy="recovery" class="${mode==='recovery'?'on':''}" aria-pressed="${mode==='recovery'}">Recovery</button>
  <button data-home-anatomy="trained" class="${mode==='trained'?'on':''}" aria-pressed="${mode==='trained'}">Most Trained</button>
 </div><div id="a3d" class="rw-3d"></div>
 <button class="rw-secondary-action" data-rx="open|${mode==='trained'?'most-trained':'recovery'}">Open ${mode==='trained'?'Most Trained':'Recovery'}</button>
 </section>`;
function mount(){
 const el=$('car')&&$('a3d');if(!el)return;
 let worked=null;
 if(mode==='trained'){
  const rows=window.RX_TRAINING_DISTRIBUTION?.('7')||[],max=rows[0]?.stimulus||1;worked={};
  for(const r of rows)if(r.group)worked[r.group]={sets:r.sets.toFixed(1),ratio:r.stimulus/max,name:r.name};
 }
 A3D.mount(el,d,worked);
}
const base=draw;draw=function(){base.apply(this,arguments);A3D.prune();mount();};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-home-anatomy]');
 if(b){if(mode===b.dataset.homeAnatomy)return;mode=b.dataset.homeAnatomy;const y=$('v').scrollTop;draw();$('v').scrollTop=y;}
 setTimeout(()=>{if(d.now&&d.now.runningSince===undefined){d.now.runningSince=d.now.start||Date.now();d.now.elapsedMs=0;save();draw();}},0);
});
draw();
})();
