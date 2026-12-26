// "How do my eyes stay locked on the camera?" window.seek(t) paints frame t: a pure function of time.
// Type (fonts/pick.mjs, niche "talking-head"): Switzer display, Poppins UI. One accent: the yellow of the robot in the user's own slides.
const W = 1080, H = 1920, FPS = 30;
const CARD = { x: 64, y: 300, w: 952, h: 1280, r: 44 };                     // the footage: inset on all four sides, clear of the Reels bars
const INK = '#1D1C1A', PAPER = '#E4DDCE', SHEET = '#F1ECE1', ACC = '#D9A21C', CREAM = '#F3EEE3', MUTE = '#837B6C';
const BLUE = '#2F62B8', SKY = '#A9C4E2', RED = '#C4493A', TEAL = '#1F8A7A', GREEN = '#3F8A4E', VIO = '#5A48AE', GREY = '#A9A9B0', SKIN = '#B98058';
const g0 = document.getElementById('c').getContext('2d', { alpha: false }); let g = g0;
const D = await (await fetch('data.json')).json();
const DUR = D.N / FPS, S = {}; for (const [k, f] of D.segs) if (!(k in S)) S[k] = f / FPS;

// ---------- time ----------
const c01 = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const E = { lin: (t) => t, quadIn: (t) => t * t, quadOut: (t) => 1 - (1 - t) ** 2, cubicOut: (t) => 1 - (1 - t) ** 3, io: (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t, s = 1.70158) => t <= 0 ? 0 : 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2 };
const p = (t, t0, d, e = E.quadOut) => e(c01((t - t0) / d)), inn = (t, a, b) => t >= a && t < b;

// ---------- drawing ----------
function font(face, size, wt) { g.font = `${wt ?? (face === 'D' ? 800 : 600)} ${size}px ${face === 'D' ? 'Switzer' : 'Poppins'}`; g.letterSpacing = `${(-size * (face === 'D' ? .025 : .012)).toFixed(2)}px`; }
function txt(s, x, y, face, size, col = INK, al = 'left', wt) { font(face, size, wt); g.fillStyle = col; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); return g.measureText(s).width; }
function rr(x, y, w, h, r, fill, lw = 0, st = INK) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } }
function at(x, y, s, rot, fn, a = 1) { if (a <= 0 || s <= 0) return; g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); g.scale(s, s); fn(); g.restore(); }
function line(pts, col, lw, dash) { g.save(); g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; if (dash) { g.setLineDash(dash[0]); g.lineDashOffset = dash[1]; } g.stroke(); g.restore(); }
function shape(path, fill, lw = 6) { const q = new Path2D(path); g.fillStyle = fill; g.fill(q); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(q); } }
function disc(x, y, r, fill, lw = 0) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.stroke(); } }
function lift(fn, a = .22, b = 34, y = 14) { g.save(); g.shadowColor = `rgba(40,32,20,${a})`; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); }
function limb(pts, w = 24) { const f = () => { g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.lineCap = 'round'; }; f(); g.strokeStyle = INK; g.lineWidth = w + 11; g.stroke(); f(); g.strokeStyle = ACC; g.lineWidth = w; g.stroke(); }

// the robot from the user's own slides. origin = between the feet, about 300 units tall
function robot(o = {}) {
  const { look = [0, 0], blink = 0, wave = 0, reach = 0, sit = 0, happy = 1 } = o;
  limb([[-58, -118], [-104, -112 - wave * 20], [-104 + wave * 4, -66 - wave * 124]]); limb([[58, -118], [100 + reach * 10, -104], [98 + reach * 46, -72 - reach * 44]]);
  for (const s of [-1, 1]) rr(s * 26 - 15, sit ? -34 : -42, 30, 44, 9, '#B98613', 6);
  rr(-62, -140, 124, 108, 26, ACC, 6); disc(0, -86, 17, RED, 5);
  line([[0, -262], [0, -296]], INK, 6); disc(0, -306, 12, RED, 5);
  rr(-78, -264, 156, 122, 36, ACC, 6); rr(-56, -242, 112, 78, 24, '#20262B', 4);
  const ex = look[0] * 13, ey = look[1] * 9;
  for (const s of [-1, 1]) { g.fillStyle = '#6FC3D6'; g.beginPath(); g.ellipse(s * 25 + ex, -208 + ey, 11, 12 * (1 - blink) + 1.5, 0, 0, 7); g.fill(); }
  g.beginPath(); g.arc(ex, -194 + ey, 13 * happy, .35, Math.PI - .35); g.strokeStyle = '#6FC3D6'; g.lineWidth = 5; g.lineCap = 'round'; g.stroke();
}
const blinkAt = (t) => { const k = (t * .37 + .13) % 1; return k < .045 ? Math.sin(k / .045 * Math.PI) : 0; };

// ---------- the two slides, rebuilt as vectors so they can move (1600 x 900) ----------
const CLOUD = 'M250 780 C120 780 60 650 170 560 C150 400 330 330 420 390 C470 200 760 160 860 300 C980 170 1230 210 1260 400 C1420 360 1530 520 1450 640 C1520 740 1420 800 1330 780 Z';
function slideA(t, k = 1) {
  txt('Opus 5.6 in 2 minutes', 800, 150, 'D', 104, INK, 'center');
  g.fillStyle = '#D8D6D2'; g.beginPath(); g.ellipse(800, 800, 560, 26, 0, 0, 7); g.fill();
  at(480, 792, 1.72, 0, () => robot({ wave: .8 + .2 * Math.sin(t * 9), blink: blinkAt(t) }));
  at(1090, 548, .9, 0, () => {
    rr(-34, -318, 68, 62, 6, BLUE, 8); rr(-62, -350, 124, 52, 16, VIO, 8); at(196, -214, 1, .75, () => rr(-30, -26, 60, 46, 10, VIO, 8));
    disc(0, 0, 262, BLUE, 8); disc(0, 0, 210, SHEET, 8); const a = -Math.PI / 2 + lerp(.05, 1.25 + (t % 60) * .5, k);
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 172, -Math.PI / 2, a); g.closePath(); g.fillStyle = RED; g.fill();
    for (let i = 0; i < 4; i++) { const c = Math.cos(i * Math.PI / 2), s = Math.sin(i * Math.PI / 2); line([[c * 172, s * 172], [c * 196, s * 196]], INK, 10); }
    line([[0, 0], [Math.cos(a) * 168, Math.sin(a) * 168]], INK, 11); disc(0, 0, 19, ACC, 7);
  });
  disc(236, 330, 17, TEAL); shape('M724 300 L752 252 L778 300 Z', VIO, 0); at(214, 560, 1, .25, () => rr(-17, -17, 34, 34, 5, '#B7618C')); disc(1440, 330, 21, ACC); at(1420, 620, 1, .3, () => rr(-20, -20, 40, 40, 5, TEAL));
}
function monitorPic(t, t0) {
  rr(-26, 128, 52, 70, 4, GREY, 7); rr(-116, 186, 232, 34, 14, GREY, 7); rr(-232, -170, 464, 312, 26, '#20262B', 7); rr(-198, -138, 396, 248, 10, TEAL);
  const s = 'sort my bills', n = Math.max(0, Math.floor((t - t0) * 13)); line([[-168, -98], [-140, -72], [-168, -46]], CREAM, 11);
  txt(s.slice(0, n), -118, -54, 'U', 42, CREAM, 'left', 600); font('U', 42, 600); const w = g.measureText(s.slice(0, n)).width;
  if (n < s.length + 2 || (t * 2) % 1 < .55) line([[-112 + w, -50], [-86 + w, -50]], CREAM, 8);
  const L = c01((t - t0 - 1.25) / .8); [.9, .62, .76].forEach((q, i) => { const k = c01(L * 3 - i); if (k > 0) rr(-166, -14 + i * 38, 320 * q * k, 20, 10, 'rgba(243,238,227,.72)'); });
}
function slideB(t, t0) {
  txt('Own computer in the cloud', 800, 140, 'D', 100, INK, 'center');
  at(120 + ((t * 9) % 40), 300, .16, 0, () => shape(CLOUD, '#CFDDEB', 22)); at(1330 - ((t * 7) % 30), 250, .15, 0, () => shape(CLOUD, '#CFDDEB', 22));
  at(0, 50, 1, 0, () => shape(CLOUD, SKY, 8)); at(500, 770, 1.35, 0, () => robot({ reach: 1, blink: blinkAt(t), look: [.6, 0] })); at(960, 540, 1.12, 0, () => monitorPic(t, t0));
}

// ---------- a flat card that lifts off the real screen: quad -> quad, drawn through a triangle mesh ----------
const tile = new OffscreenCanvas(1600, 900);
function warp(draw, quad) {                         // quad: tl tr br bl on the canvas
  const keep = g; g = tile.getContext('2d'); g.save(); g.fillStyle = SHEET; g.fillRect(0, 0, 1600, 900); draw(); g.restore(); g = keep;
  const [a, b, c, d] = quad, dx1 = b[0] - c[0], dx2 = d[0] - c[0], sx = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], sy = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1, G = (sx * dy2 - dx2 * sy) / den, Q = (dx1 * sy - sx * dy1) / den;
  const P = (u, v) => { const w = G * u + Q * v + 1; return [((b[0] - a[0] + G * b[0]) * u + (d[0] - a[0] + Q * d[0]) * v + a[0]) / w, ((b[1] - a[1] + G * b[1]) * u + (d[1] - a[1] + Q * d[1]) * v + a[1]) / w]; };
  const outline = () => { g.beginPath(); quad.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); };
  lift(() => { outline(); g.fillStyle = SHEET; g.fill(); }, .34, 46, 20);
  if (Math.abs(G) + Math.abs(Q) + Math.abs(sx) + Math.abs(sy) < 1e-3) { g.save(); rr(a[0], a[1], b[0] - a[0], d[1] - a[1], 22); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(tile, a[0], a[1], b[0] - a[0], d[1] - a[1]); g.restore(); return; }
  const n = 10; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const u = i / n, v = j / n, q = [P(u, v), P(u + 1 / n, v), P(u + 1 / n, v + 1 / n), P(u, v + 1 / n)], cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[2][1]) / 2;
    g.save(); g.beginPath(); q.forEach((z, k) => { const x = z[0] + Math.sign(z[0] - cx) * 1.6, y = z[1] + Math.sign(z[1] - cy) * 1.6; k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.clip();
    const cw = 1600 / n, ch = 900 / n; g.transform((q[1][0] - q[0][0]) / cw, (q[1][1] - q[0][1]) / cw, (q[3][0] - q[0][0]) / ch, (q[3][1] - q[0][1]) / ch, q[0][0], q[0][1]); const bx = i ? 6 : 0, by = j ? 6 : 0, ex = i < n - 1 ? 6 : 0, ey = j < n - 1 ? 6 : 0; g.drawImage(tile, i * cw - bx, j * ch - by, cw + bx + ex, ch + by + ey, -bx, -by, cw + bx + ex, ch + by + ey); g.restore();
  }
}
const FLAT = [[100, 560], [980, 560], [980, 1055], [100, 1055]];
function popSlide(t, t0, t1, from, draw) {           // lifts off (rebound), floats, drops away
  if (!inn(t, t0, t1)) return; const k = p(t, t0, .42, (x) => E.back(x, 1.1)), out = p(t, t1 - .2, .2, E.quadIn), fl = c01((t - t0 - .5) / .5) * Math.sin((t - t0) * 1.5) * 5;
  const q = FLAT.map((z, i) => [lerp(from[i][0], z[0], k), lerp(from[i][1], z[1], k) + fl * (k > .999) + out * 1300]);
  if (t - t0 > .42) { const y = q[0][1]; q[1][1] = y; q[3][1] = q[2][1] = y + 495; q.forEach((z, i) => z[0] = FLAT[i][0]); }
  warp(draw, q);
}

// ---------- footage framing: per cut [zoom, source x centre, source y at the card's centre] ----------
const BASE = CARD.w / 1080;
const VIEW = { hook: [1, 540, 976], show: [1.04, 540, 1000], claude: [1, 540, 836], script: [1, 540, 836], ask: [1, 540, 836], rules: [1, 540, 836], deck: [1, 540, 836], pics: [1, 540, 836], see: [1, 540, 836], present: [1, 540, 836], cam: [1, 540, 836], next: [1, 540, 836], goes: [1, 540, 836], lots: [1, 540, 836], cta: [1, 540, 836] };
function view(f, t) {
  let i = D.segs.length - 1; while (D.segs[i][1] > f) i--; const [k, f0, n] = D.segs[i]; let [z, x, y] = VIEW[k];
  z *= 1 + .035 * (f - f0) / Math.max(90, n);                                                 // long clips: slow linear push
  if (i && D.segs[i - 1][0] === k) z *= 1.05;                                                    // jump cuts inside a section step in a little
  if (k === 'hook') {                                                                             // the eye lock: the crop follows the eyes, so they stop moving while the room moves
    const a = p(t, 2.02, .2, E.cubicOut) - p(t, 3.42, .22, E.quadIn), e = D.eye[Math.min(157, f)]; z = lerp(z, 1.42, a); x = lerp(x, e[0], a); y = lerp(y, e[1] + 150, a); }
  const s = BASE * z, hw = CARD.w / 2 / s, hh = CARD.h / 2 / s; x = Math.min(1080 - hw, Math.max(hw, x)); y = Math.min(1920 - hh, Math.max(hh, y));
  return { s, ox: CARD.x + CARD.w / 2 - x * s, oy: CARD.y + CARD.h / 2 - y * s };
}
const track = (k, f) => { const q = D.tr[k], r = q.p[f - q.f0]; if (!r) return null; const o = []; for (let i = 0; i < r.length; i += 2) o.push([V.ox + r[i] * V.s, V.oy + r[i + 1] * V.s]); return o; };
let V;

// highlighter on the real screen: multiplied into the pixels, so the text stays on top of the ink
function mark(k, f, t, t0, t1, d = .32) {
  if (!inn(t, t0, t1)) return; const q = track(k, f); if (!q) return; const w = p(t, t0, d, E.quadOut), o = p(t, t1 - .15, .15, E.quadIn);
  const m = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], T = m(q[0], q[1], w), B = m(q[3], q[2], Math.min(1, w * 1.02));
  g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1 - o; g.beginPath(); g.moveTo(...q[0]); g.lineTo(...T); g.lineTo(...B); g.lineTo(...q[3]); g.closePath(); g.fillStyle = '#FBDC74'; g.strokeStyle = '#FBDC74'; g.lineWidth = 8; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
}
function tag(label, f, t, t0, t1, key, dy, num) {          // a name tag pinned to a tracked point
  if (!inn(t, t0, t1)) return; const q = track(key, f); if (!q) return; const [x, y] = q[0], k = p(t, t0, .16, E.quadOut), o = p(t, t1 - .15, .15, E.quadIn), ty = y - dy;
  g.save(); g.globalAlpha = 1 - o; line([[x, y], [x, lerp(y, ty, k)]], INK, 9); line([[x, y], [x, lerp(y, ty, k)]], ACC, 4); disc(x, y, 13, ACC, 5);
  font('U', 40, 600); const w = g.measureText(label).width + 56, bx = Math.min(CARD.x + CARD.w - 28 - w, Math.max(CARD.x + 28, x - w / 2));
  at(bx + w / 2, ty, lerp(.8, 1, k), 0, () => { rr(-w / 2, -40, w, 76, 20, ACC, 5); txt(label, 0, 13, 'U', 40, INK, 'center'); }, k); g.restore();
}

// ---------- header ----------
const HEAD = [
  [0, 'How do my eyes stay', 'locked on the camera?'], [S.show, 'Here’s exactly how', 'I do it with AI'], [S.claude, 'Open Claude', 'with Opus 5.6'],
  [S.script, 'Ask for', 'the script', 1], [S.ask, 'Turn it', 'into pictures', 2], [S.pics, 'Why pictures', 'work better'],
  [S.present, 'Hit present', 'on the slides', 3], [S.cam, 'Put the camera', 'in front', 4], [S.next, 'Next slide,', 'next line'], [S.goes, 'Eyes on the lens,', 'slides right behind'], [S.lots, '', 'for one script'], [S.cta, 'What do you', 'think?']];
function header(t) {
  let i = HEAD.length - 1; while (HEAD[i][0] > t + 1e-6) i--; const [t0, a, b, n] = HEAD[i], t1 = HEAD[i + 1]?.[0] ?? 1e9, hook = i === 0, o = p(t, t1 - .14, .14, E.quadIn);
  const x = 64 + (n ? 172 : 0) - o * 90;
  [a, b].forEach((s, j) => { const k = hook ? p(t + .26, j * .08, .3, E.back) : p(t, t0 + j * .05, .16, E.quadOut); if (j === 0 && t0 === S.lots) s = `${Math.round(lerp(3, 21, p(t, t0 + .15, 1.1, E.cubicOut)))} slides`;
    at(x + (1 - k) * -70, 178 + j * 76, 1, 0, () => txt(s, 0, 0, 'D', hook ? 66 : 70), c01(k * 1.4) * (1 - o)); });
  if (n) at(64 + 70, 190, p(t, t0, .28, E.back) * (1 - o), (1 - p(t, t0, .28, E.quadOut)) * -.25, () => { rr(-70, -70, 140, 140, 34, ACC, 6); txt(String(n), 0, 37, 'D', 104, INK, 'center'); });
}

// ---------- the robot on top of the frame ----------
const AWAY = [[32.72, 34.42], [55.02, 59.3], [60.7, 64.62], [34.6, 39.3]];                    // it is inside the picture during these
function host(t) {
  let y = 0; for (const [a, b] of AWAY) y = Math.max(y, p(t, a, .16, E.quadIn) - p(t, b, .26, E.back)); if (y >= .99) return;
  let hop = 0, h0 = 0; for (const q of HEAD) if (t >= q[0] && q[0] > 0) h0 = q[0]; if (h0) hop = Math.sin(c01((t - h0) / .3) * Math.PI) * 26;
  // hook: its eyes wander, then lock on you with the word "locked"
  let look = [0, 0]; if (t < 2.02) look = [Math.sin(t * 5.2), Math.cos(t * 3.1) * .7]; else if (t < 5.2) look = [0, 0]; else if (inn(t, S.cta, 99)) look = [-.3, .9]; else look = [-.75 * (Math.sin(t * .9) > -.4), .85];
  const wave = Math.max(p(t, S.show, .2) - p(t, S.show + 1.5, .3), p(t, 18.4, .15) - p(t, 19.5, .2), p(t, S.cta, .2)) * (.85 + .15 * Math.sin(t * 14));
  g.save(); g.beginPath(); g.rect(700, 0, 380, CARD.y + 3); g.clip(); const sq = hop ? 0 : 0;
  at(916, CARD.y + 5 - hop + Math.max(0, y) * 260, .62, t < 2.02 ? Math.sin(t * 4) * .05 : 0, () => robot({ look, blink: inn(t, 2, 5) ? 0 : blinkAt(t), wave })); g.restore();
}

// ---------- captions ----------
function caption(t) {
  const c = D.cap.find((q) => t >= q[0] - .02 && t < q[1]); if (!c) return; const [a, , ts, ws] = c; font('U', 52, 700); const sp = 15, w = ws.map((s) => g.measureText(s).width), W_ = w.reduce((x, y) => x + y, 0) + sp * (ws.length - 1), k = p(t + .03, a, .1, E.quadOut);
  at(540, 1462, 1, 0, () => { g.translate((1 - k) * -26, 0); g.globalAlpha *= .35 + .65 * k; rr(-W_ / 2 - 34, -52, W_ + 68, 98, 26, INK); let x = -W_ / 2; ws.forEach((s, i) => { const on = t >= ts[i] - .02 && (i === ws.length - 1 || t < ts[i + 1] - .02); txt(s, x, 16, 'U', 52, on ? '#EDBE48' : CREAM, 'left', 700); x += w[i] + sp; }); });
}

// ---------- insert 1: a paragraph turns into pictures ----------
const PARA = 'Claude now has its own computer in the cloud, so you can upload photos of this month’s bills, ask it to sort your spending into an Excel sheet with a chart, and it’ll do all the work there and send you the finished file.';
const KEYS = { Claude: 0, computer: 1, 'cloud,': 2, Excel: 3, 'sheet': 3, 'chart,': 4 };
function sheetPic(t, t0) { rr(-190, -150, 380, 300, 20, SHEET, 8); rr(-190, -150, 380, 62, [20, 20, 0, 0], GREEN, 8); [SKY, ACC, '#C9A3CE', '#8FBDB4'].forEach((c, i) => { const k = p(t, t0 + .1 + i * .07, .16, E.back); at(-98, -52 + i * 52, k, 0, () => rr(-70, -19, 140, 38, 8, c, 5)); at(82, -52 + i * 52, k, 0, () => rr(-82, -19, 164, 38, 8, SHEET, 5)); }); }
function chartPic(t, t0) { [[BLUE, 120], [RED, 210], [ACC, 160], [VIO, 280]].forEach(([c, h], i) => { const k = p(t, t0 + i * .07, .26, E.back); rr(-172 + i * 88, 140 - h * k, 66, h * k, 6, c, 7); }); line([[-196, 142], [196, 142]], INK, 8); }
function insertWords(t) {
  const t0 = S.pics, tp = 37.98, k = p(t, t0, .22, E.cubicOut); g.fillStyle = SHEET; g.fillRect(CARD.x, CARD.y + (1 - k) * CARD.h, CARD.w, CARD.h); if (k < 1) g.translate(0, (1 - k) * CARD.h);
  font('U', 54, 500); const sp = g.measureText(' ').width, x0 = 128, x1 = 952; let x = x0, y = 432;
  PARA.split(' ').forEach((s, i) => {
    font('U', 54, 500); const w = g.measureText(s).width; if (x + w > x1) { x = x0; y += 86; } const key = KEYS[s], wx = x, wy = y; x += w + sp;
    const h = key === undefined ? 0 : p(t, 35.5 + key * .3, .16, E.quadOut), r = ((i * 7919) % 97) / 97, o = p(t, tp + (key === undefined ? r * .28 : .12), .26, E.quadIn); if (o >= 1) return;
    at(wx, wy + o * 420, 1, o * (r - .5) * .9, () => { if (h) rr(-8, -50, (w + 16) * h, 68, 10, '#EFC651'); txt(s, 0, 0, 'U', 54, key === undefined ? '#5C564B' : INK, 'left', 500); }, 1 - o);
  });
  if (t > tp + .1) { const a = tp + .16;
    at(540, 660, p(t, a, .34, E.back) * .57, 0, () => { at(-800, -480, 1, 0, () => shape(CLOUD, SKY, 9)); }); at(384, 838, p(t, a + .14, .3, E.back) * .98, 0, () => robot({ reach: 1, wave: .3, blink: blinkAt(t), look: [.5, 0] })); at(660, 720, p(t, a + .28, .3, E.back) * .72, 0, () => monitorPic(t, a + .5));
    at(330, 1180, p(t, a + .46, .3, E.back) * .92, 0, () => sheetPic(t, a + .5)); at(756, 1180, p(t, a + .62, .3, E.back) * .92, 0, () => chartPic(t, a + .68)); }
}
// ---------- insert 2: the trick from the side ----------
function insertSide(t) {
  const t0 = 60.7, k = p(t, t0, .2, E.cubicOut); g.fillStyle = SHEET; g.fillRect(CARD.x, CARD.y + (1 - k) * CARD.h, CARD.w, CARD.h); if (k < 1) g.translate(0, (1 - k) * CARD.h);
  const fy = 1215; rr(560, fy, 456, 26, 0, '#6F6656'); line([[64, fy + 130], [1016, fy + 130]], '#CFC6B4', 6);
  // the user: cap, glasses, beard, black zip top
  at(236, 0, 1, 0, () => {
    shape('M-172 1345 C-172 1120 -110 1056 -20 1040 L52 1040 C130 1062 158 1130 164 1345 Z', '#2B2B2D', 7); shape('M-52 1050 L-46 960 L48 960 L50 1050 C20 1078 -24 1078 -52 1050 Z', SKIN, 7);
    shape('M-104 770 C-104 690 92 690 92 770 L92 812 L118 866 L94 878 L94 934 C94 990 30 1006 -10 998 C-70 990 -104 930 -104 860 Z', SKIN, 7);
    shape('M-46 862 C-44 900 10 904 42 896 L94 888 L94 934 C94 990 30 1006 -10 998 C-50 990 -70 940 -72 868 Z', '#2A2522', 0); line([[56, 924], [92, 922]], '#8E4B3E', 9);
    shape('M-112 776 C-122 640 84 630 94 756 L196 772 C200 792 186 798 160 796 L-112 790 Z', '#232325', 7); disc(-58, 846, 21, SKIN, 6);
    rr(38, 776 + 2, 58, 50, 14, 'rgba(255,255,255,.45)', 7); line([[38, 798], [-50, 822]], INK, 7); disc(76, 802, 8, INK);
  });
  // the phone on its tripod, then the monitor
  const c = p(t, 60.86, .28, E.back), m = p(t, 61.95, .28, E.back);
  at(612, fy + 130, c, 0, () => { line([[0, -330], [-74, 0]], INK, 15); line([[0, -330], [74, 0]], INK, 15); line([[0, -410], [0, 0]], INK, 15); rr(-20, -452, 40, 60, 8, '#4A4640', 6); rr(-22, -592, 44, 156, 12, '#2B2B2D', 7); disc(-30, -535, 13, BLUE, 5); });
  at(850, fy, m, 0, () => { rr(-14, -150, 28, 150, 0, GREY, 7); rr(-80, -20, 160, 22, 8, GREY, 7); shape('M-116 -610 L104 -680 L104 -110 L-116 -160 Z', '#20262B', 7); shape('M-98 -590 L86 -648 L86 -138 L-98 -178 Z', SHEET, 0); g.save(); g.transform(1, -.2, 0, 1, 0, 0); at(-6, -240, .72, 0, () => robot({ wave: .6 + .3 * Math.sin(t * 8), blink: blinkAt(t) })); txt('Slide 1', -6, -510, 'D', 44, INK, 'center'); g.restore(); });
  // one line of sight: eye -> lens -> slide
  const a = p(t, 61.3, .32, E.io), b = p(t, 62.5, .4, E.io), X0 = 330, X1 = 566, X2 = 748;
  if (a > 0) line([[X0, 806], [lerp(X0, X1, a), lerp(806, 810, a)]], ACC, 11, [[26, 20], -t * 90]);
  if (b > 0) line([[650, 812], [lerp(650, X2 + 40, b), lerp(812, 814, b)]], ACC, 11, [[26, 20], -t * 90]);
  const lab = (s, x, y, t1, col, fc = INK) => { const k = p(t, t1, .16, E.quadOut); if (k > 0) { font('U', 42, 600); const w = g.measureText(s).width + 52; at(x - (1 - k) * 60, y, 1, 0, () => { rr(-w / 2, -42, w, 80, 20, col, 5); txt(s, 0, 13, 'U', 42, fc, 'center'); }, k); } };
  lab('Camera', 600, 650, 60.95, ACC); lab('My script', 850, 440, 62.1, ACC); lab('My eyes', 250, 540, 61.3, SHEET);
}

// ---------- small chat pop-ups while the script is on screen ----------
function chat(t) {
  const pill = (s, t0, t1, col, tick) => { if (!inn(t, t0, t1)) return; const k = p(t, t0, .14, E.quadOut), o = p(t, t1 - .18, .18, E.quadIn); font('U', 46, 600); const w = g.measureText(s).width + (tick ? 142 : 76);
    at(952 - w / 2 - (1 - k) * 260 - o * 500, 1318, 1, 0, () => { lift(() => rr(-w / 2, -48, w, 96, [34, 34, 8, 34], col), .25, 22, 8); rr(-w / 2, -48, w, 96, [34, 34, 8, 34], null, 5); txt(s, -w / 2 + 38, 16, 'U', 46);
      if (tick) at(w / 2 - 58, 0, p(t, t0 + .1, .26, E.back), 0, () => { disc(0, 0, 28, TEAL, 5); line([[-12, 1], [-3, 11], [13, -10]], CREAM, 7); }); }, k * (1 - o)); };
  pill('Write me a script', 14.5, 16.25, SHEET); pill('Looks good', 18.3, 19.64, SHEET, true);
}
// ---------- the question ----------
function poll(t) {
  const P = [['Something else', 73.05, SHEET], ['This, it’s much better', 74.9, ACC]];
  P.forEach(([s, t0, col], i) => { const k = p(t, t0, .32, E.back); if (k <= 0) return; at(540, 1210 + i * 118, lerp(.8, 1, k), 0, () => lift(() => rr(-330, -48, 660, 96, 28, col), .25, 22, 8), c01(k * 2)); at(540, 1210 + i * 118, lerp(.8, 1, k), 0, () => { rr(-330, -48, 660, 96, 28, null, 5); txt(s, -290, 15, 'U', 44); disc(280, 0, 21, SHEET, 5); if (i && t > 75.25) at(280, 0, p(t, 75.25, .25, E.back), 0, () => disc(0, 0, 11, INK)); }, c01(k * 2)); });
  const k = p(t, 70.35, .32, E.back), o = p(t, 72.7, .2, E.quadIn);
  if (k > 0 && o < 1) at(540 - o * 500, 1262, lerp(.8, 1, k), 0, () => { lift(() => rr(-390, -56, 780, 112, 56, SHEET), .25, 22, 8); rr(-390, -56, 780, 112, 56, null, 5); g.save(); g.beginPath(); g.arc(-326, 0, 38, 0, 7); g.fillStyle = SKY; g.fill(); g.clip(); at(-326, 92, .42, 0, () => robot({ blink: blinkAt(t) })); g.restore();
    const s = 'Here’s what I think...', n = Math.floor(Math.max(0, t - 70.75) * 17); txt(n ? s.slice(0, n) : 'Add a comment', -266, 15, 'U', 42, n ? INK : MUTE, 'left', 500); }, c01(k * 2) * (1 - o));
}

// ---------- frame ----------
async function paint(t) {
  const f = Math.min(D.N - 1, Math.max(0, Math.round(t * FPS))), im = await plate(f); V = view(f, t); const q = (x, y) => [V.ox + x * V.s, V.oy + y * V.s];
  g = g0; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  host(t); header(t);
  lift(() => rr(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r, INK), .2, 40, 16);
  g.save(); g.beginPath(); g.roundRect(CARD.x, CARD.y, CARD.w, CARD.h, CARD.r); g.clip(); g.imageSmoothingQuality = 'high'; const soft = Math.max(p(t, 32.9, .3) - p(t, S.pics, .1), p(t, 55.2, .3) - p(t, S.goes - .2, .2)); if (soft > .02) g.filter = `blur(${(soft * 16).toFixed(1)}px)`;   // focus moves to the lifted slide
  g.drawImage(im, V.ox, V.oy, 1080 * V.s, 1920 * V.s); g.filter = 'none';
  mark('label', f, t, 10.62, 11.6);
  mark('turn', f, t, 23.45, 26.4, .9); mark('help', f, t, 25.0, 26.4, .35); mark('memo', f, t, 25.85, 26.4, .25); mark('white', f, t, 27.25, 30.2); mark('black', f, t, 28.35, 30.2, .25); mark('img', f, t, 29.4, 30.2);
  tag('Camera here', f, t, 47.95, 48.8, 'tripod', 640); tag('Slides right behind', f, t, 50.7, 52.46, 'slide', 150);
  popSlide(t, 32.9, S.pics + .2, [q(67, 593), q(1413, 570), q(1400, 1330), q(98, 1314)], () => slideA(t - 32.9, p(t, 33.1, .8)));
  popSlide(t, 55.2, S.goes, [q(65, 566), q(1380, 430), q(1380, 1330), q(82, 1237)], () => slideB(t, 56.0));
  if (inn(t, S.pics, S.see)) { g.save(); insertWords(t); g.restore(); }
  if (inn(t, 60.7, S.lots)) { g.save(); insertSide(t); g.restore(); }
  chat(t); if (t >= S.cta) poll(t);
  caption(t); g.restore();
}
const cache = new Map();
function plate(f) { const s = `../work/plate/p${String(f).padStart(4, '0')}.jpg`; if (!cache.has(s)) { if (cache.size > 6) cache.delete(cache.keys().next().value); const im = new Image(); im.src = s; cache.set(s, im.decode().then(() => im, () => { throw new Error('missing ' + s); })); } return cache.get(s); }
await Promise.all(['800 60px Switzer', '500 40px Poppins', '600 40px Poppins', '700 40px Poppins'].map((f) => document.fonts.load(f)));
window.seek = paint; await paint(0); window.loaded();
