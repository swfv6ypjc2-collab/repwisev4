// Viewport handling stays independent of workout data and service worker updates.
(function () {
  const viewport = window.visualViewport;
  const root = document.documentElement;
  const scroller = document.getElementById('v');
  const nav = document.getElementById('n');
  let compact = false, lastY = scroller?.scrollTop || 0, direction = 0, travel = 0, frame = 0;
  function setCompact(value) {
    if (compact === value) return;
    compact = value;
    nav?.classList.toggle('rx-nav-compact', value);
    travel = 0;
  }
  function trackScroll() {
    frame = 0;
    if (!scroller || !nav) return;
    const y = Math.max(0, Math.min(scroller.scrollTop, scroller.scrollHeight - scroller.clientHeight));
    const delta = y - lastY;
    lastY = y;
    if (y <= 8) { direction = 0; travel = 0; setCompact(false); return; }
    if (!delta) return;
    const nextDirection = Math.sign(delta);
    if (nextDirection !== direction) { direction = nextDirection; travel = 0; }
    travel += Math.abs(delta);
    if (direction > 0 && y > 32 && travel >= 18) setCompact(true);
    if (direction < 0 && travel >= 10) setCompact(false);
  }
  scroller?.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(trackScroll);
  }, { passive: true });
  nav?.addEventListener('focusin', () => setCompact(false));
  // Read-only measurements for the staging diagnostics panel. No viewport
  // dimensions are sent anywhere or used to guess a physical screen height.
  window.repwiseViewportMeasurements = function () {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;box-sizing:content-box;border:0;width:0;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);';
    document.body.append(probe);
    try {
      const style = getComputedStyle(probe);
      const safe = style.paddingTop + ' top / ' + style.paddingBottom + ' bottom';
      const unit = value => {
        if (!window.CSS?.supports('height', value)) return 'Unsupported';
        probe.style.height = value;
        return Math.round(probe.getBoundingClientRect().height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) + ' px';
      };
      const stage = document.getElementById('app-stage')?.getBoundingClientRect();
      const bar = nav?.getBoundingClientRect();
      return [
        ['Display mode', navigator.standalone || window.matchMedia?.('(display-mode: standalone)').matches ? 'Standalone' : 'Browser'],
        ['Screen height', screen.height + ' px'], ['Window inner height', innerHeight + ' px'],
        ['Document height', root.clientHeight + ' px'], ['Visual viewport', viewport ? Math.round(viewport.height) + ' px' : 'Unavailable'],
        ['Viewport units', unit('100vh') + ' vh / ' + unit('100dvh') + ' dvh / ' + unit('100svh') + ' svh'],
        ['Safe area', safe], ['Shell bottom', stage ? Math.round(stage.bottom) + ' px' : 'Unavailable'],
        ['Navigation bottom', bar ? Math.round(bar.bottom) + ' px' : 'Unavailable']
      ];
    } finally { probe.remove(); }
  };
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
