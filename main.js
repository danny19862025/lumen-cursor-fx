// Lumen — system-wide cursor effects for Windows and Linux (Electron)
const { app, BrowserWindow, screen, ipcMain, globalShortcut, Tray, Menu, nativeImage, desktopCapturer, shell, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { DEFAULTS, LOOKS } = require('./shared/presets');
const linux = require('./linux/bridge');

// Linux on Wayland: restart under XWayland before anything else happens
if (linux.ensureX11()) return;

let uIOhook = null;
try { ({ uIOhook } = require('uiohook-napi')); } catch (e) { console.warn('uiohook-napi unavailable, clicks disabled:', e.message); }

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');

const SETTINGS_FILE = () => path.join(app.getPath('userData'), 'settings.json');
let settings = structuredClone(DEFAULTS);
let overlays = [];
let settingsWin = null;
let tray = null;
let lastFps = 0;
let bridge = null;     // KWin bridge on KDE Wayland (see linux/bridge.js)
let kwinMagnifier = false;
const IS_LINUX = process.platform === 'linux';

function deepMerge(base, patch) {
  for (const k of Object.keys(patch || {})) {
    const v = patch[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') deepMerge(base[k], v);
    else base[k] = v;
  }
  return base;
}

function loadSettings() {
  try { deepMerge(settings, JSON.parse(fs.readFileSync(SETTINGS_FILE(), 'utf8'))); } catch {}
}
let saveTimer = null;
function saveSettings() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(SETTINGS_FILE(), JSON.stringify(settings, null, 2)); } catch (e) { console.error(e); }
  }, 300);
}

function broadcast(channel, payload) {
  for (const w of [...overlays, settingsWin]) if (w && !w.isDestroyed()) w.webContents.send(channel, payload);
}

function applySettings(patch) {
  deepMerge(settings, patch);
  saveSettings();
  broadcast('settings', settings);
  refreshTray();
  registerHotkeys();
  if (kwinMagnifier && !settings.magnifier.enabled) { kwinMagnifier = false; linux.toggleKwinMagnifier(false); }
}

// ---------- overlays (one per display) ----------
function createOverlays() {
  for (const w of overlays) if (!w.isDestroyed()) w.destroy();
  overlays = screen.getAllDisplays().map((d) => {
    const w = new BrowserWindow({
      x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height,
      transparent: true, frame: false, resizable: false, movable: false,
      focusable: false, skipTaskbar: true, hasShadow: false, show: false,
      alwaysOnTop: true, fullscreenable: false,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
    });
    w.setAlwaysOnTop(true, 'screen-saver');
    w.setIgnoreMouseEvents(true);
    w.setVisibleOnAllWorkspaces(true);
    w.loadFile('overlay/overlay.html', { query: { x: d.bounds.x, y: d.bounds.y, w: d.bounds.width, h: d.bounds.height, id: String(d.id), primary: d.id === screen.getPrimaryDisplay().id ? 1 : 0 } });
    w.once('ready-to-show', () => { w.showInactive(); w.setTitle('lumen-overlay'); w.setSkipTaskbar(true); w.setAlwaysOnTop(true, 'screen-saver'); });
    w.on('page-title-updated', (e) => e.preventDefault());
    return w;
  });
}

// keep overlays above newly-focused topmost windows
setInterval(() => { for (const w of overlays) if (!w.isDestroyed()) w.moveTop(); }, 2000);

// ---------- settings window ----------
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.show(); settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 1120, height: 760, minWidth: 900, minHeight: 600,
    frame: false, backgroundColor: '#0d0f16', show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  settingsWin.loadFile('settings/settings.html');
  settingsWin.once('ready-to-show', () => settingsWin.show());
  settingsWin.on('closed', () => { settingsWin = null; });
}

// ---------- tray ----------
function refreshTray() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Lumen', click: openSettings },
    { label: settings.enabled ? 'Turn effects off' : 'Turn effects on', click: () => applySettings({ enabled: !settings.enabled }) },
    { label: 'Play demo', click: () => broadcast('demo') },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  tray.setToolTip(`Lumen — effects ${settings.enabled ? 'on' : 'off'}`);
}

// ---------- hotkeys ----------
const HOTKEY_ACTIONS = [
  () => applySettings({ enabled: !settings.enabled }),
  () => applySettings({ focus: { spotlight: !settings.focus.spotlight } }),
  () => toggleMagnifier(),
  () => broadcast('demo'),
  () => applySettings(surprise()),
];
function registerHotkeys() {
  globalShortcut.unregisterAll();
  if (bridge) return; // KDE Wayland: KWin owns the shortcuts (System Settings → Shortcuts)
  const hk = settings.hotkeys;
  const reg = (acc, fn) => { try { if (acc) globalShortcut.register(acc, fn); } catch {} };
  ['toggle', 'spotlight', 'magnifier', 'demo', 'surprise'].forEach((k, i) => reg(hk[k], HOTKEY_ACTIONS[i]));
}

// Linux can't hide our overlay from screen capture, so the lens would zoom into
// itself. On KDE use KWin's own magnifier instead.
function toggleMagnifier() {
  if (!IS_LINUX) return broadcast('magnifier-toggle');
  if (!linux.isKde() || !settings.magnifier.enabled) return;
  kwinMagnifier = !kwinMagnifier;
  linux.toggleKwinMagnifier(kwinMagnifier);
}

function surprise() {
  const names = Object.keys(LOOKS);
  const name = names[Math.floor(Math.random() * names.length)];
  return { look: name, ...structuredClone(LOOKS[name].settings) };
}

// ---------- global mouse hook ----------
async function startHook() {
  if (IS_LINUX) {
    bridge = await linux.startKwinBridge({
      mouse: (type, button, x, y) => broadcast('mouse', { type, button, x, y }),
      hotkey: (i) => HOTKEY_ACTIONS[i] && HOTKEY_ACTIONS[i](),
    });
    if (bridge) { registerHotkeys(); return; } // XWayland's hook would only see X11 windows
  }
  if (!uIOhook) return;
  const send = (type, e) => {
    const p = screen.getCursorScreenPoint();
    broadcast('mouse', { type, button: e.button, x: p.x, y: p.y, rotation: e.rotation });
  };
  uIOhook.on('mousedown', (e) => send('down', e));
  uIOhook.on('mouseup', (e) => send('up', e));
  uIOhook.on('wheel', (e) => send('wheel', e));
  try { uIOhook.start(); } catch (e) { console.error('mouse hook failed:', e.message); uIOhook = null; }
}

// ---------- IPC ----------
ipcMain.handle('get-settings', () => ({ settings, looks: LOOKS, defaults: DEFAULTS, hookOk: !!(bridge || uIOhook), platform: process.platform, bridge: bridge ? bridge.kind : null, kde: IS_LINUX && linux.isKde() }));
ipcMain.on('set-settings', (_e, patch) => applySettings(patch));
ipcMain.on('apply-look', (_e, name) => {
  if (name === '__surprise') return applySettings(surprise());
  const look = LOOKS[name]; if (!look) return;
  // reset to defaults first so looks are deterministic, keep hotkeys/perf/enabled
  const keep = { enabled: settings.enabled, hotkeys: settings.hotkeys, performance: settings.performance };
  settings = structuredClone(DEFAULTS);
  applySettings({ ...keep, look: name, ...structuredClone(look.settings) });
});
ipcMain.on('reset', () => { settings = structuredClone(DEFAULTS); applySettings({}); });
ipcMain.handle('cursor', () => (bridge && bridge.cursor()) || screen.getCursorScreenPoint());
ipcMain.on('fps', (_e, fps) => { lastFps = fps; if (settingsWin && !settingsWin.isDestroyed()) settingsWin.webContents.send('fps', fps); });
ipcMain.on('demo', () => broadcast('demo'));
ipcMain.on('win', (_e, cmd) => {
  if (!settingsWin) return;
  if (cmd === 'min') settingsWin.minimize();
  if (cmd === 'close') settingsWin.hide();
  if (cmd === 'max') settingsWin.isMaximized() ? settingsWin.unmaximize() : settingsWin.maximize();
});
ipcMain.on('quit', () => app.quit());
const REPO = 'danny19862025/lumen-cursor-fx';
const newer = (a, b) => { // is version a > b
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
};
ipcMain.handle('check-update', async () => {
  const current = app.getVersion();
  try {
    const r = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'lumen-cursor-fx' } });
    if (r.status === 404) return { ok: true, current, latest: current, upToDate: true, note: 'No releases published yet' };
    if (!r.ok) return { ok: false, current, error: `GitHub returned ${r.status}` };
    const j = await r.json();
    const latest = String(j.tag_name || '').replace(/^v/i, '');
    return { ok: true, current, latest, upToDate: !newer(latest, current), url: j.html_url };
  } catch (e) { return { ok: false, current, error: 'No internet connection' }; }
});
ipcMain.handle('app-version', () => app.getVersion());
ipcMain.on('open-url',(_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url); });
ipcMain.handle('screen-source', async (_e, displayId) => {
  if (IS_LINUX) return null; // see toggleMagnifier()
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
  const s = sources.find((x) => String(x.display_id) === String(displayId)) || sources[0];
  return s && s.id;
});
ipcMain.on('capture-exclusion', (e, on) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w && !w.isDestroyed()) w.setContentProtection(!!on);
});

app.on('second-instance', openSettings);

app.whenReady().then(() => {
  app.setAppUserModelId('app.lumen.cursor');
  loadSettings();
  createOverlays();
  screen.on('display-added', createOverlays);
  screen.on('display-removed', createOverlays);
  screen.on('display-metrics-changed', createOverlays);
  const traySize = IS_LINUX ? 24 : 16;
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'icon.png')).resize({ width: traySize, height: traySize }));
  tray.on('click', openSettings);
  refreshTray();
  registerHotkeys();
  startHook();
  openSettings();
  if (process.env.LUMEN_SELFTEST) selfTest(process.env.LUMEN_SELFTEST);
});

// Dev helper: LUMEN_SELFTEST=<outdir> npm start → runs the demo, saves screenshots, prints errors, quits.
function selfTest(outDir) {
  const log = (m) => process.stdout.write(`[selftest] ${m}\n`);
  for (const w of [...overlays, settingsWin]) w.webContents.on('console-message', (e) => { const lvl = e.level ?? e; if (lvl === 'error' || lvl === 3) log('console error: ' + (e.message || JSON.stringify(e))); });
  const shot = async (w, name) => { const img = await w.webContents.capturePage(); fs.writeFileSync(path.join(outDir, name), img.toPNG()); log('saved ' + name); };
  setTimeout(() => { log('hook ' + (bridge ? 'kwin' : uIOhook ? 'ok' : 'missing')); broadcast('demo'); }, 2500);
  setTimeout(() => shot(overlays[0], 'overlay-demo.png'), 5200);
  setTimeout(() => { applySettings({ look: 'galaxy', ...structuredClone(LOOKS.winter.settings), ambient: { style: 'snow', amount: 1.5, companion: 'wisp' }, focus: { halo: true } }); broadcast('demo'); }, 6000);
  setTimeout(() => shot(overlays[0], 'overlay-ambient.png'), 8500);
  setTimeout(() => shot(settingsWin, 'settings.png'), 9000);
  setTimeout(() => { log('fps ' + lastFps); settings = structuredClone(DEFAULTS); saveSettings(); setTimeout(() => app.quit(), 600); }, 9600);
}

app.on('window-all-closed', (e) => e.preventDefault());
// logout / pkill: quit cleanly so the KWin bridge gets unloaded
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => app.quit());
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  try { uIOhook && uIOhook.stop(); } catch {}
  if (bridge) bridge.stop();
  if (kwinMagnifier) linux.toggleKwinMagnifier(false);
});
