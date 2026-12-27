// Holiday weapon moves (weapons.js `holiday` entries): specials, ultimates, gadgets and how they are drawn.
// game.js calls these by name, so a new holiday only adds entries here:
//   SPEC[kind](G, a, W)                 a weapon special (spec.kind), a = aim angle
//   ULT[kind] = { t, start(G), tick(G, f, dt), draw(G, ctx, f, t) }   an ultimate that runs for t seconds (f = its state)
//   GAD[k] = { tick(G, g, dt), end(G, g), draw(G, ctx, g, y, t) }     something left on the ground (G.gad)
//     undo(G, g): takes back a stat change; also called when the level changes before `end` could run
import { TAU, rand, pick, clamp } from './util.js';
import { R, E, P, spr } from './sprites.js';
import { drawIcon } from './icons.js';
import { sfx } from './audio.js';

const XMAS = ['#e03c32', '#5cc44c', '#ffd24c', '#fbf6ea'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const solid = (G, x, y) => G.world.tileAt(x, y) === 2;
// everything in r, the boss too
function foes(G, x, y, r, fn) { G.near(x, y, r + 14, (e) => { if (!e.dead && !e.golden && Math.hypot(e.x - x, e.y - y) < r + e.r) fn(e); }); }
function nearest(G, at, r) {
  let b = null, bd = r; G.near(at.x, at.y, r, (e) => { const d = dist(e, at); if (!e.dead && !e.golden && d < bd) { bd = d; b = e; } });
  const B = G.boss; if (B && !B.dead && dist(B, at) < bd) b = B; return b;
}

export const SPEC = {
  // Candy Cane: hook everything in front and yank it to your feet
  hook(G, a) {
    const p = G.p, ca = Math.cos(a), sa = Math.sin(a), ids = new Set(), L = 150;
    for (let i = 1; i <= 9; i++) G.meleeHit(p.x + ca * i * 17, p.y + sa * i * 17, 20, p.baseDmg * 6, 0, { ids, quiet: true });
    for (const e of ids) if (!e.boss && !e.dead && !e.golden && !e.prop) { const d = dist(e, p) || 1, f = Math.max(0, d - 22) * 9.4 * (e.elite ? 0.6 : 1); e.kx = (p.x - e.x) / d * f; e.ky = (p.y - e.y) / d * f; e.frz = Math.max(e.frz || 0, G.time + 1.2); }
    G.gad.push({ k: 'hook', x: p.x, y: p.y, a, L, t: 0.3, T: 0.3 }); p.aim = a;
    if (ids.size) G.skillReward(ids.size, '#ff8a8a', 'spec');
    sfx.whoosh(); sfx.smash(); G.shake = Math.max(G.shake, 4);
  },
  // Snowball Cannon: a ball that picks up foes and size as it rolls
  snowroll(G, a) { const p = G.p; G.gad.push({ k: 'snowroll', x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 9, t: 2.4, ids: new Set(), n: 0 }); sfx.dash(); },
  // Ornaments: a Christmas tree that throws baubles and heals you while you stand by it
  xtree(G, a) { const p = G.p; let x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34; if (solid(G, x, y)) { x = p.x; y = p.y; } G.gad.push({ k: 'xtree', x, y, t: 8, ft: 0.3, born: G.time }); G.ring(x, y, 40, '#5cc44c'); sfx.grow(); },
  // Jingle Bell: a giant bell drops and rings three times
  bigbell(G, a) { const p = G.p, tg = G.target && !G.target.dead ? G.target : null, d = tg ? clamp(dist(tg, p), 0, 130) : 70; G.gad.push({ k: 'bigbell', x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, t: 2.5, st: 0, n: 0 }); sfx.whoosh(); },
  // Gingerbread: a handful of sticky gumdrop mines
  gumdrops(G, a) { const p = G.p; for (let i = 0; i < 6; i++) { const b = a + (i - 2.5) * 0.34, d = 46 + (i % 2) * 26; let x = p.x + Math.cos(b) * d, y = p.y + Math.sin(b) * d; if (solid(G, x, y)) { x = p.x; y = p.y; } G.gad.push({ k: 'gum', x, y, sx: p.x, sy: p.y, t: 9, st: 0, c: i % 4 }); } sfx.card(); },
};

export const ULT = {
  mint: { t: 4, // Peppermint Twister: you are the tornado
    tick(G, f, dt) {
      const p = G.p, r = 88 * p.area; p.spin = 0.15; p.inv = Math.max(p.inv, 0.1);
      foes(G, p.x, p.y, r, (e) => { if (e.boss || e.prop) return; const d = dist(e, p) || 1; if (d > 20) { e.kx += (p.x - e.x) / d * 620 * dt; e.ky += (p.y - e.y) / d * 620 * dt; } });
      if (f.acc > 0) return; f.acc = 0.14; G.meleeHit(p.x, p.y, 48 * p.area, p.baseDmg * 3.2, 20, { quiet: true }); G.shake = Math.max(G.shake, 2); if (Math.random() < 0.4) sfx.whoosh();
      if (f.t < 0.15) { G.meleeHit(p.x, p.y, r, p.baseDmg * 14, 300, { crit: true }); G.ring(p.x, p.y, r, '#ff8a8a'); sfx.boom(); }
    },
    draw(G, c, f, t) { const p = G.p, y = p.y - p.zs; for (let k = 0; k < 9; k++) { const h = k * 7, w = 12 + k * 5; c.strokeStyle = k % 2 ? '#fbf6ea' : '#e03c32'; c.globalAlpha = 0.8; c.lineWidth = 4; c.beginPath(); c.ellipse(p.x + Math.sin(t * 7 + k * 0.6) * 3, y - h, w, w * 0.34, 0, t * 11 + k, t * 11 + k + 4.4); c.stroke(); } c.globalAlpha = 1; } },
  blizzard: { t: 5,
    start(G) { G.slowFoes = G.time + 5; },
    tick(G, f) {
      if (f.acc > 0) return; f.acc = 0.1; const p = G.p, L = []; foes(G, p.x, p.y, 210, (e) => { if (!e.prop) L.push(e); }); if (G.boss && dist(G.boss, p) < 230 && !L.includes(G.boss)) L.push(G.boss);
      const e = L.length ? pick(L) : null, x = e ? e.x : p.x + rand(-150, 150), y = e ? e.y : p.y + rand(-100, 100);
      G.meleeHit(x, y, 26 * p.area, p.baseDmg * 4.5, 40, { quiet: Math.random() < 0.6 }); G.burst(x, y - 4, 6, '#e8faff', 80, 0.4); if (e && !e.boss && Math.random() < 0.5) e.frz = Math.max(e.frz || 0, G.time + 1.4); if (Math.random() < 0.3) sfx.hit();
    },
    draw(G, c, f, t) { const p = G.p; for (let i = 0; i < 170; i++) { const x = ((i * 83.7 + t * (230 + (i % 5) * 40)) % 720) - 360, y = ((i * 47.3 + t * (120 + (i % 3) * 30)) % 420) - 210; c.fillStyle = i % 4 ? '#ffffffcc' : '#c8f0ffcc'; c.fillRect(Math.round(p.x - x), Math.round(p.y + y), i % 3 ? 2 : 3, i % 3 ? 2 : 3); } } },
  sleigh: { t: 3.6, // three passes by a sleigh that will not stop
    start(G) { G.ultFx.pass = -1; },
    tick(G, f, dt) {
      const p = G.p, n = Math.min(2, Math.floor((3.6 - f.t) / 1.2));
      if (n !== f.pass) { f.pass = n; f.d = n % 2 ? -1 : 1; const e = nearest(G, p, 240); f.x = p.x - f.d * 300; f.y = e ? e.y : p.y + rand(-30, 30); f.ids = new Set(); sfx.level(); }
      f.x += f.d * 520 * dt; G.meleeHit(f.x, f.y, 34 * p.area, p.baseDmg * 15, 320, { ids: f.ids, crit: true }); G.shake = Math.max(G.shake, 3);
      for (let i = 0; i < 2; i++) G.spark(f.x - f.d * 20, f.y - rand(0, 14), 1, pick(XMAS), 50, 0.6, 3, true);
    },
    draw(G, c, f, t) { if (f.x === undefined) return; c.save(); c.translate(Math.round(f.x), Math.round(f.y - 4 - Math.abs(Math.sin(t * 14)) * 3)); c.scale(f.d, 1); drawIcon(c, '🛷', -16, 4, 36); drawIcon(c, '🦌', 16, 2, 24); drawIcon(c, '🦌', 36, 4, 24); c.restore(); } },
  cookies: { t: 0.4, // Gingerbread Army
    start(G) { const p = G.p; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; G.gad.push({ k: 'cookie', x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 16, t: 8 + i * 0.1, cd: 0 }); } G.heal(p.maxHp * 0.25, true); sfx.grow(); } },
};

export const GAD = {
  hook: { draw(G, c, g, y) {
    const k = Math.sin((g.t / g.T) * Math.PI), L = g.L * k, x1 = g.x + Math.cos(g.a) * L, y1 = y - 8 + Math.sin(g.a) * L, n = Math.ceil(L / 7);
    for (let i = 0; i <= n; i++) { const q = i / Math.max(1, n), x = g.x + (x1 - g.x) * q, yy = y - 8 + (y1 - y + 8) * q; E(c, x, yy, 4, 4, '#1d1420'); E(c, x, yy, 3, 3, i % 2 ? '#e03c32' : '#fbf6ea'); }
    c.strokeStyle = '#e03c32'; c.lineWidth = 5; c.beginPath(); c.arc(x1 - Math.sin(g.a) * 8, y1 + Math.cos(g.a) * 8, 8, g.a - Math.PI / 2, g.a + Math.PI * 0.6); c.stroke();
  } },
  snowroll: {
    tick(G, g, dt) {
      const p = G.p; g.x += g.vx * dt; g.y += g.vy * dt; g.r = Math.min(30, g.r + 13 * dt);
      foes(G, g.x, g.y, g.r + 4, (e) => { if (!g.ids.has(e)) { g.ids.add(e); g.n++; G.hurt(e, p.baseDmg * (5 + g.r * 0.25), { canCrit: true, kb: 40, kbA: Math.atan2(g.vy, g.vx), color: '#c8f0ff' }); g.r = Math.min(30, g.r + 1.4); } if (!e.boss && !e.prop && !e.dead) { e.kx = g.vx * 0.9; e.ky = g.vy * 0.9; e.frz = Math.max(e.frz || 0, G.time + 0.4); } });
      if (Math.random() < 0.6) G.spark(g.x, g.y, 1, '#e8faff', 40, 0.5, 3, false);
      if (solid(G, g.x + Math.sign(g.vx) * g.r * 0.6, g.y) || solid(G, g.x, g.y + Math.sign(g.vy) * g.r * 0.5)) g.t = 0;
    },
    end(G, g) { const r = (34 + g.r * 1.6) * G.p.area, n = G.meleeHit(g.x, g.y, r, G.p.baseDmg * (8 + g.r * 0.3), 200, { crit: true }); foes(G, g.x, g.y, r, (e) => { if (!e.boss) e.frz = Math.max(e.frz || 0, G.time + 1.8); }); G.ring(g.x, g.y, r, '#c8f0ff'); G.burst(g.x, g.y - 8, 30, '#ffffff', 150, 0.7); G.shake = Math.max(G.shake, 6); sfx.boom(); if (n + g.n) G.skillReward(n + g.n, '#c8f0ff', 'spec'); },
    draw(G, c, g, y, t) { const r = g.r; E(c, g.x, y + 2, r, r * 0.4, '#0004'); E(c, g.x, y - r * 0.8, r + 1, r + 1, '#1d1420'); E(c, g.x, y - r * 0.8, r, r, '#fbf6ea'); E(c, g.x + r * 0.2, y - r * 0.6, r * 0.72, r * 0.7, '#c8dcf0'); for (let i = 0; i < 4; i++) { const a = t * 9 + i * 1.6; R(c, g.x + Math.cos(a) * r * 0.5, y - r * 0.8 + Math.sin(a) * r * 0.5, 3, 2, '#9ab4d0'); } },
  },
  xtree: {
    tick(G, g, dt) {
      const p = G.p; g.ft -= dt; if (dist(g, p) < 46) G.heal(p.maxHp * 0.015 * dt, true);
      if (g.ft > 0) return; g.ft = 0.42; const e = nearest(G, g, 190); if (e) G.bullet(g.x, g.y - 18, Math.atan2(e.y - e.hy - (g.y - 18), e.x - g.x), 1.3, p.zs, false, { look: 'bauble', pierce: 1 });
    },
    end(G, g) { const r = 60 * G.p.area; G.meleeHit(g.x, g.y, r, G.p.baseDmg * 9, 180, { crit: true }); G.ring(g.x, g.y, r, '#5cc44c'); for (let i = 0; i < 4; i++) G.burst(g.x, g.y - 14, 7, XMAS[i], 130, 0.6); sfx.boom(); },
    draw(G, c, g, y, t) { const k = Math.min(1, (G.time - g.born) * 4), s = 1.1 * k; E(c, g.x, y, 13, 5, '#0004'); c.strokeStyle = '#5cc44c66'; c.lineWidth = 1; c.beginPath(); c.ellipse(g.x, y, 46, 28, 0, 0, TAU); c.stroke(); if (s > 0.05) spr(c, 'gad_xtree', g.x, y + 2, 0, false, false, s); for (let i = 0; i < 5; i++) if (Math.sin(t * 5 + i * 2) > 0) R(c, g.x - 8 + ((i * 7) % 16), y - 6 - i * 4, 2, 2, XMAS[(i + 2) % 4]); },
  },
  bigbell: {
    tick(G, g, dt) {
      g.st += dt; const p = G.p; if (g.n < 3 && g.st > 0.4 + g.n * 0.65) {
        const r = (62 + g.n * 22) * p.area, first = !g.n++; let n = G.meleeHit(g.x, g.y, r, p.baseDmg * (first ? 9 : 5), first ? 200 : 60, { crit: first }); foes(G, g.x, g.y, r, (e) => { if (!e.boss) e.frz = Math.max(e.frz || 0, G.time + 1.1); });
        G.ring(g.x, g.y, r, '#ffd24c'); G.ring(g.x, g.y, r * 0.6, '#ffffff'); G.text(g.x, g.y - 46, 0, '#ffd24c', true, pick(['DING!', 'DONG!', 'JINGLE!'])); G.shake = Math.max(G.shake, first ? 8 : 4); first ? sfx.boom() : sfx.smash(); if (first && n) G.skillReward(n, '#ffd24c', 'spec');
      }
    },
    draw(G, c, g, y, t) { const f = Math.max(0, 0.4 - g.st) / 0.4; E(c, g.x, y, 16 * (1 - f * 0.5), 6 * (1 - f * 0.5), '#0005'); c.save(); c.translate(Math.round(g.x), Math.round(y - f * 130)); c.rotate(g.st > 0.4 ? Math.sin(g.st * 16) * 0.16 : 0); drawIcon(c, '🔔', 0, 3, 40); c.restore(); },
  },
  gum: {
    tick(G, g, dt) { g.st += dt; if (g.st < 0.35) return; let on = false; foes(G, g.x, g.y, 9, (e) => { if (!e.prop) on = true; }); if (G.boss && dist(G.boss, g) < G.boss.r + 10) on = true; if (on) g.t = 0; },
    end(G, g) { const r = 40 * G.p.area; G.meleeHit(g.x, g.y, r, G.p.baseDmg * 7, 90); foes(G, g.x, g.y, r, (e) => { if (!e.boss) e.frz = Math.max(e.frz || 0, G.time + 1.5); }); G.ring(g.x, g.y, r, XMAS[g.c]); G.burst(g.x, g.y - 4, 14, XMAS[g.c], 110, 0.5); sfx.smash(); },
    draw(G, c, g, y) { const k = clamp(g.st / 0.35, 0, 1), x = g.sx + (g.x - g.sx) * k, yy = g.sy + (y - g.sy) * k - Math.sin(k * Math.PI) * 26; E(c, x, yy, 7, 3, '#0004'); P(c, [x - 7, yy, x - 5, yy - 8, x, yy - 11, x + 5, yy - 8, x + 7, yy], '#1d1420'); P(c, [x - 6, yy - 1, x - 4, yy - 7, x, yy - 10, x + 4, yy - 7, x + 6, yy - 1], XMAS[g.c]); R(c, x - 2, yy - 8, 2, 1, '#ffffff'); R(c, x + 1, yy - 5, 1, 1, '#ffffffaa'); },
  },
  cookie: {
    tick(G, g, dt) {
      g.cd -= dt; const p = G.p, e = nearest(G, g, 210), q = e || { x: p.x + Math.cos(g.t * 2 + g.x) * 26, y: p.y + 14, r: 4 }, d = dist(q, g) || 1;
      if (d > q.r + 6) { const v = Math.min(d / dt, 125); g.x += (q.x - g.x) / d * v * dt; g.y += (q.y - g.y) / d * v * dt; g.f = q.x < g.x; }
      else if (e && g.cd <= 0) { g.cd = 0.45; g.hop = 0.2; G.hurt(e, p.baseDmg * 3.4, { canCrit: true, kb: 90, kbA: Math.atan2(e.y - g.y, e.x - g.x), color: '#e8a060' }); G.burst(g.x, g.y - 6, 3, '#e8a060', 50, 0.3); sfx.hit(); }
      g.hop = Math.max(0, (g.hop || 0) - dt);
    },
    end(G, g) { G.burst(g.x, g.y - 6, 12, '#c8783a', 90, 0.5); G.heal(2, true); },
    draw(G, c, g, y, t) { E(c, g.x, y, 6, 2.5, '#0004'); spr(c, 'xginger', g.x, y - (g.hop ? 7 : Math.abs(Math.sin(t * 9 + g.t)) * 2), (t * 8 | 0) % 2, !!g.f, false, 0.95); },
  },
};
