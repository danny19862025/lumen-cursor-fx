// Records the README showcase clip and screenshots.
// Usage: npx electron tools/capture.js   (needs ffmpeg on PATH) → writes docs/*.png, docs/demo.mp4, docs/demo.gif
const { app, BrowserWindow } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs');
const W = 1920, H = 1080, FPS = 30;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, rsp) => {
      const p = path.normalize(path.join(ROOT, decodeURIComponent(req.url.split('?')[0])));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const win = new BrowserWindow({ width: W, height: H, show: false, useContentSize: true, webPreferences: { offscreen: true, backgroundThrottling: false } });
  win.webContents.setFrameRate(60);
  let latest = null;
  win.webContents.on('paint', (_e, _dirty, img) => { latest = img; });
  await win.loadURL(`http://127.0.0.1:${srv.address().port}/tools/stage.html`);
  const js = (code) => win.webContents.executeJavaScript(code);
  while (!(await js('window.stage && stage.ready()'))) await wait(100);
  await wait(500);
  const save = (name) => { fs.writeFileSync(path.join(OUT, name), latest.toPNG()); console.log('saved', name); };

  // ---------- screenshots ----------
  const shots = [
    ['home.png', 'aurora', 'Home', null],
    ['clicks.png', 'arcade', 'Clicks', null],
    ['trails.png', 'galaxy', 'Trails', null],
    ['ambient.png', 'winter', 'Ambient', { ambient: { companion: 'wisp' } }],
    ['focus.png', 'streamer', 'Focus', { focus: { spotlight: true, radius: 260, darkness: 0.55 } }],
    ['about.png', 'sakura', 'About', null],
  ];
  for (const [file, look, page, extra] of shots) {
    await js(`stage.look('${look}'); ${extra ? `stage.set(${JSON.stringify(extra)});` : ''} stage.page('${page}'); stage.demo(4, 0.6);`);
    await wait(2600);
    save(file);
  }

  // ---------- clip ----------
  await js(`stage.set({ enabled: false }); stage.set({ enabled: true }); stage.look('aurora'); stage.page('Home');`);
  await wait(400);
  const raw = path.join(OUT, 'demo.raw.mp4');
  const fs0 = latest.getSize(), FW = fs0.width, FH = fs0.height;
  console.log('frame size', FW, FH, 'bytes', latest.toBitmap().length);
  const frame = () => { const s = latest.getSize(); return s.width === FW && s.height === FH ? latest.toBitmap() : latest.resize({ width: FW, height: FH }).toBitmap(); };
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgra', '-s', `${FW}x${FH}`, '-r', String(FPS), '-i', '-',
    '-vf', `scale=${W}:${H}:flags=lanczos`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', raw]);
  const timeline = [
    [0.0, `stage.look('aurora'); stage.page('Home'); stage.demo(15, 0.7);`],
    [3.5, `stage.look('arcade'); stage.demo(15, 0.7);`],
    [6.5, `stage.look('galaxy'); stage.page('Trails'); stage.demo(15, 0.7);`],
    [9.5, `stage.look('winter'); stage.set({ ambient: { companion: 'wisp' } }); stage.page('Ambient'); stage.demo(15, 0.7);`],
    [12.0, `stage.look('chaos'); stage.page('Home'); stage.demo(15, 0.5);`],
  ];
  const DUR = 14;
  const t0 = Date.now();
  let written = 0, ti = 0;
  await new Promise((done) => {
    const tick = async () => {
      const t = (Date.now() - t0) / 1000;
      while (ti < timeline.length && t >= timeline[ti][0]) await js(timeline[ti++][1]);
      const target = Math.min(Math.floor(t * FPS), DUR * FPS);
      while (written < target && latest) { ff.stdin.write(frame()); written++; }
      if (written >= DUR * FPS) return done();
      setTimeout(tick, 5);
    };
    tick();
  });
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  fs.renameSync(raw, path.join(OUT, 'demo.mp4'));
  console.log('saved demo.mp4');
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(OUT, 'demo.mp4'), '-vf',
    'fps=12,scale=720:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
    path.join(OUT, 'demo.gif')], { stdio: 'inherit' });
  console.log('saved demo.gif');
  srv.close();
  app.quit();
});
