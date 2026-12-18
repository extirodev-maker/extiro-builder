'use strict';

// EXTΙRO BUILDER - STABLE VIDEO RENDER ENGINE
// Sequential scenes + Puppeteer + FFmpeg
// Frame-by-frame rendering with audio and fallback support.

const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const http = require('http');
const puppeteer = require('puppeteer');

const cfg = JSON.parse(fs.readFileSync('video.json', 'utf8'));

const FPS = cfg.fps || 24;
const W = 1280;
const H = 720;
const LEAD = 0.3;
const TAIL = 0.8;

const BUDGET = 300;
const MAX_SCENE_TIME = 900;
const THREADS = 2;

const TMP = path.resolve('tmp');
const OUT = path.resolve('out');

fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

function log(message) {
    console.log(`[EXTIRO] ${message}`);
}

// --------------------------------------------------
// EXECUTABLE CHECK
// --------------------------------------------------

function checkExecutable(command) {
    try {
        execFileSync(command, ['-version'], {
            stdio: 'ignore'
        });
    } catch (e) {
        throw new Error(`${command} is not installed or unavailable`);
    }
}

checkExecutable('ffmpeg');
checkExecutable('ffprobe');

// --------------------------------------------------
// LOCAL HTTP SERVER
// --------------------------------------------------

function serve() {
    const root = process.cwd();

    const types = {
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.html': 'text/html',
        '.json': 'application/json',
        '.css': 'text/css',
        '.wasm': 'application/wasm'
    };

    return new Promise((resolve, reject) => {
        const srv = http.createServer((req, res) => {
            try {
                const pathname = decodeURIComponent(
                    new URL(req.url, 'http://localhost').pathname
                );

                const file = path.resolve(
                    root,
                    '.' + pathname
                );

                if (
                    file !== root &&
                    !file.startsWith(root + path.sep)
                ) {
                    res.writeHead(403);
                    return res.end();
                }

                if (
                    !fs.existsSync(file) ||
                    fs.statSync(file).isDirectory()
                ) {
                    res.writeHead(404);
                    return res.end('Not found');
                }

                res.writeHead(200, {
                    'Content-Type':
                        types[path.extname(file)] ||
                        'application/octet-stream'
                });

                fs.createReadStream(file).pipe(res);

            } catch (e) {
                res.writeHead(500);
                res.end('Server error');
            }
        });

        srv.on('error', reject);

        srv.listen(0, '127.0.0.1', () => {
            resolve(srv);
        });
    });
}

// --------------------------------------------------
// AUDIO PROBE
// --------------------------------------------------

function probe(file) {
    if (!fs.existsSync(file)) {
        throw new Error(`Audio file missing: ${file}`);
    }

    const duration = parseFloat(
        execFileSync('ffprobe', [
            '-v', 'error',
            '-show_entries', 'format=duration',
            '-of', 'csv=p=0',
            file
        ]).toString().trim()
    );

    if (!Number.isFinite(duration) || duration <= 0) {
        throw new Error(`Invalid audio duration: ${file}`);
    }

    return duration;
}

// --------------------------------------------------
// SAFE FFMPEG PROCESS
// --------------------------------------------------

function runFFmpeg(args, timeout = MAX_SCENE_TIME * 1000) {

    return new Promise((resolve, reject) => {

        const ff = spawn('ffmpeg', args, {
            stdio: ['pipe', 'ignore', 'pipe']
        });

        let stderr = '';
        let settled = false;

        const timer = setTimeout(() => {
            if (!settled) {
                ff.kill('SIGTERM');

                setTimeout(() => {
                    if (!settled) ff.kill('SIGKILL');
                }, 3000);
            }
        }, timeout);

        ff.stderr.on('data', data => {
            stderr = (stderr + data.toString()).slice(-12000);
        });

        ff.once('error', error => {
            if (settled) return;

            settled = true;
            clearTimeout(timer);
            reject(error);
        });

        ff.once('close', (code, signal) => {
            if (settled) return;

            settled = true;
            clearTimeout(timer);

            if (code === 0) {
                resolve();
            } else {
                reject(new Error(
                    `FFmpeg failed: code=${code}, signal=${signal}\n${stderr}`
                ));
            }
        });

    });
}

// --------------------------------------------------
// SCENE RENDERER
// --------------------------------------------------

async function renderScene(browser, base, i, sc, html) {

    const started = Date.now();

    log(`Scene ${i}: starting (${html})`);

    const audio = path.resolve(sc.audio);

    const audioDuration = probe(audio);

    const D = audioDuration + LEAD + TAIL;
    const frames = Math.ceil(D * FPS);

    const output = path.join(TMP, `s${i}.mp4`);

    const page = await browser.newPage();

    let ff = null;
    let ffDone = null;
    let completed = false;

    const cleanup = async () => {
        if (ff && !ff.killed) {
            try {
                ff.kill('SIGTERM');
            } catch (_) {}
        }

        if (!page.isClosed()) {
            await page.close().catch(() => {});
        }
    };

    try {

        await page.setViewport({
            width: W,
            height: H,
            deviceScaleFactor: 1
        });

        page.on('pageerror', error => {
            log(`Scene ${i} JavaScript error: ${error.message}`);
        });

        page.on('console', message => {
            if (message.type() === 'error') {
                log(`Scene ${i} browser: ${message.text()}`);
            }
        });

        let words = Array.isArray(sc.words) && sc.words.length
            ? sc.words.map(x => ({
                w: x.w,
                s: x.s + LEAD,
                e: x.e + LEAD
            }))
            : null;

        if (!words) {

            const parts = String(sc.say || '')
                .split(/\s+/)
                .filter(Boolean);

            const span = audioDuration;

            words = parts.map((w, k) => ({
                w,
                s: LEAD + (span * k) / Math.max(parts.length, 1),
                e: LEAD + (span * (k + 1)) /
                    Math.max(parts.length, 1)
            }));
        }

        await page.evaluateOnNewDocument(
            (d, narration, wordData) => {
                window.__duration = d;
                window.__narration = narration;
                window.__words = wordData;
            },
            D,
            sc.say,
            words
        );

        await page.goto(`${base}/${html}`, {
            waitUntil: 'load',
            timeout: 60000
        });

        await page.waitForFunction(
            'typeof window.__seek === "function"',
            { timeout: 30000 }
        );

        await page.evaluate('document.fonts.ready');

        const args = [
            '-y',
            '-hide_banner',
            '-loglevel', 'error',

            '-f', 'image2pipe',
            '-framerate', String(FPS),
            '-c:v', 'mjpeg',
            '-i', '-',

            '-i', audio,

            '-filter_complex',
            `[1:a]adelay=${Math.round(LEAD * 1000)}|${Math.round(LEAD * 1000)},apad[a]`,

            '-map', '0:v',
            '-map', '[a]',

            '-t', D.toFixed(3),

            '-c:v', 'libx264',
            '-preset', 'veryfast',
            '-threads', String(THREADS),
            '-crf', '20',
            '-pix_fmt', 'yuv420p',

            '-r', String(FPS),

            '-c:a', 'aac',
            '-ar', '44100',
            '-ac', '2',

            '-movflags', '+faststart',

            output
        ];

        ff = spawn('ffmpeg', args, {
            stdio: ['pipe', 'ignore', 'pipe']
        });

        let stderr = '';

        ff.stderr.on('data', data => {
            stderr = (stderr + data.toString()).slice(-12000);
        });

        ffDone = new Promise((resolve, reject) => {

            ff.once('error', reject);

            ff.once('close', (code, signal) => {

                if (code === 0) {
                    resolve();
                } else {
                    reject(new Error(
                        `FFmpeg scene ${i}: code=${code}, signal=${signal}\n${stderr}`
                    ));
                }

            });

        });

        ff.stdin.on('error', error => {
            if (error.code !== 'EPIPE') {
                log(`Scene ${i} stdin: ${error.message}`);
            }
        });

        const loopStart = Date.now();

        for (let f = 0; f < frames; f++) {

            if (f === 16 && html !== 'fallback.html') {

                const projected =
                    ((Date.now() - loopStart) / 16) *
                    frames / 1000;

                log(`Scene ${i}: projected ${projected.toFixed(0)}s`);

                if (projected > BUDGET) {
                    throw new Error(
                        `Rendering too slow: ${projected.toFixed(0)}s`
                    );
                }
            }

            if (
                (Date.now() - started) >
                MAX_SCENE_TIME * 1000
            ) {
                throw new Error('Scene rendering timeout');
            }

            if (f % 120 === 0) {
                log(`Scene ${i}: frame ${f}/${frames}`);
            }

            await page.evaluate(
                t => window.__seek(t),
                f / FPS
            );

            await page.evaluate(() =>
                new Promise(resolve => {
                    requestAnimationFrame(() => {
                        requestAnimationFrame(resolve);
                    });
                })
            );

            const buffer = await page.screenshot({
                type: 'jpeg',
                quality: 90
            });

            if (!ff.stdin.write(buffer)) {
                await new Promise((resolve, reject) => {

                    const onDrain = () => {
                        cleanupListeners();
                        resolve();
                    };

                    const onError = error => {
                        cleanupListeners();
                        reject(error);
                    };

                    const cleanupListeners = () => {
                        ff.stdin.removeListener('drain', onDrain);
                        ff.stdin.removeListener('error', onError);
                    };

                    ff.stdin.once('drain', onDrain);
                    ff.stdin.once('error', onError);

                });
            }

        }

        ff.stdin.end();

        await ffDone;

        if (!fs.existsSync(output)) {
            throw new Error('FFmpeg output missing');
        }

        if (fs.statSync(output).size < 1000) {
            throw new Error('FFmpeg output is empty or incomplete');
        }

        completed = true;

        log(
            `Scene ${i} completed: ${frames} frames, ` +
            `${((Date.now() - started) / 1000).toFixed(1)}s`
        );

        return output;

    } finally {

        if (!completed && ff && !ff.killed) {
            ff.kill('SIGTERM');
        }

        await cleanup();

    }
}

// --------------------------------------------------
// VIDEO VALIDATION
// --------------------------------------------------

function validateVideo(file) {

    if (!fs.existsSync(file)) {
        throw new Error(`Video missing: ${file}`);
    }

    const size = fs.statSync(file).size;

    if (size < 1000) {
        throw new Error(`Video too small: ${file}`);
    }

    probe(file);

    return true;
}

// --------------------------------------------------
// MAIN ENGINE
// --------------------------------------------------

(async () => {

    let srv;
    let browser;

    try {

        log('EXTIRO VIDEO ENGINE STARTED');

        if (!cfg.scenes || !cfg.scenes.length) {
            throw new Error('No scenes found in video.json');
        }

        srv = await serve();

        const base =
            `http://127.0.0.1:${srv.address().port}`;

        browser = await puppeteer.launch({

            headless: true,

            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--font-render-hinting=none',
                '--use-angle=swiftshader',
                '--use-gl=angle',
                '--enable-unsafe-swiftshader',
                '--ignore-gpu-blocklist',
                '--enable-webgl',
                '--disable-dev-shm-usage'
            ]

        });

        const list = [];

        // Sequential rendering: lower RAM usage.

        for (let i = 0; i < cfg.scenes.length; i++) {

            const sc = cfg.scenes[i];

            let result;

            try {

                result = await renderScene(
                    browser,
                    base,
                    i,
                    sc,
                    sc.html
                );

            } catch (error) {

                log(
                    `Scene ${i} failed: ${String(error).slice(0, 1000)}`
                );

                if (sc.html === 'fallback.html') {
                    throw error;
                }

                log(`Scene ${i}: starting fallback`);

                result = await renderScene(
                    browser,
                    base,
                    i,
                    sc,
                    'fallback.html'
                );

            }

            validateVideo(result);

            list.push(result);

            log(
                `Scene ${i + 1}/${cfg.scenes.length} completed`
            );

        }

        await browser.close();
        browser = null;

        if (srv) {
            await new Promise(resolve => srv.close(resolve));
            srv = null;
        }

        // --------------------------------------------------
        // CONCATENATE ALL SCENES
        // --------------------------------------------------

        log('Merging scenes...');

        const listFile = path.join(TMP, 'list.txt');

        fs.writeFileSync(
            listFile,
            list.map(file =>
                `file '${file.replace(/'/g, "'\\''")}'`
            ).join('\n')
        );

        const finalOutput = path.join(OUT, 'video.mp4');

        await new Promise((resolve, reject) => {

            const ff = spawn('ffmpeg', [
                '-y',
                '-hide_banner',
                '-loglevel', 'error',

                '-f', 'concat',
                '-safe', '0',
                '-i', listFile,

                '-c', 'copy',
                '-movflags', '+faststart',

                finalOutput

            ], {
                stdio: ['ignore', 'ignore', 'pipe']
            });

            let errorOutput = '';

            ff.stderr.on('data', data => {
                errorOutput += data.toString();
            });

            ff.once('error', reject);

            ff.once('close', code => {

                if (code === 0) {
                    resolve();
                } else {
                    reject(new Error(
                        `Merge failed: ${code}\n${errorOutput}`
                    ));
                }

            });

        });

        validateVideo(finalOutput);

        log('================================');
        log('VIDEO GENERATION SUCCESSFUL');
        log(`OUTPUT: ${finalOutput}`);
        log('================================');

    } finally {

        if (browser) {
            await browser.close().catch(() => {});
        }

        if (srv) {
            await new Promise(resolve => srv.close(resolve));
        }

    }

})().catch(error => {

    console.error('[EXTIRO FATAL ERROR]', error);

    process.exitCode = 1;

});