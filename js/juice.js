// Looks and feel on top of a run; nothing here changes a number that matters. game.js calls in at set moments:
//   juiceLevel(G) new level · juiceKill(G, e) · juiceBoom(G, x, y, r, col) every ring · juiceVolley(G) · updateJuice(G, dt, live)
//   drawShadows / drawFallen (under the living) · lightRun (the light map) · drawAir, drawStreak (over the world)
// State sits in G.jc. Everything scales down with FX.q (light.js).
import { TAU, rand, pick, clamp, isTouch } from './util.js';
import { S } from './sprites.js';
import { LH } from './world.js';
import { FX, light, drawGlow, castSprite } from './light.js';
import { muzzle } from './bossstage.js';
import { sfx } from './audio.js';
import { INGREDIENTS, RARITY } from './kitchen.js';

const calmer = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = () => document.getElementById('game');
const DAY = '#d6d2cc'; // walled rings, forts and lairs stay brighter: their warnings on the floor must read at once

export function juiceLevel(G) { G.jc = { gone: [], fl: [], marks: 0, n: 0, nt: 0, pop: 0, best: G.jc ? G.jc.best : 0, fin: null, zoom: 0 }; canvas().style.transform = ''; document.body.classList.remove('cine'); }

const flash = (G, x, y, r, c, life = 0.3) => { const f = G.jc.fl; if (f.length > 40) f.shift(); f.push({ x, y, r, c, t: life, m: life }); };
export function juiceBoom(G, x, y, r, c) { if (!G.jc) return; flash(G, x, y - G.world.hAt(x, y) * LH, clamp(r * 1.7, 40, 260), c, 0.32); if (r >= 40) scorch(G, x, y, Math.min(34, r * 0.4)); }

// Burn marks are painted straight onto the level, so they stay and cost nothing to keep
function scorch(G, x, y, r) {
  const W = G.world; if (G.jc.marks > 260 || !W.canvas || W.tileAt(x, y) === 1 || W.tileAt(x, y) === 2) return; G.jc.marks++;
  const c = W.canvas.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, W.oy); y -= W.hAt(x, y) * LH;
  for (let i = 0; i < r * 1.6; i++) { const a = rand(TAU), d = Math.sqrt(Math.random()) * r * rand(0.5, 1), s = d > r * 0.7 ? 1 : 2; c.fillStyle = `rgba(14,6,10,${(0.34 * (1 - d / r / 1.15)).toFixed(2)})`; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d * 0.6), s * 2, s); }
  c.restore();
}

const TIERS = [[10, 'ON FIRE!', '#ffcf3a'], [25, 'RAMPAGE!', '#ff8a2a'], [50, 'UNSTOPPABLE!', '#ff4a2a'], [100, 'PURE RAGE!', '#ff5aff'], [200, 'DUCK LEGEND!', '#7affe0']];
export function juiceKill(G, e) {
  const J = G.jc; if (!J || e.prop) return;
  J.n++; J.nt = 2.4; J.pop = 1; if (J.n > J.best) J.best = J.n; sfx.streak(J.n);
  const T = TIERS.find((q) => q[0] === J.n); if (T) { J.tier = T; J.tt = 1.5; sfx.tier(TIERS.indexOf(T)); }
  const ey = e.y - (e.zs || 0);
  flash(G, e.x, ey - 8, e.elite ? 90 : 46, '#ffb060', 0.22);
  if (e.boss) return bossFall(G, e);
  if (e.elite) scorch(G, e.x, e.y, 16);
  if (J.gone.length < (isTouch ? 22 : 44) && S[e.spr] && !e.rift && !e.golden && !e.champ && !e.jg && !e.shadow) { // it flies off the way it was hit, tumbling, and burns up
    const p = G.p, a = Math.hypot(e.kx, e.ky) > 20 ? Math.atan2(e.ky, e.kx) : Math.atan2(e.y - p.y, e.x - p.x), v = rand(60, 120);
    J.gone.push({ s: e.spr, x: e.x, y: ey, h: e.fly || 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vh: rand(70, 120), a: 0, va: (Math.cos(a) < 0 ? -1 : 1) * rand(5, 11), t: 0, sc: e.scale || 1, f: p.x < e.x ? 1 : 0 });
  }
}
function bossFall(G, e) { G.jc.fin = { x: e.x, y: e.y - 30, t: 0, k: 0 }; punch(G, 0.09); }
export function punch(G, k) { if (!calmer.matches && FX.q) G.jc.zoom = Math.max(G.jc.zoom, k); }
export function bossEnter(G) { if (!G.jc) return; punch(G, 0.07); document.body.classList.add('cine'); clearTimeout(bossEnter.t); bossEnter.t = setTimeout(() => document.body.classList.remove('cine'), 2300); }

export function juiceVolley(G) { // brass out of the minigun
  if (!FX.q || G.wpn.kind !== 'gun' || G.p.volleys % 2) return; const p = G.p, s = Math.cos(p.aim) < 0 ? 1 : -1;
  G.spark(p.x - s * 2, p.y - 12, 1, '#e8bc50', 0, 0.5, 2, false, 260, s * rand(24, 60), rand(-85, -55));
}

export function updateJuice(G, dt) {
  const J = G.jc; if (!J) return;
  J.nt -= dt; J.pop = Math.max(0, J.pop - dt * 6); J.tt = Math.max(0, (J.tt || 0) - dt); if (J.nt <= 0) J.n = 0;
  for (let i = J.fl.length - 1; i >= 0; i--) if ((J.fl[i].t -= dt) <= 0) J.fl.splice(i, 1);
  for (let i = J.gone.length - 1; i >= 0; i--) {
    const g = J.gone[i]; g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt; g.h += g.vh * dt; g.vh -= 420 * dt; g.a += g.va * dt;
    if (g.h < 0) { g.h = 0; g.vh *= -0.35; g.vx *= 0.5; g.vy *= 0.5; g.va *= 0.4; }
    if (g.t > 0.55) { G.zHint = 0; G.spark(g.x, g.y - g.h - 6, 5, pick(['#ff8a3a', '#ffcf6a', '#ff5a2a']), 34, 0.45, 2, true, -50); G.zHint = null; J.gone.splice(i, 1); }
  }
  const F = J.fin; if (F) { // the finale: blasts all over it, then one big one and a rain of feathers
    F.t += dt;
    if (F.k < 7 && F.t > F.k * 0.16) { F.k++; const x = F.x + rand(-38, 38), y = F.y + rand(-30, 34); G.zHint = 0; G.burst(x, y, 16, pick(['#ffcf4a', '#ff7a2a', '#ffffff']), 150, 0.6); G.zHint = null; flash(G, x, y, 110, '#ffb04a', 0.3); G.shake = Math.max(G.shake, 7); sfx.boom(); }
    else if (F.k === 7 && F.t > 1.25) { F.k = 8; G.zHint = 0; G.burst(F.x, F.y, 70, '#ffe08a', 260, 1); G.spark(F.x, F.y, 40, '#fff4d0', 170, 1.6, 3, false, 60); G.zHint = null; G.rings.push({ x: F.x, y: F.y + 26, r: 220, c: '#fff0b0', t: 0, z: 0 }); flash(G, F.x, F.y, 340, '#fff0c0', 0.8); F.white = 0.7; G.shake = 14; punch(G, 0.12); sfx.finale(); }
    if (F.white > 0) F.white = Math.max(0, F.white - dt * 2.4);
  }
  if (J.zoom > 0.001) { J.zoom *= Math.exp(-dt * 3.2); canvas().style.transform = `scale(${(1 + J.zoom).toFixed(4)})`; } else if (J.zoom) { J.zoom = 0; canvas().style.transform = ''; }
}

export function drawFallen(G, ctx) {
  if (!G.jc) return;
  for (const g of G.jc.gone) { const s = S[g.s]; if (!s) continue; const hot = g.t < 0.07, k = clamp((g.t - 0.3) / 0.25, 0, 1);
    ctx.save(); ctx.globalAlpha = 1 - k * 0.7; ctx.translate(Math.round(g.x), Math.round(g.y - g.h - s.h * g.sc * 0.4)); ctx.rotate(Math.round(g.a * 5) / 5); const w = s.w * g.sc * (1 - k * 0.3), h = s.h * g.sc * (1 - k * 0.3);
    ctx.drawImage(s[hot ? 'wf' : 'f'][0][g.f], -w / 2, -h / 2, w, h); ctx.restore(); }
}

// Shadows in the shape of whoever throws them. Returns false when the plain ovals should do.
export function drawShadows(G, ctx, list, cx, cy, moving) {
  if (FX.q < 1) return; const p = G.p, t = G.time; ctx.globalAlpha = 0.34;
  for (const e of list) { if (e.boss || e.prop || e.arena || e.champ || e.jg || e.rift || e.shadow) continue; const s = S[e.spr]; if (!s) continue; const fr = Math.floor(t * (e.fly ? 10 : 6) + e.id) % 2 % s.f.length; castSprite(ctx, s.f[fr][p.x < e.x ? 1 : 0], s.w * e.scale, s.h * e.scale, e.x - cx, e.y - (e.zs || 0) - cy, e.fly || 0); }
  if (p.car <= 0 && S.hero) { const s = S.hero; castSprite(ctx, s.f[moving ? Math.floor(p.walk) % 2 % s.f.length : 0][Math.cos(p.aim) < 0 ? 1 : 0], s.w, s.h, p.x - cx, p.y - p.zs - cy, p.hop || 0); }
  ctx.setTransform(1, 0, 0, 1, -cx, -cy); ctx.globalAlpha = 1;
}

// Pale ground (beaches, the art room) needs far less added light or it washes out: 1 on dark dirt, down to 0.2 on sand
export function pale(G) { const th = G.world.th; if (th.pale === undefined) { const n = parseInt(th.ground[0].slice(1, 7), 16), v = (((n >> 16) & 255) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11) / 255; th.pale = clamp(1.35 - v * 2.1, 0.2, 1); } return th.pale; }
const LOOT = { duck: ['#ffd040', 40, 0.6], scale: ['#4affc8', 34, 0.5], chest: ['#ffc040', 46, 0.6], heart: ['#ff6a8a', 34, 0.5] };
const PROP = { guitar: '#aa6eff', cd: '#5ab4ff', relic: '#ffe07a', boxcars: '#ff5a6a', treasure: '#ffd24c', egg: '#ffe0a0' };
// Everything in a run that gives light. ctx is in screen space.
export function lightRun(G, ctx, W, H, cx, cy) {
  if (!FX.q) return; const t = G.time, p = G.p, L = G.L, Wd = G.world, dark = G.mod.dark, z = (x, y) => Wd.hAt(x, y) * LH;
  const amb = dark ? '#120c22' : L.lanes || L.clash || L.arena || L.lair || L.duel ? DAY : pale(G) < 0.75 ? '#a89cae' : Wd.th.amb || '#93828c';
  light.begin(amb, W, H, cx, cy); Wd.lights(t, cx, cy, W, H);
  const py = p.y - p.zs - 10, rg = G.rageOn;
  light.add(p.x, py, (dark ? 190 : 200) + (rg ? Math.sin(t * 23) * 9 : 0), rg ? '#ff8a4a' : '#ffe4c0', dark ? 1 : 0.25 + 0.35 * pale(G)); if (rg) light.add(p.x, py, 85, '#ffb060', 0.8);
  if (p.muzzle > 0) light.add(p.x + Math.cos(p.aim) * 22, py + Math.sin(p.aim) * 22, 74, '#ffd890', 0.9);
  let n = 0; const cap = FX.q > 1 ? 70 : 26;
  for (const b of G.bullets) { if (n++ > cap) break; light.add(b.x, b.y - b.z, 24, b.col || '#ffc060', 0.4); }
  n = 0; for (const b of G.ebullets) { if (n++ > cap) break; light.add(b.x, b.y - (b.z || 0), 36, '#ff7a3a', 0.7); }
  n = 0; for (const k of G.pickups) { const q = LOOT[k.k] || (k.k === 'ing' && [RARITY[INGREDIENTS[k.id].rar].color, 30, 0.45]); if (q && n++ < cap) light.add(k.x, k.y - z(k.x, k.y) - 4, q[1], q[0], q[2]); }
  for (const o of G.props) { const c = PROP[o.k]; if (c) light.add(o.x, o.y - z(o.x, o.y) - 10, 62, c, 0.6 + Math.sin(t * 3) * 0.08); }
  for (const r of Wd.rooms) if (r.a < 0.98) light.add((r.x + r.w / 2) * 16, (r.y + r.h / 2) * 16 - 6, r.w * 13, '#ffd8a0', (1 - r.a) * 0.75);
  for (const e of G.enemies) {
    if (e.boss) { light.add(e.x, e.y - 40, 190, '#ffe0d0', 0.2 + 0.5 * pale(G)); if (e.warn) { const [mx, my] = muzzle(e); light.add(mx, my, 150, '#ff6a4a', 0.8); } }
    else if (e.burnT > 0) light.add(e.x, e.y - (e.zs || 0) - 6, 38, '#ff8a3a', 0.6); else if (e.elite || e.champ || e.golden) light.add(e.x, e.y - (e.zs || 0) - 8, 54, e.golden ? '#ffd23a' : '#ffd8b0', 0.55); else if (e.wind > 0) light.add(e.x, e.y - (e.zs || 0), 48, '#ff7a5a', 0.7); else if (e.rift) light.add(e.x, e.y - 14, 90, '#b060ff', 0.8); else if (!e.prop) light.add(e.x, e.y - (e.zs || 0) - 8, 30, '#ffd8c0', 0.42); // enough to see every foe coming
  }
  for (const m of G.meteors) light.add(m.x, m.y - z(m.x, m.y), m.r * 2.6, m.c || '#ff5a3a', 0.8);
  for (const s of G.shots) light.add(s.x, s.y - p.zs, 60, s.col || '#ffe0a0', 0.7);
  for (const b of G.bolts) for (const q of b.pts) light.add(q[0], q[1] - p.zs, 60, b.c || '#ffffff', 0.7);
  for (const g of G.gad) light.add(g.x, g.y - z(g.x, g.y) - 6, 44, g.col || '#ffd890', 0.5);
  if (G.ultFx) light.add(p.x, py, 240, '#fff0d0', 0.6);
  for (const f of G.jc.fl) light.add(f.x, f.y, f.r, f.c, f.t / f.m);
  light.end(ctx);
}
// Coloured glow in the air round the hottest things (added on top, in world space)
export function drawHalos(G, ctx) {
  if (FX.q < 2) return; const p = G.p; ctx.globalCompositeOperation = 'lighter';
  for (const f of G.jc.fl) drawGlow(ctx, f.x, f.y, f.r * 0.6, f.c, 0.34 * f.t / f.m);
  let n = 0; for (const b of G.ebullets) { if (n++ > 50) break; drawGlow(ctx, b.x, b.y - (b.z || 0), 13, '#ff6a2a', 0.6); }
  n = 0; for (const P of G.particles) { if (P.life <= 0 || !P.add || P.size < 3) continue; if (n++ > 90) break; drawGlow(ctx, P.x, P.y - P.z, P.size * 2.6, P.color, 0.4 * P.life / P.max); }
  if (p.muzzle > 0) drawGlow(ctx, p.x + Math.cos(p.aim) * 24, p.y - p.zs - 11 + Math.sin(p.aim) * 24, 16, '#ffc860', 0.7);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// What hangs in the air: embers over hell, mist and fireflies over the swamp. Worked out from the clock, so there is nothing to store.
const HOT = ['#ffcf6a', '#ff8a3a', '#ff5a2a'];
export function drawAir(G, ctx, W, H, cx, cy) {
  if (FX.q < 1 || G.L.lair || G.L.arena || G.L.clash || G.L.lanes) return; const t = G.time, th = G.world.th, wet = th.brick && (parseInt(th.ground[0].slice(3, 5), 16) >= parseInt(th.ground[0].slice(1, 3), 16));
  const m = (v, n) => ((v % n) + n) % n, at = (i, vx, vy, z) => [m(i * 97.31 + ((i * i * 13.7) % 211) + vx * t - cx * z, W + 40) - 20, m(i * 53.17 + ((i * i * 7.3) % 157) + vy * t - cy * z, H + 40) - 20];
  if (FX.q > 1) for (let i = 0; i < 7; i++) { const [x, y] = [m(i * 173 + t * (5 + i) - cx * 1.1, W + 320) - 160, m(i * 119 - cy * 1.1, H + 200) - 100]; drawGlow(ctx, x, y, 120 + (i % 3) * 30, wet ? '#a8c8b0' : '#c88a70', 0.07); }
  ctx.globalCompositeOperation = 'lighter';
  if (wet) for (let i = 0; i < 26; i++) { const [x, y] = at(i, 3, -4, 1), k = Math.sin(t * 2 + i * 1.7); if (k <= 0) continue; const X = x + Math.sin(t * 0.9 + i) * 14, Y = y + Math.cos(t * 1.1 + i * 2) * 9; drawGlow(ctx, X, Y, 7, '#c8ff6a', k * 0.5); ctx.globalAlpha = k; ctx.fillStyle = '#f0ffb0'; ctx.fillRect(X | 0, Y | 0, 1, 1); }
  else for (let i = 0; i < 42; i++) { const near = i % 6 === 0, [x, y] = at(i, 6, -(14 + (i % 5) * 7) * (near ? 1.8 : 1), near ? 1.35 : 1), X = x + Math.sin(t * 2 + i) * 5, k = 0.55 + Math.sin(t * 6 + i * 2) * 0.4, c = HOT[i % 3]; if (near) drawGlow(ctx, X, y, 6, c, k * 0.5); ctx.globalAlpha = k; ctx.fillStyle = c; ctx.fillRect(X | 0, y | 0, near ? 2 : 1, near ? 2 : 1); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
export function drawStreak(G, ctx, W, H) {
  const J = G.jc; if (!J) return; const F = J.fin;
  if (F && F.white > 0) { ctx.fillStyle = `rgba(255,248,224,${(F.white * (calmer.matches ? 0.25 : 0.75)).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
  if (G.cut || J.n < 5) return;
  const c = [...TIERS].reverse().find((q) => J.n >= q[0]), col = c ? c[2] : '#ffffff', s = 1 + J.pop * 0.28, x = W - 34, y = isTouch ? 124 : 140; // under the minimap: the left side belongs to the toasts
  ctx.save(); ctx.textAlign = 'center'; ctx.globalAlpha = clamp(J.nt * 2, 0, 1); ctx.translate(x, y); ctx.rotate(0.07); ctx.scale(s, s); ctx.lineJoin = 'round';
  ctx.font = '20px Bungee, sans-serif'; ctx.strokeStyle = '#1a0508'; ctx.lineWidth = 5; ctx.strokeText(J.n, 0, 0); ctx.fillStyle = col; ctx.fillText(J.n, 0, 0);
  ctx.font = '7px Bungee, sans-serif'; ctx.lineWidth = 3; ctx.strokeText('STREAK', 0, 9); ctx.fillStyle = '#ffffff'; ctx.fillText('STREAK', 0, 9);
  ctx.fillStyle = '#1a0508'; ctx.fillRect(-19, 13, 38, 4); ctx.fillStyle = col; ctx.fillRect(-18, 14, 36 * clamp(J.nt / 2.4, 0, 1), 2); ctx.restore();
  if (J.tt > 0 && J.tier) { const k = 1.5 - J.tt, z = k < 0.12 ? 2 - k * 8 : 1; ctx.save(); ctx.globalAlpha = Math.min(1, J.tt * 3); ctx.textAlign = 'right'; ctx.translate(x - 28, y + 2); ctx.rotate(0.07); ctx.scale(z, z); ctx.font = '12px Bungee, sans-serif'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a0508'; ctx.lineWidth = 4; ctx.strokeText(J.tier[1], 0, 0); ctx.fillStyle = J.tier[2]; ctx.fillText(J.tier[1], 0, 0); ctx.restore(); }
}

