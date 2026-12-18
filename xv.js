// Extiro Video helpers: har scene t (second) ke hisaab se poora frame banata hai (deterministic)
(function () {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    linear: (k) => k,
    in: (k) => k * k * k,
    out: (k) => 1 - Math.pow(1 - k, 3),
    inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    back: (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
    elastic: (k) => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin(((k * 10 - 0.75) * (2 * Math.PI)) / 3) + 1),
    expo: (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)),
  };
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const tw = (t, a, b, from, to, ease = 'inOut') => lerp(from, to, (E[ease] || E.inOut)(prog(t, a, b)));
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function noise(x, seed = 1) {
    const h = (n) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v); };
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return lerp(h(i), h(i + 1), u) * 2 - 1;
  }
  // scene ke shuru/ant me fade
  const fade = (t, D, inD = 0.4, outD = 0.4) => Math.min(prog(t, 0, inD), 1 - prog(t, D - outD, D));
  // narration ke shabd: window.__words (asli time) se; [{word, i, a (0..1 aaya), on, s, e, active}]
  function words(text, t, start, end) {
    const real = window.__words;
    if (real && real.length) {
      return real.map((x, i) => ({ word: x.w, i, s: x.s, e: x.e, a: E.out(prog(t, x.s, x.s + 0.18)), on: t >= x.s, active: t >= x.s && t < x.e }));
    }
    const w = String(text).split(/\s+/).filter(Boolean);
    return w.map((word, i) => {
      const a = start + ((end - start) * i) / w.length;
      const b = a + Math.max(0.18, (end - start) / w.length);
      return { word, i, s: a, e: b, a: E.out(prog(t, a, b)), on: t >= a, active: t >= a && t < b };
    });
  }
  // abhi kaun sa shabd bola ja raha hai (-1 = abhi shuru nahi)
  function current(t) {
    const real = window.__words || [];
    let k = -1;
    for (let i = 0; i < real.length; i++) if (t >= real[i].s) k = i;
    return k;
  }
  // dheemi camera move (zoom + pan)
  function camera(t, D, o = {}) {
    const k = E.inOut(prog(t, 0, D));
    const z = lerp((o.zoom || [1, 1.08])[0], (o.zoom || [1, 1.08])[1], k);
    const x = lerp((o.x || [0, -20])[0], (o.x || [0, -20])[1], k);
    const y = lerp((o.y || [0, 8])[0], (o.y || [0, 8])[1], k);
    return `translate(${x}px,${y}px) scale(${z})`;
  }
  function vignette(ctx, w, h, s = 0.55) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${s})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function grain(ctx, w, h, t, amount = 0.06) {
    const r = rng(Math.floor(t * 24) + 7);
    ctx.save(); ctx.globalAlpha = amount; ctx.fillStyle = '#fff';
    for (let i = 0; i < 700; i++) ctx.fillRect(r() * w, r() * h, 1.4, 1.4);
    ctx.restore();
  }
  window.XV = { clamp, lerp, E, prog, tw, rng, noise, fade, words, current, camera, vignette, grain, W: 1280, H: 720 };
})();
