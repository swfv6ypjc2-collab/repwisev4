(() => {
  'use strict';

  if (!('serviceWorker' in navigator)) return;

  const INSTALLED_KEY = 'repwise.update.installed';
  const APP_PREFIX = new URL('./', document.baseURI).pathname;
  const bridge = window.RepwiseUpdateBridge;
  const releases = window.RepwiseReleases;
  const releaseChannel = releases.channelForPath(APP_PREFIX);
  const automaticEligibility = new Map();
  const shownNotices = new Set();
  let installedBuild = '', waitingRelease = null, pendingSafeNotice = false;
  let manualReviewWhileUnsafe = false;
  let registration = null;
  let waitingWorker = null;
  let waitingBuild = '';
  let preparedForActivation = false;
  let activationCommitted = false;
  let controllerReloaded = false;
  let lastCheckAt = 0;
  let checking = false;
  let failureNoticeShown = false;
  let panel;
  let statusTimer = 0;
  let manualCheckUntil = 0;


  let panelMode = '', previousFocus = null, manualProgress = false;
  let noticeVersion = '', checkPromise = null, manualPromise = null, inlineState = '', inlineTimer = 0;
  let closeTimer = 0, releaseModal = null;
  const updateIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>';
  function makePanel() {
    const layer = document.createElement('div');
    layer.id = 'rw-pwa-update-layer';
    layer.hidden = true;
    layer.innerHTML = `<section id="rw-pwa-update-card" aria-labelledby="rw-pwa-update-title" aria-describedby="rw-pwa-update-message">
      <div class="rw-update-heading"><span class="rw-update-icon">${updateIcon}</span><h2 id="rw-pwa-update-title"></h2></div>
      <p id="rw-pwa-update-message"></p><div class="rw-release-content" hidden></div>
      <div class="rw-update-progress" hidden><progress aria-label="Update download progress"></progress><span></span></div>
      <div class="rw-update-actions"><button id="rw-pwa-update-accept" type="button"></button><button id="rw-pwa-update-later" type="button"></button></div>
    </section>`;
    layer.addEventListener('animationend', event => {
      if (event.animationName === 'rw-update-in') layer.classList.remove('is-entering');
    });
    document.body.append(layer);
    layer.querySelector('#rw-pwa-update-later').addEventListener('click', () => {
      if (panelMode === 'history' || panelMode === 'installed') { hidePanel(true); return; }
      manualCheckUntil = 0;
      if (waitingBuild) {
        releases.defer(localStorage, releaseChannel, waitingBuild, Date.now());
        automaticEligibility.set(waitingBuild, false);
      }
      hidePanel(true);
    });
    layer.querySelector('#rw-pwa-update-accept').addEventListener('click', () => {
      if (panelMode === 'notice') showConfirm();
      else if (panelMode === 'confirm') applyUpdate();
    });
    layer.addEventListener('click', event => { if (event.target === layer && ['confirm','installed','history'].includes(panelMode)) {
      if (panelMode === 'confirm' && waitingBuild) { releases.defer(localStorage,releaseChannel,waitingBuild,Date.now()); automaticEligibility.set(waitingBuild,false); }
      hidePanel(true);
    } });
    layer.addEventListener('keydown', event => {
      if (event.key === 'Escape' && ['confirm','installed','history'].includes(panelMode)) { event.preventDefault();
        if (panelMode === 'confirm' && waitingBuild) { releases.defer(localStorage,releaseChannel,waitingBuild,Date.now()); automaticEligibility.set(waitingBuild,false); }
        hidePanel(true);
      }
      if (event.key === 'Tab' && ['confirm','hold','installed','history'].includes(panelMode)) {
        const buttons = [...layer.querySelectorAll('button:not([hidden]):not(:disabled),summary')].filter(el=>el.getClientRects().length);
        if (!buttons.length) { event.preventDefault(); return; }
        if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
      }
    });
    return layer;
  }
  function text(id, value) {
    const el = panel?.querySelector(id);
    if (el) el.textContent = value;
  }
  function present(mode, title, message, primary, secondary) {
    if (!panel) panel = makePanel();
    const entering = panel.hidden || panelMode !== mode;
    clearTimeout(closeTimer); panel.classList.remove('is-closing');
    if (entering) {
      panel.classList.remove('is-entering');
      // Flush only on a real presentation change, never on repeated detection.
      void panel.offsetWidth; panel.classList.add('is-entering');
    }
    const wasModal = ['confirm','hold','installed','history'].includes(panelMode);
    const modal = ['confirm','hold','installed','history'].includes(mode);
    if (modal && !wasModal) previousFocus = document.activeElement;
    panelMode = mode;
    panel.hidden = false;
    panel.dataset.mode = mode;
    if(modal && !releaseModal) releaseModal=RW_MODAL_SCROLL.lock(panel);
    if(!modal && releaseModal){releaseModal();releaseModal=null;}
    const card = panel.querySelector('#rw-pwa-update-card');
    card.setAttribute('role', modal ? 'dialog' : 'region');
    if (modal) card.setAttribute('aria-modal', 'true'); else card.removeAttribute('aria-modal');
    text('#rw-pwa-update-title', title);
    text('#rw-pwa-update-message', message);
    panel.querySelector('#rw-pwa-update-message').hidden = !message;
    const accept = panel.querySelector('#rw-pwa-update-accept');
    const later = panel.querySelector('#rw-pwa-update-later');
    accept.hidden = !primary; accept.disabled = false; accept.textContent = primary || '';
    later.hidden = !secondary; later.textContent = secondary || '';
    panel.querySelector('.rw-update-progress').hidden = true;
    panel.querySelector('.rw-release-content').hidden = true;
    if (modal && !wasModal) {
      card.tabIndex = -1;
      (mode === 'confirm' ? later : card).focus({ preventScroll: true });
    } else if (!modal && wasModal && previousFocus?.isConnected) {
      previousFocus.focus({ preventScroll: true }); previousFocus = null;
    }
  }
  function showNotice(message, explicit = false) {
    if (!waitingBuild) return;
    if (panelMode === 'notice' && noticeVersion === waitingBuild && !panel?.classList.contains('is-closing')) return;
    if (['confirm','installed','history','hold'].includes(panelMode) && !explicit) return;
    noticeVersion = waitingBuild;
    shownNotices.add(waitingBuild);
    present('notice', 'Update available', message || '', 'Review', 'Maybe Later');
  }
  function releaseContent(item, version) {
    const box = document.createElement('div');
    const meta = document.createElement('p');
    const date = item?.date ? new Date(item.date + 'T12:00:00') : null;
    meta.className = 'rw-release-meta';
    meta.textContent = [version, date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}) : ''].filter(Boolean).join(' · ');
    box.append(meta);
    const summary = document.createElement('p');
    summary.textContent = item?.summary || 'Release notes are unavailable for this version.';
    box.append(summary);
    for (const [key, label] of [['features','New features'],['visual','Visual improvements'],['performance','Performance'],['fixes','Bug fixes']]) {
      const values = item?.changes?.[key];
      if (!values?.length) continue;
      const section = document.createElement('section');
      section.className = 'rw-release-group';
      const heading = document.createElement('h3');
      const glyph = document.createElementNS('http://www.w3.org/2000/svg','svg');
      glyph.setAttribute('viewBox','0 0 24 24'); glyph.setAttribute('aria-hidden','true');
      glyph.innerHTML = '<path d="'+({features:'M12 3v18M3 12h18',visual:'m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',performance:'M3 13h4l3-8 4 14 3-6h4',fixes:'m5 12 4 4L19 6'}[key])+'"/>';
      const name = document.createElement('span'); name.textContent = label;
      heading.append(glyph,name); section.append(heading);
      const list = document.createElement('ul');
      for (const value of values) { const li = document.createElement('li'); li.textContent = value; list.append(li); }
      section.append(list); box.append(section);
    }
    return box;
  }
  function showRelease(mode) {
    const isUpdate = mode === 'confirm';
    present(mode, mode === 'history' ? 'Update History' : 'What’s New', '', isUpdate ? 'Update REPWISE' : '', isUpdate ? 'Maybe Later' : 'Done');
    const box = panel.querySelector('.rw-release-content');
    box.replaceChildren(); box.hidden = false;
    if (mode === 'history') {
      const all = releases.entries(releaseChannel);
      const index = all.findIndex(item=>item.version===(installedBuild || all[0]?.version));
      const history = index < 0 ? [] : all.slice(index);
      if (!history.length) { const p=document.createElement('p'); p.textContent='No release history is available on this channel yet.'; box.append(p); }
      for (const item of history) {
        const details = document.createElement('details');
        const label = document.createElement('summary');
        label.textContent = item.version + ' · ' + item.date;
        details.append(label, releaseContent(item,item.version)); box.append(details);
      }
    } else {
      const version = isUpdate ? waitingBuild : installedBuild || releases.entries(releaseChannel)[0]?.version;
      const item = isUpdate ? waitingRelease : releases.find(releaseChannel,version);
      box.append(releaseContent(item,version || 'Installed version'));
    }
    if (isUpdate) updateInstallAvailability();
  }
  function updateInstallAvailability() {
    if (panelMode !== 'confirm') return;
    const state=safeState(), button=panel.querySelector('#rw-pwa-update-accept');
    button.disabled=!state.safe;
    const message=panel.querySelector('#rw-pwa-update-message');
    message.hidden=state.safe;
    message.textContent=state.safe?'':state.activeWorkout?'Finish your workout before installing this update.':!state.storageReadable?'Local storage is unavailable. Check your backup before installing.':'Save your edits before installing this update.';
  }
  function showConfirm() {
    showRelease('confirm');
  }
  function showHold(message) {
    present('hold', 'Updating REPWISE', message || 'Preparing the new version.', '', '');
  }
  function showDownloadProgress(completed, total) {
    if (!manualProgress || !Number.isInteger(completed) || !Number.isInteger(total) || total < 1 || completed < 0 || completed > total) return;
    inlineState = `Preparing ${completed} of ${total} files`; renderInline();
  }

  function hidePanel(animate = false) {
    if (!panel) return;
    if (panel.hidden || panel.classList.contains('is-closing')) return;
    const wasModal = ['confirm','hold','installed','history'].includes(panelMode);
    const finish = () => {
      panel.hidden = true; if(releaseModal){releaseModal();releaseModal=null;} panel.classList.remove('is-closing','is-entering'); panelMode = '';
      manualReviewWhileUnsafe = false;
      if (wasModal && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
      previousFocus = null;
    };
    clearTimeout(closeTimer);
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.classList.remove('is-entering'); panel.classList.add('is-closing'); closeTimer = setTimeout(finish,160);
    } else finish();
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
    return !releases.due(localStorage,releaseChannel,build,Date.now());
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
    const worker = registration?.waiting;
    if (!worker || !navigator.serviceWorker.controller) {
      waitingWorker = null; waitingBuild = ''; waitingRelease = null;
      document.documentElement.removeAttribute('data-repwise-update-available');
      renderAvailableVersion();
      if (panelMode === 'notice') hidePanel(true);
      return false;
    }
    const [candidate, activeBuild, info] = await Promise.all([
      readWorkerBuild(worker), readWorkerBuild(navigator.serviceWorker.controller),
      askWorker(worker, 'REPWISE_GET_RELEASE')
    ]);
    if (worker !== registration.waiting) return considerWaitingWorker();
    const installed = activeBuild || installedBuild;
    if (!candidate || !isNewerBuild(candidate, installed)) {
      waitingWorker = null; waitingBuild = ''; waitingRelease = null;
      document.documentElement.removeAttribute('data-repwise-update-available');
      renderAvailableVersion();
      if (panelMode === 'notice') hidePanel(true);
      return false;
    }
    waitingWorker = worker; waitingBuild = candidate;
    waitingRelease = info?.build === candidate && info.channel === releaseChannel ? info.release : releases.find(releaseChannel,candidate);
    document.documentElement.setAttribute('data-repwise-update-available','true');
    renderAvailableVersion();
    if (!updateDismissed(candidate) && !safeState().activeWorkout && ((!shownNotices.has(candidate) && !panelMode) || (panelMode === 'notice' && noticeVersion !== candidate))) showNotice();
    else if (safeState().activeWorkout && !updateDismissed(candidate)) pendingSafeNotice = true;
    return true;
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
    setClientHold(true, 'Checking open REPWISE pages.');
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
      showFailure(answer?.reason || 'Update could not be installed. Try again when online.');
      showNotice();
      return;
    }
    activationCommitted = true;
    try { localStorage.setItem(INSTALLED_KEY, answer.build || waitingBuild); } catch (error) {}
  }

  function refreshPrompt() {
    if (!waitingWorker || !waitingBuild || activationCommitted) return;
    const state = safeState();
    if (panelMode === 'confirm') { updateInstallAvailability(); return; }
    if (state.activeWorkout && panelMode === 'notice') { pendingSafeNotice = true; hidePanel(true); }
    else if (!state.activeWorkout && pendingSafeNotice && !updateDismissed(waitingBuild) && !panelMode) {
      pendingSafeNotice = false; showNotice();
    }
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
  window.addEventListener('storage', event => {
    if (event.key !== releases.REMINDER_KEY || !waitingBuild) return;
    if (!releases.due(localStorage,releaseChannel,waitingBuild,Date.now())) {
      automaticEligibility.set(waitingBuild,false);
      if (panelMode === 'notice' && Date.now() >= manualCheckUntil) hidePanel(true);
    }
  });
  const backgroundCheck = () => {
    if (document.visibilityState === 'visible') checkForUpdates(false).catch(() => {});
  };
  window.addEventListener('pageshow', backgroundCheck);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') backgroundCheck(); });
  window.addEventListener('online', () => { clearFailure(); backgroundCheck(); });

  navigator.serviceWorker.addEventListener('message', event => {
    const type = event.data?.type;
    if (type === 'REPWISE_UPDATE_PROGRESS') {
      try {
        if (new URL(event.source?.scriptURL || '').href !== new URL('sw.js', document.baseURI).href) return;
      } catch (error) { return; }
      showDownloadProgress(event.data.completed, event.data.total);
      return;
    }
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
      try { sessionStorage.setItem('repwise.update.return-home','1'); } catch (error) {}
      if (build) releases.clear(localStorage,releaseChannel,build);
      location.reload();
    }
  });

  function waitForInstalled(worker) {
    if (!worker || ['installed','redundant','activated'].includes(worker.state)) return Promise.resolve();
    return new Promise(resolve => {
      const finish = () => { if (['installed','redundant','activated'].includes(worker.state)) { clearTimeout(timer); worker.removeEventListener('statechange', finish); resolve(); } };
      const timer = setTimeout(() => { worker.removeEventListener('statechange', finish); resolve(); }, 60000);
      worker.addEventListener('statechange', finish); finish();
    });
  }
  // Bound the UI wait without cancelling the browser's service-worker job.
  function boundedUpdateCheck() {
    let timer;
    return Promise.race([
      registration.update(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Update check timed out')), 15000); })
    ]).finally(() => clearTimeout(timer));
  }

  async function checkForUpdates(force = false) {
    // A waiting worker can be reviewed even when a network check is stalled.
    if (force && registration?.waiting && await considerWaitingWorker()) return true;
    if (checkPromise) return checkPromise;
    if (!registration || !navigator.onLine) throw new Error('offline');
    const now = Date.now();
    if (!force && now - lastCheckAt < 30000) return considerWaitingWorker();
    lastCheckAt = now;
    checkPromise = (async () => {
      try { await boundedUpdateCheck(); }
      catch (error) {
        if (registration.waiting && await considerWaitingWorker()) return true;
        throw error;
      }
      if (registration.installing) await waitForInstalled(registration.installing);
      return considerWaitingWorker();
    })();
    try { return await checkPromise; } finally { checkPromise = null; }
  }
  function renderInline() {
    const row = document.querySelector('[data-release-action="check"]');
    if (!row) return;
    row.classList.toggle('is-checking', !!manualPromise);
    row.setAttribute('aria-busy', String(!!manualPromise));
    const status = row.querySelector('.rw-update-inline-status');
    if (status) status.textContent = inlineState;
  }
  function renderAvailableVersion() {
    const row = document.querySelector('[data-rw-latest-row]');
    if (!row) return;
    row.hidden = !waitingBuild;
    const value = row.querySelector('[data-rw-latest-version]');
    if (value) value.textContent = waitingBuild;
  }
  function setInline(value) {
    clearTimeout(inlineTimer); inlineState = value; renderInline();
    if (value) inlineTimer = setTimeout(() => { inlineState = ''; renderInline(); }, 5000);
  }
  window.RepwiseUpdateUI = {installedVersion:()=>installedBuild || releases.entries(releaseChannel)[0]?.version || '',
    availableVersion:()=>waitingBuild,
    openInstalled:()=>showRelease('installed'), openHistory:()=>showRelease('history')};
  document.addEventListener('click', event => {
    const action = event.target.closest?.('[data-release-action]')?.dataset.releaseAction;
    if (!action) return;
    event.preventDefault(); event.stopImmediatePropagation();
    if (action === 'installed') showRelease('installed');
    else if (action === 'history') showRelease('history');
    else if (action === 'check') window.checkRepwiseUpdate();
  },true);
  window.checkRepwiseUpdate = () => {
    if (manualPromise) return manualPromise;
    setInline('');
    manualPromise = (async () => {
      try {
        const available = await checkForUpdates(true);
        if (available && waitingBuild) { showRelease('confirm'); return; }
        if (registration?.installing) { setInline('Update is still preparing'); return; }
        setInline('You’re up to date');
      } catch (error) {
        setInline(!navigator.onLine ? 'Connect to the internet to check' : 'Couldn’t check. Try again.');
      }
    })().finally(() => { manualPromise = null; renderInline(); });
    renderInline();
    return manualPromise;
  };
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
        installedBuild = activeBuild;
        releases.clear(localStorage,releaseChannel,activeBuild);
        let stored = '';
        try { stored = localStorage.getItem(INSTALLED_KEY) || ''; } catch (error) {}
        if (!stored || isNewerBuild(activeBuild, stored)) try { localStorage.setItem(INSTALLED_KEY, activeBuild); } catch (error) {}
      }
      if (document.visibilityState === 'visible') await checkForUpdates(true);
    } catch (error) {
      // Opening the app must remain quiet when an automatic check cannot run.
      if (!registration) console.warn('REPWISE service worker registration failed', error);
    }
  }

  window.setInterval(() => { if (document.visibilityState === 'visible') backgroundCheck(); }, 300000);
  start();
})();
