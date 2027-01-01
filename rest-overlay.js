/* Rest controls float over the page. The timer itself remains owned by the workout. */
(function () {
  const host = document.getElementById('r');
  const nav = document.getElementById('n');
  const stage = document.getElementById('app-stage');
  const root = document.documentElement;
  if (!host || !nav || !stage) return;

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.id = 'rw-rest-nav-toggle';
  toggle.hidden = true;
  toggle.setAttribute('aria-controls', 'n');
  stage.appendChild(toggle);
  const home = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/></svg>';
  const collapse = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  let active = false, expanded = false, lastCard = null, lastRect = null;
  function render() {
    if (active) root.dataset.restNav = expanded ? 'expanded' : 'collapsed';
    else delete root.dataset.restNav;
    toggle.hidden = !active;
    toggle.innerHTML = expanded ? collapse : home;
    toggle.setAttribute('aria-label', expanded ? 'Collapse navigation' : 'Expand navigation');
    toggle.setAttribute('aria-expanded', String(active && expanded));
    nav.inert = active && !expanded;
  }
  function dismissVisual(card, rect) {
    if (!card || !rect || !card.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ghost = card.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    Object.assign(ghost.style, { position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px', margin: '0', pointerEvents: 'none', zIndex: '28' });
    document.body.appendChild(ghost);
    const animation = ghost.animate([{ opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(6px)' }], { duration: 160, easing: 'ease-out' });
    animation.finished.then(() => ghost.remove(), () => ghost.remove());
  }
  function sync() {
    const card = host.querySelector('.rw-rest-card');
    if (card) {
      if (!active) { active = true; expanded = false; render(); }
      lastCard = card;
      lastRect = card.getBoundingClientRect();
    } else if (active) {
      dismissVisual(lastCard, lastRect);
      active = false; expanded = false; render();
      lastCard = null; lastRect = null;
    }
  }
  toggle.addEventListener('click', () => {
    if (!active) return;
    expanded = !expanded;
    render();
    if (lastCard) lastRect = lastCard.getBoundingClientRect();
  });
  new MutationObserver(sync).observe(host, { childList: true });
  sync();
})();