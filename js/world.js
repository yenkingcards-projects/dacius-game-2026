// Level terrain: generated once, baked to one offscreen canvas, blitted per frame.
// Enemy pathing uses a BFS flow field (cheap stand-in for Recast navmesh on a grid world).
import { mulberry32, cv, clamp, TAU } from './util.js';
import { R, E, P } from './sprites.js';

export const TS = 16;
function pickSide(rng, face) { const o = ['N', 'S', 'E', 'W'].filter((s) => s !== face); return o[(rng() * o.length) | 0]; }
export const THEMES = [
  { name: 'Brimstone Flats', ground: ['#5a2e1c', '#64341f', '#4e2818'], rock: ['#8a5236', '#4a2a1d', '#2a160d'], lava: '#ff6a1a', lava2: '#ffb02e', crust: '#8a2a0a', bg: '#1a0805', lavaF: 0.13, wallF: 0.13, brick: ['#8a3e2a', '#5a2418', '#2a0e08'], floor: ['#4a3028', '#553830', '#3e2620'], roof: ['#6a1c12', '#8a2a18', '#3a0c06'], rooms: ['The Ember Vault', 'Sulphur Cellar', 'Imp Barracks', 'The Scorched Chapel', 'Brimstone Pantry', 'Hall of Smoke'] },
  { name: 'Bone Citadel', ground: ['#3c2a34', '#43303a', '#34242d'], rock: ['#7a6a74', '#3e323c', '#1d161c'], lava: '#ff4a2a', lava2: '#ffa040', crust: '#6a1a1a', bg: '#120a10', lavaF: 0.1, wallF: 0.18, brick: ['#8a7a80', '#55484f', '#241c22'], floor: ['#3a3038', '#443840', '#2e252c'], roof: ['#3a2a44', '#55406a', '#1a1222'], rooms: ['The Ossuary', 'Skull Library', 'Bone Throne Room', 'Crypt of Whispers', 'The Marrow Forge', 'Grim Armoury'] },
  { name: "Dragon's Maw", ground: ['#2a1a1a', '#331f1d', '#241515'], rock: ['#5a3430', '#2d1b19', '#140a09'], lava: '#ff3c14', lava2: '#ffd040', crust: '#5a1408', bg: '#0e0504', lavaF: 0.17, wallF: 0.09, brick: ['#6a3a30', '#3e1e18', '#1a0806'], floor: ['#3a1e1a', '#442420', '#2c1612'], roof: ['#4a0e08', '#701a0e', '#220402'], rooms: ['Hoard Chamber', 'Egg Nursery', 'The Charred Den', 'Scale Shrine', 'Wyrm Larder', 'Ashen Gallery'] },
];

function noise(rng, w, h, cell) {
  const gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2;
  const g = new Float32Array(gw * gh); for (let i = 0; i < g.length; i++) g[i] = rng();
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, u = s(fx - ix), v = s(fy - iy);
    const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], c = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const quant = (arr, q) => { const s = Float32Array.from(arr).sort(); return s[Math.floor(clamp(q, 0, 0.999) * s.length)]; };

export class World {
  constructor(themeIdx, seed) {
    const th = (this.th = THEMES[themeIdx]);
    const W = (this.w = 96), H = (this.h = 64);
    this.pw = W * TS; this.ph = H * TS; this.seed = seed;
    const rng = mulberry32(seed);
    const g = (this.g = new Uint8Array(W * H)); // 0 ground, 1 lava, 2 wall
    const nA = noise(rng, W, H, 10), nB = noise(rng, W, H, 4), nC = noise(rng, W, H, 8), nD = noise(rng, W, H, 3);
    const lv = new Float32Array(W * H), wv = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; lv[i] = nA(x, y) * 0.7 + nB(x, y) * 0.3; wv[i] = nC(x, y) * 0.7 + nD(x, y) * 0.3; }
    const lt = quant(lv, th.lavaF), wt = quant(wv, 1 - th.wallF);
    const cx = (W / 2) | 0, cy = (H / 2) | 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = Math.hypot(x - cx, y - cy);
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) g[i] = 2;
      else if (d < 7) g[i] = 0;
      else if (wv[i] > wt) g[i] = 2;
      else if (lv[i] < lt) g[i] = 1;
    }
    this.rw = new Uint8Array(W * H); // 1 = room wall (drawn as brick)
    this.carveRooms(rng, cx, cy);
    // connectivity: anything not reachable from the centre becomes rock
    const seen = new Uint8Array(W * H), q = new Int32Array(W * H);
    let qh = 0, qt = 0; q[qt++] = cy * W + cx; seen[cy * W + cx] = 1;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[j] || g[j] === 2) continue;
        seen[j] = 1; q[qt++] = j;
      }
    }
    this.lava = [];
    for (let i = 0; i < W * H; i++) { if (!seen[i]) g[i] = 2; if (g[i] === 1) this.lava.push(i); }
    // drop any room that got cut off (its tiles are rock now)
    this.rooms = this.rooms.filter((r) => {
      if (seen[(r.y + 2) * W + r.x + 2]) return true;
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) this.rw[y * W + x] = 0;
      return false;
    });
    this.spawnX = cx * TS + 8; this.spawnY = cy * TS + 8;
    this.dist = new Uint16Array(W * H); this.fx = new Float32Array(W * H); this.fy = new Float32Array(W * H); this.q = q;
    this.ftx = -1; this.fty = -1;
    this.bub = [];
    this.render(mulberry32(seed + 99));
  }
  // Explorable rooms: brick walls, a door or two, a roof that lifts when Dacius walks in.
  carveRooms(rng, cx, cy) {
    const { w: W, h: H, g, th } = this, rooms = (this.rooms = []);
    const names = th.rooms.slice().sort(() => rng() - 0.5);
    for (let tries = 0; tries < 900 && rooms.length < 4; tries++) {
      const rw = 10 + ((rng() * 5) | 0), rh = 8 + ((rng() * 3) | 0);
      let x0, y0;
      if (!rooms.length) { const a = rng() * TAU, d = 21 + rng() * 5; x0 = Math.round(cx + Math.cos(a) * d * 1.4 - rw / 2); y0 = Math.round(cy + Math.sin(a) * d * 0.8 - rh / 2); }
      else { x0 = 4 + ((rng() * (W - rw - 8)) | 0); y0 = 4 + ((rng() * (H - rh - 8)) | 0); }
      if (x0 < 4 || y0 < 4 || x0 + rw > W - 4 || y0 + rh > H - 4) continue;
      const nx = clamp(cx, x0, x0 + rw), ny = clamp(cy, y0, y0 + rh);
      if (Math.hypot(nx - cx, ny - cy) < 14) continue;
      if (rooms.some((r) => x0 < r.x + r.w + 16 && x0 + rw + 16 > r.x && y0 < r.y + r.h + 14 && y0 + rh + 14 > r.y)) continue;
      rooms.push({ x: x0, y: y0, w: rw, h: rh, name: names[rooms.length % names.length], found: false, a: 1 });
    }
    for (const r of rooms) {
      const { x: x0, y: y0, w: rw, h: rh } = r;
      for (let y = y0 - 2; y < y0 + rh + 2; y++) for (let x = x0 - 2; x < x0 + rw + 2; x++) {
        if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) continue;
        const i = y * W + x, edge = x === x0 || y === y0 || x === x0 + rw - 1 || y === y0 + rh - 1;
        const inside = x >= x0 && y >= y0 && x < x0 + rw && y < y0 + rh;
        g[i] = !inside ? 0 : edge ? 2 : 3;
        if (inside && edge) this.rw[i] = 1;
      }
      // doors: one facing the spawn, one random
      const dx = cx - (x0 + rw / 2), dy = cy - (y0 + rh / 2);
      const face = Math.abs(dx) * 0.6 > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
      const sides = [face, pickSide(rng, face)];
      r.doors = [];
      for (const s of sides) {
        const horiz = s === 'N' || s === 'S', mid = horiz ? x0 + (rw >> 1) - 1 : y0 + (rh >> 1) - 1;
        for (let k = 0; k < 2; k++) {
          const x = horiz ? mid + k : s === 'W' ? x0 : x0 + rw - 1, y = horiz ? (s === 'N' ? y0 : y0 + rh - 1) : mid + k;
          g[y * W + x] = 3; this.rw[y * W + x] = 0;
        }
        r.doors.push(s);
      }
      // corridor from the front door toward the spawn so it's always reachable
      let x = face === 'E' ? x0 + rw + 1 : face === 'W' ? x0 - 2 : x0 + (rw >> 1);
      let y = face === 'S' ? y0 + rh + 1 : face === 'N' ? y0 - 2 : y0 + (rh >> 1);
      const dig = (x, y) => { for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const xx = x + ox, yy = y + oy; if (xx < 2 || yy < 2 || xx >= W - 2 || yy >= H - 2) continue; const j = yy * W + xx; if (!this.rw[j] && g[j] !== 3) g[j] = 0; } };
      for (let n = 0; n < 200 && (x !== cx || y !== cy); n++) { dig(x, y); if (x !== cx && (n % 2 || y === cy)) x += Math.sign(cx - x); else y += Math.sign(cy - y); }
    }
  }
  roomAt(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    for (const r of this.rooms) if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r;
    return null;
  }
  // roofs fade out over the room Dacius is standing in
  drawRoofs(ctx, px, py, dt) {
    const th = this.th, me = this.roomAt(px, py);
    for (const r of this.rooms) {
      r.a = clamp(r.a + (r === me ? -dt * 4 : dt * 3), 0, 1);
      if (r.a <= 0.01) continue;
      const x = r.x * TS, y = r.y * TS - 6, w = r.w * TS, h = (r.h - 1) * TS + 10;
      ctx.globalAlpha = r.a;
      ctx.fillStyle = th.roof[0]; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = th.roof[2];
      for (let yy = y + 6; yy < y + h; yy += 6) ctx.fillRect(x, yy, w, 1);
      for (let yy = y, k = 0; yy < y + h; yy += 6, k++) for (let xx = x + (k % 2) * 5; xx < x + w; xx += 10) ctx.fillRect(xx, yy, 1, 6);
      ctx.fillStyle = th.roof[1]; ctx.fillRect(x, y, w, 2); ctx.fillRect(x + w / 2 - 1, y, 2, h);
      ctx.fillStyle = '#00000055'; ctx.fillRect(x, y + h - 3, w, 3);
      if (!r.found) { // mystery marker
        ctx.fillStyle = '#ffcf4a'; ctx.font = 'bold 14px Rubik, sans-serif'; ctx.textAlign = 'center';
        ctx.globalAlpha = r.a * (0.6 + Math.sin(performance.now() / 300) * 0.3); ctx.fillText('?', x + w / 2 + 6, y + h / 2 + 5);
      }
    }
    ctx.globalAlpha = 1;
  }
  tile(tx, ty) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? 2 : this.g[ty * this.w + tx]; }
  tileAt(x, y) { return this.tile(Math.floor(x / TS), Math.floor(y / TS)); }
  solid(tx, ty) { return this.tile(tx, ty) === 2; }

  render(rng) {
    const { w: W, h: H, th } = this;
    const c = (this.canvas = cv(this.pw, this.ph)), g = c.getContext('2d');
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const t = this.g[ty * W + tx], x = tx * TS, y = ty * TS;
      if (t === 3) {
        R(g, x, y, TS, TS, th.floor[(tx + ty) % 2]);
        R(g, x, y, TS, 1, th.floor[2]); R(g, x, y, 1, TS, th.floor[2]);
        if (rng() < 0.25) R(g, x + 3 + ((rng() * 9) | 0), y + 3 + ((rng() * 9) | 0), 2, 1, th.floor[2]);
      } else if (t === 1) {
        R(g, x, y, TS, TS, th.lava);
        for (let k = 0; k < 3; k++) E(g, x + rng() * TS, y + rng() * TS, 1 + rng() * 3, 1 + rng() * 2, th.lava2);
        if (rng() < 0.5) R(g, x + rng() * 12, y + rng() * 12, 3, 2, th.crust);
      } else {
        R(g, x, y, TS, TS, th.ground[(rng() * th.ground.length) | 0]);
        for (let k = 0; k < 4; k++) R(g, x + ((rng() * 15) | 0), y + ((rng() * 15) | 0), 1 + ((rng() * 2) | 0), 1, rng() < 0.5 ? th.ground[2] : th.rock[0]);
        if (rng() < 0.12) { g.strokeStyle = th.rock[2]; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + rng() * 16); g.lineTo(x + 8, y + rng() * 16); g.lineTo(x + 14, y + rng() * 16); g.stroke(); }
        g.fillStyle = 'rgba(255,110,20,0.35)';
        if (this.tile(tx - 1, ty) === 1) g.fillRect(x, y, 4, TS);
        if (this.tile(tx + 1, ty) === 1) g.fillRect(x + TS - 4, y, 4, TS);
        if (this.tile(tx, ty - 1) === 1) g.fillRect(x, y, TS, 4);
        if (this.tile(tx, ty + 1) === 1) g.fillRect(x, y + TS - 4, TS, 4);
      }
    }
    // decorations
    for (let ty = 2; ty < H - 2; ty++) for (let tx = 2; tx < W - 2; tx++) {
      if (this.g[ty * W + tx] !== 0 || rng() > 0.03) continue;
      const x = tx * TS + 8, y = ty * TS + 10, k = (rng() * 6) | 0;
      if (k === 0) { E(g, x, y, 3, 2.5, '#e8e2d0'); R(g, x - 2, y - 1, 1, 1, '#2a0a0a'); R(g, x + 1, y - 1, 1, 1, '#2a0a0a'); }
      else if (k === 1) { R(g, x - 4, y, 8, 1, '#d8d2c0'); R(g, x - 1, y - 3, 1, 6, '#d8d2c0'); }
      else if (k === 2) { E(g, x, y, 4, 3, th.rock[1]); E(g, x - 1, y - 1, 3, 2, th.rock[0]); }
      else if (k === 3) { P(g, [x - 2, y + 2, x, y - 6, x + 2, y + 2], '#ff7a3a'); P(g, [x + 1, y + 2, x + 3, y - 3, x + 4, y + 2], '#ffb05a'); }
      else if (k === 4) { // duck banner
        R(g, x, y - 18, 1, 20, '#5a3a20'); R(g, x + 1, y - 18, 8, 11, '#a01818'); P(g, [x + 1, y - 7, x + 9, y - 7, x + 5, y - 4], '#a01818');
        E(g, x + 5, y - 13, 2.2, 1.7, '#ffcc2a'); E(g, x + 6, y - 15, 1.2, 1.2, '#ffcc2a');
      } else { R(g, x, y - 10, 2, 12, '#3a2418'); R(g, x - 4, y - 7, 5, 1, '#3a2418'); R(g, x + 1, y - 9, 4, 1, '#3a2418'); }
    }
    // rock walls with 3/4 "height"
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      if (this.g[ty * W + tx] !== 2) continue;
      const x = tx * TS, y = ty * TS;
      if (this.rw[ty * W + tx]) {
        R(g, x, y - 6, TS, TS, th.brick[0]);
        for (let k = 0; k < 4; k++) { R(g, x, y - 6 + k * 4, TS, 1, th.brick[1]); R(g, x + (k % 2 ? 4 : 11), y - 6 + k * 4, 1, 4, th.brick[1]); }
        if (!this.solid(tx, ty - 1)) R(g, x, y - 6, TS, 1, '#ffffff33');
        if (!this.solid(tx, ty + 1)) { R(g, x, y + 10, TS, 6, th.brick[1]); R(g, x, y + 12, TS, 1, th.brick[2]); R(g, x + 7, y + 10, 1, 2, th.brick[2]); R(g, x + 2, y + 12, 1, 3, th.brick[2]); R(g, x + 12, y + 12, 1, 3, th.brick[2]); R(g, x, y + 15, TS, 1, th.brick[2]); }
        continue;
      }
      R(g, x, y - 6, TS, TS, th.rock[0]);
      for (let k = 0; k < 3; k++) R(g, x + ((rng() * 14) | 0), y - 6 + ((rng() * 14) | 0), 2, 1, th.rock[1]);
      if (!this.solid(tx, ty - 1)) R(g, x, y - 6, TS, 1, '#ffffff22');
      if (!this.solid(tx, ty + 1)) {
        R(g, x, y + 10, TS, 6, th.rock[1]); R(g, x, y + 15, TS, 1, th.rock[2]);
        if (rng() < 0.5) R(g, x + ((rng() * 14) | 0), y + 11, 1, 4, th.rock[2]);
      }
    }
  }

  draw(ctx, cx, cy, W, H) {
    ctx.fillStyle = this.th.bg; ctx.fillRect(0, 0, W, H);
    let sx = cx, sy = cy, dx = 0, dy = 0, w = W, h = H;
    if (sx < 0) { dx = -sx; w += sx; sx = 0; }
    if (sy < 0) { dy = -sy; h += sy; sy = 0; }
    if (sx + w > this.pw) w = this.pw - sx;
    if (sy + h > this.ph) h = this.ph - sy;
    if (w > 0 && h > 0) ctx.drawImage(this.canvas, sx, sy, w, h, dx, dy, w, h);
  }
  // lava bubbles + embers, only in view
  updateFx(dt, cx, cy, W, H) {
    if (this.lava.length && this.bub.length < 34) {
      for (let k = 0; k < 6; k++) {
        const i = this.lava[(Math.random() * this.lava.length) | 0], x = (i % this.w) * TS + Math.random() * TS, y = ((i / this.w) | 0) * TS + Math.random() * TS;
        if (x > cx - 10 && x < cx + W + 10 && y > cy - 10 && y < cy + H + 10) { this.bub.push({ x, y, t: 0, max: 0.6 + Math.random() * 0.8, ember: Math.random() < 0.4 }); break; }
      }
    }
    for (let i = this.bub.length - 1; i >= 0; i--) { const b = this.bub[i]; b.t += dt; if (b.ember) b.y -= 22 * dt; if (b.t > b.max) this.bub.splice(i, 1); }
  }
  drawFx(ctx) {
    for (const b of this.bub) {
      const k = b.t / b.max;
      if (b.ember) { ctx.fillStyle = k < 0.5 ? '#ffd040' : '#ff6a1a'; ctx.fillRect(b.x, b.y, 1, 1); }
      else { ctx.fillStyle = this.th.lava2; ctx.beginPath(); ctx.arc(b.x, b.y, 0.5 + k * 2.5, 0, TAU); ctx.fill(); }
    }
  }

  // BFS flow field toward the player's tile
  flow(px, py) {
    const W = this.w, H = this.h, tx = clamp(Math.floor(px / TS), 0, W - 1), ty = clamp(Math.floor(py / TS), 0, H - 1);
    if (tx === this.ftx && ty === this.fty) return;
    this.ftx = tx; this.fty = ty;
    const dist = this.dist, q = this.q, g = this.g;
    dist.fill(65535);
    let qh = 0, qt = 0; const s = ty * W + tx; dist[s] = 0; q[qt++] = s;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0, nd = dist[i] + 1;
      if (x > 0 && g[i - 1] !== 2 && dist[i - 1] > nd) { dist[i - 1] = nd; q[qt++] = i - 1; }
      if (x < W - 1 && g[i + 1] !== 2 && dist[i + 1] > nd) { dist[i + 1] = nd; q[qt++] = i + 1; }
      if (y > 0 && g[i - W] !== 2 && dist[i - W] > nd) { dist[i - W] = nd; q[qt++] = i - W; }
      if (y < H - 1 && g[i + W] !== 2 && dist[i + W] > nd) { dist[i + W] = nd; q[qt++] = i + W; }
    }
    const fx = this.fx, fy = this.fy;
    for (let i = 0; i < W * H; i++) {
      fx[i] = 0; fy[i] = 0;
      if (dist[i] === 65535 || dist[i] === 0) continue;
      const x = i % W, y = (i / W) | 0;
      let best = dist[i], bx = 0, by = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const nx = x + ox, ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        if (ox && oy && (g[y * W + nx] === 2 || g[ny * W + x] === 2)) continue;
        const d = dist[ny * W + nx];
        if (d < best) { best = d; bx = ox; by = oy; }
      }
      const l = Math.hypot(bx, by) || 1; fx[i] = bx / l; fy[i] = by / l;
    }
  }
  flowAt(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return -1;
    const i = ty * this.w + tx;
    return this.dist[i] === 65535 || this.dist[i] === 0 ? -1 : i;
  }
  collide(o) {
    const r = o.r, x0 = Math.floor((o.x - r) / TS), x1 = Math.floor((o.x + r) / TS), y0 = Math.floor((o.y - r) / TS), y1 = Math.floor((o.y + r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!this.solid(tx, ty)) continue;
      const rx = tx * TS, ry = ty * TS, nx = clamp(o.x, rx, rx + TS), ny = clamp(o.y, ry, ry + TS);
      const dx = o.x - nx, dy = o.y - ny, d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        if (d2 > 0.0001) { const d = Math.sqrt(d2); o.x += (dx / d) * (r - d); o.y += (dy / d) * (r - d); }
        else { o.y = ry + TS + r; }
      }
    }
  }
}
