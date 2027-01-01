// Layered foil cards. Each card is one low-res canvas (2 screen px per card px) drawn back to front:
//   sky → far hills → foil shapes → near hills → the icon, lit, with its own shadow → sparks in front,
// and every layer slides a different distance as the card leans. The frame is foil too.
//
// Foil works the way a real holo card does: shapes are scattered from a seed, each has grooves cut at its own
// angle, and a whole shape lights at once when the light, the lean and the groove line up. The colour comes from the
// grating equation d·(sin light − sin view) = n·λ, then snaps to 12 hues × 4 steps through a 4×4 dither. No gradients.
//
// FOILS[rarity]: kind (see `print`), frame [dark, mid, light, gem], hue (null = full spectrum, else [colours] low→high),
//   k (how much of the foil shows, 0–1), z (how far each foil layer slides).
import { cv, mulberry32, clamp } from './util.js';
import { icon, iconKey } from './icons.js';

export const FOILS = {
  common: { kind: 'matte', frame: ['#3a2a24', '#6e564a', '#a08a78', '#c8b8a4'], k: 0 },
  rare: { kind: 'lines', frame: ['#14304e', '#2f6ea8', '#7cc4f4', '#d8f4ff'], hue: ['#1c4a86', '#3a86d8', '#86d4ff', '#f2fcff'], k: 0.7 },
  epic: { kind: 'cosmos', frame: ['#34145a', '#7a3ab8', '#c08af4', '#f4dcff'], k: 0.95 },
  legendary: { kind: 'shatter', frame: ['#5a3608', '#c48a20', '#ffd860', '#fffbe0'], hue: ['#8a4a10', '#e09a28', '#ffe06a', '#fffdf0'], k: 0.9 },
  combo: { kind: 'prism', frame: ['#1a1030', '#4a3a78', '#d0c8ff', '#ffffff'], k: 1 },
  royal: { kind: 'rays', frame: ['#6a1e50', '#d05a9c', '#ffb0d8', '#fff0f8'], hue: ['#a83a7a', '#ff80bc', '#ffd0a0', '#fffbe8'], k: 0.85 },
  shrine: { kind: 'rays', frame: ['#123a5a', '#2a8ab0', '#9af0ff', '#fffbe0'], hue: ['#1c5a86', '#4ac8e8', '#ffe9a0', '#ffffff'], k: 1 },
  mod: { kind: 'cracks', frame: ['#1e0a0a', '#5a1a14', '#a83a20', '#ffb050'], hue: ['#5a0e08', '#d03010', '#ff8a20', '#fff0a0'], k: 0.9 },
  meal: { kind: 'glitter', frame: ['#2c3a14', '#6a7a2c', '#b4cc5c', '#f4ffc8'], hue: ['#5a8a2a', '#a8d850', '#f0f090', '#ffffff'], k: 0.8 },
  tree: { kind: 'etched', frame: null, k: 0.75 },
  weapon: { kind: 'etched', frame: null, k: 0.75 },
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// 12 hues across 400–700nm, 4 steps each (deep, body, bright, flare)
const SPECTRUM = Array.from({ length: 12 }, (_, i) => {
  const stops = [[112, 60, 232], [66, 96, 255], [40, 176, 255], [44, 232, 196], [96, 240, 84], [220, 240, 60], [255, 196, 50], [255, 124, 44], [255, 70, 90]];
  const u = (i / 11) * (stops.length - 1), a = Math.floor(u), c = mix(stops[a], stops[Math.min(stops.length - 1, a + 1)], u - a);
  return [mix(c, [20, 8, 50], 0.5), c, mix(c, [255, 255, 255], 0.4), mix(c, [255, 255, 255], 0.82)];
});
// what one groove shows at this lean: [hue 0–11, strength 0–1]
function grate(phi, tx, ty, px, py) {
  const s = Math.cos(phi) * (-0.42 + tx * 1.5 + px * 0.34) + Math.sin(phi) * (-0.5 + ty * 1.5 + py * 0.34), a = Math.abs(s) * 1400;
  let best = 0, hue = 0;
  for (let n = 1; n <= 8; n++) { const l = a / n; if (l < 400 || l > 700) continue; const w = (1 - Math.abs(l - 550) / 260) * (1.15 - n * 0.1); if (w > best) { best = w; hue = ((l - 400) / 300) * 11.99; } }
  return [hue | 0, clamp(best, 0, 1)];
}

// ── foil prints: a map of shape numbers (0 = bare) plus each shape's groove angle and middle ──
// edge: only this many px round the border will be looked at (the frame's foil), so skip the middle
function print(kind, w, h, rnd, cx, cy, edge = 0) {
  const id = new Uint16Array(w * h), sh = [null];
  const add = (x, y, o = {}) => sh.push({ phi: rnd() * 3.14, x: x / w - 0.5, y: y / h - 0.5, g: 1, ...o }) - 1;
  const fill = (n, f, x0 = 0, y0 = 0, x1 = w, y1 = h) => { for (let y = Math.max(0, y0 | 0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(w, x1); x++) if (f(x + 0.5, y + 0.5)) id[y * w + x] = n; };
  const each = (f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = f(x + 0.5, y + 0.5); if (k) id[y * w + x] = k; } }; // one pass for prints that cover the whole card
  const many = (c, f) => { for (let i = 0; i < c; i++) f(rnd() * w, rnd() * h); };
  const area = (w * h) / 10000;
  if (kind === 'cosmos' || kind === 'prism') {
    if (kind === 'prism') { const ks = []; for (let i = 0, n = Math.ceil((w + h) / 7); i < n; i++) ks[i] = add(i * 7 - h / 2, h / 2, { phi: 0.5 + (i % 5) * 0.24, g: 0.55 }); each((x, y) => ks[(x + y * 0.6) / 7 | 0]); }
    many(70 * area, (x, y) => { const k = add(x, y); fill(k, (a, b) => Math.abs(a - x) < 1 && Math.abs(b - y) < 1, x - 2, y - 2, x + 3, y + 3); });
    many(20 * area, (x, y) => { const r = 2 + rnd() * rnd() * 7, k = add(x, y), ring = rnd() < 0.35; fill(k, (a, b) => { const d = Math.hypot(a - x, b - y); return d < r && (!ring || d > r - 1.6); }, x - r, y - r, x + r + 1, y + r + 1); });
    many(9 * area, (x, y) => { const r = 4 + rnd() * 5, k = add(x, y, { star: true }); fill(k, (a, b) => { const u = Math.abs(a - x), v = Math.abs(b - y); return Math.sqrt(u) + Math.sqrt(v) < Math.sqrt(r); }, x - r, y - r, x + r + 1, y + r + 1); });
    many(2 * area, (x, y) => { for (let i = 0; i < 16; i++) { const a = i * 0.55, r = 2 + i * 0.8, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, k = add(X, Y); fill(k, (p, q) => Math.abs(p - X) < 1 && Math.abs(q - Y) < 1, X - 2, Y - 2, X + 3, Y + 3); } });
  } else if (kind === 'lines') {
    const ks = []; for (let i = 0, n = Math.ceil((w + h) / 4); i < n; i++) if (i % 3) ks[i] = add(i * 4 - h / 2, h / 2, { phi: 0.35 + (i % 7) * 0.05 });
    each((x, y) => { const i = (x + y) / 4 | 0; return (y % 2 < 1 || i % 2) && ks[i]; });
  } else if (kind === 'shatter') { // cracked ice: each pane of a Voronoi is one shape, its cracks stay bare
    const pts = []; many(34 * area, (x, y) => pts.push([x, y, add(x, y)]));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (edge && x >= edge && y >= edge && x < w - edge && y < h - edge) x = w - edge;
      let a = 1e18, b = 1e18, k = 0; for (const q of pts) { const u = q[0] - x, v = q[1] - y, d = u * u + v * v; if (d < a) { b = a; a = d; k = q[2]; } else if (d < b) b = d; }
      if (Math.sqrt(b) - Math.sqrt(a) > 1.1) id[y * w + x] = k;
    }
  } else if (kind === 'rays') {
    const n = 28, ks = []; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, k = add(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30, { phi: a * 0.5 }); if (i % 2) ks[i] = k; }
    each((x, y) => ks[((Math.atan2(y - cy, x - cx) + 6.283) % 6.283) / 6.283 * n | 0]);
    many(24 * area, (x, y) => { const k = add(x, y, { star: true }); fill(k, (a, b) => Math.abs(a - x) + Math.abs(b - y) < 2.2, x - 3, y - 3, x + 4, y + 4); });
  } else if (kind === 'cracks') {
    many(7 * area, (x, y) => { let a = rnd() * 6.28; for (let i = 0; i < 7; i++) { const k = add(x, y, { hot: true }), l = 4 + rnd() * 5, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; for (let s = 0; s <= l; s += 0.5) { const p = (x + (X - x) * s / l) | 0, q = (y + (Y - y) * s / l) | 0; if (p >= 0 && q >= 0 && p < w && q < h) { id[q * w + p] = k; if (i < 3 && p + 1 < w) id[q * w + p + 1] = k; } } x = X; y = Y; a += (rnd() - 0.5) * 1.7; } });
  } else if (kind === 'glitter') many(190 * area, (x, y) => { const k = add(x, y); id[(y | 0) * w + (x | 0)] = k; if (rnd() < 0.3 && x < w - 1) id[(y | 0) * w + (x | 0) + 1] = k; });
  else if (kind === 'etched') { // rings cut round the picture, like a record
    for (let i = 1; i < 60; i++) for (let s = 0; s < 8; s++) { const a = (s / 8) * 6.283, k = add(cx + Math.cos(a) * i * 3, cy + Math.sin(a) * i * 3, { phi: a + i * 0.03 }); if (i % 2) sh[k].on = 1; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = Math.hypot(x - cx, y - cy) / 3 | 0, s = ((Math.atan2(y - cy, x - cx) + 6.283) % 6.283) / 6.283 * 8 | 0; if (i > 0 && i < 60 && i % 2) id[y * w + x] = (i - 1) * 8 + s + 1; }
  }
  return { id, sh, w };
}

// ── the picture behind the icon: dithered sky and two hill lines, coloured by the card's tree ──
const PAD = 8;
function scene(w, h, col, rnd, kind) {
  const base = hex(col), night = mix(base, [14, 6, 24], 0.86), glow = mix(base, [40, 14, 40], 0.42);
  const W = w + PAD * 2, H = h + PAD * 2;
  const layer = (f) => { const c = cv(W, H), g = c.getContext('2d'); f(g); return c; };
  const sky = layer((g) => {
    const im = g.createImageData(W, H), st = [0, 0.3, 0.55, 0.8, 1].map((k) => mix(night, glow, k));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2) / W, (y - H * 0.56) / H), v = clamp(1 - d * 1.75, 0, 1) * 4, i = Math.min(4, (v + BAYER[(y & 3) * 4 + (x & 3)]) | 0), q = (y * W + x) * 4;
      im.data.set([...st[i], 255], q);
    }
    g.putImageData(im, 0, 0);
  });
  const hills = (y0, amp, c, hi, spiky) => layer((g) => {
    let a = rnd() * 9, b = rnd() * 9;
    for (let x = 0; x < W; x++) {
      const n = spiky ? Math.abs(((x + a * 9) % 13) - 6.5) / 6.5 * amp * (0.6 + 0.4 * Math.sin(x * 0.11 + b)) : (Math.sin(x * 0.07 + a) + Math.sin(x * 0.17 + b) * 0.5) * amp * 0.5;
      const y = Math.round(H * y0 - n); g.fillStyle = css(c); g.fillRect(x, y, 1, H); g.fillStyle = css(hi); g.fillRect(x, y, 1, 1);
    }
  });
  const sp = kind === 'mod' || kind === 'legendary' || kind === 'combo';
  return { sky, far: hills(0.74, 7, mix(night, glow, 0.55), mix(glow, [255, 230, 200], 0.2), sp), near: hills(0.87, 5, mix(night, base, 0.1), mix(night, base, 0.5), false) };
}

// ── one live card ──
class Card {
  constructor(el, c, i) {
    this.el = el; this.i = i; this.F = FOILS[c.rar] || FOILS.common;
    const cvs = (this.cv = el.querySelector('.cfoil')), win = el.querySelector('.cart');
    const w = (this.w = Math.max(40, Math.round(el.clientWidth / 2))), h = (this.h = Math.max(60, Math.round(el.clientHeight / 2)));
    cvs.width = w; cvs.height = h; this.g = cvs.getContext('2d', { willReadFrequently: true }); // read back every frame: keep it on the CPU
    const sx = w / el.clientWidth, sy = h / el.clientHeight;
    this.win = [Math.round(win.offsetLeft * sx), Math.round(win.offsetTop * sy), Math.round(win.offsetWidth * sx), Math.round(win.offsetHeight * sy)];
    let seed = 7; for (const q of c.id || c.name) seed = (seed * 31 + q.codePointAt(0)) | 0;
    const rnd = mulberry32(seed), [X, Y, WW, WH] = this.win, col = c.col || '#a0704a';
    const base = hex(col);
    this.fr = (this.F.frame ? this.F.frame.map(hex) : [mix(base, [12, 4, 16], 0.72), mix(base, [30, 10, 30], 0.25), mix(base, [255, 255, 255], 0.3), mix(base, [255, 255, 255], 0.8)]);
    this.ramp = this.F.hue ? this.F.hue.map(hex) : c.rar === 'tree' || c.rar === 'weapon' ? [this.fr[0], this.fr[1], this.fr[2], this.fr[3]] : null;
    this.sc = scene(WW, WH, col, rnd, c.rar);
    this.art = icon(iconKey(c.icon), clamp(Math.round(Math.min(WW, WH) * 0.72), 22, 44));
    this.shadow = silhouette(this.art);
    const K = this.F.kind, layers = !this.F.k ? [] : K === 'cosmos' ? [K, K, K] : K === 'prism' ? [K, 'cosmos', 'cosmos'] : [K];
    this.foil = layers.map((q) => print(q, WW + PAD * 2, WH + PAD * 2, rnd, WW / 2 + PAD, WH / 2 + PAD));
    this.rim = this.F.k ? print(K === 'etched' || K === 'lines' ? 'lines' : K === 'cracks' ? K : 'shatter', w, h, rnd, w / 2, h / 2, 5) : null;
    this.frame = this.drawFrame(rnd);
    this.motes = Array.from({ length: this.F.k ? 9 : 4 }, () => [rnd() * WW, rnd() * WH, 0.4 + rnd(), rnd() * 6.28]);
    this.tx = 0; this.ty = 0; this.vx = 0; this.vy = 0; this.aim = null; this.sel = 0;
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); this.aim = [clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; });
    const off = () => { this.aim = null; }; el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
  }
  // the printed card: bevelled frame, corner pieces, name bar and text box
  drawFrame(rnd) {
    const { w, h, fr, win } = this, c = cv(w, h), g = c.getContext('2d'), [D, M, L, G] = fr.map(css), [X, Y, WW, WH] = win;
    const R = (x, y, a, b, k) => { g.fillStyle = k; g.fillRect(x, y, a, b); };
    R(0, 0, w, h, '#140810'); R(1, 1, w - 2, h - 2, D); R(2, 2, w - 4, h - 4, M); R(2, 2, w - 4, 1, L); R(2, 2, 1, h - 4, L); R(2, h - 3, w - 4, 1, D); R(w - 3, 2, 1, h - 4, D);
    for (let i = 0; i < w * h / 160; i++) { const x = 3 + rnd() * (w - 6) | 0, y = 3 + rnd() * (h - 6) | 0; R(x, y, 2, 1, rnd() < 0.5 ? css(mix(this.fr[1], this.fr[0], 0.3)) : css(mix(this.fr[1], this.fr[2], 0.25))); }
    const dark = css(mix(this.fr[0], [16, 8, 14], 0.72)), dk2 = css(mix(this.fr[0], [16, 8, 14], 0.5));
    R(5, 5, w - 10, h - 10, '#140810'); R(6, 6, w - 12, h - 12, dark); // the well everything sits in
    const by = Y + WH + 2; R(6, by, w - 12, 1, M); R(6, by + 1, w - 12, 1, D);
    for (let y = by + 2; y < h - 6; y += 2) if (((y - by) / 2) % 2) R(6, y, w - 12, 1, dk2);
    R(X - 2, Y - 2, WW + 4, WH + 4, '#140810'); R(X - 1, Y - 1, WW + 2, WH + 2, L); R(X - 1, Y + WH, WW + 2, 1, D); R(X + WW, Y - 1, 1, WH + 2, D);
    for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [w - 1, 0, -1, 1], [0, h - 1, 1, -1], [w - 1, h - 1, -1, -1]]) { // corner caps with a gem
      const P = (x, y, a, b, k) => R(sx > 0 ? cx + x : cx - x - a + 1, sy > 0 ? cy + y : cy - y - b + 1, a, b, k);
      P(1, 1, 9, 9, '#140810'); P(2, 2, 7, 7, M); P(2, 2, 7, 1, L); P(2, 2, 1, 7, L); P(8, 3, 1, 6, D); P(3, 8, 6, 1, D); P(4, 4, 3, 3, G); P(5, 5, 2, 2, L);
      P(9, 2, 5, 3, '#140810'); P(9, 2, 4, 2, L); P(2, 9, 3, 5, '#140810'); P(2, 9, 2, 4, L);
      P(0, 0, 2, 1, 'rgba(0,0,0,1)'); g.clearRect(sx > 0 ? 0 : w - 2, sy > 0 ? 0 : h - 1, 2, 1); g.clearRect(sx > 0 ? 0 : w - 1, sy > 0 ? 0 : h - 2, 1, 2);
    }
    return c;
  }
  // light every shape once, then print: dither decides which pixels of a lit shape catch it
  shine(d, W, H, p, ox, oy, x0, y0, w, h, k, test) {
    const n = p.sh.length, tone = this.tone || (this.tone = []), amp = [];
    for (let i = 1; i < n; i++) {
      const s = p.sh[i], [hue, v] = grate(s.phi, this.tx, this.ty, s.x, s.y), a = (s.hot ? 0.45 + v * 0.6 : v) * k * s.g;
      amp[i] = a; const st = a > 0.8 ? 3 : a > 0.52 ? 2 : a > 0.26 ? 1 : 0;
      tone[i] = this.ramp ? this.ramp[st] : SPECTRUM[hue][st];
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const i = p.id[(y + oy) * p.w + x + ox]; if (!i || amp[i] < 0.12) continue;
      if (amp[i] + 0.12 < BAYER[(y & 3) * 4 + (x & 3)] || (test && !test(X, Y))) continue;
      const q = (Y * W + X) * 4, c = tone[i]; d[q] = c[0]; d[q + 1] = c[1]; d[q + 2] = c[2];
    }
  }
  draw(t) {
    const { g, w, h, win: [X, Y, WW, WH], tx, ty } = this, off = (z) => [Math.round(PAD - tx * z), Math.round(PAD - ty * z)];
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, w, h); g.drawImage(this.frame, 0, 0);
    g.save(); g.beginPath(); g.rect(X, Y, WW, WH); g.clip();
    const lay = (c, z) => { const [a, b] = off(z); g.drawImage(c, X - a, Y - b); };
    lay(this.sc.sky, -3); lay(this.sc.far, -1.5);
    if (this.foil.length) {
      const im = g.getImageData(X, Y, WW, WH);
      const M = this.hush || (this.hush = Uint8Array.from({ length: WW * WH }, (_, i) => { const x = i % WW, y = i / WW | 0; return Math.hypot((x - WW / 2) / WW, (y - WH / 2) / WH) * 2.1 > BAYER[(x & 3) * 4 + (y & 3)] ? 1 : 0; })); // thin the foil out behind the icon
      const hush = (x, y) => M[y * WW + x];
      this.foil.forEach((p, i) => { const [a, b] = off(-3 + i * 3); this.shine(im.data, WW, WH, p, a, b, 0, 0, WW, WH, this.F.k * (1 - i * 0.08), hush); });
      g.putImageData(im, X, Y); // putImageData ignores the clip, but it is exactly the window
    }
    lay(this.sc.near, 2);
    const bob = still.matches ? 0 : Math.round(Math.sin(t * 1.7 + this.i) * 1.2), a = this.art, ax = Math.round(X + WW / 2 - a.width / 2 + tx * 4), ay = Math.round(Y + WH / 2 - a.height / 2 + ty * 4 + bob);
    g.globalAlpha = 0.5; g.drawImage(this.shadow, ax - Math.round(tx * 5) + 2, ay - Math.round(ty * 4) + 4 - bob); g.globalAlpha = 1;
    g.drawImage(a, ax, ay);
    for (const [mx, my, s, ph] of this.motes) { // dust in front of the picture
      const y = Y + (((my - t * 5 * s) % WH) + WH) % WH, x = X + mx + Math.sin(t * s + ph) * 3 + tx * 7;
      if (Math.sin(t * 2.4 * s + ph) > -0.2) { g.fillStyle = css(this.fr[3]); g.fillRect(x | 0, y | 0, 1, 1); }
    }
    g.restore();
    if (this.rim) { // foil on the frame only, never on the text
      const im = g.getImageData(0, 0, w, h);
      this.shine(im.data, w, h, this.rim, 0, 0, 0, 0, w, h, this.F.k * 0.72, (x, y) => (x > 1 && y > 1 && x < w - 2 && y < h - 2) && (x < 5 || y < 5 || x >= w - 5 || y >= h - 5));
      g.putImageData(im, 0, 0);
    }
    // a faint, soft sheen that drifts with the lean (kept gentle: the old hard band was jarring). none for reduced motion
    if (still.matches) return;
    const gx = (tx * 0.5 + ty * 0.2 + 0.5) * (w + h) * 0.8;
    for (const [o, n, al] of [[0, 3, 0.03], [3, 5, 0.06], [8, 3, 0.03]]) {
      g.fillStyle = `rgba(255,250,235,${al})`;
      for (let y = 3; y < h - 3; y++) { const b = Math.round(gx - y * 0.6), x0 = Math.max(3, b + o), x1 = Math.min(w - 3, b + o + n); if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1); }
    }
  }
  step(dt, t) {
    const idle = still.matches ? [0.12, -0.1] : [Math.sin(t * 0.45 + this.i * 1.4) * 0.2, Math.cos(t * 0.35 + this.i * 1.1) * 0.14];
    const focus = document.activeElement === this.el && !this.aim, to = this.aim || (focus ? [Math.sin(t * 0.8) * 0.35, Math.cos(t * 0.6) * 0.25] : idle);
    this.vx += ((to[0] - this.tx) * 110 - this.vx * 15) * dt; this.vy += ((to[1] - this.ty) * 110 - this.vy * 15) * dt;
    this.tx += this.vx * dt; this.ty += this.vy * dt;
    this.el.style.setProperty('--rx', `${(-this.ty * 11).toFixed(2)}deg`); this.el.style.setProperty('--ry', `${(this.tx * 13).toFixed(2)}deg`);
    this.draw(t);
  }
}
function silhouette(c) { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0410'; g.fillRect(0, 0, o.width, o.height); return o; }

// Bring every card in a panel to life; stops by itself when the panel closes.
export function liveCards(panel, cards) {
  const els = [...panel.querySelectorAll('.card')]; let list = null, t0 = 0, last = 0;
  const tick = (now) => {
    if (!els[0] || !els[0].isConnected) return;
    if (!list || list[0].w !== Math.max(40, Math.round(els[0].clientWidth / 2)) || list[0].h !== Math.max(60, Math.round(els[0].clientHeight / 2))) { // first frame, rotate, or late fonts
      list = els.map((el, i) => new Card(el, cards[i], i));
    }
    if (!t0) t0 = now;
    // ~30fps is plenty for a card and halves the cost of the old ~60fps tick
    if (now - last > 32) { const dt = Math.min(0.05, (now - last) / 1000); last = now; for (const c of list) c.step(dt, (now - t0) / 1000); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
