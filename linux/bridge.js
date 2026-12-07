// Linux support for Lumen.
//
// X11 sessions: uiohook-napi and Electron's own cursor/shortcut APIs just work.
// KDE Plasma Wayland: Lumen runs through XWayland (so it can place always-on-top,
// click-through overlays), but XWayland only sees X11 windows. A small KWin effect
// (linux/kwin-effect) reads the real pointer and buttons and reports them by moving
// two 1x1 offscreen windows that Lumen owns. See the effect for the encoding.
const { BrowserWindow, app } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const EFFECT_ID = 'lumencursorbridge';
const BASE = -30000;
const debug = (...a) => { if (process.env.LUMEN_DEBUG) console.log('[bridge]', ...a); };

const isWayland = () => process.env.XDG_SESSION_TYPE === 'wayland' || !!process.env.WAYLAND_DISPLAY;
const isKde = () => /kde/i.test(process.env.XDG_CURRENT_DESKTOP || '') || process.env.KDE_FULL_SESSION === 'true';

// Electron defaults to native Wayland, where windows can't position themselves or stay
// on top. Restart once under XWayland. Must run before app 'ready'.
function ensureX11() {
  if (process.platform !== 'linux' || !isWayland()) return false;
  if (process.argv.some((a) => a.startsWith('--ozone-platform'))) return false;
  // packaged builds get the flag from their launcher script (build/after-pack.js);
  // relaunching from inside an AppImage loses its mount
  if (process.env.LUMEN_NO_RELAUNCH || process.env.APPIMAGE) return false;
  const args = process.argv.slice(1);
  app.relaunch({ args: ['--ozone-platform=x11', ...args] });
  app.exit(0);
  return true;
}

function call(dest, objPath, method, ...args) {
  return new Promise((resolve) => {
    execFile('dbus-send', ['--session', '--print-reply', `--dest=${dest}`, objPath, method, ...args.map((a) => `string:${a}`)],
      { timeout: 3000 }, (err, out) => resolve(err ? null : String(out)));
  });
}
const dbus = (method, ...args) => call('org.kde.KWin', '/Effects', `org.kde.kwin.Effects.${method}`, ...args);
const dataHome = () => process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');

// KWin script that keeps Lumen's windows out of the taskbar/Alt+Tab and on top.
const SCRIPT_NAME = 'lumen-cursor-fx-rules';
async function loadRulesScript() {
  const file = path.join(dataHome(), 'lumen-cursor-fx', 'kwin-rules.js');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, fs.readFileSync(path.join(__dirname, 'kwin-script', 'main.js')));
  await call('org.kde.KWin', '/Scripting', 'org.kde.kwin.Scripting.unloadScript', SCRIPT_NAME);
  const out = await call('org.kde.KWin', '/Scripting', 'org.kde.kwin.Scripting.loadScript', file, SCRIPT_NAME);
  const id = out && (out.match(/int32 (-?\d+)/) || [])[1];
  if (id === undefined || Number(id) < 0) { console.warn('KWin did not load the Lumen window rules'); return; }
  await call('org.kde.KWin', `/Scripting/Script${id}`, 'org.kde.kwin.Script.run');
  debug('rules script', id);
}

// Copy the effect into ~/.local/share/kwin/effects (KWin can't read inside the asar).
function installEffect() {
  const src = path.join(__dirname, 'kwin-effect');
  const dst = path.join(dataHome(), 'kwin', 'effects', EFFECT_ID);
  const files = ['metadata.json', path.join('contents', 'code', 'main.js')];
  let changed = false;
  for (const f of files) {
    const data = fs.readFileSync(path.join(src, f));
    const out = path.join(dst, f);
    let old = null; try { old = fs.readFileSync(out); } catch {}
    if (!old || !old.equals(data)) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, data); changed = true; }
  }
  return changed;
}

function helperWindow(title, size) {
  const w = new BrowserWindow({
    x: BASE, y: BASE, width: size, height: size, title,
    frame: false, transparent: true, resizable: false, focusable: true, // KWin won't move non-focusable windows
    skipTaskbar: true, hasShadow: false, show: false,
    webPreferences: { backgroundThrottling: false },
  });
  w.loadURL('data:text/html,' + encodeURIComponent(`<title>${title}</title>`));
  w.once('ready-to-show', () => { w.showInactive(); w.setTitle(title); w.setSkipTaskbar(true); });
  return w;
}

// Qt button mask -> uiohook button numbers (1 left, 2 right, 3 middle, 4/5 side)
const BUTTONS = [[1, 1], [2, 2], [4, 3], [8, 4], [16, 5]];

// Starts the KWin bridge. Returns null when not on KDE Wayland or when KWin refuses.
// handlers: { mouse(type, button, x, y), hotkey(index) }
async function startKwinBridge(handlers) {
  if (process.platform !== 'linux' || !isWayland() || !isKde()) return null;
  let changed;
  try { changed = installEffect(); } catch (e) { console.error('kwin effect install failed:', e.message); return null; }
  if (changed) await dbus('unloadEffect', EFFECT_ID);

  try { await loadRulesScript(); } catch (e) { console.warn('KWin rules script failed:', e.message); }
  const posWin = helperWindow('lumen-bridge-pos', 1);
  const evtWin = helperWindow('lumen-bridge-evt', 2);
  const state = { x: 0, y: 0, buttons: 0, seen: false, active: true };

  posWin.on('move', () => {
    const [x, y] = posWin.getPosition();
    // the effect always parks it at negative coordinates; anything else is KWin's initial placement
    if (x >= 0 || y >= 0 || (x === BASE && y === BASE && !state.seen)) return;
    state.x = x - BASE; state.y = y - BASE; state.seen = true;
    debug('pos', state.x, state.y);
  });
  evtWin.on('move', () => {
    if (evtWin.getPosition()[0] >= 0) return; // initial placement
    const code = evtWin.getPosition()[0] - BASE;
    debug('evt', code, evtWin.getPosition()[1] - BASE);
    if (code >= 100 && code < 120) return handlers.hotkey(code - 100);
    if (code < 0 || code > 31) return;
    const [x, y] = [state.x, state.y];
    for (const [bit, btn] of BUTTONS) {
      const now = !!(code & bit), was = !!(state.buttons & bit);
      if (now !== was) handlers.mouse(now ? 'down' : 'up', btn, x, y);
    }
    state.buttons = code;
  });

  const ok = await dbus('loadEffect', EFFECT_ID);
  debug('loadEffect', ok && ok.trim());
  if (!ok || !/boolean true/.test(ok)) {
    console.warn('KWin did not load the Lumen bridge effect');
    // it may already be loaded from a previous run; treat "already loaded" as fine
    const loaded = await dbus('isEffectLoaded', EFFECT_ID);
    if (!loaded || !/boolean true/.test(loaded)) { posWin.destroy(); evtWin.destroy(); return null; }
  }

  return {
    kind: 'kwin',
    cursor: () => (state.seen ? { x: state.x, y: state.y } : null),
    stop: () => {
      state.active = false;
      execFile('dbus-send', ['--session', '--dest=org.kde.KWin', '/Effects', 'org.kde.kwin.Effects.unloadEffect', `string:${EFFECT_ID}`]);
      execFile('dbus-send', ['--session', '--dest=org.kde.KWin', '/Scripting', 'org.kde.kwin.Scripting.unloadScript', `string:${SCRIPT_NAME}`]);
    },
  };
}

// KWin's own magnifier: a real zoom lens without screen-capture prompts.
async function toggleKwinMagnifier(on) {
  if (on) {
    await dbus('loadEffect', 'magnifier');
    execFile('dbus-send', ['--session', '--dest=org.kde.kglobalaccel', '/component/kwin', 'org.kde.kglobalaccel.Component.invokeShortcut', 'string:view_zoom_in']);
  } else {
    await dbus('unloadEffect', 'magnifier');
  }
}

module.exports = { ensureX11, startKwinBridge, toggleKwinMagnifier, isWayland, isKde };
