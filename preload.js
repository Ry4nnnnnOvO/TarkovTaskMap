'use strict';

/**
 * Desktop bridge exposed to the page as `window.RR_DESKTOP`.
 * Mirrors the command/event contract of the original Tauri host so that the
 * unchanged RAID ROUTER front-end (app.js / position.js / mini.js) lights up
 * its desktop-only features: screenshot folder following, the mini overlay
 * and global F1/F2 hotkeys.
 */

const { ipcRenderer } = require('electron');

/* Remember the desktop start mode even if the renderer origin changes.
   The shell pins a stable localhost port, so localStorage normally survives;
   this config mirror is the belt-and-braces fallback. */
try {
  const boot = ipcRenderer.sendSync('rr:prefs-get');
  if (boot && boot.startMode && !window.localStorage.getItem('rr.startMode')) {
    window.localStorage.setItem('rr.startMode', boot.startMode);
  }
} catch (error) { /* first run */ }

try {
  const nativeSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key, value) {
    const result = nativeSetItem.call(this, key, value);
    try {
      if (key === 'rr.startMode') ipcRenderer.send('rr:prefs-set', key, value);
    } catch (error) { /* ignore */ }
    return result;
  };
} catch (error) { /* ignore */ }

const callbacks = {
  shot: [],
  shotError: [],
  globalStep: [],
  miniStep: [],
  miniRoute: [],
  miniFind: [],
  miniOverview: [],
  remoteControl: [],
  pushNow: [],
  cleanup: [],
  miniReady: [],
  syncReady: [],
};

function subscribe(list, cb) {
  if (typeof cb === 'function') list.push(cb);
  return () => {
    const index = list.indexOf(cb);
    if (index >= 0) list.splice(index, 1);
  };
}

function emit(list, payload) {
  for (const cb of list.slice()) {
    try { cb(payload); } catch { /* a broken listener must not stop the others */ }
  }
}

ipcRenderer.on('rr:shot', (_e, shot) => emit(callbacks.shot, shot));
ipcRenderer.on('rr:shot-error', (_e, message) => emit(callbacks.shotError, message));
ipcRenderer.on('rr-global-step', (_e, delta) => emit(callbacks.globalStep, delta));
ipcRenderer.on('rr-mini-step', (_e, delta) => emit(callbacks.miniStep, delta));
ipcRenderer.on('rr-mini-route', () => emit(callbacks.miniRoute, true));
ipcRenderer.on('rr-mini-find', (_e, payload) => emit(callbacks.miniFind, payload));
ipcRenderer.on('rr-mini-overview', () => emit(callbacks.miniOverview, true));
ipcRenderer.on('rr:remote-control', (_e, payload) => emit(callbacks.remoteControl, payload));
ipcRenderer.on('rr-push-now', () => emit(callbacks.pushNow, true));
ipcRenderer.on('rr-cleanup', (_e, info) => emit(callbacks.cleanup, info));
ipcRenderer.on('rr-mini-ready', () => emit(callbacks.miniReady, true));
ipcRenderer.on('rr:sync-ready', (_e, info) => emit(callbacks.syncReady, info));

// The mini webview receives the planner state from the host and re-dispatches
// it as a window message, which is what mini.js listens for.
ipcRenderer.on('rr:mini-state', (_e, payload) => {
  if (!payload) return;
  window.postMessage({ type: 'rr-mini-state', ...payload }, '*');
});

const isMini = /mini\.html$/i.test(String(window.location && window.location.pathname));

window.RR_DESKTOP = {
  isDesktop: true,
  platform: 'windows',
  isMini,

  openApp: () => ipcRenderer.invoke('rr:open-app'),
  version: () => ipcRenderer.invoke('rr:version'),
  trayInfo: () => ipcRenderer.invoke('rr:tray-info'),

  chooseScreenshotDir: () => ipcRenderer.invoke('rr:choose-shots'),
  getScreenshotState: () => ipcRenderer.invoke('rr:shots-state'),
  refreshScreenshots: () => ipcRenderer.invoke('rr:shots-refresh'),
  openScreenshotFolder: () => ipcRenderer.invoke('rr:open-shots'),
  onScreenshot: (cb) => subscribe(callbacks.shot, cb),
  onScreenshotError: (cb) => subscribe(callbacks.shotError, cb),

  openMini: () => ipcRenderer.invoke('rr:open-mini'),
  closeMini: () => ipcRenderer.invoke('rr:close-mini'),
  toggleMiniPin: () => ipcRenderer.invoke('rr:mini-pin'),
  getMiniPin: () => ipcRenderer.invoke('rr:mini-pin-state'),
  minimizeMini: () => ipcRenderer.invoke('rr:mini-minimize'),
  postMiniState: (payload) => ipcRenderer.invoke('rr:mini-state', payload),
  sendMiniStep: (delta) => ipcRenderer.invoke('rr:mini-step', Number(delta) || 1),
  sendMiniRoute: () => ipcRenderer.invoke('rr:mini-route'),
  sendMiniFind: (found, index) => ipcRenderer.invoke('rr:mini-find', { found: Boolean(found), index: Number(index) || 0 }),
  sendMiniOverview: () => ipcRenderer.invoke('rr:mini-overview'),
  miniReady: () => ipcRenderer.invoke('rr:mini-ready'),
  startSync: () => ipcRenderer.invoke('rr:sync-start'),
  onSyncReady: (cb) => subscribe(callbacks.syncReady, cb),
  setMiniOpacity: (value) => ipcRenderer.invoke('rr:set-mini-opacity', Number(value) || 1),

  setGlobalShortcuts: (keys) => ipcRenderer.invoke('rr:set-global-shortcuts', keys),
  onGlobalStep: (cb) => subscribe(callbacks.globalStep, cb),
  onMiniStep: (cb) => subscribe(callbacks.miniStep, cb),
  onMiniRoute: (cb) => subscribe(callbacks.miniRoute, cb),
  onMiniFind: (cb) => subscribe(callbacks.miniFind, cb),
  onMiniOverview: (cb) => subscribe(callbacks.miniOverview, cb),
  onRemoteControl: (cb) => subscribe(callbacks.remoteControl, cb),
  onPushNow: (cb) => subscribe(callbacks.pushNow, cb),
  onCleanup: (cb) => subscribe(callbacks.cleanup, cb),
  prefetchSatellite: (key, maxZoom) => ipcRenderer.invoke('rr:prefetch-satellite', { key, maxZoom }),
  onMiniReady: (cb) => subscribe(callbacks.miniReady, cb),
};
