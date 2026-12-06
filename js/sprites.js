// Procedural pixel sprites, drawn once at boot into tiny canvases (no image downloads).
import { TAU, cv } from './util.js';

function crisp(c) {
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] < 110 ? 0 : 255;
  g.putImageData(d, 0, 0);
  return c;
}
function mk(w, h, f, frame) { const c = cv(w, h), g = c.getContext('2d'); f(g, frame, w, h); return crisp(c); }
function flip(c) { const o = cv(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }
function white(c) { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); return o; }

export const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const E = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
export const P = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
const L = (g, x0, y0, x1, y1, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

export const S = {};
function add(name, w, h, fn, frames = 1, ol = false) {
  const fr = [];
  for (let i = 0; i < frames; i++) fr.push(ol ? outline(mk(w, h, fn, i)) : mk(w, h, fn, i));
  S[name] = { w, h, f: fr.map((c) => [c, flip(c)]), wf: fr.map((c) => { const x = white(c); return [x, flip(x)]; }) };
}
// draw anchored at bottom-centre
export function spr(ctx, name, x, y, frame = 0, flipX = false, flash = false, scale = 1) {
  const s = S[name];
  const fr = s[flash ? 'wf' : 'f'][frame % s.f.length][flipX ? 1 : 0];
  const w = s.w * scale, h = s.h * scale;
  ctx.drawImage(fr, Math.round(x - w / 2), Math.round(y - h), w, h);
}
export function portrait(name, scale = 5) {
  const s = S[name], src = s.f[0][0], c = cv(s.w * scale, s.h * scale), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

// ---------- characters ----------
// Chunky chibi look from the reference art: big shouting head, barrel chest,
// dome pauldrons with gold trim, shaded red plate, dark outline (added in add()).
const C = {
  red: '#b8241a', redHi: '#ec4a36', redLo: '#7a140c', redDk: '#3a0806',
  gold: '#e3a83a', goldHi: '#ffe08a', goldLo: '#8a5418',
  skin: '#eba57c', skinLo: '#c27650', stub: '#9a6a52', hair: '#2a1610', hairHi: '#55301c',
};
function head(g, angry) { // big head, centred x=16, y 0..16
  E(g, 16, 5, 7.5, 5, C.hair); R(g, 12, 0, 6, 1, C.hairHi); R(g, 10, 2, 2, 1, C.hairHi);
  E(g, 16, 9.5, 6.5, 6, C.skin); E(g, 21, 10, 1.6, 4.5, C.skinLo);
  R(g, 9, 9, 1, 3, C.skinLo); R(g, 22, 9, 1, 3, C.skinLo);
  E(g, 16, 13.2, 6, 2.6, C.stub);
  if (angry) {
    P(g, [9.5, 5, 15.5, 7.5, 15.5, 9.2, 9.5, 7.2], C.hair); P(g, [22.5, 5, 16.5, 7.5, 16.5, 9.2, 22.5, 7.2], C.hair);
    R(g, 11, 9, 3, 1, '#fff'); R(g, 18, 9, 3, 1, '#fff'); R(g, 13, 9, 1, 1, '#111'); R(g, 18, 9, 1, 1, '#111');
    R(g, 15, 10, 2, 2, C.skinLo);
    E(g, 16, 13.4, 3.2, 2.4, '#4a0606'); R(g, 14, 11, 4, 1, '#fff'); R(g, 15, 15, 2, 1, '#c8403a');
  } else {
    R(g, 11, 7, 4, 1, C.hair); R(g, 17, 7, 4, 1, C.hair);
    R(g, 12, 9, 2, 2, '#fff'); R(g, 18, 9, 2, 2, '#fff'); R(g, 13, 9, 1, 2, '#111'); R(g, 18, 9, 1, 2, '#111');
    R(g, 15, 10, 2, 2, C.skinLo);
    R(g, 14, 13, 4, 1, '#7a2a1a'); R(g, 13, 12, 1, 1, '#7a2a1a'); R(g, 18, 12, 1, 1, '#7a2a1a');
  }
}
function pauldron(g, x) {
  E(g, x, 15, 5.5, 5, C.gold); E(g, x, 14, 5.5, 4.5, C.red);
  E(g, x - 1.5, 12.5, 2.5, 1.6, C.redHi); R(g, x, 16, 1, 1, C.goldHi);
}
function armourBody(g) { // torso, belt, arms, pauldrons, gorget
  R(g, 3, 18, 5, 5, C.redLo); R(g, 3, 20, 5, 1, C.gold); R(g, 2, 22, 6, 3, C.red); R(g, 2, 22, 6, 1, C.redHi);
  R(g, 24, 18, 5, 5, C.redLo); R(g, 24, 20, 5, 1, C.gold); R(g, 24, 22, 6, 3, C.red); R(g, 24, 22, 6, 1, C.redHi);
  E(g, 16, 19, 9, 7, C.red); E(g, 12.5, 16.5, 4, 2.6, C.redHi); R(g, 8, 22, 16, 2, C.redLo);
  E(g, 16, 19, 3.6, 3.6, C.gold); E(g, 16, 19, 2.2, 2.2, '#ff6a1a'); R(g, 15, 18, 2, 2, C.goldHi);
  R(g, 8, 24, 16, 3, C.goldLo); R(g, 8, 24, 16, 1, C.gold); R(g, 14, 24, 4, 3, C.goldHi); R(g, 15, 25, 2, 1, C.goldLo);
  pauldron(g, 6); pauldron(g, 26);
  R(g, 10, 13, 12, 3, C.goldLo); R(g, 10, 13, 12, 1, C.gold);
}
function legs(g, f, skin) {
  const a = f === 1 ? 1 : 0, b = 1 - a;
  for (const [x, l] of [[9, a], [17, b]]) {
    if (skin) { R(g, x + 1, 27, 4, 4 - l, C.skin); R(g, x, 31 - l, 6, 2, '#6a4a2a'); continue; }
    R(g, x, 26, 6, 4, C.red); R(g, x, 26, 2, 4, C.redHi); R(g, x + 1, 28, 4, 1, C.gold);
    R(g, x - 1, 30 - l, 8, 3, '#2a1a1c'); R(g, x, 30 - l, 6, 1, '#5a4a4c');
  }
}
function dacius(g, f) { legs(g, f); armourBody(g); head(g, true); } // 32x36 (drawn 1px down) armoured
function casual(g, f) { // 32x36, armour off (garden only)
  legs(g, f, true);
  R(g, 9, 23, 14, 5, '#3b5bab');
  E(g, 7, 19, 2.5, 5, C.skin); E(g, 25, 19, 2.5, 5, C.skin);
  E(g, 16, 19, 8, 6, '#f2efe6'); R(g, 11, 15, 10, 10, '#ff8fb0'); E(g, 16, 20, 2, 2, '#ffd23a'); R(g, 17, 19, 1, 1, '#ff7a1a');
  head(g, false);
}
function armorStand(g) { // 32x36
  R(g, 15, 10, 2, 24, '#7a5030'); R(g, 9, 33, 14, 2, '#5a3820');
  armourBody(g); E(g, 16, 10, 2.5, 2.5, '#8a6040');
}
function outline(c, col = '#140404') {
  const g = c.getContext('2d'), w = c.width, h = c.height, d = g.getImageData(0, 0, w, h), a = d.data, o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (a[(y * w + x) * 4 + 3]) continue;
    const on = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && a[(yy * w + xx) * 4 + 3];
    if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) o[y * w + x] = 1;
  }
  const r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
  for (let i = 0; i < o.length; i++) if (o[i]) { a[i * 4] = r; a[i * 4 + 1] = gg; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0);
  return c;
}
function queen(g) { // 20x30
  E(g, 10, 7, 6, 6, '#f4d35e');
  P(g, [3, 29, 17, 29, 13, 12, 7, 12], '#5b7fd6'); R(g, 4, 27, 12, 2, '#fff'); R(g, 9, 13, 2, 14, '#e8eefc');
  R(g, 5, 13, 2, 7, '#f5c8a0'); R(g, 13, 13, 2, 7, '#f5c8a0');
  R(g, 3, 7, 3, 11, '#f4d35e'); R(g, 14, 7, 3, 11, '#f4d35e');
  R(g, 7, 5, 6, 6, '#f5c8a0');
  R(g, 8, 7, 1, 1, '#2a4a8a'); R(g, 11, 7, 1, 1, '#2a4a8a'); R(g, 9, 9, 2, 1, '#c04a5a');
  R(g, 7, 4, 6, 2, '#f4d35e');
  R(g, 7, 2, 6, 2, '#ffcf3a'); R(g, 7, 0, 1, 2, '#ffcf3a'); R(g, 9, 0, 2, 2, '#ffcf3a'); R(g, 12, 0, 1, 2, '#ffcf3a'); R(g, 9, 2, 2, 1, '#e0304a');
}
function princess(g) { // 16x24
  E(g, 8, 6, 5.5, 5.5, '#d2401f'); R(g, 2, 6, 3, 10, '#d2401f'); R(g, 11, 6, 3, 10, '#d2401f');
  P(g, [2, 23, 14, 23, 11, 11, 5, 11], '#e86aa8'); R(g, 3, 21, 10, 2, '#ffd0e4'); E(g, 8, 15, 1.5, 1.5, '#ffd23a');
  R(g, 5, 4, 6, 6, '#f8d0b0');
  R(g, 6, 6, 1, 1, '#2a7a3a'); R(g, 9, 6, 1, 1, '#2a7a3a'); R(g, 7, 8, 2, 1, '#d04060'); R(g, 5, 7, 1, 1, '#e09070'); R(g, 10, 7, 1, 1, '#e09070');
  R(g, 5, 3, 6, 2, '#d2401f'); R(g, 6, 1, 4, 2, '#cfd8ff'); R(g, 7, 0, 2, 1, '#cfd8ff');
}
// ---------- demons ----------
function imp(g, f) { // 14x15
  const a = f === 1 ? 1 : 0;
  R(g, 4, 12, 2, 3 - a, '#6a1208'); R(g, 8, 12, 2, 2 + a, '#6a1208');
  R(g, 1, 9, 3, 1, '#c8331f'); R(g, 0, 8, 1, 1, '#c8331f');
  E(g, 7, 9.5, 4.5, 3.5, '#c8331f'); E(g, 7, 10.5, 2.5, 2, '#e8603a');
  E(g, 7, 5, 4, 3.5, '#d03a24');
  R(g, 3, 1, 1, 3, '#f0d8a0'); R(g, 10, 1, 1, 3, '#f0d8a0');
  R(g, 5, 4, 1, 2, '#ffe23a'); R(g, 8, 4, 1, 2, '#ffe23a'); R(g, 5, 7, 4, 1, '#3a0805'); R(g, 6, 7, 1, 1, '#fff');
  R(g, 11, 5 + a, 1, 5, '#cfd3da'); R(g, 11, 10 + a, 1, 2, '#5a3a20');
}
function slime(g, f) { // 16x12
  const w = f ? 7.5 : 6.5, h = f ? 3.8 : 4.6;
  E(g, 8, 11 - h, w, h, '#ff6a1a'); E(g, 8, 10.5 - h, w - 2, h - 1.5, '#ffa03a');
  R(g, 4, 6, 2, 1, '#fff2a0'); R(g, 6, 8, 1, 1, '#3a0a00'); R(g, 10, 8, 1, 1, '#3a0a00');
}
function bat(g, f) { // 16x10
  if (f === 0) { P(g, [6, 4, 0, 0, 1, 6, 4, 6], '#e8602a'); P(g, [10, 4, 16, 0, 15, 6, 12, 6], '#e8602a'); }
  else { P(g, [6, 5, 0, 9, 2, 3], '#c84a1a'); P(g, [10, 5, 16, 9, 14, 3], '#c84a1a'); }
  E(g, 8, 5, 3, 3, '#3a1a2a'); R(g, 6, 1, 1, 2, '#3a1a2a'); R(g, 9, 1, 1, 2, '#3a1a2a');
  R(g, 7, 4, 1, 1, '#ffe23a'); R(g, 9, 4, 1, 1, '#ffe23a');
}
function skel(g, f) { // 14x19
  const a = f === 1 ? 1 : 0;
  R(g, 5, 14, 1, 5 - a, '#e8e2d0'); R(g, 8, 14, 1, 4 + a, '#e8e2d0');
  R(g, 4, 8, 6, 6, '#d8d2c0'); R(g, 4, 10, 6, 1, '#6a5a50'); R(g, 4, 12, 6, 1, '#6a5a50'); R(g, 6, 8, 2, 6, '#e8e2d0');
  R(g, 2, 8, 3, 3, '#8a1a20'); R(g, 9, 8, 3, 3, '#8a1a20');
  E(g, 7, 4.5, 3.5, 3.5, '#efe9d8'); R(g, 5, 4, 2, 2, '#2a0a0a'); R(g, 8, 4, 2, 2, '#2a0a0a'); R(g, 5, 4, 1, 1, '#ff4a1a'); R(g, 8, 4, 1, 1, '#ff4a1a');
  R(g, 6, 7, 3, 1, '#6a5a50');
  R(g, 12, 3, 1, 10, '#c0c8d0'); R(g, 11, 11, 3, 1, '#c9a14a');
}
function brute(g, f) { // 32x32
  const a = f === 1 ? 1 : 0;
  R(g, 9, 26, 5, 6 - a, '#5a2418'); R(g, 18, 26, 5, 5 + a, '#5a2418');
  E(g, 5, 18, 4, 6, '#8a3a28'); E(g, 27, 18, 4, 6, '#8a3a28');
  E(g, 16, 19, 11, 9, '#8a3a28'); E(g, 16, 21, 6, 5, '#b35a3a'); R(g, 6, 15, 20, 2, '#5a2a18');
  P(g, [8, 6, 4, 0, 10, 4], '#e8e2d0'); P(g, [24, 6, 28, 0, 22, 4], '#e8e2d0');
  E(g, 16, 9, 6.5, 6, '#e8e2d0'); R(g, 12, 8, 3, 3, '#2a0000'); R(g, 17, 8, 3, 3, '#2a0000');
  R(g, 13, 9, 1, 1, '#ff3a1a'); R(g, 18, 9, 1, 1, '#ff3a1a'); R(g, 13, 13, 6, 2, '#2a0000'); R(g, 14, 13, 1, 1, '#fff'); R(g, 17, 13, 1, 1, '#fff');
  R(g, 28, 4, 2, 22, '#5a3a20'); P(g, [28, 5, 32, 2, 32, 14, 28, 11], '#b0b8c0'); R(g, 31, 3, 1, 10, '#e8eef4');
}
function whelp(g, f) { // 22x17
  if (f === 0) { P(g, [9, 8, 2, 0, 5, 9], '#c05ad0'); P(g, [13, 8, 20, 0, 17, 9], '#c05ad0'); }
  else { P(g, [9, 9, 1, 14, 6, 7], '#a04ab0'); P(g, [13, 9, 21, 14, 16, 7], '#a04ab0'); }
  P(g, [8, 11, 1, 16, 7, 13], '#7a3ab0');
  E(g, 11, 11, 5, 4, '#7a3ab0'); E(g, 11, 12, 3, 2, '#e0a040');
  E(g, 11, 6, 3.5, 3, '#8a4ac0'); R(g, 8, 2, 1, 2, '#e8e2d0'); R(g, 13, 2, 1, 2, '#e8e2d0');
  R(g, 9, 5, 1, 1, '#ffe23a'); R(g, 12, 5, 1, 1, '#ffe23a'); R(g, 10, 8, 2, 1, '#ff8a2a');
}
function dragon(g, f) { // 112x84 — Scorchmaw
  const tipY = f === 0 ? 2 : 22, midY = f === 0 ? 20 : 34;
  const wc = '#5a0f1a', wb = '#2a0508', bc = '#a8202a', bd = '#6a1018';
  P(g, [50, 34, 26, tipY + 6, 3, tipY, 10, midY + 14, 20, midY + 10, 26, midY + 22, 36, midY + 18, 44, 50], wc);
  P(g, [62, 34, 86, tipY + 6, 109, tipY, 102, midY + 14, 92, midY + 10, 86, midY + 22, 76, midY + 18, 68, 50], wc);
  L(g, 50, 34, 3, tipY, wb, 2); L(g, 50, 34, 20, midY + 10, wb, 2); L(g, 50, 34, 36, midY + 18, wb, 2);
  L(g, 62, 34, 109, tipY, wb, 2); L(g, 62, 34, 92, midY + 10, wb, 2); L(g, 62, 34, 76, midY + 18, wb, 2);
  P(g, [50, 60, 62, 60, 72, 72, 86, 78, 76, 82, 60, 72], bd); P(g, [82, 74, 94, 72, 88, 84], '#e0a040');
  E(g, 44, 66, 5, 6, bd); E(g, 68, 66, 5, 6, bd); R(g, 40, 71, 8, 2, '#e8e2d0'); R(g, 64, 71, 8, 2, '#e8e2d0');
  E(g, 56, 50, 15, 18, bc); E(g, 56, 54, 8, 13, '#f0a040');
  for (let i = 0; i < 5; i++) R(g, 50, 46 + i * 4, 12, 1, '#c07020');
  E(g, 56, 32, 7, 9, bc);
  P(g, [47, 15, 39, 1, 51, 11], '#e8e2d0'); P(g, [65, 15, 73, 1, 61, 11], '#e8e2d0');
  E(g, 56, 21, 11, 9, '#b82a32'); E(g, 56, 27, 7, 5, '#c83a3a');
  R(g, 48, 15, 5, 1, '#4a0a10'); R(g, 59, 15, 5, 1, '#4a0a10');
  R(g, 49, 17, 4, 2, '#ffe23a'); R(g, 59, 17, 4, 2, '#ffe23a'); R(g, 51, 17, 1, 2, '#000'); R(g, 61, 17, 1, 2, '#000');
  R(g, 53, 27, 1, 1, '#3a0000'); R(g, 58, 27, 1, 1, '#3a0000');
  R(g, 51, 30, 10, 2, '#3a0000'); R(g, 52, 30, 8, 1, '#ff8a2a'); R(g, 51, 29, 1, 2, '#fff'); R(g, 60, 29, 1, 2, '#fff');
}
// ---------- pickups ----------
function duck(g) { // 12x11
  E(g, 5, 7, 4.5, 3.5, '#ffcc2a'); E(g, 8, 4, 2.8, 2.8, '#ffcc2a'); R(g, 10, 4, 2, 2, '#ff7a1a');
  R(g, 8, 3, 1, 1, '#111'); R(g, 2, 5, 2, 1, '#fff2a0'); E(g, 4.5, 7.5, 2, 1.4, '#e8a81a');
}
const gem = (col, hi) => (g) => { P(g, [3, 0, 6, 3.5, 3, 7, 0, 3.5], col); R(g, 2, 2, 1, 2, hi); };
function heart(g) { E(g, 2.5, 2.5, 2.5, 2.5, '#ff3a5a'); E(g, 6.5, 2.5, 2.5, 2.5, '#ff3a5a'); P(g, [0, 3, 9, 3, 4.5, 8], '#ff3a5a'); R(g, 2, 1, 1, 1, '#fff'); }
function chest(g) { R(g, 0, 3, 14, 9, '#7a4a20'); R(g, 0, 3, 14, 3, '#9a6a30'); R(g, 0, 6, 14, 1, '#c9a14a'); R(g, 6, 5, 2, 3, '#ffcf3a'); R(g, 0, 3, 1, 9, '#c9a14a'); R(g, 13, 3, 1, 9, '#c9a14a'); }

// Black Telecaster: slab body, single cutaway, white pickguard, maple neck, 6-in-line headstock. 12x30
function telecaster(g) {
  P(g, [5, 0, 10, 1, 10, 6, 7, 7, 5, 7], '#e8c47a'); for (const y of [1, 2.6, 4.2]) R(g, 10, y, 2, 1, '#d8d8e0');
  R(g, 5, 7, 2, 10, '#e8c47a'); for (let y = 8.5; y < 17; y += 2) R(g, 5, y, 2, 0.7, '#9a7234');
  R(g, 1, 16, 4, 1, '#141414'); R(g, 1, 17, 7, 1, '#141414'); R(g, 0, 18, 9, 1, '#141414'); R(g, 0, 19, 12, 9, '#141414'); R(g, 1, 28, 10, 1, '#141414'); R(g, 2, 29, 8, 1, '#141414');
  R(g, 9, 18, 2, 1, '#141414'); R(g, 0, 19, 1, 7, '#44444c'); R(g, 1, 16, 3, 1, '#44444c');
  P(g, [2, 17.5, 7, 17, 7.5, 20, 6, 22, 2, 21], '#f2eee2');
  R(g, 5, 17.5, 2, 2, '#d0d0d8');
  R(g, 3, 23, 6, 3.5, '#c8c8d0'); R(g, 4, 23.3, 3, 1.4, '#202020'); R(g, 4, 25.5, 4, 0.7, '#80808a');
  R(g, 9.5, 21, 2, 6, '#c8c8d0'); R(g, 10, 22, 1, 1, '#202020'); R(g, 10, 25, 1, 1, '#202020');
  R(g, 5.7, 1, 0.7, 25, '#f6f6f6');
}
// David C CD in an open jewel case. 14x14
function cd(g) {
  R(g, 0, 1, 14, 12, '#2a2a3a'); R(g, 1, 2, 12, 10, '#7a5aff'); R(g, 1, 2, 12, 2, '#a88aff');
  E(g, 7, 7, 5.5, 5.5, '#d8d8e0'); E(g, 5.5, 5.5, 2.5, 1.6, '#ff9ad0'); E(g, 8.5, 8.6, 2.4, 1.5, '#9ae0ff'); E(g, 8.8, 5, 1.6, 1, '#fff2a0');
  E(g, 7, 7, 1.6, 1.6, '#2a2a3a'); E(g, 7, 7, 0.7, 0.7, '#d8d8e0');
}
function pot(g) { // 10x11 clay urn
  E(g, 5, 7, 4.5, 3.8, '#a0522d'); R(g, 3, 1, 4, 3, '#a0522d'); R(g, 2, 0, 6, 2, '#c87a4a');
  E(g, 5, 7, 4.5, 1, '#e3a83a'); R(g, 2, 5, 1, 3, '#d88a5a'); E(g, 5, 10, 3, 1, '#6a3018');
}
function altar(g, f) { // 18x20 rage altar (frame 1 = spent)
  R(g, 2, 12, 14, 8, '#5a4a4a'); R(g, 0, 18, 18, 2, '#3a2a2a'); R(g, 2, 12, 14, 2, '#7a6a6a'); R(g, 4, 15, 10, 1, '#3a2a2a');
  R(g, 5, 8, 8, 4, '#4a3a3a'); E(g, 9, 7, 4, 3, f ? '#6a5a5a' : '#e8e2d0'); R(g, 7, 6, 1, 2, '#1a0a0a'); R(g, 10, 6, 1, 2, '#1a0a0a');
  if (!f) { P(g, [5, 6, 9, 0, 13, 6], '#ff5a1a'); P(g, [7, 6, 9, 2, 11, 6], '#ffcf4a'); }
}
export function buildSprites() {
  add('guitar', 12, 30, telecaster, 1, true);
  add('pot', 10, 11, pot, 1, true);
  add('cd', 14, 14, cd, 1, true);
  add('altar', 18, 20, altar, 2, true);
  add('dacius', 32, 36, (g, f) => { g.translate(0, 1); dacius(g, f); }, 2, true);
  add('casual', 32, 36, (g, f) => { g.translate(0, 1); casual(g, f); }, 2, true);
  add('armorstand', 32, 36, armorStand, 1, true);
  add('queen', 20, 30, queen);
  add('princess', 16, 24, princess);
  add('imp', 14, 15, imp, 2);
  add('slime', 16, 12, slime, 2);
  add('bat', 16, 10, bat, 2);
  add('skel', 14, 19, skel, 2);
  add('brute', 32, 32, brute, 2);
  add('whelp', 22, 17, whelp, 2);
  add('dragon', 112, 84, dragon, 2);
  add('duck', 12, 11, duck);
  add('gem0', 7, 7, gem('#ff4a3a', '#ffd0c0'));
  add('gem1', 7, 7, gem('#b05aff', '#f0d0ff'));
  add('gem2', 7, 7, gem('#3ae0ff', '#e0ffff'));
  add('heart', 9, 8, heart);
  add('chest', 14, 12, chest);
  // recoloured variants (golden demon for the Golden Chase, dragon gauntlet bosses)
  tint('brute', 'golden', '#ffd23a', 0.62);
  tint('dragon', 'dragon_frost', '#4ac8ff', 0.5);
  tint('dragon', 'dragon_gold', '#ffcf3a', 0.55);
  tint('whelp', 'whelp_frost', '#4ac8ff', 0.5);
  tint('whelp', 'whelp_gold', '#ffcf3a', 0.55);
}
// copy a sprite and wash it with a colour (keeps shading, swaps the palette)
export function tint(src, name, color, alpha) {
  const s = S[src];
  const tf = (c) => { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, o.width, o.height); return o; };
  S[name] = { w: s.w, h: s.h, f: s.f.map(([a]) => { const t = tf(a); return [t, flip(t)]; }), wf: s.wf };
}

// Gerald: chunky rotary minigun with gold bands, dark-outlined like the sprites.
const GUN = [
  [-8, -1, 3, 5, '#2a2a30'], [-6, -4, 9, 9, '#3a3a44'], [-5, -4, 2, 9, '#e3a83a'], [-6, -4, 9, 1, '#5a5a66'],
  [3, -3.5, 12, 7, '#6a6a76'], [3, -3.5, 12, 1, '#a4a4b2'], [3, -1, 12, 1, '#2a2a32'], [3, 1.5, 12, 1, '#2a2a32'],
  [8, -4.5, 2, 9, '#e3a83a'], [14, -4, 3, 8, '#4a4a54'], [15, -2, 2, 1, '#111'], [15, 1, 2, 1, '#111'],
];
export function drawGun(ctx, x, y, ang, flash) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (Math.abs(ang) > Math.PI / 2) ctx.scale(1, -1);
  ctx.fillStyle = '#140404';
  for (const [px, py, w, h] of GUN) ctx.fillRect(px - 1, py - 1, w + 2, h + 2);
  for (const [px, py, w, h, c] of GUN) R(ctx, px, py, w, h, c);
  if (flash) {
    P(ctx, [17, -6, 30, 0, 17, 6, 20, 0], '#ff9a2a');
    P(ctx, [17, -3, 25, 0, 17, 3], '#ffe27a'); P(ctx, [18, -1.5, 22, 0, 18, 1.5], '#fff');
  }
  ctx.restore();
}
