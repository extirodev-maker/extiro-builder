'use strict';
// Har scene: frame-by-frame screenshot (window.__seek(t)) + voice -> mp4, phir sab jod do.
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync, spawnSync } = require('child_process');
const http = require('http');
const puppeteer = require('puppeteer');

const cfg = JSON.parse(fs.readFileSync('video.json', 'utf8'));
const OS = require('os');
const T0 = Date.now();
const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout ${label}`)), ms))]);
const SAFE = 'kitscene.html'; // server ka apna engine: kabhi fail/kaala nahi
const BUDGET = 400; // ek scene ke liye max second; isse zyada lage to 2D backup scene
const FPS = cfg.fps || 24, W = 1280, H = 720, LEAD = 0.3, TAIL = 0.8;
// local server: ES modules / importmap (three.js) file:// par nahi chalte
function serve() {
  const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm' };
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      const p = path.join(process.cwd(), decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(process.cwd()) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    }).listen(0, '127.0.0.1', () => ok(srv));
  });
}
const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

async function renderScene(browser, base, i, sc, html) {
  const t0 = Date.now();
  const D = probe(sc.audio) + LEAD + TAIL;
  const frames = Math.ceil(D * FPS);
  const out = `tmp/s${i}.mp4`;
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log(`scene ${i} pageerror:`, String(e).slice(0, 200)));
  let words = Array.isArray(sc.words) && sc.words.length ? sc.words.map((x) => ({ w: x.w, s: x.s + LEAD, e: x.e + LEAD })) : null;
  if (!words) { // asli time nahi mila: awaaz ki lambai me barabar baant do
    const parts = String(sc.say).split(/\s+/).filter(Boolean), span = D - LEAD - TAIL;
    words = parts.map((w, k) => ({ w, s: LEAD + (span * k) / parts.length, e: LEAD + (span * (k + 1)) / parts.length }));
  }
  await page.evaluateOnNewDocument((d, n, w, k) => { window.__duration = d; window.__narration = n; window.__words = w; window.__kit = k; }, D, sc.say, words, sc.kit || null);
  await page.goto(`${base}/${html}`, { waitUntil: 'load' });
  await page.waitForFunction('typeof window.__seek === "function"', { timeout: 15000 });
  await page.evaluate('document.fonts.ready');
  if (!global.__glLogged) {
    global.__glLogged = true;
    console.log('WebGL:', await page.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); } catch (e) { return 'no webgl: ' + e; } }));
  }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', sc.audio, '-filter_complex', `[1:a]adelay=${Math.round(LEAD * 1000)}|${Math.round(LEAD * 1000)},apad[a]`,
    '-map', '0:v', '-map', '[a]', '-t', D.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-r', String(FPS), '-c:a', 'aac', '-ar', '44100', '-ac', '2', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))); ff.on('error', rej); });
  done.catch(() => {}); // ffmpeg roka jaye to crash nahi
  ff.stdin.on('error', () => {});
  const tLoop = Date.now();
  try {
  for (let f = 0; f < frames; f++) {
    if (html !== SAFE && f >= 16 && f % 24 === 16) {
      const proj = ((Date.now() - tLoop) / f) * frames / 1000;
      if (f === 16) console.log(`scene ${i} projected ${proj.toFixed(0)}s`);
      if (proj > BUDGET * 1.15) throw new Error(`too slow: ~${proj.toFixed(0)}s`);
    }
    if (f % 120 === 0) console.log(`scene ${i}: frame ${f}/${frames}`);
    await withTimeout(page.evaluate((t) => window.__seek(t), f / FPS), 25000, 'seek');
    await withTimeout(page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))), 3000, 'raf').catch(() => {});
    const buf = await withTimeout(page.screenshot({ type: 'jpeg', quality: 90 }), 25000, 'screenshot');
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  } catch (e) {
    console.log(`scene ${i} roka gaya: ${String(e && e.message).slice(0, 160)}`);
    try { ff.stdin.destroy(); ff.kill('SIGKILL'); } catch (_) {}
    await page.close().catch(() => {});
    throw e;
  }
  ff.stdin.end();
  await done;
  await page.close();
  if (html !== SAFE) { // poora kaala scene pakdo: ye aksar adhura/galat 3D ya ulta fade hota hai
    const bd = spawnSync('ffmpeg', ['-i', out, '-vf', 'blackdetect=d=0.5:pix_th=0.12', '-an', '-f', 'null', '-'], { encoding: 'utf-8' }).stderr || '';
    const black = [...bd.matchAll(/black_duration:([\d.]+)/g)].reduce((n, m) => n + parseFloat(m[1]), 0);
    if (black > D * 0.35) throw new Error(`scene kaala: ${black.toFixed(1)}s / ${D.toFixed(1)}s`);
  }
  console.log(`scene ${i} render: ${frames} frames, ${((Date.now() - t0) / 1000).toFixed(1)}s (${html})`);
  return out;
}

(async () => {
  fs.mkdirSync('tmp', { recursive: true });
  fs.mkdirSync('out', { recursive: true });
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const launch = () => puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none', '--use-angle=swiftshader', '--use-gl=angle',
      '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'],
  });
  const par = Math.min(2, Math.max(1, Math.floor(OS.cpus().length / 2)));
  console.log(`cpus=${OS.cpus().length}, ek saath ${par} scene`);
  const browsers = [];
  for (let k = 0; k < par; k++) browsers.push(await launch());
  const list = new Array(cfg.scenes.length);
  let next = 0;
  await Promise.all(browsers.map(async (browser) => {
    while (next < cfg.scenes.length) {
      const i = next++;
      const sc = cfg.scenes[i];
      try {
        // bahut der ho gayi: baaki scene seedhe 2D backup se (video hamesha poori ban jaye)
        if (Date.now() - T0 > 14 * 60 * 1000) throw new Error('time khatam, backup scene');
        list[i] = await renderScene(browser, base, i, sc, sc.html);
      } catch (e) {
        console.log(`scene ${i} fail, fallback:`, String(e).slice(0, 300));
        list[i] = await renderScene(browser, base, i, sc, SAFE);
      }
      console.log(`scene ${i + 1}/${cfg.scenes.length} ok`);
    }
  }));
  await Promise.all(browsers.map((b) => b.close()));
  srv.close();
  fs.writeFileSync('tmp/list.txt', list.map((f) => `file '${path.resolve(f)}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'tmp/list.txt', '-c', 'copy', '-movflags', '+faststart', 'out/video.mp4'], { stdio: 'inherit' });
  console.log('video ready');
})().catch((e) => { console.error(e); process.exit(1); });
