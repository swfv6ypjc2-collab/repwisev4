
/* Shared disclosure behavior. Native details remain usable without JavaScript. */
(function(){
 const active=new WeakMap(),reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.addEventListener('click',e=>{
  const summary=e.target.closest('summary'),details=summary?.parentElement;
  if(!details||details.tagName!=='DETAILS'||details.classList.contains('rw-product-menu')||e.target.closest('button,a,input,select')||!details.animate)return;
  e.preventDefault();
  const previous=active.get(details),start=details.getBoundingClientRect().height;
  const opening=previous?!previous.open:!details.open;
  if(previous){previous.animation.cancel();active.delete(details);}
  details.style.height='';details.style.overflow='';
  if(reduced()){details.open=opening;return;}
  details.open=true;
  const full=details.getBoundingClientRect().height;
  const saved=details.open;details.open=false;
  const closed=details.getBoundingClientRect().height;details.open=saved;
  if(Math.abs(full-closed)<1){details.open=opening;return;}
  details.style.overflow='hidden';
  const animation=details.animate([{height:start+'px'},{height:(opening?full:closed)+'px'}],{duration:220,easing:'cubic-bezier(.2,.75,.25,1)'});
  active.set(details,{animation,open:opening});
  animation.onfinish=()=>{if(active.get(details)?.animation!==animation)return;details.open=opening;details.style.height='';details.style.overflow='';active.delete(details);animation.cancel();};
 },true);
})();
