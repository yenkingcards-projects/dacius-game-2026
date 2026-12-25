// The look of the light: ground and rock textures, flowing lava, a light map (hero, lava, lamps, shots, blasts),
// cast shadows that follow each sprite's own shape, fireballs with smoke and scorch marks, mist, embers and sun.
// Everything heavy is painted once into small canvases and stamped after that. Nothing here changes how a level plays.
import { TAU, cv, clamp, mulberry32 } from './util.js';
import { S } from './sprites.js';
import Glass from './glass.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const rgb = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
const N = 256;

// ── noise that tiles every 256px ──
function field(rng, cell) { // one octave of smooth value noise
  const n = N / cell, g = new Float32Array(n * n), o = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = rng();
  for (let y = 0; y < N; y++) { const v = y / cell, j = v | 0, fy = v - j, sy = fy * fy * (3 - 2 * fy), j1 = (j + 1) % n;
    for (let x = 0; x < N; x++) { const u = x / cell, i = u | 0, fx = u - i, sx = fx * fx * (3 - 2 * fx), i1 = (i + 1) % n;
      const a = g[j * n + i], b = g[j * n + i1], c = g[j1 * n + i], d = g[j1 * n + i1]; o[y * N + x] = a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy; } }
  return o;
}
function fbm(seed, cells = [64, 32, 16, 8], amp = [0.42, 0.28, 0.18, 0.12]) { const r = mulberry32(seed), o = new Float32Array(N * N); cells.forEach((c, k) => { const f = field(r, c); for (let i = 0; i < o.length; i++) o[i] += f[i] * amp[k]; }); return o; }
let NOISE = null; const noise = () => (NOISE ||= fbm(11));
const at = (f, x, y) => f[((y & 255) << 8) | (x & 255)];
// stone plates: for each pixel the plate it is on, how far its edge is and which way that edge faces
function plates(seed, n, wob, amt) {
  const r = mulberry32(seed), px = [], py = [], sz = N / n; for (let i = 0; i < n * n; i++) { px.push(((i % n) + 0.12 + r() * 0.76) * sz); py.push((((i / n) | 0) + 0.12 + r() * 0.76) * sz); }
  const id = new Uint16Array(N * N), ed = new Float32Array(N * N), lit = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x + (at(wob, x * 2, y * 2) - 0.5) * amt, Y = y + (at(wob, x * 2 + 91, y * 2 + 37) - 0.5) * amt, ci = Math.floor(X / sz), cj = Math.floor(Y / sz); let a = 1e9, b = 1e9, ai = 0, ax = 0, ay = 0, bx = 0, by = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const gi = ci + i, gj = cj + j, k = ((gj + n) % n) * n + ((gi + n) % n), qx = px[k] + Math.floor(gi / n) * N, qy = py[k] + Math.floor(gj / n) * N, d = (qx - X) ** 2 + (qy - Y) ** 2;
      if (d < a) { b = a; bx = ax; by = ay; a = d; ai = k; ax = qx; ay = qy; } else if (d < b) { b = d; bx = qx; by = qy; }
    }
    const o = y * N + x, l = Math.hypot(bx - ax, by - ay) || 1; id[o] = ai; ed[o] = (b - a) / (2 * l); lit[o] = ((ax - bx) + (ay - by)) / (l * 1.414); // + when the nearest edge is up and left
  }
  return { id, ed, lit };
}
function paint(fn) { const c = cv(N, N), g = c.getContext('2d'), d = g.createImageData(N, N), a = d.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = fn(x, y), i = (y * N + x) * 4; a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; a[i + 3] = q[3] === undefined ? 255 : q[3]; } g.putImageData(d, 0, 0); return c; }
const ramp = (cols, v, x, y, dith = 0.85) => cols[clamp(Math.floor(v * cols.length + BAYER[(y & 3) * 4 + (x & 3)] * dith), 0, cols.length - 1)];

const texs = new Map();
const wet = (th) => { const c = rgb(th.lava); return c[1] > c[0]; };
export const isWet = wet;
// { ground, rock } for a theme, kept while the last few themes are in use
export function textures(th) {
  const key = th.ground.join() + th.rock.join() + th.lava; if (texs.has(key)) return texs.get(key);
  if (texs.size > 5) texs.delete(texs.keys().next().value);
  const f = noise(), K = [0, 0, 0], W = [255, 240, 220], g0 = rgb(th.ground[0]), g1 = rgb(th.ground[1]), g2 = rgb(th.ground[2]), r0 = rgb(th.rock[0]), r1 = rgb(th.rock[1]), r2 = rgb(th.rock[2]), moss = wet(th) || th.grass;
  const gc = moss ? [mixc(g2, K, th.plain ? 0.16 : 0.28), mixc(g2, K, th.plain ? 0.06 : 0.1), g2, g0, g1, mixc(g1, r0, 0.3), mixc(g1, th.grass ? [190, 220, 90] : r0, 0.42)] : [mixc(g2, K, th.plain ? 0.08 : 0.3), mixc(g2, K, th.plain ? 0.03 : 0.12), g2, g0, g1, mixc(g1, r0, 0.28), mixc(g1, r0, 0.5)];
  const pl = plates(5, 6, f, 22), ground = paint((x, y) => {
    let v = clamp((at(f, x, y) - 0.27) * 2.1, 0, 0.999); const o = y * N + x, e = pl.ed[o], where = at(f, x + 128, y + 60);
    if (!moss) { // dry ground: cracked plates here and there, each with a lit lip on its far side
      v = clamp(v + ((pl.id[o] * 7) % 5 - 2) * 0.035, 0, 0.999);
      if (where > 0.47 && !th.plain) { if (e < 0.8) return mixc(g2, K, 0.55); if (e < 1.9 && pl.lit[o] > 0.2) return mixc(g1, r0, 0.55); if (e < 1.9 && pl.lit[o] < -0.3) return mixc(g2, K, 0.28); }
    }
    return ramp(gc, v, x, y);
  });
  { const g = ground.getContext('2d'), r = mulberry32(23), R = (x, y, w, h, c) => { g.fillStyle = `rgb(${c.map((v) => v | 0)})`; for (const ox of x + w > N ? [0, -N] : [0]) for (const oy of y + h > N ? [0, -N] : [0]) g.fillRect(x + ox, y + oy, w, h); };
    if (moss) for (let k = 0; k < (th.grass ? 520 : 330); k++) { const x = (r() * N) | 0, y = (r() * N) | 0, c = r() < 0.55 ? gc[6] : gc[5], d = gc[0], h = 2 + ((r() * 3) | 0); R(x, y, 1, h, c); R(x + 1, y + 1, 1, h - 1, d); if (r() < 0.6) { R(x - 2 < 0 ? x + 2 : x - 2, y + 1, 1, h - 1, c); } }
    else for (let k = 0; k < (th.plain ? 60 : 120); k++) { const x = (r() * N) | 0, y = (r() * N) | 0, s = 1 + ((r() * 3) | 0); R(x, y + 1, s + 2, s, mixc(g2, K, 0.5)); R(x, y, s + 1, s, mixc(g0, r0, 0.6)); R(x, y, s, 1, mixc(r0, W, 0.18)); }
  }
  const p2 = plates(9, 9, f, 14), rc = [mixc(r1, r2, 0.35), mixc(r0, r1, 0.75), mixc(r0, r1, 0.45), mixc(r0, r1, 0.18), r0, mixc(r0, W, 0.1)];
  const rock = paint((x, y) => {
    const o = y * N + x, e = p2.ed[o], l = p2.lit[o], tone = ((p2.id[o] * 13) % 7) / 7;
    if (e < 0.9) return r2; if (e < 2.1) { if (l > 0.25) return mixc(r0, W, 0.26); if (l < -0.25) return mixc(r1, r2, 0.45); }
    return ramp(rc, clamp(0.22 + tone * 0.34 + (at(f, x * 2, y * 2) - 0.4) * 0.9 + (e < 5 ? l * 0.1 : 0), 0, 0.999), x, y);
  });
  const t = { ground, rock }; texs.set(key, t); return t;
}
export const tile = (g, tex, x, y, u, v, w, h) => g.drawImage(tex, u & 255, v & 255, w, h, x, y, w, h);
// big soft patches of light and dark so no two parts of a map look the same
export function vary(c, seed, a = 0.5) {
  const g = c.getContext('2d'), f = noise(), k = paint((x, y) => { const v = clamp((at(f, x + seed * 31, y + seed * 17) - 0.22) * 1.8, 0, 1) * 255; return [v, v * 0.94 + 8, 255 - (255 - v) * 0.9]; });
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a; g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'soft-light';
  for (let y = 0; y < c.height; y += 1400) for (let x = 0; x < c.width; x += 1400) g.drawImage(k, x, y, 1400, 1400); g.restore();
}

// ── lava and goo ──
// The baked map has holes where the lava is, with ragged banks round them; the lava itself flows underneath.
export function bankTiles(W, g, oy) {
  const { w, h, th } = W, TS = 16, f = noise(), tx0 = textures(th).ground, img = g.createImageData(TS, TS), d = img.data;
  const src = tx0.getContext('2d').getImageData(0, 0, N, N).data, L = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : W.g[y * w + x] === 1 ? 1 : 0);
  const rim = mixc(rgb(th.lava2), [255, 255, 235], 0.35), hot = rgb(th.lava), burn = rgb(th.crust), dark = mixc(rgb(th.rock[2]), [0, 0, 0], 0.35), green = wet(th);
  const m = (px, py) => { const u = px / TS - 0.5, v = py / TS - 0.5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (L(i, j) * (1 - a) + L(i + 1, j) * a) * (1 - b) + (L(i, j + 1) * (1 - a) + L(i + 1, j + 1) * a) * b; };
  const val = (px, py) => m(px, py) - 0.5 - (at(f, px * 3, py * 3) - 0.22) * 0.34; // above 0 is lava
  for (const i of W.lava) {
    const tx = i % w, ty = (i / w) | 0, deep = L(tx - 1, ty) && L(tx + 1, ty) && L(tx, ty - 1) && L(tx, ty + 1) && L(tx - 1, ty - 1) && L(tx + 1, ty - 1) && L(tx - 1, ty + 1) && L(tx + 1, ty + 1);
    if (deep) { g.clearRect(tx * TS, ty * TS, TS, TS); continue; }
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const px = tx * TS + x, py = ty * TS + y, v = val(px, py), o = (y * TS + x) * 4; let c, a = 255;
      if (v > 0) { // lava, or the inside face of the bank above it
        const up = val(px, py - 4), up2 = val(px, py - 5), side = val(px - 2, py) <= 0 || val(px + 2, py) <= 0 || val(px, py + 1) <= 0;
        if (up <= 0) c = val(px, py - 1) <= 0 ? mixc(dark, hot, 0.12) : mixc(dark, hot, green ? 0.2 : 0.42); else if (up2 <= 0 || side) c = rim; else { c = hot; a = 0; }
      } else { const s = ((py & 255) * N + (px & 255)) * 4, k = clamp(1 + v * 9, 0, 1); c = mixc([src[s], src[s + 1], src[s + 2]], mixc(burn, dark, 0.5), 0.25 + k * 0.6); if (k > 0.72 && BAYER[(y & 3) * 4 + (x & 3)] > 0) c = mixc(c, hot, 0.4); }
      d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = a;
    }
    g.putImageData(img, tx * TS, ty * TS + oy);
  }
}
// ground beside lava: scorched, with glowing veins that fade away from the heat
export function veins(W, g) {
  if (!W.lava.length) return; const { w, h, th } = W, TS = 16, r = mulberry32(W.seed & 0xffff), seen = new Set(), hot = th.lava, hi = th.lava2;
  for (const i of W.lava) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const tx = (i % w) + ox, ty = ((i / w) | 0) + oy, j = ty * w + tx; if (tx < 1 || ty < 1 || tx >= w - 1 || ty >= h - 1 || W.g[j] || W.hgt[j] || W.st[j] || r() > 0.42 || seen.has(j)) continue; seen.add(j);
    let x = tx * TS + 8 - ox * 8, y = ty * TS + 8 - oy * 8, a = Math.atan2(oy, ox); const n = 14 + r() * 22;
    for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a); y += Math.sin(a) * 0.8; const q = W.idx(x, y); if (q < 0 || W.g[q] || W.hgt[q]) break; g.globalAlpha = 1 - k / n; g.fillStyle = k < n * 0.35 ? hi : hot; g.fillRect(x | 0, y | 0, 1, 1); g.globalAlpha = 0.5 * (1 - k / n); g.fillStyle = th.crust; g.fillRect((x | 0) + 1, (y | 0) + 1, 1, 1); }
  } g.globalAlpha = 1;
}
let flow = null;
function flowTex(th) {
  const key = th.lava + th.lava2 + th.crust; if (flow && flow.key === key) return flow;
  const f = noise(), A = rgb(th.lava), B = rgb(th.lava2), C = rgb(th.crust), wh = [255, 250, 215], q = [mixc(A, C, 0.75), mixc(A, C, 0.5), mixc(A, C, 0.22), A, mixc(A, B, 0.35), mixc(A, B, 0.8), mixc(B, wh, 0.35)], pl = plates(31, 7, f, 40);
  flow = { key, a: paint((x, y) => ramp(q, clamp(Math.abs(at(f, x, y) - 0.5) * -4.2 + 0.98, 0, 0.999), x, y, 1.1)),
    b: paint((x, y) => { const o = y * N + x, e = pl.ed[o], big = (pl.id[o] * 5) % 3; if (big === 0 || e < 3 + at(f, x * 3, y * 3) * 6) return [0, 0, 0, 0]; const c = e < 8 && pl.lit[o] > 0.2 ? mixc(C, A, 0.4) : ramp([mixc(C, [0, 0, 0], 0.55), mixc(C, [0, 0, 0], 0.35), mixc(C, [0, 0, 0], 0.15)], at(f, x * 2, y * 2), x, y); return [c[0], c[1], c[2], 225]; }) };
  return flow;
}
function wrap(ctx, tex, ox, oy, W, H, sz = N) { ox = ((ox % sz) + sz) % sz; oy = ((oy % sz) + sz) % sz; for (let y = -oy; y < H; y += sz) for (let x = -ox; x < W; x += sz) ctx.drawImage(tex, x, y, sz, sz); }
export function drawLava(W, ctx, cx, cy, vw, vh, t) {
  if (!W.lava.length || W.lanes) return;
  const x0 = Math.max(0, (cx / 16) | 0), x1 = Math.min(W.w - 1, ((cx + vw) / 16) | 0), y0 = Math.max(0, (cy / 16) | 0), y1 = Math.min(W.h - 1, ((cy + vh) / 16) | 0); let a = 1e9, b = 1e9, c = -1, d = -1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (W.g[y * W.w + x] === 1) { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; }
  W.lavaSeen = c >= 0; if (c < 0) return;
  if (Glass.stable || still.matches) t = 0; // fixed pool texture; local bubbles still signal hazards
  const F = flowTex(W.th), X = a * 16 - cx, Y = b * 16 - cy, w = (c - a + 1) * 16, h = (d - b + 1) * 16;
  ctx.save(); ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.clip(); ctx.translate(X, Y);
  wrap(ctx, F.a, Math.round(a * 16 + t * 5 + Math.sin(t * 0.4) * 6), Math.round(b * 16 + t * 3), w, h);
  wrap(ctx, F.b, Math.round(a * 16 - t * 3), Math.round(b * 16 + t * 2 + Math.sin(t * 0.5) * 4), w, h);
  ctx.restore(); mirror(W, ctx, cx, cy, a, b, c, d, t);
}

// ── caustics ── the net of light that ripples through shallow water. 16 small pictures that loop, tinted to suit.
const nets = new Map();
function net(col, k) {
  k &= 15; const key = col + k; let c = nets.get(key); if (c) return c; if (nets.size > 70) nets.clear(); const q = rgb(col), m = mesh(k); c = cv(128, 128); const g = c.getContext('2d'), d = g.createImageData(128, 128);
  for (let i = 0; i < 16384; i++) { const o = i * 4; d.data[o] = q[0]; d.data[o + 1] = q[1]; d.data[o + 2] = q[2]; d.data[o + 3] = m[i]; } g.putImageData(d, 0, 0); nets.set(key, c); return c;
}
const meshes = []; // light bends into the lines between moving cells: bright where two cells meet, brightest where three do
function mesh(k) {
  if (meshes[k]) return meshes[k]; const N = 5, C = 128 / N, pt = [], A = (k / 16) * TAU, rnd = (n) => { const v = Math.sin(n * 91.7) * 4371.3; return v - Math.floor(v); }; for (let i = 0; i < N * N; i++) { const u = rnd(i + 1), v = rnd(i + 40), w = rnd(i + 80) < 0.5 ? 1 : -1; pt.push([0.5 + (u - 0.5) * 0.7 + Math.cos(A * w + u * 9) * 0.24, 0.5 + (v - 0.5) * 0.7 + Math.sin(A * w + v * 9) * 0.24]); }
  const out = new Uint8Array(16384); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const X = x + Math.sin((y / 128) * TAU * 3 + A) * 2.2, Y = y + Math.sin((x / 128) * TAU * 2 - A) * 2.6, cx = Math.floor(X / C), cy = Math.floor(Y / C); let a = 1e9, b = 1e9, c = 1e9;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const p = pt[((cy + v + N) % N) * N + ((cx + u + N) % N)], d = Math.hypot((cx + u + p[0]) * C - X, ((cy + v + p[1]) * C - Y) * 1.25); if (d < a) { c = b; b = a; a = d; } else if (d < b) { c = b; b = d; } else if (d < c) c = d; }
    const e = clamp(1 - (b - a) / 5.5, 0, 1), f = clamp(1 - (c - a) / 13, 0, 1); out[y * 128 + x] = clamp(e * e * 0.72 + f * f * 0.6, 0, 1) * 255; }
  return (meshes[k] = out);
}
export function caustics(ctx, x, y, w, h, t, col, a, wx = x, wy = y) { // fills a box; wx, wy pin it to the ground
  if (Glass.stable || Glass.gear > 2) return; if (still.matches) t = 0; const s = ctx.imageSmoothingEnabled; ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = false; const k = (t * 7) % 16, i = k | 0;
  ctx.globalAlpha = a * (1 - k + i); wrap(ctx, net(col, i), wx, wy, w, h, 128); ctx.globalAlpha = a * (k - i); wrap(ctx, net(col, i + 1), wx, wy, w, h, 128); ctx.restore(); ctx.imageSmoothingEnabled = s;
}

// ── reflections ── the bank and everyone standing near it, upside down in the lava or bog. Drawn straight after the
// lava and before the baked map, whose lava holes cut them to shape.
let under = null; export const mirrored = (fn) => { under = fn; };
function mirror(W, ctx, cx, cy, x0, y0, x1, y1, t) {
  if (Glass.stable) return; // no warped reflections or rippling sheet
  const g = wet(W.th), hi = Glass.gear < 3; if (still.matches) t = 0;
  if (hi) { ctx.save(); ctx.translate(-cx, -cy); ctx.imageSmoothingEnabled = false;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { // the far bank, two pixels at a time, each strip swaying a little
      const i = y * W.w + x; if (W.g[i] !== 1 || (y > 0 && W.g[i - W.w] === 1)) continue; let n = 1; while (x + n <= x1 && W.g[i + n] === 1 && !(y > 0 && W.g[i + n - W.w] === 1)) n++;
      const px = x * 16, py = y * 16 + 5; for (let k = 0; k < 13; k++) { ctx.globalAlpha = (g ? 0.62 : 0.3) * (1 - k / 13); const sy = y * 16 - 2 - k * 2 + W.oy; if (sy < 0) break; ctx.drawImage(W.canvas, px, sy, n * 16, 2, px + Math.round(Math.sin(t * 2.4 + k * 0.8 + x) * (0.6 + k * 0.16)), py + k * 2, n * 16, 2); }
      x += n - 1;
    }
    ctx.globalAlpha = 1; if (under) under(ctx, W, t, g ? 0.6 : 0.34); ctx.restore(); }
  const X = x0 * 16 - cx, Y = y0 * 16 - cy, w = (x1 - x0 + 1) * 16, h = (y1 - y0 + 1) * 16; caustics(ctx, X, Y, w, h, t, g ? '#d8ffb0' : '#ffd070', g ? 0.26 : 0.1, x0 * 16 + t * 3, y0 * 16 + t * 2);
}
// one sprite upside down from its feet, swaying with the ripples
export function flipSprite(ctx, name, x, y, fr = 0, flip = false, scale = 1, up = 0, a = 0.4) {
  const s = S[name]; if (!s) return; const im = s.f[fr % s.f.length][flip ? 1 : 0], w = s.w * scale, h = s.h * scale; ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.round(x), Math.round(y + up)); ctx.scale(1, -0.86); ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore();
}
export function flipCanvas(ctx, src, x, y, ox, oy, a = 0.4) { if (!src || !src.width) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(Math.round(x), Math.round(y)); ctx.scale(1, -0.8); ctx.drawImage(src, -ox, -oy); ctx.restore(); }

// ── skin light ── laid over a sprite once it is drawn: a bright rim where it turns away from us toward the sun (fresnel),
// a warm glow through thin parts like bills, ears and wings (light passing through skin), and the colour of the ground's
// own light (lava, bog) along its underside.
const skins = new Map();
export function lit(ctx, name, x, y, fr, flip, scale, a, under) {
  const s = S[name]; if (!s || a <= 0) return; if (Glass.stable) a *= .6; const f = fr % s.f.length, key = name + f + (flip ? 'f' : '') + under; let c = skins.get(key);
  if (!c || c.src !== s.f[f][flip ? 1 : 0]) { if (skins.size > 500) skins.clear(); c = skin(s.f[f][flip ? 1 : 0], rgb(under)); skins.set(key, c); }
  const w = s.w * scale, h = s.h * scale, A = ctx.globalAlpha; ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(c, Math.round(x - w / 2), Math.round(y - h), w, h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A;
}
function skin(src, low) {
  const W = src.width, H = src.height, c = cv(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, W, H), p = im.data, on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = p[i * 4 + 3] > 100 && p[i * 4] + p[i * 4 + 1] + p[i * 4 + 2] > 105 ? 1 : 0; // the dark outline doesn't catch light
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : on[y * W + x]), air = (x, y) => { for (let k = 0; k < 2; k++) if (A(x, y - k)) return 0; return 1; };
  const o = g.createImageData(W, H), d = o.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!on[i]) continue; const j = i * 4; let r = 0, v = 0, b = 0;
    const up = !A(x, y - 1) && air(x, y - 1), le = !A(x - 1, y) && !A(x - 2, y); if (up || le) { const k = up && le ? 0.8 : up ? 0.62 : 0.4; r += 255 * k; v += 236 * k; b += 196 * k; } else if (!A(x - 1, y - 1) || !A(x, y - 2)) { r += 60; v += 50; b += 36; }
    let n = 0; while (n < 5 && A(x + 1 + n, y + 1 + n)) n++; let m = 0; while (m < 5 && A(x - 1 - m, y - 1 - m)) m++; const thin = 1 - Math.min(1, (n + m) / 5), warm = p[j] > p[j + 2] + 24; if (thin > 0) { const k = thin * (warm ? 0.5 : 0.22); r += 230 * k; v += 84 * k; b += 40 * k; }
    if (!A(x, y + 1) && !A(x, y + 2)) { r += low[0] * 0.42; v += low[1] * 0.42; b += low[2] * 0.42; } if (!A(x + 1, y) && !A(x + 2, y)) { r += low[0] * 0.2; v += low[1] * 0.2; b += low[2] * 0.22; }
    const q = 1 - 0.8 * clamp((p[j] * 0.3 + p[j + 1] * 0.59 + p[j + 2] * 0.11 - 90) / 110, 0, 1); d[j] = r * q; d[j + 1] = v * q; d[j + 2] = b * q; d[j + 3] = 255; }
  g.putImageData(o, 0, 0); const out = cv(W, H); out.getContext('2d').drawImage(c, 0, 0); out.src = src; return out;
}
// corners and the feet of walls get less sky (ambient occlusion): one soft 16px stamp for each mix of taller neighbours
const crev = [];
export function crevice(m) { // bits: n e s w ne se sw nw
  if (crev[m]) return crev[m]; const c = cv(16, 16), g = c.getContext('2d'), d = g.createImageData(16, 16), D = [(x, y) => y, (x) => 15 - x, (x, y) => 15 - y, (x) => x, (x, y) => Math.hypot(15 - x, y), (x, y) => Math.hypot(15 - x, 15 - y), (x, y) => Math.hypot(x, 15 - y), (x, y) => Math.hypot(x, y)];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let l = 1; for (let k = 0; k < 8; k++) if (m & (1 << k)) l *= 1 - (k < 4 ? 0.4 : 0.26) * clamp(1 - D[k](x, y) / 13, 0, 1) ** 1.7; const o = (y * 16 + x) * 4; d.data[o] = 10; d.data[o + 1] = 2; d.data[o + 2] = 18; d.data[o + 3] = clamp(1 - l + (l < 0.97 ? BAYER[(y & 3) * 4 + (x & 3)] * 0.035 : 0), 0, 1) * 255; }
  g.putImageData(d, 0, 0); return (crev[m] = c);
}

// ── light ──
const glows = new Map();
export function glow(col) { // a soft round light, 64px, one per colour
  let c = glows.get(col); if (c) return c; if (glows.size > 90) glows.clear();
  c = cv(64, 64); const g = c.getContext('2d'), [r, a, b] = rgb(col), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, v] of [[0, 1], [0.12, 0.86], [0.28, 0.56], [0.48, 0.27], [0.7, 0.09], [0.88, 0.02], [1, 0]]) q.addColorStop(k, `rgba(${r},${a},${b},${v})`);
  g.fillStyle = q; g.fillRect(0, 0, 64, 64); glows.set(col, c); return c;
}
const hexOf = new Map();
function col6(c) { // any colour the game uses, as #rrggbb (else a warm white)
  if (typeof c !== 'string') return '#ffe0b0'; if (c.length === 7 && c[0] === '#') return c; let h = hexOf.get(c); if (h) return h;
  if (c[0] === '#') h = c.length < 6 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(0, 7); else { const m = c.match(/^rgba?\((\d+), ?(\d+), ?(\d+)/); h = m ? '#' + m.slice(1, 4).map((v) => (+v).toString(16).padStart(2, '0')).join('') : '#ffe0b0'; } hexOf.set(c, h); return h;
}
const SC = 4; let lm = null, lg = null;
// How dark it is before any light: 0.5 leaves a colour as painted, less is darker, more is brighter.
function ambient(G) { const L = G.L; if (G.world.th.clearLighting) return L.lanes || L.clash ? '#93958e' : wet(G.world.th) ? '#939ca1' : '#9e969b'; if (L.lanes || L.clash) return '#828079'; if (L.fx) return '#6c6a82'; if (L.arena) return '#5a5876'; return wet(G.world.th) ? '#4a5e62' : '#5e4e66'; }
const day = (G) => !!(G.L.lanes || G.L.clash);
const VW = {}; // what the glass sheet (glass.js) needs to know about this frame
function look(G, W, H, cx, cy, w, h, d) {
  const L = G.L, g = wet(G.world.th), f = (c) => rgb(c).map((v) => v / 255); VW.lamp = lm; VW.lampK = [W / (w * SC), H / (h * SC)]; VW.cam = [cx, cy]; VW.base = f(ambient(G)); VW.sun = [-0.5, 0.62];
  VW.fogCol = d ? [0.95, 0.92, 0.75] : L.arena || L.fx ? [0.5, 0.56, 0.95] : g ? [0.55, 0.95, 0.72] : [1, 0.6, 0.42]; VW.fog = d ? 0.35 : L.fx ? 0.4 : L.arena ? 0.6 : g ? 0.75 : 0.7; VW.relief = d ? 0.5 : 0.7; VW.bloom = d ? 0.45 : 0.6; VW.rough = g ? 0.5 : L.arena ? 0.46 : 0.66;
  // Gentle, mostly neutral fill. Preserve the palette and sprite edges instead of crushing blacks.
  const clear = G.world.th.clearLighting;
  VW.clarity = clear ? .78 : 0;
  if (clear) { VW.fog = d ? .08 : .13; VW.bloom = .18; VW.relief = .24; VW.rough = .85; VW.fogCol = g ? [.65, .8, .8] : [.86, .77, .75]; }
  return VW;
}
function glowMap(W) { // the light every lava tile gives off, painted once at an eighth of the size
  if (W.lmap) return W.lmap; const c = (W.lmap = cv(W.w * 2, W.h * 2)), g = c.getContext('2d'), s = glow(W.th.lava); g.globalCompositeOperation = 'lighter';
  for (const i of W.lava) { const x = (i % W.w) * 2 + 1, y = ((i / W.w) | 0) * 2 + 1; g.globalAlpha = 0.085; g.drawImage(s, x - 9, y - 9, 18, 18);  }
  return c;
}
// light thrown up by the pools dances on the banks and walls round them
let rip = null;
function ripple(g, Wd, qx, qy, w, h, t) {
  if (!rip || rip.width !== w || rip.height !== h) rip = cv(w, h); const r = rip.getContext('2d'); r.globalCompositeOperation = 'source-over'; r.globalAlpha = 1; r.fillStyle = '#000'; r.fillRect(0, 0, w, h);
  r.save(); r.scale(0.5, 0.5); caustics(r, 0, 0, w * 2, h * 2, t * 0.8, wet(Wd.th) ? '#c8ffa0' : '#ffb050', 1, -qx * 2, -qy * 2); r.restore(); r.globalCompositeOperation = 'multiply'; r.imageSmoothingEnabled = true; r.drawImage(glowMap(Wd), qx, qy, Wd.pw / SC, Wd.ph / SC); g.globalAlpha = 0.34; g.drawImage(rip, 0, 0);
}
export function drawLight(G, ctx, cx, cy, W, H, t) {
  if (Glass.stable) return; // don't overlay the whole world, even if called by an older client
  const Wd = G.world, p = G.p, clear = !!Wd.th.clearLighting, power = clear ? .48 : 1, w = Math.ceil(W / SC) + 1, h = Math.ceil(H / SC) + 1, d = day(G), qx = -cx / SC, qy = -cy / SC;
  if (!lm || lm.width !== w || lm.height !== h) { lm = cv(w, h); lg = lm.getContext('2d'); }
  const g = lg; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = ambient(G); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
  const add = (x, y, r, c, a) => { const X = x / SC + qx, Y = y / SC + qy, R = r / SC; if (a <= 0.01 || X < -R || Y < -R || X > w + R || Y > h + R) return; g.globalAlpha = Math.min(1, a * power); g.drawImage(glow(c), X - R, Y - R, R * 2, R * 2); };
  const fl = still.matches ? 1 : 0.94 + Math.sin(t * 9) * 0.03 + Math.sin(t * 23) * 0.03;
  if (Wd.lava.length && !Wd.lanes) { g.globalAlpha = (still.matches ? 0.9 : 0.86 + Math.sin(t * 1.7) * 0.08) * power; g.drawImage(glowMap(Wd), qx, qy, Wd.pw / SC, Wd.ph / SC); if (Wd.lavaSeen && Glass.gear < 2 && !still.matches && !clear) ripple(g, Wd, qx, qy, w, h, t); }
  const py = p.y - p.zs - 12;
  if (!d) { add(p.x, py, 185, G.rageOn ? '#ff8a5a' : '#ffd9a6', 0.42 * fl); add(p.x, py, 80, '#ffe8c8', 0.18); } else add(p.x, py, 110, '#fff0d0', 0.08);
  if (p.muzzle > 0) { const a = p.aim || 0; add(p.x + Math.cos(a) * 22, py + Math.sin(a) * 18, 95, '#ffc060', 0.55); }
  for (const f of Wd.flames || []) add(f[0], f[1] - 4, 62, '#ff9a4a', 0.4 * (0.85 + Math.sin(t * 11 + f[0]) * 0.15));
  for (const f of Wd.shrooms || []) add(f[0], f[1] - 4, 44, f[2], 0.34 + Math.sin(t * 1.6 + f[0]) * 0.08);
  for (const r of Wd.rooms || []) {
    const x = r.x * 16, y = r.y * 16, rw = r.w * 16, rh = r.h * 16; if (x > cx + W + 80 || y > cy + H + 80 || x + rw < cx - 80 || y + rh < cy - 80) continue;
    for (const q of r.doors || []) { const [ax, ay] = q.tiles[0], hz = q.side === 'S' || q.side === 'N'; add(ax * 16 + (hz ? 24 : 8), ay * 16 + (hz ? (q.side === 'S' ? 10 : -14) : 8), 78, '#ffb868', 0.42 * fl); }
    if (r.a > 0.3 && r.sty !== undefined) for (let k = 40; k < rw - 20; k += 72) add(x + k, y + rh + 8, 46, '#ffc070', 0.26 * r.a);
    if (r.a < 0.98) { const k = 1 - r.a; add(x + rw / 2, y + rh / 2, Math.max(rw, rh) * 0.62, '#ffd8a0', 0.22 * k); for (const o of r.life || []) if (o[0] === 'fire' || o[0] === 'flame') add(o[1], o[2] - 5, 90, '#ff9a4a', 0.5 * k * fl); else if (o[0] === 'glow') add(o[1], o[2], 60, col6(o[3]), 0.32 * k); }
  }
  let n = 0; const m = d ? 0.35 : 1;
  for (const b of G.bullets) { if (n++ > 46) break; add(b.x, b.y - b.z, 34, b.col ? col6(b.col) : '#ffc860', 0.26 * m); }
  n = 0; for (const b of G.ebullets) { if (n++ > 40) break; add(b.x, b.y - (b.z || 0), 46, '#ff7a30', 0.42 * m); }
  for (const s of G.shots) add(s.x, s.y - s.z - 10, 84, col6(s.col), 0.5 * m);
  for (const r of G.rockets) add(r.x, r.y, 60, '#ffa050', 0.45 * m);
  for (const r of G.rings) { const k = 1 - r.t / 0.35; if (k > 0) add(r.x, r.y - r.z, r.r * 1.7 + 30, col6(r.c), 0.55 * k * m); }
  for (const b of G.bolts) add(b.pts[b.pts.length - 1][0], b.pts[b.pts.length - 1][1], 70, col6(b.c), 0.5 * m);
  for (const f of booms) add(f.x, f.y - f.z, f.r * 3.4, '#ffb050', 0.95 * clamp(1 - f.t / 0.45, 0, 1) * (d ? 0.5 : 1));
  n = 0; for (const P of G.particles) if (P.life > 0 && P.add && (++n & 3) === 0) add(P.x, P.y - P.z, 22, col6(P.color), 0.2 * (P.life / P.max) * m);
  n = 0; for (const k of G.pickups) { if (k.k === 'xp') { if (k.v < 3 || n++ > 24) continue; add(k.x, k.y - 4, 22, k.v >= 12 ? '#ff6ad8' : '#8ad0ff', 0.22); } else add(k.x, k.y - 6, 42, k.k === 'duck' ? '#ffd24a' : k.k === 'heart' ? '#ff7a8a' : '#a0ffe0', 0.32); }
  for (const o of G.props) add(o.x, o.y - 12, 66, o.k === 'relic' ? '#ffe28a' : o.k === 'guitar' ? '#b07aff' : o.k === 'cd' ? '#6ab8ff' : '#ffd8a0', o.k === 'relic' ? 0.5 : 0.22);
  for (const e of G.enemies) { if (e.golden) add(e.x, e.y - 14, 90, '#ffd24a', 0.5); else if (e.boss) add(e.x, e.y - 40, e.arena ? 120 : 150, e.enraged ? '#ff6a3a' : '#ffd0b0', e.arena ? 0.12 : 0.26); else if (e.elite) add(e.x, e.y - 10, 44, '#c89aff', 0.26); else if (e.burnT > 0) add(e.x, e.y - 8, 34, '#ff8a3a', 0.3); }
  Glass.view = look(G, W, H, cx, cy, w, h, d);
  const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = clear ? .58 : 1; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(lm, cx, cy, w * SC, h * SC);
  // heat haze over the lava and a glow round everything bright
  ctx.globalCompositeOperation = 'lighter';
  if (Wd.lavaSeen) { ctx.globalAlpha = (wet(Wd.th) ? 0.16 : 0.24) * power; ctx.drawImage(glowMap(Wd), 0, 0, Wd.pw, Wd.ph); }
  const hal = (x, y, r, c, a) => { ctx.globalAlpha = a * power; ctx.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
  if (p.muzzle > 0) hal(p.x + Math.cos(p.aim || 0) * 24, py + Math.sin(p.aim || 0) * 20, 30, '#ffb040', 0.5);
  for (const f of Wd.flames || []) if (f[0] > cx - 20 && f[0] < cx + W + 20 && f[1] > cy - 20 && f[1] < cy + H + 20) hal(f[0], f[1] - 4, 15, '#ff9a3a', 0.3);
  for (const f of Wd.shrooms || []) if (f[0] > cx - 20 && f[0] < cx + W + 20 && f[1] > cy - 20 && f[1] < cy + H + 20) hal(f[0], f[1] - 5, 12, f[2], 0.34);
  if (pace.q > 0) { n = 0; for (const b of G.bullets) { if (b.look || n++ > 40) continue; hal(b.x, b.y - b.z, 9, b.col ? col6(b.col) : '#ffb84a', 0.42); } n = 0; for (const b of G.ebullets) { if (n++ > 40) break; hal(b.x, b.y - (b.z || 0), 14, '#ff5a1a', 0.5); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = s;
}

// ── cast shadows ── the sprite's own outline, laid over on the ground away from the sun (upper left)
const SX = 0.72, SY = 0.36;
function dark(name, fr, flip) { const s = S[name]; if (!s) return null; const k = (fr % s.f.length) * 2 + (flip ? 1 : 0), a = (s.sf ||= []); if (a[k]) return a[k]; const src = s.f[k >> 1][k & 1], c = cv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0412'; g.fillRect(0, 0, c.width, c.height); return (a[k] = soften(c, s.h / src.height)); }
// crisp where the feet touch the ground, softer the further the shadow falls
function soften(c, k) {
  const W = c.width, H = c.height, P = 3, o = cv(W + P * 2, H + P), g = o.getContext('2d', { willReadFrequently: true }); g.drawImage(c, P, P); const im = g.getImageData(0, 0, o.width, o.height), a = im.data, w = o.width, h = o.height, s = new Float32Array(w * h); for (let i = 0; i < s.length; i++) s[i] = a[i * 4 + 3];
  for (let y = 0; y < h; y++) { const r = Math.min(3, ((h - 1 - y) * k) / 9), R = Math.ceil(r); for (let x = 0; x < w; x++) { let q = 0, n = 0; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const e = clamp(r + 0.6 - Math.hypot(u, v), 0, 1); if (!e) continue; n += e; const X = x + u, Y = y + v; if (X >= 0 && Y >= 0 && X < w && Y < h) q += s[Y * w + X] * e; } const i = (y * w + x) * 4; a[i] = 10; a[i + 1] = 4; a[i + 2] = 18; a[i + 3] = q / n; } }
  g.putImageData(im, 0, 0); const f = cv(w, h); f.getContext('2d').drawImage(o, 0, 0); f.pad = P; return f;
}
export function castSprite(ctx, name, x, y, fr = 0, flip = false, scale = 1, up = 0, a = 0.42) {
  const c = dark(name, fr, flip); if (!c) return false; const s = S[name], z = (s.w * scale) / (c.width - c.pad * 2), w = c.width * z, h = c.height * z, sm = ctx.imageSmoothingEnabled;
  ctx.save(); ctx.globalAlpha = a; ctx.transform(1, 0, -SX, -SY, Math.round(x + up * SX), Math.round(y + up * SY) - 1); ctx.imageSmoothingEnabled = true; ctx.drawImage(c, -w / 2, -h, w, h); ctx.restore(); ctx.imageSmoothingEnabled = sm; return true;
}
let sil = null;
export function castCanvas(ctx, src, x, y, ox, oy, a = 0.42) { // for the big puppets: last frame's drawing, in one colour
  if (!src || !src.width) return; if (!sil || sil.width !== src.width || sil.height !== src.height) sil = cv(src.width, src.height); const g = sil.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, sil.width, sil.height); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0412'; g.fillRect(0, 0, sil.width, sil.height);
  ctx.save(); ctx.globalAlpha = a; ctx.transform(1, 0, -SX, -SY, x, y); ctx.drawImage(sil, -ox, -oy); ctx.restore();
}
export function softBlob(ctx, x, y, rx, ry, a = 0.5) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = a; ctx.drawImage(glow('#0a0412'), x - rx * 1.5, y - ry * 1.5, rx * 3, ry * 3); ctx.restore(); }

// ── fireballs ──
const booms = []; const discs = new Map();
function disc(c, r) { const k = c + r; let o = discs.get(k); if (o) return o; o = cv(r * 2 + 1, r * 2 + 1); const g = o.getContext('2d'); g.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r + r * 0.6 - y * y)); g.fillRect(r - w, y + r, w * 2 + 1, 1); } discs.set(k, o); return o; }
const FIRE = ['#fffbe0', '#ffe27a', '#ffb03a', '#ff7420', '#c83c14', '#6a2418'], SMOKE = ['#4a3a3a', '#3a2e34', '#2c242c'];
const warm = (c) => { const [r, g, b] = rgb(col6(c)); return r > 200 && b < 130 && g < 225; };
export function boom(G, x, y, r, c, z) {
  if (r < 26 || !warm(c) || booms.length > 9 || booms.some((b) => b.t < 0.08 && Math.hypot(b.x - x, b.y - y) < 24)) return; r = Math.min(58, r * 0.62);
  const pf = []; for (let i = 0; i < 9 + r / 6; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.75; pf.push([Math.cos(a) * d, Math.sin(a) * d * 0.62, 0.35 + Math.random() * 0.4, Math.random() * 0.12, 8 + Math.random() * 16]); }
  booms.push({ x, y, z, r, t: 0, pf }); scorch(G.world, x, y - z, r);
}
export function resetFx() { booms.length = 0; }
let burnt = null;
function scorch(W, x, y, r) { // a burnt patch that stays on the ground
  if (!W || !W.canvas || (W.burns = (W.burns || 0) + 1) > 160) return; const i = W.idx(x, y); if (i < 0 || W.g[i] === 1 || W.g[i] === 2) return;
  burnt ||= [1, 2, 3].map((k) => { const c = cv(48, 32), g = c.getContext('2d'), f = noise(), d = g.createImageData(48, 32); for (let v = 0; v < 32; v++) for (let u = 0; u < 48; u++) { const e = Math.hypot((u - 24) / 24, (v - 16) / 16) + (at(f, u * 4 + k * 70, v * 4) - 0.45) * 1.1, a = clamp((0.95 - e) * 1.5, 0, 0.62) + (e < 0.9 ? BAYER[(v & 3) * 4 + (u & 3)] * 0.16 : 0), o = (v * 48 + u) * 4; d.data[o] = 14; d.data[o + 1] = 7; d.data[o + 2] = 10; d.data[o + 3] = clamp(a, 0, 1) * 255; } g.putImageData(d, 0, 0); return c; });
  const g = W.canvas.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, W.oy); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 0.8; const w = r * 2.1, h = r * 1.4; g.drawImage(burnt[(W.burns % 3)], Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h)); g.restore();
}
let lastT = 0;
export function drawBooms(ctx, t) {
  const dt = clamp(t - lastT, 0, 0.05); lastT = t;
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i]; b.t += dt; if (b.t > 0.95) { booms.splice(i, 1); continue; } const X = b.x, Y = b.y - b.z;
    for (const [px, py, s, del, up] of b.pf) { const k = (b.t - del) / 0.8; if (k <= 0 || k >= 1) continue; const grow = 0.45 + 0.55 * Math.min(1, k * 5), smoke = k > 0.42, R = Math.max(1, Math.round(b.r * s * grow * (smoke ? 1.05 - k * 0.5 : 1 - k * 0.35)));
      const c = smoke ? SMOKE[Math.min(2, ((k - 0.42) * 5) | 0)] : FIRE[Math.min(5, (k * 14) | 0)], x = Math.round(X + px * (0.6 + k * 0.7) - R), y = Math.round(Y + py * (0.6 + k * 0.6) - up * k * 1.6 - 5 - R);
      ctx.globalAlpha = smoke ? 0.6 * (1 - k) / 0.58 : 1; ctx.drawImage(disc(c, R), x, y); if (!smoke && k < 0.3 && R > 3) ctx.drawImage(disc(FIRE[Math.max(0, ((k * 14) | 0) - 1)], Math.round(R * 0.6)), x + Math.round(R * 0.25), y + Math.round(R * 0.2)); }
    if (b.t < 0.5) { const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (Glass.stable ? .26 : .75) * (1 - b.t / 0.5); const R = b.r * 1.9; ctx.drawImage(glow('#ff9a3a'), X - R, Y - R - 6, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = s; }
  } ctx.globalAlpha = 1;
}

// ── air ── mist, drifting embers or fireflies; clouds and sunbeams outdoors
const mists = new Map();
function mist(col) { let c = mists.get(col); if (c) return c; const f = noise(), q = rgb(col); c = cv(128, 128); const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const o = (y * 128 + x) * 4, v = clamp((at(f, x * 2, y * 2) - 0.46) * 3, 0, 1); d.data[o] = q[0]; d.data[o + 1] = q[1]; d.data[o + 2] = q[2]; d.data[o + 3] = v * 255; } g.putImageData(d, 0, 0); mists.set(col, c); return c; }
let beam = null;
function beams() { if (beam) return beam; beam = cv(128, 64); const g = beam.getContext('2d'); for (const [x, w, a] of [[18, 15, 0.5], [46, 8, 0.35], [78, 20, 0.55], [108, 9, 0.3]]) { const q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, 'rgba(255,240,190,0)'); q.addColorStop(0.5, `rgba(255,240,190,${a})`); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, 64); } g.globalCompositeOperation = 'destination-in'; const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, '#000'); q.addColorStop(0.55, 'rgba(0,0,0,0.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 64); return beam; }
export function clouds(ctx, cx, cy, W, H, t, a = 0.3) { if (pace.q < 1) return; if (still.matches) t = 0; const s = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.globalAlpha = a; ctx.save(); ctx.translate(cx, cy); wrap(ctx, mist('#0c2038'), cx + t * 9, cy + t * 4, W, H, 900); ctx.restore(); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = s; }
export function sunbeams(ctx, W, H, t, cx = 0, a = 0.3) { if (pace.q < 1) return; if (still.matches) t = 0; const s = ctx.imageSmoothingEnabled; ctx.save(); ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (0.8 + Math.sin(t * 0.5) * 0.2); ctx.transform(1, 0, 0.55, 1, 0, 0); const w = W * 0.95, o = (((cx * 0.35 - t * 3) % w) + w) % w; for (let x = -o - w; x < W; x += w) ctx.drawImage(beams(), x, 0, w, H * 0.95); ctx.restore(); ctx.imageSmoothingEnabled = s; }
export function drawAir(G, ctx, cx, cy, W, H, t) { // screen space, over the level and under the read-outs
  if (Glass.stable) return;
  const clear = !!G.world.th.clearLighting;
  if (day(G)) { sunbeams(ctx, W, H, t, cx, clear ? .12 : .24); return; } if (G.L.fx) return;
  const w = wet(G.world.th), ar = !!G.L.arena, T = still.matches ? 0 : t, s = ctx.imageSmoothingEnabled;
  if (pace.q > 0) { ctx.imageSmoothingEnabled = true; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (w ? 0.15 : ar ? 0.07 : 0.1) * (clear ? .24 : 1); wrap(ctx, mist(w ? '#7ab8a0' : ar ? '#8a98d8' : '#c86a48'), cx * 1.12 + T * 11, cy * 1.12 + T * 3, W, H, 620); ctx.globalAlpha *= 0.7; wrap(ctx, mist(w ? '#a0c890' : ar ? '#a08ad0' : '#8a5a78'), cx * 1.3 - T * 8, cy * 1.3 + T * 5, W, H, 430); ctx.imageSmoothingEnabled = s; }
  if (!still.matches) { ctx.globalCompositeOperation = 'lighter'; const n = clear ? 9 : pace.q > 0 ? 30 : 14;
    for (let i = 0; i < n; i++) { const a = i * 97.13, dp = 1 + (i % 4) * 0.12, fx = w ? Math.sin(t * 0.5 + a) * 34 + Math.sin(t * 1.3 + a) * 9 : Math.sin(t * 0.9 + a) * 14, fy = w ? Math.cos(t * 0.4 + a * 1.7) * 26 : -t * (12 + (i % 5) * 6), M = 40, X = ((((a * 7.3 + fx - cx * dp) % (W + M)) + W + M) % (W + M)) - M / 2, Y = ((((a * 3.7 + fy - cy * dp) % (H + M)) + H + M) % (H + M)) - M / 2, pul = w ? Math.max(0, Math.sin(t * 1.4 + a)) : 0.55 + 0.45 * Math.sin(t * 5 + a); if (pul < 0.05) continue;
      const c = w ? '#d8ff7a' : ar ? '#a8b8ff' : i % 3 ? '#ff8a3a' : '#ffd060'; ctx.globalAlpha = pul * (ar ? 0.35 : 0.9) * (clear ? .48 : 1); ctx.fillStyle = c; const z = i % 5 === 0 ? 2 : 1; ctx.fillRect(Math.round(X), Math.round(Y), z, z); if (pace.q > 0 && !ar && !clear) { ctx.globalAlpha = pul * 0.4; const r = w ? 8 : 5; ctx.drawImage(glow(c), Math.round(X) - r, Math.round(Y) - r, r * 2 + 1, r * 2 + 1); } } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = s;
}
// little fires and glowing mushrooms on the ground
export function drawFlames(W, ctx, cx, cy, vw, vh, t) {
  for (const [x, y] of W.flames || []) { if (x < cx - 12 || x > cx + vw + 12 || y < cy - 6 || y > cy + vh + 20) continue; const q = Math.floor(t * 10 + x) % 4;
    for (let k = 0; k < 3; k++) { const c = ['#d8401a', '#ff9a2a', '#ffe88a'][k], h = [9, 6, 3][k] + ((q + k) % 3), w = [6, 4, 2][k]; ctx.fillStyle = c; for (let v = 0; v < h; v++) { const f = v / h, ww = Math.max(1, Math.round(w * (1 - f * f))), sw = Math.round(Math.sin(t * 9 + v * 0.7 + x) * f * 1.8); ctx.fillRect(x - (ww >> 1) + sw, y + 1 - v, ww, 1); } }
    const e = (t * 0.9 + x * 0.13) % 1; ctx.globalAlpha = 1 - e; ctx.fillStyle = '#ffb04a'; ctx.fillRect(Math.round(x + Math.sin(e * 7 + x) * 3), Math.round(y - 8 - e * 18), 1, 1); ctx.globalAlpha = 1; }
}

// ── pace ── the slow-phone gears live in glass.js; the last one also drops the mist and halos here
export const pace = { get q() { return Glass.stable || Glass.gear > 2 ? 0 : 2; } };
export const noiseMap = () => noise();
