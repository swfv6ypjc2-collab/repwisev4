(() => {
  'use strict';

  if (!('serviceWorker' in navigator)) return;

  const INSTALLED_KEY = 'repwise.update.installed';
  const DISMISSED_KEY = 'repwise.update.dismissed';
  const APP_PREFIX = new URL('./', document.baseURI).pathname;
  const bridge = window.RepwiseUpdateBridge;
  let registration = null;
  let waitingWorker = null;
  let waitingBuild = '';
  let preparedForActivation = false;
  let activationCommitted = false;
  let controllerReloaded = false;
  let lastCheckAt = 0;
  let checking = false;
  let failureNoticeShown = false;
  let dismissedThisSession = '';
  let panel;
  let statusTimer = 0;
  let manualCheckUntil = 0;

  const style = document.createElement('style');
  style.textContent = `
    #rw-pwa-update-layer{position:fixed;inset:auto 14px calc(14px + env(safe-area-inset-bottom)) 14px;z-index:2147483000;display:flex;justify-content:center;pointer-events:none;font-family:inherit;color:#f8f7fc}
    #rw-pwa-update-layer[hidden]{display:none!important}
    #rw-pwa-update-card{box-sizing:border-box;width:min(100%,460px);padding:18px 18px 16px;border:1px solid #60459b;border-radius:22px;background:#191720;box-shadow:0 18px 50px #0009;pointer-events:auto}
    #rw-pwa-update-card .rw-update-eyebrow{margin:0 0 7px;color:#c5afff;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
    #rw-pwa-update-card h2{margin:0;color:#fff;font-size:19px;line-height:1.25}
    #rw-pwa-update-card p{margin:8px 0 15px;color:#b8b5c3;font-size:14px;line-height:1.45}
    #rw-pwa-update-card .rw-update-actions{display:flex;align-items:center;gap:10px}
    #rw-pwa-update-card button{min-height:46px;border:0;border-radius:14px;padding:0 16px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
    #rw-pwa-update-accept{flex:1;background:#8b5cf6;color:#fff}
    #rw-pwa-update-later{background:#26232e;color:#e8e5ee}
    #rw-pwa-update-accept:disabled{opacity:.6;cursor:wait}
    #rw-pwa-update-layer.rw-update-freeze{inset:0;padding:20px;align-items:center;background:#08070be8;pointer-events:auto}
    #rw-pwa-update-layer.rw-update-freeze #rw-pwa-update-card{width:min(100%,420px)}
    #rw-pwa-update-status{position:fixed;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:2147483001;margin:auto;max-width:460px;padding:13px 16px;border:1px solid #484451;border-radius:15px;background:#191720;color:#e4e1eb;box-shadow:0 12px 34px #0008;font:inherit;font-size:13px;font-weight:500;line-height:1.4}
    @media(min-width:700px){#rw-pwa-update-layer:not(.rw-update-freeze){bottom:24px}}
  `;
  document.head.append(style);

  function makePanel() {
    const layer = document.createElement('div');
    layer.id = 'rw-pwa-update-layer';
    layer.hidden = true;
    layer.innerHTML = `<section id="rw-pwa-update-card" role="dialog" aria-labelledby="rw-pwa-update-title" aria-describedby="rw-pwa-update-message">
      <div class="rw-update-eyebrow">REPWISE update</div>
      <h2 id="rw-pwa-update-title">A new REPWISE version is available</h2>
      <p id="rw-pwa-update-message">Update REPWISE to load the latest app assets. Your workout data stays on this device.</p>
      <div class="rw-update-actions"><button id="rw-pwa-update-accept" type="button">Update REPWISE</button><button id="rw-pwa-update-later" type="button">Maybe later</button></div>
    </section>`;
    document.body.append(layer);
    layer.querySelector('#rw-pwa-update-later').addEventListener('click', () => {
      manualCheckUntil = 0;
      if (waitingBuild) {
        dismissedThisSession = waitingBuild;
        try { localStorage.setItem(DISMISSED_KEY, waitingBuild); } catch (error) {}
      }
      hidePanel();
    });
    layer.querySelector('#rw-pwa-update-accept').addEventListener('click', applyUpdate);
    return layer;
  }

  function text(id, value) {
    const el = panel?.querySelector(id);
    if (el) el.textContent = value;
  }

  function showNotice(message, actionText = '') {
    if (!panel) panel = makePanel();
    panel.hidden = false;
    panel.classList.remove('rw-update-freeze');
    text('#rw-pwa-update-title', 'A new REPWISE version is available');
    text('#rw-pwa-update-message', message || 'Update REPWISE to load the latest app assets. Your workout data stays on this device.');
    const accept = panel.querySelector('#rw-pwa-update-accept');
    accept.disabled = false;
    accept.textContent = 'Update REPWISE';
    panel.querySelector('#rw-pwa-update-later').hidden = false;
    if (actionText) text('#rw-pwa-update-message', actionText);
  }

  function showHold(message) {
    if (!panel) panel = makePanel();
    panel.hidden = false;
    panel.classList.add('rw-update-freeze');
    text('#rw-pwa-update-title', 'Updating REPWISE');
    text('#rw-pwa-update-message', message || 'Installing the new app version. Please wait.');
    const accept = panel.querySelector('#rw-pwa-update-accept');
    accept.disabled = true;
    accept.textContent = 'Installing…';
    panel.querySelector('#rw-pwa-update-later').hidden = true;
  }

  function hidePanel() {
    if (!panel) return;
    panel.hidden = true;
    panel.classList.remove('rw-update-freeze');
  }

  function showFailure(message) {
    if (failureNoticeShown) return;
    failureNoticeShown = true;
    if (window.REPWISE_TOAST) {
      window.REPWISE_TOAST(message);
      statusTimer = window.setTimeout(() => { failureNoticeShown = false; }, 2900);
      return;
    }
    document.getElementById('rw-pwa-update-status')?.remove();
    const status = document.createElement('div');
    status.id = 'rw-pwa-update-status';
    status.setAttribute('role', 'status');
    status.textContent = message;
    document.body.append(status);
    statusTimer = window.setTimeout(() => status.remove(), 9000);
  }

  function clearFailure() {
    failureNoticeShown = false;
    window.clearTimeout(statusTimer);
    document.getElementById('rw-pwa-update-status')?.remove();
  }

  function buildParts(value) {
    const match = /^v(\d+(?:\.\d+)*)$/i.exec(String(value || ''));
    return match ? match[1].split('.').map(Number) : null;
  }

  function isNewerBuild(candidate, installed) {
    const next = buildParts(candidate);
    if (!next) return false;
    if (!installed) return true;
    const current = buildParts(installed);
    if (!current) return false;
    const length = Math.max(next.length, current.length);
    for (let i = 0; i < length; i++) {
      const a = next[i] || 0;
      const b = current[i] || 0;
      if (a !== b) return a > b;
    }
    return false;
  }

  function safeState() {
    if (!bridge?.state) return { safe: false, activeWorkout: false, unsavedChanges: true, reason: 'app state unavailable' };
    try { return bridge.state(); }
    catch (error) { return { safe: false, activeWorkout: false, unsavedChanges: true, reason: 'app state unreadable' }; }
  }

  function updateDismissed(build) {
    try { return dismissedThisSession === build || localStorage.getItem(DISMISSED_KEY) === build; }
    catch (error) { return dismissedThisSession === build; }
  }

  function askWorker(worker, type, timeout = 1600) {
    return new Promise(resolve => {
      if (!worker) return resolve(null);
      const channel = new MessageChannel();
      let done = false;
      const finish = value => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        channel.port1.close();
        resolve(value);
      };
      const timer = setTimeout(() => finish(null), timeout);
      channel.port1.onmessage = event => finish(event.data || null);
      channel.port1.onmessageerror = () => finish(null);
      channel.port1.start?.();
      try { worker.postMessage({ type }, [channel.port2]); }
      catch (error) { finish(null); }
    });
  }

  async function readWorkerBuild(worker) {
    const answer = await askWorker(worker, 'REPWISE_GET_BUILD');
    return /^v\d+(?:\.\d+)*$/i.test(answer?.build || '') ? answer.build : '';
  }

  // Staging diagnostics only read worker messages. They never request an update.
  if (APP_PREFIX.endsWith('/staging/')) {
    window.openRepwiseDiagnostics = async () => {
      if (document.getElementById('rw-pwa-diagnostics')) return;
      const overlay = document.createElement('div');
      overlay.id = 'rw-pwa-diagnostics';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147482999;background:#08070bd9;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;box-sizing:border-box;padding:calc(env(safe-area-inset-top,0px) + 12px) 18px calc(env(safe-area-inset-bottom,0px) + 12px);color:#fff';
      const card = document.createElement('section');
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'PWA diagnostics');
      card.style.cssText = 'box-sizing:border-box;width:min(100%,420px);max-height:100%;overflow:auto;background:#191720;border:1px solid #60459b;border-radius:20px;padding:20px;font:15px/1.5 system-ui';
      const title = document.createElement('h2');
      title.textContent = 'PWA diagnostics';
      const details = document.createElement('div');
      details.setAttribute('aria-live', 'polite');
      const close = document.createElement('button');
      close.type = 'button'; close.textContent = 'Close';
      close.style.cssText = 'margin-top:16px;padding:10px 20px;border:0;border-radius:12px;background:#8b5cf6;color:white;font:inherit';
      card.append(title, details);
      const diagnostic = window.repwiseViewportDiagnostics;
      if (diagnostic) {
        const section = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Viewport measurements';
        section.append(summary);
        const rows = document.createElement('div');
        let auditRows = [];
        let copyButton;
        const showRows = () => {
          rows.replaceChildren();
          for (const [label, value] of [...diagnostic.measure(), ...auditRows]) {
            const line = document.createElement('p');
            line.textContent = `${label}: ${value}`;
            rows.append(line);
          }
        };
        const refresh = () => {
          if (copyButton) copyButton.disabled = true;
          showRows();
          diagnostic.audit().then(result => { auditRows = result; showRows(); if (copyButton) copyButton.disabled = false; });
        };
        const addButton = (label, action) => {
          const button = document.createElement('button');
          button.type = 'button'; button.textContent = label;
          button.style.cssText = 'margin:5px;padding:8px 10px;border:1px solid #70618b;border-radius:9px;background:#33264c;color:white;font:inherit';
          button.addEventListener('click', action); section.append(button);
          return button;
        };
        addButton('Refresh', refresh);
        copyButton = addButton('Copy report', async () => {
          const report = [...diagnostic.measure(), ...auditRows].map(([key, value]) => `${key}: ${value}`).join('\n');
          try {
            await navigator.clipboard.writeText(report);
            copyButton.textContent = 'Copied';
            window.setTimeout(() => { copyButton.textContent = 'Copy report'; }, 2000);
          }
          catch (error) {
            const field = document.createElement('textarea');
            field.readOnly = true; field.value = report; field.style.cssText = 'width:100%;height:140px;color:#111;background:white';
            section.append(field); field.focus(); field.select();
          }
        });
        addButton('Show layer colors', () => {
          window.clearInterval(timer); overlay.remove(); diagnostic.setColors(true);
        });
        section.append(rows); refresh();
        card.append(section);
      }
      card.append(close); overlay.append(card); document.body.append(overlay);
      const render = async () => {
        try {
          const reg = await navigator.serviceWorker.getRegistration(document.baseURI);
          const controller = navigator.serviceWorker.controller;
          const waiting = reg?.waiting;
          const [controlBuild, activeBuild, waitingBuild] = await Promise.all([
            readWorkerBuild(controller), readWorkerBuild(reg?.active), readWorkerBuild(waiting)
          ]);
          const available = waitingBuild ? (isNewerBuild(waitingBuild, controlBuild || activeBuild) ? 'Yes' : 'Waiting worker present') : waiting ? 'Unknown' : 'No waiting update';
          const latest = waitingBuild || activeBuild;
          const latestControlled = controlBuild && latest ? (controlBuild === latest ? 'Yes' : 'No') : 'Unknown';
          details.replaceChildren();
          for (const [label, value] of [
            ['Controlling version', controlBuild || (controller ? 'Unknown' : 'None')],
            ['Active version', activeBuild || (reg?.active ? 'Unknown' : 'None')],
            ['Waiting version', waitingBuild || (waiting ? 'Unknown' : 'None')],
            ['Update available', available],
            ['Controlled by latest installed worker', latestControlled]
          ]) {
            const line = document.createElement('p');
            line.textContent = `${label}: ${value}`; details.append(line);
          }
          const note = document.createElement('small');
          note.textContent = 'Reads installed workers only. No update check or activation is requested.';
          details.append(note);
        } catch (error) { details.textContent = 'Worker state unavailable.'; }
      };
      const timer = window.setInterval(render, 3000);
      close.addEventListener('click', () => { window.clearInterval(timer); overlay.remove(); });
      await render();
    };
  }

  async function considerWaitingWorker() {
    if (!registration?.waiting || !navigator.serviceWorker.controller) {
      waitingWorker = null;
      waitingBuild = '';
      hidePanel();
      return;
    }
    const worker = registration.waiting;
    const candidate = await readWorkerBuild(worker);
    if (worker !== registration.waiting) return considerWaitingWorker();
    if (!candidate) {
      showFailure('REPWISE found an update but could not confirm its version. Your current app is still available.');
      return;
    }
    const activeBuild = await readWorkerBuild(navigator.serviceWorker.controller || registration.active);
    let storedBuild = '';
    try { storedBuild = localStorage.getItem(INSTALLED_KEY) || ''; } catch (error) {}
    const installed = activeBuild || storedBuild;
    if (!isNewerBuild(candidate, installed)) {
      waitingWorker = null;
      waitingBuild = '';
      hidePanel();
      return;
    }
    waitingWorker = worker;
    waitingBuild = candidate;
    if (updateDismissed(candidate) && Date.now() > manualCheckUntil) {
      hidePanel();
      return;
    }
    const state = safeState();
    if (state.safe) showNotice();
    else hidePanel();
  }

  function setClientHold(value, message) {
    preparedForActivation = value;
    if (value) showHold(message || 'Installing the new app version. Please wait.');
    else if (waitingWorker && waitingBuild && !updateDismissed(waitingBuild)) showNotice();
    else hidePanel();
  }

  async function applyUpdate() {
    if (!waitingWorker || !waitingBuild) return;
    const current = safeState();
    if (!current.safe) {
      hidePanel();
      showFailure(current.activeWorkout ? 'Finish your workout before updating.' : 'Save your changes before updating.');
      return;
    }
    const worker = waitingWorker;
    setClientHold(true, 'Checking that every open REPWISE page is safe to update. Please wait.');
    const channel = new MessageChannel();
    const answer = await new Promise(resolve => {
      let done = false;
      const finish = value => { if (done) return; done = true; clearTimeout(timer); channel.port1.close(); resolve(value); };
      const timer = setTimeout(() => finish(null), 7000);
      channel.port1.onmessage = event => finish(event.data || null);
      channel.port1.onmessageerror = () => finish(null);
      channel.port1.start?.();
      try { worker.postMessage({ type: 'REPWISE_ACTIVATE_UPDATE' }, [channel.port2]); }
      catch (error) { finish(null); }
    });
    if (!answer?.ok) {
      setClientHold(false);
      showNotice(answer?.reason || 'The update could not be activated. Your current version and saved data are unchanged. Try again when you are online.');
      return;
    }
    activationCommitted = true;
    try { localStorage.setItem(INSTALLED_KEY, answer.build || waitingBuild); } catch (error) {}
  }

  function refreshPrompt() {
    if (!waitingWorker || !waitingBuild || updateDismissed(waitingBuild) || activationCommitted) return;
    const state = safeState();
    if (state.safe) showNotice();
    else hidePanel();
  }

  document.addEventListener('input', event => {
    const field = event.target;
    if (!field?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
    if (field.matches('input[type="search"],input#q,[role="searchbox"]')) return;
    const before = bridge?.revision?.() ?? -1;
    setTimeout(() => {
      const after = bridge?.revision?.() ?? -1;
      if (after > before) bridge.clearDirty(field);
      else bridge?.markDirty?.(field);
      refreshPrompt();
    }, 0);
  }, true);

  document.addEventListener('change', event => {
    const field = event.target;
    if (!field?.matches?.('input,textarea,select,[contenteditable="true"]')) return;
    if (field.matches('input[type="search"],input#q,[role="searchbox"]')) return;
    const before = bridge?.revision?.() ?? -1;
    setTimeout(() => {
      const after = bridge?.revision?.() ?? -1;
      if (after > before) bridge.clearDirty(field);
      else bridge?.markDirty?.(field);
      refreshPrompt();
    }, 0);
  }, true);

  document.addEventListener('click', event => {
    const button = event.target.closest?.('button,[role="button"]');
    if (!button) return;
    const action = `${button.dataset.rx || ''} ${button.dataset.rw || ''} ${button.dataset.x || ''} ${button.dataset.a || ''}`.toLowerCase();
    const label = (button.textContent || '').trim().toLowerCase();
    const commits = /(^|[|,\s-])(save|save-weight|save-measurements|save-goal|add-weight|confirm|create|keep|done)([|,\s-]|$)/.test(action) || /^(save|save changes|save measurement|save measurements|done|create exercise|confirm|keep)$/i.test(label);
    if (!commits) return;
    const before = bridge?.revision?.() ?? -1;
    const scope = button.closest('form,section,.c,[role="dialog"]') || button.parentElement;
    setTimeout(() => {
      const after = bridge?.revision?.() ?? -1;
      if (after > before) bridge?.clearDirtyScope?.(scope);
      refreshPrompt();
    }, 0);
  }, true);

  document.addEventListener('focusout', () => setTimeout(refreshPrompt, 0), true);
  window.addEventListener('repwise:statechange', refreshPrompt);
  window.addEventListener('pageshow', () => { checkForUpdates(true); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkForUpdates(true); });
  window.addEventListener('online', () => { clearFailure(); checkForUpdates(true); });

  navigator.serviceWorker.addEventListener('message', event => {
    const type = event.data?.type;
    if (type === 'REPWISE_UPDATE_SAFETY_CHECK' && event.ports?.[0]) {
      const state = safeState();
      if (state.safe) setClientHold(true, 'Installing the new app version. Please wait.');
      event.ports[0].postMessage({ safe: !!state.safe, reason: state.activeWorkout ? 'active workout' : state.unsavedChanges || state.focusedField ? 'unsaved changes' : state.reason || '' });
    } else if (type === 'REPWISE_CANCEL_UPDATE_HOLD') {
      activationCommitted = false;
      setClientHold(false);
    }
  });

  navigator.serviceWorker.addEventListener('controllerchange', async () => {
    if (!preparedForActivation || controllerReloaded) return;
    activationCommitted = true;
    const build = waitingBuild || await readWorkerBuild(navigator.serviceWorker.controller);
    if (build) try { localStorage.setItem(INSTALLED_KEY, build); } catch (error) {}
    const state = safeState();
    if (state.safe) {
      controllerReloaded = true;
      location.reload();
    }
  });

  async function checkForUpdates(force = false) {
    if (checking || !registration || !navigator.onLine) return;
    const now = Date.now();
    if (!force && now - lastCheckAt < 30000) return;
    if (force && now - lastCheckAt < 4000) {
      await considerWaitingWorker();
      return;
    }
    checking = true;
    lastCheckAt = now;
    try {
      await registration.update();
      clearFailure();
      await considerWaitingWorker();
    } catch (error) {
      showFailure('REPWISE could not check for updates. Your current app and saved data are unchanged; it will retry when you are online.');
    } finally {
      checking = false;
    }
  }

  if (APP_PREFIX.endsWith('/staging/')) {
    window.checkRepwiseUpdate = async () => {
      clearFailure();
      const current = safeState();
      if (!current.safe) {
        showFailure(current.activeWorkout ? 'Finish your workout before checking for updates.' : 'Save your changes before checking for updates.');
        return;
      }
      if (!registration || !navigator.onLine) {
        showFailure('Connect to the internet to check for updates.');
        return;
      }
      manualCheckUntil = Date.now() + 15000;
      try {
        await registration.update();
        if (registration.installing) {
          const worker = registration.installing;
          await new Promise(resolve => {
            if (worker.state === 'installed' || worker.state === 'redundant') return resolve();
            const timer = setTimeout(resolve, 10000);
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed' || worker.state === 'redundant') { clearTimeout(timer); resolve(); }
            });
          });
        }
        await considerWaitingWorker();
        if (!registration.waiting) showFailure('No update is waiting. REPWISE is up to date on this device.');
        else if (!safeState().safe) showFailure('Finish your workout or save your changes before updating.');
      } catch (error) {
        showFailure('Could not check for updates. Try again when online.');
      }
    };
  }

  async function start() {
    try {
      registration = await navigator.serviceWorker.register(new URL('sw.js', document.baseURI), { scope: './', updateViaCache: 'none' });
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) considerWaitingWorker();
          if (worker.state === 'redundant' && registration?.waiting !== worker) showFailure('REPWISE could not install the new version. Your current version remains available.');
        });
      });
      const activeBuild = await readWorkerBuild(navigator.serviceWorker.controller || registration.active);
      if (activeBuild) {
        let stored = '';
        try { stored = localStorage.getItem(INSTALLED_KEY) || ''; } catch (error) {}
        if (!stored || isNewerBuild(activeBuild, stored)) try { localStorage.setItem(INSTALLED_KEY, activeBuild); } catch (error) {}
      }
      await checkForUpdates(true);
      await considerWaitingWorker();
    } catch (error) {
      showFailure('REPWISE could not check for updates. Your current app and saved data are unchanged; it will retry when you are online.');
    }
  }

  window.setInterval(() => { if (document.visibilityState === 'visible') checkForUpdates(false); }, 300000);
  start();
})();
