// Procedural pixel sprites, drawn once at boot into tiny canvases (no image downloads).
import { TAU, cv } from './util.js';
import { FOES } from './foes.js';
import { HATS, SHOTS, VENDORS, PARTY_FOES } from './partyart.js';
import { SKINS } from './shop.js';
import { save } from './save.js';
import { icon } from './icons.js';

function crisp(c) {
  const g = c.getContext('2d');
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] < 110 ? 0 : 255;
  g.putImageData(d, 0, 0);
  return c;
}
function mk(w, h, f, frame) { const c = cv(w, h), g = c.getContext('2d', { willReadFrequently: true }); f(g, frame, w, h); return crisp(c); } // crisp() reads it back
// mk() draws on a CPU canvas so crisp()/outline() can read it back cheaply; the finished frame is copied to an
// ordinary canvas, which the browser keeps on the GPU for the thousands of draws per second.
function gpu(c) { const o = cv(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o; }
function flip(c) { const o = cv(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o; }
function white(c) { const o = cv(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); return o; }

export const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
export const E = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
export const P = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
const L = (g, x0, y0, x1, y1, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

export const S = {};
function add(name, w, h, fn, frames = 1, ol = false) {
  const fr = [];
  for (let i = 0; i < frames; i++) fr.push(gpu(ol ? outline(mk(w, h, fn, i)) : mk(w, h, fn, i)));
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
// dome pauldrons with trim, shaded plate, dark outline (added in add()). L = a hero `look` (characters.js).
let LK = {};
function head(g, angry, dungeon) { // big head, centred x=16, y 0..16
  const hs = LK.hairStyle || 'short';
  if (LK.smile) angry = false; // BBear never frowns, not even in the dungeon
  if (hs === 'mullet') { R(g, 8, 6, 3, 11, LK.hair); R(g, 21, 6, 3, 11, LK.hair); R(g, 9, 14, 14, 3, LK.hair); }
  if (hs === 'buzz') { E(g, 16, 5.5, 7, 4, LK.hair); R(g, 12, 2, 6, 1, LK.hairHi); }
  else if (hs === 'bald') { E(g, 16, 5.6, 6.6, 5, LK.skin); E(g, 20, 6, 2.4, 3.6, LK.skinLo); E(g, 15.5, 5.8, 5.4, 4.4, LK.skin); R(g, 12, 2, 3, 1, '#ffe6d0'); R(g, 11, 3, 1, 2, '#ffe6d0'); }
  else { E(g, 16, 5, 7.5, 5, LK.hair); R(g, 12, 0, 6, 1, LK.hairHi); R(g, 10, 2, 2, 1, LK.hairHi); }
  if (hs === 'spiky') { P(g, [9, 4, 10, -1, 13, 2], LK.hair); P(g, [13, 2, 15, -2, 17, 1], LK.hair); P(g, [17, 1, 20, -2, 21, 2], LK.hair); P(g, [20, 2, 23, 0, 23, 5], LK.hair); }
  E(g, 16, 9.5, 6.5, 6, LK.skin); E(g, 21, 10, 1.6, 4.5, LK.skinLo);
  R(g, 9, 9, 1, 3, LK.skinLo); R(g, 22, 9, 1, 3, LK.skinLo);
  if (LK.beard === 'stub' || LK.beard === 'two') E(g, 16, 13.2, 6, 2.6, LK.stub);
  if (LK.beard === 'two') { P(g, [10.5, 13, 15, 14, 12.5, 20.5], LK.stub); P(g, [21.5, 13, 17, 14, 19.5, 20.5], LK.stub); R(g, 12, 19, 1, 1, LK.hair); R(g, 19, 19, 1, 1, LK.hair); }
  if (angry) {
    P(g, [9.5, 5, 15.5, 7.5, 15.5, 9.2, 9.5, 7.2], LK.hair); P(g, [22.5, 5, 16.5, 7.5, 16.5, 9.2, 22.5, 7.2], LK.hair);
    R(g, 11, 9, 3, 1, '#fff'); R(g, 18, 9, 3, 1, '#fff'); R(g, 13, 9, 1, 1, '#111'); R(g, 18, 9, 1, 1, '#111');
    R(g, 15, 10, 2, 2, LK.skinLo);
    E(g, 16, 13.4, 3.2, 2.4, '#4a0606'); R(g, 14, 11, 4, 1, '#fff'); R(g, 15, 15, 2, 1, '#c8403a');
  } else {
    R(g, 11, 7, 4, 1, LK.hair); R(g, 17, 7, 4, 1, LK.hair);
    R(g, 12, 9, 2, 2, '#fff'); R(g, 18, 9, 2, 2, '#fff'); R(g, 13, 9, 1, 2, '#111'); R(g, 18, 9, 1, 2, '#111');
    R(g, 15, 10, 2, 2, LK.skinLo);
    if (LK.smile) { E(g, 16, 12.8, 4, 2.2, '#7a2a1a'); R(g, 13, 11, 7, 1.4, '#fff'); R(g, 15, 14, 3, 1, '#e86a6a'); R(g, 11, 11, 1, 1, '#7a2a1a'); R(g, 20, 11, 1, 1, '#7a2a1a'); }
    else { R(g, 14, 13, 4, 1, '#7a2a1a'); R(g, 13, 12, 1, 1, '#7a2a1a'); R(g, 18, 12, 1, 1, '#7a2a1a'); }
  }
  if (LK.hat) hat(g);
  if (LK.mustache === true || (LK.mustache === 'dungeon' && dungeon)) { P(g, [11, 12.5, 16, 10.6, 21, 12.5, 19, 12, 16, 11.8, 13, 12], LK.hair); R(g, 12, 11.5, 8, 1, LK.hair); }
  if (LK.santaBeard) { E(g, 16, 15, 6.6, 4.4, '#d5cdc4'); E(g, 16, 14.4, 6.4, 4, '#fbf6ea'); E(g, 12.5, 12.4, 3.4, 1.6, '#fbf6ea'); E(g, 19.5, 12.4, 3.4, 1.6, '#fbf6ea'); R(g, 12, 17, 2, 1, '#d5cdc4'); R(g, 17, 18, 2, 1, '#d5cdc4'); R(g, 14.5, 13.6, 3, 1.2, '#c8403a'); }
  if (LK.glasses) { const f = '#1a1a1a'; for (const x of [10, 17]) { R(g, x, 8, 5, 1, f); R(g, x, 11, 5, 1, f); R(g, x, 8, 1, 4, f); R(g, x + 4, 8, 1, 4, f); } R(g, 15, 9, 2, 1, f); }
}
// Event hats (shop.js skins): drawn above the head, so buildHero gives them a taller sprite
const HAT_UP = 8;
function hat(g) {
  if (LK.hat === 'santa') {
    P(g, [8.5, 4, 10, -2, 14, -6, 20, -6, 25, -2, 26.5, 3, 23, 2, 23.5, 4], '#d02a2a'); P(g, [10, 0, 14, -5, 19, -5.4, 13, -1], '#ff6a5a'); P(g, [20, -3, 25, -1, 26, 3, 23, 2], '#8a1418');
    R(g, 8, 2, 16, 4, '#fbf6ea'); R(g, 8, 5, 16, 1, '#d5cdc4'); R(g, 9, 2, 4, 1, '#ffffff'); E(g, 25.6, 4, 2.6, 2.6, '#fbf6ea'); R(g, 25, 5, 2, 1, '#d5cdc4');
  } else if (HATS[LK.hat]) HATS[LK.hat](g, LK.skin);
  else if (LK.hat === 'elf') {
    for (const s of [-1, 1]) P(g, [16 + s * 7, 8, 16 + s * 12, 6, 16 + s * 7, 12], LK.skin); // pointy ears
    P(g, [9, 4, 12, -2, 19, -7, 22, -3, 23, 4], '#2c9a4a'); P(g, [10, 3, 12.5, -1.5, 18, -5.6, 14, 2], '#6ad86a'); R(g, 8, 2, 16, 3, '#e03c32'); R(g, 8, 4, 16, 1, '#93202c'); for (let x = 9; x < 24; x += 4) R(g, x, 2, 2, 1, '#ffd24c'); E(g, 20, -6.2, 1.6, 1.6, '#ffd24c');
  }
}
function pauldron(g, x) {
  E(g, x, 15, 5.5, 5, LK.t); E(g, x, 14, 5.5, 4.5, LK.a);
  E(g, x - 1.5, 12.5, 2.5, 1.6, LK.aHi); R(g, x, 16, 1, 1, LK.tHi);
}
function emblem(g) {
  const e = LK.emblem || 'flame';
  if (e === 'cat') {
    P(g, [12.4, 18.5, 12.8, 14.6, 15, 17], '#fff'); P(g, [19.6, 18.5, 19.2, 14.6, 17, 17], '#111');
    E(g, 16, 19.5, 4, 3.4, '#fff'); E(g, 14, 19.6, 2, 3.2, '#111');
    R(g, 13.5, 19, 1, 1, '#ffe23a'); R(g, 17.5, 19, 1, 1, '#111'); R(g, 15.5, 20.5, 1, 1, '#ff8aa0');
    R(g, 11, 20, 2, 1, '#888'); R(g, 19, 20, 2, 1, '#888');
  } else if (e === 'eagle') {
    P(g, [9.5, 16.5, 16, 19.5, 22.5, 16.5, 20, 21, 16, 23, 12, 21], '#fff'); P(g, [14.5, 21.5, 16, 24.5, 17.5, 21.5], '#fff');
    E(g, 16, 17.6, 1.6, 1.5, '#fff'); R(g, 17, 17.6, 1.5, 1, '#ffcf3a'); R(g, 15.5, 17, 1, 1, '#111');
  } else if (e === 'butterfly') { // a little monarch
    for (const sx of [-1, 1]) { E(g, 16 + sx * 3, 18, 3, 2.6, '#ff8a1a'); E(g, 16 + sx * 2.5, 21.4, 2, 1.8, '#ff8a1a'); R(g, 16 + sx * 3 - 0.5, 18, 1, 1, '#1a1a1a'); R(g, 16 + sx * 5.2 - 0.5, 18, 1, 1, '#fff'); }
    R(g, 15.5, 16.5, 1, 6.5, '#1a1a1a'); R(g, 15, 15.5, 1, 1, '#1a1a1a'); R(g, 17, 15.5, 1, 1, '#1a1a1a');
  } else {
    E(g, 16, 19, 3.6, 3.6, LK.t); E(g, 16, 19, 2.2, 2.2, e === 'gem' ? LK.core : '#ff6a1a'); R(g, 15, 18, 2, 2, LK.tHi);
  }
}
// BBear: big monarch wings behind the shoulders. Black wing, orange cells between the veins, white dots on the rim.
// Points are [out from the spine, y]; f = 1 (walking) folds them in a little so they flap. Needs the wider WING_W canvas.
const WING_W = 60;
const FORE = [5, 16, 9, 8, 16, 2, 23, -1, 27, 0, 28, 4, 26, 10, 22, 16, 17, 19, 8, 19], HIND = [6, 17, 18, 18, 24, 20, 25, 25, 22, 30, 17, 32, 12, 30, 8, 25];
const CELLS = [['#ffb44a', 10, 9.5, 16, 4, 20, 2.5, 18, 6, 11, 12], ['#ff9a2a', 12, 12.5, 19, 7, 23, 5, 22, 9, 14, 14.5], ['#ff8a1a', 13, 16, 21, 11, 19, 15, 15, 17.5],
  ['#ff9a2a', 10, 19.5, 17, 20, 21, 22, 12, 22], ['#ff8a1a', 12, 23.5, 21, 23.5, 20, 27, 14, 26], ['#f0740e', 12, 27, 18, 28, 16, 30, 13, 29]];
const DOTS = [[23, 1], [26, 2], [26, 6], [24, 10], [21, 15], [23, 22], [23, 26], [20, 29], [16, 31]];
function monarchWings(g, f) {
  const k = f === 1 ? 0.84 : 1;
  for (const sx of [-1, 1]) {
    const pts = (a) => a.map((v, i) => (i % 2 ? v : 16 + sx * v * k));
    P(g, pts(FORE), '#1a1a1a'); P(g, pts(HIND), '#1a1a1a');
    for (const [c, ...a] of CELLS) P(g, pts(a), c);
    for (const [x, y] of DOTS) R(g, Math.round(16 + sx * x * k - 0.5), y, 1, 1, '#fff');
  }
}
function armourBody(g, arms = true) { // torso, belt, arms (off for the rigged in-run body), pauldrons, gorget
  if (arms) {
    R(g, 3, 18, 5, 5, LK.aLo); R(g, 3, 20, 5, 1, LK.t); R(g, 2, 22, 6, 3, LK.a); R(g, 2, 22, 6, 1, LK.aHi);
    R(g, 24, 18, 5, 5, LK.aLo); R(g, 24, 20, 5, 1, LK.t); R(g, 24, 22, 6, 3, LK.a); R(g, 24, 22, 6, 1, LK.aHi);
  }
  E(g, 16, 19, 9, 7, LK.a); E(g, 12.5, 16.5, 4, 2.6, LK.aHi); R(g, 8, 22, 16, 2, LK.aLo);
  if (LK.paint) { R(g, 11, 14, 2, 9, LK.aLo); R(g, 19, 14, 2, 9, LK.aLo); for (const [x, y, c] of [[10, 21, '#ff5ab0'], [21, 17, '#3ac8ff'], [12, 17, '#ffe23a'], [20, 22, '#5ae05a']]) R(g, x, y, 2, 1, c); } // overall straps + paint splats
  emblem(g);
  R(g, 8, 24, 16, 3, LK.tLo); R(g, 8, 24, 16, 1, LK.t); R(g, 14, 24, 4, 3, LK.tHi); R(g, 15, 25, 2, 1, LK.tLo);
  pauldron(g, 6); pauldron(g, 26);
  R(g, 10, 13, 12, 3, LK.tLo); R(g, 10, 13, 12, 1, LK.t);
}
function legs(g, f, skin) {
  const a = f === 1 ? 1 : 0, b = 1 - a;
  for (const [x, l] of [[9, a], [17, b]]) {
    if (skin) { R(g, x + 1, 27, 4, 4 - l, LK.skin); R(g, x, 31 - l, 6, 2, LK.boots === '#2a1a1c' ? '#6a4a2a' : LK.boots); continue; }
    R(g, x, 26, 6, 4, LK.a); R(g, x, 26, 2, 4, LK.aHi); R(g, x + 1, 28, 4, 1, LK.t);
    R(g, x - 1, 30 - l, 8, 3, LK.boots || '#2a1a1c'); R(g, x, 30 - l, 6, 1, '#ffffff44');
  }
}
function dacius(g, f) { if (LK.wings) monarchWings(g, f); legs(g, f); armourBody(g); head(g, true, true); } // 32x36 (drawn 1px down) armoured
function casual(g, f) { // 32x36, armour off (hub only)
  legs(g, f, true);
  R(g, 9, 23, 14, 5, '#3b5bab');
  E(g, 7, 19, 2.5, 5, LK.skin); E(g, 25, 19, 2.5, 5, LK.skin);
  E(g, 16, 19, 8, 6, LK.shirt2); R(g, 11, 15, 10, 10, LK.shirt); E(g, 16, 20, 2, 2, '#ffd23a'); R(g, 17, 19, 1, 1, '#ff7a1a');
  head(g, false, false);
}
function armorStand(g) { // 32x36
  if (LK.wings) monarchWings(g, 0);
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
function queen(g, q) { // 20x30
  const hair = q.hair, skin = q.skin || '#f5c8a0';
  E(g, 10, 7, 6, 6, hair);
  P(g, [3, 29, 17, 29, 13, 12, 7, 12], q.dress); R(g, 4, 27, 12, 2, '#fff'); R(g, 9, 13, 2, 14, '#ffffff66');
  R(g, 5, 13, 2, 7, skin); R(g, 13, 13, 2, 7, skin);
  if (!q.short) { R(g, 3, 7, 3, 11, hair); R(g, 14, 7, 3, 11, hair); } else { R(g, 3, 6, 3, 5, hair); R(g, 14, 6, 3, 5, hair); }
  R(g, 7, 5, 6, 6, skin);
  R(g, 8, 7, 1, 1, '#2a4a8a'); R(g, 11, 7, 1, 1, '#2a4a8a'); R(g, 9, 9, 2, 1, '#c04a5a');
  if (q.glasses) { R(g, 7, 6, 2, 1, '#222'); R(g, 10, 6, 3, 1, '#222'); R(g, 7, 6, 1, 3, '#222'); R(g, 12, 6, 1, 3, '#222'); R(g, 9, 7, 1, 1, '#222'); }
  R(g, 7, 4, 6, 2, hair);
  if (q.ears) { E(g, 5.5, 2.5, 2.5, 2.5, '#141414'); E(g, 14.5, 2.5, 2.5, 2.5, '#141414'); R(g, 7, 3, 6, 1, '#141414'); R(g, 9, 2, 2, 1, '#e0304a'); }
  else { R(g, 7, 2, 6, 2, '#ffcf3a'); R(g, 7, 0, 1, 2, '#ffcf3a'); R(g, 9, 0, 2, 2, '#ffcf3a'); R(g, 12, 0, 1, 2, '#ffcf3a'); R(g, 9, 2, 2, 1, '#e0304a'); }
  if (q.book) { R(g, 6, 15, 8, 6, '#7a2a3a'); R(g, 7, 15, 6, 5, '#f4ecd8'); R(g, 10, 15, 1, 5, '#7a2a3a'); }
}
function princess(g, q) { // 16x24
  const hair = q.hair, skin = q.skin || '#f8d0b0', eyes = q.eyes || '#2a3a2a';
  E(g, 8, 6, 5.5, 5.5, hair); if (!q.short) { R(g, 2, 6, 3, 10, hair); R(g, 11, 6, 3, 10, hair); }
  if (q.prince) { R(g, 4, 11, 8, 12, q.dress); R(g, 5, 11, 2, 5, skin); R(g, 9, 11, 2, 5, skin); R(g, 4, 21, 3, 3, '#3a2a1a'); R(g, 9, 21, 3, 3, '#3a2a1a'); R(g, 3, 13, 10, 2, '#ffd23a'); }
  else { P(g, [2, 23, 14, 23, 11, 11, 5, 11], q.dress); R(g, 3, 21, 10, 2, '#ffffff88'); E(g, 8, 15, 1.5, 1.5, '#ffd23a'); }
  R(g, 5, 4, 6, 6, skin);
  R(g, 6, 6, 1, 1, eyes); R(g, 9, 6, 1, 1, eyes); R(g, 7, 8, 2, 1, '#d04060'); R(g, 5, 7, 1, 1, '#e09070'); R(g, 10, 7, 1, 1, '#e09070');
  R(g, 5, 3, 6, 2, hair);
  if (q.prince) { R(g, 5, 1, 6, 2, '#ffcf3a'); R(g, 5, 0, 1, 1, '#ffcf3a'); R(g, 10, 0, 1, 1, '#ffcf3a'); }
  else { R(g, 6, 1, 4, 2, '#cfd8ff'); R(g, 7, 0, 2, 1, '#cfd8ff'); }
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
// Box Cars: two dice, both showing six. 18x12
function dice(g) {
  for (const [x, y] of [[1, 3], [9, 1]]) {
    R(g, x, y, 8, 8, '#f4f0e8'); R(g, x, y + 7, 8, 1, '#c8c0b0'); R(g, x + 7, y, 1, 8, '#d8d0c0');
    for (const dy of [1, 3, 5]) { R(g, x + 1, y + dy, 2, 1, '#c0182a'); R(g, x + 5, y + dy, 2, 1, '#c0182a'); }
  }
}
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
// icon (icons.js, keyed by emoji) -> sprite (2 frames: idle and a squash). ex: [[emoji, size k, dx k, dy k]] drawn on top.
function emoji(name, ch, w, h, o = {}) {
  const fn = (g, f) => {
    const k = f ? 0.93 : 1, sz = Math.min(w, h) * (o.fit || 0.98);
    g.save(); g.translate(w / 2, h); g.scale((o.sx || 1) * (f ? 1.04 : 1), (o.sy || 1) * k);
    const put = (e, s, x, y) => { const c = icon(e, Math.max(6, Math.round(s) - 2)); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height)); };
    put(ch, sz, 0, 0);
    for (const [e, s2, dx, dy] of o.extra || []) put(e, sz * s2, dx * sz, dy * sz);
    if (o.hat === 'fur') { E(g, 0, -sz * 0.86, sz * 0.36, sz * 0.14, '#5a3a20'); for (let i = 0; i < 14; i++) R(g, -sz * 0.34 + i * sz * 0.05, -sz * 0.98 + (i % 3), 2, 3, '#7a5432'); R(g, -sz * 0.3, -sz * 0.8, sz * 0.6, sz * 0.06, '#3a2410'); }
    g.restore();
  };
  add(name, w, h, fn, 2, o.ol !== false);
  if (o.tint) tint(name, name, o.tint, o.a || 0.5);
}
// hand-drawn hero foe art from foes.js, outlined like the hero
function art(name, key) { const [w, h, fn] = FOES[key]; add(name, w, h, fn, 2, true); }
let BASE = null;
const HERO_SPR = ['dacius', 'casual', 'armorstand', 'hero', 'caps'];
function buildHero(look) {
  LK = look;
  const w = look.wings ? WING_W : 32, ox = (w - 32) / 2, up = look.hat ? HAT_UP : 0, h = 36 + up; // wings need a wider sprite; the body stays centred
  add('dacius', w, h, (g, f) => { g.translate(ox, 1 + up); dacius(g, f); }, 2, true);
  add('casual', 32, h, (g, f) => { g.translate(0, 1 + up); casual(g, f); }, 2, true);
  add('armorstand', w, 36, (g) => { g.translate(ox, 0); armorStand(g); }, 1, true);
  add('hero', w, h, (g, f) => { g.translate(ox, 1 + up); if (look.wings) monarchWings(g, f); legs(g, f); armourBody(g, false); head(g, true, true); }, 2, true); // in-run body, arms are rigged
  buildCaps();
}
// A hero portrait for the select screen (built into a throwaway name, then restored).
export function heroPortrait(look, scale = 4) {
  const keep = HERO_SPR.map((k) => S[k]), l = LK;
  buildHero(look); const c = portrait('dacius', scale);
  HERO_SPR.forEach((k, i) => (S[k] = keep[i])); LK = l;
  return c;
}

// Another hero's full armoured sprite under a new name (Lane Siege rivals), without touching yours.
export function heroSpriteAs(look, name) {
  if (S[name]) return; const keep = HERO_SPR.map((k) => S[k]), l = LK;
  buildHero(look); S[name] = S.dacius;
  HERO_SPR.forEach((k, i) => (S[k] = keep[i])); LK = l;
}

// ---------- rigged arms ----------
// The in-run hero ('hero') has no arms baked in. Each arm is a two-bone chain (upper arm, forearm) solved
// by IK from shoulder to hand, then rasterised as crisp pixel stamps (dark outline, plate, top-left highlight)
// so it matches the outlined sprites at any angle. 'caps' is the two pauldrons cut out of the body sprite,
// drawn after the arms so the shoulder plates sit over the top of each arm.
export const ARM_UP = 6, ARM_FORE = 7, SHOULDER_X = 8, SHOULDER_Y = 16; // shoulder = (x ± 8, y - 16)
const OL = '#140404', DISC = {};
function disc(d) { // pixel disc of diameter d as row runs [dy, dx, w] around the centre pixel
  if (DISC[d]) return DISC[d];
  const r = d / 2, o = Math.floor(r), rows = [];
  for (let y = 0; y < d; y++) {
    let x0 = -1, x1 = -1;
    for (let x = 0; x < d; x++) { const cx = x + 0.5 - r, cy = y + 0.5 - r; if (cx * cx + cy * cy <= r * r + 0.3) { if (x0 < 0) x0 = x; x1 = x; } }
    if (x0 >= 0) rows.push([y - o, x0 - o, x1 - x0 + 1]);
  }
  return (DISC[d] = rows);
}
function stamp(ctx, x, y, d) { const cx = Math.round(x), cy = Math.round(y); for (const [dy, dx, w] of disc(d)) ctx.fillRect(cx + dx, cy + dy, w, 1); }
function stampLine(ctx, x0, y0, x1, y1, d, ox = 0, oy = 0) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) stamp(ctx, x0 + (x1 - x0) * i / n + ox, y0 + (y1 - y0) * i / n + oy, d);
}
// Two-bone IK. side = which way is "out" for this shoulder (-1 left, 1 right): the elbow bends outward and down.
// A hand out of reach straightens the arm and stretches it (the callers keep that rare).
export function solveArm(sx, sy, hx, hy, side) {
  const dx = hx - sx, dy = hy - sy, d = Math.hypot(dx, dy) || 0.001, U = ARM_UP, F = ARM_FORE;
  if (d >= U + F) return [sx + dx * U / (U + F), sy + dy * U / (U + F)];
  const a = (U * U - F * F + d * d) / (2 * d), h = Math.sqrt(Math.max(0, U * U - a * a)), bx = sx + dx / d * a, by = sy + dy / d * a, px = -dy / d * h, py = dx / d * h;
  const s1 = px * side + py * 0.7; // prefer the elbow out to the side and slightly down
  return s1 >= 0 ? [bx + px, by + py] : [bx - px, by - py];
}
// Upper arm + forearm + gold cuff, no hand (draw the hand with heroHand after whatever it holds).
export function heroArm(ctx, sx, sy, hx, hy, side, flash) {
  const [ex, ey] = solveArm(sx, sy, hx, hy, side), d = Math.hypot(hx - ex, hy - ey) || 1, cx = hx - (hx - ex) / d * 2, cy = hy - (hy - ey) / d * 2;
  const c = flash ? () => '#fff' : (k) => k;
  ctx.fillStyle = c(OL); stampLine(ctx, sx, sy, ex, ey, 7); stampLine(ctx, ex, ey, hx, hy, 7);
  ctx.fillStyle = c(LK.aLo); stampLine(ctx, sx, sy, ex, ey, 5);
  ctx.fillStyle = c(LK.a); stampLine(ctx, sx, sy, ex, ey, 2, -1, -1); stampLine(ctx, ex, ey, hx, hy, 5);
  ctx.fillStyle = c(LK.aHi); stampLine(ctx, ex, ey, cx, cy, 2, -1, -1);
  ctx.fillStyle = c(LK.t); stampLine(ctx, cx, cy, hx, hy, 5);
  ctx.fillStyle = c(LK.tHi); stampLine(ctx, cx, cy, hx, hy, 1, -1, -1);
}
// Armoured fist, as wide as the forearm: plate with a lit top-left knuckle row and a dark grip line.
export function heroHand(ctx, x, y, flash) {
  const X = Math.round(x), Y = Math.round(y), c = flash ? () => '#fff' : (k) => k;
  ctx.fillStyle = c(OL); stamp(ctx, X, Y, 7);
  ctx.fillStyle = c(LK.a); stamp(ctx, X, Y, 5);
  ctx.fillStyle = c(LK.aHi); ctx.fillRect(X - 1, Y - 2, 3, 1); ctx.fillRect(X - 2, Y - 1, 1, 2);
  ctx.fillStyle = c(LK.aLo); ctx.fillRect(X - 1, Y + 2, 3, 1); ctx.fillRect(X + 2, Y, 1, 1);
  ctx.fillStyle = c(OL); ctx.fillRect(X - 1, Y, 3, 1);
}
function buildCaps() { // pauldrons only, cut from the outlined, wingless body (minus the head and gorget that overlap them)
  const body = outline(mk(32, 36, (b) => { b.translate(0, 1); legs(b, 0); armourBody(b, false); head(b, true, true); })), m = cv(32, 36), g = m.getContext('2d', { willReadFrequently: true });
  g.translate(0, 1); E(g, 6, 14.5, 6.6, 6.3, '#000'); E(g, 26, 14.5, 6.6, 6.3, '#000');
  g.globalCompositeOperation = 'destination-out'; head(g, true, true); R(g, 10, 13, 12, 3, '#000');
  crisp(m);
  const c = cv(32, 36), cg = c.getContext('2d'); cg.drawImage(body, 0, 0); cg.globalCompositeOperation = 'destination-in'; cg.drawImage(m, 0, 0);
  const w = white(c);
  S.caps = { w: 32, h: 36, f: [[c, flip(c)]], wf: [[w, flip(w)]] };
}
// A small pixel sprite rotated to one of 16 angles, outlined after rotating so the edge stays clean. Cached.
const ROT = {};
export function rotSprite(key, src, a, flipY) {
  const n = 16, i = ((Math.round(a / TAU * n) % n) + n) % n, k = key + i + (flipY ? 'f' : '');
  if (ROT[k]) return ROT[k];
  const s = Math.ceil(Math.hypot(src.width, src.height)) + 2, c = cv(s, s), g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.translate(s / 2, s / 2); g.rotate(i / n * TAU); if (flipY) g.scale(1, -1);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return (ROT[k] = outline(crisp(c)));
}
// Swap in a hero's look, family, enemies, bosses and pickups. Restores the base sprites first.
export function applyHeroSprites(ch) {
  for (const k in S) delete S[k];
  Object.assign(S, BASE);
  const sk = SKINS[save.skin]; buildHero(sk && sk.look ? { ...ch.look, ...sk.look } : ch.look); // Armoury skin
  const r = ch.royals;
  add('queen', 20, 30, (g) => queen(g, r.queen));
  if (r.princesses[0]) add('princess', 16, 24, (g) => princess(g, r.princesses[0])); else emoji('princess', r.keeper || '🌷', 20, 22);
  if (r.princesses[1]) add('princess2', 16, 24, (g) => princess(g, r.princesses[1]));
  for (const [type, f] of Object.entries(ch.foes || {})) {
    const b = BASE[type]; if (!b) continue;
    if (f.art) { art(type, f.art); if (f.tint) tint(type, type, f.tint, f.a || 0.5); }
    else if (f.emoji) { const z = Math.max(b.w, b.h, 14); emoji(type, f.emoji, z, z, f); } else tint(type, type, f.tint, f.a || 0.5);
  }
  const SPR = { scorch: 'dragon', frost: 'dragon_frost', aurum: 'dragon_gold' };
  for (const [k, f] of Object.entries(ch.bosses || {})) { // gauntlet dragons, or a hero's own Hell Run bosses (boss_<key>)
    const key = SPR[k] || 'boss_' + k;
    if (f.art) art(key, f.art);
    else if (f.emoji) emoji(key, f.emoji, f.w || 96, f.h || 96, f);
    else if (f.tint) tint(SPR[k] ? 'dragon' : key, key, f.tint, f.a || 0.5);
  }
  if (ch.words.collect.icon !== '🐤') emoji('duck', ch.words.collect.icon, 13, 12);
  emoji('orbit', ch.orbit || '🐤', 13, 12, { ol: !!ch.orbit }); if (!ch.orbit) S.orbit = S.duck;
  S.bomb = S.orbit;
  emoji('friend', ch.friend || '🙋', 16, 16);
  if (ch.chaserArt) art('golden', ch.chaserArt); else if (ch.chaserEmoji) emoji('golden', ch.chaserEmoji, 30, 30); else tint('brute', 'golden', '#ffd23a', 0.55);
}
export function buildSprites() {
  add('guitar', 12, 30, telecaster, 1, true);
  add('boxcars', 18, 12, dice, 1, true);
  add('pot', 10, 11, pot, 1, true);
  add('cd', 14, 14, cd, 1, true);
  add('altar', 18, 20, altar, 2, true);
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
  for (const k of ['mossback', 'gnarlroot', 'hiss', 'chomp', 'croak', 'muckmaw']) art('boss_' + k, k); // swamp bosses
  for (const [n, e, sz] of [['drop_card', '🃏', 14], ['drop_book', '📚', 14], ['b_card', '🃏', 8], ['b_book', '📕', 9], ['b_ball', '🏀', 9], ['b_note', '🎵', 9], ['b_fly', '🦋', 10], ['b_pen', '✏️', 9], ['b_spark', '✨', 9], ['drop_arrow', '⬇️', 14], ['b_duck', '🦆', 10], ['b_die', '🎲', 9], ['b_rang', '🪃', 10], ['gad_decoy', '🦆', 26], ['gad_turret', '🤖', 15]]) emoji(n, e, sz, sz);
  // holiday events: shots, gadgets and the Christmas Lair's foes
  add('b_snow', 10, 10, (g) => { E(g, 5, 5, 4, 4, '#fbf6ea'); E(g, 6, 6.4, 2.8, 2.2, '#bcd8ec'); R(g, 3, 3, 2, 1, '#ffffff'); }, 1, true);
  add('b_bauble', 10, 11, (g) => { E(g, 5, 6.4, 3.8, 3.8, '#e03c32'); R(g, 1.4, 6, 7.2, 1.4, '#ffd24c'); R(g, 3, 4, 2, 2, '#ff9a8a'); R(g, 4, 1, 2, 2, '#ffd24c'); }, 1, true);
  for (const [n, e, sz] of [['drop_gift', '🎁', 16], ['gad_xtree', '🎄', 30], ['gad_cookie', '🍪', 15], ['gad_gum', '🍬', 11]]) emoji(n, e, sz, sz);
  for (const k of ['xelf', 'xginger', 'xsnow', 'xbear']) art(k, k);
  for (const [n, e, sz] of [['drop_cake', '🎂', 18], ['drop_coin', '🪙', 16], ['drop_burger', '🍔', 18], ['drop_pie', '🥧', 18]]) emoji(n, e, sz, sz);
  for (const [k, [w, h, fn]] of Object.entries(SHOTS)) add(k, w, h, fn, 1, true);
  for (const k of Object.keys(PARTY_FOES)) art(k, k);
  for (const k of Object.keys(VENDORS)) add('vendor_' + k, 30, 46, VENDORS[k], 4); // the other events (partyart.js)
  add('vendor_christmas', 30, 46, (g, f) => { // Mr Tentacle Face: a hooded Agent of the North. Nobody has seen the rest of his face
    P(g, [5, 46, 6, 24, 11, 14, 19, 14, 24, 24, 25, 46], '#8a1418'); P(g, [7, 46, 8, 25, 12, 16, 18, 16, 21, 26, 21, 46], '#b82024'); R(g, 13, 22, 4, 24, '#5a0c12');
    R(g, 5, 42, 20, 4, '#fbf6ea'); R(g, 5, 45, 20, 1, '#c8c0cc'); R(g, 12, 22, 1.4, 20, '#fbf6ea'); R(g, 16.6, 22, 1.4, 20, '#fbf6ea'); R(g, 9, 33, 12, 2, '#1d1420'); R(g, 13.4, 32, 3.4, 4, '#ffd24c');
    P(g, [5, 18, 6, 6, 12, 0, 18, 0, 24, 6, 25, 18, 20, 23, 10, 23], '#8a1418'); P(g, [7, 16, 8, 7, 13, 2, 17, 2, 20, 5, 12, 6, 9, 17], '#d8383a');
    E(g, 15, 13, 7, 8.4, '#fbf6ea'); E(g, 15, 13.4, 5.8, 7.4, '#0c0812'); // fluffy hood, and the dark inside
    const eye = f === 3 ? 1 : 2; R(g, 10.6, 10, 3, eye, '#ffe9a0'); R(g, 16.6, 10, 3, eye, '#ffe9a0'); R(g, 11.4, 10, 1, eye, '#ffffff'); R(g, 17.4, 10, 1, eye, '#ffffff');
    for (let i = 0; i < 5; i++) { const x = 10.4 + i * 2.1; for (let k = 0; k < 6; k++) R(g, Math.round(x + Math.sin(k * 0.9 + f * 1.57 + i) * 1.1), 14 + k * 1.6, 1.6, 1.8, k > 4 ? '#c86a8a' : i % 2 ? '#6a4a72' : '#543a5e'); } // …tentacles
    E(g, 6, 29, 3, 2.4, '#fbf6ea'); E(g, 24, 29, 3, 2.4, '#fbf6ea'); E(g, 6, 31, 2.2, 2, '#3a2a44'); E(g, 24, 31, 2.2, 2, '#3a2a44');
  }, 4);
  BASE = { ...S };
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
export function drawGun(ctx, x, y, ang, flash, look) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  if (Math.abs(((ang % TAU) + TAU) % TAU - Math.PI) < Math.PI / 2) ctx.scale(1, -1);
  if (look && look.len) ctx.scale(look.len, look.len);
  const col = (c) => (!look ? c : c === '#e3a83a' ? look.band : c === '#6a6a76' || c === '#3a3a44' ? look.body : c);
  ctx.fillStyle = '#140404';
  for (const [px, py, w, h] of GUN) ctx.fillRect(px - 1, py - 1, w + 2, h + 2);
  for (const [px, py, w, h, c] of GUN) R(ctx, px, py, w, h, col(c));
  if (flash) {
    P(ctx, [17, -6, 30, 0, 17, 6, 20, 0], '#ff9a2a');
    P(ctx, [17, -3, 25, 0, 17, 3], '#ffe27a'); P(ctx, [18, -1.5, 22, 0, 18, 1.5], '#fff');
  }
  ctx.restore();
}
