// Viewport handling stays independent of workout data and service worker updates.
(function () {
  const viewport = window.visualViewport;
  const root = document.documentElement;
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
