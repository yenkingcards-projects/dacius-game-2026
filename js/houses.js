// The look of the buildings: every room in a level gets its own STYLE (roof, front wall, door, floor), all built
// from the theme's brick and roof colours so it belongs to the level. No names or signs: you tell them apart by sight.
// bakeHouse() paints floors, paths and steps once into the level; drawFronts() draws front walls and doors under the
// actors; houseRoof() makes the roof canvas that fades when you walk in.
// Add a style: a row in STYLES, a case in floorOf, houseRoof and leaf.
import { cv, clamp } from './util.js';
import { R, E, P } from './sprites.js';
import { lifeIn } from './interiors.js';

const T = 16, FH = 22; // tile size, front wall height
export const STYLES = [
  { id: 'manor', tint: '#8a3a3a', win: 'arch' }, { id: 'keep', tint: '#6a7484', win: 'slit' }, { id: 'lounge', tint: '#8a4aa0', win: 'round' },
  { id: 'burrow', tint: '#4a8a3a', win: 'round' }, { id: 'barn', tint: '#b03a2a', win: 'cross' }, { id: 'dojo', tint: '#2a8a7a', win: 'paper' }, { id: 'works', tint: '#c08a2a', win: 'wide' },
];
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), memo = {};
function mix(a, b, k) { const id = a + b + k; return (memo[id] ||= '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k).toString(16).padStart(2, '0')).join('')); }
// this building's own shades: the level's brick and roof, leaning towards the style's tint
function pal(r, th) {
  if (r.pal) return r.pal;
  const s = STYLES[r.sty], b = th.brick, f = th.roof;
  return (r.pal = { b0: mix(b[0], s.tint, 0.22), b1: mix(b[1], s.tint, 0.15), b2: b[2], hi: mix(b[0], '#ffffff', 0.3), r0: mix(f[0], s.tint, 0.4), r1: mix(mix(f[1], s.tint, 0.4), '#ffffff', 0.14), r2: mix(f[2], s.tint, 0.15), glow: '#ffc46a', tint: s.tint });
}

// ── baked once into the level canvas ──
export function bakeHouse(g, r, th) {
  const c = pal(r, th), X = (r.x + 1) * T, Y = (r.y + 1) * T, W = (r.w - 2) * T, H = (r.h - 2) * T, f = th.floor, k = STYLES[r.sty].id, mx = X + W / 2, my = Y + H / 2;
  const a = mix(f[0], c.tint, 0.22), b = mix(f[1], c.tint, 0.32), lo = f[2];
  const rug = (w, h, m, t) => { R(g, mx - w / 2, my - h / 2, w, h, lo); R(g, mx - w / 2 + 1, my - h / 2 + 1, w - 2, h - 2, m); R(g, mx - w / 2 + 4, my - h / 2 + 4, w - 8, h - 8, t); R(g, mx - w / 2 + 5, my - h / 2 + 5, w - 10, h - 10, m); };
  if (k === 'manor') { for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) if ((x + y) % 32 === 0) R(g, X + x, Y + y, 16, 16, a); rug(W * 0.5, H * 0.42, mix('#8a2a2a', f[0], 0.35), '#c89a3a'); }
  if (k === 'keep') for (let y = 0, n = 0; y < H; y += 8, n++) for (let x = (n % 2) * 10 - 10; x < W; x += 20) { const x0 = Math.max(0, x), w = Math.min(W, x + 19) - x0; if (w > 0) R(g, X + x0, Y + y, w, 7, (x * 7 + n * 5) % 3 ? a : b); }
  if (k === 'lounge') { for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) if ((x + y) % 16 === 0) P(g, [X + x + 4, Y + y, X + x + 8, Y + y + 4, X + x + 4, Y + y + 8, X + x, Y + y + 4], b); E(g, mx, my, W * 0.26, H * 0.3, lo); E(g, mx, my, W * 0.25, H * 0.28, mix(c.tint, f[0], 0.4)); E(g, mx, my, W * 0.18, H * 0.2, mix('#e0a0e0', f[0], 0.55)); }
  if (k === 'burrow') { for (let y = 0; y < H; y += 5) R(g, X, Y + y, W, 4, (y / 5) % 2 ? mix('#8a6038', f[0], 0.45) : mix('#9a6e42', f[0], 0.45)); E(g, mx, my, W * 0.24, H * 0.3, lo); for (let n = 0; n < 4; n++) E(g, mx, my, W * 0.23 * (1 - n * 0.24), H * 0.28 * (1 - n * 0.24), mix(n % 2 ? '#e8d8a0' : c.tint, f[0], 0.35)); }
  if (k === 'barn') { for (let x = 0; x < W; x += 9) R(g, X + x, Y, 8, H, (x / 9) % 2 ? mix('#8a6038', f[0], 0.5) : mix('#7a5230', f[0], 0.5)); for (let n = 0; n < 130; n++) R(g, X + ((n * 73) % (W - 6)), Y + ((n * 47) % (H - 2)), 3 + (n % 4), 1, n % 3 ? '#d8b04a' : '#a8822e'); }
  if (k === 'dojo') for (let y = 0, n = 0; y + 15 < H; y += 24, n++) for (let x = (n % 2) * -20; x < W; x += 40) { const x0 = Math.max(0, x), w = Math.min(W, x + 39) - x0, h = Math.min(23, H - y); if (w <= 0) continue; R(g, X + x0, Y + y, w, h, mix('#b8b070', f[0], 0.45)); R(g, X + x0, Y + y, w, 2, mix(c.tint, f[0], 0.3)); R(g, X + x0, Y + y + h - 2, w, 2, mix(c.tint, f[0], 0.3)); }
  if (k === 'works') { for (let y = 0; y < H; y += 20) for (let x = 0; x < W; x += 20) { const w = Math.min(19, W - x), h = Math.min(19, H - y); R(g, X + x, Y + y, w, h, (x + y) % 40 ? a : mix(f[1], '#8a94a0', 0.3)); R(g, X + x + 2, Y + y + 2, 1, 1, lo); if (w > 17) R(g, X + x + 16, Y + y + 2, 1, 1, lo); } for (let x = 0; x < W; x += 8) { P(g, [X + x, Y, X + x + 4, Y, X + x + 8, Y + 4, X + x + 4, Y + 4], '#c89a2a'); P(g, [X + x, Y + H - 4, X + x + 4, Y + H - 4, X + x + 8, Y + H, X + x + 4, Y + H], '#c89a2a'); } }
  // doorways: the building's own stone, and a path of slabs leading out of each
  for (const d of r.doors) {
    const [ax, ay] = d.tiles[0], hz = d.side === 'S' || d.side === 'N', x = ax * T, y = ay * T, w = hz ? 48 : 16, h = hz ? 16 : 48;
    R(g, x, y, w, h, c.b1); for (let n = 0; n < 48; n += 12) if (hz) R(g, x + n, y + 1, 11, 14, c.b0); else R(g, x + 1, y + n, 14, 11, c.b0);
    const ox = d.side === 'E' ? 1 : d.side === 'W' ? -1 : 0, oy = d.side === 'S' ? 1 : d.side === 'N' ? -1 : 0;
    for (let n = 0; n < 5; n++) { // two uneven slabs a step, smaller as the path wears out
      const q = 13 - n * 1.5, px = x + w / 2 + ox * (w / 2 + 8 + n * 12), py = y + h / 2 + oy * (h / 2 + 6 + n * 9);
      for (const s of [-1, 1]) { const sx = Math.round(px + (hz ? s * 9 : (n % 2) * s * 2)), sy = Math.round(py + (hz ? (n % 2) * s * 2 : s * 8)), sw = hz ? q : q * 0.75; E(g, sx, sy + 1, sw / 2 + 1, 4, '#00000055'); E(g, sx, sy, sw / 2, 3.2, c.b1); E(g, sx, sy - 1, sw / 2 - 1, 2, c.b0); }
    }
  }
}

// ── the roof ──
const southDoors = (r) => r.doors.filter((d) => d.side === 'S');
export function houseRoof(r, th) {
  const c = pal(r, th), w = r.w * T, h = r.h * T + 6 - FH, k = STYLES[r.sty].id, cvs = cv(w, h + 24), g = cvs.getContext('2d'), H = h; g.translate(0, 24); // 24px spare on top for chimneys
  const ridge = () => { const m = Math.round(H / 2); R(g, 0, m, w, H - m, '#00000022'); R(g, 0, m - 1, w, 3, c.r2); R(g, 0, m - 1, w, 1, c.r1); };
  const shingle = (sw, sh) => { for (let y = 0, n = 0; y < H; y += sh, n++) { R(g, 0, y, w, 1, c.r2); for (let x = (n % 2) * (sw / 2); x < w; x += sw) { R(g, x, y, 1, sh, c.r2); if ((x * 3 + n * 11) % 7 === 0) R(g, x + 1, y + 1, sw - 1, sh - 1, c.r1); } } };
  R(g, 0, 0, w, H, c.r0);
  const brickTop = (x, y, bw, bh) => { R(g, x, y, bw, bh, c.b0); for (let n = 0; n < bh; n += 4) { R(g, x, y + n, bw, 1, c.b1); for (let q = (n / 4) % 2 ? 2 : 5; q < bw; q += 7) R(g, x + q, y + n, 1, 4, c.b1); } R(g, x, y, bw, 1, c.hi); };
  const chimney = (x, y) => { brickTop(x, y - 14, 14, 16); R(g, x - 2, y - 17, 18, 4, c.b1); R(g, x - 2, y - 17, 18, 1, c.hi); R(g, x + 3, y - 16, 8, 2, '#110a08'); R(g, x + 14, y - 12, 3, 14, '#00000044'); };
  if (k === 'manor') { shingle(10, 6); ridge(); chimney(w * 0.18 | 0, H * 0.3 | 0); chimney(w * 0.76 | 0, H * 0.3 | 0); for (const x of [w * 0.3, w * 0.62]) { const q = Math.round(x), y = Math.round(H * 0.66); P(g, [q - 3, y, q + 12, y - 12, q + 27, y], c.r2); P(g, [q, y - 1, q + 12, y - 10, q + 24, y - 1], c.r1); R(g, q + 2, y, 20, 12, c.b0); R(g, q + 7, y + 2, 10, 9, '#2a1a10'); R(g, q + 8, y + 3, 8, 7, c.glow); R(g, q + 11, y + 3, 1, 7, '#2a1a10'); } }
  if (k === 'keep') { // flat stone top with battlements and a trapdoor
    for (let y = 0, n = 0; y < H; y += 12, n++) for (let x = (n % 2) * -9; x < w; x += 18) { R(g, x, y, 17, 11, (x + n * 7) % 5 ? c.b1 : c.b0); } R(g, 0, 0, w, H, '#00000030');
    for (let x = 0; x < w; x += 16) { brickTop(x, -4, 10, 12); brickTop(x, H - 9, 10, 9); } for (let y = 12; y < H - 14; y += 16) { brickTop(0, y, 8, 10); brickTop(w - 8, y, 8, 10); }
    R(g, w * 0.5 - 60, H * 0.35, 22, 18, '#1a1010'); R(g, w * 0.5 - 59, H * 0.35 + 1, 20, 16, '#6a4424'); for (let n = 0; n < 20; n += 5) R(g, w * 0.5 - 59 + n, H * 0.35 + 1, 1, 16, '#3a2410');
    const fx = Math.round(w * 0.78); R(g, fx, H * 0.35 - 30, 2, 34, '#c8c0b0'); P(g, [fx + 2, H * 0.35 - 30, fx + 24, H * 0.35 - 24, fx + 2, H * 0.35 - 16], c.r1); }
  if (k === 'lounge') { // stripes of cloth and a glowing skylight
    for (let x = 0, n = 0; x < w; x += 14, n++) R(g, x, 0, 14, H, n % 2 ? c.r1 : c.r0); for (let y = 10; y < H; y += 18) R(g, 0, y, w, 1, '#00000026'); ridge();
    for (const x of [w * 0.28, w * 0.72]) { E(g, x, H * 0.5, 23, 17, c.r2); E(g, x, H * 0.5, 20, 14, '#3a2444'); E(g, x, H * 0.5, 18, 12, '#e89ae0'); E(g, x - 5, H * 0.5 - 4, 6, 3, '#ffe0ff'); R(g, x - 1, H * 0.5 - 13, 2, 26, c.r2); R(g, x - 19, H * 0.5 - 1, 38, 2, c.r2); }
    for (let x = 0; x < w; x += 14) E(g, x + 7, H - 1, 7, 5, (x / 14) % 2 ? c.r1 : c.r0); }
  if (k === 'burrow') { // turf, flowers and a crooked chimney
    const t0 = mix('#4a8a34', th.ground[0], 0.3), t1 = mix('#68a848', th.ground[0], 0.25), t2 = mix('#2e5a22', th.ground[0], 0.25); R(g, 0, 0, w, H, t0); E(g, w / 2, H * 0.42, w * 0.44, H * 0.34, t1 + '66');
    for (let n = 0; n < 420; n++) { const x = (n * 97) % w, y = (n * 61 + ((n * n) % 13)) % H; R(g, x, y, 1, 3, n % 3 ? t1 : t2); } for (let n = 0; n < 46; n++) { const x = 8 + ((n * 83) % (w - 16)), y = 6 + ((n * 59) % (H - 12)), q = ['#ffd23a', '#ffffff', '#ff8ab0'][n % 3]; R(g, x - 1, y, 3, 1, q); R(g, x, y - 1, 1, 3, q); R(g, x, y, 1, 1, '#e08a1a'); }
    chimney(w * 0.7 | 0, H * 0.34 | 0); R(g, 0, H - 4, w, 4, t2); for (let x = 0; x < w; x += 5) R(g, x, H - 4, 3, 3 + (x % 3), t0); }
  if (k === 'barn') { // long planks, white trim, a hay hatch and a weather duck
    for (let x = 0; x < w; x += 8) { R(g, x, 0, 1, H, c.r2); if ((x / 8) % 3 === 0) R(g, x + 1, 0, 7, H, c.r1); } for (let y = 14; y < H; y += 26) R(g, 0, y, w, 1, '#00000030'); ridge();
    for (const [x, y, ww, hh] of [[0, 0, w, 3], [0, H - 3, w, 3], [0, 0, 3, H], [w - 3, 0, 3, H]]) R(g, x, y, ww, hh, '#d8d0c0'); const x = Math.round(w / 2), y = Math.round(H * 0.5); R(g, x - 1, y - 26, 2, 26, '#3a3a44'); R(g, x - 10, y - 18, 20, 1, '#3a3a44'); E(g, x - 1, y - 28, 6, 4, '#ffcf3a'); E(g, x + 5, y - 33, 3, 3, '#ffcf3a'); R(g, x + 8, y - 33, 3, 2, '#e8701a'); }
  if (k === 'dojo') { // sweeping tiles with upturned corners
    for (let x = 0; x < w; x += 7) { R(g, x, 0, 2, H, c.r2); R(g, x + 3, 0, 2, H, c.r1); } for (let y = 8; y < H; y += 8) R(g, 0, y, w, 1, '#00000033'); ridge(); const m = Math.round(H / 2); R(g, 6, m - 4, w - 12, 7, c.r2); R(g, 6, m - 4, w - 12, 2, c.r1);
    for (const x of [4, w - 12]) { R(g, x, m - 9, 8, 12, '#c89a3a'); R(g, x, m - 9, 8, 2, '#ffe07a'); } R(g, 0, H - 5, w, 5, c.r2); R(g, 0, H - 5, w, 1, '#c89a3a'); P(g, [0, H, 0, H - 14, 12, H - 5], c.r1); P(g, [w, H, w, H - 14, w - 12, H - 5], c.r1); }
  if (k === 'works') { // sheet metal, vents, a pipe and a water tank
    const m0 = mix(c.r0, '#7a8490', 0.45), m1 = mix(m0, '#ffffff', 0.18), m2 = mix(m0, '#000000', 0.35); R(g, 0, 0, w, H, m0); for (let x = 0; x < w; x += 6) { R(g, x, 0, 1, H, m1); R(g, x + 3, 0, 1, H, m2); } for (let y = 30; y < H; y += 34) R(g, 0, y, w, 2, m2);
    for (const x of [w * 0.15, w * 0.36]) { R(g, x, H * 0.4, 30, 22, m2); R(g, x + 1, H * 0.4 + 1, 28, 18, m1); for (let n = 3; n < 17; n += 3) R(g, x + 3, H * 0.4 + n, 24, 1, m2); }
    const x = Math.round(w * 0.78), y = Math.round(H * 0.5); E(g, x + 4, y + 8, 22, 10, '#00000044'); R(g, x - 17, y - 22, 34, 28, '#8a5a34'); for (let n = -17; n < 17; n += 6) R(g, x + n, y - 22, 1, 28, '#5a3a1e'); R(g, x - 17, y - 14, 34, 2, '#4a4a54'); R(g, x - 17, y - 2, 34, 2, '#4a4a54'); P(g, [x - 19, y - 21, x, y - 35, x + 19, y - 21], m2); P(g, [x - 16, y - 22, x, y - 33, x + 4, y - 22], m1); }
  R(g, 0, 0, w, 1, '#ffffff30'); R(g, 0, H - 2, w, 2, '#00000066');
  // gaps in the roof over side and back doors, and a little gable over front ones
  for (const d of r.doors) {
    const [ax, ay] = d.tiles[0], x = (ax - r.x) * T, y = ay * T - (r.y * T - 6);
    if (d.side === 'N') { g.clearRect(x + 2, -24, 44, 24 + 20); R(g, x + 2, 20, 44, 3, c.r2); }
    else if (d.side === 'S') { g.clearRect(x, H - 9, 48, 9); P(g, [x - 5, H - 8, x + 24, H - 25, x + 53, H - 8], c.r2); P(g, [x - 1, H - 10, x + 24, H - 23, x + 49, H - 10], k === 'burrow' ? '#5a9a40' : c.r1); P(g, [x + 8, H - 9, x + 24, H - 18, x + 40, H - 9], c.b0); }
    else { const ex = d.side === 'W' ? 0 : w - 18; g.clearRect(ex, y - 2, 18, 50); R(g, d.side === 'W' ? 18 : w - 20, y - 2, 2, 50, c.r2); R(g, ex, y - 4, 18, 2, c.r2); }
  }
  return cvs;
}

// ── front wall (baked per room) and live doors ──
function front(r, th) {
  const c = pal(r, th), w = r.w * T, g0 = cv(w, FH), g = g0.getContext('2d'), k = STYLES[r.sty];
  R(g, 0, 0, w, FH, c.b0); for (let y = 0, n = 0; y < FH; y += 4, n++) { R(g, 0, y, w, 1, c.b1); for (let x = n % 2 ? 4 : 9; x < w; x += 10) R(g, x, y, 1, 4, c.b1); }
  R(g, 0, 0, w, 5, '#00000055'); R(g, 0, FH - 4, w, 4, c.b1); R(g, 0, FH - 4, w, 1, c.hi); R(g, 0, FH - 1, w, 1, c.b2);
  for (const x of [0, w - 7]) { R(g, x, 0, 7, FH, c.b1); for (let y = 1; y < FH; y += 6) R(g, x + 1, y, 5, 5, c.hi); R(g, x, 0, 7, 4, '#00000055'); }
  const door = southDoors(r)[0], dx = door ? (door.tiles[0][0] - r.x) * T : -99;
  for (let x = 22; x < w - 26; x += 36) {
    if (x + 18 > dx - 6 && x < dx + 54) continue;
    if (k.win === 'slit') { R(g, x + 5, 5, 5, 11, c.b2); R(g, x + 6, 6, 3, 9, c.glow); continue; }
    if (k.win === 'round') { E(g, x + 8, 11, 7, 6.5, c.b2); E(g, x + 8, 11, 5.5, 5, c.glow); R(g, x + 7, 5, 1, 12, c.b2); R(g, x + 2, 10, 12, 1, c.b2); continue; }
    const ww = k.win === 'wide' ? 24 : 14; R(g, x - 1, 4, ww + 2, 13, c.b2); R(g, x, 5, ww, 11, k.win === 'paper' ? '#f4e8c8' : c.glow);
    if (k.win === 'arch') { R(g, x - 1, 4, 3, 2, c.b0); R(g, x + ww - 2, 4, 3, 2, c.b0); R(g, x + 6, 5, 1, 11, c.b2); R(g, x, 10, ww, 1, c.b2); }
    if (k.win === 'cross') { R(g, x + 6, 5, 2, 11, '#d8d0c0'); R(g, x, 9, ww, 2, '#d8d0c0'); R(g, x - 4, 4, 4, 13, c.r1); R(g, x + ww, 4, 4, 13, c.r1); }
    if (k.win === 'paper') { for (let q = 3; q < ww; q += 4) R(g, x + q, 5, 1, 11, '#5a3a1e'); R(g, x, 10, ww, 1, '#5a3a1e'); }
    if (k.win === 'wide') for (let q = 5; q < ww; q += 6) R(g, x + q, 5, 1, 11, c.b2);
    R(g, x - 2, 17, ww + 4, 2, c.hi);
  }
  return g0;
}
const lamp = (ctx, x, y, t) => { const f = 0.8 + Math.sin(t * 7 + x) * 0.2; ctx.globalCompositeOperation = 'lighter'; E(ctx, x, y, 11 * f, 10 * f, '#ff9a3a22'); E(ctx, x, y, 6, 5, '#ffb04a33'); ctx.globalCompositeOperation = 'source-over'; R(ctx, x - 2, y - 4, 4, 1, '#2a2430'); R(ctx, x - 2, y - 3, 4, 6, '#2a2430'); R(ctx, x - 1, y - 2, 2, 4, f > 0.85 ? '#ffe8a0' : '#ffc45a'); };
// One door's leaves, o = 0 shut … 1 open, drawn inside the box x,y,w,h. Each style opens its own way.
function leaf(ctx, k, c, x, y, w, h, o, t, side) {
  const wd = '#7a4e28', wl = '#4a2c14', wh = '#a87440', m = w / 2, iron = '#3a3a44';
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const pair = (f) => { const lw = Math.round(m * (1 - o * 0.82)); f(x, lw, 1); f(x + w - lw, lw, -1); };
  if (k === 'keep') { const up = Math.round(h * 0.8 * o); for (let q = 3; q < w; q += 6) { R(ctx, x + q, y - up, 2, h, iron); R(ctx, x + q, y - up, 1, h, '#7a7a88'); P(ctx, [x + q - 1, y + h - up - 2, x + q + 3, y + h - up - 2, x + q + 1, y + h - up + 2], iron); } for (let q = 3; q < h; q += 7) R(ctx, x, y + q - up, w, 2, iron); }
  else if (k === 'lounge') for (let q = 1, n = 0; q < w; q += 3, n++) { const s = q < m ? -1 : 1, xx = x + q + s * o * (m - Math.abs(q - m)) * 0.85 + Math.sin(t * 2 + n) * 0.8; for (let v = 0; v < h; v += 4) R(ctx, xx, y + v, 2, 3, ['#ff6ad8', '#ffcf4a', '#6ad8ff', '#b07aff'][(n + (v >> 2)) % 4]); }
  else if (k === 'burrow') { const r = Math.min(m, h * 0.9), cx = x + m + o * (m + r * 0.5) * (side === 'E' ? 1 : -1), cy = y + h - r * 0.62; E(ctx, cx, cy, r, r, wl); E(ctx, cx, cy, r - 1.5, r - 1.5, '#4a9a3a'); for (let q = -r + 4; q < r; q += 5) R(ctx, cx + q, cy - r, 1, r * 2, '#2e6a24'); E(ctx, cx, cy, 2.5, 2.5, '#ffcf3a'); }
  else if (k === 'barn') pair((a, lw) => { R(ctx, a, y, lw, h, c.r0); R(ctx, a, y, lw, 2, '#d8d0c0'); R(ctx, a, y + h - 2, lw, 2, '#d8d0c0'); R(ctx, a, y, 2, h, '#d8d0c0'); R(ctx, a + lw - 2, y, 2, h, '#d8d0c0'); ctx.strokeStyle = '#d8d0c0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a, y); ctx.lineTo(a + lw, y + h); ctx.moveTo(a + lw, y); ctx.lineTo(a, y + h); ctx.stroke(); });
  else if (k === 'dojo') pair((a, lw) => { R(ctx, a, y, lw, h, '#3a2412'); R(ctx, a + 1, y + 1, lw - 2, h - 2, '#f6ecd0'); for (let q = 4; q < lw; q += 5) R(ctx, a + q, y, 1, h, '#5a3a1e'); for (let q = 5; q < h; q += 6) R(ctx, a, y + q, lw, 1, '#5a3a1e'); });
  else if (k === 'works') { const up = Math.round(h * 0.85 * o); for (let q = 0; q < h; q += 4) { R(ctx, x, y + q - up, w, 4, '#8a949e'); R(ctx, x, y + q - up, w, 1, '#c0cad4'); R(ctx, x, y + q + 3 - up, w, 1, '#4a525c'); } for (let q = -4; q < w; q += 10) P(ctx, [x + q, y + h - up - 4, x + q + 5, y + h - up - 4, x + q + 9, y + h - up, x + q + 4, y + h - up], '#ffcf3a'); }
  else pair((a, lw, s) => { R(ctx, a, y, lw, h, wl); R(ctx, a + 1, y + 1, lw - 2, h - 1, wd); for (let q = 5; q < lw; q += 5) R(ctx, a + q, y, 1, h, wl); R(ctx, a + 1, y + 1, lw - 2, 1, wh); R(ctx, a, y + 5, lw, 2, iron); R(ctx, a, y + h - 6, lw, 2, iron); R(ctx, s > 0 ? a + lw - 4 : a + 2, y + h * 0.55, 2, 2, '#ffd24a'); });
  ctx.restore();
}
function door(ctx, r, d, c, px, py, me, t, dt) {
  const [ax, ay] = d.tiles[0], s = d.side, k = STYLES[r.sty].id, hz = s === 'S' || s === 'N', x = ax * T, y = ay * T, cx = x + (hz ? 24 : 8), cy = y + (hz ? 8 : 24), dist = Math.hypot(px - cx, py - cy);
  const was = d.o || 0; d.o = clamp(was + (dist < 62 || me === r ? dt * 5 : -dt * 3), 0, 1); const o = d.o * d.o * (3 - 2 * d.o);
  const pillar = (a, b, w, h) => { R(ctx, a - 1, b, w + 2, h, c.b2); R(ctx, a, b, w, h, c.b0); for (let n = 3; n < h; n += 5) R(ctx, a, b + n, w, 1, c.b1); R(ctx, a, b, 1, h, c.hi); R(ctx, a - 2, b - 3, w + 4, 4, c.b2); R(ctx, a - 1, b - 2, w + 2, 2, c.hi); };
  const lit = (a, b, w, h, v) => { R(ctx, a, b, w, h, '#2a1810'); ctx.globalAlpha = 0.35 + o * 0.5; const g = v ? ctx.createLinearGradient(0, b, 0, b + h) : ctx.createLinearGradient(s === 'W' ? a + w : a, 0, s === 'W' ? a : a + w, 0); g.addColorStop(0, '#8a4a1a'); g.addColorStop(1, '#ffcf7a'); R(ctx, a, b, w, h, g); ctx.globalAlpha = 1; };
  if (s === 'S') {
    const b = y + T, top = b - 29;
    if (r.a > 0.02) { ctx.globalAlpha = r.a; lit(x + 5, top + 3, 38, 26, true); ctx.globalAlpha = r.a; }
    if (r.a > 0.02) leaf(ctx, k, c, x + 5, top + 3, 38, 26, o, t, s); ctx.globalAlpha = 1;
    pillar(x, b - 24, 6, 24); pillar(x + 42, b - 24, 6, 24); // stone jambs, and the arch stones between them
    if (r.a > 0.02) { ctx.globalAlpha = r.a; for (let n = 0; n <= 8; n++) { const a = Math.PI + (n / 8) * Math.PI, qx = x + 24 + Math.cos(a) * 20, qy = b - 22 + Math.sin(a) * 8; R(ctx, qx - 3, qy - 2, 6, 5, c.b2); R(ctx, qx - 2, qy - 2, 5, 4, n === 4 ? c.hi : n % 2 ? c.b0 : mix(c.b0, '#ffffff', 0.12)); } ctx.globalAlpha = 1; }
    R(ctx, x - 2, b, 52, 3, c.b1); R(ctx, x - 2, b, 52, 1, c.hi); lamp(ctx, x - 5, b - 16, t); lamp(ctx, x + 53, b - 16, t);
  } else if (s === 'N') {
    if (r.a > 0.02) { ctx.globalAlpha = r.a; lit(x + 4, y - 8, 40, 22, true); ctx.globalAlpha = r.a; leaf(ctx, k, c, x + 4, y - 8, 40, 22, o, t, s); ctx.globalAlpha = 1; }
    pillar(x - 1, y - 16, 7, 26); pillar(x + 42, y - 16, 7, 26); lamp(ctx, x + 2, y - 21, t); lamp(ctx, x + 46, y - 21, t);
  } else {
    const w = s === 'W', a = w ? x : x - 1;
    if (r.a > 0.02) { ctx.globalAlpha = r.a; lit(a, y + 2, 17, 44, false); ctx.globalAlpha = r.a; leaf(ctx, k, c, w ? a + 10 : a, y + 2, 7, 44, o, t, s); ctx.globalAlpha = 1; }
    pillar(w ? x - 2 : x + 8, y - 16, 10, 20); pillar(w ? x - 2 : x + 8, y + 34, 10, 18); lamp(ctx, w ? x + 3 : x + 13, y - 21, t); lamp(ctx, w ? x + 3 : x + 13, y + 29, t);
  }
  // a small arrow on the step while a building you have not been in is close
  if (!r.found && dist < 120 && me !== r) {
    const b = Math.round(Math.sin(t * 6) * 2), qx = cx + (s === 'E' ? 26 + b : s === 'W' ? -26 - b : 0), qy = cy + (s === 'S' ? 20 + b : s === 'N' ? -32 - b : 0);
    ctx.save(); ctx.translate(Math.round(qx), Math.round(qy)); ctx.rotate({ S: 0, N: Math.PI, E: -Math.PI / 2, W: Math.PI / 2 }[s]); P(ctx, [0, -7, 9, 4, -9, 4], '#000'); P(ctx, [0, -4, 6, 3, -6, 3], '#ffe14a'); ctx.restore();
  }
}
// Under the actors, every frame: front wall (fades with the roof) and the doors.
export function drawFronts(ctx, world, px, py, dt, vx, vy, vw, vh) {
  const t = performance.now() / 1000, me = world.roomAt(px, py);
  for (const r of world.rooms) {
    const x = r.x * T, y = r.y * T, w = r.w * T, h = r.h * T;
    if (x - 30 > vx + vw || y - 40 > vy + vh || x + w + 30 < vx || y + h + 30 < vy) continue;
    if (r.a < 0.98) lifeIn(ctx, r, t);
    if (r.a > 0.01) { ctx.globalAlpha = r.a; ctx.drawImage(r.front ||= front(r, world.th), x, y + h - FH); ctx.globalAlpha = 1; }
    const c = pal(r, world.th); for (const d of r.doors) door(ctx, r, d, c, px, py, me, t, dt);
  }
}
// Chimney smoke, drawn over the roof.
export function roofLife(ctx, r, t) {
  const k = STYLES[r.sty].id; if (k !== 'manor' && k !== 'burrow') return;
  const w = r.w * T, h = r.h * T + 6 - FH, x = r.x * T + (k === 'manor' ? Math.floor(w * 0.18) : Math.floor(w * 0.7)) + 7, y = r.y * T - 6 + Math.floor(h * (k === 'manor' ? 0.3 : 0.34)) - 18;
  for (let n = 0; n < 4; n++) { const q = (t * 0.35 + n / 4) % 1; ctx.globalAlpha = r.a * 0.4 * (1 - q); E(ctx, x + Math.sin(q * 5 + n) * 4 + q * 8, y - q * 26, 2 + q * 5, 2 + q * 4, '#d8d0d0'); } ctx.globalAlpha = 1;
}
