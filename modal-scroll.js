/* Shared scroll and interaction lock for dialogs and custom modal sheets. */
(function(root){
  'use strict';
  const locks = [];
  let saved = null, touch = null;
  function lock(surface){
    if(!surface) return ()=>{};
    if(!locks.length){
      const stage=document.getElementById('app-stage'), view=document.getElementById('v');
      saved={stage,view,inert:stage?.inert,top:view?.scrollTop||0,left:view?.scrollLeft||0,x:window.scrollX,y:window.scrollY};
      document.documentElement.classList.add('rw-modal-locked');
      if(stage)stage.inert=true;
    }
    const entry={surface};locks.push(entry);
    let released=false;
    return ()=>{
      if(released)return;released=true;
      const index=locks.indexOf(entry);if(index>=0)locks.splice(index,1);
      touch=null;
      if(locks.length||!saved)return;
      const state=saved;saved=null;
      if(state.stage)state.stage.inert=state.inert;
      document.documentElement.classList.remove('rw-modal-locked');
      if(state.view?.isConnected){
        const behavior=state.view.style.scrollBehavior;state.view.style.scrollBehavior='auto';
        state.view.scrollTop=state.top;state.view.scrollLeft=state.left;state.view.style.scrollBehavior=behavior;
      }
      if(window.scrollX!==state.x||window.scrollY!==state.y)window.scrollTo(state.x,state.y);
    };
  }
  function open(dialog){
    if(dialog.open)return;
    dialog.classList.add('rw-modal-surface');
    const focus=document.activeElement,release=lock(dialog),nativeClose=dialog.close;
    const observer=new MutationObserver(()=>{if(!dialog.isConnected)finish();});
    const finish=()=>{
      observer.disconnect();dialog.removeEventListener('close',onClose);
      if(dialog.close===wrapped)delete dialog.close;
      release();
      const top=locks[locks.length-1]?.surface;
      if(focus?.isConnected&&(!top||top.contains(focus)))focus.focus({preventScroll:true});
    };
    const onClose=()=>{if(!dialog.open)finish();};
    const wrapped=typeof nativeClose==='function'?function(...args){
      const result=nativeClose.apply(dialog,args);
      if(!dialog.open)finish();
      return result;
    }:null;
    if(wrapped)dialog.close=wrapped;
    observer.observe(document.body,{childList:true,subtree:true});
    dialog.addEventListener('close',onClose);
    try{if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');}
    catch(error){finish();throw error;}
  }
  // iOS can chain an overscroll gesture even with overflow hidden on the root.
  // Allow scrolling only when a scrollable ancestor inside the top sheet can move.
  document.addEventListener('touchstart',event=>{
    if(!locks.length||event.touches.length!==1){touch=null;return;}
    const t=event.touches[0];touch={x:t.clientX,y:t.clientY};
  },{capture:true,passive:true});
  document.addEventListener('touchmove',event=>{
    if(!locks.length)return;
    const surface=locks[locks.length-1].surface, t=event.touches[0];
    if(!t||!surface.contains(event.target)){if(event.cancelable)event.preventDefault();return;}
    if(!touch){if(event.cancelable)event.preventDefault();return;}
    const dy=t.clientY-touch.y,dx=t.clientX-touch.x;touch={x:t.clientX,y:t.clientY};
    if(Math.abs(dx)>Math.abs(dy)||!dy)return;
    for(let el=event.target.nodeType===1?event.target:event.target.parentElement;el&&surface.contains(el);el=el.parentElement){
      const overflow=getComputedStyle(el).overflowY;
      if(/auto|scroll/.test(overflow)&&el.scrollHeight>el.clientHeight+1){
        if((dy>0&&el.scrollTop>0)||(dy<0&&el.scrollTop+el.clientHeight<el.scrollHeight-1))return;
      }
      if(el===surface)break;
    }
    if(event.cancelable)event.preventDefault();
  },{capture:true,passive:false});
  for(const type of ['pointerdown','click'])document.addEventListener(type,event=>{
    const surface=locks[locks.length-1]?.surface;
    if(surface&&!surface.contains(event.target)){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  root.RW_MODAL_SCROLL={lock,open};
})(window);
