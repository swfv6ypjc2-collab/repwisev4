// Staging-only, opt-in viewport inspection. No workout data is collected or sent.
(function () {
  if (!/\/staging\/(?:index\.html)?$/.test(window.location.pathname)) return;
  const colors = { html: '#ff1744', body: '#ff9100', root: '#245bff', scroll: '#00c68a' };
  const id = 'rw-viewport-color-tools';
  const launchSamples = [], launchTime = Date.now();
  function sampleLaunch() {
    const viewport = window.visualViewport, stage = document.getElementById('app-stage')?.getBoundingClientRect();
    launchSamples.push(`${Date.now() - launchTime} ms: inner ${window.innerHeight}, visual ${viewport?.height?.toFixed(1) ?? 'n/a'}, root ${stage?.height?.toFixed(1) ?? 'n/a'}`);
  }
  sampleLaunch();
  for (const delay of [250, 750, 1500, 3000]) window.setTimeout?.(sampleLaunch, delay);
  function viewportUnits() {
    const probe = document.createElement('div'), rows = [];
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;box-sizing:content-box;width:0;padding:0;border:0;margin:0;min-height:0;max-height:none;';
    document.body.append(probe);
    try {
      for (const unit of ['100vh', '100lvh', '100dvh', '100svh']) {
        if (!window.CSS?.supports('height', unit)) { rows.push([unit, 'Unsupported']); continue; }
        probe.style.height = unit;
        rows.push([unit, `${probe.getBoundingClientRect().height.toFixed(1)} px`]);
      }
      return rows;
    } finally { probe.remove(); }
  }
  function rect(element) {
    if (!element) return 'Unavailable';
    const r = element.getBoundingClientRect();
    return `height ${r.height.toFixed(1)}, top ${r.top.toFixed(1)}, bottom ${r.bottom.toFixed(1)}`;
  }
  function measure() {
    const html = document.documentElement, body = document.body;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px);';
    body.append(probe);
    try {
      const safe = getComputedStyle(probe), vv = window.visualViewport;
      const meta = name => document.querySelector(`meta[name="${name}"]`)?.content || 'Not set';
      const stage = document.getElementById('app-stage'), scroll = document.getElementById('v');
      return [
        ['Display mode standalone', String(!!window.matchMedia?.('(display-mode: standalone)').matches)],
        ['navigator.standalone', String(navigator.standalone ?? 'Unavailable')],
        ['screen.height', `${screen.height} px`], ['screen.availHeight', `${screen.availHeight} px`],
        ['window.innerHeight', `${window.innerHeight} px`], ['window.outerHeight', `${window.outerHeight} px`],
        ['visualViewport.height', vv ? `${vv.height.toFixed(1)} px` : 'Unavailable'],
        ['visualViewport.offsetTop', vv ? `${vv.offsetTop.toFixed(1)} px` : 'Unavailable'],
        ['documentElement.clientHeight', `${html.clientHeight} px`],
        ['HTML bounds', rect(html)], ['Body bounds', rect(body)], ['Application root bounds', rect(stage)],
        ['Scroll container bounds', rect(scroll)], ['Scroll container clientHeight', scroll ? `${scroll.clientHeight} px` : 'Unavailable'],
        ['Safe area top', safe.paddingTop], ['Safe area bottom', safe.paddingBottom],
        ...viewportUnits(), ...launchSamples.map((value, index) => [`Launch sample ${index + 1}`, value]),
        ['Viewport meta', meta('viewport')], ['Apple capable', meta('apple-mobile-web-app-capable')],
        ['Apple status bar style', meta('apple-mobile-web-app-status-bar-style')], ['Theme color', meta('theme-color')],
        ['Manifest URL', document.querySelector('link[rel="manifest"]')?.href || 'Not set']
      ];
    } finally { probe.remove(); }
  }
  async function audit() {
    const rows = [];
    try {
      const link = document.querySelector('link[rel="manifest"]');
      const response = link && await fetch(link.href, { cache: 'no-store' });
      if (!response?.ok) throw new Error('Manifest unavailable');
      const manifest = await response.json();
      for (const key of ['display', 'start_url', 'scope', 'id', 'background_color', 'theme_color']) rows.push([`Manifest ${key}`, String(manifest[key] ?? 'Not set')]);
    } catch (error) { rows.push(['Manifest audit', String(error.message || error)]); }
    try {
      const reg = await navigator.serviceWorker?.getRegistration(document.baseURI);
      rows.push(['Worker scope', reg?.scope || 'None'], ['Worker script', reg?.active?.scriptURL || 'None'],
        ['Worker state', reg?.active?.state || 'None'], ['Controller', navigator.serviceWorker?.controller?.scriptURL || 'None']);
      if ('caches' in window) {
        const names = (await caches.keys()).filter(name => name.startsWith('repwise-'));
        rows.push(['REPWISE cache names on this origin', names.join(', ') || 'None']);
        const scoped = names.filter(name => name.startsWith('repwise-staging-') || /^repwise-v\d/.test(name));
        for (const name of scoped) {
          const cache = await caches.open(name);
          const present = [];
          for (const file of ['index.html', 'mobile.css', 'mobile.js', 'viewport-diagnostics.js', 'manifest.json']) {
            if (await cache.match(new URL(file, document.baseURI))) present.push(file);
          }
          if (present.length) rows.push([`${name} staging assets`, present.join(', ')]);
        }
      }
    } catch (error) { rows.push(['Worker/cache audit', String(error.message || error)]); }
    return rows;
  }
  let diagnosticObserver=null;
  function setColors(enabled) {
    document.getElementById(id)?.remove();
    document.documentElement.style.removeProperty('--rw-diagnostic-bottom');
    diagnosticObserver?.disconnect();diagnosticObserver=null;
    document.getElementById(id + '-style')?.remove();
    document.documentElement.classList.toggle('rw-viewport-colors', enabled);
    if (!enabled) return;
    const style = document.createElement('style');
    style.id = id + '-style';
    const layers = ['all', 'html', 'body', 'root', 'scroll'];
    let layer = 'all';
    const selectors = { html: 'html.rw-viewport-colors', body: 'html.rw-viewport-colors body',
      root: 'html.rw-viewport-colors #app-stage', scroll: 'html.rw-viewport-colors #v' };
    function paintLayers() {
      style.textContent = Object.keys(colors).map(key => `${selectors[key]}{background:${layer === 'all' || layer === key ? colors[key] : 'transparent'}!important}`).join('');
    }
    paintLayers();
    document.head.append(style);
    const banner = document.createElement('aside');
    banner.id = id;
    banner.style.cssText = 'position:fixed;top:calc(max(8px,env(safe-area-inset-top,0px)) + 8px);left:8px;right:8px;z-index:2147482000;background:#161622;color:white;border:1px solid #777;border-radius:12px;padding:8px;font:12px/1.4 system-ui;box-shadow:0 2px 8px #0005';
    const legend = document.createElement('div');
    const updateLegend = () => { legend.textContent = `Viewport colors (${layer}) · HTML red · Body orange · App blue · Scroll green`; };
    updateLegend();
    banner.append(legend);
    for (const [label, action] of [['Next layer', () => { layer = layers[(layers.indexOf(layer) + 1) % layers.length]; paintLayers(); updateLegend(); }],
      ['Measurements', () => window.openRepwiseDiagnostics?.()], ['Exit colors', () => setColors(false)]]) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label;
      button.style.cssText = 'color:white;background:#38384a;border:1px solid #777;border-radius:8px;padding:5px 9px;margin:5px 5px 0 0;font:inherit';
      button.addEventListener('click', action); banner.append(button);
    }
    document.body.append(banner);
    const position=()=>document.documentElement.style.setProperty('--rw-diagnostic-bottom',banner.getBoundingClientRect().bottom+'px');
    position();if(typeof ResizeObserver==='function'){diagnosticObserver=new ResizeObserver(position);diagnosticObserver.observe(banner);}

  }
  window.repwiseViewportDiagnostics = { measure, audit, setColors };
  window.repwiseViewportMeasurements = measure;
})();
