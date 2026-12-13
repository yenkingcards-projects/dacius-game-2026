// A small puppet rig for bosses: planted feet, two-bone limbs, springs and dangling chains, drawn at game resolution.
// A boss draws itself into a Puppet's little canvas (origin = between its feet). finish() then makes it pixel art:
// hard edges, a dark outline, light from the top left and shade at the bottom right, so parts can rotate freely.
//
//   const pup = new Puppet(160, 140);
//   const g = pup.begin(e, t);                 // clears, works out dt and how the body is moving (pup.vx, pup.vy)
//   pup.spring('lean', target, 60, 8)          // springy value: overshoots and settles (follow-through)
//   pup.feet([[-8, 0], [8, 0]], 14, 6)         // feet stay planted on the world and step when the body leaves them
//   pup.chain('cape', x, y, 7, 4)              // verlet rope hung from x,y → points to draw along
//   limb(g, ax, ay, bx, by, l1, l2, bend, …)   // IK arm or leg from a to b
//   pup.finish(ctx, x, y, { flash, rim })      // rim = [colour, strength] for a glow edge
import { cv, TAU } from './util.js';

export class Puppet {
  constructor(w, h) {
    this.w = w; this.h = h; this.ox = w >> 1; this.oy = h - 14; this.c = cv(w, h); this.g = this.c.getContext('2d', { willReadFrequently: true });
    this.out = cv(w, h); this.og = this.out.getContext('2d'); this.s = {}; this.ch = {}; this.ft = null; this.t = null; this.vx = this.vy = 0; this.dt = 0;
  }
  begin(e, t) {
    const dt = (this.dt = this.t === null ? 0.016 : Math.max(0, Math.min(0.04, t - this.t))); this.t = t;
    if (this.lx === undefined || Math.hypot(e.x - this.lx, e.y - this.ly) > 60) { this.lx = e.x; this.ly = e.y; this.ft = null; this.ch = {}; } // teleported
    if (dt) { const k = Math.min(1, dt * 14); this.vx += ((e.x - this.lx) / dt - this.vx) * k; this.vy += ((e.y - this.ly) / dt - this.vy) * k; }
    this.dx = e.x - this.lx; this.dy = e.y - this.ly; this.lx = e.x; this.ly = e.y; this.e = e;
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.w, this.h); g.translate(this.ox, this.oy);
    return g;
  }
  spring(k, to, stiff = 90, damp = 10) {
    const q = this.s[k] || (this.s[k] = { v: to, d: 0 }), n = 2, dt = this.dt / n;
    for (let i = 0; i < n; i++) { q.d += ((to - q.v) * stiff - q.d * damp) * dt; q.v += q.d * dt; }
    return q.v;
  }
  kick(k, d) { if (this.s[k]) this.s[k].d += d; }
  // homes = resting feet relative to the body. Returns [x, y, lift] for each, relative to the body.
  feet(homes, stride = 12, lift = 6, speed = 7) {
    const f = this.ft || (this.ft = homes.map(([x, y]) => ({ x, y, k: 1 })));
    const busy = f.some((q) => q.k < 1);
    let worst = -1, wd = stride;
    f.forEach((q, i) => {
      q.x -= this.dx; q.y -= this.dy; // the world slides under the body
      const d = Math.hypot(homes[i][0] + this.vx * 0.09 - q.x, homes[i][1] + this.vy * 0.06 - q.y);
      if (q.k >= 1 && d > wd) { wd = d; worst = i; }
    });
    if (worst >= 0 && !busy) { const q = f[worst]; q.k = 0; q.sx = q.x; q.sy = q.y; }
    return f.map((q, i) => {
      if (q.k < 1) {
        q.k = Math.min(1, q.k + this.dt * speed); q.sx -= this.dx; q.sy -= this.dy;
        const s = q.k * q.k * (3 - 2 * q.k), tx = homes[i][0] + this.vx * 0.13, ty = homes[i][1] + this.vy * 0.08;
        q.x = q.sx + (tx - q.sx) * s; q.y = q.sy + (ty - q.sy) * s;
      }
      return [q.x, q.y, Math.sin(q.k * Math.PI) * lift * (q.k < 1 ? 1 : 0)];
    });
  }
  chain(k, x, y, n, len, { grav = 260, drag = 0.9, wind = 0, flut = 14, sx = 1 } = {}) {
    let c = this.ch[k];
    if (!c) c = this.ch[k] = Array.from({ length: n }, (_, i) => ({ x, y: y + i * len, px: x, py: y + i * len }));
    const dt = this.dt; c[0].x = x; c[0].y = y;
    for (let i = 1; i < n; i++) {
      const p = c[i], vx = (p.x - p.px) * drag, vy = (p.y - p.py) * drag; p.px = p.x; p.py = p.y;
      p.x += vx - this.dx * sx * 0.5 + (wind + Math.sin(this.t * 5 + i) * flut) * dt * dt * 20; p.y += vy - this.dy * 0.3 + grav * dt * dt;
    }
    for (let r = 0; r < 4; r++) for (let i = 1; i < n; i++) {
      const a = c[i - 1], b = c[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, q = (d - len) / d;
      if (i === 1) { b.x -= dx * q; b.y -= dy * q; } else { a.x += dx * q * 0.5; a.y += dy * q * 0.5; b.x -= dx * q * 0.5; b.y -= dy * q * 0.5; }
      if (b.y > 2) b.y = 2; // the floor
    }
    return c;
  }
  finish(ctx, x, y, { flash = false, rim = null, alpha = 1, sx = 1, sy = 1 } = {}) {
    const { w, h } = this, N = w * h, o = this.img || (this.img = this.og.createImageData(w, h)), m = this.m || (this.m = new Uint8Array(N));
    const d = this.g.getImageData(0, 0, w, h).data, q = o.data, q32 = new Uint32Array(q.buffer), d32 = new Uint32Array(d.buffer);
    let x0 = w, x1 = 0, y0 = h, y1 = 0; q32.fill(0);
    for (let i = 0; i < N; i++) { m[i] = d32[i] && d[i * 4 + 3] > 120 ? 1 : 0; if (m[i]) { const X = i % w, Y = (i / w) | 0; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; y1 = Y; } }
    const c = rim ? [1, 3, 5].map((i) => parseInt(rim[0].slice(i, i + 2), 16) * rim[1]) : [18, 8, 16];
    for (let Y = Math.max(1, y0 - 1); Y <= Math.min(h - 3, y1 + 1); Y++) for (let X = Math.max(1, x0 - 1); X <= Math.min(w - 2, x1 + 1); X++) {
      const i = Y * w + X, k = i * 4;
      if (!m[i]) { if (m[i - 1] || m[i + 1] || m[i - w] || m[i + w]) { q[k] = c[0]; q[k + 1] = c[1]; q[k + 2] = c[2]; q[k + 3] = 255; } continue; }
      let r = d[k], g = d[k + 1], b = d[k + 2];
      if (flash) { r += (255 - r) * 0.6; g += (250 - g) * 0.6; b += (235 - b) * 0.6; } // keeps the drawing readable under constant fire
      else if (!m[i - w] || !m[i - 1]) { r += (255 - r) * 0.28; g += (244 - g) * 0.26; b += (210 - b) * 0.2; }
      else if (!m[i + w] || !m[i + 1] || !m[i + w + w]) { r += (40 - r) * 0.34; g += (16 - g) * 0.34; b += (62 - b) * 0.28; }
      q[k] = r; q[k + 1] = g; q[k + 2] = b; q[k + 3] = 255;
    }
    this.og.putImageData(o, 0, 0);
    ctx.globalAlpha *= alpha;
    const W = Math.round(w * sx), H = Math.round(h * sy);
    ctx.drawImage(this.out, Math.round(x - this.ox * sx), Math.round(y - this.oy * sy), W, H);
    if (alpha !== 1) ctx.globalAlpha /= alpha;
  }
}
// two-bone IK: where the elbow goes
export function elbow(ax, ay, bx, by, l1, l2, bend) {
  const dx = bx - ax, dy = by - ay, d = Math.max(0.01, Math.min(l1 + l2 - 0.01, Math.hypot(dx, dy))), a = Math.atan2(dy, dx), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const q = a + bend * Math.acos(Math.max(-1, Math.min(1, c)));
  return [ax + Math.cos(q) * l1, ay + Math.sin(q) * l1, ax + Math.cos(a) * d, ay + Math.sin(a) * d];
}
export function bone(g, x0, y0, x1, y1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.lineCap = 'butt'; }
// upper + lower segment + joint cap; returns the hand [x, y]
export function limb(g, ax, ay, bx, by, l1, l2, bend, w, c1, c2, joint) {
  const [ex, ey, hx, hy] = elbow(ax, ay, bx, by, l1, l2, bend);
  bone(g, ax, ay, ex, ey, w, c1); bone(g, ex, ey, hx, hy, w - 0.5, c2);
  if (joint) { g.fillStyle = joint; g.beginPath(); g.arc(ex, ey, w * 0.62, 0, TAU); g.fill(); }
  return [hx, hy];
}
export function rope(g, pts, w, c, taper = 0) { pts.forEach((p, i) => { if (i) bone(g, pts[i - 1].x, pts[i - 1].y, p.x, p.y, Math.max(1, w - taper * i), c); }); }
export function ribbon(g, pts, w0, w1, c) { // a strip of cloth hung along a chain
  g.fillStyle = c; g.beginPath(); const n = pts.length - 1, W = (i) => w0 + (w1 - w0) * (i / n);
  pts.forEach((p, i) => g.lineTo(p.x - W(i), p.y)); for (let i = n; i >= 0; i--) g.lineTo(pts[i].x + W(i), pts[i].y); g.fill();
}

// Any flat boss sprite, made to breathe: it is drawn in slices so the top leans, stretches and lags behind the feet.
const slice = new WeakMap();
export function warpSprite(ctx, e, img, x, y, t, flash) {
  let s = slice.get(e); if (!s) slice.set(e, (s = { lean: 0, ld: 0, sq: 0, sd: 0, lx: e.x, t, st: e.state }));
  const dt = Math.max(0, Math.min(0.04, t - s.t)); s.t = t;
  if (dt) { s.v = ((e.x - s.lx) / dt) * 0.4 + (s.v || 0) * 0.6; s.lx = e.x; }
  // pose by move: crouch before a swoop, rear back to breathe or spit, swell to summon
  const wind = e.state === 'swoop' && e.st < 0.9, go = e.state === 'swoop' && !wind && e.st < 1.7, rear = e.state === 'breath' || e.state === 'spit' || e.state === 'volley';
  const toSq = wind ? -0.16 * Math.min(1, e.st * 2) : go ? 0.12 : rear ? (e.state === 'breath' && e.st < 0.9 ? 0.12 : Math.sin(t * 22) * 0.025) : e.state === 'summon' || e.state === 'meteor' ? 0.1 + Math.sin(t * 18) * 0.03 : e.state === 'roots' ? (e.st < 0.3 ? 0.1 : -0.1) : e.state === 'dizzy' ? -0.2 : 0;
  const toLean = Math.max(-16, Math.min(16, -(s.v || 0) * 0.05)) + (wind ? -(e.sdx || 0) * 9 : go ? (e.sdx || 0) * 14 : rear ? Math.cos(e.ang || 0) * 5 : e.state === 'dizzy' ? Math.sin(t * 4) * 12 : 0);
  if (flash && !s.fl) s.sd -= 1.1; s.fl = flash;
  for (let i = 0; i < 2; i++) { const h = dt / 2; s.ld += ((toLean - s.lean) * 70 - s.ld * 7) * h; s.lean += s.ld * h; s.sd += ((toSq - s.sq) * 130 - s.sd * 9) * h; s.sq += s.sd * h; }
  const w = img.width, h = img.height, sy = 1 + s.sq + Math.sin(t * 2.2) * 0.018, sx = 1 - s.sq * 0.6, H = Math.round(h * sy), step = 2;
  for (let r = 0; r < H; r += step) {
    const u = 1 - r / H, off = s.lean * u * u + Math.sin(t * 2.4 - u * 2.6) * u * 1.6, bw = w * sx * (1 + Math.sin(t * 2.2 + 1) * 0.014 * Math.sin(u * 3.1));
    const sr = Math.floor((r / H) * h);
    ctx.drawImage(img, 0, sr, w, Math.min(h - sr, Math.ceil((step / H) * h)), Math.round(x - bw / 2 + off), Math.round(y - H + r), Math.round(bw), step);
  }
}
