// Extiro Motion Kit: AI sirf JSON deta hai (kaun si cheez, kahan, kaise chale); drawing yahan hoti hai, isliye kabhi fail nahi hoti.
(function () {
  const { E, prog, clamp, lerp, rng, noise } = XV;
  const TAU = Math.PI * 2, W = 1280, H = 720;
  const hsl = (h, s, l, a = 1) => `hsla(${h % 360},${s}%,${l}%,${a})`;
  const ICON_LIST = ['robot', 'phone', 'rocket', 'coin', 'chart', 'globe', 'bulb', 'house', 'person', 'tree', 'cloud', 'sun', 'star', 'gear', 'heart', 'shield', 'wifi', 'clock', 'book', 'laptop', 'check', 'play', 'car'];
  const BG_LIST = ['aurora', 'space', 'city', 'sunrise', 'tech', 'ocean', 'forest'];
  const ENTER = ['pop', 'slide-left', 'slide-right', 'drop', 'rise', 'grow', 'fade'];
  const MOTION = ['float', 'bob', 'spin', 'orbit', 'pulse', 'walk', 'shake', 'none'];
  const PART = ['stars', 'bubbles', 'sparks', 'rain', 'snow', 'coins', 'none'];

  function rr(x, y, w, h, r) { x.beginPath(); x.moveTo(-w / 2 + r, y - h / 2); x.arcTo(w / 2, y - h / 2, w / 2, y + h / 2, r); x.arcTo(w / 2, y + h / 2, -w / 2, y + h / 2, r); x.arcTo(-w / 2, y + h / 2, -w / 2, y - h / 2, r); x.arcTo(-w / 2, y - h / 2, w / 2, y - h / 2, r); x.closePath(); }
  function glow(x, h, s) { x.shadowColor = hsl(h, 95, 65, .9); x.shadowBlur = s * .08; }
  const fillG = (x, h, s, l1 = 62, l2 = 38) => { const g = x.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, hsl(h, 85, l1)); g.addColorStop(1, hsl(h + 25, 80, l2)); return g; };

  // har icon (0,0) par, s = height px, h = hue, t = second
  const I = {
    robot(x, s, h, t) { glow(x, h, s); x.fillStyle = fillG(x, h, s); rr(x, -s * .02, s * .62, s * .5, s * .1); x.fill(); rr(x, s * .3, s * .46, s * .38, s * .06); x.fill(); x.shadowBlur = 0;
      x.fillStyle = '#04121c'; for (const d of [-1, 1]) { x.beginPath(); x.arc(d * s * .13, -s * .04, s * .06 * (Math.sin(t * 2.3) > .96 ? .2 : 1), 0, TAU); x.fill(); }
      x.strokeStyle = hsl(h, 90, 75); x.lineWidth = s * .035; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -s * .27); x.lineTo(0, -s * .4); x.stroke(); x.fillStyle = hsl(h + 140, 95, 65); x.beginPath(); x.arc(0, -s * .43, s * .04 + Math.abs(Math.sin(t * 3)) * s * .015, 0, TAU); x.fill();
      x.beginPath(); x.moveTo(-s * .26, s * .22); x.lineTo(-s * .4, s * (.3 + Math.sin(t * 4) * .05)); x.moveTo(s * .26, s * .22); x.lineTo(s * .4, s * (.3 - Math.sin(t * 4) * .05)); x.stroke(); x.beginPath(); x.moveTo(-s * .8 * .13, s * .55); x.lineTo(-s * .8 * .13, s * .64); x.moveTo(s * .8 * .13, s * .55); x.lineTo(s * .8 * .13, s * .64); x.stroke(); },
    phone(x, s, h, t) { glow(x, h, s); x.fillStyle = '#0d1424'; x.strokeStyle = hsl(h, 90, 65); x.lineWidth = s * .03; rr(x, 0, s * .42, s * .8, s * .07); x.fill(); x.stroke(); x.shadowBlur = 0;
      x.fillStyle = hsl(h, 80, 55, .9); rr(x, -s * .02, s * .34, s * .62, s * .04); x.fill(); for (let i = 0; i < 4; i++) { const w = s * (.16 + .12 * Math.abs(Math.sin(t + i))); x.fillStyle = hsl(h + 40 * i, 80, 70, .85); rr(x, -s * .17 + w / 2 - s * .0, 0, 0, 0); x.fillRect(-s * .15, -s * .22 + i * s * .12, w, s * .05); }
      x.fillStyle = hsl(h + 150, 90, 60); x.beginPath(); x.arc(0, s * .33, s * .035, 0, TAU); x.fill(); },
    rocket(x, s, h, t) { const f = 1 + Math.sin(t * 20) * .2; x.fillStyle = hsl(30 + Math.sin(t * 12) * 15, 100, 60, .9); x.beginPath(); x.moveTo(-s * .1, s * .3); x.quadraticCurveTo(0, s * (.65 * f), s * .1, s * .3); x.fill();
      glow(x, h, s); x.fillStyle = fillG(x, h, s, 80, 50); x.beginPath(); x.moveTo(0, -s * .5); x.quadraticCurveTo(s * .22, -s * .1, s * .14, s * .32); x.lineTo(-s * .14, s * .32); x.quadraticCurveTo(-s * .22, -s * .1, 0, -s * .5); x.fill(); x.shadowBlur = 0;
      x.fillStyle = hsl(h + 180, 90, 60); x.beginPath(); x.moveTo(-s * .14, s * .1); x.lineTo(-s * .3, s * .35); x.lineTo(-s * .14, s * .3); x.fill(); x.beginPath(); x.moveTo(s * .14, s * .1); x.lineTo(s * .3, s * .35); x.lineTo(s * .14, s * .3); x.fill(); x.fillStyle = '#d6f6ff'; x.beginPath(); x.arc(0, -s * .12, s * .07, 0, TAU); x.fill(); },
    coin(x, s, h, t) { const w = Math.abs(Math.cos(t * 2.2)) * .85 + .15; x.save(); x.scale(w, 1); glow(x, 45, s); x.fillStyle = hsl(46, 95, 58); x.beginPath(); x.arc(0, 0, s * .36, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = hsl(40, 90, 38); x.lineWidth = s * .04; x.beginPath(); x.arc(0, 0, s * .29, 0, TAU); x.stroke(); x.fillStyle = hsl(40, 90, 35); x.font = `700 ${s * .38}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('₹', 0, s * .02); x.restore(); },
    chart(x, s, h, t) { x.fillStyle = 'rgba(255,255,255,.08)'; rr(x, 0, s * .8, s * .62, s * .06); x.fill(); for (let i = 0; i < 5; i++) { const v = .25 + .6 * (.5 + .5 * Math.sin(t * 1.4 + i * 1.1)); x.fillStyle = hsl(h + i * 22, 85, 60); const bh = s * .5 * v; x.fillRect(-s * .32 + i * s * .14, s * .26 - bh, s * .1, bh); }
      x.strokeStyle = '#fff'; x.lineWidth = s * .025; x.beginPath(); for (let i = 0; i < 5; i++) { const v = .25 + .6 * (.5 + .5 * Math.sin(t * 1.4 + i * 1.1)); const px = -s * .27 + i * s * .14, py = s * .26 - s * .5 * v - s * .06; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); },
    globe(x, s, h, t) { glow(x, h, s); const g = x.createRadialGradient(-s * .1, -s * .1, s * .05, 0, 0, s * .42); g.addColorStop(0, hsl(h, 80, 62)); g.addColorStop(1, hsl(h + 20, 85, 28)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * .4, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = s * .02;
      for (let i = 0; i < 3; i++) { const k = Math.cos(t * .8 + i * 1.05); x.beginPath(); x.ellipse(0, 0, Math.abs(k) * s * .4, s * .4, 0, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(-s * .4, 0); x.lineTo(s * .4, 0); x.stroke(); x.beginPath(); x.ellipse(0, 0, s * .4, s * .17, 0, 0, TAU); x.stroke(); },
    bulb(x, s, h, t) { const p = .6 + .4 * Math.sin(t * 3); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * .5; x.strokeStyle = hsl(50, 100, 70, .5 * p); x.lineWidth = s * .03; x.beginPath(); x.moveTo(Math.cos(a) * s * .36, -s * .08 + Math.sin(a) * s * .36); x.lineTo(Math.cos(a) * s * .5, -s * .08 + Math.sin(a) * s * .5); x.stroke(); }
      x.shadowColor = hsl(50, 100, 60); x.shadowBlur = s * .25 * p; x.fillStyle = hsl(50, 100, 66); x.beginPath(); x.arc(0, -s * .08, s * .27, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#9aa4b6'; rr(x, s * .3, s * .22, s * .2, s * .05); x.fill(); rr(x, s * .38, s * .18, s * .14, s * .05); x.fill(); },
    house(x, s, h, t) { glow(x, h, s); x.fillStyle = hsl(h + 20, 55, 58); x.fillRect(-s * .3, -s * .05, s * .6, s * .42); x.fillStyle = hsl(h + 200, 70, 50); x.beginPath(); x.moveTo(-s * .38, -s * .05); x.lineTo(0, -s * .42); x.lineTo(s * .38, -s * .05); x.fill(); x.shadowBlur = 0; x.fillStyle = '#2b1d12'; x.fillRect(-s * .06, s * .17, s * .12, s * .2); x.fillStyle = hsl(52, 100, 70, .6 + .4 * Math.sin(t * 2)); x.fillRect(-s * .22, s * .02, s * .1, s * .1); x.fillRect(s * .12, s * .02, s * .1, s * .1); },
    person(x, s, h, t) { x.fillStyle = hsl(h, 70, 55); x.beginPath(); x.moveTo(-s * .26, s * .4); x.quadraticCurveTo(-s * .28, s * .02, 0, s * .0); x.quadraticCurveTo(s * .28, s * .02, s * .26, s * .4); x.fill(); x.fillStyle = hsl(28, 60, 72); x.beginPath(); x.arc(0, -s * .2, s * .17, 0, TAU); x.fill(); x.fillStyle = '#1b1b2a'; for (const d of [-1, 1]) { x.beginPath(); x.arc(d * s * .06, -s * .21, s * .018, 0, TAU); x.fill(); } x.strokeStyle = '#1b1b2a'; x.lineWidth = s * .015; x.beginPath(); x.arc(0, -s * .17, s * .06, .2, Math.PI - .2); x.stroke(); },
    tree(x, s, h, t) { x.fillStyle = '#5a3b22'; x.fillRect(-s * .05, s * .05, s * .1, s * .4); const sw = Math.sin(t * 1.2) * s * .015; for (const [dx, dy, r] of [[0, -.12, .26], [-.16, .08, .2], [.16, .08, .2]]) { x.fillStyle = hsl(120 + dy * 40, 55, 36 + dx * 20); x.beginPath(); x.arc(dx * s + sw, dy * s, r * s, 0, TAU); x.fill(); } },
    cloud(x, s, h, t) { x.fillStyle = 'rgba(255,255,255,.92)'; glow(x, h, s); for (const [dx, dy, r] of [[-.18, .05, .17], [0, -.06, .22], [.2, .04, .18], [.02, .09, .18]]) { x.beginPath(); x.arc(dx * s, dy * s, r * s, 0, TAU); x.fill(); } x.shadowBlur = 0; },
    sun(x, s, h, t) { x.strokeStyle = hsl(46, 100, 62); x.lineWidth = s * .04; x.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * .4, r1 = s * .3, r2 = s * (.4 + .04 * Math.sin(t * 3 + i)); x.beginPath(); x.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); x.stroke(); } x.shadowColor = hsl(46, 100, 60); x.shadowBlur = s * .3; x.fillStyle = hsl(46, 100, 60); x.beginPath(); x.arc(0, 0, s * .24, 0, TAU); x.fill(); x.shadowBlur = 0; },
    star(x, s, h, t) { glow(x, h, s); x.fillStyle = hsl(48, 100, 62); x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s * .18 : s * .42; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.shadowBlur = 0; },
    gear(x, s, h, t) { glow(x, h, s); x.save(); x.rotate(t * .9); x.fillStyle = fillG(x, h, s, 70, 40); x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? s * .33 : s * .44; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.shadowBlur = 0; x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(0, 0, s * .13, 0, TAU); x.fill(); x.restore(); },
    heart(x, s, h, t) { const k = 1 + Math.sin(t * 5) * .06; x.save(); x.scale(k, k); x.shadowColor = hsl(350, 100, 60); x.shadowBlur = s * .2; x.fillStyle = hsl(350, 90, 58); x.beginPath(); x.moveTo(0, s * .38); x.bezierCurveTo(-s * .62, -s * .05, -s * .28, -s * .5, 0, -s * .18); x.bezierCurveTo(s * .28, -s * .5, s * .62, -s * .05, 0, s * .38); x.fill(); x.restore(); x.shadowBlur = 0; },
    shield(x, s, h, t) { glow(x, h, s); x.fillStyle = fillG(x, h, s, 65, 35); x.beginPath(); x.moveTo(0, -s * .45); x.lineTo(s * .36, -s * .3); x.quadraticCurveTo(s * .36, s * .25, 0, s * .46); x.quadraticCurveTo(-s * .36, s * .25, -s * .36, -s * .3); x.closePath(); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = s * .06; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-s * .15, 0); x.lineTo(-s * .03, s * .13); x.lineTo(s * .19, -s * .13); x.stroke(); },
    wifi(x, s, h, t) { x.lineCap = 'round'; x.lineWidth = s * .07; for (let i = 0; i < 3; i++) { x.strokeStyle = hsl(h, 90, 68, .35 + .65 * (Math.sin(t * 3 - i * .9) > 0 ? 1 : .25)); x.beginPath(); x.arc(0, s * .25, s * (.2 + i * .17), -Math.PI * .8, -Math.PI * .2); x.stroke(); } x.fillStyle = hsl(h, 90, 68); x.beginPath(); x.arc(0, s * .25, s * .05, 0, TAU); x.fill(); },
    clock(x, s, h, t) { glow(x, h, s); x.fillStyle = '#10182b'; x.strokeStyle = hsl(h, 90, 68); x.lineWidth = s * .04; x.beginPath(); x.arc(0, 0, s * .4, 0, TAU); x.fill(); x.stroke(); x.shadowBlur = 0; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = s * .035; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t * 3 - 1.57) * s * .3, Math.sin(t * 3 - 1.57) * s * .3); x.stroke(); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(t * .25 - 1.57) * s * .2, Math.sin(t * .25 - 1.57) * s * .2); x.stroke(); },
    book(x, s, h, t) { const f = Math.sin(t * 1.5) * .04; x.fillStyle = hsl(h, 70, 52); rr(x, 0, s * .8, s * .55, s * .04); x.fill(); x.fillStyle = '#f5f0e0'; x.beginPath(); x.moveTo(0, -s * .22); x.lineTo(-s * .36, -s * .2 - s * f); x.lineTo(-s * .36, s * .22); x.lineTo(0, s * .24); x.fill(); x.beginPath(); x.moveTo(0, -s * .22); x.lineTo(s * .36, -s * .2 + s * f); x.lineTo(s * .36, s * .22); x.lineTo(0, s * .24); x.fill(); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = s * .015; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(-s * .3, -s * .1 + i * s * .08); x.lineTo(-s * .06, -s * .1 + i * s * .08); x.moveTo(s * .06, -s * .1 + i * s * .08); x.lineTo(s * .3, -s * .1 + i * s * .08); x.stroke(); } },
    laptop(x, s, h, t) { glow(x, h, s); x.fillStyle = '#0d1424'; x.strokeStyle = hsl(h, 80, 62); x.lineWidth = s * .03; rr(x, -s * .06, s * .7, s * .46, s * .03); x.fill(); x.stroke(); x.shadowBlur = 0; for (let i = 0; i < 5; i++) { x.fillStyle = hsl(h + i * 35, 85, 68, .9); const w = s * (.15 + .35 * Math.abs(Math.sin(t * 1.3 + i))); x.fillRect(-s * .28, -s * .24 + i * s * .08, w, s * .035); } x.fillStyle = '#a9b3c6'; rr(x, s * .24, s * .9, s * .06, s * .02); x.fill(); },
    check(x, s, h, t) { const k = E.out(clamp((t % 3) / .6)); x.shadowColor = hsl(140, 90, 55); x.shadowBlur = s * .15; x.fillStyle = hsl(140, 70, 45); x.beginPath(); x.arc(0, 0, s * .4, 0, TAU); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = s * .08; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-s * .17, 0); x.lineTo(-s * .04, s * .13 * k); x.lineTo(s * .2 * k, -s * .14 * k); x.stroke(); },
    play(x, s, h, t) { const k = 1 + Math.sin(t * 3) * .05; x.save(); x.scale(k, k); glow(x, h, s); x.fillStyle = hsl(h, 85, 58); x.beginPath(); x.arc(0, 0, s * .4, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-s * .12, -s * .2); x.lineTo(s * .24, 0); x.lineTo(-s * .12, s * .2); x.fill(); x.restore(); },
    car(x, s, h, t) { glow(x, h, s); x.fillStyle = fillG(x, h, s, 62, 36); x.beginPath(); x.moveTo(-s * .45, s * .1); x.lineTo(-s * .4, -s * .05); x.lineTo(-s * .18, -s * .1); x.lineTo(-s * .06, -s * .28); x.lineTo(s * .22, -s * .28); x.lineTo(s * .34, -s * .08); x.lineTo(s * .46, -s * .02); x.lineTo(s * .46, s * .12); x.closePath(); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(210,240,255,.85)'; x.fillRect(-s * .02, -s * .24, s * .22, s * .12);
      for (const d of [-.26, .27]) { x.save(); x.translate(d * s, s * .13); x.fillStyle = '#111'; x.beginPath(); x.arc(0, 0, s * .11, 0, TAU); x.fill(); x.rotate(t * 8); x.strokeStyle = '#999'; x.lineWidth = s * .02; x.beginPath(); x.moveTo(-s * .08, 0); x.lineTo(s * .08, 0); x.moveTo(0, -s * .08); x.lineTo(0, s * .08); x.stroke(); x.restore(); } },
  };

  // ---------- background ----------
  function bg(x, kind, hue, t, D) {
    const R = rng(hue + 3); const draw = {
      aurora() { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#050a1c'); g.addColorStop(1, '#0a1630'); x.fillStyle = g; x.fillRect(0, 0, W, H); for (let b = 0; b < 3; b++) { x.beginPath(); x.moveTo(0, 0); for (let px = 0; px <= W; px += 20) x.lineTo(px, 150 + b * 55 + Math.sin(px / 180 + t * (.5 + b * .2) + b) * 55 + noise(px / 260 + t * .2, b + 1) * 40); x.lineTo(W, 0); x.closePath(); const gg = x.createLinearGradient(0, 80, 0, 330); gg.addColorStop(0, hsl(hue + b * 55, 85, 55, .0)); gg.addColorStop(.6, hsl(hue + b * 55, 85, 55, .30)); gg.addColorStop(1, hsl(hue + b * 55, 85, 55, 0)); x.fillStyle = gg; x.fill(); } stars(x, R, t, 60, 0, 0.6); },
      space() { const g = x.createRadialGradient(W * .7, H * .3, 60, W / 2, H / 2, W); g.addColorStop(0, hsl(hue + 40, 60, 16)); g.addColorStop(1, '#02030a'); x.fillStyle = g; x.fillRect(0, 0, W, H); for (let n = 0; n < 3; n++) { const nb = x.createRadialGradient(W * (.2 + n * .3), H * (.3 + n % 2 * .35), 10, W * (.2 + n * .3), H * (.3 + n % 2 * .35), 300); nb.addColorStop(0, hsl(hue + n * 60, 80, 45, .22)); nb.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = nb; x.fillRect(0, 0, W, H); } stars(x, R, t, 120, 0, 1); x.save(); x.translate(W * .82, H * .72); x.fillStyle = hsl(hue + 20, 55, 38); x.beginPath(); x.arc(0, 0, 90, 0, TAU); x.fill(); x.strokeStyle = hsl(hue + 40, 60, 70, .5); x.lineWidth = 5; x.beginPath(); x.ellipse(0, 0, 150, 34, -.4, 0, TAU); x.stroke(); x.restore(); },
      city() { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hsl(hue + 220, 55, 10)); g.addColorStop(1, hsl(hue + 270, 45, 22)); x.fillStyle = g; x.fillRect(0, 0, W, H); stars(x, R, t, 40, 0, .5); x.fillStyle = hsl(50, 40, 90); x.beginPath(); x.arc(W * .8, 110, 44, 0, TAU); x.fill(); for (let l = 0; l < 2; l++) { const rb = rng(hue + l * 9); let px = -((t * (8 + l * 14)) % 120); while (px < W + 120) { const bw = 70 + rb() * 70, bh = 120 + rb() * (200 + l * 80); x.fillStyle = hsl(hue + 230, 35, 9 + l * 6); x.fillRect(px, H - bh - l * 30, bw, bh + l * 30); for (let wy = H - bh + 14; wy < H - 20; wy += 26) for (let wx = px + 10; wx < px + bw - 12; wx += 20) if (rb() > .55) { x.fillStyle = hsl(48, 90, 65, .5 + .4 * Math.sin(t * 2 + wx)); x.fillRect(wx, wy - l * 30, 8, 12); } px += bw + 6; } } },
      sunrise() { const k = E.out(prog(t, 0, Math.max(3, D * .8))); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hsl(hue + 215, 65, 28 + k * 25)); g.addColorStop(.7, hsl(20 + k * 15, 90, 55 + k * 10)); g.addColorStop(1, hsl(15, 85, 60)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = hsl(46, 100, 70, .95); x.beginPath(); x.arc(W * .5, H * (.78 - k * .38), 70 + k * 12, 0, TAU); x.fill(); for (let l = 0; l < 3; l++) { x.fillStyle = hsl(hue + 120, 35, 16 - l * 3); x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 20) x.lineTo(px, H - 120 + l * 35 + Math.sin(px / (190 + l * 70) + l * 2) * (40 - l * 8)); x.lineTo(W, H); x.fill(); } },
      tech() { x.fillStyle = '#050b1a'; x.fillRect(0, 0, W, H); const gg = x.createRadialGradient(W / 2, H * .55, 20, W / 2, H * .55, 700); gg.addColorStop(0, hsl(hue, 70, 22, .55)); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(0, 0, W, H); x.strokeStyle = hsl(hue, 90, 60, .22); x.lineWidth = 1; for (let i = -10; i <= 10; i++) { x.beginPath(); x.moveTo(W / 2 + i * 40, H * .45); x.lineTo(W / 2 + i * 190, H); x.stroke(); } for (let j = 0; j < 9; j++) { const yy = H * .45 + (Math.pow((j + (t * .6 % 1)) / 9, 2)) * H * .55; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke(); } const nr = rng(hue); for (let n = 0; n < 14; n++) { const px = nr() * W, py = nr() * H * .5 + noise(t * .4 + n) * 20; x.fillStyle = hsl(hue + 40, 95, 70, .7); x.beginPath(); x.arc(px, py, 3, 0, TAU); x.fill(); } },
      ocean() { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hsl(hue + 175, 70, 30)); g.addColorStop(1, hsl(hue + 200, 80, 10)); x.fillStyle = g; x.fillRect(0, 0, W, H); for (let l = 0; l < 4; l++) { x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 16) x.lineTo(px, 300 + l * 90 + Math.sin(px / (130 + l * 40) + t * (.6 + l * .2) + l) * (18 + l * 5)); x.lineTo(W, H); x.fillStyle = hsl(hue + 185, 70, 22 - l * 3, .45); x.fill(); } for (let b = 0; b < 25; b++) { const bx = (R() * W + noise(t + b) * 30), by = (H - ((t * (30 + b * 3) + b * 97) % (H + 40))); x.strokeStyle = 'rgba(210,245,255,.35)'; x.beginPath(); x.arc(bx, by, 3 + b % 6, 0, TAU); x.stroke(); } },
      forest() { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hsl(hue + 150, 60, 62)); g.addColorStop(1, hsl(hue + 90, 45, 70)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.save(); x.translate(W * .8, -40); for (let i = 0; i < 7; i++) { x.rotate(.12); const rg = x.createLinearGradient(0, 0, 0, 700); rg.addColorStop(0, 'rgba(255,255,200,.22)'); rg.addColorStop(1, 'rgba(255,255,200,0)'); x.fillStyle = rg; x.fillRect(-14, 0, 28, 700); } x.restore(); for (let l = 0; l < 3; l++) { const rb = rng(hue + l); x.fillStyle = hsl(hue + 100, 45, 22 - l * 5); x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 12) x.lineTo(px, H - 150 + l * 40 - Math.abs(Math.sin(px / (40 + l * 14) + rb())) * (60 - l * 10)); x.lineTo(W, H); x.fill(); } },
    };
    (draw[kind] || draw.aurora)();
  }
  function stars(x, R, t, n, y0, h) { const r = rng(5); for (let i = 0; i < n; i++) { const px = r() * W, py = y0 + r() * H * h, tw = .35 + .65 * Math.abs(Math.sin(t * (.8 + r() * 1.6) + i)); x.fillStyle = `rgba(255,255,255,${tw})`; x.beginPath(); x.arc(px, py, .6 + r() * 1.5, 0, TAU); x.fill(); } }
  function particles(x, kind, hue, t) {
    if (!kind || kind === 'none') return; const r = rng(77);
    for (let i = 0; i < 60; i++) { const a = r(), b = r(), sp = .15 + r() * .6; let px = a * W, py, ch = 0, col = 'rgba(255,255,255,.5)', rad = 1 + r() * 2.5;
      if (kind === 'rain') { py = (b * H + t * 700 * sp) % H; x.strokeStyle = 'rgba(170,210,255,.45)'; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 5, py + 20); x.stroke(); continue; }
      if (kind === 'snow') { py = (b * H + t * 70 * sp) % H; px += Math.sin(t + i) * 20; }
      else if (kind === 'bubbles') { py = H - ((b * H + t * 50 * sp * 2) % H); x.strokeStyle = 'rgba(220,245,255,.5)'; x.beginPath(); x.arc(px + Math.sin(t + i) * 14, py, 4 + i % 9, 0, TAU); x.stroke(); continue; }
      else if (kind === 'sparks') { py = H - ((b * H + t * 120 * sp) % H); col = hsl(hue + 30, 100, 70, .8); rad = 1.5 + i % 3; }
      else if (kind === 'coins') { py = (b * H + t * 140 * sp) % H; x.fillStyle = hsl(46, 95, 58, .85); x.save(); x.translate(px, py); x.scale(Math.abs(Math.cos(t * 3 + i)), 1); x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.fill(); x.restore(); continue; }
      else { py = b * H + Math.sin(t * sp + i) * 20; col = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(t * 2 + i))})`; }
      x.fillStyle = col; x.beginPath(); x.arc(px, py, rad, 0, TAU); x.fill(); }
  }

  // ---------- actors ----------
  function when(a, i, Wd, D) {
    const at = a.at; let w = null;
    if (typeof at === 'number' && Wd[at]) w = Wd[at];
    else if (typeof at === 'string' && at) { const q = at.toLowerCase(); w = Wd.find((z) => String(z.w).toLowerCase().includes(q)); }
    return w ? Math.max(.35, w.s - .1) : .5 + i * .5;
  }
  function enterXf(kind, p) {
    const e = E.out(p), b = E.back(p);
    switch (kind) {
      case 'slide-left': return { dx: -(1 - e) * W * .5, dy: 0, sc: 1, al: clamp(p * 3) };
      case 'slide-right': return { dx: (1 - e) * W * .5, dy: 0, sc: 1, al: clamp(p * 3) };
      case 'drop': { const q = p < 1 ? Math.abs(Math.cos(p * 5.2)) * (1 - p) : 0; return { dx: 0, dy: -q * H * .55, sc: 1, al: clamp(p * 4) }; }
      case 'rise': return { dx: 0, dy: (1 - e) * H * .3, sc: 1, al: clamp(p * 2) };
      case 'grow': return { dx: 0, dy: 0, sc: e, al: clamp(p * 2) };
      case 'fade': return { dx: 0, dy: 0, sc: 1, al: p };
      default: return { dx: 0, dy: 0, sc: Math.max(0, b), al: clamp(p * 4) };
    }
  }
  function motionXf(kind, t, i) {
    const ph = i * 1.7;
    switch (kind) {
      case 'float': return { dx: Math.sin(t * .8 + ph) * 10, dy: Math.sin(t * 1.5 + ph) * 14, r: Math.sin(t + ph) * .04, sc: 1 };
      case 'bob': return { dx: 0, dy: Math.abs(Math.sin(t * 3 + ph)) * -22, r: 0, sc: 1 };
      case 'spin': return { dx: 0, dy: 0, r: t * 1.4 + ph, sc: 1 };
      case 'orbit': return { dx: Math.cos(t * 1.1 + ph) * 55, dy: Math.sin(t * 1.1 + ph) * 38, r: 0, sc: 1 };
      case 'pulse': return { dx: 0, dy: 0, r: 0, sc: 1 + Math.sin(t * 3 + ph) * .07 };
      case 'walk': return { dx: Math.sin(t * .9 + ph) * 90, dy: Math.abs(Math.sin(t * 5 + ph)) * -9, r: Math.sin(t * 5 + ph) * .05, sc: 1 };
      case 'shake': return { dx: Math.sin(t * 40 + ph) * 4, dy: Math.cos(t * 37 + ph) * 3, r: 0, sc: 1 };
      default: return { dx: 0, dy: 0, r: 0, sc: 1 };
    }
  }

  function draw(x, kit, t) {
    const D = window.__duration || 6, Wd = window.__words || [], hue = Number.isFinite(kit.hue) ? kit.hue : 210;
    x.save(); const cz = 1 + .05 * prog(t, 0, D); x.translate(W / 2, H / 2); x.scale(cz, cz); x.translate(-W / 2 + Math.sin(t * .3) * 6, -H / 2); bg(x, kit.bg, hue, t, D); particles(x, kit.particles, hue, t); x.restore();
    const A = kit.actors || [], pos = [];
    A.forEach((a, i) => {
      const t0 = when(a, i, Wd, D), p = clamp((t - t0) / .7); if (p <= 0) { pos.push(null); return; }
      const en = enterXf(a.enter, p), mo = motionXf(a.motion, t - t0, i), s = H * (a.size || .28) * en.sc * mo.sc;
      const cx = W * (a.x == null ? .5 : a.x) + en.dx + mo.dx, cy = H * (a.y == null ? .5 : a.y) + en.dy + mo.dy; pos.push({ cx, cy, s, al: en.al });
      x.save(); x.translate(cx, cy); x.rotate(mo.r); x.globalAlpha = clamp(en.al) * XV.fade(t, D, .35, .35);
      x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 0; (I[a.icon] || I.star)(x, s, (a.hue == null ? hue + i * 38 : a.hue), t); x.restore();
      if (a.label && p > .6) { x.save(); x.globalAlpha = clamp((p - .6) * 3) * XV.fade(t, D); x.fillStyle = '#fff'; x.font = `700 ${Math.round(H * .042)}px 'Noto Sans','Noto Sans Devanagari',sans-serif`; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 10; x.fillText(String(a.label).slice(0, 24), cx, cy + s * .62); x.restore(); }
    });
    (kit.links || []).forEach(([i, j]) => { const a = pos[i], b = pos[j]; if (!a || !b) return; const k = Math.min(a.al, b.al); if (k < .5) return; x.save(); x.globalAlpha = .75 * XV.fade(t, D); x.strokeStyle = hsl(hue + 40, 90, 70); x.lineWidth = 3; x.setLineDash([12, 10]); x.lineDashOffset = -t * 40; x.beginPath(); x.moveTo(a.cx, a.cy); x.lineTo(b.cx, b.cy); x.stroke(); x.setLineDash([]); const f = (t * .6) % 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(lerp(a.cx, b.cx, f), lerp(a.cy, b.cy, f), 6, 0, TAU); x.fill(); x.restore(); });
    if (kit.title) { const p = E.out(prog(t, .15, .9)); x.save(); x.globalAlpha = p * XV.fade(t, D); x.translate(W / 2, H * .13 + (1 - p) * -30); x.scale(.9 + .1 * p, .9 + .1 * p); x.font = `800 ${Math.round(H * .085)}px 'Noto Sans','Noto Sans Devanagari',sans-serif`; x.textAlign = 'center'; x.shadowColor = hsl(hue + 20, 95, 60); x.shadowBlur = 28; x.fillStyle = '#fff'; x.fillText(String(kit.title).slice(0, 28), 0, 0); x.restore(); }
    XV.vignette(x, W, H, .5); XV.grain(x, W, H, t, .05);
  }

  function auto(text) {
    let h = 0; for (const ch of String(text || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const r = rng(h || 1), low = String(text || '').toLowerCase();
    const map = [['phone|mobile|app|ऐप', 'phone'], ['robot|ai|bot', 'robot'], ['paisa|money|coin|rupee|₹|kamai|earn', 'coin'], ['game|play|khel', 'play'], ['idea|soch|khayal|vichar', 'bulb'], ['world|duniya|global|internet', 'globe'], ['grow|badh|chart|data|number', 'chart'], ['ghar|home|house', 'house'], ['time|waqt|samay|second|minute|jaldi', 'clock'], ['safe|secure|suraksha', 'shield'], ['love|pyaar|dil', 'heart'], ['code|laptop|computer|coding', 'laptop'], ['seekh|learn|study|padh|book', 'book'], ['fast|rocket|launch|shuru', 'rocket'], ['log|user|insaan|aap|tum|friend|dost', 'person']];
    const icons = []; for (const [re, ic] of map) if (new RegExp(re).test(low) && !icons.includes(ic)) icons.push(ic);
    for (const ic of ['star', 'gear', 'check', 'wifi', 'cloud']) if (icons.length < 5) icons.push(ic);
    const enters = ENTER, motions = ['float', 'bob', 'pulse', 'orbit', 'spin', 'float'];
    return { bg: BG_LIST[h % BG_LIST.length], hue: h % 360, particles: PART[h % 5], actors: icons.slice(0, 6).map((ic, i) => ({ icon: ic, x: .15 + (i % 3) * .35 + r() * .06, y: i < 3 ? .42 : .74, size: i === 0 ? .34 : .24, enter: enters[(h + i) % enters.length], motion: motions[(h + i) % motions.length], at: i * 1 })), links: [[0, 1], [1, 2]] };
  }
  window.Kit = { draw, auto, ICON_LIST, BG_LIST, ENTER, MOTION, PART };
})();
