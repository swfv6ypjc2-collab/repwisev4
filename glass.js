/* Approximate the color of the surface beneath each overlay. This reads only
   CSS background colors, never pixels, images, or stored workout data. */
(function () {
  const root = document.documentElement;
  const scroller = document.getElementById('v');
  const host = document.getElementById('r');
  const nav = document.getElementById('n');
  if (!scroller || !host || !nav) return;
  let pending = 0, frame = 0;
  const clamp = x => Math.max(0, Math.min(1, x));
  function luminance(color) {
    const values = color.match(/[\d.]+/g)?.map(Number);
    if (!values || values.length < 3) return null;
    const alpha = values.length > 3 ? values[3] : 1;
    if (alpha < .15) return null;
    const [r,g,b] = values;
    return (r * .2126 + g * .7152 + b * .0722) / 255;
  }
  function sample(x,y, fallback) {
    const stack = document.elementsFromPoint(x,y);
    for (const el of stack) {
      if (!scroller.contains(el) || el === scroller) continue;
      const value = luminance(getComputedStyle(el).backgroundColor);
      if (value !== null) return value;
    }
    return fallback;
  }
  function paint() {
    pending = 0; frame = 0;
    if(root.dataset.restMoving)return;
    const light = root.dataset.theme === 'light';
    for (const el of [nav, host.querySelector('.rw-rest-card')]) {
      if (!el || el.hidden || getComputedStyle(el).visibility === 'hidden') continue;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= innerHeight) continue;
      const y = Math.max(0, Math.min(innerHeight - 1, rect.top + rect.height / 2));
      const fallback = light ? .95 : .08;
      const level = [.22,.5,.78].map(p => sample(Math.max(0, Math.min(innerWidth-1, rect.left+rect.width*p)),y,fallback))
        .reduce((a,b) => a+b,0)/3;
      // Keep a minimum tint for readable controls over unmeasurable images.
      const alpha = light ? .58 + .20 * clamp(1-level) : .46 + .20 * clamp(level);
      const value = String(Math.round(alpha * 20) / 20);
      if (el.style.getPropertyValue('--rw-glass-tint') !== value) el.style.setProperty('--rw-glass-tint', value);
    }
  }
  function schedule() {
    if(root.dataset.restMoving)return;
    clearTimeout(pending);
    if(frame)cancelAnimationFrame(frame);
    pending = setTimeout(() => {frame=requestAnimationFrame(paint);}, 180);
  }
  scroller.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('repwise:statechange', schedule);
  window.addEventListener('repwise:dock-settled', schedule);
  new MutationObserver(schedule).observe(host, {childList:true});
  new MutationObserver(schedule).observe(root, {attributes:true, attributeFilter:['data-theme','data-rest-nav']});
  schedule();
})();
