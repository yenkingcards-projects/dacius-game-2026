// Level terrain: generated once, baked to one offscreen canvas, blitted per frame.
// Multilevel: every tile has a height (0, 1, 2). Plateaus are raised LH px per level and
// can only be climbed by STAIRS. Enemy pathing uses a BFS flow field that respects heights.
//
// Tile types (this.g): 0 ground, 1 lava, 2 wall/rock, 3 room floor.
// this.hgt = height level, this.st = stair dir (0 none, 1 = climb going north, 2 = climb going south).
// Stairs are 3 wide and 2 tiles deep (this.sk: 0 = low segment, 1 = high segment), railed on both
// sides: you can only get on or off at the two ends. Every stair tile has hgt = the top level.
// Movement is tile-based: step(i, j) is the one walk rule (flow field and collision both use it),
// so anything that fits through a 3-wide stair can always climb it.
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
// Raised ground gets a lighter, warmer wash per height level, so plateaus read as a different floor from the low ground.
const RAISE = [null, 'rgba(255,214,160,0.2)', 'rgba(255,236,200,0.34)'];
const quant = (arr, q) => { const s = Float32Array.from(arr).sort(); return s[Math.floor(clamp(q, 0, 0.999) * s.length)]; };

export class World {
  constructor(themeIdx, seed, arena) {
    const th = (this.th = typeof themeIdx === 'object' ? themeIdx : THEMES[themeIdx]);
    if (arena === 'clash') { this.buildClash(seed); return; }
    if (arena === 'lanes') { this.buildLanes(seed); return; }
    if (arena) { this.buildArena(seed); return; }
    const W = (this.w = 150), H = (this.h = 100); // big maps: more to explore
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
    this.carveSecrets(rng, 8, cx, cy);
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
    const cham = this.cham;
    for (let i = 0; i < W * H; i++) { if (!seen[i] && !cham[i]) { g[i] = 2; this.st[i] = 0; this.sk[i] = 0; lo[i] = hi[i] = hgt[i]; } if (g[i] === 1) this.lava.push(i); if (g[i] !== 2) this.walkable++; }
    this.secrets = this.secrets.filter((s) => { // an entrance the flood couldn't reach: fill it back in
      if (seen[s.ei]) return true;
      for (const i of s.tiles) { g[i] = 2; cham[i] = 0; } return false;
    });
    for (const s of this.secrets) for (const i of s.seal) g[i] = 0; // bake the seal as floor
    this.stairs = []; // top-left tile of each staircase
    for (let i = 0; i < W * H; i++) if (this.st[i] && this.sk[i] && !(this.st[i - 1] && this.sk[i - 1])) this.stairs.push(i);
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
    for (const s of this.secrets) for (const i of s.seal) g[i] = 2; // seals are baked as floor, drawn and broken by puzzles.js
    this.buildMini();
  }
  // Boss Arena: a walled oval of flagstones with four brick pillars (cover from beams, things to crash bosses into).
  buildArena(seed) {
    const W = (this.w = 46), H = (this.h = 34); this.pw = W * TS; this.ph = H * TS; this.seed = seed; this.arena = true;
    const g = (this.g = new Uint8Array(W * H).fill(2)); this.hgt = new Uint8Array(W * H);
    this.rw = new Uint8Array(W * H); this.st = new Uint8Array(W * H); this.sk = new Uint8Array(W * H); this.cham = new Uint8Array(W * H);
    this.rooms = []; this.secrets = []; this.stairs = []; this.lava = []; this.bub = [];
    const cx = W / 2, cy = H / 2;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (((x + 0.5 - cx) / 20) ** 2 + ((y + 0.5 - cy) / 14.5) ** 2 < 1) g[y * W + x] = 3;
    this.pillars = [];
    for (const [ox, oy] of [[-9, -5], [7, -5], [-9, 3], [7, 3]]) {
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const i = (cy + oy + y) * W + cx + ox + x; g[i] = 2; this.rw[i] = 1; }
      this.pillars.push([(cx + ox + 1) * TS, (cy + oy + 1) * TS]);
    }
    this.lo = new Uint8Array(W * H); this.hi = new Uint8Array(W * H);
    this.walkable = 0; for (let i = 0; i < W * H; i++) if (g[i] !== 2) this.walkable++;
    this.spawnX = cx * TS; this.spawnY = (cy + 9) * TS;
    this.dist = new Uint16Array(W * H); this.fx = new Float32Array(W * H); this.fy = new Float32Array(W * H); this.q = new Int32Array(W * H);
    this.ftx = -1; this.fty = -1;
    this.render(mulberry32(seed + 99));
    const c = this.canvas.getContext('2d'); c.save(); c.translate(0, this.oy); // a painted duel ring in the middle
    c.strokeStyle = this.th.ring || '#ffffff22'; c.lineWidth = 2; c.beginPath(); c.ellipse(cx * TS, cy * TS, 7 * TS, 5 * TS, 0, 0, TAU); c.stroke();
    c.beginPath(); c.ellipse(cx * TS, cy * TS, 1.5 * TS, 1.1 * TS, 0, 0, TAU); c.stroke(); c.restore();
    this.buildMini();
  }
  // Base Clash: a long field. Your base on the left, the rival fort on the right, an open lane down the middle
  // (raiders walk it) and brick cover either side of it. The fort's walls leave one gate facing the lane.
  buildClash(seed) {
    const W = (this.w = 72), H = (this.h = 34); this.pw = W * TS; this.ph = H * TS; this.seed = seed; this.arena = true;
    const g = (this.g = new Uint8Array(W * H).fill(2)); this.hgt = new Uint8Array(W * H);
    this.rw = new Uint8Array(W * H); this.st = new Uint8Array(W * H); this.sk = new Uint8Array(W * H); this.cham = new Uint8Array(W * H);
    this.rooms = []; this.secrets = []; this.stairs = []; this.lava = []; this.bub = []; this.pillars = [];
    const cy = H / 2, wall = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) { g[y * W + x] = 2; this.rw[y * W + x] = 1; } };
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) g[y * W + x] = 3;
    for (const [x, y] of [[18, -8], [18, 6], [28, -11], [28, 9], [36, -6], [36, 4], [44, -11], [44, 9], [50, -7], [50, 5]]) // cover off the lane
      for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) wall(x + k, cy + y + j);
    for (let y = cy - 10; y <= cy + 10; y++) if (Math.abs(y - cy) > 3) wall(57, y); // the fort: one gate in the west wall
    for (let x = 57; x <= 68; x++) { wall(x, cy - 10); wall(x, cy + 10); }
    for (let y = cy - 3; y <= cy + 3; y += 6) for (let x = 3; x <= 4; x++) wall(x, y); // home: two little posts
    this.lo = new Uint8Array(W * H); this.hi = new Uint8Array(W * H);
    this.walkable = 0; for (let i = 0; i < W * H; i++) if (g[i] !== 2) this.walkable++;
    this.spawnX = 10 * TS; this.spawnY = cy * TS + 8;
    this.dist = new Uint16Array(W * H); this.fx = new Float32Array(W * H); this.fy = new Float32Array(W * H); this.q = new Int32Array(W * H);
    this.ftx = -1; this.fty = -1;
    this.render(mulberry32(seed + 99));
    const c = this.canvas.getContext('2d'); c.save(); c.translate(0, this.oy); // paint the lane
    c.fillStyle = '#ffffff10'; c.fillRect(6 * TS, (cy - 3) * TS, 51 * TS, 7 * TS);
    c.strokeStyle = '#ffffff22'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(6 * TS, cy * TS + 8); c.lineTo(57 * TS, cy * TS + 8); c.stroke(); c.restore();
    this.buildMini();
  }
  // Lane Siege: a square field cut through dense rock. Your base bottom-left, theirs top-right, joined by
  // three lanes (round the top, straight down the middle, round the bottom) and two jungle cut-throughs.
  // this.lanes holds each lane's path as points from your base to theirs (lanes.js walks them).
  buildLanes(seed) {
    const W = (this.w = 84), H = (this.h = 60); this.pw = W * TS; this.ph = H * TS; this.seed = seed; this.arena = true;
    const g = (this.g = new Uint8Array(W * H).fill(2)); this.hgt = new Uint8Array(W * H);
    this.rw = new Uint8Array(W * H); this.st = new Uint8Array(W * H); this.sk = new Uint8Array(W * H); this.cham = new Uint8Array(W * H);
    this.rooms = []; this.secrets = []; this.stairs = []; this.lava = []; this.bub = []; this.pillars = [];
    const open = (x, y, r) => { for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i > 1 && j > 1 && i < W - 2 && j < H - 2 && (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2 <= r * r) g[j * W + i] = 3; };
    const A = [8, H - 8], B = [W - 8, 8];
    const pts = { top: [A, [7, 7], B], mid: [A, B], bot: [A, [W - 7, H - 7], B] };
    this.lanes = {};
    for (const k in pts) { // walk each lane's corners tile by tile, carving as we go
      const out = [], c = pts[k];
      for (let n = 0; n < c.length - 1; n++) {
        const [x0, y0] = c[n], [x1, y1] = c[n + 1], m = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        for (let i = 0; i <= m; i++) { const x = x0 + ((x1 - x0) * i) / m, y = y0 + ((y1 - y0) * i) / m; open(x, y, k === 'mid' ? 3.2 : 2.8); if (i % 3 === 0 && (i || !n)) out.push([x * TS + 8, y * TS + 8]); }
      }
      this.lanes[k] = out;
    }
    for (const [x0, y0, x1, y1] of [[8, 24, 30, 30], [W - 30, H - 30, W - 8, H - 24], [24, 8, 30, 24], [W - 24, H - 8, W - 30, H - 24]]) { // jungle cut-throughs
      const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= m; i++) open(x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, 1.6);
    }
    // crossroads that tie the lanes together: a road straight down the middle and a diagonal corner to corner,
    // both crossing mid, so you can rotate between top, mid and bot without walking home
    this.links = [[[W / 2, 7], [W / 2, H - 7]], [[7, 7], [W - 7, H - 7]]];
    for (const [[x0, y0], [x1, y1]] of this.links) { const m = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= m; i++) open(x0 + ((x1 - x0) * i) / m, y0 + ((y1 - y0) * i) / m, 2.4); }
    open(A[0], A[1], 6.5); open(B[0], B[1], 6.5);
    for (const [x, y] of [[20, 20], [W - 20, H - 20], [30, H - 30 + 6], [W - 30, 30 - 6]]) open(x, y, 3.4); // little jungle clearings
    this.lo = new Uint8Array(W * H); this.hi = new Uint8Array(W * H);
    this.walkable = 0; for (let i = 0; i < W * H; i++) if (g[i] !== 2) this.walkable++;
    this.spawnX = A[0] * TS + 40; this.spawnY = A[1] * TS - 24; this.home = [A[0] * TS + 8, A[1] * TS + 8]; this.away = [B[0] * TS + 8, B[1] * TS + 8];
    this.dist = new Uint16Array(W * H); this.fx = new Float32Array(W * H); this.fy = new Float32Array(W * H); this.q = new Int32Array(W * H);
    this.ftx = -1; this.fty = -1;
    this.render(mulberry32(seed + 99));
    const c = this.canvas.getContext('2d'); c.save(); c.translate(0, this.oy); // paint the lanes
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const k in this.lanes) { const L = this.lanes[k]; c.strokeStyle = '#ffffff12'; c.lineWidth = k === 'mid' ? 72 : 60; c.beginPath(); L.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
      c.strokeStyle = '#ffffff26'; c.lineWidth = 2; c.setLineDash([6, 8]); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = '#ffe08a10'; c.lineWidth = 48; // the connecting roads, a little warmer than the lanes
    for (const [[x0, y0], [x1, y1]] of this.links) { c.beginPath(); c.moveTo(x0 * TS + 8, y0 * TS + 8); c.lineTo(x1 * TS + 8, y1 * TS + 8); c.stroke(); }
    c.restore();
    this.buildMini();
  }
  // Can you walk from tile i to the 4- or 8-neighbour j? Same height only, except along a stair:
  // its low end meets the ground one level down, its high end the plateau. Stair sides are railed.
  step(i, j) {
    const g = this.g, st = this.st, sk = this.sk, h = this.hgt, W = this.w;
    if (g[i] === 2 || g[j] === 2) return false;
    const si = st[i], sj = st[j];
    if (!si && !sj) return h[i] === h[j];
    const d = j - i, horiz = d === 1 || d === -1, vert = d === W || d === -W;
    if (!horiz && !vert) return false;
    if (si && sj) return si === sj && h[i] === h[j] && (horiz ? sk[i] === sk[j] : sk[i] !== sk[j]);
    if (horiz) return false;
    const s = si ? i : j, o = si ? j : i, up = st[s] === 1 ? -W : W;
    return sk[s] ? o === s + up && h[o] === h[s] : o === s - up && h[o] === h[s] - 1;
  }
  // can a mover standing on tile c overlap tile j? (neighbours only; diagonals need a 2-step path)
  open(c, j) {
    if (j < 0 || j >= this.g.length || this.g[j] === 2) return false;
    if (j === c) return true;
    const W = this.w, dx = (j % W) - (c % W), dy = ((j / W) | 0) - ((c / W) | 0);
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1) return false;
    if (!dx || !dy) return this.step(c, j);
    const a = c + dx, b = c + dy * W;
    return (this.step(c, a) && this.step(a, j)) || (this.step(c, b) && this.step(b, j));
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

  // Zelda-style secrets: a 5x4 chamber dug into solid rock behind a 3-wide seal (a cracked wall, a
  // boulder or rune bars). The seal is baked as floor, then made solid; puzzles.js draws and breaks it.
  // Each: { seal: [tile idx], dir: [dx, dy] (into the chamber), h, ex, ey (entrance px), cx, cy (chamber px) }.
  // Chamber tiles are carved after the connectivity pass, so they're only reachable once the seal breaks.
  carveSecrets(rng, n, cx, cy) {
    const { w: W, h: H, g, hgt, st, rw } = this, out = (this.secrets = []), cham = (this.cham = new Uint8Array(W * H));
    const DIRS = [[0, -1], [0, 1], [1, 0], [-1, 0]];
    const at = (x, y) => (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 ? -1 : y * W + x);
    for (let tries = 0; tries < 8000 && out.length < n; tries++) {
      const x = 3 + ((rng() * (W - 6)) | 0), y = 3 + ((rng() * (H - 6)) | 0), i = y * W + x;
      if (g[i] !== 0 || st[i] || rw[i] || Math.hypot(x - cx, y - cy) < 14) continue;
      const h = hgt[i], [dx, dy] = DIRS[(rng() * 4) | 0], px = -dy, py = dx;
      let ok = true, rock = 0;
      for (let d = -1; d <= 0 && ok; d++) for (let k = -1; k <= 1 && ok; k++) { const j = at(x + dx * d + px * k, y + dy * d + py * k); if (j < 0 || g[j] !== 0 || st[j] || rw[j] || hgt[j] !== h) ok = false; }
      for (let d = 1; d <= 6 && ok; d++) for (let k = -3; k <= 3 && ok; k++) {
        const j = at(x + dx * d + px * k, y + dy * d + py * k);
        if (j < 0 || st[j] || rw[j] || g[j] === 3 || cham[j]) ok = false; else if (g[j] === 2) rock++;
      }
      // prefer digging into cliffs that are already mostly rock; settle for open ground late on
      if (!ok || rock < 42 * (tries < 3000 ? 0.6 : tries < 6000 ? 0.3 : 0)) continue;
      if (out.some((s) => Math.hypot(s.ex / TS - x, s.ey / TS - y) < 14)) continue;
      const seal = [], tiles = [];
      for (let d = 1; d <= 6; d++) for (let k = -3; k <= 3; k++) {
        const j = (y + dy * d + py * k) * W + x + dx * d + px * k, inner = d <= 5 && Math.abs(k) <= (d === 1 ? 1 : 2);
        tiles.push(j); g[j] = 2;
        if (inner) { hgt[j] = h; if (d === 1) seal.push(j); else { g[j] = 0; cham[j] = 1; } }
      }
      out.push({ seal, tiles, dir: [dx, dy], h, ei: i, ex: x * TS + 8, ey: y * TS + 8, cx: (x + dx * 3) * TS + 8, cy: (y + dy * 3) * TS + 8 });
    }
  }
  // Explorable rooms: brick walls, a door or two, a roof that lifts when Dacius walks in.
  carveRooms(rng, cx, cy) {
    const { w: W, h: H, g, th, hgt } = this, rooms = (this.rooms = []);
    const names = th.rooms.slice().sort(() => rng() - 0.5);
    for (let tries = 0; tries < 2000 && rooms.length < 7; tries++) { // big buildings spread over the big map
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
      for (let n = 0; n < 420 && (x !== cx || y !== cy); n++) { dig(x, y); if (x !== cx && (n % 2 || y === cy)) x += Math.sign(cx - x); else y += Math.sign(cy - y); }
    }
  }
  // Every plateau gets 3-wide, 2-deep staircases with a clear landing at both ends: the high step is
  // the plateau's edge row, the low step is cut into the ground in front of it. South-facing stairs
  // (you see them head-on) are preferred; a plateau no stair can reach is flattened, not orphaned.
  placeStairs(rng) {
    const { w: W, h: H, g, hgt } = this, st = (this.st = new Uint8Array(W * H)), sk = (this.sk = new Uint8Array(W * H));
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
        const low = (j) => j >= 0 && j < W * H && g[j] === 0 && hgt[j] === h - 1 && !st[j];
        const cands = [];
        for (const t of tiles) {
          const y = (t / W) | 0;
          if (y < 5 || y > H - 6) continue;
          const row = [t, t + 1, t + 2];
          if (!row.every(top)) continue;
          // st 1: low ground south (in front), landing north. st 2: the reverse.
          if (row.every((k) => top(k - W) && low(k + W) && low(k + 2 * W) && low(k + 3 * W))) cands.push([t, 1]);
          else if (row.every((k) => top(k + W) && low(k - W) && low(k - 2 * W) && low(k - 3 * W))) cands.push([t, 2]);
        }
        const want = Math.min(4, 1 + Math.floor(tiles.length / 90)), chosen = [];
        cands.sort((a, b) => (a[1] - b[1]) || rng() - 0.5);
        for (const [t, d] of cands) {
          if (chosen.length >= want) break;
          const x = t % W, y = (t / W) | 0, lowRow = d === 1 ? W : -W;
          if (chosen.some((c) => Math.abs(c % W - x) + Math.abs(((c / W) | 0) - y) < 12)) continue;
          if (![t, t + 1, t + 2].every((k) => low(k + lowRow) && low(k + 2 * lowRow))) continue; // a neighbour took it
          chosen.push(t);
          for (const k of [t, t + 1, t + 2]) { st[k] = d; sk[k] = 1; st[k + lowRow] = d; sk[k + lowRow] = 0; hgt[k + lowRow] = h; }
        }
        if (!chosen.length) for (const t of tiles) hgt[t] = h - 1; // unreachable: flatten
      }
    }
  }
  roomAt(x, y) {
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    for (const r of this.rooms) if (tx >= r.x && ty >= r.y && tx < r.x + r.w && ty < r.y + r.h) return r;
    return null;
  }
  // roofs fade out over the room Dacius is standing in; doors get torches + a beacon
  drawRoofs(ctx, px, py, dt, vx = -1e9, vy = -1e9, vw = 2e9, vh = 2e9) {
    const th = this.th, me = this.roomAt(px, py), now = performance.now() / 1000;
    for (const r of this.rooms) {
      r.a = clamp(r.a + (r === me ? -dt * 4 : dt * 3), 0, 1);
      const x = r.x * TS, y = r.y * TS - 6, w = r.w * TS, h = (r.h - 1) * TS + 10;
      if (x - 16 > vx + vw || y - 16 > vy + vh || x + w + 16 < vx || y + h + 16 < vy) continue; // off screen
      if (r.a > 0.01) {
        // the shingles are hundreds of 1px rects, so they are drawn once into the room's own canvas
        if (!r.roof) {
          const c = (r.roof = cv(w, h)), g = c.getContext('2d');
          g.fillStyle = th.roof[0]; g.fillRect(0, 0, w, h);
          g.fillStyle = th.roof[2];
          for (let yy = 6; yy < h; yy += 6) g.fillRect(0, yy, w, 1);
          for (let yy = 0, k = 0; yy < h; yy += 6, k++) for (let xx = (k % 2) * 5; xx < w; xx += 10) g.fillRect(xx, yy, 1, 6);
          g.fillStyle = th.roof[1]; g.fillRect(0, 0, w, 2); g.fillRect(w / 2 - 1, 0, 2, h);
          g.fillStyle = '#00000055'; g.fillRect(0, h - 3, w, 3);
        }
        ctx.globalAlpha = r.a; ctx.drawImage(r.roof, x, y);
        if (!r.found) { // mystery marker
          ctx.fillStyle = '#ffcf4a'; ctx.font = 'bold 14px Rubik, sans-serif'; ctx.textAlign = 'center';
          ctx.globalAlpha = r.a * (0.6 + Math.sin(now * 3.3) * 0.3); ctx.fillText('?', x + w / 2 + 6, y + h / 2 + 5);
        }
        ctx.globalAlpha = 1;
      }
      for (const d of r.doors) drawDoor(ctx, r, d, px, py, me, now);
    }
    ctx.globalAlpha = 1;
  }
  idx(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? -1 : ty * this.w + tx; }
  tile(tx, ty) { return tx < 0 || ty < 0 || tx >= this.w || ty >= this.h ? 2 : this.g[ty * this.w + tx]; }
  tileAt(x, y) { return this.tile(Math.floor(x / TS), Math.floor(y / TS)); }
  solid(tx, ty) { return this.tile(tx, ty) === 2; }
  hAt(x, y) { const i = this.idx(x, y); return i < 0 ? 0 : this.hgt[i]; }
  // visual height (px) of something standing at x,y on level lv; stairs ramp smoothly over both tiles
  zAt(x, y, lv = this.hAt(x, y)) {
    const i = this.idx(x, y);
    if (i >= 0 && this.st[i]) return (this.hgt[i] - 1 + this.climb(i, y)) * LH;
    return lv * LH;
  }
  // 0 at a stair's bottom edge, 1 at its top edge
  climb(i, y) { const fy = (y / TS) % 1; return ((this.st[i] === 1 ? 1 - fy : fy) + this.sk[i]) / 2; }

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
      if (st[i]) { this.drawStair(g, i, tx, ty); continue; }
      if (t === 3) {
        R(g, x, y, TS, TS, th.floor[(tx + ty) % 2]);
        R(g, x, y, TS, 1, th.floor[2]); R(g, x, y, 1, TS, th.floor[2]);
        if (rng() < 0.25) R(g, x + 3 + ((rng() * 9) | 0), y + 3 + ((rng() * 9) | 0), 2, 1, th.floor[2]);
        if (hgt[i]) R(g, x, y, TS, TS, RAISE[hgt[i]]);
      } else if (t === 1) {
        R(g, x, y, TS, TS, th.lava);
        for (let k = 0; k < 3; k++) E(g, x + rng() * TS, y + rng() * TS, 1 + rng() * 3, 1 + rng() * 2, th.lava2);
        if (rng() < 0.5) R(g, x + rng() * 12, y + rng() * 12, 3, 2, th.crust);
      } else {
        R(g, x, y, TS, TS, th.ground[(rng() * th.ground.length) | 0]);
        for (let k = 0; k < 4; k++) R(g, x + ((rng() * 15) | 0), y + ((rng() * 15) | 0), 1 + ((rng() * 2) | 0), 1, rng() < 0.5 ? th.ground[2] : th.rock[0]);
        if (rng() < 0.12) { g.strokeStyle = th.rock[2]; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 2, y + rng() * 16); g.lineTo(x + 8, y + rng() * 16); g.lineTo(x + 14, y + rng() * 16); g.stroke(); }
        if (hgt[i]) { R(g, x, y, TS, TS, RAISE[hgt[i]]); if ((tx + ty) % 3 === 0) R(g, x + 5, y + 9, 2, 1, '#ffffff22'); }
        g.fillStyle = 'rgba(255,110,20,0.35)';
        if (this.tile(tx - 1, ty) === 1) g.fillRect(x, y, 4, TS);
        if (this.tile(tx + 1, ty) === 1) g.fillRect(x + TS - 4, y, 4, TS);
        if (this.tile(tx, ty - 1) === 1) g.fillRect(x, y, TS, 4);
        if (this.tile(tx, ty + 1) === 1) g.fillRect(x, y + TS - 4, TS, 4);
        // decorations
        if (rng() < 0.03) this.deco(g, rng, x + 8, y + 10);
      }
      // shadow cast by the cliff just north of this tile
      if (ty > 0 && zOf(tx, ty - 1) > z && !st[i - W] && !this.solid(tx, ty - 1)) { R(g, x, y, TS, 5, '#00000045'); R(g, x, y, TS, 2, '#00000040'); }
      // soft side shadows where higher ground stands beside this tile, so the low floor reads as low
      if (t !== 1) {
        if (tx > 0 && zOf(tx - 1, ty) > z && !st[i - 1] && !this.solid(tx - 1, ty)) R(g, x, y, 3, TS, '#00000038');
        if (tx < W - 1 && zOf(tx + 1, ty) > z && !st[i + 1] && !this.solid(tx + 1, ty)) R(g, x + TS - 3, y, 3, TS, '#00000038');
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
  // One stair tile. Head-on stairs (st 1) show light treads, bright nosings and dark risers; stairs
  // going down away from the camera (st 2) show treads stepping darker. Gold handrails on posts mark
  // the railed sides, and a chevron on the middle column points uphill.
  drawStair(g, i, tx, ty) {
    const { st, sk, hgt, th, w: W } = this, d = st[i], h = hgt[i], x = tx * TS;
    const zN = (h - 1 + (d === 1 ? 1 + sk[i] : sk[i]) / 2) * LH, zS = (h - 1 + (d === 1 ? sk[i] : 1 + sk[i]) / 2) * LH;
    const top = ty * TS - zN, len = TS - zS + zN, n = 3, step = len / n;
    const same = (j) => st[j] === d && sk[j] === sk[i];
    const L = !same(i - 1), Rt = !same(i + 1);
    for (let k = 0; k < n; k++) {
      const yy = top + k * step;
      if (d === 1) {
        R(g, x, yy, TS, step, th.stair[0]);
        R(g, x, yy + step * 0.55, TS, Math.ceil(step * 0.45), th.stair[1]); R(g, x, yy + step * 0.55, TS, Math.ceil(step * 0.45), '#00000045'); // riser
        R(g, x, yy + step * 0.55, TS, 1, '#ffffff70'); // nosing
        R(g, x, yy + step - 1, TS, 1, '#00000040');
      } else {
        const dark = (sk[i] ? 2 - k : 5 - k) * 0.07; // lower = darker
        R(g, x, yy, TS, Math.ceil(step), th.stair[0]);
        R(g, x, yy, TS, Math.ceil(step), `rgba(0,0,0,${dark})`);
        R(g, x, yy, TS, 1, '#00000080'); // drop-off edge
        R(g, x, yy + 1, TS, 1, '#ffffff30');
      }
    }
    if (d === 1 && !sk[i]) R(g, x, top + len - 1, TS, 1, '#00000070'); // where the bottom step meets the ground
    if (d === 2 && sk[i]) R(g, x, top + len - 1, TS, 1, '#ffffff40'); // top lip
    const rail = (rx) => {
      R(g, rx, top, 2, len, '#00000060');
      R(g, rx, top - 6, 2, len, '#e0b84a'); R(g, rx, top - 6, 2, 1, '#fff2b0');
      for (let yy = top - 5; yy < top + len - 4; yy += 7) R(g, rx, yy, 1, 6, '#8a6420');
    };
    if (L) rail(x);
    if (Rt) rail(x + TS - 2);
    if (!L && !Rt && !sk[i] === (d === 1)) { // chevron on the middle column of the bottom tile (st 1) / top tile (st 2)
      const cx = x + 8, cy = top + len / 2, up = d === 1 ? -1 : 1;
      g.fillStyle = '#ffe9a0aa';
      for (let k = 0; k < 4; k++) { const yy = Math.round(cy + up * (2 - k)); g.fillRect(cx - 1 - k, yy, 2, 1); g.fillRect(cx - 1 + k, yy, 2, 1); }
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
        if (ox && oy && (!ok(i, y * W + nx) || !ok(i, ny * W + x) || this.st[y * W + nx] || this.st[ny * W + x])) continue; // no corner-cutting past stairs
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
  // flow direction at x,y, nudged toward the middle of the lane when going straight, so wide
  // movers line up with stairs and gaps instead of rubbing the corners. null = no path.
  steer(x, y) {
    const i = this.flowAt(x, y); if (i < 0) return null;
    let vx = this.fx[i], vy = this.fy[i];
    if (!vx === !vy) return [vx, vy];
    if (vx) vy = clamp((((i / this.w) | 0) + 0.5) * TS - y, -6, 6) / 10; else vx = clamp(((i % this.w) + 0.5) * TS - x, -6, 6) / 10;
    const l = Math.hypot(vx, vy); return [vx / l, vy / l];
  }
  // circle-vs-tile push-out. o.ti is the tile the mover stands on; it may only overlap tiles that
  // open() allows from there, so cliffs and stair railings block like walls. o.lv (its level) follows.
  collide(o) {
    let c = this.idx(o.x, o.y);
    if (o.ti === undefined || o.ti < 0 || !this.open(o.ti, o.ti) || !this.near(o.ti, c)) o.ti = c; // new or teleported
    // shoved somewhere it can't step to? go back to the last spot that was fine
    if (c !== o.ti && !this.open(o.ti, c)) { if (o.sx !== undefined) { o.x = o.sx; o.y = o.sy; } c = o.ti; }
    const r = o.r, x0 = Math.floor((o.x - r) / TS), x1 = Math.floor((o.x + r) / TS), y0 = Math.floor((o.y - r) / TS), y1 = Math.floor((o.y + r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const out = tx < 0 || ty < 0 || tx >= this.w || ty >= this.h, j = ty * this.w + tx;
      if (!out && this.open(c, j)) continue;
      const rx = tx * TS, ry = ty * TS, nx = clamp(o.x, rx, rx + TS), ny = clamp(o.y, ry, ry + TS);
      const dx = o.x - nx, dy = o.y - ny, d2 = dx * dx + dy * dy;
      if (d2 < r * r && d2 > 0.0001) { const d = Math.sqrt(d2); o.x += (dx / d) * (r - d); o.y += (dy / d) * (r - d); }
    }
    const n = this.idx(o.x, o.y);
    if (n >= 0 && this.open(c, n)) {
      o.ti = n; o.lv = this.st[n] ? (this.sk[n] ? this.hi[n] : this.lo[n]) : this.hgt[n];
      o.sx = o.x; o.sy = o.y;
    } else if (o.sx !== undefined) { o.x = o.sx; o.y = o.sy; }
  }
  near(a, b) { const W = this.w; return b >= 0 && Math.abs((a % W) - (b % W)) <= 1 && Math.abs(((a / W) | 0) - ((b / W) | 0)) <= 1; }
  // move in small steps so fast things (dashes, leaps) can't tunnel through 1-tile walls
  move(o, dx, dy) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
    for (let k = 0; k < n; k++) { o.x += dx / n; o.y += dy / n; this.collide(o); }
  }
}

// A building door that reads as one at a glance: a lit doorway in a wooden frame with the door swung open,
// a stone step and a welcome mat, a hanging sign with the building's name, and a bobbing ENTER arrow
// while you stand near a room you haven't been in.
const SIGN = (r) => (r.sign ||= (r.name || 'Room').replace(/^The /, '').split(' ').pop().toUpperCase());
function drawDoor(ctx, r, d, px, py, me, now) {
  const [ax, ay] = d.tiles[0], [bx, by] = d.tiles[2], s = d.side;
  const x0 = ax * TS, y0 = ay * TS, x1 = (bx + 1) * TS, y1 = (by + 1) * TS, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const wood = '#6a4424', woodHi = '#9a6a3a', woodLo = '#2e1c0e', glow = 0.85 + Math.sin(now * 4 + ax) * 0.15;
  const F = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  let ex, ey, dir, tx, ty; // where the ENTER arrow bobs, which way it points (into the room), where its label sits
  if (s === 'S' || s === 'N') {
    const top = s === 'S' ? y1 - 30 : y0 - 18, bot = s === 'S' ? y1 : y0 + 10, ox = x0 + 7, ow = x1 - x0 - 14;
    // lit doorway
    const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, '#ffb24a'); g.addColorStop(1, '#ffe8a8');
    ctx.globalAlpha = glow; F(g, ox, top + 4, ow, bot - top - 4); ctx.globalAlpha = 1;
    F('#00000040', ox, top + 4, ow, 3); // lintel shadow
    // frame: posts + lintel
    F(woodLo, x0 + 2, top, 5, bot - top); F(woodLo, x1 - 7, top, 5, bot - top);
    F(wood, x0 + 3, top, 3, bot - top); F(wood, x1 - 6, top, 3, bot - top);
    F(woodLo, x0, top - 3, x1 - x0, 7); F(wood, x0 + 1, top - 2, x1 - x0 - 2, 4); F(woodHi, x0 + 1, top - 2, x1 - x0 - 2, 1);
    // the door leaf, swung open against the left post, with its brass knob
    F(woodLo, ox, top + 4, 10, bot - top - 4); F('#7a4e28', ox + 1, top + 5, 8, bot - top - 6);
    F(woodLo, ox + 4, top + 5, 1, bot - top - 6); F('#ffd24a', ox + 7, top + (bot - top) * 0.58, 2, 2);
    // step + welcome mat outside
    const out = s === 'S' ? bot : top - 30;
    if (s === 'S') { F('#6a6670', x0 + 1, bot, x1 - x0 - 2, 4); F('#a8a4b0', x0 + 1, bot, x1 - x0 - 2, 1); }
    F('#000a', cx - 15, out + 5, 30, 9); F('#b0342a', cx - 14, out + 5, 28, 8); F('#e8c050', cx - 12, out + 7, 24, 1); F('#e8c050', cx - 12, out + 10, 24, 1);
    // hanging sign over the door
    signAt(ctx, r, cx, top - 12, now);
    ex = cx + 4; ey = (top + bot) / 2 + 2; dir = s === 'S' ? -1 : 1; tx = cx; ty = s === 'S' ? top - 22 : out - 2;
  } else {
    const W = s === 'W', wx = W ? x0 : x1 - TS, top = y0 + 4, bot = y1 - 2;
    const g = ctx.createLinearGradient(W ? wx + TS : wx, 0, W ? wx : wx + TS, 0); g.addColorStop(0, '#ffe8a8'); g.addColorStop(1, '#ffb24a');
    ctx.globalAlpha = glow; F(g, wx + 3, top, TS - 6, bot - top); ctx.globalAlpha = 1;
    F(woodLo, wx, top - 4, TS, 6); F(wood, wx + 1, top - 3, TS - 2, 4); F(woodHi, wx + 1, top - 3, TS - 2, 1); // top post
    F(woodLo, wx, bot - 2, TS, 6); F(wood, wx + 1, bot - 1, TS - 2, 4); // bottom post
    // the door leaf, swung out from the top post so you see its face: planks, a window, a brass knob
    const lx = W ? wx - 14 : wx + TS, ly = top - 16;
    F(woodLo, lx, ly, 14, 26); F('#7a4e28', lx + 1, ly + 1, 12, 24); F(woodLo, lx + 5, ly + 1, 1, 24); F(woodLo, lx + 9, ly + 1, 1, 24);
    F('#ffd88a', lx + 3, ly + 4, 8, 5); F(woodLo, lx + 7, ly + 4, 1, 5); F('#ffd24a', W ? lx + 2 : lx + 10, ly + 14, 2, 2);
    // mat outside
    const mx = W ? wx - 14 : wx + TS + 4; F('#000a', mx, cy - 6, 10, 22); F('#b0342a', mx + 1, cy - 5, 8, 20); F('#e8c050', mx + 3, cy - 3, 1, 16); F('#e8c050', mx + 6, cy - 3, 1, 16);
    signAt(ctx, r, lx + 7, ly - 10, now);
    ex = mx + 5; ey = cy + 6; dir = W ? 2 : -2; tx = ex; ty = cy - 10;
  }
  // ENTER prompt: only outside, near the door, for rooms not yet explored
  if (me !== r && Math.hypot(px - cx, py - cy) < 110) {
    const b = Math.sin(now * 6) * 3, a = r.found ? 0.55 : 1;
    ctx.globalAlpha = a; ctx.save(); ctx.translate(ex + (Math.abs(dir) === 2 ? b * Math.sign(-dir) : 0), ey + (Math.abs(dir) === 1 ? b * dir : 0));
    ctx.rotate(dir === 1 ? Math.PI : dir === 2 ? Math.PI / 2 : dir === -2 ? -Math.PI / 2 : 0);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(9, 1); ctx.lineTo(4, 1); ctx.lineTo(4, 8); ctx.lineTo(-4, 8); ctx.lineTo(-4, 1); ctx.lineTo(-9, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(6, 0); ctx.lineTo(2, 0); ctx.lineTo(2, 6); ctx.lineTo(-2, 6); ctx.lineTo(-2, 0); ctx.lineTo(-6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
    ctx.strokeText('ENTER', tx, ty); ctx.fillStyle = '#fff'; ctx.fillText('ENTER', tx, ty);
    ctx.globalAlpha = 1;
  }
}
function signAt(ctx, r, x, y, now) {
  const t = SIGN(r); ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center';
  const w = (r.signW ||= Math.ceil(ctx.measureText(t).width) + 8), sw = Math.sin(now * 1.6 + r.x) * 0.04;
  ctx.save(); ctx.translate(x, y); ctx.rotate(sw);
  ctx.fillStyle = '#2a1a0c'; ctx.fillRect(-w / 2 + 3, -6, 1, 4); ctx.fillRect(w / 2 - 4, -6, 1, 4); // chains
  ctx.fillStyle = '#000'; ctx.fillRect(-w / 2 - 1, -3, w + 2, 12); ctx.fillStyle = '#e8c890'; ctx.fillRect(-w / 2, -2, w, 10);
  ctx.fillStyle = '#c8a46a'; ctx.fillRect(-w / 2, 6, w, 2);
  ctx.fillStyle = '#3a200c'; ctx.fillText(t, 0, 5);
  ctx.restore();
}
