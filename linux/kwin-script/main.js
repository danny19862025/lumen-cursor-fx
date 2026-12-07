// Lumen Cursor FX window rules for KWin. Electron's X11 window hints don't
// survive XWayland, so this keeps Lumen's overlays and 1-2px bridge windows out
// of the taskbar and Alt+Tab, and keeps the overlays above everything.
function fix(w) {
    if (!w || !/lumen/i.test(w.resourceClass || "")) return;
    var g = w.frameGeometry;
    var helper = g.width <= 2 && g.height <= 2;
    var overlay = !helper && !w.wantsInput;
    if (!helper && !overlay) return; // the settings window is a normal window
    w.skipTaskbar = true;
    w.skipSwitcher = true;
    w.skipPager = true;
    if (overlay) {
        w.keepAbove = true;
        w.onAllDesktops = true;
        var o = w.output && w.output.geometry;
        if (o && (g.width !== o.width || g.height !== o.height)) w.frameGeometry = { x: o.x, y: o.y, width: o.width, height: o.height };
    }
}
workspace.windowList().forEach(fix);
workspace.windowAdded.connect(function (w) {
    fix(w);
    // Electron shows the window before its final size and hints settle
    w.frameGeometryChanged.connect(function () { fix(w); });
});
