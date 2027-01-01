
/* Shared, interruptible segmented controls. Native buttons retain keyboard semantics. */
(function(){
 const states=new WeakMap();let drag=null,blocked=null;
 const buttons=el=>[...el.children].filter(n=>n.tagName==='BUTTON'&&!n.disabled);
 function selected(bs){return Math.max(0,bs.findIndex(b=>b.classList.contains('on')||b.getAttribute('aria-pressed')==='true'||b.getAttribute('aria-selected')==='true'));}
 function positions(el,bs){const r=el.getBoundingClientRect();return bs.map(b=>{const p=b.getBoundingClientRect();return {x:p.left-r.left,w:p.width,center:p.left+p.width/2};});}
 function paint(st,index,x){
  const p=st.pos[index];if(!p)return;
  st.ind.style.width=p.w+'px';st.ind.style.transform='translate3d('+(x??p.x)+'px,0,0)';
 }
 function refresh(el){
  const bs=buttons(el);if(bs.length<2)return;
  let st=states.get(el);
  if(!st){const ind=document.createElement('span');ind.className='rw-segment-indicator';ind.setAttribute('aria-hidden','true');el.prepend(ind);el.classList.add('rw-segmented');st={el,ind,bs,pos:[]};states.set(el,st);}
  st.bs=bs;if(drag?.st===st&&drag.moved)return;
  st.pos=positions(el,bs);paint(st,selected(bs));
 }
 function scan(node){if(node.nodeType!==1)return;if(node.matches('.seg'))refresh(node);node.querySelectorAll('.seg').forEach(refresh);}
 const observer=new MutationObserver(records=>{
  const changed=new Set();
  for(const r of records){
   if(r.type==='childList'){for(const n of r.addedNodes)scan(n);if(r.target.matches?.('.seg'))changed.add(r.target);}
   else {const el=r.target.closest?.('.seg');if(el)changed.add(el);}
  }
  changed.forEach(refresh);
 });
 function start(){
  document.querySelectorAll('.seg').forEach(refresh);
  observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','aria-pressed','aria-selected']});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.addEventListener('resize',()=>document.querySelectorAll('.seg').forEach(refresh),{passive:true});
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('.seg.rw-segmented'),b=e.target.closest('button');if(!el||!b||e.button!==0)return;
  const st=states.get(el);if(!st||!st.bs.includes(b))return;
  st.pos=positions(el,st.bs);
  const rect=el.getBoundingClientRect(),indicator=st.ind.getBoundingClientRect();
  drag={st,id:e.pointerId,start:e.clientX,y:e.clientY,index:selected(st.bs),left:rect.left,
   initialX:indicator.left-rect.left,initialWidth:indicator.width,moved:false};
 },true);
 document.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag,dx=e.clientX-d.start,dy=e.clientY-d.y;
  if(!d.moved){if(Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx)){drag=null;return;}if(Math.abs(dx)<5)return;
   d.moved=true;d.st.el.classList.add('rw-segment-dragging');d.st.el.setPointerCapture?.(e.pointerId);}
  e.preventDefault();
  const p=d.st.pos,x=Math.max(p[0].x,Math.min(p.at(-1).x,d.initialX+dx));
  paint(d.st,d.index,x);
  const center=d.left+x+d.initialWidth/2;
  d.next=p.reduce((best,v,i)=>Math.abs(v.center-center)<Math.abs(p[best].center-center)?i:best,0);
 },{capture:true,passive:false});
 function end(e,cancel){
  if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(!d.moved)return;
  d.st.el.classList.remove('rw-segment-dragging');
  if(!cancel&&d.next!=null&&d.next!==d.index){blocked=d.st.el;setTimeout(()=>{if(blocked===d.st.el)blocked=null;},0);d.st.bs[d.next].click();}
  refresh(d.st.el);
 }
 document.addEventListener('pointerup',e=>end(e,false),true);
 document.addEventListener('pointercancel',e=>end(e,true),true);
 document.addEventListener('click',e=>{if(blocked&&blocked.contains(e.target)&&e.isTrusted){e.preventDefault();e.stopImmediatePropagation();blocked=null;}},true);
})();
