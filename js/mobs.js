// Foe traits: new kinds of mob that ride on any hero's foe art, each with its own tint, icon and trick.
// rollTrait picks one for a fresh spawn; game.js calls traitUpdate each frame, traitHit on a hit, traitKill on a death.
import { TAU, rand, clamp } from './util.js';
import { S, tint } from './sprites.js';
import { text as itext } from './icons.js';
import * as UI from './ui.js';
import { TS } from './world.js';

// hp/spd/xp multipliers, w = weight, no = enemy types it skips
export const TRAITS = {
  splitter: { name: 'Splitter', icon: '💧', tip: 'splits in two when it falls', tint: '#4ad0ff', a: 0.38, hp: 1.3, spd: 1, xp: 1.6, w: 3, no: ['brute', 'whelp', 'whelp_frost', 'whelp_gold'] },
  fuse: { name: 'Fuse', icon: '💣', tip: 'blows up after it falls, so step out of the ring', tint: '#ff8a2a', a: 0.38, hp: 0.9, spd: 1.15, xp: 1.5, w: 3, no: [] },
  mender: { name: 'Mender', icon: '💚', tip: 'heals foes near it, so take it out first', tint: '#6aff8a', a: 0.32, hp: 1.2, spd: 0.9, xp: 2.5, w: 2, no: ['brute'] },
  blinker: { name: 'Blinker', icon: '🌀', tip: 'blinks at you after a shimmer', tint: '#b05aff', a: 0.38, hp: 0.9, spd: 1, xp: 2, w: 2, no: ['whelp', 'whelp_frost', 'whelp_gold'] },
  warded: { name: 'Warded', icon: '🛡️', tip: 'its shield blocks the first 3 hits', tint: '#ffe14a', a: 0.32, hp: 1, spd: 0.95, xp: 2.2, w: 2, no: [] },
};
const seen = new Set(); // first sighting of each trait this session gets a toast

export function rollTrait(G, e, boost = 1) {
  if (e.boss || e.raid || G.L.golden) return null;
  if (G.levelIdx === 0 && G.t < 20) return null; // a calm start
  const ch = Math.min(0.24, (0.05 + 0.014 * G.levelIdx + 0.012 * (G.heat || 0)) * boost);
  if (Math.random() > ch) return null;
  const opts = Object.entries(TRAITS).filter(([, v]) => !v.no.includes(e.type));
  let r = Math.random() * opts.reduce((a, o) => a + o[1].w, 0);
  for (const [k, v] of opts) if ((r -= v.w) <= 0) { applyTrait(G, e, k); return k; }
  return null;
}

export function applyTrait(G, e, k) {
  const T = TRAITS[k], ts = e.spr + '#' + k;
  if (!S[ts]) tint(e.spr, ts, T.tint, T.a);
  Object.assign(e, { trait: k, spr: ts, bar: T.tint, hp: e.hp * T.hp, maxHp: e.maxHp * T.hp, spd: e.spd * T.spd, xp: e.xp * T.xp });
  if (k === 'warded') e.ward = 3;
  if (k === 'mender') e.mt = rand(1, 2.5);
  if (k === 'blinker') { e.bt = rand(2, 3.5); e.bw = 0; }
  if (!seen.has(k)) { seen.add(k); UI.toast(`${T.icon} NEW FOE: ${T.name}, ${T.tip}`); }
}

// menders hang back; called with the move direction, returns it (maybe flipped)
export const traitSteer = (e, d) => e.trait === 'mender' && d < 110;

export function traitUpdate(G, e, dt, d) {
  if (e.trait === 'mender') {
    if ((e.mt -= dt) > 0) return;
    e.mt = 3;
    let n = 0;
    G.near(e.x, e.y, 100, (o) => { if (o === e || o.dead || o.boss || o.hp >= o.maxHp || Math.hypot(o.x - e.x, o.y - e.y) > 100) return; o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.15); n++; G.spark(o.x, o.y - o.hy, 2, '#6aff8a', 20, 0.5, 2, true, -40); });
    G.ring(e.x, e.y, 100, '#6aff8a');
    if (n) G.text(e.x, e.y - e.hy - 14, 0, '#6aff8a', false, `+${n} healed`);
  } else if (e.trait === 'blinker') {
    if (e.bw > 0) {
      if ((e.bw -= dt) > 0) return;
      const p = G.p, a = Math.atan2(p.y - e.y, p.x - e.x), step = clamp(d - 36, 0, 95), x = e.x + Math.cos(a) * step, y = e.y + Math.sin(a) * step;
      if (G.world.solid(Math.floor(x / TS), Math.floor(y / TS))) return;
      G.burst(e.x, e.y - 6, 6, '#b05aff', 60, 0.35); e.x = x; e.y = y; G.burst(x, y - 6, 6, '#e0b0ff', 60, 0.35);
      e.hitCd = Math.max(e.hitCd, 0.25); // a beat before it bites
    } else if ((e.bt -= dt) <= 0 && d > 70 && d < 240 && !(e.stag > G.time)) { e.bw = 0.45; e.bt = rand(3.5, 5); }
  }
}

// true = the hit was blocked by a ward
export function traitHit(G, e, o) {
  if (!(e.ward > 0) || o.raw || G.infinite) return false;
  if ((e.wardCd || 0) < G.time) { // one pip per hit, so a spray of pellets only costs one
    e.ward--; e.wardCd = G.time + 0.12;
    G.text(e.x, e.y - e.hy - 10, 0, '#ffe14a', false, e.ward ? 'BLOCK' : 'SHIELD BROKEN!');
    G.spark(e.x, e.y - e.hy, 4, '#ffe14a', 50, 0.3, 2, true);
  }
  return true;
}

export function traitKill(G, e) {
  if (e.trait === 'fuse') G.meteor(e.x, e.y, e.dmg * 1.3, 0.9, 40, '#ff8a2a');
  else if (e.trait === 'splitter' && !e.mini) {
    for (const s of [-1, 1]) {
      const m = G.spawnEnemy(e.type, e.x + s * 8, e.y);
      Object.assign(m, { mini: true, spr: e.spr, bar: e.bar, hp: e.maxHp * 0.3, maxHp: e.maxHp * 0.3, scale: m.scale * 0.7, r: m.r * 0.75, xp: e.xp * 0.25, kx: s * 90, ky: rand(-30, 30), hitCd: 0.4 });
      m.hy = S[m.spr].h * m.scale * 0.45 + m.fly;
    }
  }
}

// icon over the head, shield bubble, blink shimmer
export function drawTrait(G, ctx, e, y, top) {
  const T = TRAITS[e.trait], t = G.time;
  if (e.ward > 0) {
    ctx.globalAlpha = 0.28 + Math.sin(t * 5) * 0.06; ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(e.x, y - e.fly - e.hy * 0.9, e.r + 6, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe14a'; for (let i = 0; i < e.ward; i++) ctx.fillRect(e.x - 5 + i * 4, top - 9, 2, 2);
  }
  if (e.bw > 0) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#e0b0ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x, y - e.hy, e.r + 4 + e.bw * 16, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  if (!e.mini) { ctx.fillStyle = T.tint; ctx.font = 'bold 6px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, T.icon, e.x + e.r + 3, top + 4); }
}
