// Lane Siege jungle: neutral camps in the rock between the lanes (spots in World.buildLanes, world.camps).
// Each side has an Ember Toad (🔥 Ember buff), a Mossback (💚 Bloom buff) and a Bramble Boar pack (XP); the river has
// two Zip Beetles (⚡ Zip buff, they run away) and two epic pits: Old Stonebark (🐢, wakes at 1:30: your duck knights
// hit harder and tank more for a while, and you get a shield) and the Thunder Gobbler (⛈️, wakes at 3:00: Big Bill,
// a giant duck knight, marches your best lane and smashes towers). Camps sleep until hit, leash home if pulled away,
// and come back after a while. Their moves are telegraphed: red rings (zones) land after a beat, red lines are charges.
// Buffs are the hero's own stat bumps: on() when gained, off() when they run out (J.buff holds when each ends).
// Hooks: lanes.js setupLanes/updateLanes/draw*, game.js updateEnemies (updateJungler), hurt (jungleTake), kill (jungleDown),
// drawEnemy (drawJungler), target picks (jgIdle).
import { TAU, rand, clamp } from './util.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';

// hp: × your damage per second when it wakes. n: how many. re: seconds to come back. at: first wake (match time).
// dmg: its hits as a share of your max HP. spd: × your speed. leash: px from its spot before it gives up.
export const CAMPS = {
  ember: { name: 'Ember Toad', icon: '🐸', buff: 'ember', hp: 11, n: 1, re: 70, at: 15, r: 11, hy: 14, dmg: 0.06, spd: 0.55, xp: 60 },
  bloom: { name: 'Mossback', icon: '🌿', buff: 'bloom', hp: 13, n: 1, re: 70, at: 15, r: 12, hy: 20, dmg: 0.07, spd: 0.4, xp: 60 },
  boars: { name: 'Bramble Boars', icon: '🐗', n: 3, hp: 2.6, re: 45, at: 15, r: 7, hy: 8, dmg: 0.035, spd: 0.6, xp: 30 },
  zip: { name: 'Zip Beetle', icon: '🐞', buff: 'zip', n: 1, hp: 4, re: 60, at: 40, r: 6, hy: 6, dmg: 0, spd: 0.85, xp: 40 },
  stone: { name: 'Old Stonebark', icon: '🐢', epic: true, n: 1, hp: 30, re: 150, at: 90, r: 22, hy: 30, dmg: 0.09, spd: 0.3, xp: 220 },
  storm: { name: 'Thunder Gobbler', icon: '⛈️', epic: true, n: 1, hp: 30, re: 150, at: 180, r: 18, hy: 34, dmg: 0.08, spd: 0.5, xp: 220 },
};
export const BUFFS = {
  ember: { icon: '🔥', name: 'Ember', desc: '+25% damage, hits burn', dur: 60, col: '#ff7a3a', on: (p) => { p.dmgMul *= 1.25; p.burn += 8; }, off: (p) => { p.dmgMul /= 1.25; p.burn -= 8; } },
  bloom: { icon: '💚', name: 'Bloom', desc: 'Skills recharge faster, you heal', dur: 60, col: '#5aff7a', on: (p) => { p.dashCd *= 0.7; p.specMul *= 0.7; }, off: (p) => { p.dashCd /= 0.7; p.specMul /= 0.7; } },
  zip: { icon: '⚡', name: 'Zip', desc: '+25% speed, rage builds faster', dur: 45, col: '#ffe04a', on: (p) => { p.speed *= 1.25; p.rageGain *= 1.5; }, off: (p) => { p.speed /= 1.25; p.rageGain /= 1.5; } },
};
export const BLESS = 75; // seconds of Stonebark's blessing on your duck knights

const dps = (G) => { const p = G.p; return p.baseDmg * p.dmgMul * p.fireRate * Math.max(1, p.projectiles); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU); c.fill(); };
const bar = (ctx, x, y, w, f, col) => { R(ctx, x - w / 2 - 1, y - 1, w + 2, 4, '#000'); R(ctx, x - w / 2, y, w * clamp(f, 0, 1), 2, col); };
const mmss = (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
const hit = (G, f) => G.p.maxHp * f * (1 + 0.03 * G.lanes.wave);

export function setupJungle(G) {
  const S = G.lanes;
  S.jungle = { now: 0, buff: { ember: 0, bloom: 0, zip: 0 }, bless: 0, zones: [], warned: {}, bill: 0,
    camps: (G.world.camps || []).map((c) => ({ ...c, alive: false, t: CAMPS[c.k].at, mobs: [], n: 0 })) };
}

// ───────── camps and buffs ─────────
export function updateJungle(G, dt) {
  const J = G.lanes.jungle; if (!J) return;
  J.now += dt;
  for (const c of J.camps) {
    if (c.alive) continue;
    c.t -= dt;
    const D = CAMPS[c.k];
    if (D.epic && c.t <= 15 && c.t > 0 && !J.warned[c.k + c.n]) { J.warned[c.k + c.n] = true; UI.toast(`${D.icon} ${D.name} wakes in 15s`); }
    if (c.t <= 0) spawnCamp(G, c);
  }
  const p = G.p;
  for (const k in J.buff) if (J.buff[k] && J.now >= J.buff[k]) { BUFFS[k].off(p); J.buff[k] = 0; UI.toast(`${BUFFS[k].icon} ${BUFFS[k].name} wore off`); }
  if (J.buff.bloom && p.hp < p.maxHp) G.heal(p.maxHp * 0.012 * dt, true);
  // telegraphed zones: they land when their timer runs out
  for (let i = J.zones.length - 1; i >= 0; i--) {
    const z = J.zones[i]; z.t -= dt;
    if (z.t > 0) continue;
    J.zones.splice(i, 1);
    G.ring(z.x, z.y, z.r, z.col); G.burst(z.x, z.y - 4, z.big ? 18 : 8, z.col, 120, 0.45);
    if (z.bolt) { G.spark(z.x, z.y - 60, 10, '#fff7a0', 40, 0.3, 2, true, 400); sfx.hit(); } else if (z.big) sfx.boom();
    if (Math.hypot(p.x - z.x, (p.y - z.y) * 1.3) < z.r + p.r) G.damagePlayer(z.dmg);
    if (z.done) z.done();
  }
}
function spawnCamp(G, c) {
  const D = CAMPS[c.k], J = G.lanes.jungle, base = dps(G) * (1 + 0.15 * c.n);
  c.alive = true; c.mobs = [];
  for (let i = 0; i < D.n; i++) {
    const a = (i / D.n) * TAU, ox = D.n > 1 ? Math.cos(a) * 16 : 0, oy = D.n > 1 ? Math.sin(a) * 12 : 0;
    const e = G.spawnEnemy('brute', c.x + ox, c.y + oy), hp = base * D.hp;
    Object.assign(e, { jg: c.k, camp: c, hx: c.x + ox, hy0: c.y + oy, hp, maxHp: hp, lastHp: hp, r: D.r, hy: D.hy, xp: D.xp, dmg: 0, spd: G.p.speed * D.spd, lunge: 0, shoot: 0, poise: D.epic ? 0 : 0.3,
      scaleDrop: D.epic ? 3 : 0, ducks: 0, st: 0, mv: 'idle', cool: rand(1, 2), ag: 0, ret: false, face: c.x > G.p.x ? -1 : 1, hop: 0, fly: 0 });
    c.mobs.push(e);
  }
  c.n++;
  if (D.epic) { UI.banner(`${D.icon} ${D.name.toUpperCase()} AWAKE`, c.k === 'stone' ? 'Beat it: your duck knights get tougher' : 'Beat it: Big Bill marches for you', 3000, 'dragon'); sfx.roar(); }
  else if (c.n === 1 && c.side === 'mine' && c.k === 'ember' && !J.toldJungle) { J.toldJungle = true; UI.toast('🌳 The jungle is awake: beat a camp for a buff'); }
}
// a camp mob died (from game.js kill)
export function jungleDown(G, e) {
  const S = G.lanes, J = S.jungle, c = e.camp, D = CAMPS[c.k];
  G.dropXp(e.x, e.y, e.xp);
  G.burst(e.x, e.y - e.hy * 0.5, D.epic ? 50 : 16, D.epic ? '#c89aff' : '#9aff8a', D.epic ? 180 : 110, 0.7);
  if (c.mobs.some((q) => !q.dead)) return;
  c.alive = false; c.t = D.re;
  if (D.buff) {
    const B = BUFFS[D.buff];
    if (!J.buff[D.buff]) B.on(G.p);
    J.buff[D.buff] = J.now + B.dur;
    UI.banner(`${B.icon} ${B.name.toUpperCase()}`, `${B.desc} · ${B.dur}s`, 2200, 'win'); sfx.heart();
    G.ring(G.p.x, G.p.y, 36, B.col);
  } else if (c.k === 'boars') { G.pickups.push({ k: 'heart', x: e.x, y: e.y, v: 20, mag: true, t: 0 }); UI.toast('🐗 Boar pack cleared'); }
  else if (c.k === 'stone') {
    J.bless = J.now + BLESS; G.shieldHp = G.p.maxHp * 0.5; G.shieldT = G.time + 20;
    for (const a of S.allies) { a.max *= 1.6; a.hp = a.max; }
    G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: true, t: 0 });
    UI.banner('🐢 STONEBARK\'S BLESSING', `Duck knights hit harder and tank more · ${BLESS}s`, 3000, 'win'); sfx.roar(); G.shake = Math.max(G.shake, 8);
  } else if (c.k === 'storm') {
    spawnBill(G);
    G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: true, t: 0 });
    G.shake = Math.max(G.shake, 8); sfx.roar();
  }
}
// Big Bill: a giant duck knight. Walks the lane with the fewest of their towers left, towers shoot him last.
function spawnBill(G) {
  const S = G.lanes, J = S.jungle;
  const left = (k) => S.foe.filter((e) => e.lane === k && !e.dead).length;
  const ln = ['top', 'mid', 'bot'].filter((k) => left(k) > 0).sort((a, b) => left(a) - left(b))[0] || 'mid';
  const P = S.paths[ln], hp = (60 + S.wave * 8) * 14;
  S.allies.push({ x: P[1][0], y: P[1][1], r: 10, hp, max: hp, cd: 0, wp: 1, lane: ln, flash: 0, sw: 0, ally: true, big: true });
  J.bill++;
  UI.banner('⛈️ BIG BILL MARCHES', `A giant duck knight pushes the ${ln} lane`, 3000, 'win');
}
// gate on damage dealt to camp mobs: any hit wakes the whole camp; Stonebark in its shell takes a fifth
export function jungleTake(G, e, d) {
  for (const o of e.camp.mobs) if (!o.dead) o.ag = Math.max(o.ag, 5);
  if (e.jg === 'stone' && e.mv === 'shell') { if (G.time - (e.shT || -9) > 0.8) { e.shT = G.time; G.text(e.x, e.y - e.hy - 10, 0, '#c8c0a0', false, '🛡️ SHELL'); } return d * 0.2; }
  return d;
}
// idle camps aren't auto-aimed at unless you're right next to them, so walking a lane doesn't pull the jungle
export const jgIdle = (G, e) => e.jg && !(e.ag > 0) && Math.hypot(e.x - G.p.x, e.y - G.p.y) > 100;

// ───────── camp mobs ─────────
export function updateJungler(G, e, dt) {
  const J = G.lanes.jungle, D = CAMPS[e.jg], p = G.p, W = G.world;
  e.st += dt; e.cool -= dt; e.hitCd -= dt; e.kx *= 0.85; e.ky *= 0.85;
  const dp = dist(p, e), dh = Math.hypot(e.x - e.hx, e.y - e.hy0);
  if (e.mv === 'idle' && dp < 40 && D.dmg) e.ag = 5; // bump into a camp and it wakes
  if (e.ag > 0) e.ag -= dt * (dp < 180 ? 0.15 : 1);
  if (dh > (D.epic ? 300 : 230) && !e.ret) { e.ret = true; e.ag = 0; e.mv = 'idle'; } // pulled too far: back home, healed
  if (e.ret) {
    const v = p.speed * 1.2, dx = e.hx - e.x, dy = e.hy0 - e.y, d = Math.hypot(dx, dy) || 1;
    e.x += (dx / d) * v * dt; e.y += (dy / d) * v * dt; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.4 * dt); e.face = dx < 0 ? -1 : 1;
    if (d < 8) { e.ret = false; e.hp = e.maxHp; }
    W.collide(e); return;
  }
  if (e.jg === 'zip') { // runs from you, zig-zagging, and never fights back
    if (dp < 150 || e.ag > 0) {
      const a = Math.atan2(e.y - p.y, e.x - p.x) + Math.sin(e.st * 6) * 0.9, v = p.speed * D.spd;
      let ux = Math.cos(a), uy = Math.sin(a);
      if (dh > 120) { const ha = Math.atan2(e.hy0 - e.y, e.hx - e.x); ux = ux * 0.4 + Math.cos(ha) * 0.6; uy = uy * 0.4 + Math.sin(ha) * 0.6; }
      e.x += (ux * v + e.kx) * dt; e.y += (uy * v + e.ky) * dt; e.face = ux < 0 ? -1 : 1; e.mv = 'run';
      if (Math.random() < dt * 8) G.spark(e.x, e.y - 4, 1, '#fff07a', 30, 0.3, 2, true);
    } else e.mv = 'idle';
    W.collide(e); return;
  }
  if (!(e.ag > 0)) { // asleep: drift back to its spot
    if (dh > 4) { const dx = e.hx - e.x, dy = e.hy0 - e.y; e.x += (dx / dh) * e.spd * dt; e.y += (dy / dh) * e.spd * dt; }
    e.mv = 'idle'; W.collide(e); return;
  }
  if (e.mv === 'idle' || e.mv === 'walk') {
    e.mv = 'walk';
    const dx = p.x - e.x, dy = p.y - e.y, d = dp || 1;
    if (d > e.r + p.r + 4) { e.x += ((dx / d) * e.spd + e.kx) * dt; e.y += ((dy / d) * e.spd + e.ky) * dt; }
    e.face = dx < 0 ? -1 : 1;
    if (e.cool <= 0) pickMove(G, e, D, dp);
  } else if (e.mv === 'hop') { // Ember Toad: leaps onto the red ring
    const k = clamp(e.st / 0.75, 0, 1);
    if (e.st > 0.4) { const f = clamp((e.st - 0.4) / 0.35, 0, 1); e.x = e.ox + (e.tx - e.ox) * f; e.y = e.oy + (e.ty - e.oy) * f; e.hop = Math.sin(Math.PI * f) * 26; } else e.hop = 0;
    if (k >= 1) { e.hop = 0; e.mv = 'walk'; e.cool = rand(1.6, 2.4); }
  } else if (e.mv === 'charge') { // Boars and the Gobbler: red line, then a rush
    const T = e.jg === 'storm' ? 0.8 : 0.55;
    if (e.st < T) e.la = e.st < T * 0.75 ? Math.atan2(p.y - e.y, p.x - e.x) : e.la;
    else if (e.st < T + 0.4) {
      const v = e.jg === 'storm' ? 330 : 250; e.x += Math.cos(e.la) * v * dt; e.y += Math.sin(e.la) * v * dt;
      if (dp < e.r + p.r + 4 && !e.hitDash) { e.hitDash = true; G.damagePlayer(hit(G, D.dmg * 1.6)); }
    } else { e.mv = 'walk'; e.cool = rand(1.8, 2.8); e.hitDash = false; }
  } else if (e.mv === 'spit' || e.mv === 'fan') { // fireballs at you after a wind-up
    if (e.st > 0.45 && !e.fired) {
      e.fired = true; const a = Math.atan2(p.y - e.y, p.x - e.x), n = e.mv === 'fan' ? 2 : 0;
      for (let k = -n; k <= n; k++) G.fireball(e.x, e.y - e.hy * 0.6, a + k * 0.24, e.mv === 'fan' ? 150 : 130, hit(G, D.dmg * 0.8), 0, 2.4);
      sfx.boom();
    }
    if (e.st > 0.8) { e.mv = 'walk'; e.cool = rand(1.4, 2.2); e.fired = false; }
  } else if (e.mv === 'shell') { // Stonebark hides: hits do a fifth, and it heals a little
    e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.01 * dt);
    if (e.st > 2.6) { e.mv = 'walk'; e.cool = rand(1, 1.6); }
  } else if (e.mv === 'wait') { if (e.st > e.wt) { e.mv = 'walk'; e.cool = rand(1.6, 2.6); } }
  if (!e.hop) W.collide(e);
  if (dp < e.r + p.r + 2 && e.hitCd <= 0 && e.mv !== 'charge' && e.mv !== 'shell' && !e.hop) { G.damagePlayer(hit(G, D.dmg)); e.hitCd = 0.9; }
}
function zone(G, x, y, r, t, dmg, col, o = {}) { G.lanes.jungle.zones.push({ x, y, r, t, T: t, dmg, col, ...o }); }
function pickMove(G, e, D, dp) {
  const p = G.p; e.st = 0;
  switch (e.jg) {
    case 'ember':
      if (dp < 150 && Math.random() < 0.6) { e.mv = 'hop'; e.ox = e.x; e.oy = e.y; e.tx = p.x; e.ty = p.y; zone(G, p.x, p.y, 34, 0.75, hit(G, D.dmg * 2), '#ff7a3a'); }
      else e.mv = 'spit';
      break;
    case 'bloom':
      if (dp < 80) { e.mv = 'wait'; e.wt = 1; zone(G, e.x, e.y, 58, 1, hit(G, D.dmg * 2.2), '#7aff6a', { big: true }); }
      else { e.mv = 'wait'; e.wt = 1.1; for (let k = 0; k < 3; k++) zone(G, p.x + rand(-40, 40), p.y + rand(-30, 30), 22, 0.9 + k * 0.15, hit(G, D.dmg * 1.3), '#7aff6a'); }
      break;
    case 'boars': e.mv = dp < 170 ? 'charge' : 'walk'; e.cool = e.mv === 'walk' ? 0.6 : 0; break;
    case 'stone': {
      const r = Math.random();
      if (e.hp < e.maxHp * 0.85 && r < 0.3 && !(e.shellN > 3)) { e.mv = 'shell'; e.shellN = (e.shellN || 0) + 1; UI.toast('🐢 Stonebark hides in its shell. Wait it out!'); }
      else if (dp < 90 && r < 0.75) { e.mv = 'wait'; e.wt = 1.1; zone(G, e.x, e.y, 76, 1.1, hit(G, D.dmg * 2), '#c8a05a', { big: true }); }
      else { e.mv = 'wait'; e.wt = 1.2; for (let k = 0; k < 4; k++) zone(G, p.x + rand(-55, 55), p.y + rand(-40, 40), 26, 1 + k * 0.12, hit(G, D.dmg * 1.4), '#c8a05a'); }
      break;
    }
    case 'storm': {
      const r = Math.random();
      if (r < 0.4) { e.mv = 'wait'; e.wt = 1.2; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + rand(0.6); zone(G, p.x + (k ? Math.cos(a) * 46 : 0), p.y + (k ? Math.sin(a) * 34 : 0), 22, 0.85 + k * 0.08, hit(G, D.dmg * 1.5), '#fff07a', { bolt: true }); } }
      else if (r < 0.7 && dp < 220) e.mv = 'charge';
      else e.mv = 'fan';
      break;
    }
  }
}

// ───────── drawing ─────────
// the camp spots: a sleeping camp shows its icon and when it comes back
export function drawJungleGround(G, ctx, t) {
  const J = G.lanes.jungle; if (!J) return;
  for (const z of J.zones) { // telegraphs: the ring fills in as the hit comes
    const f = 1 - z.t / z.T;
    ctx.globalAlpha = 0.2 + f * 0.25; E(ctx, z.x, z.y, z.r * f, z.r * 0.75 * f, z.col);
    ctx.globalAlpha = 0.85; ctx.strokeStyle = z.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * 0.75, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    if (z.bolt) { ctx.globalAlpha = 0.25 + f * 0.5; R(ctx, z.x - 1, z.y - 80, 2, 80, '#fff7a0'); ctx.globalAlpha = 1; }
  }
  ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center';
  for (const c of J.camps) {
    if (c.alive) continue;
    const D = CAMPS[c.k];
    if (Math.hypot(c.x - G.cam.x, c.y - G.cam.y) > 520) continue;
    ctx.globalAlpha = 0.55 + Math.sin(t * 2 + c.x) * 0.1;
    ctx.fillStyle = '#000'; itext(ctx, D.icon, c.x + 1, c.y - 3); ctx.fillStyle = '#fff'; itext(ctx, D.icon, c.x, c.y - 4);
    ctx.fillStyle = '#000'; itext(ctx, mmss(c.t), c.x + 1, c.y + 9); ctx.fillStyle = D.epic ? '#d8b0ff' : '#cfe8c0'; itext(ctx, mmss(c.t), c.x, c.y + 8);
    ctx.globalAlpha = 1;
  }
}
export function drawJungler(G, ctx, e, t) {
  const D = CAMPS[e.jg], fl = e.flash > 0, x = Math.round(e.x), y = Math.round(e.y - (e.hop || 0)), f = e.face || 1;
  E(ctx, e.x, e.y + 1, e.r + 2, (e.r + 2) * 0.4, '#00000066');
  if (e.mv === 'charge' && e.st < (e.jg === 'storm' ? 0.8 : 0.55)) { ctx.globalAlpha = 0.3 + 0.4 * e.st; ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = e.r; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.la) * 130, e.y + Math.sin(e.la) * 130); ctx.stroke(); ctx.globalAlpha = 1; }
  const W = (c) => (fl ? '#ffffff' : c);
  const b = Math.sin(t * (e.mv === 'idle' ? 2 : 8) + e.id) * (e.mv === 'idle' ? 0.6 : 1.2);
  switch (e.jg) {
    case 'ember': { // a squat lava toad: dark crust, glowing cracks, an ember on its back
      const by = y - 2 + b;
      E(ctx, x, by - 6, 11, 8, W('#7a2a18')); E(ctx, x - 2, by - 9, 8, 4, W('#a8442a'));
      R(ctx, x - 6, by - 6, 4, 1, '#ffb03a'); R(ctx, x + 2, by - 4, 5, 1, '#ffb03a'); R(ctx, x - 1, by - 10, 1, 3, '#ffb03a');
      E(ctx, x + f * 6, by - 12, 3, 3, W('#a8442a')); E(ctx, x + f * 1, by - 13, 3, 3, W('#a8442a'));
      R(ctx, x + f * 6 - 1, by - 13, 2, 2, '#ffe07a'); R(ctx, x + f * 1 - 1, by - 14, 2, 2, '#ffe07a');
      R(ctx, x + f * 4 - 3, by - 6, 7, 1, '#3a1008'); // mouth
      R(ctx, x - 10, by, 5, 2, W('#5a1a10')); R(ctx, x + 5, by, 5, 2, W('#5a1a10'));
      ctx.globalCompositeOperation = 'lighter'; E(ctx, x - 1, by - 15 - Math.abs(b), 3, 3, '#ff8a2a88'); E(ctx, x - 1, by - 15 - Math.abs(b), 1.5, 1.5, '#ffe0a0'); ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'bloom': { // a mossy boulder that walks: grey stone, green moss cap, a mushroom, glowing eyes
      const by = y + b * 0.5;
      R(ctx, x - 9, by - 4, 5, 4, W('#4a4a48')); R(ctx, x + 4, by - 4, 5, 4, W('#4a4a48'));
      E(ctx, x, by - 13, 12, 10, W('#6a6a66')); E(ctx, x - 3, by - 16, 7, 5, W('#8a8a84'));
      E(ctx, x, by - 20, 11, 5, W('#3a8a3a')); E(ctx, x - 3, by - 22, 6, 3, W('#5ab04a'));
      for (const q of [-8, -3, 4, 9]) R(ctx, x + q, by - 17, 1, 3, '#3a8a3a');
      R(ctx, x + 5, by - 28, 1, 4, '#e8e0c8'); E(ctx, x + 5, by - 28, 3, 2, W('#d84a4a')); R(ctx, x + 4, by - 29, 1, 1, '#fff');
      R(ctx, x + f * 3 - 4, by - 13, 2, 2, '#9aff6a'); R(ctx, x + f * 3 + 1, by - 13, 2, 2, '#9aff6a');
      break;
    }
    case 'boars': { // a little boar with a back of brambles and two white tusks
      const by = y + (e.mv === 'walk' || e.mv === 'charge' ? Math.abs(Math.sin(t * 14 + e.id)) * -1.5 : 0);
      R(ctx, x - 5, by - 2, 2, 2, W('#4a2a1a')); R(ctx, x + 3, by - 2, 2, 2, W('#4a2a1a'));
      E(ctx, x, by - 5, 7, 4, W('#7a4a2a')); E(ctx, x - 1, by - 7, 5, 2, W('#9a6a3a'));
      E(ctx, x + f * 6, by - 5, 3, 3, W('#7a4a2a')); R(ctx, x + f * 8 - 1, by - 5, 2, 2, W('#c88a6a'));
      R(ctx, x + f * 7, by - 3, 1, 2, '#fff'); R(ctx, x + f * 5, by - 7, 1, 1, '#111');
      for (const q of [-5, -2, 1]) { R(ctx, x + q, by - 10, 2, 2, '#3a7a2a'); R(ctx, x + q + 1, by - 11, 1, 1, '#6ab04a'); }
      break;
    }
    case 'zip': { // a yellow beetle with a lightning stripe, legs a blur when it runs
      const by = y, run = e.mv === 'run';
      for (let k = -1; k <= 1; k++) R(ctx, x + k * 3, by - 1 + (run && (Math.floor(t * 20) + k) % 2 ? -1 : 0), 1, 2, '#3a3020');
      E(ctx, x, by - 4, 6, 4, W('#e8c02a')); E(ctx, x - 2, by - 6, 3, 2, W('#fff07a'));
      R(ctx, x - 3, by - 5, 2, 1, '#3a3020'); R(ctx, x - 1, by - 4, 2, 1, '#3a3020'); R(ctx, x + 1, by - 5, 2, 1, '#3a3020');
      E(ctx, x + f * 6, by - 4, 2.5, 2.5, W('#3a3020')); R(ctx, x + f * 7, by - 8, 1, 3, '#3a3020');
      if (run) { ctx.globalAlpha = 0.6; R(ctx, x - f * 10, by - 5, 4, 1, '#fff07a'); R(ctx, x - f * 12, by - 3, 3, 1, '#fff07a'); ctx.globalAlpha = 1; }
      break;
    }
    case 'stone': { // Old Stonebark: a huge tortoise whose shell is a hill with a little tree on it
      const sh = e.mv === 'shell', by = y + (sh ? 2 : b * 0.4);
      if (!sh) { for (const q of [-16, -6, 6, 16]) R(ctx, x + q - 3, by - 6, 7, 6, W('#6a7a4a')); E(ctx, x + f * 24, by - 14, 7, 6, W('#7a8a5a')); R(ctx, x + f * 27 - 1, by - 16, 2, 2, '#111'); R(ctx, x + f * 23, by - 10, 5, 1, '#3a4a2a'); }
      E(ctx, x, by - 18, 22, 15, W('#6a5a48')); E(ctx, x - 4, by - 22, 15, 9, W('#8a7a62'));
      for (const [qx, qy] of [[-12, -18], [0, -24], [10, -16], [-4, -12], [12, -24]]) { R(ctx, x + qx - 3, by + qy, 7, 1, '#4a3e30'); R(ctx, x + qx - 3, by + qy, 1, 4, '#4a3e30'); }
      E(ctx, x, by - 31, 13, 4, W('#4a8a3a'));
      R(ctx, x + 1, by - 44, 2, 12, W('#6a4a2a')); E(ctx, x + 2, by - 46, 8, 6, W('#3a9a4a')); E(ctx, x, by - 48, 5, 3, W('#6ac85a'));
      if (sh) { ctx.globalAlpha = 0.5 + Math.sin(t * 8) * 0.2; ctx.strokeStyle = '#e8d8a0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, by - 18, 25, 18, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      break;
    }
    case 'storm': { // the Thunder Gobbler: a round storm-cloud bird with a fan of cloud puffs tipped with lightning
      const by = y + b;
      for (let k = 0; k < 7; k++) { const a = -Math.PI + (k / 6) * Math.PI, rx = x - f * 4 + Math.cos(a) * 20, ry = by - 26 + Math.sin(a) * 18; E(ctx, rx, ry, 6, 6, W(k % 2 ? '#5a6a8a' : '#4a5a78')); R(ctx, rx - 1, ry - 7, 2, 3, '#fff07a'); }
      R(ctx, x - 6, by - 4, 2, 4, '#e8a03a'); R(ctx, x + 4, by - 4, 2, 4, '#e8a03a');
      E(ctx, x, by - 16, 14, 13, W('#6a7a9a')); E(ctx, x - 4, by - 20, 8, 6, W('#8a9aba'));
      E(ctx, x + f * 10, by - 26, 6, 6, W('#7a8aaa')); R(ctx, x + f * 15 - (f < 0 ? 4 : 0), by - 27, 4, 2, '#f0b03a');
      E(ctx, x + f * 13, by - 22, 2, 3, W('#d84a4a')); R(ctx, x + f * 11, by - 28, 2, 2, '#fff07a'); R(ctx, x + f * 11, by - 28, 1, 1, '#111');
      if (Math.random() < 0.06) G.spark(x + rand(-14, 14), by - 30, 2, '#fff07a', 40, 0.2, 2, true);
      break;
    }
  }
  const showBar = e.hp < e.maxHp || D.epic;
  if (showBar) bar(ctx, e.x, e.y - e.hy - (D.epic ? 26 : 8), D.epic ? 46 : 20, e.hp / e.maxHp, D.epic ? '#c89aff' : '#ffb03a');
  if (D.epic) { ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; itext(ctx, D.name, e.x + 1, e.y - e.hy - 29); ctx.fillStyle = '#e0c8ff'; itext(ctx, D.name, e.x, e.y - e.hy - 30); }
  if (e.ag > 0 && !D.epic && e.jg !== 'zip' && Math.floor(t * 4) % 2 === 0 && e.mv === 'walk' && e.st < 0.6) { ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ff5a3a'; itext(ctx, '!', e.x, e.y - e.hy - 14); }
}
// Big Bill and the blessing glow (called from lanes.js while drawing duck knights)
export function drawBlessGlow(G, ctx, a) {
  const J = G.lanes.jungle; if (!J || !(J.bless > J.now)) return;
  ctx.globalAlpha = 0.35; E(ctx, a.x, a.y, a.big ? 16 : 7, a.big ? 6 : 3, '#e0c870'); ctx.globalAlpha = 1;
}
// HUD: the match clock, what wakes next, your buffs, and camp dots on the lane map
export function drawJungleHud(G, ctx, W, y, mini) {
  const J = G.lanes.jungle; if (!J) return;
  const now = J.now;
  let next = null; for (const c of J.camps) if (CAMPS[c.k].epic && !c.alive && (!next || c.t < next.t)) next = { icon: CAMPS[c.k].icon, t: c.t };
  const S = G.lanes; if (!S.lord && (!next || S.lordAt - G.t < next.t)) next = { icon: '👑', t: S.lordAt - G.t };
  const line = `⏱️ ${mmss(G.t)}${next && next.t > 0 ? `  ·  ${next.icon} ${mmss(next.t)}` : ''}`;
  ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#000'; itext(ctx, line, W / 2 + 1, y + 15); ctx.fillStyle = '#fff'; itext(ctx, line, W / 2, y + 14);
  const chips = []; for (const k in J.buff) if (J.buff[k]) chips.push([BUFFS[k].icon, J.buff[k] - now, BUFFS[k].col]);
  if (J.bless > now) chips.push(['🐢', J.bless - now, '#e0c870']);
  chips.forEach(([ic, left, col], i) => {
    const cx = W / 2 + (i - (chips.length - 1) / 2) * 34, cy = y + 20;
    R(ctx, cx - 15, cy, 30, 12, '#000000aa'); R(ctx, cx - 15, cy + 11, 30 * clamp(left / 60, 0, 1), 1, col);
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.fillStyle = left < 5 && Math.floor(G.time * 6) % 2 ? '#ff8a6a' : '#fff'; itext(ctx, `${ic} ${Math.ceil(left)}`, cx, cy + 9);
  });
  if (mini) { const { dot } = mini; for (const c of J.camps) if (c.alive) dot(c.x, c.y, CAMPS[c.k].epic ? '#c89aff' : c.k === 'ember' ? '#ff7a3a' : c.k === 'bloom' ? '#5aff7a' : c.k === 'zip' ? '#ffe04a' : '#c8a07a', CAMPS[c.k].epic ? 2.5 : 1.5); }
}
