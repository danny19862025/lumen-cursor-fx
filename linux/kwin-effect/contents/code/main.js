// Lumen Cursor FX bridge for KWin (Plasma 6, Wayland or X11).
// Wayland apps can't see the global pointer, and KWin effects can't talk D-Bus,
// so this effect reports by moving two tiny offscreen windows that Lumen owns:
//   1x1 position window -> (BASE + cursorX, BASE + cursorY)
//   2x2 event window    -> (BASE + code, BASE + sequence)
// code 0..31 = held mouse buttons (Qt mask), 100+i = hotkey i.
var BASE = -30000;
var pos = null, evt = null, seq = 0, misses = 0;

function isLumen(w) {
    return /lumen/i.test(w.windowClass || "");
}

// Electron's transparent X11 windows reach KWin without a caption, so Lumen's
// windows are told apart by class and size: 1x1 = position, 2x2 = events,
// any other window that can't take focus = a full-screen overlay.
function scan() {
    pos = evt = null;
    var list = effects.stackingOrder;
    for (var i = 0; i < list.length; i++) {
        var w = list[i];
        if (!isLumen(w)) continue;
        if (w.width === 1 && w.height === 1) pos = w;
        else if (w.width === 2 && w.height === 2) evt = w;
        else if (!w.moveable || w.keepAbove) effects.setElevatedWindow(w, true); // paint above panels and fullscreen apps
    }
}

function send(code) {
    if (!evt) scan();
    if (!evt) return;
    seq = (seq + 1) % 1000;
    effects.moveWindow(evt, { x: BASE + code, y: BASE + seq });
}

effects.windowAdded.connect(scan);
effects.windowClosed.connect(function () { scan(); });
scan();

effects.mouseChanged.connect(function (p, old, buttons, oldButtons) {
    if (!pos || !evt) {
        // windows get their caption after mapping, so look again now and then
        if (misses++ % 30 === 0) scan();
        if (!pos) return;
    }
    effects.moveWindow(pos, { x: BASE + Math.round(p.x), y: BASE + Math.round(p.y) });
    if (buttons !== oldButtons) send(buttons & 31);
});

var keys = [
    ["LumenToggle", "Lumen Cursor FX: effects on / off", "Ctrl+Alt+E"],
    ["LumenSpotlight", "Lumen Cursor FX: spotlight", "Ctrl+Alt+S"],
    ["LumenMagnifier", "Lumen Cursor FX: magnifier", "Ctrl+Alt+M"],
    ["LumenDemo", "Lumen Cursor FX: play demo", "Ctrl+Alt+D"],
    ["LumenSurprise", "Lumen Cursor FX: surprise me", "Ctrl+Alt+R"]
];
keys.forEach(function (k, i) {
    registerShortcut(k[0], k[1], k[2], function () { send(100 + i); });
});
