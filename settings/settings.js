(() => {
  'use strict';
  const P = window.LUMEN_PRESETS;
  const api = window.lumen || (window.parent !== window && window.parent.lumenStage) || { // fallback so the page can be previewed in a browser
    getSettings: async () => ({ settings: structuredClone(P.DEFAULTS), looks: P.LOOKS, hookOk: true }),
    setSettings: () => {}, applyLook: () => {}, reset: () => {}, demo: () => {}, win: () => {}, on: () => {},
  };

  // Replace these with your real links.
  const LINKS = {
    github: 'https://github.com/danny19862025/lumen-cursor-fx',
    coffee: 'https://buymeacoffee.com/danny1986',
    archeasy: 'https://github.com/danny19862025/ArchEasy',
  };
  let S = null, LOOKS = P.LOOKS, hookOk = true, page = 'home', PLAT = { platform: 'win32', bridge: null, kde: false };
  const syncers = [];

  // ---------- icons ----------
  const I = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    clicks: '<path d="M9 9l11 4-5 1.5L13 20z"/><path d="M5 3v3M2 6h3M3.5 3.5l2 2M9 2v2"/>',
    trails: '<path d="M4 20c4-1 6-5 8-9s5-7 8-7"/><circle cx="19.5" cy="4.5" r="1.5"/>',
    magnifier: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>',
    ambient: '<path d="M7 17a4 4 0 0 1 0-8 6 6 0 0 1 11.3 1.5A3.5 3.5 0 0 1 17.5 17z"/><path d="M8 20h.01M12 21h.01M16 20h.01"/>',
    focus: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    hotkeys: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 15h10"/>',
    performance: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/>',
    about: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    github: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.4c3-.3 6-1.4 6-6.5a5 5 0 0 0-1.4-3.5 4.6 4.6 0 0 0-.1-3.5s-1.1-.3-3.6 1.4a12.4 12.4 0 0 0-6.4 0C6.1 1.3 5 1.6 5 1.6a4.6 4.6 0 0 0-.1 3.5A5 5 0 0 0 3.5 8.6c0 5.1 3 6.2 6 6.5a3 3 0 0 0-.9 2.4V21"/>',
    coffee: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 2v3M12 2v3"/>',
    // tile icons
    ripple: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10"/>',
    firework: '<path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
    confetti: '<path d="M4 20l5-14 9 9z"/><path d="M14 4h.01M19 9h.01M17 3l1 2M21 6l-2 1"/>',
    lightning: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    splash: '<path d="M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z"/>',
    hearts: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
    comic: '<path d="M12 2l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>',
    sparkle: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
    shockwave: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2 2M17.8 17.8l2 2M19.8 4.2l-2 2M6.2 17.8l-2 2"/>',
    blackhole: '<circle cx="12" cy="12" r="3"/><path d="M3 12a9 4 0 0 0 18 0M21 12A9 4 0 0 0 3 12"/>',
    ring: '<circle cx="12" cy="12" r="8"/>',
    random: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    none: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    ribbon: '<path d="M4 18c3 0 4-12 8-12s5 12 8 12"/>',
    neon: '<path d="M4 20l6-6M14 4l6 6-8 8-6-6z"/>',
    comet: '<circle cx="17" cy="7" r="3"/><path d="M14.5 9.5L4 20M12 7L5 14M17 12l-6 6"/>',
    stardust: '<path d="M9 3l1.5 4.5L15 9l-4.5 1.5L9 15l-1.5-4.5L3 9l4.5-1.5zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/>',
    drift: '<path d="M20 4C10 4 4 10 4 20M20 4c0 10-6 16-16 16M9 15l6-6"/>',
    smoke: '<path d="M5 15a4 4 0 0 1 4-6 5 5 0 0 1 9 2 3 3 0 0 1-1 6H8a3 3 0 0 1-3-2z"/>',
    ghost: '<path d="M6 21V10a6 6 0 0 1 12 0v11l-3-2-3 2-3-2z"/><path d="M10 10h.01M14 10h.01"/>',
    off: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/>',
    sakura: '<path d="M12 12c-2-3-2-6 0-9 2 3 2 6 0 9zM12 12c3-1 6 0 8 2-3 1-6 1-8-2zM12 12c1 3 0 6-3 8-1-3 0-6 3-8zM12 12c-3 0-6-1-8-3 3-1 6-1 8 3z"/>',
    fireflies: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    bubbles: '<circle cx="9" cy="13" r="6"/><circle cx="18" cy="6" r="3"/><path d="M6.5 11a3 3 0 0 1 2.5-2"/>',
    swarm: '<path d="M8 6h.01M16 4h.01M19 12h.01M5 14h.01M12 19h.01M12 11a1 1 0 1 0 0 .1"/>',
    wisp: '<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M9 15c1.5 1.5 4.5 1.5 6 0"/>',
    lens: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    bubble: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
    pixel: '<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>',
  };
  const svg = (k) => `<svg viewBox="0 0 24 24">${I[k] || I.sparkle}</svg>`;
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  // ---------- state helpers ----------
  const get = (path) => path.split('.').reduce((o, k) => (o ? o[k] : undefined), S);
  function set(path, value) {
    const keys = path.split('.'), patch = {};
    let o = patch, s = S;
    keys.forEach((k, i) => { if (i === keys.length - 1) { o[k] = value; s[k] = value; } else { o[k] = {}; o = o[k]; s = s[k]; } });
    api.setSettings(patch);
    syncAll();
  }
  function syncAll() { syncers.forEach((f) => f()); syncHeader(); }

  // ---------- controls ----------
  function tiles(path, options, cols) {
    const el = h(`<div class="tiles"></div>`);
    if (cols) el.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    for (const [key, [name, desc, badge]] of Object.entries(options)) {
      const b = h(`<button class="tile"><span class="ic">${svg(key)}</span><span><b>${name}${badge ? `<span class="badge">${badge}</span>` : ''}</b><small>${desc}</small></span></button>`);
      b.onclick = () => set(path, key);
      syncers.push(() => b.classList.toggle('on', get(path) === key));
      el.append(b);
    }
    return el;
  }
  function slider(label, path, min, max, step, fmt) {
    const el = h(`<div class="ctl"><div class="ctl-top"><label>${label}</label><span class="val"></span></div><input type="range" min="${min}" max="${max}" step="${step}"></div>`);
    const inp = el.querySelector('input'), val = el.querySelector('.val');
    const paint = () => { inp.style.setProperty('--p', ((inp.value - min) / (max - min)) * 100 + '%'); val.textContent = fmt(+inp.value); };
    inp.oninput = () => { paint(); set(path, +inp.value); };
    syncers.push(() => { if (document.activeElement !== inp) inp.value = get(path); paint(); });
    return el;
  }
  function toggle(path) {
    const b = h(`<button class="toggle"></button>`);
    b.onclick = () => set(path, !get(path));
    syncers.push(() => b.classList.toggle('on', !!get(path)));
    return b;
  }
  function seg(path, options) {
    const el = h(`<div class="seg"></div>`);
    for (const [k, label] of Object.entries(options)) {
      const v = /^\d+$/.test(k) ? +k : k;
      const b = h(`<button>${label}</button>`); b.onclick = () => set(path, v);
      syncers.push(() => b.classList.toggle('on', get(path) === v)); el.append(b);
    }
    return el;
  }
  function color(path) {
    const el = h(`<label class="color"><input type="color"><code></code></label>`);
    const inp = el.querySelector('input'), code = el.querySelector('code');
    inp.oninput = () => set(path, inp.value);
    syncers.push(() => { inp.value = get(path); code.textContent = get(path).toUpperCase(); });
    return el;
  }
  function line(title, desc, control) {
    const el = h(`<div class="line"><div class="lt"><b>${title}</b>${desc ? `<small>${desc}</small>` : ''}</div></div>`);
    el.append(control); return el;
  }
  function card(title, desc, ...children) {
    const el = h(`<section class="card">${title ? `<div class="card-head"><div><h3>${title}</h3>${desc ? `<p class="hint">${desc}</p>` : ''}</div></div>` : ''}</section>`);
    children.forEach((c) => c && el.append(c));
    return el;
  }
  function cardWithToggle(title, desc, path, ...children) {
    const el = card(title, desc, ...children);
    el.querySelector('.card-head').append(toggle(path));
    return el;
  }
  function colorRow(section) {
    const wrap = h(`<div style="display:flex;align-items:center;gap:12px"></div>`);
    const c = color(section + '.solid');
    wrap.append(seg(section + '.colorMode', { palette: 'Palette', solid: 'Solid color' }), c);
    syncers.push(() => { c.style.display = get(section + '.colorMode') === 'solid' ? '' : 'none'; });
    return line('Color', 'Use the look\'s palette or pick one color', wrap);
  }
  function grid2(...cards) { const el = h(`<div class="row2"></div>`); cards.forEach((c) => el.append(c)); return el; }

  // ---------- pages ----------
  const pages = {
    home: { label: 'Home', icon: 'home', render() {
      const hero = h(`<section class="card hero"><div><h2>Make every click <em>feel alive.</em></h2><p>Effects run everywhere: your desktop, browser, games and apps. Try clicking anywhere, even right here.</p></div></section>`);
      const sb = h(`<button class="btn primary">${svg('shuffle')}Surprise me</button>`); sb.onclick = () => api.applyLook('__surprise'); hero.append(sb);
      const looks = h(`<div class="looks"></div>`);
      for (const [key, L] of Object.entries(LOOKS)) {
        const b = h(`<button class="look"><div class="bar" style="background:linear-gradient(90deg,${L.gradient.join(',')})"></div><b>${L.name}</b><small>${L.desc}</small><span class="check">${svg('check')}</span></button>`);
        b.onclick = () => api.applyLook(key);
        syncers.push(() => b.classList.toggle('on', S.look === key));
        looks.append(b);
      }
      return [hero, h(`<h3 style="margin:6px 0 14px">Pick a look</h3>`), looks];
    } },
    clicks: { label: 'Clicks', icon: 'clicks', render() {
      const styles = { ...P.CLICK_STYLES };
      return [
        !hookOk ? h(PLAT.platform === 'linux'
          ? `<div class="note">Lumen can't see clicks in this session. On Linux, click effects work on KDE Plasma (Wayland or X11) and on any X11 session. Other Wayland desktops only report clicks on X11 apps.</div>`
          : `<div class="note">The global mouse hook could not load, so click effects only work in the demo. Reinstall dependencies with <b>npm install</b>.</div>`) : null,
        cardWithToggle('Left click', 'What happens when you left-click anywhere.', 'clicks.enabled', tiles('clicks.left', styles)),
        card('Right click', 'Give right-clicks their own personality.', tiles('clicks.right', styles)),
        grid2(
          card('Size & energy', null, slider('Size', 'clicks.size', 0.4, 2.5, 0.05, (v) => Math.round(v * 100) + '%'), slider('Intensity', 'clicks.intensity', 0.3, 2.5, 0.05, (v) => Math.round(v * 100) + '%')),
          card('Color', null, colorRow('clicks')),
        ),
      ];
    } },
    trails: { label: 'Trails', icon: 'trails', render() {
      return [
        cardWithToggle('Trail style', 'Move your mouse to try it. Drift and Smoke react when you push through them.', 'trails.enabled', tiles('trails.style', P.TRAIL_STYLES)),
        grid2(
          card('Shape', null, slider('Width', 'trails.width', 2, 40, 0.5, (v) => v.toFixed(1) + ' px'), slider('Linger time', 'trails.linger', 0.15, 3, 0.05, (v) => v.toFixed(2) + ' s'), slider('Density', 'trails.density', 0.2, 3, 0.05, (v) => Math.round(v * 100) + '%')),
          card('Color & behavior', null, colorRow('trails'), line('Interactive particles', 'Your cursor pushes particles out of the way, leaving a hole wherever it passes', toggle('trails.interactive'))),
        ),
      ];
    } },
    magnifier: { label: 'Magnifier', icon: 'magnifier', render() {
      if (PLAT.platform === 'linux') return [
        cardWithToggle('Magnifier', PLAT.kde
          ? `On Linux, Lumen uses KDE's built-in magnifier: a real zoom lens with no screen-sharing prompts. Press ${S.hotkeys.magnifier.replace(/\+/g, ' + ')} to open or close it, and Meta + = / Meta + − to zoom. Lens size is set in System Settings → Window Management → Desktop Effects → Magnifier.`
          : 'On Linux the magnifier uses your desktop\'s own zoom. GNOME: Settings → Accessibility → Zoom (Super + Alt + 8). Lumen can\'t draw its own lens here because Linux has no way to hide the overlay from screen capture.', 'magnifier.enabled'),
      ];
      return [
        cardWithToggle('Magnifier', 'A lens that follows your cursor and zooms in on whatever is underneath.', 'magnifier.enabled',
          tiles('magnifier.style', { lens: ['Lens', 'A clean lens with a glassy rim'], bubble: ['Bubble', 'A fisheye bulge'], pixel: ['Pixel loupe', 'A pixel grid plus the color under your cursor'] }),
          h('<div style="height:18px"></div>'),
          grid2(slider('Zoom', 'magnifier.zoom', 1.2, 6, 0.1, (v) => v.toFixed(2) + '×'), slider('Lens size', 'magnifier.size', 140, 600, 10, (v) => v + ' px'))),
        card('When it shows', null,
          line('Mode', null, seg('magnifier.mode', { toggle: 'Toggle hotkey', always: 'Always on' })),
          line('Hotkey', 'Change it on the Hotkeys page', h(`<span class="kbd">${S.hotkeys.magnifier.replace(/\+/g, ' + ')}</span>`))),
      ];
    } },
    ambient: { label: 'Ambient', icon: 'ambient', render() {
      return [
        card('Screen particles', 'Particles drift across your whole screen, and your cursor and clicks push them around.',
          tiles('ambient.style', P.AMBIENT_STYLES), h('<div style="height:20px"></div>'),
          grid2(
            h('<div></div>'), h('<div></div>')),
        ),
        card('Companions', 'Little friends that follow your cursor around and react when you click.', tiles('ambient.companion', P.COMPANIONS)),
      ];
    } },
    focus: { label: 'Focus', icon: 'focus', render() {
      return [
        cardWithToggle('Spotlight', `Dims the whole screen except a circle around your cursor. Good for demos and presentations. Toggle with ${S.hotkeys.spotlight}.`, 'focus.spotlight',
          grid2(slider('Radius', 'focus.radius', 60, 500, 5, (v) => v + ' px'), slider('Darkness', 'focus.darkness', 0.1, 0.95, 0.01, (v) => Math.round(v * 100) + '%'))),
        grid2(
          card('Highlight', null,
            line('Cursor halo', 'A soft glow that follows your cursor', toggle('focus.halo')),
            line('Halo color', null, color('focus.haloColor')),
            line('Click rings', 'A ring shows while each button is held, so viewers can see every click', toggle('focus.clickRings'))),
          card('Crosshair', null, line('Full-screen crosshair', 'Lines that follow your cursor across every monitor', toggle('focus.crosshair')))),
      ];
    } },
    hotkeys: { label: 'Hotkeys', icon: 'hotkeys', render() {
      const names = { toggle: ['Effects on / off', 'Pause everything instantly'], spotlight: ['Spotlight', 'Dim the screen around your cursor'], magnifier: ['Magnifier', 'Open or close the lens'], demo: ['Play demo', 'Run the showcase animation'], surprise: ['Surprise me', 'Jump to a random look'] };
      if (PLAT.bridge === 'kwin') {
        const c = card('Global hotkeys', 'On KDE Plasma these shortcuts belong to KWin, so they work in every app. Change them in System Settings → Keyboard → Shortcuts → KWin (search for “Lumen”).');
        const defs = { toggle: 'Ctrl+Alt+E', spotlight: 'Ctrl+Alt+S', magnifier: 'Ctrl+Alt+M', demo: 'Ctrl+Alt+D', surprise: 'Ctrl+Alt+R' };
        for (const [k, [t, d]] of Object.entries(names)) c.append(line(t, d, h(`<span class="kbd">${defs[k].replace(/\+/g, ' + ')}</span>`)));
        return [c];
      }
      const c = card('Global hotkeys', 'Work from any app. Click a shortcut, then press the new key combination. Esc cancels.');
      for (const [k, [t, d]] of Object.entries(names)) c.append(line(t, d, recorder('hotkeys.' + k)));
      return [c];
    } },
    performance: { label: 'Performance', icon: 'performance', render() {
      return [
        card('Rendering', 'Lumen draws on your GPU. If games feel slower, cap the frame rate or lower the particle budget.',
          line('Frame rate cap', null, seg('performance.fpsCap', { 0: 'Display rate', 144: '144', 60: '60', 30: '30' })),
          line('Glow', 'Soft bloom around particles. Turn off on older GPUs.', toggle('performance.glow'))),
        card('Particle budget', null, slider('Max particles', 'performance.maxParticles', 500, 12000, 100, (v) => v.toLocaleString())),
        card('Reset', 'Put every setting back to the defaults.', (() => { const b = h(`<button class="btn">Reset all settings</button>`); b.onclick = () => api.reset(); return b; })()),
      ];
    } },
    about: { label: 'About', icon: 'about', render() {
      const links = h(`<div class="links"></div>`);
      for (const [label, url, icon, cls] of [['GitHub repo', LINKS.github, 'github', ''], ['ArchEasy', LINKS.archeasy, 'github', ''], ['Buy me a coffee', LINKS.coffee, 'coffee', 'coffee']]) {
        const b = h(`<button class="btn ${cls}">${svg(icon)}${label}</button>`);
        b.onclick = () => api.openUrl && api.openUrl(url);
        links.append(b);
      }
      const upd = h(`<div class="line"><div class="lt"><b>Updates</b><small class="upd-status">Check GitHub for a newer version</small></div></div>`);
      const ub = h(`<button class="btn primary">Check for updates</button>`);
      const status = upd.querySelector('.upd-status');
      ub.onclick = async () => {
        if (ub.dataset.url) return api.openUrl(ub.dataset.url);
        if (!api.checkUpdate) { status.textContent = 'Update check is only available in the app'; return; }
        ub.disabled = true; ub.textContent = 'Checking…';
        const r = await api.checkUpdate();
        ub.disabled = false; ub.textContent = 'Check again';
        if (!r.ok) status.textContent = `Couldn't check: ${r.error}`;
        else if (r.upToDate) status.textContent = `You're up to date · v${r.current}${r.note ? ` (${r.note})` : ''}`;
        else { status.innerHTML = `<b style="color:#2fdc8b">v${r.latest} is available</b> · you have v${r.current}`; ub.textContent = `Download v${r.latest}`; ub.dataset.url = r.url; }
      };
      upd.append(ub);
      const about = card(null, null, h(`<div class="about"><h3>Lumen Cursor FX</h3><p class="byline">Created by <b>Danny Rudd</b> · <span class="ver">v1.0.0</span></p><p>Click effects, trails, ambient particles, companions, a spotlight and a magnifier, drawn on a transparent click-through layer above every app.</p><p>Close this window to keep effects running from the tray. Quit from the tray icon.</p></div>`), links, upd,
        (() => { const b = h(`<button class="btn">Quit Lumen</button>`); b.onclick = () => api.quit && api.quit(); return b; })());
      if (api.version) api.version().then((v) => { about.querySelector('.ver').textContent = 'v' + v; });
      return [about];
    } },
  };

  // ambient sliders need the grid filled: patch render to add them
  const ambRender = pages.ambient.render;
  pages.ambient.render = function () {
    const out = ambRender();
    const g = out[0].querySelector('.row2');
    g.children[0].append(slider('Amount', 'ambient.amount', 0.2, 3, 0.05, (v) => Math.round(v * 100) + '%'), slider('Cursor push', 'ambient.push', 0, 2.5, 0.05, (v) => Math.round(v * 100) + '%'));
    g.children[1].append(slider('Wind', 'ambient.wind', -1, 1, 0.01, (v) => `${Math.round(Math.abs(v) * 100)}% ${v >= 0 ? '→' : '←'}`), colorRow('ambient'));
    return out;
  };

  function recorder(path) {
    const el = h(`<button class="kbd"></button>`);
    let rec = false;
    const show = () => { el.textContent = rec ? 'Press keys…' : (get(path) || 'None').replace(/\+/g, ' + '); el.classList.toggle('rec', rec); };
    el.onclick = () => { rec = true; show(); };
    el.onkeydown = (e) => {
      if (!rec) return; e.preventDefault();
      if (e.key === 'Escape') { rec = false; return show(); }
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) return;
      const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean);
      if (!mods.length) return;
      let key = e.code.startsWith('Key') ? e.code.slice(3) : e.code.startsWith('Digit') ? e.code.slice(5) : e.key.length === 1 ? e.key.toUpperCase() : e.key;
      rec = false; set(path, [...mods, key].join('+'));
    };
    el.onblur = () => { rec = false; show(); };
    syncers.push(show);
    return el;
  }

  // ---------- shell ----------
  function renderNav() {
    const nav = document.getElementById('nav'); nav.innerHTML = '';
    for (const [k, p] of Object.entries(pages)) {
      const b = h(`<button class="nav-item ${k === page ? 'active' : ''}">${svg(p.icon)}${p.label}</button>`);
      b.onclick = () => { page = k; renderNav(); renderPage(); };
      nav.append(b);
    }
  }
  const SUBS = { home: 'Pick a look, set your colors, and go.', clicks: 'Bursts that play wherever you click.', trails: 'What follows your cursor as it moves.', magnifier: 'A lens that zooms in on whatever is under your cursor.', ambient: 'Particles across the whole screen, plus little companions.', focus: 'Tools for presenting, streaming and recording tutorials.', hotkeys: 'Shortcuts that work everywhere.', performance: 'Keep it smooth on any machine.', about: 'What this is.' };
  function renderPage() {
    syncers.length = 0;
    const c = document.getElementById('content');
    const wrap = h(`<div class="page"><h1>${pages[page].label}</h1><p class="sub">${SUBS[page]}</p></div>`);
    pages[page].render().forEach((el) => el && wrap.append(el));
    c.innerHTML = ''; c.append(wrap); c.scrollTop = 0;
    syncAll();
  }
  function syncHeader() {
    const pb = document.getElementById('powerBtn');
    pb.classList.toggle('off', !S.enabled);
    pb.querySelector('span').textContent = S.enabled ? 'Effects on' : 'Effects off';
    const st = document.getElementById('status');
    st.classList.toggle('off', !S.enabled);
    st.classList.toggle('warn', !hookOk);
  }

  document.getElementById('powerBtn').onclick = () => set('enabled', !S.enabled);
  document.getElementById('demoBtn').onclick = () => api.demo();
  document.getElementById('minBtn').onclick = () => api.win('min');
  document.getElementById('closeBtn').onclick = () => api.win('close');

  api.on('settings', (s) => { S = s; syncAll(); });
  api.on('fps', (fps) => { document.querySelector('#status span').textContent = S.enabled ? `Live · ${fps} fps` : 'Paused'; });

  api.getSettings().then((r) => { S = r.settings; LOOKS = r.looks || LOOKS; hookOk = r.hookOk !== false; PLAT = { platform: r.platform || 'win32', bridge: r.bridge || null, kde: !!r.kde }; renderNav(); renderPage(); });
})();
