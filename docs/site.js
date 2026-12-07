(() => {
  'use strict';

  const P = window.LUMEN_PRESETS;
  const FX = window.lumenFX;
  const REPO = 'danny19862025/lumen-cursor-fx';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const merge = (b, p) => {
    for (const k of Object.keys(p || {})) {
      const v = p[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && b[k] && typeof b[k] === 'object') merge(b[k], v);
      else b[k] = v;
    }
    return b;
  };

  function buildLookState(key) {
    const L = P.LOOKS[key] || P.LOOKS.aurora;
    const s = merge(clone(P.DEFAULTS), { enabled: true, look: key, ...clone(L.settings) });
    // Keep page-wide cursor effects subtle and tasteful; users can still crank sliders in Live Studio
    s.trails.width = Math.min(7, Math.max(3.5, Math.round((s.trails.width || 14) * 0.42 * 2) / 2));
    s.trails.linger = Math.min(0.45, Number(((s.trails.linger || 0.7) * 0.45).toFixed(2)));
    s.trails.density = Number(((s.trails.density || 1) * 0.5).toFixed(2));
    s.clicks.size = Number(((s.clicks.size || 1) * 0.65).toFixed(2));
    s.clicks.intensity = Number(((s.clicks.intensity || 1) * 0.6).toFixed(2));
    s.ambient.amount = Number(((s.ambient.amount || 1) * 0.55).toFixed(2));
    return s;
  }

  let state = buildLookState('aurora');
  let currentTab = 'looks';
  let clickSide = 'left';

  // ---------- Theme & FX sync ----------
  function syncThemeFromLook() {
    const look = P.LOOKS[state.look] || P.LOOKS.aurora;
    const [a, b] = look.gradient || ['#36e0ff', '#8b5cff'];
    document.documentElement.style.setProperty('--theme-a', a);
    document.documentElement.style.setProperty('--theme-b', b);

    const lookName = look.name || 'Custom';
    const studioTag = document.getElementById('studioActiveLook');
    const dockName = document.getElementById('dockLookName');
    const dockSwatch = document.getElementById('dockSwatch');
    if (studioTag) studioTag.textContent = lookName;
    if (dockName) dockName.textContent = lookName;
    if (dockSwatch) dockSwatch.style.background = `linear-gradient(120deg, ${a}, ${b})`;

    const leftEl = document.getElementById('arenaLeftName');
    const rightEl = document.getElementById('arenaRightName');
    if (leftEl) leftEl.textContent = (P.CLICK_STYLES[state.clicks.left] || ['Ripple'])[0];
    if (rightEl) rightEl.textContent = (P.CLICK_STYLES[state.clicks.right] || ['Shockwave'])[0];

    const dockPower = document.getElementById('dockPowerBtn');
    if (dockPower) {
      dockPower.textContent = state.enabled ? 'FX On' : 'FX Off';
      dockPower.classList.toggle('off', !state.enabled);
    }
  }

  function pushState() {
    FX.replace(clone(state));
    syncThemeFromLook();
  }

  function applyLook(key, burstCenter = false) {
    if (!P.LOOKS[key]) return;
    state = buildLookState(key);
    pushState();
    renderStudioPanel();
    if (burstCenter) {
      FX.triggerStyle(state.clicks.left === 'none' ? 'ripple' : state.clicks.left, window.innerWidth / 2, window.innerHeight * 0.45, 0.9);
    }
  }

  function applySurprise() {
    const keys = Object.keys(P.LOOKS);
    let next = keys[Math.floor(Math.random() * keys.length)];
    if (next === state.look) next = keys[(keys.indexOf(next) + 1) % keys.length];
    applyLook(next, true);
  }

  // Respect prefers-reduced-motion gracefully
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    state.enabled = false;
  }
  pushState();

  // ---------- Cinematic Intro Curtain ----------
  const curtain = document.getElementById('introCurtain');
  function finishIntro() {
    if (curtain) curtain.classList.add('done');
    document.body.classList.remove('intro-active');
    document.body.classList.add('revealed');
    if (!reducedMotion && state.enabled) {
      setTimeout(() => {
        FX.triggerStyle('ripple', window.innerWidth / 2, window.innerHeight * 0.36, 0.95);
      }, 120);
    }
  }
  if (reducedMotion) {
    finishIntro();
  } else {
    setTimeout(finishIntro, 880);
  }

  // ---------- Scroll progress & Navbar state ----------
  const navbar = document.getElementById('navbar');
  const scrollBar = document.getElementById('scrollProgress');
  function onScroll() {
    const y = window.scrollY;
    if (navbar) navbar.classList.toggle('scrolled', y > 24);
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (scrollBar) scrollBar.style.width = `${Math.min(100, (y / max) * 100)}%`;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  const burger = document.getElementById('navBurger');
  const navLinks = document.getElementById('navLinks');
  if (burger && navLinks) {
    burger.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
    navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => navLinks.classList.remove('open')));
  }

  // ---------- 3D Tilt Showcase Frame ----------
  const heroStage = document.getElementById('heroStage');
  const tiltFrame = document.getElementById('tiltFrame');
  if (heroStage && tiltFrame && !reducedMotion) {
    heroStage.addEventListener('mousemove', (e) => {
      const r = heroStage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tiltFrame.style.transform = `rotateX(${(-ny * 6).toFixed(2)}deg) rotateY(${(nx * 7).toFixed(2)}deg)`;
    });
    heroStage.addEventListener('mouseleave', () => {
      tiltFrame.style.transform = 'rotateX(0deg) rotateY(0deg)';
    });
  }

  // Video play/pause toggle
  const heroVideo = document.getElementById('heroVideo');
  const videoToggleBtn = document.getElementById('videoToggleBtn');
  if (heroVideo && videoToggleBtn) {
    videoToggleBtn.addEventListener('click', () => {
      const label = videoToggleBtn.querySelector('span');
      const icon = document.getElementById('videoToggleIcon');
      if (heroVideo.paused) {
        heroVideo.play().catch(() => {});
        label.textContent = 'Pause Reel';
        icon.innerHTML = '<path d="M8 5h3v14H8zM13 5h3v14h-3z" fill="currentColor" stroke="none"/>';
      } else {
        heroVideo.pause();
        label.textContent = 'Play Reel';
        icon.innerHTML = '<path d="M7 5l12 7-12 7z" fill="currentColor" stroke="none"/>';
      }
    });
  }

  // ---------- Glow-tracking cards ----------
  document.querySelectorAll('.glow-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  });

  // ---------- Scroll Reveal + Animated Counters ----------
  const revealObs = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      entry.target.querySelectorAll('.counter').forEach(animateCounter);
      revealObs.unobserve(entry.target);
    }
  }, { threshold: 0.14 });
  document.querySelectorAll('.reveal').forEach((el) => revealObs.observe(el));

  function animateCounter(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = Number(el.dataset.target) || 0;
    const suffix = el.dataset.suffix || '';
    const dur = 1100;
    const start = performance.now();
    function tick(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------- Interactive Live Studio ----------
  const studioPanel = document.getElementById('studioPanel');
  const arenaPad = document.getElementById('arenaPad');
  const playgroundSection = document.getElementById('playground');
  if (arenaPad) {
    arenaPad.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  if (playgroundSection) {
    playgroundSection.addEventListener('mouseenter', () => document.body.classList.add('fx-boost'));
    playgroundSection.addEventListener('mouseleave', () => {
      if (!FX.isDemo()) document.body.classList.remove('fx-boost');
    });
  }

  function renderStudioPanel() {
    if (!studioPanel) return;
    studioPanel.innerHTML = '';

    if (currentTab === 'looks') {
      const grid = document.createElement('div');
      grid.className = 'looks-grid';
      for (const [key, L] of Object.entries(P.LOOKS)) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `look-card ${state.look === key ? 'on' : ''}`;
        card.innerHTML = `
          <div class="look-bar" style="background:linear-gradient(90deg,${L.gradient.join(',')})"></div>
          <b>${L.name}</b>
          <small>${L.desc}</small>
          <span class="look-check"><svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></span>
        `;
        card.addEventListener('click', (e) => {
          applyLook(key, false);
          const r = e.currentTarget.getBoundingClientRect();
          FX.triggerStyle(state.clicks.left === 'none' ? 'ripple' : state.clicks.left, r.left + r.width / 2, r.top + r.height / 2, 1.1);
        });
        grid.appendChild(card);
      }
      studioPanel.appendChild(grid);
    } else if (currentTab === 'clicks') {
      const head = document.createElement('div');
      head.className = 'panel-subhead';
      head.innerHTML = `
        <h4>Select click effect (clicking a style fires a live preview in the sandbox)</h4>
        <div class="seg-switch">
          <button type="button" class="${clickSide === 'left' ? 'on' : ''}" data-side="left">Left Click</button>
          <button type="button" class="${clickSide === 'right' ? 'on' : ''}" data-side="right">Right Click</button>
        </div>
      `;
      head.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => { clickSide = b.dataset.side; renderStudioPanel(); });
      });
      studioPanel.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'tiles-grid';
      for (const [key, [name, desc]] of Object.entries(P.CLICK_STYLES)) {
        const active = state.clicks[clickSide] === key;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `st-tile ${active ? 'on' : ''}`;
        tile.innerHTML = `<b>${name}</b><small>${desc}</small>`;
        tile.addEventListener('click', () => {
          state.enabled = true;
          state.clicks.enabled = true;
          state.clicks[clickSide] = key;
          pushState();
          renderStudioPanel();
          if (arenaPad && key !== 'none') {
            const r = arenaPad.getBoundingClientRect();
            FX.triggerStyle(key, r.left + r.width * (0.3 + Math.random() * 0.4), r.top + r.height * 0.5, 1.15);
          }
        });
        grid.appendChild(tile);
      }
      studioPanel.appendChild(grid);
    } else if (currentTab === 'trails') {
      const grid = document.createElement('div');
      grid.className = 'tiles-grid';
      for (const [key, [name, desc, badge]] of Object.entries(P.TRAIL_STYLES)) {
        const active = state.trails.enabled && state.trails.style === key;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `st-tile ${active ? 'on' : ''}`;
        tile.innerHTML = `<b>${name}${badge ? `<span class="st-badge">${badge}</span>` : ''}</b><small>${desc}</small>`;
        tile.addEventListener('click', () => {
          state.enabled = true;
          state.trails.enabled = true;
          state.trails.style = key;
          pushState();
          renderStudioPanel();
        });
        grid.appendChild(tile);
      }
      studioPanel.appendChild(grid);

      const sliders = document.createElement('div');
      sliders.className = 'sliders-row';
      sliders.appendChild(makeSlider('Trail Width', state.trails.width, 2, 34, 0.5, (v) => `${v} px`, (v) => {
        state.trails.width = v; pushState();
      }));
      sliders.appendChild(makeSlider('Linger Time', state.trails.linger, 0.2, 2.4, 0.05, (v) => `${v.toFixed(2)} s`, (v) => {
        state.trails.linger = v; pushState();
      }));
      studioPanel.appendChild(sliders);
    } else if (currentTab === 'ambient') {
      const h1 = document.createElement('div');
      h1.className = 'panel-subhead';
      h1.innerHTML = '<h4>Screen-wide ambient particles</h4>';
      studioPanel.appendChild(h1);

      const grid1 = document.createElement('div');
      grid1.className = 'tiles-grid';
      for (const [key, [name, desc]] of Object.entries(P.AMBIENT_STYLES)) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `st-tile ${state.ambient.style === key ? 'on' : ''}`;
        tile.innerHTML = `<b>${name}</b><small>${desc}</small>`;
        tile.addEventListener('click', () => {
          state.enabled = true;
          state.ambient.style = key;
          pushState();
          renderStudioPanel();
        });
        grid1.appendChild(tile);
      }
      studioPanel.appendChild(grid1);

      const h2 = document.createElement('div');
      h2.className = 'panel-subhead';
      h2.style.marginTop = '18px';
      h2.innerHTML = '<h4>Cursor companions (click to see them react!)</h4>';
      studioPanel.appendChild(h2);

      const grid2 = document.createElement('div');
      grid2.className = 'tiles-grid';
      for (const [key, [name, desc]] of Object.entries(P.COMPANIONS)) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = `st-tile ${state.ambient.companion === key ? 'on' : ''}`;
        tile.innerHTML = `<b>${name}</b><small>${desc}</small>`;
        tile.addEventListener('click', () => {
          state.enabled = true;
          state.ambient.companion = key;
          pushState();
          renderStudioPanel();
        });
        grid2.appendChild(tile);
      }
      studioPanel.appendChild(grid2);
    } else if (currentTab === 'focus') {
      const list = document.createElement('div');
      list.className = 'toggle-list';
      const items = [
        ['spotlight', 'Focus Spotlight', 'Dims the entire screen except a circle around your cursor'],
        ['halo', 'Cursor Halo', 'A glowing highlight ring that tracks your pointer'],
        ['clickRings', 'Held Click Rings', 'Shows a bright pulsing ring while you hold down a mouse button'],
        ['crosshair', 'Full-Screen Crosshair', 'Crisp horizontal & vertical guide lines across the viewport'],
      ];
      for (const [key, title, desc] of items) {
        const row = document.createElement('div');
        row.className = 'toggle-row';
        row.innerHTML = `<div><b>${title}</b><small>${desc}</small></div><button type="button" class="switch ${state.focus[key] ? 'on' : ''}" aria-pressed="${!!state.focus[key]}"></button>`;
        const sw = row.querySelector('.switch');
        sw.addEventListener('click', () => {
          state.enabled = true;
          state.focus[key] = !state.focus[key];
          pushState();
          renderStudioPanel();
        });
        list.appendChild(row);
      }
      studioPanel.appendChild(list);
    }
  }

  function makeSlider(label, value, min, max, step, fmt, onChange) {
    const box = document.createElement('div');
    box.className = 'slider-box';
    const pct = ((value - min) / (max - min)) * 100;
    box.innerHTML = `<div class="slider-top"><label>${label}</label><span>${fmt(value)}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" style="--p:${pct}%">`;
    const inp = box.querySelector('input');
    const val = box.querySelector('span');
    inp.addEventListener('input', () => {
      const v = Number(inp.value);
      val.textContent = fmt(v);
      inp.style.setProperty('--p', `${((v - min) / (max - min)) * 100}%`);
      onChange(v);
    });
    return box;
  }

  document.querySelectorAll('.studio-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTab = btn.dataset.tab;
      document.querySelectorAll('.studio-tab').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', String(on));
      });
      renderStudioPanel();
    });
  });
  renderStudioPanel();

  // Telemetry FPS & Particle Readout
  setInterval(() => {
    const st = FX.getStats();
    const f = document.getElementById('statFps');
    const p = document.getElementById('statParticles');
    if (f) f.textContent = state.enabled ? st.fps : 0;
    if (p) p.textContent = state.enabled ? st.particles : 0;
  }, 350);

  // ---------- Demo & Control Buttons ----------
  function runDemo() {
    state.enabled = true;
    pushState();
    if (FX.isDemo()) {
      FX.stopDemo();
      document.body.classList.remove('fx-boost');
    } else {
      document.body.classList.add('fx-boost');
      FX.demo({
        dur: 8.5,
        every: 0.78,
        onEnd: () => document.body.classList.remove('fx-boost'),
      });
    }
  }

  ['navDemoBtn', 'heroDemoBtn', 'studioDemoBtn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', runDemo);
  });

  const surpriseBtn = document.getElementById('surpriseBtn');
  if (surpriseBtn) surpriseBtn.addEventListener('click', applySurprise);

  const studioResetBtn = document.getElementById('studioResetBtn');
  if (studioResetBtn) studioResetBtn.addEventListener('click', () => applyLook('aurora', true));

  // Feature click pills fire real burst
  document.querySelectorAll('#featureClickPills .fx-pill').forEach((pill) => {
    pill.addEventListener('click', (e) => {
      state.enabled = true;
      pushState();
      const r = e.currentTarget.getBoundingClientRect();
      FX.triggerStyle(pill.dataset.burst, r.left + r.width / 2, r.top + r.height / 2, 1.2);
    });
  });

  // Magnifier mode chips
  const magPreview = document.getElementById('magPreview');
  document.querySelectorAll('#magModeChips .mag-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#magModeChips .mag-chip').forEach((c) => c.classList.toggle('active', c === chip));
      if (magPreview) magPreview.dataset.mode = chip.dataset.mag;
    });
  });

  // ---------- Screenshot Gallery + Lightbox ----------
  const galleryImg = document.getElementById('galleryImg');
  const galleryCaption = document.getElementById('galleryCaption');
  const galleryZoomBtn = document.getElementById('galleryZoomBtn');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCap = document.getElementById('lightboxCap');
  const lightboxClose = document.getElementById('lightboxClose');

  document.querySelectorAll('#galleryTabs .g-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('#galleryTabs .g-tab').forEach((t) => t.classList.toggle('active', t === tab));
      if (!galleryImg || !galleryZoomBtn) return;
      galleryZoomBtn.classList.add('fading');
      setTimeout(() => {
        galleryImg.src = tab.dataset.img;
        galleryImg.alt = tab.dataset.caption;
        if (galleryCaption) galleryCaption.textContent = tab.dataset.caption;
        galleryZoomBtn.classList.remove('fading');
      }, 150);
    });
  });

  if (galleryZoomBtn && lightbox && lightboxImg && lightboxCap) {
    galleryZoomBtn.addEventListener('click', () => {
      lightboxImg.src = galleryImg.src;
      lightboxCap.textContent = galleryCaption.textContent;
      lightbox.hidden = false;
    });
    const closeLb = () => { lightbox.hidden = true; };
    lightboxClose.addEventListener('click', closeLb);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLb(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !lightbox.hidden) closeLb(); });
  }

  // ---------- Interactive Hotkey Cards ----------
  document.querySelectorAll('.hotkey-card').forEach((card) => {
    card.addEventListener('click', () => {
      const action = card.dataset.hotkey;
      if (action === 'toggle') {
        state.enabled = !state.enabled;
        pushState();
      } else if (action === 'spotlight') {
        state.enabled = true;
        state.focus.spotlight = !state.focus.spotlight;
        pushState();
        if (currentTab === 'focus') renderStudioPanel();
      } else if (action === 'magnifier') {
        document.getElementById('magPreview')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else if (action === 'demo') {
        runDemo();
      } else if (action === 'surprise') {
        applySurprise();
      }
    });
  });

  // ---------- Floating Live FX Dock ----------
  const dockCycleBtn = document.getElementById('dockCycleBtn');
  const dockPowerBtn = document.getElementById('dockPowerBtn');
  if (dockCycleBtn) {
    dockCycleBtn.addEventListener('click', () => {
      const keys = Object.keys(P.LOOKS);
      const next = keys[(keys.indexOf(state.look) + 1) % keys.length];
      applyLook(next, true);
    });
  }
  if (dockPowerBtn) {
    dockPowerBtn.addEventListener('click', () => {
      state.enabled = !state.enabled;
      pushState();
    });
  }

  // ---------- Copy Build Snippet ----------
  const copyBuildBtn = document.getElementById('copyBuildBtn');
  if (copyBuildBtn) {
    copyBuildBtn.addEventListener('click', () => {
      const cmd = `git clone https://github.com/${REPO}.git\ncd lumen-cursor-fx\nnpm install\nnpm start\n${onLinux ? 'npm run dist:linux' : 'npm run dist'}`;
      navigator.clipboard?.writeText(cmd).then(() => {
        copyBuildBtn.textContent = 'Copied!';
        setTimeout(() => (copyBuildBtn.textContent = 'Copy'), 1800);
      }).catch(() => {});
    });
  }

  // ---------- OS tabs (Windows / Linux downloads) ----------
  const osTabs = [...document.querySelectorAll('.os-tab')];
  function showOs(os, focus) {
    osTabs.forEach((t) => {
      const on = t.dataset.os === os;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
      if (on && focus) t.focus();
    });
  }
  osTabs.forEach((t, i) => {
    t.addEventListener('click', () => showOs(t.dataset.os));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = osTabs[(i + (e.key === 'ArrowRight' ? 1 : osTabs.length - 1)) % osTabs.length];
      showOs(next.dataset.os, true);
    });
  });
  document.querySelectorAll('[data-os-tab]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    showOs(a.dataset.osTab);
    document.getElementById('download')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  if (location.hash === '#download-linux') showOs('linux');

  // Linux visitors: lead with the Linux download
  const ua = navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
  const onLinux = /linux/i.test(ua) && !/android/i.test(navigator.userAgent || '');
  if (onLinux) {
    showOs('linux');
    const cta = document.querySelector('.hero-cta');
    const linuxBtn = document.getElementById('heroLinuxBtn');
    const winBtn = document.getElementById('heroInstallerBtn');
    if (cta && linuxBtn && winBtn) {
      linuxBtn.classList.replace('btn-glass', 'btn-primary');
      winBtn.classList.replace('btn-primary', 'btn-glass');
      cta.insertBefore(linuxBtn, cta.firstChild);
      document.getElementById('heroPortableBtn')?.remove();
    }
  }

  // copy buttons inside the Linux steps
  document.querySelectorAll('.copy-btn[data-copy]').forEach((b) => b.addEventListener('click', () => {
    navigator.clipboard?.writeText(b.dataset.copy).then(() => {
      b.textContent = 'Copied!';
      setTimeout(() => (b.textContent = 'Copy'), 1800);
    }).catch(() => {});
  }));

  // ---------- Live Latest GitHub Release Sync ----------
  function formatMB(bytes) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel || !rel.tag_name) return;
      const ver = rel.tag_name;
      document.querySelectorAll('.release-version-label').forEach((el) => (el.textContent = `Download ${ver}`));
      const badge = document.getElementById('releaseBadgeText');
      if (badge) badge.textContent = `${ver} · Windows 10 & 11 · Linux · Free & Open Source`;

      const assets = rel.assets || [];
      const setup = assets.find((a) => /setup.*\.exe$/i.test(a.name));
      const portable = assets.find((a) => /portable.*\.exe$/i.test(a.name));
      const appImage = assets.find((a) => /\.AppImage$/i.test(a.name));
      const tarball = assets.find((a) => /linux.*\.tar\.gz$/i.test(a.name));
      const linuxAsset = (a, ids, label) => {
        if (!a) return;
        const sz = formatMB(a.size);
        document.getElementById(ids.link)?.setAttribute('href', a.browser_download_url);
        const fn = document.getElementById(ids.name);
        if (fn) fn.textContent = a.name;
        const ds = document.getElementById(ids.size);
        if (ds) ds.textContent = `${sz} · ${label}`;
        const sha = document.getElementById(ids.sha);
        if (sha && a.digest) sha.textContent = a.digest.replace(/^sha256:/, '');
      };
      linuxAsset(appImage, { link: 'dlAppImageLink', name: 'dlAppImageFilename', size: 'dlAppImageSize', sha: 'shaAppImage' }, 'Linux x86_64 · needs FUSE 2');
      linuxAsset(tarball, { link: 'dlTarLink', name: 'dlTarFilename', size: 'dlTarSize', sha: 'shaTar' }, 'Linux x86_64');
      if (appImage) {
        const lm = document.getElementById('heroLinuxMeta');
        if (lm) lm.textContent = `AppImage · ${formatMB(appImage.size)} · x64`;
      }

      if (setup) {
        const sz = formatMB(setup.size);
        document.getElementById('heroInstallerBtn')?.setAttribute('href', setup.browser_download_url);
        document.getElementById('dlSetupLink')?.setAttribute('href', setup.browser_download_url);
        const hm = document.getElementById('heroInstallerMeta');
        if (hm) hm.textContent = `Setup Installer · ${sz} · x64`;
        const fn = document.getElementById('dlSetupFilename');
        if (fn) fn.textContent = setup.name;
        const ds = document.getElementById('dlSetupSize');
        if (ds) ds.textContent = `${sz} · Windows 10/11 x64`;
        if (setup.digest) {
          const sha = document.getElementById('shaSetup');
          if (sha) sha.textContent = setup.digest.replace(/^sha256:/, '');
        }
      }
      if (portable) {
        const sz = formatMB(portable.size);
        document.getElementById('heroPortableBtn')?.setAttribute('href', portable.browser_download_url);
        document.getElementById('dlPortableLink')?.setAttribute('href', portable.browser_download_url);
        const pm = document.getElementById('heroPortableMeta');
        if (pm) pm.textContent = `No install · ${sz}`;
        const fn = document.getElementById('dlPortableFilename');
        if (fn) fn.textContent = portable.name;
        const ds = document.getElementById('dlPortableSize');
        if (ds) ds.textContent = `${sz} · Windows 10/11 x64`;
        if (portable.digest) {
          const sha = document.getElementById('shaPortable');
          if (sha) sha.textContent = portable.digest.replace(/^sha256:/, '');
        }
      }
    })
    .catch(() => {});
})();
