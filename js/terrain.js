// Ground, rock and lava pictures for a level, made in code once per palette. world.js render() cuts 16px tiles out of them,
// so patterns run on across tiles instead of repeating on every one. All of them wrap round at their edges.
import { cv, mulberry32 } from './util.js';

const hex = (h) => { const n = parseInt(h.slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// wrapping value noise: `cells` across a picture n px wide
function wrapNoise(rng, n, cells) {
  const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = rng(); const s = (t) => t * t * (3 - 2 * t), k = cells / n;
  return (x, y) => { const fx = (((x % n) + n) % n) * k, fy = (((y % n) + n) % n) * k, ix = fx | 0, iy = fy | 0, u = s(fx - ix), v = s(fy - iy), jx = (ix + 1) % cells, jy = (iy + 1) % cells;
    const a = g[iy * cells + ix], b = g[iy * cells + jx], c = g[jy * cells + ix], d = g[jy * cells + jx]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}
function paint(n, f, h = n) { const c = cv(n, h), g = c.getContext('2d'), d = g.createImageData(n, h); let o = 0; for (let y = 0; y < h; y++) for (let x = 0; x < n; x++) { const p = f(x, y); d.data[o++] = p[0]; d.data[o++] = p[1]; d.data[o++] = p[2]; d.data[o++] = 255; } g.putImageData(d, 0, 0); return c; }

const cache = new Map();
export function terrain(th) {
  const key = [th.ground, th.rock, th.lava, th.lava2, th.crust].join(); if (cache.has(key)) return cache.get(key);
  if (cache.size > 3) cache.clear(); // a run only needs the last few
  const rng = mulberry32(4242), out = { ground: ground(th, rng), rock: rock(th, rng), lava: lava(th, rng) };
  cache.set(key, out); return out;
}

// Dirt: soft patches of the three ground colours with dithered edges, thin cracks with a lit lip, and lit pebbles. 128px.
function ground(th, rng) {
  const n = 128, a = wrapNoise(rng, n, 5), b = wrapNoise(rng, n, 13), c = wrapNoise(rng, n, 40), w = wrapNoise(rng, n, 7), z = wrapNoise(rng, n, 9);
  const base = [hex(th.ground[2]), hex(th.ground[0]), hex(th.ground[1])], lo = mix(base[0], hex(th.rock[2]), 0.35), hi = mix(base[2], hex(th.rock[0]), 0.3), ramp = [lo, base[0], base[1], base[2], hi];
  const crack = (x, y) => Math.abs(w(x, y) * 0.7 + b(x, y) * 0.3 - 0.5) < 0.011 && z(x, y) > 0.5;
  const t = paint(n, (x, y) => {
    const v = a(x, y) * 0.5 + b(x, y) * 0.3 + c(x, y) * 0.2, k = Math.max(0, Math.min(3.999, (v - 0.24) * 7.4)) + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.55;
    let p = ramp[Math.max(0, Math.min(4, Math.round(k)))];
    if (crack(x, y)) p = mix(p, hex(th.rock[2]), 0.75); else if (crack(x, y - 1)) p = mix(p, hex(th.rock[0]), 0.4);
    return p;
  });
  const g = t.getContext('2d'), R = (x, y, q, h, col) => { g.fillStyle = col; g.fillRect(x, y, q, h); };
  for (let i = 0; i < 46; i++) { const x = 3 + ((rng() * (n - 9)) | 0), y = 3 + ((rng() * (n - 9)) | 0), s = 1 + ((rng() * 3) | 0); R(x, y + 1, s + 2, s, '#00000055'); R(x, y, s + 1, s, th.rock[1]); R(x, y, s, 1, th.rock[0]); }
  return t;
}
// Rock tops: fitted stones, each its own shade, lit from the top left, with dark gaps. 64px.
function rock(th, rng) {
  const n = 64, m = 5, pts = [], c = wrapNoise(rng, n, 24), hi = hex(th.rock[0]), mid = hex(th.rock[1]), lo = hex(th.rock[2]);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) pts.push([(x + 0.15 + rng() * 0.7) * n / m, (y + 0.15 + rng() * 0.7) * n / m, rng()]);
  const near = (x, y) => { let d1 = 1e9, d2 = 1e9, p = null; for (const q of pts) { let dx = Math.abs(x - q[0]), dy = Math.abs(y - q[1]); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const d = Math.sqrt(dx * dx + dy * dy); if (d < d1) { d2 = d1; d1 = d; p = q; } else if (d < d2) d2 = d; } return [d2 - d1, p]; };
  return paint(n, (x, y) => {
    const [e, q] = near(x, y); if (e < 1.1) return mix(mid, lo, 0.55);
    let k = 0.1 + q[2] * 0.32 + (c(x, y) - 0.5) * 0.22; const lit = near((x + n - 1) % n, (y + n - 1) % n)[0] < 1.1, dark = near((x + 1) % n, (y + 1) % n)[0] < 1.1;
    if (lit) k -= 0.28; if (dark) k += 0.24; k = Math.round(k * 8) / 8; return k < 0 ? mix(hi, [255, 236, 210], -k * 0.8) : mix(hi, mid, Math.min(1, k * 1.5));
  });
}
// Lava: two noise layers sliding across each other; where they agree the crust splits. LAVA_F frames of 64px, side by side, in a loop.
export const LAVA_F = 32;
function lava(th, rng) {
  const n = 64, a = wrapNoise(rng, n, 5), b = wrapNoise(rng, n, 6), d = wrapNoise(rng, n, 16), crust = hex(th.crust), l1 = hex(th.lava), l2 = hex(th.lava2);
  const pal = [mix(crust, [0, 0, 0], 0.25), crust, mix(crust, l1, 0.55), l1, mix(l1, l2, 0.5), l2, mix(l2, [255, 255, 235], 0.4)];
  return paint(n * LAVA_F, (X, y) => {
    const f = (X / n) | 0, x = X % n, o = f * 2, v = 1 - Math.abs(a(x + o, y + o) + b(x - o, y) - 1) * 2.1, k = v * 5.2 + (d(x, y + o) - 0.5) * 2.2 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.7 + 0.9;
    return pal[Math.max(0, Math.min(6, Math.round(k)))];
  }, n);
}
// Big soft patches of light and dark over a whole level, so no two corners look alike
export function mottle(rng, w, h) { const n = 48, a = wrapNoise(rng, n, 5), b = wrapNoise(rng, n, 11); return paint(w, (x, y) => { const v = a(x * 0.7, y * 0.7) * 0.65 + b(x, y) * 0.35, k = 196 + Math.min(1, v * 1.35) * 59; return [k, k * (0.95 + v * 0.05), k * (1.02 - v * 0.06)]; }, h); }
// Garden turf from three grass colours: soft patches with dithered edges and thousands of lit blades. 128px, wraps.
export function turf(cols, fx) {
  const rng = mulberry32(77), n = 128, a = wrapNoise(rng, n, 4), b = wrapNoise(rng, n, 12), ramp = [hex(cols[2]), hex(cols[0]), hex(cols[1])], lo = mix(ramp[0], hex(fx[0]), 0.5);
  const t = paint(n, (x, y) => { const v = a(x, y) * 0.6 + b(x, y) * 0.4, k = Math.round((v - 0.25) * 6 + (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * 0.8); return k < 0 ? lo : ramp[Math.min(2, k)]; }), g = t.getContext('2d');
  for (let i = 0; i < 900; i++) { const x = (rng() * (n - 1)) | 0, y = 1 + ((rng() * (n - 4)) | 0); g.globalAlpha = 0.45 + rng() * 0.4; g.fillStyle = rng() < 0.55 ? fx[0] : fx[1]; g.fillRect(x, y, 1, 1 + ((rng() * 3) | 0)); }
  g.globalAlpha = 1; return t;
}
