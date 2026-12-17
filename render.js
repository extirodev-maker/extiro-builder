'use strict';
// Har scene: frame-by-frame screenshot (window.__seek(t)) + voice -> mp4, phir sab jod do.
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const puppeteer = require('puppeteer');

const cfg = JSON.parse(fs.readFileSync('video.json', 'utf8'));
const FPS = cfg.fps || 24, W = 1280, H = 720, LEAD = 0.3, TAIL = 0.8;
const probe = (f) => parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

async function renderScene(browser, i, sc, html) {
  const D = probe(sc.audio) + LEAD + TAIL;
  const frames = Math.ceil(D * FPS);
  const out = `tmp/s${i}.mp4`;
  const page = await browser.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log(`scene ${i} pageerror:`, String(e).slice(0, 200)));
  await page.evaluateOnNewDocument((d, n) => { window.__duration = d; window.__narration = n; }, D, sc.say);
  await page.goto('file://' + path.resolve(html), { waitUntil: 'load' });
  await page.waitForFunction('typeof window.__seek === "function"', { timeout: 15000 });
  await page.evaluate('document.fonts.ready');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', sc.audio, '-filter_complex', `[1:a]adelay=${Math.round(LEAD * 1000)}|${Math.round(LEAD * 1000)},apad[a]`,
    '-map', '0:v', '-map', '[a]', '-t', D.toFixed(3), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-r', String(FPS), '-c:a', 'aac', '-ar', '44100', '-ac', '2', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => { ff.on('close', (c) => (c === 0 ? res() : rej(new Error('ffmpeg ' + c)))); ff.on('error', rej); });
  ff.stdin.on('error', () => {});
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.__seek(t), f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 90 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await done;
  await page.close();
  return out;
}

(async () => {
  fs.mkdirSync('tmp', { recursive: true });
  fs.mkdirSync('out', { recursive: true });
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none', '--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader'],
  });
  const list = [];
  for (let i = 0; i < cfg.scenes.length; i++) {
    const sc = cfg.scenes[i];
    let out;
    try {
      out = await renderScene(browser, i, sc, sc.html);
    } catch (e) {
      console.log(`scene ${i} fail, fallback:`, String(e).slice(0, 200));
      out = await renderScene(browser, i, sc, 'fallback.html');
    }
    list.push(out);
    console.log(`scene ${i + 1}/${cfg.scenes.length} ok`);
  }
  await browser.close();
  fs.writeFileSync('tmp/list.txt', list.map((f) => `file '${path.resolve(f)}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'tmp/list.txt', '-c', 'copy', '-movflags', '+faststart', 'out/video.mp4'], { stdio: 'inherit' });
  console.log('video ready');
})().catch((e) => { console.error(e); process.exit(1); });
