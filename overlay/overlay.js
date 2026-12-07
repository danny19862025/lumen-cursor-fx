// Lumen overlay engine — draws every effect on a transparent, click-through canvas.
(() => {
  'use strict';
  const q = new URLSearchParams(location.search);
  const OX = +q.get('x') || 0, OY = +q.get('y') || 0;
  const IS_PRIMARY = q.get('primary') === '1';
  const DISPLAY_ID = q.get('id') || '';
  const api = window.lumen || null; // null when opened in a plain browser (preview mode)

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = window.devicePixelRatio || 1;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------------- settings ----------------
  let S = {
    enabled: true, palette: ['#7b5cff', '#4fc3ff', '#36e0ff', '#c86bff'],
    clicks: { enabled: true, left: 'ripple', right: 'firework', size: 1, intensity: 1, colorMode: 'palette', solid: '#4fc3ff' },
    trails: { enabled: true, style: 'ribbon', width: 14, linger: 0.7, density: 1, colorMode: 'palette', solid: '#4fc3ff', interactive: true },
    ambient: { style: 'off', amount: 1, wind: 0.15, push: 1, colorMode: 'palette', solid: '#ffffff', companion: 'none' },
    focus: { spotlight: false, radius: 190, darkness: 0.6, halo: false, haloColor: '#ffd84d', clickRings: false, crosshair: false },
    magnifier: { enabled: false, style: 'lens', zoom: 2.2, size: 340, mode: 'toggle' },
    performance: { fpsCap: 0, maxParticles: 5000, glow: true },
  };
  function onSettings(s) {
    const prevAmb = S.ambient.style;
    S = s;
    if (S.ambient.style !== prevAmb) amb.length = 0;
    if (!S.enabled) { particles.length = 0; fx.length = 0; amb.length = 0; trail.length = 0; ghosts.length = 0; }
  }

  // ---------------- helpers ----------------
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutBack = (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgba = (hex, a) => { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; };
  function lerpColor(a, b, t) {
    const A = hexToRgb(a), B = hexToRgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function paletteAt(t, pal) { // t in [0,1) cycling through palette
    pal = pal || S.palette;
    t = ((t % 1) + 1) % 1;
    const f = t * pal.length, i = Math.floor(f);
    return lerpColor(pal[i % pal.length], pal[(i + 1) % pal.length], f - i);
  }
  const colorsFor = (sec) => (sec.colorMode === 'solid' ? [sec.solid] : S.palette);
  const colorOf = (sec) => pick(colorsFor(sec));

  // glow sprite cache
  const sprites = new Map();
  function sprite(hex) {
    let s = sprites.get(hex);
    if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(hex, 1)); gr.addColorStop(0.18, rgba(hex, 0.85));
    gr.addColorStop(0.45, rgba(hex, 0.25)); gr.addColorStop(1, rgba(hex, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    sprites.set(hex, s);
    return s;
  }
  function glow(x, y, r, hex, a = 1) {
    if (!S.performance.glow) { ctx.globalAlpha = a; ctx.fillStyle = hex; ctx.beginPath(); ctx.arc(x, y, r * 0.35, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
    ctx.globalAlpha = a;
    ctx.drawImage(sprite(hex), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  // cheap smooth noise
  function noise(x, y) {
    return Math.sin(x * 1.7 + Math.sin(y * 1.3)) * 0.5 + Math.sin(y * 2.1 + Math.cos(x * 0.9)) * 0.5;
  }

  // ---------------- cursor ----------------
  const cur = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, speed: 0, on: false, seen: false };
  const held = { 1: false, 2: false, 3: false };
  let demo = null;

  async function pollCursor() {
    if (demo) return;
    if (api) {
      try { const p = await api.cursor(); setCursor(p.x - OX, p.y - OY); } catch {}
    }
  }
  function setCursor(x, y) {
    if (!cur.seen) { cur.x = cur.px = x; cur.y = cur.py = y; cur.seen = true; }
    cur.tx = x; cur.ty = y;
  }
  if (!api) { // preview in a normal browser
    window.addEventListener('mousemove', (e) => setCursor(e.clientX, e.clientY));
    window.addEventListener('mousedown', (e) => { held[e.button === 2 ? 2 : 1] = true; onClick(e.button === 2 ? 2 : 1, e.clientX, e.clientY); });
    window.addEventListener('mouseup', (e) => { held[e.button === 2 ? 2 : 1] = false; });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------------- particle systems ----------------
  const particles = []; // short-lived effect particles
  const amb = [];       // ambient particles
  const fx = [];        // effect objects {update(dt) -> alive, draw()}
  const trail = [];     // cursor history {x,y,t}
  const ghosts = [];
  const blackholes = [];
  let T = 0;

  function canSpawn(n = 1) { return particles.length + n <= S.performance.maxParticles; }
  function spawn(p) {
    if (!canSpawn()) return null;
    p.age = 0; p.drag ??= 0.0; p.g ??= 0; p.a ??= 1; p.rot ??= 0; p.vr ??= 0;
    particles.push(p);
    return p;
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) { particles.splice(i, 1); continue; }
      const d = Math.pow(1 - p.drag, dt * 60);
      p.vx *= d; p.vy *= d;
      p.vy += p.g * dt;
      if (p.wander) { p.vx += noise(p.y * 0.01, T + p.seed) * p.wander * dt; p.vy += noise(p.x * 0.01, T * 0.8 + p.seed) * p.wander * dt * 0.6; }
      if (p.pushable) pushFromCursor(p, dt, 90, 1);
      for (const bh of blackholes) pullTo(p, bh, dt);
      if (p.dead) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  function pushFromCursor(p, dt, R, strength) {
    const dx = p.x - cur.x, dy = p.y - cur.y, d2 = dx * dx + dy * dy;
    if (d2 > R * R || d2 < 0.01) return;
    const d = Math.sqrt(d2), f = (1 - d / R);
    p.vx += (dx / d) * f * 1400 * strength * dt + cur.vx * f * 0.08 * strength;
    p.vy += (dy / d) * f * 1400 * strength * dt + cur.vy * f * 0.08 * strength;
  }
  function pullTo(p, bh, dt) {
    const dx = bh.x - p.x, dy = bh.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > bh.reach) return;
    if (d < bh.core * 0.6) { p.dead = true; return; }
    const f = bh.power * (1 - d / bh.reach) * 2600;
    // spiral: radial + tangential
    p.vx += ((dx / d) * f + (-dy / d) * f * 0.6) * dt;
    p.vy += ((dy / d) * f + (dx / d) * f * 0.6) * dt;
  }
  function impulse(x, y, R, power, list) {
    for (const p of list) {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > R) continue;
      const f = (1 - d / R) * power;
      p.vx += (dx / d) * f; p.vy += (dy / d) * f;
    }
  }

  // ---------------- shapes ----------------
  function star4(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2, rr = i % 2 === 0 ? r : r * 0.22;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  function heart(x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 16, s / 16); ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-1, 3, -8, -1, -8, -5); ctx.bezierCurveTo(-8, -9, -3, -10, 0, -6);
    ctx.bezierCurveTo(3, -10, 8, -9, 8, -5); ctx.bezierCurveTo(8, -1, 1, 3, 0, 5);
    ctx.fill(); ctx.restore();
  }
  function petal(x, y, s, rot, flip) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(flip))));
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.9, -s * 0.3, 0, s); ctx.quadraticCurveTo(-s * 0.9, -s * 0.3, 0, -s);
    ctx.fill();
    ctx.restore();
  }
  function flake(x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a);
      ctx.moveTo(0, 0); ctx.lineTo(cx * r, sy * r);
      const bx = cx * r * 0.55, by = sy * r * 0.55;
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a + 0.7) * r * 0.3, by + Math.sin(a + 0.7) * r * 0.3);
      ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(a - 0.7) * r * 0.3, by + Math.sin(a - 0.7) * r * 0.3);
    }
    ctx.stroke(); ctx.restore();
  }
  const ARROW = [[0, 0], [0, 17], [4.2, 13.2], [7, 19.6], [9.4, 18.6], [6.6, 12.3], [12, 12.3]];
  function arrow(x, y, s) {
    ctx.beginPath();
    ARROW.forEach(([ax, ay], i) => (i ? ctx.lineTo(x + ax * s, y + ay * s) : ctx.moveTo(x + ax * s, y + ay * s)));
    ctx.closePath();
  }

  function drawParticle(p) {
    const t = p.age / p.life;
    const a = p.fadeIn ? Math.min(1, p.age / p.fadeIn) * (1 - t) : (1 - t);
    const alpha = a * p.a;
    switch (p.type) {
      case 'dot': glow(p.x, p.y, p.size * (p.shrink ? 1 - t * 0.7 : 1), p.color, alpha); break;
      case 'streak': {
        const k = p.len || 0.045;
        ctx.globalAlpha = alpha; ctx.strokeStyle = p.color; ctx.lineWidth = p.size * (1 - t * 0.5); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x - p.vx * k, p.y - p.vy * k); ctx.lineTo(p.x, p.y); ctx.stroke();
        if (S.performance.glow) { ctx.globalAlpha = alpha * 0.35; ctx.lineWidth = p.size * 3.2; ctx.stroke(); }
        ctx.globalAlpha = 1; break;
      }
      case 'confetti': {
        ctx.save(); ctx.globalAlpha = Math.min(1, alpha * 1.6); ctx.fillStyle = p.color; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.age * p.flipSpeed)); ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); ctx.restore(); break;
      }
      case 'heart': {
        const pop = Math.min(1, easeOutBack(Math.min(1, p.age / 0.25)));
        ctx.globalAlpha = Math.min(1, alpha * 1.5); ctx.fillStyle = p.color;
        if (S.performance.glow) glow(p.x, p.y, p.size * 1.6 * pop, p.color, alpha * 0.4);
        heart(p.x, p.y, p.size * pop, p.rot); ctx.globalAlpha = 1; break;
      }
      case 'star': {
        const tw = 0.6 + 0.4 * Math.sin(p.age * 18 + p.seed);
        glow(p.x, p.y, p.size * 2.2, p.color, alpha * 0.6);
        ctx.globalAlpha = alpha; ctx.fillStyle = '#ffffff'; star4(p.x, p.y, p.size * tw, p.rot); ctx.globalAlpha = 1; break;
      }
      case 'droplet': {
        ctx.globalAlpha = alpha; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, 7); ctx.fill();
        glow(p.x, p.y, p.size * 3, p.color, alpha * 0.4); ctx.globalAlpha = 1; break;
      }
      case 'smoke': {
        const grow = p.size * (1 + t * 2.2);
        glow(p.x, p.y, grow, p.color, alpha * p.a * (p.fadeIn ? Math.min(1, p.age / 0.15) : 1));
        break;
      }
    }
  }

  // ---------------- click effects ----------------
  const CLICKS = {
    ripple(x, y, k, cols) {
      for (let i = 0; i < 3; i++) ring(x, y, { delay: i * 0.09, life: 0.7, r: (55 + i * 18) * k, w: 4 - i, color: cols[i % cols.length] });
      flash(x, y, 34 * k, cols[0]);
    },
    ring(x, y, k, cols) { ring(x, y, { life: 0.45, r: 34 * k, w: 2.5, color: cols[0] }); },
    shockwave(x, y, k, cols) {
      ring(x, y, { life: 0.55, r: 70 * k, w: 3, color: cols[0] });
      const n = 18;
      fx.push({ age: 0, life: 0.55, update(dt) { this.age += dt; return this.age < this.life; }, draw() {
        const t = easeOut(this.age / this.life), r = 18 * k + t * 62 * k, a = 1 - this.age / this.life;
        ctx.lineCap = 'round';
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + 0.2, len = (10 + (i % 3) * 7) * k * (1 - t * 0.5);
          ctx.strokeStyle = cols[i % cols.length]; ctx.globalAlpha = a; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r); ctx.lineTo(x + Math.cos(ang) * (r + len), y + Math.sin(ang) * (r + len)); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      } });
      flash(x, y, 50 * k, cols[1 % cols.length]);
      for (let i = 0; i < 8; i++) spawn({ type: 'star', x, y, vx: rand(-160, 160), vy: rand(-160, 160), drag: 0.06, life: rand(0.4, 0.8), size: rand(3, 6) * k, color: pick(cols), seed: Math.random() * 9 });
    },
    firework(x, y, k, cols, I) {
      const n = Math.round(70 * I);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(180, 520) * k;
        spawn({ type: 'streak', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.045, g: 120, life: rand(0.6, 1.2), size: rand(1.5, 3) * Math.sqrt(k), color: pick(cols), len: 0.05 });
      }
      for (let i = 0; i < 20 * I; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(40, 260) * k;
        spawn({ type: 'dot', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.05, g: 80, life: rand(0.8, 1.6), size: rand(4, 8), color: '#ffffff', shrink: true });
      }
      flash(x, y, 60 * k, '#ffffff');
    },
    confetti(x, y, k, cols, I) {
      for (let i = 0; i < 60 * I; i++) {
        const a = rand(-Math.PI * 0.95, -Math.PI * 0.05), sp = rand(200, 620) * k;
        spawn({ type: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.04, g: 700, life: rand(1.2, 2.2), size: rand(3, 6) * k, color: pick(cols), vr: rand(-10, 10), flipSpeed: rand(6, 16) });
      }
    },
    sparkle(x, y, k, cols, I) {
      for (let i = 0; i < 22 * I; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(40, 260) * k;
        spawn({ type: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.06, g: 30, life: rand(0.5, 1.1), size: rand(4, 10) * k, color: pick(cols), vr: rand(-2, 2), seed: Math.random() * 9 });
      }
      flash(x, y, 40 * k, cols[0]);
    },
    hearts(x, y, k, cols, I) {
      for (let i = 0; i < 14 * I; i++) {
        const a = rand(-Math.PI, 0), sp = rand(60, 240) * k;
        spawn({ type: 'heart', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, drag: 0.04, g: -40, life: rand(0.9, 1.6), size: rand(10, 20) * k, color: pick(cols), rot: rand(-0.4, 0.4), vr: rand(-1, 1) });
      }
    },
    lightning(x, y, k, cols, I) {
      const bolts = [];
      const n = Math.round(rand(3, 5) * I);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, len = rand(120, 260) * k;
        bolts.push(...boltPaths(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, len * 0.28, 3));
      }
      const color = cols[0];
      fx.push({ age: 0, life: 0.55, bolts, update(dt) {
        this.age += dt;
        if (this.age > 0.12 && !this.re) { this.re = true; this.bolts = this.bolts.map((b) => jitter(b, 5)); }
        return this.age < this.life;
      }, draw() {
        const a = (1 - this.age / this.life) * (Math.random() < 0.2 ? 0.4 : 1);
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        for (const b of this.bolts) {
          ctx.beginPath(); b.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
          if (S.performance.glow) { ctx.strokeStyle = rgba(color, a * 0.35); ctx.lineWidth = b.w * 6; ctx.stroke(); }
          ctx.strokeStyle = `rgba(235,242,255,${a})`; ctx.lineWidth = b.w; ctx.stroke();
        }
      } });
      flash(x, y, 70 * k, '#dfe9ff');
      for (let i = 0; i < 12; i++) spawn({ type: 'streak', x, y, vx: rand(-400, 400), vy: rand(-400, 400), drag: 0.08, g: 300, life: rand(0.3, 0.6), size: 1.4, color: '#e9f1ff', len: 0.02 });
    },
    splash(x, y, k, cols, I) {
      const color = pick(cols), n = 26, R = 34 * k;
      const offs = Array.from({ length: n }, () => rand(0.75, 1.3));
      fx.push({ age: 0, life: 1.2, update(dt) { this.age += dt; return this.age < this.life; }, draw() {
        const t = this.age / this.life, grow = easeOutBack(Math.min(1, this.age / 0.22)), r = R * grow * (1 - t * 0.35), a = 1 - t;
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const ang = (i / n) * Math.PI * 2, j = offs[i % n] + 0.08 * Math.sin(T * 6 + i);
          const px = x + Math.cos(ang) * r * j, py = y + Math.sin(ang) * r * j;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        const gr = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, 0, x, y, r * 1.3);
        gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.45, rgba(color, a * 0.95)); gr.addColorStop(1, rgba(color, a * 0.5));
        ctx.fillStyle = gr; ctx.fill();
        glow(x, y, r * 2.4, color, a * 0.5);
      } });
      for (let i = 0; i < 16 * I; i++) {
        const a = Math.random() * Math.PI * 2, sp = rand(120, 380) * k;
        spawn({ type: 'droplet', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.09, g: 60, life: rand(0.7, 1.3), size: rand(2.5, 6) * k, color });
      }
    },
    comic(x, y, k, cols) {
      const word = pick(['POW!', 'WOW!', 'BAM!', 'ZAP!', 'BOOM!', 'KAPOW!', 'YES!']);
      const pts = 18, rot = rand(-0.25, 0.25), color = pick(cols);
      const jit = Array.from({ length: pts * 2 }, () => rand(0.85, 1.15));
      fx.push({ age: 0, life: 1.0, update(dt) { this.age += dt; return this.age < this.life; }, draw() {
        const t = this.age / this.life, s = easeOutBack(Math.min(1, this.age / 0.2)) * k, a = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = a;
        ctx.beginPath();
        for (let i = 0; i < pts * 2; i++) {
          const ang = (i / (pts * 2)) * Math.PI * 2, r = (i % 2 ? 46 : 86) * jit[i];
          ctx.lineTo(Math.cos(ang) * r * 1.15, Math.sin(ang) * r * 0.95);
        }
        ctx.closePath();
        if (S.performance.glow) { ctx.shadowColor = color; ctx.shadowBlur = 30; }
        const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 90);
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#f2fbff'); gr.addColorStop(1, rgba(color, 0.9));
        ctx.fillStyle = gr; ctx.fill(); ctx.shadowBlur = 0;
        ctx.font = 'italic 900 40px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 6; ctx.strokeStyle = '#1b1240'; ctx.strokeText(word, 0, 2);
        const tg = ctx.createLinearGradient(0, -20, 0, 20); tg.addColorStop(0, '#fff7a8'); tg.addColorStop(1, color);
        ctx.fillStyle = tg; ctx.fillText(word, 0, 2);
        ctx.restore(); ctx.globalAlpha = 1;
      } });
    },
    blackhole(x, y, k, cols) {
      const bh = { x, y, age: 0, life: 1.8, core: 0, reach: 320 * k, power: 1 };
      blackholes.push(bh);
      fx.push({ age: 0, life: bh.life, update(dt) {
        this.age += dt; bh.age = this.age;
        const t = this.age / this.life;
        bh.core = 26 * k * (t < 0.15 ? easeOut(t / 0.15) : t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1);
        bh.power = t < 0.85 ? 1 : 0;
        if (Math.random() < 0.9 && t < 0.8) { // infalling matter
          const a = Math.random() * Math.PI * 2, r = rand(140, 260) * k;
          spawn({ type: 'dot', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.sin(a) * 160, vy: Math.cos(a) * 160, life: 1.2, size: rand(3, 7), color: pick(cols), fadeIn: 0.2 });
        }
        if (this.age >= this.life) { blackholes.splice(blackholes.indexOf(bh), 1); flash(x, y, 90 * k, '#ffffff'); return false; }
        return true;
      }, draw() {
        const r = bh.core; if (r <= 0.5) return;
        for (let i = 0; i < 3; i++) { // accretion swirl
          ctx.strokeStyle = rgba(cols[i % cols.length], 0.8); ctx.lineWidth = 2.5 - i * 0.6;
          ctx.beginPath(); const s = T * (5 + i) + i * 2; ctx.arc(x, y, r * (1.25 + i * 0.28), s, s + 2.4); ctx.stroke();
        }
        glow(x, y, r * 3.2, cols[0], 0.7);
        ctx.globalCompositeOperation = 'source-over';
        const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.8, 'rgba(2,0,10,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
      } });
    },
  };
  const RANDOM_POOL = ['ripple', 'shockwave', 'firework', 'confetti', 'sparkle', 'hearts', 'lightning', 'splash', 'comic'];

  function ring(x, y, o) {
    fx.push({ age: -(o.delay || 0), life: o.life, update(dt) { this.age += dt; return this.age < this.life; }, draw() {
      if (this.age < 0) return;
      const t = this.age / this.life, r = 4 + easeOut(t) * o.r, a = 1 - t;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      if (S.performance.glow) { ctx.strokeStyle = rgba(o.color, a * 0.25); ctx.lineWidth = o.w * 4 * (1 - t) + 1; ctx.stroke(); }
      ctx.strokeStyle = rgba(o.color, a); ctx.lineWidth = Math.max(0.5, o.w * (1 - t * 0.7)); ctx.stroke();
    } });
  }
  function flash(x, y, r, color) {
    fx.push({ age: 0, life: 0.25, update(dt) { this.age += dt; return this.age < this.life; }, draw() {
      const t = this.age / this.life; glow(x, y, r * (0.6 + t * 0.6), color, (1 - t) * 0.9);
    } });
  }
  function boltPaths(x1, y1, x2, y2, disp, depth) {
    let pts = [[x1, y1], [x2, y2]], d = disp;
    for (let it = 0; it < 6; it++) {
      const np = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        const mx = (ax + bx) / 2, my = (ay + by) / 2, len = Math.hypot(bx - ax, by - ay) || 1;
        const off = (Math.random() - 0.5) * d;
        np.push([mx + (-(by - ay) / len) * off, my + ((bx - ax) / len) * off], pts[i]);
      }
      pts = np; d *= 0.55;
    }
    const out = [{ pts, w: depth * 0.55 + 0.3 }];
    if (depth > 1) {
      for (let b = 0; b < 2; b++) {
        if (Math.random() < 0.6) {
          const i = (pts.length * rand(0.25, 0.7)) | 0, [sx, sy] = pts[i];
          const ang = Math.atan2(y2 - y1, x2 - x1) + rand(-0.9, 0.9), L = Math.hypot(x2 - x1, y2 - y1) * rand(0.25, 0.5);
          out.push(...boltPaths(sx, sy, sx + Math.cos(ang) * L, sy + Math.sin(ang) * L, disp * 0.5, depth - 1));
        }
      }
    }
    return out;
  }
  function jitter(b, amt) { return { w: b.w, pts: b.pts.map(([x, y], i) => (i === 0 ? [x, y] : [x + rand(-amt, amt), y + rand(-amt, amt)])) }; }

  function onClick(button, x, y) {
    if (!S.enabled) return;
    // ambient + smoke react to every click
    impulse(x, y, 240, 700 * S.ambient.push, amb);
    impulse(x, y, 300, 900, particles.filter((p) => p.type === 'smoke' || p.pushable));
    bubblesPopNear(x, y, 60);
    companionClick(x, y);
    if (!S.clicks.enabled) return;
    let style = button === 2 ? S.clicks.right : S.clicks.left;
    if (button === 3) style = 'ring';
    if (style === 'random') style = pick(RANDOM_POOL);
    const fn = CLICKS[style];
    if (fn) fn(x, y, S.clicks.size, colorsFor(S.clicks), S.clicks.intensity);
  }

  // ---------------- trails ----------------
  let emitAcc = 0, ghostAcc = 0;
  function updateTrail(dt) {
    const tr = S.trails;
    if (!tr.enabled || !cur.on) { if (trail.length) trail.length = 0; return; }
    const linger = tr.style === 'neon' ? tr.linger * 2 : tr.linger;
    if (cur.speed > 1) trail.push({ x: cur.x, y: cur.y, t: T });
    while (trail.length && T - trail[0].t > linger) trail.shift();
    if (trail.length > 600) trail.splice(0, trail.length - 600);

    const moved = Math.hypot(cur.x - cur.px, cur.y - cur.py);
    const cols = colorsFor(tr);
    const D = tr.density;
    switch (tr.style) {
      case 'comet': {
        emitAcc += moved * 0.35 * D;
        while (emitAcc > 1) {
          emitAcc--;
          const f = Math.random();
          spawn({ type: 'dot', x: cur.px + (cur.x - cur.px) * f + rand(-3, 3), y: cur.py + (cur.y - cur.py) * f + rand(-3, 3), vx: -cur.vx * 0.15 + rand(-40, 40), vy: -cur.vy * 0.15 + rand(-40, 40), drag: 0.05, g: 40, life: rand(0.3, 0.8) * tr.linger * 1.4, size: rand(4, 9) * tr.width / 14, color: pick(cols), shrink: true, pushable: tr.interactive });
        }
        break;
      }
      case 'stardust': {
        emitAcc += moved * 0.22 * D;
        while (emitAcc > 1) {
          emitAcc--;
          const f = Math.random();
          spawn({ type: 'star', x: cur.px + (cur.x - cur.px) * f + rand(-6, 6), y: cur.py + (cur.y - cur.py) * f + rand(-6, 6), vx: rand(-25, 25), vy: rand(-25, 25), drag: 0.03, g: 15, life: rand(0.5, 1.3) * tr.linger * 1.4, size: rand(2.5, 6) * tr.width / 14, color: pick(cols), vr: rand(-2, 2), seed: Math.random() * 9, pushable: tr.interactive });
        }
        break;
      }
      case 'drift': {
        emitAcc += moved * 0.3 * D;
        while (emitAcc > 1) {
          emitAcc--;
          const f = Math.random();
          spawn({ type: 'dot', x: cur.px + (cur.x - cur.px) * f + rand(-4, 4), y: cur.py + (cur.y - cur.py) * f + rand(-4, 4), vx: rand(-20, 20) + cur.vx * 0.05, vy: rand(-10, 20), drag: 0.025, g: 45, wander: 60, seed: Math.random() * 99, life: rand(1.5, 3.5) * tr.linger * 1.6, size: rand(3, 7) * tr.width / 14, color: pick(cols), fadeIn: 0.1, pushable: true });
        }
        break;
      }
      case 'smoke': {
        emitAcc += (moved * 0.12 + 0.4) * D;
        while (emitAcc > 1) {
          emitAcc--;
          const f = Math.random();
          spawn({ type: 'smoke', x: cur.px + (cur.x - cur.px) * f, y: cur.py + (cur.y - cur.py) * f, vx: cur.vx * 0.25 + rand(-30, 30), vy: cur.vy * 0.25 + rand(-30, 30) - 10, drag: 0.035, wander: 160, seed: Math.random() * 99, life: rand(1.2, 2.4) * tr.linger * 1.6, size: rand(14, 26) * tr.width / 14, color: pick(cols), a: 0.32, fadeIn: 0.15, pushable: tr.interactive });
        }
        break;
      }
      case 'ghost': {
        ghostAcc += dt;
        if (ghostAcc > 0.035 && cur.speed > 30) { ghostAcc = 0; ghosts.push({ x: cur.x, y: cur.y, t: T, c: paletteAt(T * 0.5, cols) }); }
        break;
      }
    }
    while (ghosts.length && T - ghosts[0].t > tr.linger) ghosts.shift();
  }

  function drawTrail() {
    const tr = S.trails;
    if (!tr.enabled) return;
    const cols = colorsFor(tr);
    if ((tr.style === 'ribbon' || tr.style === 'neon' || tr.style === 'comet') && trail.length > 1) {
      const pts = [...trail, { x: cur.x, y: cur.y, t: T }];
      const linger = tr.style === 'neon' ? tr.linger * 2 : tr.linger;
      const baseW = tr.style === 'comet' ? tr.width * 0.6 : tr.style === 'neon' ? tr.width * 0.55 : tr.width;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const passes = S.performance.glow ? (tr.style === 'neon' ? [[3.2, 0.12], [1.6, 0.35], [0.45, 1]] : [[2.2, 0.18], [1, 0.9]]) : [[1, 1]];
      for (const [wm, am] of passes) {
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          const life = 1 - (T - b.t) / linger; if (life <= 0) continue;
          const pos = i / pts.length;
          const color = tr.style === 'neon' && wm < 1 ? '#ffffff' : paletteAt(tr.colorMode === 'solid' ? 0 : b.t * 0.35 + pos * 0.3, cols);
          ctx.strokeStyle = rgba(color, life * am);
          ctx.lineWidth = Math.max(0.5, baseW * wm * (tr.style === 'neon' ? 0.5 + life * 0.5 : life));
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (tr.style === 'comet') { glow(cur.x, cur.y, tr.width * 2.2, cols[0], 0.9); glow(cur.x, cur.y, tr.width * 0.9, '#ffffff', 0.9); }
    }
    if (tr.style === 'ghost') {
      ctx.globalCompositeOperation = 'source-over';
      for (const g of ghosts) {
        const a = 1 - (T - g.t) / tr.linger;
        arrow(g.x, g.y, 1.15 * tr.width / 14);
        ctx.fillStyle = rgba(g.c, a * 0.45); ctx.fill();
        ctx.strokeStyle = rgba('#ffffff', a * 0.6); ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
    }
  }

  // ---------------- ambient ----------------
  const AMB_DENSITY = { snow: 90, sakura: 26, fireflies: 22, stardust: 150, bubbles: 14 };
  function newAmb(style, anywhere) {
    const cols = colorsFor(S.ambient);
    const p = { x: rand(0, W), y: anywhere ? rand(0, H) : -20, vx: 0, vy: 0, seed: Math.random() * 100, rot: rand(0, 6.28), size: 1, color: pick(cols), age: 0 };
    switch (style) {
      case 'snow': p.size = rand(1.2, 4.2); p.fancy = Math.random() < 0.25; if (p.fancy) p.size = rand(4, 7); p.vy = 40; break;
      case 'sakura': p.size = rand(5, 9); p.flip = rand(0, 6); break;
      case 'fireflies': p.size = rand(5, 11); p.y = anywhere ? p.y : rand(0, H); p.heading = rand(0, 6.28); break;
      case 'stardust': p.size = rand(0.6, 2); p.x = anywhere ? p.x : -10; p.y = rand(0, H); break;
      case 'bubbles': p.size = rand(8, 26); p.y = anywhere ? p.y : H + 30; break;
    }
    if (style === 'snow' && S.ambient.colorMode === 'palette' && Math.random() < 0.7) p.color = '#ffffff';
    return p;
  }
  function updateAmbient(dt) {
    const A = S.ambient, style = A.style;
    if (style === 'off') { amb.length = 0; return; }
    const target = Math.round((AMB_DENSITY[style] || 50) * A.amount * (W * H) / 1e6);
    if (amb.length < target) { const add = Math.min(target - amb.length, amb.length === 0 ? target : 4); for (let i = 0; i < add; i++) amb.push(newAmb(style, amb.length < target * 0.9 && T < 1 || amb.length === 0 || add > 4)); }
    else if (amb.length > target) amb.length = target;
    const wind = A.wind;
    for (let i = amb.length - 1; i >= 0; i--) {
      const p = amb[i]; p.age += dt;
      let tx = 0, ty = 0;
      switch (style) {
        case 'snow': tx = wind * 140 + Math.sin(T * 0.8 + p.seed) * 18; ty = 28 + p.size * 9; p.rot += dt * 0.6; break;
        case 'sakura': tx = wind * 170 + Math.sin(T * 1.3 + p.seed) * 40; ty = 45 + Math.cos(T + p.seed) * 15; p.rot += dt * (1 + Math.sin(p.seed)); p.flip += dt * 2.5; break;
        case 'fireflies': p.heading += noise(T * 0.3, p.seed) * dt * 2; tx = Math.cos(p.heading) * 22 + wind * 30; ty = Math.sin(p.heading) * 22; break;
        case 'stardust': tx = wind * 260 + 40 + noise(p.y * 0.004, T * 0.2) * 60; ty = noise(p.x * 0.004, T * 0.25 + p.seed * 0.01) * 50; break;
        case 'bubbles': tx = wind * 60 + Math.sin(T * 1.1 + p.seed) * 22; ty = -35 - p.size * 1.4; break;
      }
      const k = Math.min(1, dt * 1.6);
      p.vx += (tx - p.vx) * k; p.vy += (ty - p.vy) * k;
      pushFromCursor(p, dt, 110 * Math.sqrt(A.push), A.push);
      for (const bh of blackholes) pullTo(p, bh, dt);
      if (p.dead) { amb[i] = newAmb(style, false); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (style === 'bubbles' && Math.hypot(p.x - cur.x, p.y - cur.y) < p.size + 6 && cur.speed > 5) { popBubble(p); amb[i] = newAmb(style, false); continue; }
      const m = 40;
      if (p.y > H + m || p.y < -m * 2 && style === 'bubbles' || p.x < -m || p.x > W + m || (style !== 'bubbles' && p.y < -m * 3)) {
        if (style === 'fireflies' || style === 'stardust') { p.x = (p.x + W + 2 * m) % (W + 2 * m) - m; p.y = (p.y + H + 2 * m) % (H + 2 * m) - m; }
        else amb[i] = newAmb(style, false);
      }
    }
  }
  function popBubble(p) {
    ring(p.x, p.y, { life: 0.3, r: p.size * 1.2, w: 1.5, color: p.color });
    for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.28; spawn({ type: 'droplet', x: p.x + Math.cos(a) * p.size, y: p.y + Math.sin(a) * p.size, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, drag: 0.1, life: 0.35, size: 1.6, color: p.color }); }
  }
  function bubblesPopNear(x, y, R) {
    if (S.ambient.style !== 'bubbles') return;
    for (let i = amb.length - 1; i >= 0; i--) { const p = amb[i]; if (Math.hypot(p.x - x, p.y - y) < R + p.size) { popBubble(p); amb[i] = newAmb('bubbles', false); } }
  }
  function drawAmbient() {
    const style = S.ambient.style;
    if (style === 'off') return;
    for (const p of amb) {
      const fade = Math.min(1, p.age / 0.6);
      switch (style) {
        case 'snow':
          if (p.fancy) { ctx.strokeStyle = rgba(p.color, 0.85 * fade); ctx.lineWidth = 1.2; flake(p.x, p.y, p.size, p.rot); }
          else { ctx.fillStyle = rgba(p.color, 0.9 * fade); ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
          break;
        case 'sakura': ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rgba(p.color, 0.9 * fade); petal(p.x, p.y, p.size, p.rot, p.flip); ctx.globalCompositeOperation = 'lighter'; break;
        case 'fireflies': { const pulse = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(T * 2.2 + p.seed * 3), 2); glow(p.x, p.y, p.size * 1.6, p.color, pulse * fade); glow(p.x, p.y, p.size * 0.35, '#ffffff', pulse * fade); break; }
        case 'stardust': ctx.fillStyle = rgba(p.color, (0.4 + 0.5 * Math.abs(Math.sin(T * 3 + p.seed))) * fade); ctx.fillRect(p.x, p.y, p.size * 1.5, p.size * 1.5); break;
        case 'bubbles': {
          ctx.strokeStyle = rgba(p.color, 0.55 * fade); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.stroke();
          const g = ctx.createRadialGradient(p.x, p.y, p.size * 0.6, p.x, p.y, p.size);
          g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(1, rgba(p.color, 0.18 * fade)); ctx.fillStyle = g; ctx.fill();
          ctx.fillStyle = `rgba(255,255,255,${0.7 * fade})`; ctx.beginPath(); ctx.ellipse(p.x - p.size * 0.35, p.y - p.size * 0.4, p.size * 0.22, p.size * 0.12, -0.7, 0, 7); ctx.fill();
          break;
        }
      }
    }
  }

  // ---------------- companions ----------------
  const wisp = { x: 0, y: 0, vx: 0, vy: 0, hist: [], blink: 0, hop: 0, init: false };
  const swarm = Array.from({ length: 14 }, (_, i) => ({ ang: (i / 14) * 6.28, r: rand(26, 58), sp: rand(1.5, 3.2) * (Math.random() < 0.5 ? -1 : 1), x: 0, y: 0, vx: 0, vy: 0, seed: Math.random() * 9 }));
  function updateCompanion(dt) {
    const c = S.ambient.companion;
    if (c === 'wisp') {
      if (!wisp.init) { wisp.x = cur.x + 40; wisp.y = cur.y - 40; wisp.init = true; }
      const side = cur.vx > 40 ? -1 : cur.vx < -40 ? 1 : (wisp.side || 1); wisp.side = side;
      const tx = cur.x + 38 * side, ty = cur.y - 34 + Math.sin(T * 2.4) * 6;
      wisp.vx += ((tx - wisp.x) * 26 - wisp.vx * 7) * dt;
      wisp.vy += ((ty - wisp.y) * 26 - wisp.vy * 7) * dt;
      wisp.x += wisp.vx * dt; wisp.y += wisp.vy * dt;
      wisp.hist.push({ x: wisp.x, y: wisp.y }); if (wisp.hist.length > 22) wisp.hist.shift();
      wisp.blink -= dt; if (wisp.blink < -3 - Math.random() * 3) wisp.blink = 0.14;
      wisp.hop = Math.max(0, wisp.hop - dt);
      if (Math.random() < 0.25) spawn({ type: 'dot', x: wisp.x + rand(-5, 5), y: wisp.y + rand(-5, 5), vx: rand(-15, 15), vy: rand(-30, 0), drag: 0.02, life: rand(0.4, 0.9), size: rand(2, 4), color: pick(colorsFor(S.ambient)), shrink: true });
    } else wisp.init = false;
    if (c === 'swarm') {
      for (const f of swarm) {
        f.ang += f.sp * dt;
        const tx = cur.x + Math.cos(f.ang) * f.r + noise(T, f.seed) * 8, ty = cur.y + Math.sin(f.ang) * f.r * 0.8 + noise(f.seed, T) * 8;
        f.vx += ((tx - f.x) * 14 - f.vx * 4) * dt; f.vy += ((ty - f.y) * 14 - f.vy * 4) * dt;
        f.x += f.vx * dt; f.y += f.vy * dt;
      }
    }
  }
  function companionClick(x, y) {
    if (S.ambient.companion === 'wisp') { wisp.hop = 0.5; wisp.vy -= 500; for (let i = 0; i < 10; i++) spawn({ type: 'star', x: wisp.x, y: wisp.y, vx: rand(-120, 120), vy: rand(-160, 40), drag: 0.05, life: rand(0.4, 0.8), size: rand(3, 6), color: pick(colorsFor(S.ambient)), seed: Math.random() * 9 }); }
    if (S.ambient.companion === 'swarm') for (const f of swarm) { const a = Math.atan2(f.y - y, f.x - x); f.vx += Math.cos(a) * rand(400, 900); f.vy += Math.sin(a) * rand(400, 900); }
  }
  function drawCompanion() {
    const c = S.ambient.companion, cols = colorsFor(S.ambient);
    if (c === 'wisp' && wisp.init) {
      wisp.hist.forEach((h, i) => glow(h.x, h.y, 6 + i * 0.9, cols[0], (i / wisp.hist.length) * 0.35));
      glow(wisp.x, wisp.y, 34, cols[0], 0.9);
      glow(wisp.x, wisp.y, 16, '#ffffff', 0.9);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(wisp.x, wisp.y, 9, 0, 7); ctx.fill();
      const lx = clamp(wisp.vx * 0.01, -2, 2), ly = clamp(wisp.vy * 0.01, -2, 2), eh = wisp.blink > 0 ? 0.4 : 2.4;
      ctx.fillStyle = '#20163f';
      ctx.beginPath(); ctx.ellipse(wisp.x - 3.2 + lx, wisp.y - 1 + ly, 1.5, eh, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(wisp.x + 3.2 + lx, wisp.y - 1 + ly, 1.5, eh, 0, 0, 7); ctx.fill();
      if (wisp.hop > 0) { ctx.strokeStyle = '#20163f'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(wisp.x + lx, wisp.y + 2.5 + ly, 2.2, 0.2, Math.PI - 0.2); ctx.stroke(); }
      ctx.globalCompositeOperation = 'lighter';
    }
    if (c === 'swarm') for (const f of swarm) { const pulse = 0.5 + 0.5 * Math.sin(T * 5 + f.seed * 4); glow(f.x, f.y, 9, cols[(f.seed * 10 | 0) % cols.length], 0.5 + pulse * 0.5); glow(f.x, f.y, 2.5, '#ffffff', 0.8); }
  }

  // ---------------- focus tools ----------------
  function drawFocus() {
    const F = S.focus;
    ctx.globalCompositeOperation = 'source-over';
    if (F.crosshair && cur.on) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(0, cur.y + 0.5); ctx.lineTo(cur.x - 14, cur.y + 0.5); ctx.moveTo(cur.x + 14, cur.y + 0.5); ctx.lineTo(W, cur.y + 0.5);
      ctx.moveTo(cur.x + 0.5, 0); ctx.lineTo(cur.x + 0.5, cur.y - 14); ctx.moveTo(cur.x + 0.5, cur.y + 14); ctx.lineTo(cur.x + 0.5, H); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (F.spotlight) {
      const r = F.radius, d = F.darkness;
      ctx.fillStyle = `rgba(0,0,0,${d})`;
      ctx.beginPath(); ctx.rect(0, 0, W, H);
      if (cur.on) ctx.arc(cur.x, cur.y, r, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      if (cur.on) {
        const g = ctx.createRadialGradient(cur.x, cur.y, r * 0.72, cur.x, cur.y, r);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${d})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cur.x, cur.y, r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    if (!cur.on) return;
    if (F.halo) {
      glow(cur.x, cur.y, 46, F.haloColor, 0.55);
      ctx.strokeStyle = rgba(F.haloColor, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cur.x, cur.y, 22, 0, 7); ctx.stroke();
    }
    if (F.clickRings) {
      const ringCol = { 1: S.palette[0], 2: S.palette[1 % S.palette.length], 3: '#ffffff' };
      for (const b of [1, 2, 3]) if (held[b]) {
        const pr = 26 + Math.sin(T * 10) * 2 + (b - 1) * 6;
        glow(cur.x, cur.y, pr * 1.6, ringCol[b], 0.35);
        ctx.strokeStyle = rgba(ringCol[b], 0.95); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cur.x, cur.y, pr, 0, 7); ctx.stroke();
      }
    }
  }

  // ---------------- magnifier ----------------
  const video = document.getElementById('v');
  const mag = { toggled: false, stream: null, starting: false, idle: 0, probe: null };
  async function startCapture() {
    if (mag.stream || mag.starting || mag.unsupported || !api || !api.screenSource) return;
    mag.starting = true;
    try {
      api.setCaptureExclusion(true); // hide our own overlay from the capture
      const id = await api.screenSource(DISPLAY_ID);
      if (!id) { mag.unsupported = true; mag.starting = false; api.setCaptureExclusion(false); return; } // Linux: KWin magnifier instead
      mag.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { mandatory: { chromeMediaSource: 'desktop', chromeMediaSourceId: id, maxFrameRate: 60 } } });
      video.srcObject = mag.stream; await video.play();
    } catch (e) { console.error('magnifier capture failed', e); api.setCaptureExclusion(false); }
    mag.starting = false;
  }
  function stopCapture() {
    if (!mag.stream) return;
    mag.stream.getTracks().forEach((t) => t.stop()); mag.stream = null; video.srcObject = null;
    api && api.setCaptureExclusion(false);
  }
  function magnifierWanted() {
    const M = S.magnifier;
    return M.enabled && cur.on && (M.mode === 'always' || mag.toggled);
  }
  function updateMagnifier(dt) {
    if (magnifierWanted()) { mag.idle = 0; startCapture(); }
    else if (mag.stream) { mag.idle += dt; if (mag.idle > 3) stopCapture(); }
  }
  function drawMagnifier() {
    if (!magnifierWanted() || !mag.stream || video.readyState < 2) return;
    const M = S.magnifier, sc = video.videoWidth / W;
    const D = M.size, R = D / 2, cx = cur.x, cy = cur.y;
    let z = M.zoom; if (M.style === 'pixel') z = Math.max(6, M.zoom * 4);
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    ctx.beginPath(); if (M.style === 'pixel') ctx.roundRect(cx - R, cy - R, D, D, 16); else ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = '#000'; ctx.fill(); ctx.clip();
    const drawZoom = (zz, rad) => { const sw = (rad * 2) / zz; ctx.drawImage(video, (cx - sw / 2) * sc, (cy - sw / 2) * sc, sw * sc, sw * sc, cx - rad, cy - rad, rad * 2, rad * 2); };
    ctx.imageSmoothingEnabled = M.style !== 'pixel';
    if (M.style === 'bubble') {
      drawZoom(z * 0.75, R);
      for (let i = 1; i <= 4; i++) { const rr = R * (1 - i * 0.16); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.clip(); drawZoom(z * (0.75 + i * 0.22) * (R / rr) * (rr / R), rr); ctx.restore(); }
      const sh = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,30,0.45)'); ctx.fillStyle = sh; ctx.fillRect(cx - R, cy - R, D, D);
    } else drawZoom(z, R);
    if (M.style === 'pixel') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1; ctx.beginPath();
      const off = ((cx - R) % z + z) % z;
      for (let gx = cx - R - off; gx < cx + R; gx += z) { ctx.moveTo(gx, cy - R); ctx.lineTo(gx, cy + R); }
      for (let gy = cy - R - off; gy < cy + R; gy += z) { ctx.moveTo(cx - R, gy); ctx.lineTo(cx + R, gy); }
      ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(cx - z / 2, cy - z / 2, z, z);
    }
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    if (M.style === 'pixel') {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx - R, cy - R, D, D, 16); ctx.stroke();
      if (!mag.probe) { mag.probe = document.createElement('canvas'); mag.probe.width = mag.probe.height = 1; mag.pctx = mag.probe.getContext('2d', { willReadFrequently: true }); }
      mag.pctx.drawImage(video, cx * sc, cy * sc, 1, 1, 0, 0, 1, 1);
      const [r, g, b] = mag.pctx.getImageData(0, 0, 1, 1).data, hex = '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
      ctx.fillStyle = 'rgba(12,14,22,0.92)'; ctx.beginPath(); ctx.roundRect(cx - 70, cy + R + 10, 140, 30, 10); ctx.fill();
      ctx.fillStyle = hex; ctx.beginPath(); ctx.roundRect(cx - 60, cy + R + 17, 16, 16, 4); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '600 13px Consolas, monospace'; ctx.textBaseline = 'middle'; ctx.fillText(hex + `  ${r},${g},${b}`.slice(0, 14), cx - 38, cy + R + 25);
    } else {
      const rim = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      rim.addColorStop(0, 'rgba(160,230,255,0.95)'); rim.addColorStop(0.5, 'rgba(255,255,255,0.4)'); rim.addColorStop(1, 'rgba(120,140,255,0.95)');
      ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      const hl = ctx.createLinearGradient(cx, cy - R, cx, cy); hl.addColorStop(0, 'rgba(255,255,255,0.18)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.45, R * 0.75, R * 0.45, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  // ---------------- demo ----------------
  function startDemo(opts = {}) {
    if (!IS_PRIMARY && api) return;
    const styles = ['ripple', 'firework', 'lightning', 'confetti', 'comic', 'splash', 'hearts', 'shockwave', 'sparkle', 'blackhole'];
    demo = { t: demo && opts.keepPath ? demo.t : 0, next: demo && opts.keepPath ? demo.t + 0.3 : 0.5, i: 0, dur: (demo && opts.keepPath ? demo.t : 0) + (opts.dur || 9), styles, useLook: !!opts.useLook, every: opts.every || 0.85 };
  }
  function updateDemo(dt) {
    if (!demo) return;
    demo.t += dt;
    const t = demo.t, cx = W / 2, cy = H / 2;
    setCursor(cx + Math.sin(t * 1.3) * W * 0.32, cy + Math.sin(t * 2.1 + 0.6) * H * 0.28);
    if (t > demo.next) {
      demo.next += demo.every;
      let st = demo.useLook ? (demo.i++ % 2 ? S.clicks.right : S.clicks.left) : demo.styles[demo.i++ % demo.styles.length];
      if (!CLICKS[st]) st = pick(RANDOM_POOL);
      held[1] = true; setTimeout(() => (held[1] = false), 140);
      CLICKS[st](cur.tx, cur.ty, S.clicks.size, colorsFor(S.clicks), S.clicks.intensity);
      impulse(cur.tx, cur.ty, 240, 700, amb);
    }
    if (t > demo.dur) demo = null;
  }

  // ---------------- main loop ----------------
  let last = performance.now(), frames = 0, fpsT = 0, lastDraw = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const cap = S.performance.fpsCap;
    if (cap > 0 && now - lastDraw < 1000 / cap - 0.5) return;
    lastDraw = now;
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    frames++; fpsT += dt;
    if (fpsT >= 1) { if (api && IS_PRIMARY) api.reportFps(Math.round(frames / fpsT)); window.__fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; }

    pollCursor();
    updateDemo(dt);
    // smooth-free cursor: take latest target directly
    if (cur.tx !== undefined) {
      cur.px = cur.x; cur.py = cur.y; cur.x = cur.tx; cur.y = cur.ty;
      const ivx = (cur.x - cur.px) / dt, ivy = (cur.y - cur.py) / dt;
      cur.vx += (ivx - cur.vx) * 0.5; cur.vy += (ivy - cur.vy) * 0.5;
      cur.speed = Math.hypot(cur.vx, cur.vy);
      cur.on = cur.x >= -50 && cur.y >= -50 && cur.x <= W + 50 && cur.y <= H + 50;
    }

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!S.enabled) return;

    updateAmbient(dt);
    updateTrail(dt);
    updateCompanion(dt);
    updateParticles(dt);
    for (let i = fx.length - 1; i >= 0; i--) if (!fx[i].update(dt)) fx.splice(i, 1);
    updateMagnifier(dt);

    ctx.globalCompositeOperation = 'lighter';
    drawAmbient();
    drawTrail();
    for (const p of particles) drawParticle(p);
    for (const f of fx) f.draw();
    drawCompanion();
    drawFocus();
    ctx.globalCompositeOperation = 'source-over';
    drawMagnifier();
    if (!api && demo) { // preview/showcase: draw a pointer so the fake cursor is visible
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      arrow(cur.x, cur.y, 1.5); ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#111'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);

  // ---------------- wiring ----------------
  if (api) {
    api.getSettings().then((r) => onSettings(r.settings));
    api.on('settings', onSettings);
    api.on('mouse', (m) => {
      const b = m.button === 2 ? 2 : m.button === 3 ? 3 : 1;
      if (m.type === 'down') { held[b] = true; onClick(b, m.x - OX, m.y - OY); }
      else if (m.type === 'up') held[b] = false;
    });
    api.on('demo', startDemo);
    api.on('magnifier-toggle', () => { mag.toggled = !mag.toggled; });
  } else {
    // browser preview: expose for testing
    window.lumenPreview = { set: (s) => onSettings({ ...S, ...s }), get: () => S, demo: startDemo, click: onClick };
    if (window.top === window) document.body.style.background = 'radial-gradient(ellipse at 30% 20%, #1b2a6b 0%, #0a0f2a 45%, #05060f 100%)';
  }
})();
