// Light and bloom. Every scene is drawn flat first; then a small light map (a quarter of the view) is multiplied over it,
// and the hot pixels are blurred and added back on top. Both are a handful of scaled drawImage calls, so phones cope.
//   light.begin(ambient, W, H, cx, cy) → add(x, y, r, colour, strength)… → end(ctx) → later bloom(ctx, k)
// FX.q is the picture level: 2 everything, 1 no bloom and fewer lights, 0 flat (just the old look). guard() lowers it when frames run long.
import { cv } from './util.js';

const K = 4;
export const FX = { q: 2 };

const glows = new Map();
// A soft round glow in any CSS colour (made once, kept)
export function glow(col) {
  let c = glows.get(col); if (c) return c;
  if (glows.size > 160) glows.clear();
  c = cv(64, 64); const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [p, a] of [[0, 1], [0.15, 0.82], [0.35, 0.46], [0.6, 0.17], [0.82, 0.04], [1, 0]]) r.addColorStop(p, `rgba(255,255,255,${a})`);
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 64, 64);
  glows.set(col, c); return c;
}
export function drawGlow(ctx, x, y, r, col, a = 1) { ctx.globalAlpha = a; ctx.drawImage(glow(col), x - r, y - r, r * 2, r * 2); }

let map, mg, b1, g1, b2, g2;
function size(W, H) {
  const w = Math.ceil(W / K), h = Math.ceil(H / K); if (map && map.width === w && map.height === h) return;
  map = cv(w, h); mg = map.getContext('2d'); b1 = cv(w, h); g1 = b1.getContext('2d'); b2 = cv(w >> 1, h >> 1); g2 = b2.getContext('2d');
}
const V = { x: 0, y: 0, w: 0, h: 0, on: false };
export const light = {
  begin(amb, W, H, cx, cy) {
    V.on = FX.q > 0; if (!V.on) return; size(W, H); V.x = cx; V.y = cy; V.w = W; V.h = H;
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.fillStyle = amb; mg.fillRect(0, 0, map.width, map.height);
    mg.globalCompositeOperation = 'lighter'; mg.setTransform(1 / K, 0, 0, 1 / K, -cx / K, -cy / K);
  },
  // r is in world px; anything off screen is skipped
  add(x, y, r, col, a = 1) {
    if (!V.on || a <= 0.01 || x + r < V.x || y + r < V.y || x - r > V.x + V.w || y - r > V.y + V.h) return;
    mg.globalAlpha = a > 1 ? 1 : a; mg.drawImage(glow(col), x - r, y - r, r * 2, r * 2);
  },
  // a whole picture of light in world px (the lava glow each level bakes)
  sheet(c, x, y, w, h, a) { if (!V.on) return; mg.globalAlpha = a; mg.drawImage(c, x, y, w, h); },
  end(ctx) { // ctx must be in screen space
    if (!V.on) return;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(map, 0, 0, map.width * K, map.height * K);
    ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
  },
  bloom(ctx, W, H, k = 0.5) {
    if (FX.q < 2) return; size(W, H);
    const w = b1.width, h = b1.height;
    g1.globalCompositeOperation = 'copy'; g1.imageSmoothingEnabled = true; g1.drawImage(ctx.canvas, 0, 0, w, h);
    g2.globalCompositeOperation = 'copy'; g2.imageSmoothingEnabled = true; g2.drawImage(b1, 0, 0, b2.width, b2.height);
    // times itself twice: only what was already bright is left
    g1.globalCompositeOperation = 'multiply'; g1.drawImage(b2, 0, 0, w, h); g1.drawImage(b2, 0, 0, w, h);
    g2.globalCompositeOperation = 'copy'; g2.drawImage(b1, 0, 0, b2.width, b2.height);
    ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = k * 0.55; ctx.drawImage(b1, 0, 0, W, H); ctx.globalAlpha = k; ctx.drawImage(b2, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = false; ctx.globalCompositeOperation = 'source-over';
  },
};

// Speed guard: if frames stay long for two seconds, drop one picture level. If that did not help (a phone in low power
// mode is held at 30 frames whatever we draw), put it back and stop looking.
const Q = { t: 0, n: 0, sum: 0, was: 0, done: false };
export function guard(ms) {
  if (Q.done || ms > 150) return;
  Q.t += ms; Q.sum += ms; Q.n++; if (Q.t < 2000) return;
  const avg = Q.sum / Q.n; Q.t = Q.sum = Q.n = 0;
  if (Q.was) { if (avg > Q.was * 0.92) { FX.q++; Q.done = true; return; } Q.was = 0; }
  if (avg > 23 && FX.q > 0) { Q.was = avg; FX.q--; }
}

// A sprite's own shape, laid on the ground away from the sun (top left, as in world.js castShadow)
const shades = new WeakMap();
const shade = (c) => { let o = shades.get(c); if (!o) { o = cv(c.width, c.height); const g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0a0212'; g.fillRect(0, 0, o.width, o.height); shades.set(c, o); } return o; };
// img stands with its feet at screen x, y and hovers `up` px. The caller resets the transform afterwards.
export function castSprite(ctx, img, w, h, x, y, up = 0) { ctx.setTransform(1, 0, -0.62, -0.42, x + up * 0.62, y + up * 0.42); ctx.drawImage(shade(img), -w / 2, -h, w, h); }

