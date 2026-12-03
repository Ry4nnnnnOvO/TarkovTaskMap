'use strict';

/**
 * RAID ROUTER — desktop shell (reconstruction)
 *
 * The original application is a Tauri v2 program
 * (identifier com.raidrouter.desktop, product "RAID ROUTER" 0.3.3) whose
 * WebView2 front-end is the "塔科夫行动规划" web app (v1.9.10).
 *
 * This Electron shell re-creates the desktop host contract that the original
 * Rust command surface exposed to the page:
 *
 *   app_version
 *   choose_screenshot_folder / screenshot_state / screenshot_refresh /
 *   open_screenshot_folder  (Tarkov screenshot watcher -> rr:shot event)
 *   open_mini / mini_state / mini_step / mini_route / mini_ready /
 *   set_mini_opacity        (frameless always-on-top route companion)
 *   set_global_shortcuts    (F1/F2 while the game has focus)
 *
 * It also serves the web assets over http://127.0.0.1:<port> so that the
 * page's relative fetches and the Leaflet map keep working exactly as they do
 * inside the original tauri://localhost origin.
 */

const { app, BrowserWindow, Tray, Menu, nativeImage, net, dialog, globalShortcut, ipcMain, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const path = require('path');

const APP_DIR = path.join(__dirname, 'app');
const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');
const STATE = {
  baseUrl: '',
  mainWindow: null,
  miniWindow: null,
  screenshotFolder: '',
  watcherTimer: null,
  lastShotName: '',
  lastShotMtime: 0,
  shortcuts: [],
  sync: null,
  miniPinned: true,
  allowClose: false,
  tray: null,
  trayIconEmpty: null,
  closingCleanup: false,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
};

/* ------------------------------------------------------------------ config */

function readConfig() {
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8').replace(/^\\uFEFF/, '');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeConfig(patch) {
  const next = { ...readConfig(), ...patch };
  try {
    fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2));
  } catch {
    /* config is best-effort, exactly like the original */
  }
  return next;
}

/* ------------------------------------------------------------ static server */

let SAT_INDEX = null;
function satIndex() {
  if (SAT_INDEX) return SAT_INDEX;
  SAT_INDEX = {};
  try {
    const data = JSON.parse(fs.readFileSync(path.join(APP_DIR, 'data', 'game-data.json'), 'utf8'));
    for (const config of data.configs || []) {
      for (const variant of config.maps || []) {
        if (variant.tilePath) SAT_INDEX[variant.key] = variant;
      }
    }
  } catch (error) { /* ignore */ }
  return SAT_INDEX;
}

function satTileFile(key, z, x, y) {
  return path.join(APP_DIR, 'maps', 'satellite', key, String(z), String(x), `${y}.png`);
}

async function fetchSatTile(key, z, x, y) {
  const file = satTileFile(key, z, x, y);
  try {
    const data = await fs.promises.readFile(file);
    return { data, cached: true };
  } catch (error) { /* not cached */ }
  const variant = satIndex()[key];
  if (!variant) return null;
  const remote = variant.tilePath
    .replace('{z}', z)
    .replace('{x}', x)
    .replace('{y}', y);
  const response = await net.fetch(remote, {
    headers: {
      Referer: 'https://tarkov.dev/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      Accept: 'image/avif,image/webp,image/png,image/*,*/*;q=0.8',
    },
  });
  if (!response.ok) return null;
  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, buffer);
  return { data: buffer, cached: false };
}

function satTileRange(variant, zoom) {
  const [a, b, c, d] = variant.transform;
  const tileSize = variant.tileSize || 256;
  const scale = 2 ** zoom;
  const xs = [];
  const ys = [];
  for (const [wx, wz] of variant.bounds) {
    xs.push(scale * (b - a * wx));
    ys.push(scale * (d - c * wz));
  }
  return {
    x0: Math.floor(Math.min(...xs) / tileSize),
    x1: Math.floor(Math.max(...xs) / tileSize),
    y0: Math.floor(Math.min(...ys) / tileSize),
    y1: Math.floor(Math.max(...ys) / tileSize),
  };
}

function satTileList(variant, maxZoom) {
  const tiles = [];
  const top = Math.min(maxZoom || variant.maxZoom || 6, variant.maxZoom || 6);
  for (let z = variant.minZoom || 0; z <= top; z += 1) {
    const range = satTileRange(variant, z);
    for (let x = range.x0; x <= range.x1; x += 1) {
      for (let y = range.y0; y <= range.y1; y += 1) {
        tiles.push({ z, x, y });
      }
    }
  }
  return tiles;
}

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  } catch {
    res.writeHead(400).end('bad request');
    return;
  }
  if (pathname === '/' || pathname === '') pathname = '/index.html';
  if (pathname.startsWith('/sat/')) {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length === 5) {
      const [, key, z, x, yName] = parts;
      const y = yName.replace(/\.png$/i, '');
      fetchSatTile(key, Number(z), Number(x), Number(y))
        .then((tile) => {
          if (!tile) {
            const blank = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
            res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' }).end(blank);
            return;
          }
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000' }).end(tile.data);
        })
        .catch(() => res.writeHead(502).end('fetch failed'));
      return;
    }
  }
  const filePath = path.join(APP_DIR, path.normalize(pathname).replace(/^[\\/]+/, ''));
  if (!filePath.startsWith(APP_DIR)) {
    res.writeHead(403).end('forbidden');
    return;
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Only extension-less routes fall back to the shell page; a missing
      // asset must stay a 404 so the reconstruction shows real gaps.
      if (path.extname(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('not found');
        return;
      }
      const fallback = path.join(APP_DIR, 'index.html');
      fs.readFile(fallback, (e2, data) => {
        if (e2) {
          res.writeHead(404).end('not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
        res.end(data);
      });
      return;
    }
    fs.readFile(filePath, (e, data) => {
      if (e) {
        res.writeHead(500).end('read error');
        return;
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Content-Length': data.length,
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(data);
    });
  });
}

const DEFAULT_PORT = 47653;

function listenOnce(port) {
  return new Promise((resolve, reject) => {
    const server = http.createServer(serveStatic);
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

async function startServer() {
  const saved = Number(readConfig().serverPort) || DEFAULT_PORT;
  // A stable port keeps the renderer origin (and therefore localStorage:
  // start mode, prefs, key bindings) identical across launches.
  for (let offset = 0; offset < 12; offset += 1) {
    const port = saved + offset;
    try {
      const server = await listenOnce(port);
      writeConfig({ serverPort: port });
      return `http://127.0.0.1:${port}`;
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
    }
  }
  const server = await listenOnce(0);
  const { port } = server.address();
  writeConfig({ serverPort: port });
  return `http://127.0.0.1:${port}`;
}

/* ----------------------------------------------------------- LAN sync server */

function lanAddress() {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family !== 'IPv4' || net.internal) continue;
      const ip = net.address;
      let score = 5;
      if (ip.startsWith('192.168.')) score = 0;
      else if (ip.startsWith('10.')) score = 1;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) score = 2;
      else if (ip.startsWith('169.254.')) score = 9;
      if (/radmin|vethernet|virtual|loopback/i.test(name)) score += 3;
      candidates.push({ ip, score });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  return candidates.length ? candidates[0].ip : '127.0.0.1';
}

function syncInfo() {
  if (!STATE.sync) return null;
  const { port, token } = STATE.sync;
  return {
    port,
    token,
    url: `http://${lanAddress()}:${port}/?remote=1&token=${token}`,
    local: `http://127.0.0.1:${port}/?remote=1&token=${token}`,
  };
}

function broadcastSync(payload) {
  if (!STATE.sync) return;
  const data = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of [...STATE.sync.clients]) {
    try {
      client.write(data);
    } catch {
      STATE.sync.clients.delete(client);
    }
  }
}

async function startSyncServer() {
  if (STATE.sync) return syncInfo();

  const preferred = Number(readConfig().syncPort) || 47654;
  const token = crypto.randomBytes(6).toString('hex');
  const clients = new Set();

  const handler = (req, res) => {
    const url = new URL(req.url, 'http://sync.local');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'content-type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      if (url.searchParams.get('token') !== token) {
        res.writeHead(403).end('forbidden');
        return;
      }
      if (url.pathname === '/api/state' && req.method === 'POST') {
        let raw = '';
        req.on('data', (chunk) => { raw += chunk; if (raw.length > 2e6) req.destroy(); });
        req.on('end', () => {
          let payload = null;
          try { payload = JSON.parse(raw); } catch { res.writeHead(400).end('bad json'); return; }
          STATE.sync.latest = payload;
          broadcastSync(payload);
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
        });
        return;
      }
      if (url.pathname === '/api/control' && req.method === 'POST') {
        let raw = '';
        req.on('data', (chunk) => { raw += chunk; if (raw.length > 2e6) req.destroy(); });
        req.on('end', () => {
          let payload = null;
          try { payload = JSON.parse(raw); } catch { res.writeHead(400).end('bad json'); return; }
          if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
            STATE.mainWindow.webContents.send('rr:remote-control', payload);
          }
          res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
        });
        return;
      }
      if (url.pathname === '/api/events') {
        res.writeHead(200, {
          'content-type': 'text/event-stream; charset=utf-8',
          'cache-control': 'no-cache, no-transform',
          connection: 'keep-alive',
        });
        res.write(': connected\n\n');
        if (STATE.sync.latest) res.write(`data: ${JSON.stringify(STATE.sync.latest)}\n\n`);
        clients.add(res);
        req.on('close', () => clients.delete(res));
        return;
      }
      if (url.pathname === '/api/latest') {
        res.writeHead(200, { 'content-type': 'application/json' })
          .end(JSON.stringify(STATE.sync.latest || {}));
        return;
      }
      res.writeHead(404).end('not found');
      return;
    }
    serveStatic(req, res);
  };

  const listen = (port) => new Promise((resolve, reject) => {
    const server = http.createServer(handler);
    server.once('error', reject);
    server.listen(port, '0.0.0.0', () => resolve(server));
  });

  let server = null;
  let port = preferred;
  for (let offset = 0; offset < 12 && !server; offset += 1) {
    try {
      server = await listen(preferred + offset);
      port = preferred + offset;
    } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
    }
  }
  if (!server) return null;

  STATE.sync = { server, port, token, clients, latest: null };
  writeConfig({ syncPort: port });
  const info = syncInfo();
  if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
    STATE.mainWindow.webContents.send('rr:sync-ready', info);
  }
  return info;
}

/* ------------------------------------------------------------ screenshot I/O */

function scanScreenshots(folder) {
  if (!folder) return null;
  let best = null;
  let entries;
  try {
    entries = fs.readdirSync(folder, { withFileTypes: true });
  } catch (error) {
    return { error: `无法读取截图目录：${error.message}` };
  }
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(png|jpe?g)$/i.test(entry.name)) continue;
    let mtime = 0;
    try {
      mtime = fs.statSync(path.join(folder, entry.name)).mtimeMs;
    } catch {
      continue;
    }
    if (!best || mtime > best.lastModified) {
      best = { name: entry.name, lastModified: mtime };
    }
  }
  return best;
}

function sendShot(shot) {
  if (!shot || !shot.name) return;
  if (shot.lastModified && shot.lastModified <= STATE.lastShotMtime) return;
  if (!shot.lastModified && shot.name === STATE.lastShotName) return;
  STATE.lastShotName = shot.name;
  STATE.lastShotMtime = shot.lastModified || 0;
  if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
    STATE.mainWindow.webContents.send('rr:shot', shot);
  }
}

function startWatcher() {
  if (STATE.watcherTimer) clearInterval(STATE.watcherTimer);
  STATE.watcherTimer = null;
  if (!STATE.screenshotFolder) return;
  const folder = STATE.screenshotFolder;
  STATE.watcherTimer = setInterval(() => {
    const shot = scanScreenshots(folder);
    if (shot && shot.error) {
      if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
        STATE.mainWindow.webContents.send('rr:shot-error', shot.error);
      }
      return;
    }
    if (shot) {
      sendShot(shot);
      if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
        STATE.mainWindow.webContents.send('rr-push-now');
      }
    }
  }, 250);
}

/* ---------------------------------------------------------- screenshot cleanup */

const SHOT_NAME_RE = /^\d{4}-\d{2}-\d{2}\[\d{2}-\d{2}\]_/;

async function cleanupScreenshots() {
  const folder = STATE.screenshotFolder || readConfig().screenshotFolder || '';
  if (!folder) return { count: 0, folder: '' };
  let entries = [];
  try {
    entries = fs.readdirSync(folder, { withFileTypes: true });
  } catch {
    return { count: 0, folder };
  }
  const files = entries
    .filter((entry) => entry.isFile() && /\.(png|jpe?g)$/i.test(entry.name) && SHOT_NAME_RE.test(entry.name))
    .map((entry) => path.join(folder, entry.name));
  let count = 0;
  for (const file of files) {
    try {
      await shell.trashItem(file);
      count += 1;
    } catch {
      /* locked or already gone */
    }
  }
  STATE.lastShotName = '';
  STATE.lastShotMtime = 0;
  return { count, folder };
}

/* --------------------------------------------------------------- shortcuts */

function acceleratorFor(key) {
  if (!key) return null;
  const raw = String(key).trim();
  if (!raw) return null;
  if (/^f\d{1,2}$/i.test(raw)) return raw.toUpperCase();
  if (/^[a-z]$/i.test(raw)) return raw.toUpperCase();
  if (/^\d$/.test(raw)) return raw;
  const named = {
    space: 'Space', enter: 'Return', escape: 'Escape', tab: 'Tab',
    arrowup: 'Up', arrowdown: 'Down', arrowleft: 'Left', arrowright: 'Right',
  };
  return named[raw.toLowerCase()] || raw;
}

function applyGlobalShortcuts(keys) {
  for (const acc of STATE.shortcuts) {
    try { globalShortcut.unregister(acc); } catch { /* ignore */ }
  }
  STATE.shortcuts = [];
  const next = acceleratorFor(keys && keys.next);
  const prev = acceleratorFor(keys && keys.prev);
  const register = (acc, delta) => {
    if (!acc) return;
    try {
      if (globalShortcut.register(acc, () => {
        if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
          STATE.mainWindow.webContents.send('rr-global-step', delta);
        }
        if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) {
          STATE.miniWindow.webContents.send('rr-global-step', delta);
        }
      })) {
        STATE.shortcuts.push(acc);
      }
    } catch {
      /* an OS-reserved accelerator is simply unavailable */
    }
  };
  register(next, 1);
  register(prev, -1);
  return STATE.shortcuts;
}

/* ----------------------------------------------------------------- windows */

function createMainWindow(baseUrl) {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 720,
    title: 'Tarkov Task Map',
    backgroundColor: '#0a0a0a',
    autoHideMenuBar: true,
    icon: path.join(APP_DIR, fs.existsSync(path.join(APP_DIR, 'icon.ico')) ? 'icon.ico' : 'icon-192.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadURL(`${baseUrl}/index.html`);
  win.webContents.on('did-finish-load', async () => {
    try {
      const info = await cleanupScreenshots();
      win.webContents.send('rr-cleanup', { ...info, phase: 'open' });
    } catch (error) { /* ignore */ }
  });
  // Minimize goes to the tray instead of the taskbar.
  win.on('minimize', (event) => {
    event.preventDefault();
    win.hide();
  });
  // Close still cleans up the screenshot folder, but exits immediately and silently.
  win.on('close', (event) => {
    if (STATE.allowClose) return;
    event.preventDefault();
    if (STATE.closingCleanup) return;
    STATE.closingCleanup = true;
    cleanupScreenshots()
      .catch(() => {})
      .finally(() => {
        STATE.allowClose = true;
        app.quit();
      });
  });
  win.on('closed', () => { STATE.mainWindow = null; });
  return win;
}

function openMiniWindow() {
  // Mini overlay removed: the LAN sync server replaces it.
  startSyncServer().catch(() => {});
  return false;
  if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) {
    if (STATE.miniWindow.isMinimized()) STATE.miniWindow.restore();
    STATE.miniWindow.show();
    STATE.miniWindow.focus();
    if (STATE.mainWindow) STATE.mainWindow.webContents.send('rr-mini-ready', true);
    return true;
  }
  const opacity = Math.min(1, Math.max(0.4, Number(readConfig().miniOpacity) || 1));
  const mini = new BrowserWindow({
    width: 380,
    height: 560,
    minWidth: 300,
    minHeight: 380,
    frame: false,
    transparent: false,
    backgroundColor: '#0a0a0a',
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: false,
    title: 'Tarkov Task Map 悬浮小窗',
    icon: path.join(APP_DIR, 'icon-192.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  mini.setAlwaysOnTop(STATE.miniPinned, 'screen-saver');
  mini.setOpacity(opacity);
  mini.loadURL(`${STATE.baseUrl}/mini.html`);
  mini.webContents.on('did-finish-load', () => {
    if (STATE.mainWindow) STATE.mainWindow.webContents.send('rr-mini-ready', true);
  });
  mini.on('closed', () => { STATE.miniWindow = null; });
  STATE.miniWindow = mini;
  return true;
}

/* --------------------------------------------------------------------- IPC */

function registerIpc() {
  ipcMain.on('rr:prefs-get', (event) => {
    event.returnValue = { startMode: readConfig().startMode || '' };
  });
  ipcMain.on('rr:prefs-set', (_event, key, value) => {
    if (key === 'rr.startMode') writeConfig({ startMode: String(value || '') });
  });

  ipcMain.handle('rr:version', () => app.getVersion());
  ipcMain.handle('rr:tray-info', () => ({ exists: Boolean(STATE.tray), iconEmpty: STATE.trayIconEmpty }));
  ipcMain.handle('rr:prefetch-satellite', async (event, payload = {}) => {
    const variant = satIndex()[payload.key];
    if (!variant) return { total: 0, done: 0, failed: 0 };
    const tiles = satTileList(variant, Number(payload.maxZoom) || 4);
    const total = tiles.length;
    let done = 0;
    let failed = 0;
    let cursor = 0;
    const workers = Array.from({ length: 6 }, async () => {
      while (cursor < tiles.length) {
        const tile = tiles[cursor];
        cursor += 1;
        try {
          const result = await fetchSatTile(payload.key, tile.z, tile.x, tile.y);
          if (result) done += 1; else failed += 1;
        } catch (error) {
          failed += 1;
        }
        if (done % 25 === 0) {
          try { event.sender.send('rr-sat-progress', { key: payload.key, done, failed, total }); } catch (error) { /* ignore */ }
        }
      }
    });
    await Promise.all(workers);
    return { total, done, failed };
  });
  ipcMain.handle('rr:open-app', () => {
    if (STATE.mainWindow) STATE.mainWindow.loadURL(`${STATE.baseUrl}/index.html`);
  });

  ipcMain.handle('rr:choose-shots', async () => {
    const current = readConfig().screenshotFolder || '';
    const result = await dialog.showOpenDialog(STATE.mainWindow, {
      title: '选择《逃离塔科夫》截图目录',
      defaultPath: current || app.getPath('pictures'),
      properties: ['openDirectory'],
    });
    if (result.canceled || !result.filePaths.length) return { folder: current };
    const folder = result.filePaths[0];
    STATE.screenshotFolder = folder;
    writeConfig({ screenshotFolder: folder });
    const shot = scanScreenshots(folder);
    if (shot) { STATE.lastShotName = shot.name; STATE.lastShotMtime = shot.lastModified || 0; }
    startWatcher();
    return { folder, shot: shot && !shot.error ? shot : null };
  });

  ipcMain.handle('rr:shots-state', () => {
    const folder = STATE.screenshotFolder || readConfig().screenshotFolder || '';
    STATE.screenshotFolder = folder;
    if (folder) {
      const shot = scanScreenshots(folder);
      if (shot && !shot.error) {
        STATE.lastShotName = shot.name;
        return { folder, shot };
      }
    }
    return { folder, shot: null };
  });

  ipcMain.handle('rr:shots-refresh', () => {
    const folder = STATE.screenshotFolder || readConfig().screenshotFolder || '';
    if (!folder) return { folder: '', shot: null };
    const shot = scanScreenshots(folder);
    if (shot && shot.error) return { folder, error: shot.error };
    if (shot) { STATE.lastShotName = shot.name; STATE.lastShotMtime = shot.lastModified || 0; }
    return { folder, shot };
  });

  ipcMain.handle('rr:open-shots', () => {
    const folder = STATE.screenshotFolder || readConfig().screenshotFolder;
    if (folder) shell.openPath(folder);
  });

  ipcMain.handle('rr:open-mini', () => false);
  ipcMain.handle('rr:sync-start', async () => {
    const info = await startSyncServer();
    return info;
  });
  ipcMain.handle('rr:mini-pin', () => {
    STATE.miniPinned = !STATE.miniPinned;
    if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) {
      STATE.miniWindow.setAlwaysOnTop(STATE.miniPinned, 'screen-saver');
    }
    return STATE.miniPinned;
  });
  ipcMain.handle('rr:mini-pin-state', () => STATE.miniPinned);
  ipcMain.handle('rr:mini-minimize', () => {
    if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) STATE.miniWindow.minimize();
    return true;
  });
  ipcMain.handle('rr:close-mini', () => {
    if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) STATE.miniWindow.close();
    return true;
  });
  ipcMain.handle('rr:mini-state', (_event, payload) => {
    if (!STATE.miniWindow || STATE.miniWindow.isDestroyed()) return;
    STATE.miniWindow.webContents.send('rr:mini-state', payload);
  });
  ipcMain.handle('rr:mini-step', (_event, delta) => {
    if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
      STATE.mainWindow.webContents.send('rr-mini-step', Number(delta) || 1);
    }
  });
  ipcMain.handle('rr:mini-find', (_event, payload) => {
    if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
      STATE.mainWindow.webContents.send('rr-mini-find', payload || { found: false, index: 0 });
    }
  });
  ipcMain.handle('rr:mini-overview', () => {
    if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
      STATE.mainWindow.webContents.send('rr-mini-overview', true);
    }
  });
  ipcMain.handle('rr:mini-route', () => {
    if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
      STATE.mainWindow.webContents.send('rr-mini-route', true);
    }
  });
  ipcMain.handle('rr:mini-ready', () => {
    if (STATE.mainWindow && !STATE.mainWindow.isDestroyed()) {
      STATE.mainWindow.webContents.send('rr-mini-ready', true);
    }
  });
  ipcMain.handle('rr:set-mini-opacity', (_event, value) => {
    const percent = Math.min(100, Math.max(40, Number(value) || 100));
    writeConfig({ miniOpacity: percent });
    if (STATE.miniWindow && !STATE.miniWindow.isDestroyed()) {
      STATE.miniWindow.setOpacity(percent / 100);
    }
  });
  ipcMain.handle('rr:set-global-shortcuts', () => { globalShortcut.unregisterAll(); return 0; });
}

/* -------------------------------------------------------------------- tray */

function showMainWindow() {
  if (!STATE.mainWindow || STATE.mainWindow.isDestroyed()) return;
  if (STATE.mainWindow.isMinimized()) STATE.mainWindow.restore();
  STATE.mainWindow.show();
  STATE.mainWindow.focus();
}

function createTray() {
  if (STATE.tray) return;
  const trayPng = path.join(APP_DIR, 'tray.png');
  const icoPath = path.join(APP_DIR, 'icon.ico');
  const pngPath = path.join(APP_DIR, 'icon-192.png');
  let image = nativeImage.createFromPath(fs.existsSync(trayPng) ? trayPng : (fs.existsSync(icoPath) ? icoPath : pngPath));
  if (image.isEmpty()) image = nativeImage.createFromPath(pngPath);
  if (!image.isEmpty() && !fs.existsSync(trayPng)) image = image.resize({ width: 16, height: 16 });
  STATE.trayIconEmpty = image.isEmpty();
  const tray = new Tray(image);
  tray.setToolTip('Tarkov Task Map');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示主界面', click: showMainWindow },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() },
  ]));
  tray.on('click', showMainWindow);
  tray.on('double-click', showMainWindow);
  STATE.tray = tray;
  promoteTrayIcon();
}

// Windows 11 hides new tray icons in the overflow panel. Mark our own icon as
// promoted (shown in the taskbar corner) for this user.
function promoteTrayIcon() {
  try {
    execFile('reg.exe', ['query', 'HKCU\\Control Panel\\NotifyIconSettings', '/s', '/v', 'ExecutablePath'], { windowsHide: true }, (error, stdout) => {
      if (error || !stdout) return;
      let key = '';
      for (const line of stdout.split(/\r?\n/)) {
        const keyMatch = line.match(/^(HKEY_CURRENT_USER\\Control Panel\\NotifyIconSettings\\[^\r\n]+)$/);
        if (keyMatch) key = keyMatch[1];
        const valueMatch = line.match(/ExecutablePath\s+REG_\w+\s+(.+)$/i);
        if (valueMatch && key && valueMatch[1].trim().toLowerCase() === process.execPath.toLowerCase()) {
          execFile('reg.exe', ['add', key, '/v', 'IsPromoted', '/t', 'REG_DWORD', '/d', '1', '/f'], { windowsHide: true }, () => {});
        }
      }
    });
  } catch (error) { /* ignore */ }
}

/* -------------------------------------------------------------------- boot */

// Keep timers and IPC responsive while the game is fullscreen/occluding us.
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (STATE.mainWindow) {
      if (STATE.mainWindow.isMinimized()) STATE.mainWindow.restore();
      STATE.mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    STATE.baseUrl = await startServer();
    STATE.screenshotFolder = readConfig().screenshotFolder || '';
    registerIpc();
    STATE.mainWindow = createMainWindow(STATE.baseUrl);
    createTray();
    if (STATE.screenshotFolder) startWatcher();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        STATE.mainWindow = createMainWindow(STATE.baseUrl);
      }
    });
  });

  app.on('window-all-closed', () => {
    if (STATE.watcherTimer) clearInterval(STATE.watcherTimer);
    globalShortcut.unregisterAll();
    app.quit();
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (STATE.sync && STATE.sync.server) {
      try { STATE.sync.server.close(); } catch { /* ignore */ }
      STATE.sync = null;
    }
  });
}
