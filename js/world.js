// Level terrain: generated once, baked to one offscreen canvas, blitted per frame.
// Multilevel: every tile has a height (0, 1, 2). Plateaus are raised LH px per level and
// can only be climbed by STAIRS. Enemy pathing uses a BFS flow field that respects heights.
//
// Tile types (this.g): 0 ground, 1 lava, 2 wall/rock, 3 room floor.
// this.hgt = height level, this.st = stair dir (0 none, 1 = climb going north, 2 = climb going south).
// A tile is walkable from level L if lo[i] <= L <= hi[i] (stairs span two levels).
import { mulberry32, cv, clamp, TAU } from './util.js';
import { R, E, P } from './sprites.js';

export const TS = 16;
export const LH = 10; // pixels per height level
function pickSide(rng, face) { const o = ['N', 'S', 'E', 'W'].filter((s) => s !== face); return o[(rng() * o.length) | 0]; }
export const THEMES = [
  { name: 'Brimstone Flats', ground: ['#5a2e1c', '#64341f', '#4e2818'], rock: ['#8a5236', '#4a2a1d', '#2a160d'], lava: '#ff6a1a', lava2: '#ffb02e', crust: '#8a2a0a', bg: '#1a0805', lavaF: 0.12, wallF: 0.16, brick: ['#8a3e2a', '#5a2418', '#2a0e08'], floor: ['#4a3028', '#553830', '#3e2620'], roof: ['#6a1c12', '#8a2a18', '#3a0c06'], stair: ['#9a6a4a', '#6a4430'], rooms: ['The Ember Vault', 'Sulphur Cellar', 'Imp Barracks', 'The Scorched Chapel', 'Brimstone Pantry', 'Hall of Smoke', 'Pit Boss Smokehouse', 'Cinder Garage'] },
  { name: 'Bone Citadel', ground: ['#3c2a34', '#43303a', '#34242d'], rock: ['#7a6a74', '#3e323c', '#1d161c'], lava: '#ff4a2a', lava2: '#ffa040', crust: '#6a1a1a', bg: '#120a10', lavaF: 0.09, wallF: 0.2, brick: ['#8a7a80', '#55484f', '#241c22'], floor: ['#3a3038', '#443840', '#2e252c'], roof: ['#3a2a44', '#55406a', '#1a1222'], stair: ['#9a8a90', '#5a4c54'], rooms: ['The Ossuary', 'Skull Library', 'Bone Throne Room', 'Crypt of Whispers', 'The Marrow Forge', 'Grim Armoury', 'Rattling Rehearsal Room', 'Crypt Café'] },
  { name: "Dragon's Maw", ground: ['#2a1a1a', '#331f1d', '#241515'], rock: ['#5a3430', '#2d1b19', '#140a09'], lava: '#ff3c14', lava2: '#ffd040', crust: '#5a1408', bg: '#0e0504', lavaF: 0.15, wallF: 0.12, brick: ['#6a3a30', '#3e1e18', '#1a0806'], floor: ['#3a1e1a', '#442420', '#2c1612'], roof: ['#4a0e08', '#701a0e', '#220402'], stair: ['#7a4a40', '#4a2620'], rooms: ['Hoard Chamber', 'Egg Nursery', 'The Charred Den', 'Scale Shrine', 'Wyrm Larder', 'Ashen Gallery', 'Treasure Pile', 'Bone Grill'] },
  { name: 'Gator Gulch', ground: ['#34421e', '#3c4a24', '#2e3a1a'], rock: ['#5a6a3a', '#33401f', '#1a220e'], lava: '#4a9a3a', lava2: '#9ad84a', crust: '#2a4a12', bg: '#0a1206', lavaF: 0.16, wallF: 0.14, brick: ['#6a5a3a', '#433a26', '#1e1a10'], floor: ['#3a3a26', '#44442e', '#30301e'], roof: ['#3a5a22', '#4e7a2e', '#1a2a10'], stair: ['#7a7a5a', '#4a4a32'], rooms: ['Gator Nursery', 'Bait Barrel Shed', 'Chomp\'s Throne', 'Sunken Boathouse', 'Crawdad Kitchen', 'Mossy Chapel', 'Turtle Shell Pile', 'Muddy Garage'] },
  { name: 'Toadstool Bog', ground: ['#3a3424', '#423c2a', '#342e1e'], rock: ['#6a5a40', '#3e3424', '#1d1810'], lava: '#6aa03a', lava2: '#c0e05a', crust: '#3a4a12', bg: '#0e0c06', lavaF: 0.14, wallF: 0.16, brick: ['#7a6a50', '#4a4030', '#221c12'], floor: ['#3a3428', '#443c2e', '#2e2820'], roof: ['#8a2a2a', '#c04a3a', '#3a1010'], stair: ['#8a7a5a', '#5a4c34'], rooms: ['Mushroom Cellar', 'Lily Pad Library', 'Tadpole Pool', 'Croak Choir Hall', 'Fly Pantry', 'Toad Spa', 'Spore Garden', 'Puddle Arcade'] },
  { name: 'The Mire Heart', ground: ['#1e2a1a', '#24321e', '#182414'], rock: ['#3a4a34', '#1e2a1a', '#0c140a'], lava: '#3ac06a', lava2: '#c0ff6a', crust: '#1a3a12', bg: '#060c04', lavaF: 0.17, wallF: 0.12, brick: ['#3a5a3a', '#223a22', '#0e1a0e'], floor: ['#1e2c1e', '#263626', '#182418'], roof: ['#1a4a2a', '#2a6a3a', '#0a220e'], stair: ['#5a6a4a', '#323e2a'], rooms: ['Hydra Nest', 'Bone Bayou', 'Drowned Chapel', 'Will-o-Wisp Hall', 'Sunken Treasury', 'Rotten Dock', 'Moss Throne', 'Hag\'s Pantry'] },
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
    const th = (this.th = typeof themeIdx === 'object' ? themeIdx : THEMES[themeIdx]);
    const W = (this.w = 104), H = (this.h = 70);
    this.pw = W * TS; this.ph = H * TS; this.seed = seed;
    const rng = mulberry32(seed);
    const g = (this.g = new Uint8Array(W * H));
    const hgt = (this.hgt = new Uint8Array(W * H));
    const nA = noise(rng, W, H, 10), nB = noise(rng, W, H, 4), nC = noise(rng, W, H, 8), nD = noise(rng, W, H, 3), nP = noise(rng, W, H, 12), nQ = noise(rng, W, H, 5);
    const lv = new Float32Array(W * H), wv = new Float32Array(W * H), pv = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; lv[i] = nA(x, y) * 0.7 + nB(x, y) * 0.3; wv[i] = nC(x, y) * 0.7 + nD(x, y) * 0.3; pv[i] = nP(x, y) * 0.75 + nQ(x, y) * 0.25; }
    const lt = quant(lv, th.lavaF), wt = quant(wv, 1 - th.wallF), p1 = quant(pv, 0.56), p2 = quant(pv, 0.83);
    const cx = (W / 2) | 0, cy = (H / 2) | 0;
    // plateaus: blobby noise, then smoothed so edges are clean and level 2 always sits inside level 1
    const m1 = new Uint8Array(W * H), m2 = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0; if (Math.hypot(x - cx, y - cy) >= 10) { m1[i] = pv[i] > p1 ? 1 : 0; m2[i] = pv[i] > p2 ? 1 : 0; } }
    this.smooth(m1, 3); this.smooth(m2, 2);
    const in1 = this.erodeDist(m1); // tiles from the edge of level 1
    for (let i = 0; i < W * H; i++) hgt[i] = m1[i] ? (m2[i] && in1[i] >= 3 ? 2 : 1) : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, d = Math.hypot(x - cx, y - cy);
      if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) g[i] = 2;
      else if (d < 7) g[i] = 0;
      else if (wv[i] > wt) g[i] = 2;
      else if (lv[i] < lt && !hgt[i]) g[i] = 1;
    }
    this.rw = new Uint8Array(W * H); // 1 = room wall (drawn as brick)
    this.carveRooms(rng, cx, cy);
    this.tidyPlateaus();
    this.placeStairs(rng);
    const lo = (this.lo = new Uint8Array(W * H)), hi = (this.hi = new Uint8Array(W * H));
    for (let i = 0; i < W * H; i++) { hi[i] = hgt[i]; lo[i] = this.st[i] ? hgt[i] - 1 : hgt[i]; }
    // connectivity: anything not reachable from the centre becomes rock
    const seen = new Uint8Array(W * H), q = new Int32Array(W * H);
    let qh = 0, qt = 0; q[qt++] = cy * W + cx; seen[cy * W + cx] = 1;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[j] || !this.step(i, j)) continue;
        seen[j] = 1; q[qt++] = j;
      }
    }
    this.lava = []; this.walkable = 0;
    for (let i = 0; i < W * H; i++) { if (!seen[i]) { g[i] = 2; this.st[i] = 0; lo[i] = hi[i] = hgt[i]; } if (g[i] === 1) this.lava.push(i); if (g[i] !== 2) this.walkable++; }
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
    this.buildMini();
  }
  // Can you walk from tile i to the 4- or 8-neighbour j? Same height only, except through a stair's
  // two ends: its low end (the tile in front of it) and its high end (plateau behind or beside it).
  step(i, j) {
    const g = this.g, st = this.st, h = this.hgt, W = this.w;
    if (g[i] === 2 || g[j] === 2) return false;
    const si = st[i], sj = st[j];
    if (!si && !sj) return h[i] === h[j];
    const d = j - i, horiz = d === 1 || d === -1, vert = d === W || d === -W;
    if (si && sj) return horiz && si === sj && h[i] === h[j];
    const s = si ? i : j, o = si ? j : i;
    if (horiz) return h[o] === h[s];
    if (!vert) return false;
    return o === (st[s] === 1 ? s + W : s - W) ? h[o] === h[s] - 1 : h[o] === h[s];
  }
  // cellular-automaton smoothing of a 0/1 mask (kills noise specks and 1-tile spurs)
  smooth(m, passes) {
    const W = this.w, H = this.h, t = new Uint8Array(W * H);
    for (let k = 0; k < passes; k++) {
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        let n = 0; for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) n += m[(y + oy) * W + x + ox];
        t[y * W + x] = n >= 5 ? 1 : 0;
      }
      m.set(t);
    }
  }
  // chessboard distance to the nearest 0 in the mask
  erodeDist(m) {
    const W = this.w, H = this.h, d = new Uint8Array(W * H), q = [];
    for (let i = 0; i < W * H; i++) { if (!m[i]) q.push(i); else d[i] = 255; }
    for (let qh = 0; qh < q.length; qh++) {
      const i = q[qh], x = i % W, y = (i / W) | 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const nx = x + ox, ny = y + oy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx; if (d[j] > d[i] + 1) { d[j] = d[i] + 1; q.push(j); }
      }
    }
    return d;
  }
  // after rooms + corridors bite into plateaus: shave off thin ledges so every plateau is chunky
  tidyPlateaus() {
    const { w: W, h: H, hgt } = this;
    for (let pass = 0; pass < 4; pass++) {
      let changed = 0;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, h = hgt[i]; if (!h) continue;
        const up = (j) => hgt[j] >= h;
        // a plateau tile needs support on at least one side in each axis (no 1-wide strips)
        if ((!up(i - 1) && !up(i + 1)) || (!up(i - W) && !up(i + W))) { hgt[i] = h - 1; changed++; }
      }
      if (!changed) break;
    }
  }

  // Explorable rooms: brick walls, a door or two, a roof that lifts when Dacius walks in.
  carveRooms(rng, cx, cy) {
    const { w: W, h: H, g, th, hgt } = this, rooms = (this.rooms = []);
    const names = th.rooms.slice().sort(() => rng() - 0.5);
    for (let tries = 0; tries < 2000 && rooms.length < 4; tries++) { // fewer, bigger buildings
      const rw = 16 + ((rng() * 6) | 0), rh = 12 + ((rng() * 4) | 0);
      let x0, y0;
      if (!rooms.length) { const a = rng() * TAU, d = 21 + rng() * 5; x0 = Math.round(cx + Math.cos(a) * d * 1.4 - rw / 2); y0 = Math.round(cy + Math.sin(a) * d * 0.8 - rh / 2); }
      else { x0 = 4 + ((rng() * (W - rw - 8)) | 0); y0 = 4 + ((rng() * (H - rh - 8)) | 0); }
      if (x0 < 4 || y0 < 4 || x0 + rw > W - 4 || y0 + rh > H - 4) continue;
      const nx = clamp(cx, x0, x0 + rw), ny = clamp(cy, y0, y0 + rh);
      if (Math.hypot(nx - cx, ny - cy) < 12) continue;
      if (rooms.some((r) => x0 < r.x + r.w + 8 && x0 + rw + 8 > r.x && y0 < r.y + r.h + 6 && y0 + rh + 6 > r.y)) continue;
      rooms.push({ x: x0, y: y0, w: rw, h: rh, name: names[rooms.length % names.length], found: false, a: 1 });
    }
    for (const r of rooms) {
      const { x: x0, y: y0, w: rw, h: rh } = r;
      for (let y = y0 - 2; y < y0 + rh + 2; y++) for (let x = x0 - 2; x < x0 + rw + 2; x++) {
        if (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) continue;
        const i = y * W + x, edge = x === x0 || y === y0 || x === x0 + rw - 1 || y === y0 + rh - 1;
        const inside = x >= x0 && y >= y0 && x < x0 + rw && y < y0 + rh;
        g[i] = !inside ? 0 : edge ? 2 : 3; hgt[i] = 0;
        if (inside && edge) this.rw[i] = 1;
      }
      // doors (3 wide): one facing the spawn, one random
      const dx = cx - (x0 + rw / 2), dy = cy - (y0 + rh / 2);
      const face = Math.abs(dx) * 0.6 > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : dy > 0 ? 'S' : 'N';
      const sides = [face, pickSide(rng, face)];
      r.doors = [];
      for (const s of sides) {
        const horiz = s === 'N' || s === 'S', mid = horiz ? x0 + (rw >> 1) - 1 : y0 + (rh >> 1) - 1;
        const tiles = [];
        for (let k = 0; k < 3; k++) {
          const x = horiz ? mid + k : s === 'W' ? x0 : x0 + rw - 1, y = horiz ? (s === 'N' ? y0 : y0 + rh - 1) : mid + k;
          g[y * W + x] = 3; this.rw[y * W + x] = 0; tiles.push([x, y]);
        }
        r.doors.push({ side: s, tiles });
      }
      // corridor from the front door toward the spawn so it's always reachable (cuts ravines through plateaus)
      let x = face === 'E' ? x0 + rw + 1 : face === 'W' ? x0 - 2 : x0 + (rw >> 1);
      let y = face === 'S' ? y0 + rh + 1 : face === 'N' ? y0 - 2 : y0 + (rh >> 1);
      const dig = (x, y) => { for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const xx = x + ox, yy = y + oy; if (xx < 2 || yy < 2 || xx >= W - 2 || yy >= H - 2) continue; const j = yy * W + xx; if (!this.rw[j] && g[j] !== 3) { g[j] = 0; hgt[j] = 0; } } };
      for (let n = 0; n < 220 && (x !== cx || y !== cy); n++) { dig(x, y); if (x !== cx && (n % 2 || y === cy)) x += Math.sign(cx - x); else y += Math.sign(cy - y); }
    }
  }
  // Every plateau gets 3-wide staircases with a clear landing at both ends. South-facing stairs
  // (you see them head-on) are preferred; a plateau no stair can reach is flattened, not orphaned.
  placeStairs(rng) {
    const { w: W, h: H, g, hgt } = this, st = (this.st = new Uint8Array(W * H));
    const walk = (i) => i >= 0 && i < W * H && g[i] !== 2;
    for (const h of [1, 2, 1]) { // level 1 first so level-2 stairs land on real level-1 ground; then mop up
      const comp = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H);
      for (let s = 0; s < W * H; s++) {
        if (hgt[s] !== h || !walk(s) || comp[s] >= 0) continue;
        const tiles = [];
        let qh = 0, qt = 0; q[qt++] = s; comp[s] = s;
        while (qh < qt) {
          const i = q[qh++]; tiles.push(i);
          for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && comp[j] < 0 && hgt[j] === h && walk(j)) { comp[j] = s; q[qt++] = j; }
        }
        if (tiles.some((t) => st[t])) continue; // already has stairs (second pass)
        if (tiles.length < (h === 2 ? 16 : 24)) { for (const t of tiles) hgt[t] = h - 1; continue; } // too small to bother climbing
        const top = (j) => comp[j] === s && g[j] !== 1 && !st[j];
        const low = (j) => walk(j) && hgt[j] === h - 1 && g[j] !== 1 && !st[j];
        const cands = [];
        for (const t of tiles) {
          const y = (t / W) | 0;
          if (y < 4 || y > H - 5) continue;
          const row = [t, t + 1, t + 2];
          if (!row.every(top)) continue;
          // st 1: low ground south (in front), landing north. st 2: the reverse.
          if (row.every((k) => low(k + W) && low(k + 2 * W) && top(k - W))) cands.push([t, 1]);
          else if (row.every((k) => low(k - W) && low(k - 2 * W) && top(k + W))) cands.push([t, 2]);
        }
        const want = Math.min(4, 1 + Math.floor(tiles.length / 90)), chosen = [];
        cands.sort((a, b) => (a[1] - b[1]) || rng() - 0.5);
        for (const [t, d] of cands) {
          if (chosen.length >= want) break;
          const x = t % W, y = (t / W) | 0;
          if (chosen.some((c) => Math.abs(c % W - x) + Math.abs(((c / W) | 0) - y) < 12)) continue;
          chosen.push(t); st[t] = st[t + 1] = st[t + 2] = d;
        }
        if (!chosen.length) for (const t of tiles) hgt[t] = h - 1; // unreachable: flatten
      }
    }
    this.stairs = [];
    for (let i = 0; i < W * H; i++) if (st[i] && !st[i - 1]) this.stairs.push(i);
  }
  roomAt(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    for (const r of this.rooms) if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r;
    return null;
  }
  // roofs fade out over the room Dacius is standing in; doors get torches + a beacon
  drawRoofs(ctx, px, py, dt) {
    const th = this.th, me = this.roomAt(px, py), now = performance.now() / 1000;
    for (const r of this.rooms) {
      r.a = clamp(r.a + (r === me ? -dt * 4 : dt * 3), 0, 1);
      if (r.a > 0.01) {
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
          ctx.globalAlpha = r.a * (0.6 + Math.sin(now * 3.3) * 0.3); ctx.fillText('?', x + w / 2 + 6, y + h / 2 + 5);
        }
        ctx.globalAlpha = 1;
      }
      // doors: a plain wooden frame and a door swung open. Easy to read, no glow or arrows.
      for (const d of r.doors) {
        const [ax, ay] = d.tiles[0], [bx, by] = d.tiles[2];
        const x0 = ax * TS, y0 = ay * TS, x1 = (bx + 1) * TS, y1 = (by + 1) * TS, horiz = d.side === 'N' || d.side === 'S';
        const wood = '#5a3a1e', woodHi = '#7a5430', woodLo = '#2e1c0e';
        if (horiz) {
          ctx.fillStyle = woodLo; ctx.fillRect(x0 - 3, y0 - 9, 4, y1 - y0 + 9); ctx.fillRect(x1 - 1, y0 - 9, 4, y1 - y0 + 9);
          ctx.fillStyle = wood; ctx.fillRect(x0 - 4, y0 - 11, x1 - x0 + 8, 4); ctx.fillStyle = woodHi; ctx.fillRect(x0 - 4, y0 - 11, x1 - x0 + 8, 1);
          ctx.fillStyle = wood; ctx.fillRect(x0 + 1, y0 - 7, 7, y1 - y0 + 4); ctx.fillStyle = woodLo; ctx.fillRect(x0 + 4, y0 - 7, 1, y1 - y0 + 4);
          ctx.fillStyle = '#c9a14a'; ctx.fillRect(x0 + 6, y0 + 2, 1, 2);
        } else {
          const xs = d.side === 'W' ? x0 : x1 - 4;
          ctx.fillStyle = woodLo; ctx.fillRect(xs, y0 - 6, 4, 3); ctx.fillRect(xs, y1 - 3, 4, 3);
          ctx.fillStyle = wood; ctx.fillRect(xs, y0 - 8, 4, 3); ctx.fillRect(xs, y1 - 5, 4, 3);
          ctx.fillStyle = wood; ctx.fillRect(d.side === 'W' ? x0 + 4 : x1 - 12, y0 - 4, 8, 3); ctx.fillStyle = woodHi; ctx.fillRect(d.side === 'W' ? x0 + 4 : x1 - 12, y0 - 4, 8, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  idx(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? -1 : ty * this.w + tx; }
  tile(tx, ty) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? 2 : this.g[ty * this.w + tx]; }
  tileAt(x, y) { return this.tile(Math.floor(x / TS), Math.floor(y / TS)); }
  solid(tx, ty) { return this.tile(tx, ty) === 2; }
  hAt(x, y) { const i = this.idx(x, y); return i < 0 ? 0 : this.hgt[i]; }
  // visual height (px) of something standing at x,y on level lv; stairs interpolate smoothly
  zAt(x, y, lv = this.hAt(x, y)) {
    const i = this.idx(x, y);
    if (i >= 0 && this.st[i] && lv >= this.lo[i] && lv <= this.hi[i]) {
      const fy = (y / TS) % 1, h = this.hgt[i];
      return (this.st[i] === 1 ? h - fy : h - 1 + fy) * LH;
    }
    return lv * LH;
  }

  render(rng) {
    const { w: W, h: H, th, hgt, st } = this;
    const c = (this.canvas = cv(this.pw, this.ph + LH * 2)), g = c.getContext('2d');
    g.fillStyle = th.bg; g.fillRect(0, 0, c.width, c.height);
    g.translate(0, LH * 2); // room for raised tiles on the top row
    this.oy = LH * 2;
    const zOf = (tx, ty) => (tx < 0 || ty < 0 || tx >= W || ty >= H ? 0 : hgt[ty * W + tx] * LH);
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx, t = this.g[i], z = hgt[i] * LH, x = tx * TS, y = ty * TS - z;
      const zs = ty + 1 < H ? zOf(tx, ty + 1) : 0, southWall = this.solid(tx, ty + 1);
      // height of the surface just in front (walls stand 6px proud of their level)
      const zFront = southWall ? zs + 6 : zs;
      if (t === 2) {
        const fh = z + 6 - zFront; // face below the wall top, down to whatever is in front
        if (this.rw[i]) {
          R(g, x, y - 6, TS, TS, th.brick[0]);
          for (let k = 0; k < 4; k++) { R(g, x, y - 6 + k * 4, TS, 1, th.brick[1]); R(g, x + (k % 2 ? 4 : 11), y - 6 + k * 4, 1, 4, th.brick[1]); }
          if (!this.solid(tx, ty - 1)) R(g, x, y - 6, TS, 1, '#ffffff33');
          if (fh > 0) { R(g, x, y + 10, TS, fh, th.brick[1]); R(g, x, y + 12, TS, 1, th.brick[2]); R(g, x + 7, y + 10, 1, 2, th.brick[2]); R(g, x + 2, y + 12, 1, 3, th.brick[2]); R(g, x + 12, y + 12, 1, 3, th.brick[2]); R(g, x, y + 9 + fh, TS, 1, th.brick[2]); }
          continue;
        }
        R(g, x, y - 6, TS, TS, th.rock[0]);
        for (let k = 0; k < 3; k++) R(g, x + ((rng() * 14) | 0), y - 6 + ((rng() * 14) | 0), 2, 1, th.rock[1]);
        if (hgt[i]) R(g, x, y - 6, TS, TS, `rgba(255,230,200,${0.05 * hgt[i]})`);
        if (!this.solid(tx, ty - 1)) R(g, x, y - 6, TS, 1, '#ffffff22');
        if (fh > 0) {
          R(g, x, y + 10, TS, fh, th.rock[1]); R(g, x, y + 9 + fh, TS, 1, th.rock[2]);
          if (rng() < 0.5) R(g, x + ((rng() * 14) | 0), y + 11, 1, Math.max(2, fh - 2), th.rock[2]);
        }
        continue;
      }
      if (st[i]) { // staircase: st 1 faces the camera (climb north), st 2 is a recess going down to the north
        const mid = st[i - 1] && st[i + 1];
        if (st[i] === 1) {
          const len = TS + LH, n = 6;
          for (let k = 0; k < n; k++) {
            const yy = y + (k * len) / n;
            R(g, x, yy, TS, Math.ceil(len / n), k % 2 ? th.stair[0] : th.stair[1]);
            R(g, x, yy, TS, 1, '#ffffff40');
          }
          if (!st[i - 1]) R(g, x - 1, y - 4, 3, len + 4, '#c9a14a');
          if (!st[i + 1]) R(g, x + TS - 2, y - 4, 3, len + 4, '#c9a14a');
          if (mid) for (let k = 0; k < 2; k++) { const cy = y + 6 + k * 8; R(g, x + 7, cy, 2, 1, '#fff6'); R(g, x + 5, cy + 1, 2, 1, '#fff6'); R(g, x + 9, cy + 1, 2, 1, '#fff6'); }
        } else {
          const y0 = y + LH, len = TS - LH, n = 3;
          R(g, x, y, TS, LH, '#00000040');
          for (let k = 0; k < n; k++) { const yy = y0 + (k * len) / n; R(g, x, yy, TS, Math.ceil(len / n), k % 2 ? th.stair[0] : th.stair[1]); R(g, x, yy, TS, 1, '#00000050'); }
          if (!st[i - 1]) R(g, x - 1, y, 3, TS, '#c9a14a');
          if (!st[i + 1]) R(g, x + TS - 2, y, 3, TS, '#c9a14a');
          if (mid) { R(g, x + 7, y + 4, 2, 1, '#fff6'); R(g, x + 5, y + 3, 2, 1, '#fff6'); R(g, x + 9, y + 3, 2, 1, '#fff6'); }
        }
        continue;
      }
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
        if (hgt[i]) R(g, x, y, TS, TS, `rgba(255,225,190,${0.1 * hgt[i]})`);
        g.fillStyle = 'rgba(255,110,20,0.35)';
        if (this.tile(tx - 1, ty) === 1) g.fillRect(x, y, 4, TS);
        if (this.tile(tx + 1, ty) === 1) g.fillRect(x + TS - 4, y, 4, TS);
        if (this.tile(tx, ty - 1) === 1) g.fillRect(x, y, TS, 4);
        if (this.tile(tx, ty + 1) === 1) g.fillRect(x, y + TS - 4, TS, 4);
        // decorations
        if (rng() < 0.03) this.deco(g, rng, x + 8, y + 10);
      }
      // ledge edges on plateaus
      if (hgt[i]) {
        if (ty > 0 && zOf(tx, ty - 1) < z && !st[i - W]) R(g, x, y, TS, 1, '#ffffff40');
        if (zOf(tx - 1, ty) < z && !st[i - 1]) R(g, x, y, 1, TS, '#00000070');
        if (zOf(tx + 1, ty) < z && !st[i + 1]) R(g, x + TS - 1, y, 1, TS, '#00000070');
      }
      // cliff face below a raised tile
      if (zFront < z && !st[i + W]) {
        const fh = z - zFront;
        R(g, x, y + TS, TS, fh, th.rock[1]);
        for (let k = 3; k < fh; k += 4) R(g, x, y + TS + k, TS, 1, th.rock[2]);
        R(g, x + ((tx * 7) % 13), y + TS, 1, fh, th.rock[2]);
        R(g, x, y + TS, TS, 1, '#00000080');
      }
    }
    // room doors: threshold mats
    for (const r of this.rooms) for (const d of r.doors) for (const [dx, dy] of d.tiles) {
      const x = dx * TS, y = dy * TS;
      R(g, x, y, TS, TS, '#4a3420'); for (let k = 0; k < TS; k += 4) R(g, x, y + k, TS, 1, '#33220f'); R(g, x + 3, y + 1, 1, TS - 2, '#5a4028');
    }
  }
  deco(g, rng, x, y) {
    const th = this.th, k = (rng() * 6) | 0;
    if (k === 0) { E(g, x, y, 3, 2.5, '#e8e2d0'); R(g, x - 2, y - 1, 1, 1, '#2a0a0a'); R(g, x + 1, y - 1, 1, 1, '#2a0a0a'); }
    else if (k === 1) { R(g, x - 4, y, 8, 1, '#d8d2c0'); R(g, x - 1, y - 3, 1, 6, '#d8d2c0'); }
    else if (k === 2) { E(g, x, y, 4, 3, th.rock[1]); E(g, x - 1, y - 1, 3, 2, th.rock[0]); }
    else if (k === 3) { P(g, [x - 2, y + 2, x, y - 6, x + 2, y + 2], '#ff7a3a'); P(g, [x + 1, y + 2, x + 3, y - 3, x + 4, y + 2], '#ffb05a'); }
    else if (k === 4) { // duck banner
      R(g, x, y - 18, 1, 20, '#5a3a20'); R(g, x + 1, y - 18, 8, 11, '#a01818'); P(g, [x + 1, y - 7, x + 9, y - 7, x + 5, y - 4], '#a01818');
      E(g, x + 5, y - 13, 2.2, 1.7, '#ffcc2a'); E(g, x + 6, y - 15, 1.2, 1.2, '#ffcc2a');
    } else { R(g, x, y - 10, 2, 12, '#3a2418'); R(g, x - 4, y - 7, 5, 1, '#3a2418'); R(g, x + 1, y - 9, 4, 1, '#3a2418'); }
  }

  // ── minimap with fog of war ──
  buildMini() {
    const { w: W, h: H, th } = this;
    this.mini = cv(W, H); this.miniG = this.mini.getContext('2d');
    this.miniData = this.miniG.createImageData(W, H);
    this.base = new Uint32Array(W * H); this.seen = new Uint8Array(W * H); this.revealed = 0;
    const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const gr = hex(th.ground[0]), rk = hex(th.rock[2]), lv = hex(th.lava), fl = hex(th.floor[1]), sr = [255, 207, 74];
    for (let i = 0; i < W * H; i++) {
      const t = this.g[i], h = this.hgt[i];
      let c = t === 2 ? rk : t === 1 ? lv : t === 3 ? fl : gr;
      if (this.st[i]) c = sr;
      else if (t === 0 && h) { const k = 1 + h * 0.45; c = [Math.min(255, c[0] * k + 18 * h), Math.min(255, c[1] * k + 14 * h), Math.min(255, c[2] * k + 10 * h)]; }
      this.base[i] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
    }
    this.miniPx = new Uint32Array(this.miniData.data.buffer);
  }
  // reveal tiles around (x,y); returns true if anything new was uncovered
  reveal(x, y, rad = 9) {
    const { w: W, h: H } = this, tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    let any = false;
    for (let oy = -rad; oy <= rad; oy++) for (let ox = -rad; ox <= rad; ox++) {
      if (ox * ox + oy * oy > rad * rad) continue;
      const nx = tx + ox, ny = ty + oy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const i = ny * W + nx; if (this.seen[i]) continue;
      this.seen[i] = 1; this.miniPx[i] = this.base[i]; any = true;
      if (this.g[i] !== 2) this.revealed++;
    }
    if (any) this.miniG.putImageData(this.miniData, 0, 0);
    return any;
  }
  get explored() { return this.revealed / Math.max(1, this.walkable); }

  draw(ctx, cx, cy, W, H) {
    ctx.fillStyle = this.th.bg; ctx.fillRect(0, 0, W, H);
    let sx = cx, sy = cy + this.oy, dx = 0, dy = 0, w = W, h = H;
    if (sx < 0) { dx = -sx; w += sx; sx = 0; }
    if (sy < 0) { dy = -sy; h += sy; sy = 0; }
    if (sx + w > this.canvas.width) w = this.canvas.width - sx;
    if (sy + h > this.canvas.height) h = this.canvas.height - sy;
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

  // BFS flow field toward the player's tile (respects heights: only stairs change level)
  flow(px, py) {
    const W = this.w, H = this.h, tx = clamp(Math.floor(px / TS), 0, W - 1), ty = clamp(Math.floor(py / TS), 0, H - 1);
    if (tx === this.ftx && ty === this.fty) return;
    this.ftx = tx; this.fty = ty;
    const dist = this.dist, q = this.q;
    const ok = (i, j) => this.step(i, j);
    dist.fill(65535);
    let qh = 0, qt = 0; const s = ty * W + tx; dist[s] = 0; q[qt++] = s;
    while (qh < qt) {
      const i = q[qh++], x = i % W, y = (i / W) | 0, nd = dist[i] + 1;
      if (x > 0 && dist[i - 1] > nd && ok(i, i - 1)) { dist[i - 1] = nd; q[qt++] = i - 1; }
      if (x < W - 1 && dist[i + 1] > nd && ok(i, i + 1)) { dist[i + 1] = nd; q[qt++] = i + 1; }
      if (y > 0 && dist[i - W] > nd && ok(i, i - W)) { dist[i - W] = nd; q[qt++] = i - W; }
      if (y < H - 1 && dist[i + W] > nd && ok(i, i + W)) { dist[i + W] = nd; q[qt++] = i + W; }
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
        const j = ny * W + nx;
        if (!ok(i, j)) continue;
        if (ox && oy && (!ok(i, y * W + nx) || !ok(i, ny * W + x))) continue;
        const d = dist[j];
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
  // circle-vs-tile push-out. o.lv is the level the mover stands on: only tiles at that level
  // (or a stair spanning it) are open, so cliffs and the sides of stairs block like walls.
  fits(j, lv) { return j >= 0 && this.g[j] !== 2 && (this.st[j] ? this.lo[j] <= lv && lv <= this.hi[j] : this.hgt[j] === lv); }
  collide(o) {
    if (o.lv === undefined) o.lv = this.hAt(o.x, o.y);
    let c = this.idx(o.x, o.y);
    // shoved inside a wall or cliff? go back to the last spot that was fine
    if (!this.fits(c, o.lv) && o.sx !== undefined) { o.x = o.sx; o.y = o.sy; c = this.idx(o.x, o.y); }
    const lv = o.lv, r = o.r, x0 = Math.floor((o.x - r) / TS), x1 = Math.floor((o.x + r) / TS), y0 = Math.floor((o.y - r) / TS), y1 = Math.floor((o.y + r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const out = tx < 0 || ty < 0 || tx >= this.w || ty >= this.h, j = ty * this.w + tx;
      if (!out && (j === c || this.fits(j, lv))) continue;
      const rx = tx * TS, ry = ty * TS, nx = clamp(o.x, rx, rx + TS), ny = clamp(o.y, ry, ry + TS);
      const dx = o.x - nx, dy = o.y - ny, d2 = dx * dx + dy * dy;
      if (d2 < r * r && d2 > 0.0001) { const d = Math.sqrt(d2); o.x += (dx / d) * (r - d); o.y += (dy / d) * (r - d); }
    }
    // update standing level
    const n = this.idx(o.x, o.y);
    if (this.fits(n, lv)) {
      if (this.st[n]) { const fy = (o.y / TS) % 1, up = this.st[n] === 1 ? fy < 0.5 : fy > 0.5; o.lv = up ? this.hi[n] : this.lo[n]; }
      else o.lv = this.hgt[n];
      o.sx = o.x; o.sy = o.y;
    } else if (o.sx !== undefined) { o.x = o.sx; o.y = o.sy; }
  }
  // move in small steps so fast things (dashes, leaps) can't tunnel through 1-tile walls
  move(o, dx, dy) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
    for (let k = 0; k < n; k++) { o.x += dx / n; o.y += dy / n; this.collide(o); }
  }
}
