// Lane Siege's look: baked once into the level canvas by World.buildLanes (paintLanes), then a little life on top
// every frame (drawLanesLife: river shimmer, puddle ripples, splashes and mud flecks under your feet, fireflies).
// Walls are a forest of round trees; open ground is grass; lanes are dirt roads; the river is shallow water you can
// wade; mud patches and puddles sit along the trails. Nothing here changes how the map plays.
import { TAU } from './util.js';
import { textures, tile, vary, caustics } from './light.js';

const TS = 16;
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); c.fill(); };
const LEAF = [ // dark, mid, light, highlight
  ['#1f4a22', '#2f6a2c', '#43893a', '#6ab04e'],
  ['#1c4426', '#2a6232', '#3a8040', '#5fa85a'],
  ['#24481c', '#386a26', '#4e8a30', '#7ab048'],
  ['#5a2e14', '#a0521e', '#d0782a', '#f0a84a'], // a few autumn trees
];

export function paintLanes(W, c, rng) {
  const { w, h, g } = W, open = (tx, ty) => tx >= 0 && ty >= 0 && tx < w && ty < h && g[ty * w + tx] !== 2;
  const tex = textures({ ground: ['#55923e', '#5f9f46', '#4a8236'], rock: ['#86b454', '#3f6a34', '#24421e'], lava: '#3a9a3a', grass: true });
  // 1. grass on every open tile, forest floor under the trees
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    const x = tx * TS, y = ty * TS;
    if (!open(tx, ty)) { R(c, x, y - 6, TS, TS + 6, (tx + ty) % 3 ? '#16301a' : '#183420'); continue; }
    tile(c, tex.ground, x, y, x, y, TS, TS);
    if (rng() < 0.06) { const fx = x + 3 + ((rng() * 10) | 0), fy = y + 3 + ((rng() * 10) | 0), col = ['#fff2f0', '#ffe04a', '#ff8ac8', '#8ac8ff'][(rng() * 4) | 0]; R(c, fx - 1, fy, 3, 1, col); R(c, fx, fy - 1, 1, 3, col); R(c, fx, fy, 1, 1, '#ffb02a'); }
  }
  // 2. soft shade where the forest meets the grass (sun from the top left)
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    if (!open(tx, ty)) continue;
    const x = tx * TS, y = ty * TS;
    if (!open(tx, ty - 1)) { R(c, x, y, TS, 5, '#0a1a0a55'); R(c, x, y + 5, TS, 3, '#0a1a0a28'); }
    if (!open(tx - 1, ty)) { R(c, x, y, 4, TS, '#0a1a0a44'); }
  }
  // 3. the lanes: dirt roads with ruts and pebbles
  c.lineCap = 'round'; c.lineJoin = 'round';
  const road = (L, wd) => { c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = wd; c.stroke(); };
  for (const k in W.lanes) {
    const L = W.lanes[k], wd = k === 'mid' ? 58 : 48;
    c.strokeStyle = '#6a5030'; road(L, wd + 6);
    c.strokeStyle = '#9a7848'; road(L, wd);
    c.strokeStyle = '#b08c58'; road(L, wd * 0.55);
    c.strokeStyle = '#8a6a3e'; c.lineWidth = 2; c.setLineDash([9, 5]);
    for (const o of [-wd * 0.22, wd * 0.22]) { c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x + o * 0.7, y + o * 0.7) : c.moveTo(x + o * 0.7, y + o * 0.7))); c.stroke(); }
    c.setLineDash([]);
    for (const [x, y] of L) for (let n = 0; n < 26; n++) { const a = rng() * TAU, d = Math.sqrt(rng()) * wd * 0.5, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, q = rng(); R(c, px, py, 1 + rng() * 4, 1, q < 0.4 ? '#8a6a3e88' : q < 0.75 ? '#c0a06c77' : '#7a5c3488'); } // grit
    for (const [x, y] of L) for (let n = 0; n < 3; n++) { const px = x + (rng() - 0.5) * wd * 0.8, py = y + (rng() - 0.5) * wd * 0.8; R(c, px, py, 2, 1, rng() < 0.5 ? '#c8a878' : '#6a5030'); }
  }
  // 4. the river: sandy banks, shallow water, a darker channel, reeds and lily pads. Stepping stones where a lane fords it.
  const [[ax, ay], [bx, by]] = W.river, rx0 = ax * TS + 8, ry0 = ay * TS + 8, rx1 = bx * TS + 8, ry1 = by * TS + 8;
  const riv = (col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(rx0, ry0); c.lineTo(rx1, ry1); c.stroke(); };
  riv('#c8b078', 96); riv('#a89460', 88); riv('#3a8ac8', 80); riv('#2a72b4', 52); riv('#2466a6', 22);
  const len = Math.hypot(rx1 - rx0, ry1 - ry0), ux = (rx1 - rx0) / len, uy = (ry1 - ry0) / len, nx = -uy, ny = ux;
  W.water = { x0: rx0, y0: ry0, ux, uy, nx, ny, len, half: 40 };
  for (let s = 20; s < len - 20; s += 14) {
    const side = rng() < 0.5 ? -1 : 1, bx2 = rx0 + ux * s + nx * side * (38 + rng() * 6), by2 = ry0 + uy * s + ny * side * (38 + rng() * 6);
    if (rng() < 0.5) for (let k = 0; k < 3; k++) { const hx = bx2 + (rng() - 0.5) * 6; R(c, hx, by2 - 6 - rng() * 4, 1, 8, '#3a7a2a'); R(c, hx, by2 - 8 - rng() * 4, 1, 2, '#7a5a2a'); }
    if (rng() < 0.22) { const o = (rng() - 0.5) * 50, lx = rx0 + ux * s + nx * o, ly = ry0 + uy * s + ny * o; E(c, lx, ly, 5, 3, '#3a9a3a'); R(c, lx - 1, ly - 3, 2, 3, '#2a72b4'); if (rng() < 0.4) { R(c, lx + 1, ly - 2, 2, 2, '#ffb0d8'); R(c, lx + 2, ly - 1, 1, 1, '#fff'); } }
  }
  for (const k in W.lanes) for (const [x, y] of W.lanes[k]) { // fords
    const d = Math.abs((x - rx0) * nx + (y - ry0) * ny); if (d > 40) continue;
    for (let n = 0; n < 4; n++) { const sx = x + (rng() - 0.5) * 36, sy = y + (rng() - 0.5) * 36; E(c, sx, sy + 1, 5, 3, '#1a5a8a'); E(c, sx, sy, 5, 3, '#8a9a9a'); E(c, sx - 1, sy - 1, 3, 1.5, '#b8c4c4'); }
  }
  // 5. mud patches and puddles along trails, clearings and road edges (both sides mirrored, so it looks fair)
  W.muds = []; W.puddles = [];
  const spot = () => { for (let n = 0; n < 40; n++) { const tx = 6 + ((rng() * (w - 12)) | 0), ty = 6 + ((rng() * (h - 12)) | 0); if (!open(tx, ty) || !open(tx + 1, ty) || !open(tx, ty + 1) || !open(tx - 1, ty) || !open(tx, ty - 1)) continue; const x = tx * TS + 8, y = ty * TS + 8; if (Math.abs((x - rx0) * nx + (y - ry0) * ny) < 56) continue; if (Math.hypot(x - W.home[0], y - W.home[1]) < 120 || Math.hypot(x - W.away[0], y - W.away[1]) < 120) continue; return [x, y]; } return null; };
  for (let n = 0; n < 9; n++) { const q = spot(); if (!q) continue; for (const [x, y] of [q, [W.pw - q[0], W.ph - q[1]]]) W.muds.push({ x, y, r: 16 + rng() * 10 }); }
  for (let n = 0; n < 12; n++) { const q = spot(); if (!q) continue; for (const [x, y] of [q, [W.pw - q[0], W.ph - q[1]]]) W.puddles.push({ x, y, r: 6 + rng() * 6, ph: rng() * 9 }); }
  for (const m of W.muds) {
    for (let k = 0; k < 5; k++) { const a = rng() * TAU, d = rng() * m.r * 0.5; E(c, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.6, m.r * (0.5 + rng() * 0.4), m.r * (0.3 + rng() * 0.25), '#5a3e22'); }
    E(c, m.x, m.y, m.r * 0.7, m.r * 0.42, '#4a321a');
    for (let k = 0; k < 6; k++) { const a = rng() * TAU, d = rng() * m.r * 0.6; R(c, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d * 0.5, 2, 1, rng() < 0.5 ? '#7a5a34' : '#2e1e10'); }
    E(c, m.x - m.r * 0.25, m.y - m.r * 0.15, 3, 1.2, '#a08060'); // wet shine
    for (let k = 0; k < 3; k++) { const fx = m.x + (rng() - 0.5) * m.r, fy = m.y + (rng() - 0.5) * m.r * 0.5; R(c, fx, fy, 2, 2, '#2e1e10'); R(c, fx + 3, fy - 1, 1, 1, '#2e1e10'); R(c, fx + 3, fy + 2, 1, 1, '#2e1e10'); } // little duck footprints
  }
  for (const p of W.puddles) { E(c, p.x, p.y + 1, p.r + 1, p.r * 0.5 + 1, '#5a4a30'); E(c, p.x, p.y, p.r, p.r * 0.5, '#4a8ad0'); E(c, p.x - p.r * 0.3, p.y - p.r * 0.15, p.r * 0.35, p.r * 0.15, '#9ad0ff'); }
  // 6. the forest: round trees packed on every wall tile, sorted so the lower ones overlap the upper ones
  const trees = [];
  for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) {
    if (open(tx, ty)) continue;
    const oW = open(tx - 1, ty), oE = open(tx + 1, ty), oN = open(tx, ty - 1), edge = oW || oE || oN || open(tx, ty + 1);
    if (rng() > (edge ? 0.8 : 0.5)) continue;
    // edge trees are smaller and lean into the forest, so roads, trails and clearings stay easy to read
    const r = edge ? 7 + rng() * 3 : 9 + rng() * 5;
    trees.push({ x: tx * TS + 8 + (oW ? 3 : 0) - (oE ? 3 : 0) + (rng() - 0.5) * (edge ? 3 : 8), y: oN ? ty * TS + 14 : ty * TS + 10 + (rng() - 0.5) * 6, r, lift: oN ? 0.5 : 0.9, k: rng() < 0.035 ? 3 : (rng() * 3) | 0, pine: !oN && rng() < 0.15, fruit: rng() < 0.08 });
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) {
    E(c, t.x + 4, t.y + 4, t.r, t.r * 0.5, '#08140a88');
    R(c, t.x - 2, t.y - 2, 4, 6, '#4a2e18'); R(c, t.x - 2, t.y - 2, 1, 6, '#6a4626');
    const P = LEAF[t.k], cy = t.y - t.r * t.lift;
    if (t.pine) {
      for (let n = 0; n < 3; n++) { const yy = cy - 4 + n * 5, ww = t.r * (0.5 + n * 0.28); c.fillStyle = n === 2 ? P[0] : P[1]; c.beginPath(); c.moveTo(t.x, yy - 9); c.lineTo(t.x + ww, yy + 3); c.lineTo(t.x - ww, yy + 3); c.fill(); R(c, t.x - ww * 0.5, yy - 2, 2, 1, P[3]); }
      continue;
    }
    E(c, t.x + 1, cy + 2, t.r, t.r * 0.82, P[0]);
    E(c, t.x, cy, t.r * 0.9, t.r * 0.74, P[1]);
    E(c, t.x - t.r * 0.25, cy - t.r * 0.2, t.r * 0.55, t.r * 0.45, P[2]);
    for (let k = 0; k < t.r * 3; k++) { const a = rng() * TAU, d = Math.sqrt(rng()) * 0.86, u = Math.cos(a) * d, v = Math.sin(a) * d, l = -(u + v); R(c, t.x + u * t.r * 0.9, cy + v * t.r * 0.74, 2, 1, l > 0.35 ? P[3] : l > -0.2 ? P[2] : P[0]); } // leaves, lit from the top left
    R(c, t.x - t.r * 0.45, cy - t.r * 0.45, 2, 1, P[3]); R(c, t.x - t.r * 0.2, cy - t.r * 0.55, 1, 1, P[3]);
    if (t.fruit) for (let k = 0; k < 3; k++) { const fx = t.x + (rng() - 0.5) * t.r, fy = cy + (rng() - 0.3) * t.r * 0.6; R(c, fx, fy, 2, 2, '#e8402a'); R(c, fx, fy, 1, 1, '#ff9a7a'); }
  }
  // 7. bushes and mushrooms at the forest's edge
  for (let ty = 1; ty < h - 1; ty++) for (let tx = 1; tx < w - 1; tx++) {
    if (!open(tx, ty) || open(tx, ty - 1) || rng() > 0.12) continue;
    const x = tx * TS + 4 + rng() * 8, y = ty * TS + 4;
    if (rng() < 0.6) { E(c, x, y + 2, 6, 3, '#0a1a0a55'); E(c, x, y, 6, 4, '#2f6a2c'); E(c, x - 1, y - 1, 3, 2, '#55a044'); if (rng() < 0.4) R(c, x + 1, y - 1, 1, 1, '#ff5a7a'); }
    else { R(c, x, y, 2, 3, '#e8e0c8'); E(c, x + 1, y - 1, 3, 2, '#d8402a'); R(c, x, y - 2, 1, 1, '#fff'); }
  }
  vary(W.canvas, 3, 0.55);
}

// a little motion on the baked map, only near the camera
export function drawLanesLife(G, ctx, t) {
  const W = G.world, p = G.p, w = W.water; if (!w) return;
  const vx = G.cam.x, vy = G.cam.y, view = 420;
  // river: rippling light on its bed, and light dashes drifting downstream
  { ctx.save(); ctx.beginPath(); const e = 39, X = (s, o) => ctx.lineTo(w.x0 + w.ux * s + w.nx * o, w.y0 + w.uy * s + w.ny * o); X(0, -e); X(w.len, -e); X(w.len, e); X(0, e); ctx.clip(); const x = Math.round(vx - G.vw / 2 - 8), y = Math.round(vy - G.vh / 2 - 8); caustics(ctx, x, y, G.vw + 16, G.vh + 16, t, '#d0f4ff', 0.5, x - t * 6, y + t * 6); ctx.restore(); }
  ctx.fillStyle = '#9ad8ff88';
  const along = (p.x - w.x0) * w.ux + (p.y - w.y0) * w.uy;
  for (let s = Math.max(0, along - view); s < Math.min(w.len, along + view); s += 22) {
    for (const o of [-26, -10, 8, 24]) {
      const sh = (s * 7 + o * 13) % 22, k = ((t * 18 + sh) % 22) + s, x = w.x0 + w.ux * k + w.nx * o, y = w.y0 + w.uy * k + w.ny * o;
      if (Math.abs(x - vx) < view && Math.abs(y - vy) < view) ctx.fillRect(Math.round(x), Math.round(y), 4, 1);
    }
  }
  for (const q of W.puddles) { // a ripple now and then
    if (Math.abs(q.x - vx) > view || Math.abs(q.y - vy) > view) continue;
    const f = ((t + q.ph) % 3) / 3; if (f > 0.5) continue;
    ctx.strokeStyle = `rgba(200,235,255,${(0.6 - f).toFixed(2)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(q.x, q.y, q.r * f * 1.6, q.r * f * 0.8, 0, 0, TAU); ctx.stroke();
  }
  // your feet: splashes in water and puddles, flecks in mud
  const moving = Math.hypot(p.x - (G._lpx ?? p.x), p.y - (G._lpy ?? p.y)) > 0.3; G._lpx = p.x; G._lpy = p.y;
  G._lpT = (G._lpT || 0) - 1 / 60;
  if (G._lpT <= 0 && (moving || p.dashT > 0)) {
    const inRiver = Math.abs((p.x - w.x0) * w.nx + (p.y - w.y0) * w.ny) < w.half && along > 0 && along < w.len;
    const pud = W.puddles.find((q) => Math.hypot(q.x - p.x, (q.y - p.y) * 2) < q.r + 3), mud = W.muds.find((m) => Math.hypot(m.x - p.x, (m.y - p.y) * 1.6) < m.r);
    if (inRiver || pud) { G._lpT = 0.12; G.spark(p.x, p.y - 1, 3, '#bfe6ff', 45, 0.35, 2, true); }
    else if (mud) { G._lpT = 0.16; G.spark(p.x, p.y - 1, 3, '#6a4a2a', 40, 0.35, 2, true); }
  }
  // fireflies over the forest near you
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 14; k++) {
    const x = vx + Math.sin(k * 12.9 + t * 0.3) * 300 + Math.sin(t * 1.3 + k) * 12, y = vy + Math.cos(k * 7.3 + t * 0.2) * 190 + Math.cos(t * 1.1 + k * 2) * 10;
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (W.tile(tx, ty) !== 2) continue;
    const a = 0.35 + 0.35 * Math.sin(t * 3 + k * 1.7); if (a < 0.1) continue;
    ctx.fillStyle = `rgba(220,255,120,${a.toFixed(2)})`; ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    ctx.fillStyle = `rgba(220,255,120,${(a * 0.25).toFixed(2)})`; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 4, 4);
  }
  ctx.globalCompositeOperation = 'source-over';
}
