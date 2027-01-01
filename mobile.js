// Viewport handling stays independent of workout data and service worker updates.
(function () {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const scroller = document.getElementById('v');
  const nav = document.getElementById('n');
  // One unit of travel spans the full size range. Keep the current value on
  // reversal and when scrolling stops, so the pill tracks the finger.
  const navTravel = 140;
  let progress = 1, target = 1, lastY = scroller?.scrollTop || 0, frame = 0, lastTime = 0;
  const clamp = value => Math.max(0, Math.min(1, value));
  function paint(value) {
    progress = clamp(value);
    nav?.style.setProperty('--rw-nav-progress', String(progress));
  }
  function tick(time) {
    frame = 0;
    if (!scroller || !nav) return;
    const y = Math.max(0, Math.min(scroller.scrollTop, scroller.scrollHeight - scroller.clientHeight));
    const delta = y - lastY;
    lastY = y;
    if (delta) target = clamp(Math.max(1 - y / navTravel, target - delta / navTravel));
    // A short time-based filter softens noisy scroll samples while retaining
    // proportional positioning and immediate reversal from the current value.
    const elapsed = lastTime ? Math.min(32, Math.max(1, time - lastTime)) : 16;
    lastTime = time;
    const next = progress + (target - progress) * (1 - Math.exp(-elapsed / 32));
    if (Math.abs(target - next) < .001) { paint(target); lastTime = 0; return; }
    paint(next);
    frame = requestAnimationFrame(tick);
  }
  paint(1);
  scroller?.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: true });
  nav?.addEventListener('focusin', () => { target = 1; paint(1); });
  function syncDisplayMode() {
    root.classList.toggle('rx-standalone', !!navigator.standalone || !!window.matchMedia?.('(display-mode: standalone)').matches);
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.content = root.dataset.theme === 'light' ? '#F4F4F7' : '#09090D';
  }
  syncDisplayMode();
  new MutationObserver(syncDisplayMode).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  function sync() {
    const editing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    const keyboard = !!viewport && editing && window.innerHeight - viewport.height > 100;
    root.classList.toggle('rx-keyboard', keyboard);
    if (keyboard) {
      root.style.setProperty('--rx-visual-height', viewport.height + 'px');
      root.style.setProperty('--rx-visual-top', viewport.offsetTop + 'px');
    } else {
      root.style.removeProperty('--rx-visual-height');
      root.style.removeProperty('--rx-visual-top');
    }
  }
  viewport?.addEventListener('resize', sync);
  viewport?.addEventListener('scroll', sync);
  window.addEventListener('resize', sync);
  document.addEventListener('focusin', sync);
  document.addEventListener('focusout', () => setTimeout(sync, 0));
})();
