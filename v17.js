/* v18: two-card swipe (Recovery, Most Trained) sharing one 3D model, plus workout clock. */
(()=>{
let page=0;
slides=()=>`<div class="rw-car" id="car"><section class="c"><b>Recovery</b><div class="rw-3d" id="a3d"></div></section><section class="c"><b>Most trained · 7 days</b><div class="rw-3d" id="a3d-mt"></div><div id="mt-list"></div></section></div><div class="rw-dots">${['Recovery','Most trained'].map((n,i)=>`<button data-page="${i}" aria-label="${n}" class="${i===page?'on':''}"></button>`).join('')}</div>`;
const css=document.createElement('style');
css.textContent=`.rw-car{display:flex;align-items:flex-start;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.rw-car>section{flex:0 0 100%;scroll-snap-align:start;margin:0;min-width:0}
.rw-3d canvas{height:340px!important;max-height:340px!important;width:100%;touch-action:pan-y}.rw-3d .seg{margin:8px 0}.rw-3d p{margin:6px 0;font-size:12px}.rw-3d .f{padding:4px 0}
.rw-turns{display:flex;justify-content:center;gap:6px;margin:6px 0}.rw-turns button{font-size:12px;padding:6px 12px;min-height:36px}
.rw-dots{display:flex;justify-content:center;margin:2px 0 8px}.rw-dots button{width:32px;height:32px;padding:0;background:none}.rw-dots button::after{content:'';display:block;width:8px;height:8px;margin:auto;border-radius:9px;background:#3f3f4a}.rw-dots button.on::after{background:#8B5CF6}
#mt-list{display:flex;flex-wrap:wrap;gap:6px}#mt-list span{background:#1F1F2A;border-radius:99px;padding:5px 10px;font-size:12px}
#v>.f:has(#rx-session-clock){position:sticky;top:0;z-index:20;background:#09090D;padding:10px 0;box-shadow:0 -34px 0 #09090D,0 -68px 0 #09090D}
#rx-session-clock{font-size:22px!important;white-space:nowrap;font-weight:700;color:#C4B5FD!important;font-variant-numeric:tabular-nums}`;
document.head.append(css);
/* primary muscles count 1 set, secondary muscles count their exercise weighting; warm-ups excluded */
function trained(){const n={};(d.past||[]).filter(w=>Date.now()-new Date(w.date)<6048e5).forEach(w=>(w.sets||[]).filter(s=>!s.w&&!s.warmup).forEach(s=>RX_WEIGHTS(s.ex,s.m).forEach(x=>n[x.m]=(n[x.m]||0)+x.w)));return Object.entries(n).sort((a,b)=>b[1]-a[1])}
function mount(){
 const car=$('car');if(!car)return;
 A3D.mount($('a3d'),d);
 const top=trained(),max=top[0]?.[1]||1,worked={};
 for(const[m,c]of top)for(const id of m==='Back'?['lats','traps','lower_back']:[m.toLowerCase()])worked[id]={sets:+c.toFixed(1),ratio:c/max,name:m};
 A3D.mount($('a3d-mt'),d,worked);
 $('mt-list').innerHTML=top.slice(0,4).map(([m,c])=>`<span>${esc(m)} ${+c.toFixed(1)}</span>`).join('')||'<p class="m">Finish a workout to see this.</p>';
 car.scrollLeft=page*(car.clientWidth+10);
 car.onscroll=()=>{page=Math.round(car.scrollLeft/(car.clientWidth+10));document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('on',+b.dataset.page===page))};
}
/* the earlier draw() code mounts #a3d itself, so mount both cards after it runs */
const base=draw;draw=function(){base.apply(this,arguments);mount()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-page]'),car=$('car');if(b&&car)car.scrollTo({left:+b.dataset.page*(car.clientWidth+10),behavior:'smooth'})});
const clock=()=>{if(d.now&&d.now.runningSince===undefined){d.now.runningSince=d.now.start||Date.now();d.now.elapsedMs=0;save();draw()}};
document.addEventListener('click',()=>setTimeout(clock,0));
draw();clock();
})();
