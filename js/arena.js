// Boss Arena: 1v1 duels in a small walled ring with four brick pillars. No trash mobs: just you and the boss.
// Every boss wears ARMOUR (takes armor × damage) and has a WINDOW where it takes big damage, earned by playing
// its pattern right: lure the knight's charge into a pillar, hit the golem from behind, hide from the amp's
// beam until it overheats, dash through the wraith's rush to COUNTER. At 66% and 33% HP it SHIELDS up (immune)
// until you solve its phase mechanic (pylons, pedal solo or a counter), which BREAKS it: ×3 damage for 6s.
//
// ARENA[key]: name, short, hp (base, × prestige/tier hpMul), r (body radius), hy (aim height), dmg, spd,
//   armor (damage multiplier outside windows), back (multiplier from behind, golem only), scales (reward),
//   mech: 'pylons' | 'pedals' | 'counter', pylon (look), tip (hint), moves[phase] (pool; phase 2/3 add to it),
//   shield (pool while shielded).
// Hazards (G.hz) fill up while they warn, then hurt (once, or ticking with tick: true) while active:
//   circle {x,y,r}, line {x,y,a,len,w}, ring {x,y,R,w,gap,ga} (expanding shockwave: dash or jump it, or use the gap),
//   cone {x,y,a,sp,len}, stripe {x0,y0,x1,y1}, beam {a, len} (from the boss, stopped by pillars).
import { TAU, rand, pick, clamp, lerp, angDiff } from './util.js';
import { TS } from './world.js';
import { R, E, P } from './sprites.js';
import { sfx, playMusic } from './audio.js';
import * as UI from './ui.js';
import { input } from './input.js';

export const ARENA = {
  knight: { name: 'SIR CLANKS-A-LOT · THE TIN-CAN KNIGHT', short: 'SIR CLANKS-A-LOT', hp: 9000, r: 13, hy: 18, dmg: 16, spd: 58, armor: 0.2, scales: 8,
    mech: 'pylons', pylon: 'banner', col: '#c8d0e0',
    tip: 'His armour soaks hits. Stand by a pillar, then dodge his CHARGE so he bonks into it!',
    moves: { 1: ['charge', 'slam', 'charge', 'spin'], 2: ['charge', 'slam'], 3: ['charge', 'spin', 'slam'] }, shield: ['slam', 'spin'] },
  grill: { name: 'GRILLGORE · THE BARBECUE GOLEM', short: 'GRILLGORE', hp: 13000, r: 15, hy: 20, dmg: 18, spd: 34, armor: 0.12, back: 1.7, scales: 12,
    mech: 'pylons', pylon: 'tank', col: '#ff8a2a',
    tip: 'His front is cast iron. Circle round and hit his glowing BACK. Watch the spatula!',
    moves: { 1: ['flip', 'flame', 'grill'], 2: ['grill', 'flip', 'flame'], 3: ['flame', 'grill'] }, shield: ['flip', 'grill'] },
  amp: { name: 'AMPZILLA · THE FEEDBACK BEAST', short: 'AMPZILLA', hp: 18000, r: 15, hy: 22, dmg: 19, spd: 26, armor: 0.2, scales: 16,
    mech: 'pedals', col: '#c08aff',
    tip: 'Find the GAP in the sound waves. Hide behind a pillar from the feedback beam, then hit it while it OVERHEATS!',
    moves: { 1: ['waves', 'notes', 'beam'], 2: ['waves', 'beam'], 3: ['notes', 'beam', 'waves'] }, shield: ['notes'] },
  wraith: { name: 'THE ESPRESSO WRAITH · DECAF DEMON', short: 'ESPRESSO WRAITH', hp: 24000, r: 12, hy: 26, dmg: 21, spd: 95, armor: 0.2, scales: 24,
    mech: 'counter', col: '#ffcf8a',
    tip: 'Dash THROUGH its rush at the last moment to COUNTER. Too slow? It crashes after a few rushes anyway.',
    moves: { 1: ['rush', 'beans', 'steam'], 2: ['rush', 'beans'], 3: ['rush', 'steam', 'beans'] }, shield: ['rush'] },
};
const MECH_TIP = { pylons: (c) => `Smash the ${c.pylon === 'tank' ? 'three propane tanks' : 'three rally banners'} to break it!`, pedals: () => 'Watch the pedals light up, then STOMP them in the same order!', counter: () => 'Dash THROUGH its rush to break the shield!' };

// ── arena helpers ──
const floorAt = (G, x, y) => { const i = G.world.idx(x, y); return i >= 0 && G.world.g[i] !== 2; };
function ray(G, x, y, a, max) { // how far you can go from x,y at angle a before a wall or pillar
  const dx = Math.cos(a) * 4, dy = Math.sin(a) * 4;
  let d = 0; while (d < max && floorAt(G, x + dx * (d / 4), y + dy * (d / 4))) d += 4;
  return d;
}
function spot(G, x, y, minD, maxD, from) { // an open floor spot minD..maxD from x,y (clear of pillars by a margin)
  for (let k = 0; k < 60; k++) {
    const a = from ?? rand(TAU), d = rand(minD, maxD), sx = x + Math.cos(a + (from !== undefined ? rand(-1.2, 1.2) : 0)) * d, sy = y + Math.sin(a + (from !== undefined ? rand(-1.2, 1.2) : 0)) * d;
    if ([[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].every(([ox, oy]) => floorAt(G, sx + ox, sy + oy))) return [sx, sy];
  }
  return [G.world.pw / 2, G.world.ph / 2];
}
const hz = (G, o) => { G.hz.push({ t: 0, warn: 0.8, act: 0.12, dmg: 10, hit: false, ...o }); return G.hz[G.hz.length - 1]; };
const label = (G, e) => UI.bossBar(true, `${e.cfg.short}${e.guard === 'shield' ? '  🛡️ SHIELDED' : e.guard === 'break' ? '  💥 BROKEN ×3' : e.guard === 'open' ? '  ✨ OPEN' : ''}  ${'◆'.repeat(4 - e.phase)}${'◇'.repeat(e.phase - 1)}`);

export function arenaTheme(base, L) { return { ...base, ...(L.look || {}) }; }

export function spawnArenaBoss(G) {
  const k = G.L.arena, c = ARENA[k], W = G.world;
  const hp = c.hp * G.mod.hpMul;
  const e = G.spawnEnemy('brute', W.pw / 2, W.ph / 2 - 6 * TS);
  Object.assign(e, { type: 'arena', akey: k, arena: true, boss: true, cfg: c, r: c.r, hy: c.hy, hp, maxHp: hp, dmg: c.dmg * G.heatDmg * 1.25,
    fly: k === 'wraith' ? 12 : 0, elite: false, scale: 1, shoot: 0, xp: 0, lunge: 0, poise: 0, state: 'enter', st: 0, pst: 0, cool: 1.4,
    phase: 1, guard: 'armor', winT: 0, face: Math.PI / 2, n: 0, z: 0, tele: null, behindT: 0, spatCd: 0, ghosts: [] });
  G.boss = e; G.hz = []; G.arenaS = { pylons: [], pedals: null, immT: 0 };
  label(G, e);
  UI.banner(`⚔️ ${c.short}`, c.tip, 3800, 'dragon');
  playMusic('boss'); sfx.roar(); G.shake = 8;
}

// ── damage gate: armour, windows, backstabs and phase shields (called from Game.hurt) ──
export function arenaTake(G, e, d) {
  const c = e.cfg, S = G.arenaS;
  if (e.guard === 'shield') {
    if (G.time - S.immT > 0.4) { S.immT = G.time; G.text(e.x + rand(-6, 6), e.y - e.hy - 14, 0, '#7ac8ff', false, '🛡️ IMMUNE'); }
    return 0;
  }
  let m = e.guard === 'break' ? 3 : e.guard === 'open' ? e.winMul : c.armor;
  if (c.back && e.guard === 'armor' && Math.abs(angDiff(Math.atan2(G.p.y - e.y, G.p.x - e.x), e.face)) > 1.85) {
    m = c.back;
    if (G.time - S.immT > 0.6) { S.immT = G.time; G.text(e.x, e.y - e.hy - 16, 0, '#ffe07a', true, 'BACKSTAB!'); }
  }
  d *= m;
  const th = e.phase === 1 ? 0.66 : e.phase === 2 ? 0.33 : 0;
  if (th && e.hp - d <= e.maxHp * th) { d = Math.max(0, e.hp - e.maxHp * th); startShield(G, e); }
  return d;
}

function setState(e, s, cool) { e.state = s; e.st = 0; e.pst = -1; e.n = 0; e.done = false; e.tele = null; if (cool !== undefined) e.cool = cool; }
function openWindow(G, e, t, mul, txt, col = '#ffe07a') {
  e.guard = 'open'; e.winMul = mul; e.winT = t; setState(e, 'dizzy'); e.lt = 0;
  G.text(e.x, e.y - e.hy - 22, 0, col, true, txt); G.ring(e.x, e.y, 40, col); sfx.level(); label(G, e);
}
function startShield(G, e) {
  const c = e.cfg, S = G.arenaS, W = G.world, cx = W.pw / 2, cy = W.ph / 2;
  e.phase++; e.guard = 'shield'; e.winT = 0; setState(e, 'idle', 1.6); e.lt = 0; e.rushes = 0;
  G.hz.length = 0; G.ebullets.length = 0; sfx.roar(); G.shake = 10; G.slowT = 0.4;
  UI.banner('🛡️ SHIELDS UP', MECH_TIP[c.mech](c), 3200, 'dragon');
  if (c.mech === 'pylons') {
    S.pylons = [];
    const a0 = rand(TAU);
    for (let k = 0; k < 3; k++) {
      const a = a0 + (k * TAU) / 3, [x, y] = spot(G, cx + Math.cos(a) * 15 * TS, cy + Math.sin(a) * 9 * TS, 0, 2 * TS);
      const py = G.spawnEnemy('imp', x, y);
      Object.assign(py, { prop: true, pylon: c.pylon, hp: e.maxHp * 0.025, maxHp: e.maxHp * 0.025, r: 9, hy: 12, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, poise: 0, scaleDrop: 0, ducks: 0 });
      S.pylons.push(py); G.burst(x, y - 10, 16, c.col, 90, 0.6);
    }
  } else if (c.mech === 'pedals') {
    const cols = ['#ff4a4a', '#4aa0ff', '#5aff7a', '#ffd84a'], pts = [[0, -4.5], [6.5, 0], [0, 4.5], [-6.5, 0]];
    const seq = []; for (let k = 0; k < 2 + e.phase - 1; k++) { let n; do n = (Math.random() * 4) | 0; while (n === seq[seq.length - 1]); seq.push(n); }
    S.pedals = { list: pts.map(([ox, oy], i) => ({ x: cx + ox * TS, y: cy + oy * TS, col: cols[i], lit: 0 })), seq, show: 0.8, at: 0, mode: 'show', on: -1 };
  } else if (c.mech === 'counter') UI.toast('⚡ Dash THROUGH its rush!');
  label(G, e);
}
function breakShield(G, e) {
  const S = G.arenaS;
  e.guard = 'break'; e.winT = 6; setState(e, 'dizzy'); e.lt = 0; e.z = 0;
  S.pedals = null; G.hz.length = 0; G.ebullets.length = 0;
  UI.banner('💥 SHIELD BROKEN!', 'Unload everything: ×3 damage!', 2200, 'win');
  G.burst(e.x, e.y - e.hy, 40, '#7ac8ff', 180, 0.9); G.ring(e.x, e.y, 70, '#7ac8ff'); sfx.boom(); G.shake = 12; G.slowT = 0.5;
  G.ult = Math.min(100, G.ult + 35); label(G, e);
}

// a pylon died (from Game.kill)
export function arenaProp(G, e) {
  G.burst(e.x, e.y - 10, 26, e.pylon === 'tank' ? '#ff8a2a' : '#7ac8ff', 140, 0.7); G.ring(e.x, e.y, 36, '#ffcf4a'); sfx.boom(); G.shake = Math.max(G.shake, 5);
  const S = G.arenaS, left = S.pylons.filter((p) => !p.dead).length;
  if (left) UI.toast(`${e.pylon === 'tank' ? '🛢️' : '🚩'} ${left} left`);
  else if (G.boss && G.boss.guard === 'shield') breakShield(G, G.boss);
}

// ── boss AI ──
export function updateArena(G, e, dt) {
  const p = G.p, c = e.cfg, W = G.world, S = G.arenaS;
  e.pst = e.st; e.st += dt;
  const once = (t) => e.pst < t && e.st >= t;
  if (!e.enraged && G.t > 240) { e.enraged = true; UI.banner(`${c.short} ENRAGES`, 'Faster attacks. Finish it!', 2400, 'dead'); sfx.roar(); }
  const sp = (1 + 0.12 * (e.phase - 1)) * (e.enraged ? 1.3 : 1) * (e.guard === 'shield' ? 0.85 : 1);
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, toP = Math.atan2(dy, dx);
  const turn = (a, rate) => { e.face += clamp(angDiff(a, e.face), -rate * dt, rate * dt); };
  const walk = (a, s) => { e.x += Math.cos(a) * s * dt; e.y += Math.sin(a) * s * dt; if (!e.fly) W.collide(e); };
  const ell = () => { // keep fliers inside the ring
    const cx = W.pw / 2, cy = W.ph / 2, rx = 18 * TS, ry = 12.5 * TS, k = Math.hypot((e.x - cx) / rx, (e.y - cy) / ry);
    if (k > 1) { e.x = cx + (e.x - cx) / k; e.y = cy + (e.y - cy) / k; }
  };
  if (e.winT > 0) {
    e.winT -= dt;
    if (e.winT <= 0) { e.guard = e.guard === 'shield' ? 'shield' : 'armor'; setState(e, 'idle', 0.9); label(G, e); }
  }
  e.spatCd -= dt; e.lt = 0;
  for (const g of e.ghosts) g.t -= dt;
  if (e.ghosts.length && e.ghosts[0].t <= 0) e.ghosts.shift();
  if (e.state !== 'charge' && e.state !== 'rush' && e.state !== 'slam' && d < e.r + p.r && !p.mv) { // body block (no damage when idle)
    p.x = e.x + (dx / d) * (e.r + p.r); p.y = e.y + (dy / d) * (e.r + p.r); W.collide(p);
  }
  if (e.state === 'enter') { if (e.st > 2) setState(e, 'idle', 0.6); return; }
  if (e.state === 'dizzy') { if (Math.random() < 0.2) G.spark(e.x + rand(-10, 10), e.y - e.hy - 14, 1, e.guard === 'break' ? '#7ac8ff' : '#ffe07a', 20, 0.5, 2, true, -20); return; }
  if (e.state === 'idle') {
    if (e.akey === 'knight') { turn(toP, 6); if (d > 70) walk(toP, c.spd * sp); else walk(toP + Math.PI / 2, c.spd * 0.5 * sp); }
    else if (e.akey === 'grill') {
      turn(toP, 1.4 * sp); if (d > 90) walk(e.face, c.spd * sp);
      const behind = Math.abs(angDiff(toP, e.face)) > 1.85 && d < 90;
      e.behindT = behind ? e.behindT + dt : 0;
      if (e.behindT > 1.1 && e.spatCd <= 0) { setState(e, 'spatula'); return; }
    } else if (e.akey === 'amp') {
      turn(toP, 3); const hx = W.pw / 2 + Math.sin(G.t * 0.5) * 5 * TS, hy = W.ph / 2 - 5 * TS;
      walk(Math.atan2(hy - e.y, hx - e.x), Math.min(c.spd, Math.hypot(hx - e.x, hy - e.y) * 2));
    } else if (e.akey === 'wraith') {
      turn(toP, 8); e.orb = (e.orb || 0) + dt * 0.9;
      const tx = p.x + Math.cos(e.orb) * 120, ty = p.y + Math.sin(e.orb) * 80, a = Math.atan2(ty - e.y, tx - e.x);
      walk(a, Math.min(c.spd * sp, Math.hypot(tx - e.x, ty - e.y) * 3)); ell();
    }
    if (e.st > e.cool / sp) {
      const pool = e.guard === 'shield' ? c.shield : [...c.moves[1], ...(e.phase >= 2 ? c.moves[2] : []), ...(e.phase >= 3 ? c.moves[3] : [])];
      let m = pick(pool); if (m === e.last && pool.length > 1 && Math.random() < 0.7) m = pick(pool);
      e.last = m; setState(e, m);
    }
    return;
  }
  const done = (cool = 1.2) => setState(e, 'idle', cool);
  const dmg = e.dmg;
  switch (e.state) {
    // ───── SIR CLANKS-A-LOT ─────
    case 'charge': {
      const wind = e.n ? 0.45 : e.phase >= 2 ? 0.8 : 0.95;
      if (e.st < wind) {
        if (e.st < wind - 0.25) e.ca = toP; // stops tracking just before he goes
        e.face = e.ca; e.tele = { k: 'line', x: e.x, y: e.y, a: e.ca, len: ray(G, e.x, e.y, e.ca, 700), w: e.r * 2, k2: e.st / wind };
        if (once(0.05)) { sfx.roar(); G.text(e.x, e.y - e.hy - 18, 0, '#ff5a3a', true, '!'); }
        break;
      }
      e.tele = null; e.lt = 1;
      const s = 330 * sp, nx = Math.cos(e.ca), ny = Math.sin(e.ca);
      for (let k = 0; k < 4; k++) {
        e.x += nx * s * dt / 4; e.y += ny * s * dt / 4;
        const hx = e.x + nx * (e.r + 3), hy = e.y + ny * (e.r + 3), i = W.idx(hx, hy);
        if (i >= 0 && W.g[i] === 2) {
          e.x -= nx * 4; e.y -= ny * 4; W.collide(e); G.shake = 10; sfx.boom(); G.burst(hx, hy - 8, 24, W.rw[i] ? '#c08a6a' : '#9a9aa8', 130, 0.7);
          if (W.rw[i]) { openWindow(G, e, 4.5, 2.2, '💫 DIZZY!'); G.stop(0.08); return; } // into a pillar: seeing stars
          if (e.n < e.phase - 1) { e.n++; e.st = 0; e.pst = -1; return; } // later phases: bounce off the wall and go again
          G.text(e.x, e.y - e.hy - 18, 0, '#c8d0e0', false, 'BONK'); done(1.1); return;
        }
      }
      W.collide(e);
      if (d < e.r + p.r + 2) G.damagePlayer(dmg * 1.3);
      if (Math.random() < 0.6) G.spark(e.x - nx * 10, e.y, 1, '#e0e4ec', 30, 0.4, 3, false);
      if (e.st > wind + 2.5) done();
      break;
    }
    case 'slam': {
      if (once(0.25)) { const [tx, ty] = spot(G, p.x, p.y, 0, 10); e.sx = e.x; e.sy = e.y; e.tx = tx; e.ty = ty; hz(G, { k: 'circle', x: tx, y: ty, r: 44, warn: 0.85 / sp, act: 0.1, dmg: dmg * 1.2 }); sfx.dash(); }
      if (e.st > 0.25) {
        const k = clamp((e.st - 0.25) / (0.85 / sp), 0, 1);
        e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k); e.z = Math.sin(k * Math.PI) * 70;
        if (k >= 1 && !e.done) {
          e.done = true; e.z = 0; W.collide(e); G.shake = 9; sfx.boom(); G.burst(e.x, e.y, 24, '#c8b090', 140, 0.6);
          hz(G, { k: 'ring', x: e.x, y: e.y, R: 190, w: 14, warn: 0.05, act: 1.1, dmg: dmg * 0.9 });
          if (e.phase >= 3) hz(G, { k: 'ring', x: e.x, y: e.y, R: 190, w: 14, warn: 0.45, act: 1.1, dmg: dmg * 0.9 });
        }
        if (e.done && e.st > 0.25 + 0.85 / sp + 0.3) { openWindow(G, e, 1.3, 1.4, '⚔️ STUCK!', '#e0e4ec'); }
      }
      break;
    }
    case 'spin': {
      if (once(0.01)) e.spinH = hz(G, { k: 'circle', x: e.x, y: e.y, r: 54, warn: 0.75, act: 1.6, dmg: dmg * 0.55, tick: true, follow: e });
      if (e.st > 0.75) { walk(toP, 42 * sp); e.face += dt * 20; if (Math.random() < 0.5) G.spark(e.x + rand(-40, 40), e.y + rand(-20, 20), 1, '#e0e4ec', 40, 0.3, 2, true); }
      if (e.st > 2.4) done(1.4);
      break;
    }
    // ───── GRILLGORE ─────
    case 'flip': {
      const n = 3 + e.phase;
      if (e.st < 0.5) { turn(toP, 2); break; }
      if (e.n < n && e.st > 0.5 + e.n * 0.18) {
        e.n++;
        const lead = rand(0.3, 0.8), [tx, ty] = spot(G, p.x + rand(-40, 40) + input.mx * 70 * lead, p.y + rand(-34, 34) + input.my * 70 * lead, 0, 8);
        hz(G, { k: 'circle', x: tx, y: ty, r: 22, warn: 1.05, act: 0.1, dmg: dmg * 0.9, lob: [e.x, e.y - 20], look: 'burger' }); sfx.dash();
      }
      if (e.st > 0.5 + n * 0.18 + 1.2) done(1.3);
      break;
    }
    case 'flame': {
      if (once(0.01)) e.fl = hz(G, { k: 'cone', x: e.x, y: e.y, a: e.face, sp: 0.5, len: 135, warn: 0.8, act: 1.7, dmg: dmg * 0.45, tick: true, follow: e, fire: true });
      turn(toP, e.st < 0.8 ? 1.2 : 0.7 * sp);
      if (e.st > 2.7) done(1.4);
      break;
    }
    case 'grill': {
      const W2 = W.pw, rows = [];
      for (let y = 4; y < W.h - 3; y += 4) rows.push(y);
      if (once(0.05)) { rows.forEach((y, i) => { if (i % 2 === 0) hz(G, { k: 'stripe', x0: 0, x1: W2, y0: y * TS, y1: (y + 2) * TS, warn: 1.25, act: 0.45, dmg: dmg }); }); sfx.roar(); }
      if (e.phase >= 2 && once(1.25)) rows.forEach((y, i) => { if (i % 2 === 1) hz(G, { k: 'stripe', x0: 0, x1: W2, y0: y * TS, y1: (y + 2) * TS, warn: 1.0, act: 0.45, dmg: dmg }); });
      if (e.phase >= 3 && once(2.4)) for (let x = 5; x < W.w - 4; x += 8) hz(G, { k: 'stripe', x0: x * TS, x1: (x + 3) * TS, y0: 0, y1: W.ph, warn: 1.1, act: 0.45, dmg: dmg });
      turn(toP, 1);
      if (e.st > (e.phase >= 3 ? 4 : e.phase >= 2 ? 3 : 2)) done(1.2);
      break;
    }
    case 'spatula': {
      if (once(0.01)) { hz(G, { k: 'cone', x: e.x, y: e.y, a: e.face + Math.PI, sp: 1.65, len: 78, warn: 0.6, act: 0.14, dmg: dmg * 1.2 }); G.text(e.x, e.y - e.hy - 18, 0, '#ff5a3a', true, '!'); sfx.dash(); }
      if (e.st > 0.9) { e.spatCd = 3.5; e.behindT = 0; done(0.6); }
      break;
    }
    // ───── AMPZILLA ─────
    case 'waves': {
      const n = 2 + Math.min(2, e.phase - 1);
      for (let k = 0; k < n; k++) if (once(0.1 + k * 0.75)) {
        const ga = k === 0 ? toP + Math.PI + rand(-1, 1) : rand(TAU);
        hz(G, { k: 'ring', x: e.x, y: e.y, R: 460, w: 13, warn: 0.5, act: 2.4, dmg: dmg * 0.8, gap: 0.75, ga, col: '#c08aff' }); sfx.boom();
      }
      if (e.st > 0.1 + n * 0.75 + 0.6) done(1.2);
      break;
    }
    case 'notes': {
      const arms = 2 + e.phase;
      e.vt = (e.vt || 0) - dt;
      if (e.st > 0.4 && e.vt <= 0 && e.st < 2.8) {
        e.vt = 0.16; e.spin = (e.spin || 0) + 0.27;
        for (let k = 0; k < arms; k++) G.fireball(e.x, e.y - 18, e.spin + (k * TAU) / arms, (e.guard === 'shield' ? 62 : 82) * sp, dmg * 0.5);
        if (Math.random() < 0.4) G.note(e.x + rand(-12, 12), e.y - 40);
      }
      if (e.st > 3.2) done(1.1);
      break;
    }
    case 'beam': {
      if (e.st < 1.1) { if (e.st < 0.85) e.ba = toP; e.tele = { k: 'line', x: e.x, y: e.y - 6, a: e.ba, len: ray(G, e.x, e.y, e.ba, 700), w: 4, k2: e.st / 1.1 }; if (once(0.02)) sfx.rage(); break; }
      if (!e.done) { e.done = true; e.tele = null; e.bd = angDiff(toP, e.ba) >= 0 ? 1 : -1; e.bm = hz(G, { k: 'beam', x: e.x, y: e.y - 6, a: e.ba, len: 0, w: 10, warn: 0, act: 2.4, dmg: dmg * 0.5, tick: true }); }
      e.ba += e.bd * (0.95 + 0.25 * (e.phase - 1)) * sp * dt;
      e.bm.a = e.ba; e.bm.x = e.x; e.bm.y = e.y - 6; e.bm.len = ray(G, e.x, e.y, e.ba, 700);
      if (Math.random() < 0.7) G.spark(e.x + Math.cos(e.ba) * e.bm.len, e.y + Math.sin(e.ba) * e.bm.len - 6, 2, '#e0b0ff', 50, 0.3, 2, true);
      if (e.st > 3.5) openWindow(G, e, 3.4, 2.2, '♨️ OVERHEATED!', '#ff8a5a');
      break;
    }
    // ───── ESPRESSO WRAITH ─────
    case 'rush': {
      const n = e.guard === 'shield' ? 99 : e.phase >= 3 ? 4 : 3, wind = e.guard === 'shield' ? 0.85 : e.phase >= 3 ? 0.55 : 0.65;
      const T = e.st - e.n * (wind + 0.75);
      if (T < 0.02 && !e.blink) { // blink to a fresh spot near you
        e.blink = true; G.burst(e.x, e.y - 14, 12, '#6a4a3a', 80, 0.5);
        [e.x, e.y] = spot(G, p.x, p.y, 130, 170); G.burst(e.x, e.y - 14, 12, '#ffcf8a', 80, 0.5); sfx.dash();
      }
      if (T < wind) { if (T < wind - 0.2) e.ca = Math.atan2(p.y - e.y, p.x - e.x); e.face = e.ca; e.tele = { k: 'line', x: e.x, y: e.y, a: e.ca, len: 300, w: 24, k2: T / wind }; break; }
      e.tele = null; e.lt = 1;
      if (T < wind + 0.55) {
        const s = 560 * sp; e.x += Math.cos(e.ca) * s * dt; e.y += Math.sin(e.ca) * s * dt; ell();
        e.ghosts.push({ x: e.x, y: e.y, t: 0.25 }); if (e.ghosts.length > 10) e.ghosts.shift();
        const dd = Math.hypot(p.x - e.x, p.y - e.y);
        if (p.dashT > 0 && dd < e.r + p.r + 18 && !e.countered) { // COUNTER!
          e.countered = true; G.stop(0.09); G.slowT = 0.6; G.ring(p.x, p.y, 40, '#7affe0');
          if (e.guard === 'shield') breakShield(G, e); else openWindow(G, e, 4.2, 2.6, '⚡ COUNTER!', '#7affe0');
          return;
        }
        if (dd < e.r + p.r + 2) G.damagePlayer(dmg * 1.2);
        break;
      }
      e.n++; e.blink = false; e.countered = false;
      if (e.n >= n) { openWindow(G, e, 2.2, 1.5, '😵 CAFFEINE CRASH', '#ffcf8a'); }
      break;
    }
    case 'beans': {
      e.vt = (e.vt || 0) - dt;
      if (e.st > 0.4 && e.vt <= 0 && e.st < 2.6) {
        e.vt = 0.45; e.vn = (e.vn || 0) + 1;
        const n = 10 + e.phase * 2, off = (e.vn % 2) * (Math.PI / n);
        for (let k = 0; k < n; k++) G.fireball(e.x, e.y - 18, off + (k * TAU) / n, 95 * sp, dmg * 0.5);
        sfx.boom();
      }
      walk(toP + Math.PI / 2, 40);  ell();
      if (e.st > 3) done(1.1);
      break;
    }
    case 'steam': {
      const n = 4 + e.phase;
      if (e.n < n && e.st > 0.2 + e.n * 0.28) { e.n++; const [x, y] = spot(G, p.x, p.y, 0, 24); hz(G, { k: 'circle', x, y, r: 28, warn: 0.85, act: 0.25, dmg: dmg * 0.8, col: '#ffcf8a', steam: true }); }
      if (e.st > 0.2 + n * 0.28 + 1.2) done(1);
      break;
    }
  }
  if (e.state !== 'slam') e.z = 0;
}

// ── per-frame arena stuff: hazards, the pedal solo, pylon checks ──
export function updateArenaFx(G, dt) {
  const p = G.p, e = G.boss, S = G.arenaS;
  if (!G.hz) return;
  for (let i = G.hz.length - 1; i >= 0; i--) {
    const h = G.hz[i];
    h.t += dt;
    if (h.follow) { h.x = h.follow.x; h.y = h.follow.y; if (h.k === 'cone' && h.follow.akey === 'grill' && h.fire) h.a = h.follow.face; if (h.follow.dead) h.t = 99; }
    const on = h.t >= h.warn && h.t < h.warn + h.act;
    if (on && !h.fired) {
      h.fired = true;
      if (h.k === 'circle') { G.burst(h.x, h.y, h.steam ? 14 : 10, h.col || (h.look === 'burger' ? '#c87a3a' : '#ff8a2a'), 100, 0.5); if (!h.tick) sfx.boom(); }
      if (h.k === 'stripe') { sfx.boom(); G.shake = Math.max(G.shake, 3); }
    }
    if (on && (!h.hit || h.tick) && hzHit(h, p)) { G.damagePlayer(h.dmg); h.hit = true; }
    if (on && h.k === 'stripe' && Math.random() < 0.8) G.spark(rand(h.x0, h.x1), rand(h.y0, h.y1), 1, pick(['#ff8a2a', '#ffcf4a']), 30, 0.4, 3, true, -40);
    if (on && h.fire && Math.random() < 0.9) for (let k = 0; k < 2; k++) { const a = h.a + rand(-h.sp, h.sp), s = rand(120, 200); G.spark(h.x, h.y - 14, 1, pick(['#ffcf4a', '#ff7a1a', '#ff3a1a']), 0, rand(0.5, 0.7), rand(3, 5), true, 0, Math.cos(a) * s, Math.sin(a) * s); }
    if (h.t >= h.warn + h.act) G.hz.splice(i, 1);
  }
  // the pedal solo: watch the sequence, then stomp it back
  const pd = S.pedals;
  if (pd && e && e.guard === 'shield') {
    for (const q of pd.list) q.lit = Math.max(0, q.lit - dt);
    if (pd.mode === 'show') {
      pd.show -= dt;
      if (pd.show <= 0) {
        if (pd.at < pd.seq.length) { const q = pd.list[pd.seq[pd.at]]; q.lit = 0.5; sfx.card(); G.note(q.x, q.y - 20); pd.at++; pd.show = 0.68; }
        else { pd.mode = 'input'; pd.at = 0; UI.toast('🎸 Your turn! Stomp the pedals'); }
      }
    } else {
      const on = pd.list.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.y) < 12);
      if (on >= 0 && on !== pd.on) {
        const q = pd.list[on]; q.lit = 0.35;
        if (on === pd.seq[pd.at]) { pd.at++; sfx.level(); G.text(q.x, q.y - 22, 0, q.col, true, ['♪', '♫', '♬'][pd.at % 3]); if (pd.at >= pd.seq.length) breakShield(G, e); }
        else { sfx.hurt(); G.damagePlayer(e.dmg * 0.35, true); G.text(q.x, q.y - 22, 0, '#ff5a5a', true, 'WRONG NOTE!'); pd.mode = 'show'; pd.at = 0; pd.show = 1.2; }
      }
      pd.on = on;
    }
  }
}
function hzHit(h, p) {
  if (p.jump) return false; // airborne over it
  const px = p.x, py = p.y, dx = px - h.x, dy = py - h.y, d = Math.hypot(dx, dy);
  switch (h.k) {
    case 'circle': return d < h.r + 3;
    case 'cone': return d < h.len && Math.abs(angDiff(Math.atan2(dy, dx), h.a)) < h.sp;
    case 'stripe': return px > h.x0 && px < h.x1 && py > h.y0 && py < h.y1;
    case 'line': case 'beam': { const ca = Math.cos(h.a), sa = Math.sin(h.a), along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca); return along > 0 && along < h.len && perp < h.w / 2 + 4; }
    case 'ring': {
      const rr = h.R * clamp((h.t - h.warn) / h.act, 0, 1);
      if (Math.abs(d - rr) > h.w / 2 + 3) return false;
      return !(h.gap && Math.abs(angDiff(Math.atan2(dy, dx), h.ga)) < h.gap / 2);
    }
  }
  return false;
}

// ── drawing ──
const RED = '#ff3a2a';
function shape(ctx, h, k) { // path for a hazard; k scales circles/cones while they fill up
  ctx.beginPath();
  if (h.k === 'circle') ctx.arc(h.x, h.y, h.r * k, 0, TAU);
  else if (h.k === 'cone') { ctx.moveTo(h.x, h.y); ctx.arc(h.x, h.y, h.len * k, h.a - h.sp, h.a + h.sp); ctx.closePath(); }
  else if (h.k === 'stripe') { const mid = (h.y0 + h.y1) / 2, hh = (h.y1 - h.y0) / 2 * (h.x1 - h.x0 > h.y1 - h.y0 ? k : 1), mx = (h.x0 + h.x1) / 2, hw = (h.x1 - h.x0) / 2 * (h.x1 - h.x0 > h.y1 - h.y0 ? 1 : k); ctx.rect(mx - hw, mid - hh, hw * 2, hh * 2); }
  else if (h.k === 'line' || h.k === 'beam') { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.a); ctx.rect(0, -h.w / 2, h.len, h.w); ctx.restore(); }
}
export function drawArenaGround(G, ctx) {
  const t = G.time, e = G.boss, S = G.arenaS;
  if (!G.hz) return;
  // the golem's soft spot: a gold half-moon behind it
  if (e && e.akey === 'grill' && e.guard === 'armor' && e.state !== 'dizzy') {
    ctx.globalAlpha = 0.18 + Math.sin(t * 5) * 0.06; ctx.fillStyle = '#ffd84a';
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.arc(e.x, e.y, 46, e.face + Math.PI - 1.29, e.face + Math.PI + 1.29); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  // pedals
  if (S.pedals) for (const [i, q] of S.pedals.list.entries()) {
    const lit = q.lit > 0, y = q.y;
    if (lit) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q.col + '66'; ctx.beginPath(); ctx.arc(q.x, y - 2, 18, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    R(ctx, q.x - 9, y - 7, 18, 13, '#111'); R(ctx, q.x - 8, y - 8, 16, 12, lit ? '#fff' : q.col); R(ctx, q.x - 8, y - 8, 16, 2, '#ffffff66');
    R(ctx, q.x - 5, y - 3, 10, 5, '#222'); R(ctx, q.x - 4, y - 2, 8, 3, '#555'); E(ctx, q.x, y - 6, 1.5, 1.5, lit ? '#fff' : '#300');
    R(ctx, q.x - 7, y - 10, 2, 2, '#ddd'); R(ctx, q.x + 5, y - 10, 2, 2, '#ddd');
    if (S.pedals.mode === 'input') { ctx.fillStyle = '#fff'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(i + 1), q.x, y + 14); }
  }
  // hazards: fill up while warning, flash when they go off
  const all = e && e.tele ? [...G.hz, e.tele] : G.hz;
  for (const h of all) {
    const tele = h === (e && e.tele), k = tele ? h.k2 : h.warn ? clamp(h.t / h.warn, 0, 1) : 1, on = !tele && h.t >= h.warn;
    const col = h.col || RED;
    if (h.k === 'ring') {
      if (!on) { ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(h.x, h.y, 20 + k * 10, 0, TAU); ctx.stroke(); }
      else {
        const rr = h.R * clamp((h.t - h.warn) / h.act, 0, 1);
        ctx.globalAlpha = 0.85; ctx.strokeStyle = col; ctx.lineWidth = h.w; ctx.beginPath();
        if (h.gap) ctx.arc(h.x, h.y, rr, h.ga + h.gap / 2, h.ga - h.gap / 2 + TAU); else ctx.arc(h.x, h.y, rr, 0, TAU);
        ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      }
      if (h.gap && !on) { ctx.globalAlpha = 0.6; ctx.strokeStyle = '#7affa0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, 34, h.ga - h.gap / 2, h.ga + h.gap / 2); ctx.stroke(); }
      ctx.globalAlpha = 1; continue;
    }
    if (h.k === 'beam') {
      if (!on) continue;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#c08aff'; shape(ctx, { ...h, w: h.w + 6 + Math.sin(t * 40) * 2 }, 1); ctx.fill();
      ctx.fillStyle = '#ffffff'; shape(ctx, { ...h, w: 4 }, 1); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; continue;
    }
    if (on) {
      if (h.fire || h.tick) { ctx.globalAlpha = 0.28 + Math.sin(t * 30) * 0.08; ctx.fillStyle = h.fire ? '#ff7a1a' : '#ffffff'; shape(ctx, h, 1); ctx.fill(); }
      else { ctx.globalAlpha = 0.75 * (1 - (h.t - h.warn) / Math.max(0.01, h.act)); ctx.fillStyle = '#fff2c0'; shape(ctx, h, 1); ctx.fill(); }
      ctx.globalAlpha = 1; continue;
    }
    ctx.globalAlpha = 0.2; ctx.fillStyle = col; shape(ctx, h, 1); ctx.fill();
    ctx.globalAlpha = 0.35 + 0.25 * k; shape(ctx, h, k); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = col; ctx.lineWidth = 1.5; shape(ctx, h, 1); ctx.stroke();
    ctx.globalAlpha = 1;
    if (h.lob) { // a burger flying in on an arc
      const sx = h.lob[0], sy = h.lob[1], x = lerp(sx, h.x, k), y = lerp(sy, h.y, k) - Math.sin(k * Math.PI) * 60;
      drawBurger(ctx, x, y, t * 10);
    }
  }
}
function drawBurger(ctx, x, y, a) {
  E(ctx, x, y - 2, 5, 3, '#d8903a'); R(ctx, x - 5, y, 10, 2, '#5aff5a'); R(ctx, x - 5, y + 1, 10, 2, '#6a3a1a'); E(ctx, x, y + 4, 5, 2, '#d8903a');
  R(ctx, x - 2 + Math.cos(a) * 2, y - 3, 1, 1, '#fff6c0');
}

export function drawArenaBoss(G, ctx, e, t) {
  const k = e.akey, x = e.x, y = e.y - e.z - (e.fly ? e.fly + Math.sin(t * 4) * 2 : 0), fl = e.flash > 0.05, flip = Math.cos(e.face) < 0;
  const wob = e.state === 'dizzy' ? Math.sin(t * 8) * 2 : 0;
  // halo for windows
  if (e.guard === 'open' || e.guard === 'break') { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = e.guard === 'break' ? `rgba(120,200,255,${0.25 + Math.sin(t * 10) * 0.1})` : `rgba(255,220,90,${0.2 + Math.sin(t * 10) * 0.08})`; ctx.beginPath(); ctx.arc(x, y - e.hy, 30, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  if (e.enraged) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,20,0.15)'; ctx.beginPath(); ctx.arc(x, y - e.hy, 34, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  for (const g of e.ghosts) { ctx.globalAlpha = Math.max(0, g.t * 2); drawWraith(ctx, g.x, g.y - e.fly, t, flip, false, true); }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(x + wob, y);
  if (k === 'knight') drawKnight(ctx, t, e, flip, fl);
  else if (k === 'grill') drawGrill(ctx, t, e, fl);
  else if (k === 'amp') drawAmp(ctx, t, e, fl);
  else drawWraith(ctx, 0, 0, t, flip, fl);
  ctx.restore();
  if (e.state === 'dizzy' && e.guard !== 'shield') for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; ctx.fillStyle = e.guard === 'break' ? '#7ac8ff' : '#ffe07a'; ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('★', x + Math.cos(a) * 14, y - e.hy * 2 - 6 + Math.sin(a) * 4); }
  if (e.guard === 'shield') { // hex-ish bubble
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(120,200,255,${0.6 + Math.sin(t * 6) * 0.2})`; ctx.fillStyle = 'rgba(80,160,255,0.12)'; ctx.lineWidth = 2;
    ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i * TAU) / 6 + t * 0.6; ctx.lineTo(x + Math.cos(a) * 30, y - e.hy + Math.sin(a) * 30); } ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
  }
  if (e.guard === 'open' || e.guard === 'break') { ctx.fillStyle = e.guard === 'break' ? '#7ac8ff' : '#ffe07a'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`×${e.guard === 'break' ? 3 : e.winMul}  ${Math.ceil(e.winT)}s`, x, y - e.hy * 2 - 16); }
  if (k === 'amp' && e.guard === 'open' && Math.random() < 0.4) G.spark(x + rand(-14, 14), y - 40, 1, '#ddd', 20, 0.8, 3, false, -30);
}
function drawKnight(ctx, t, e, flip, fl) {
  const s = flip ? -1 : 1, step = e.state === 'idle' ? Math.sin(t * 8) * 2 : 0, lean = e.lt ? 4 : 0, W = (c) => (fl ? '#fff' : c);
  ctx.scale(s, 1);
  R(ctx, -7, -8 + step, 5, 8 - step, W('#7a8090')); R(ctx, 2, -8 - step, 5, 8 + step, W('#7a8090')); R(ctx, -8, -2, 7, 2, W('#3a3a44')); R(ctx, 1, -2, 7, 2, W('#3a3a44'));
  ctx.save(); ctx.translate(lean, 0); ctx.rotate(lean * 0.03);
  R(ctx, -9, -26, 18, 19, W('#aab2c4')); R(ctx, -9, -26, 18, 3, W('#d8deea')); R(ctx, -9, -17, 18, 2, W('#7a8090')); R(ctx, 6, -26, 3, 19, W('#8a92a4')); // tin-can body
  R(ctx, -7, -40, 14, 14, W('#c0c8d8')); R(ctx, -7, -40, 14, 2, W('#e8eef8')); R(ctx, -2, -35, 10, 3, '#111'); // helmet + visor
  R(ctx, 0, -34, 2, 1, e.state === 'dizzy' ? '#ffe07a' : '#ff3a2a'); R(ctx, 4, -34, 2, 1, e.state === 'dizzy' ? '#ffe07a' : '#ff3a2a');
  P(ctx, [-4, -40, -9, -50, 2, -44, 6, -52, 4, -40], W('#e0303a')); // plume
  R(ctx, -14, -28, 7, 14, W('#3a5ab0')); R(ctx, -13, -27, 5, 12, W('#4a7ae0')); R(ctx, -11, -24, 1, 6, '#ffd84a'); R(ctx, -13, -21, 5, 1, '#ffd84a'); // shield
  const sw = e.state === 'spin' && e.st > 0.75 ? t * 20 : e.lt ? -0.2 : 0.6 + Math.sin(t * 3) * 0.1;
  ctx.save(); ctx.translate(9, -20); ctx.rotate(sw); R(ctx, 0, -1, 4, 3, W('#6a4a20')); R(ctx, 4, -3, 2, 7, W('#c9a14a')); R(ctx, 6, -1, 20, 3, W('#e8eef8')); R(ctx, 6, -1, 20, 1, '#fff'); ctx.restore();
  ctx.restore();
}
function drawGrill(ctx, t, e, fl) {
  const W = (c) => (fl ? '#fff' : c), fx = Math.cos(e.face), fy = Math.sin(e.face), front = fy > -0.35, hot = e.state === 'flame' && e.st > 0.8;
  R(ctx, -11, -6, 2, 6, W('#2a2a2a')); R(ctx, 9, -6, 2, 6, W('#2a2a2a')); R(ctx, -1, -5, 2, 5, W('#2a2a2a'));
  E(ctx, 0, -18, 17, 13, W('#222428')); E(ctx, 0, -21, 15, 10, W('#34363c')); E(ctx, -5, -26, 5, 3, '#ffffff22'); // kettle body
  E(ctx, 0, -31, 14, 4, W('#1a1a1c')); R(ctx, -1, -37, 2, 5, W('#888')); E(ctx, 0, -38, 3, 2, W('#aaa'));
  // chef hat
  R(ctx, -7, -46, 14, 8, W('#f4f4f4')); E(ctx, -5, -48, 5, 4, W('#fff')); E(ctx, 4, -49, 6, 5, W('#fff')); R(ctx, -7, -40, 14, 2, W('#d8d8d8'));
  const ox = fx * 6;
  if (front) { // glowing mouth grate + eyes
    R(ctx, ox - 8, -18, 16, 8, hot ? '#ffcf4a' : '#ff6a1a'); for (let i = 0; i < 4; i++) R(ctx, ox - 8 + i * 4, -18, 1, 8, '#2a1208');
    R(ctx, ox - 7, -27, 4, 3, '#ffcf4a'); R(ctx, ox + 3, -27, 4, 3, '#ffcf4a'); R(ctx, ox - 6, -26, 2, 2, '#111'); R(ctx, ox + 4, -26, 2, 2, '#111');
    R(ctx, ox - 8, -29, 5, 1, '#111'); R(ctx, ox + 3, -29, 5, 1, '#111');
  }
  if (!front || Math.abs(fx) > 0.5) { const bx = -fx * 9; E(ctx, bx, -20, 5, 6, `rgba(255,${150 + Math.sin(t * 8) * 60 | 0},40,0.95)`); for (let i = -1; i <= 1; i++) R(ctx, bx - 4, -21 + i * 3, 8, 1, '#5a2a08'); } // the weak spot
  // arms: spatula + tongs
  ctx.save(); ctx.translate(14, -20); ctx.rotate(e.state === 'spatula' ? -1.5 + e.st * 6 : Math.sin(t * 3) * 0.3); R(ctx, 0, 0, 10, 2, W('#888')); R(ctx, 9, -3, 6, 8, W('#c8c8d0')); ctx.restore();
  ctx.save(); ctx.translate(-14, -20); ctx.rotate(Math.PI + Math.sin(t * 3 + 1) * 0.3); R(ctx, 0, -1, 11, 1, W('#888')); R(ctx, 0, 1, 11, 1, W('#888')); ctx.restore();
  if (Math.random() < 0.15) { /* smoke */ ctx.fillStyle = '#ffffff33'; ctx.beginPath(); ctx.arc(rand(-4, 4), -54 - rand(8), 3, 0, TAU); ctx.fill(); }
}
function drawAmp(ctx, t, e, fl) {
  const W = (c) => (fl ? '#fff' : c), hot = e.guard === 'open', bump = e.state === 'notes' || e.state === 'waves' ? Math.abs(Math.sin(t * 16)) * 2 : 0;
  R(ctx, -14, -4, 4, 4, W('#222')); R(ctx, 10, -4, 4, 4, W('#222')); // legs
  R(ctx, -17, -44 - bump, 34, 40 + bump, W(hot ? '#5a1a14' : '#1c1c20')); R(ctx, -17, -44 - bump, 34, 2, '#ffffff33');
  R(ctx, -15, -36 - bump, 30, 30, W('#2e2a26')); for (let yy = -36; yy < -6; yy += 3) R(ctx, -15, yy - bump, 30, 1, '#00000055');
  R(ctx, -17, -44 - bump, 34, 8, W('#c9a14a')); for (let i = 0; i < 5; i++) E(ctx, -12 + i * 6, -40 - bump, 1.6, 1.6, '#222'); // control panel
  const pulse = 1 + (e.state === 'waves' || e.state === 'notes' ? Math.sin(t * 20) * 0.15 : 0);
  for (const cx of [-7, 7]) { E(ctx, cx, -20 - bump, 6 * pulse, 6 * pulse, W('#111')); E(ctx, cx, -20 - bump, 4 * pulse, 4 * pulse, W('#3a3a3a')); E(ctx, cx, -20 - bump, 1.8, 1.8, e.state === 'beam' || hot ? '#ff5a3a' : '#c08aff'); } // speaker eyes
  R(ctx, -12, -29 - bump, 8, 2, '#111'); R(ctx, 4, -29 - bump, 8, 2, '#111'); // angry brows
  R(ctx, -5, -10 - bump, 10, 3, '#c9a14a'); ctx.fillStyle = '#111'; ctx.font = 'bold 3px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('AMP', 0, -7.6 - bump);
  R(ctx, 17, -30, 6, 2, W('#333')); R(ctx, 22, -30, 2, 26, W('#333')); // cable tail
}
function drawWraith(ctx, x, y, t, flip, fl, ghost) {
  const W = (c) => (ghost ? '#6a3a8a' : fl ? '#fff' : c), a0 = ctx.globalAlpha;
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  for (let i = 0; i < 4; i++) E(ctx, Math.sin(t * 6 + i) * 3, -2 - i * 4, 6 - i, 3, W('#3a2a4a')); // steam tail
  R(ctx, -9, -30, 18, 16, W('#f0ece4')); E(ctx, 0, -14, 9, 3, W('#d8d2c8')); R(ctx, -9, -30, 18, 2, W('#ffffff'));
  E(ctx, 0, -30, 9, 3, W('#5a3218')); E(ctx, 2, -31, 4, 1, W('#8a5a30')); // coffee
  ctx.strokeStyle = W('#f0ece4'); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(11, -22, 5, -1.3, 1.3); ctx.stroke(); // handle
  R(ctx, -6, -25, 4, 3, '#2a0a2a'); R(ctx, 2, -25, 4, 3, '#2a0a2a'); R(ctx, -5, -24, 1, 1, '#ff5aff'); R(ctx, 3, -24, 1, 1, '#ff5aff'); R(ctx, -3, -19, 6, 1, '#2a0a2a');
  if (!ghost) for (let i = 0; i < 3; i++) { ctx.globalAlpha = a0 * 0.6 * (0.5 + 0.5 * Math.sin(t * 4 + i)); E(ctx, -4 + i * 4, -36 - ((t * 10 + i * 5) % 10), 1.5, 2.5, '#ffffff'); }
  ctx.globalAlpha = a0;
  ctx.restore();
}
export function drawPylon(G, ctx, e, t) {
  const x = e.x, y = e.y, fl = e.flash > 0;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,200,255,${0.2 + Math.sin(t * 5 + e.id) * 0.08})`; ctx.beginPath(); ctx.ellipse(x, y, 14, 6, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  if (e.pylon === 'tank') {
    R(ctx, x - 6, y - 20, 12, 20, fl ? '#fff' : '#d83a2a'); E(ctx, x, y - 20, 6, 3, fl ? '#fff' : '#e85a4a'); R(ctx, x - 6, y - 12, 12, 2, '#fff'); R(ctx, x - 2, y - 26, 4, 4, '#888'); R(ctx, x - 6, y - 20, 2, 20, '#ffffff33');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GAS', x, y - 5);
  } else {
    R(ctx, x - 1, y - 30, 2, 30, '#5a3a20'); R(ctx, x + 1, y - 29, 12, 9, fl ? '#fff' : '#3a5ab0'); R(ctx, x + 4, y - 27, 6, 5, '#ffd84a'); R(ctx, x + 6, y - 26, 2, 3, '#3a5ab0');
    E(ctx, x, y - 32, 3, 3, `hsl(${200 + Math.sin(t * 6) * 20},100%,70%)`);
  }
  const w = 22, by = y - 38;
  R(ctx, x - w / 2 - 1, by - 1, w + 2, 4, '#000'); R(ctx, x - w / 2, by, w * Math.max(0, e.hp / e.maxHp), 2, '#7ac8ff');
}
