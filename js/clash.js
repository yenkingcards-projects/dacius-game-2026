// Base Clash: your base vs a rival fort. Not real multiplayer: the rival is the game.
// Their fort has four turrets that shield its core; break the turrets, then smash the core to win.
// Every so often the core sends a wave of raiders down the lane at YOUR core. Two turrets of yours help,
// and standing next to your core repairs it. Halfway through their core, they call in a boss.
// Hooks in game.js: setupLevel (setupClash), updateSpawns (updateClash), updateEnemies (raiders aim at your core),
// hurt (clashTake), kill (clashProp / clashBossDown), draw (drawClashGround, drawClashProp, drawClashHud).
import { TAU, rand, pick, clamp } from './util.js';
import { TS } from './world.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';
import { BOSSES } from './levels.js';
import { CH } from './characters.js';
import { S as SP, spr, tint } from './sprites.js';
import { TROOPS, campDeck, cardLv, lvMul, baseLv, rivalLv } from './warcamp.js';

const HOME_HP = 1200;
// how hard you hit right now (base damage × upgrades × fire rate): foes made here scale to it, so a
// maxed-out hero and a fresh one both get a fair fight. Their shots hurt a share of YOUR max HP for the same reason.
const dps = (G) => { const p = G.p; return p.baseDmg * p.dmgMul * p.fireRate * Math.max(1, p.projectiles) * (1 + 0.08 * (G.lvl - 1)); };
const hit = (G, f) => G.p.maxHp * f * (1 + 0.03 * G.clash.wave);
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

export function setupClash(G) {
  const W = G.world, cy = (W.h / 2) * TS + 8, hpm = (G.mod.hpMul || 1) * dps(G) / 42; // 42 = a fresh hero
  const hh = HOME_HP * (1 + 0.15 * baseLv('walls')), home = { x: 4.5 * TS, y: cy, hp: hh, max: hh, hitT: -9 }, rv = rivalLv();
  const guns = [[10 * TS, cy - 4 * TS], [10 * TS, cy + 4 * TS], [15 * TS, cy - 2.5 * TS], [15 * TS, cy + 2.5 * TS]].slice(0, 2 + baseLv('extra')).map(([x, y]) => ({ x, y, cd: 0, a: 0, tr: null }));
  const S = (G.clash = { home, guns, wave: 0, waveT: 8, trickT: 6, queue: [], turrets: [], core: null, bossCalled: false, deaths: 0, shadow: null, shadowT: 30, shadowN: 0, status: '', gold: 0, rv, bolts: [], route: 'mid', last: null, hornT: 0, frzT: 0 });
  delete SP['hero@shadow']; tint('hero', 'hero@shadow', '#140a24', 0.84); // your own hero, gone dark
  const prop = (x, y, kind, hp, r) => {
    const e = G.spawnEnemy('imp', x, y);
    Object.assign(e, { prop: true, clash: kind, hp: hp * hpm, maxHp: hp * hpm, r, hy: kind === 'core' ? 22 : 14, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, poise: 0, scaleDrop: 0, ducks: 0, cd: rand(0.5, 1.5) });
    return e;
  };
  for (const [tx, ty] of [[55, -5], [55, 5], [61, -6], [61, 6]]) S.turrets.push(prop(tx * TS + 8, cy + ty * TS, 'turret', 900 * (1 + 0.1 * (rv - 1)), 9));
  S.core = prop(65 * TS, cy, 'core', 6500 * (1 + 0.1 * (rv - 1)), 18);
  dealHand(G);
}

// per frame (instead of normal spawning)
export function updateClash(G, dt) {
  const S = G.clash, p = G.p, H = S.home, up = S.turrets.filter((e) => !e.dead).length;
  // waves of raiders from their gate (they march out in a stream), plus flankers round the top and bottom
  S.waveT -= dt;
  if (S.waveT <= 0 && !S.core.dead) {
    S.wave++; S.waveT = Math.max(11, 19 - S.wave * 0.6);
    const big = S.wave % 4 === 0, n = Math.min(40, 6 + S.wave * 3 + (S.rv >> 1)) + (big ? 6 : 0);
    const table = [['imp', 5], ['bat', 2], ['slime', S.wave > 1 ? 3 : 0], ['skel', S.wave > 2 ? 3 : 0], ['whelp', S.wave > 4 ? 1.2 : 0], ['brute', S.wave > 3 ? 0.6 : 0]].filter((q) => q[1]);
    let tot = 0; for (const q of table) tot += q[1];
    for (let k = 0; k < n; k++) {
      let r = Math.random() * tot, type = table[0][0]; for (const q of table) { r -= q[1]; if (r <= 0) { type = q[0]; break; } }
      const side = S.wave > 2 && k % 4 === 3 ? (k % 8 === 3 ? -1 : 1) : 0; // from wave 3 a quarter come round the sides
      S.queue.push({ type, side, t: k * 0.28, elite: (big && k < 2) || (S.wave % 3 === 0 && k === 0) });
    }
    UI.banner(big ? `⚔️ BIG WAVE ${S.wave}` : `⚔️ WAVE ${S.wave}`, big ? 'A huge push is coming!' : 'Raiders are heading for your base!', 2000, 'dragon'); sfx.roar(); S.waveOn = true;
  }
  for (let i = S.queue.length - 1; i >= 0; i--) {
    const q = S.queue[i]; q.t -= dt; if (q.t > 0) continue; S.queue.splice(i, 1);
    if (G.enemies.length >= 220) continue;
    const y = q.side ? S.core.y + q.side * 14 * TS : S.core.y + rand(-2, 2) * TS, x = q.side ? 50 * TS : 60 * TS + rand(-10, 10);
    const e = G.spawnEnemy(q.type, x, y, q.elite, G.rollVariant(q.type)); e.raid = true;
  }
  // a few stragglers between waves keep the lane busy
  S.trickT -= dt;
  if (S.trickT <= 0 && !S.core.dead) { S.trickT = Math.max(2.5, 6 - S.wave * 0.3); S.queue.push({ type: pick(['imp', 'imp', 'bat', 'slime']), side: 0, t: 0 }); }
  updateShadowSpawn(G, dt);
  updateHand(G, dt); updateTroops(G, dt);
  if (S.waveOn && !S.queue.length && !G.enemies.some((e) => e.raid && !e.elite && !e.dead)) { // a wave beaten: supplies
    S.waveOn = false; G.pickups.push({ k: 'heart', x: p.x + 14, y: p.y, v: 25, mag: true, t: 0 });
    if (S.wave % 2 === 0) G.pickups.push({ k: 'chest', x: p.x - 14, y: p.y, v: 1, mag: true, t: 0 });
    S.gold += 10 + S.wave * 2; UI.toast(`📦 Wave beaten: supplies and 🪙 ${10 + S.wave * 2}`);
  }
  // Their towers: a troop in range always draws the fire. Nobody else there? Then it is you: a red line locks on,
  // and the bolt never misses (dash through it). Four of them put down any hero; each one in a row hits harder.
  if (S.frzT > 0) S.frzT -= dt;
  let aim = null, ad = 1e9; // one tower at a time goes for you, so it really is four shots
  for (const e of [...S.turrets, S.core]) { const d = Math.hypot(p.x - e.x, p.y - e.y) - (e.lock ? 30 : 0); if (!e.dead && d < ad) { ad = d; aim = e; } }
  for (const e of [...S.turrets, S.core]) {
    if (e.dead) continue;
    if (e.kick > 0) e.kick -= dt; if (e.tr && (e.tr.t -= dt) <= 0) e.tr = null;
    if (S.frzT > 0) { e.lock = 0; continue; }
    e.cd -= dt; const core = e.clash === 'core', d = Math.hypot(p.x - e.x, p.y - e.y), rng = core ? 190 : 200;
    if (turretTroop(G, e, rng)) { e.lock = 0; e.heat = 0; continue; }
    if (d > rng || e !== aim || (core && up)) { e.lock = 0; e.heat = Math.max(0, (e.heat || 0) - dt * 0.5); continue; }
    if (!e.lock) { e.lock = 0.01; e.cd = Math.max(e.cd, 0.9); if (G.time - (S.warnT || -9) > 8) { S.warnT = G.time; UI.toast('🎯 A tower is locked on YOU. Send troops in first!'); sfx.tick(); } }
    e.lock += dt;
    if (e.cd <= 0) { e.cd = core ? 1 : 1.25; e.kick = 0.15; S.bolts.push({ x: e.x, y: e.y - e.hy - 4, f: (core ? 0.28 : 0.25) * (1 + 0.15 * Math.min(4, e.heat || 0)) }); e.heat = (e.heat || 0) + 1; sfx.boom(); }
  }
  for (let i = S.bolts.length - 1; i >= 0; i--) {
    const b = S.bolts[i], dx = p.x - b.x, dy = p.y - 10 - p.zs - b.y, d = Math.hypot(dx, dy) || 1, st = 300 * dt;
    G.spark(b.x, b.y, 1, '#ff7a3a', 8, 0.3, 4, true);
    if (d <= st + 7) { S.bolts.splice(i, 1); p.inv = 0; G.damagePlayer((p.maxHp * b.f * (1 + 0.03 * S.wave)) / G.mod.dmgTaken + p.armor); G.burst(p.x, p.y - 10, 14, '#ff7a3a', 120, 0.5); G.shake = Math.max(G.shake, 6); } else { b.x += dx / d * st; b.y += dy / d * st; }
  }
  // your towers shell the nearest raider, with a small blast
  const dmg = dps(G) * 0.75 * (1 + 0.25 * baseLv('guns'));
  for (const t of S.guns) {
    t.cd -= dt; if (t.tr) { t.tr.t -= dt; if (t.tr.t <= 0) t.tr = null; }
    if (t.cd > 0) continue;
    let best = null, bd = 180 * 180;
    G.near(t.x, t.y, 180, (o) => { if (o.dead || o.prop) return; const d2 = (o.x - t.x) ** 2 + (o.y - t.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
    if (best) { t.cd = 0.6; t.a = Math.atan2(best.y - best.hy - t.y + 14, best.x - t.x); t.tr = { x: best.x, y: best.y - best.hy, t: 0.09 }; const { x, y } = best; G.hurt(best, dmg, { noText: true, raw: true }); G.near(x, y, 26, (o) => { if (o !== best && !o.prop && Math.hypot(o.x - x, o.y - y) < 26) G.hurt(o, dmg * 0.5, { noText: true, raw: true }); }); G.ring(x, y, 22, '#9af0ff'); sfx.hit(); }
  }
  // your core: raiders chew on it; stand next to it to repair
  if (Math.hypot(p.x - H.x, p.y - H.y) < 46 && H.hp < H.max) { H.hp = Math.min(H.max, H.hp + H.max * 0.033 * dt); if (Math.random() < dt * 8) G.spark(H.x + rand(-10, 10), H.y - 20, 1, '#5aff7a', 20, 0.6, 2, true, -40); }
  if (H.hp <= 0 && !S.lost) { S.lost = true; G.endLevel('dead'); UI.banner('🏠 YOUR BASE FELL', 'The raiders broke your core', 2600, 'dead'); }
  // the rival calls for help when its core is half gone
  if (!S.bossCalled && !up && S.core.hp < S.core.maxHp * 0.5) {
    S.bossCalled = true; const k = pick(['mossback', 'gnarlroot', 'hiss', 'chomp', 'croak', 'muckmaw', 'scorch', 'frost']);
    G.L.boss = k; G.L.bossMul = (dps(G) * 80) / BOSSES[k].hp; G.spawnBoss(); // about 80s of your fire, whoever turns up
  }
  S.status = `Wave ${S.wave} · 🪙 ${S.gold} · ${up ? `🛡️ ${up} turret${up > 1 ? 's' : ''} left` : '💥 core open!'}`;
}

// a raider touching your core (called from the enemy loop while it is heading there)
export function raidCore(G, e) {
  const H = G.clash.home;
  if (e.hitCd > 0) return;
  e.hitCd = 0.6; H.hp -= e.dmg * (e.elite ? 2 : 1); H.hitT = G.time;
  G.spark(H.x + rand(-8, 8), H.y - 16, 3, '#ff5a2a', 50, 0.4, 2, true);
  if (G.time - (H.warnT || -9) > 6) { H.warnT = G.time; UI.toast('🏠 Your base is under attack!'); }
}

// damage gate: their core is shielded while any turret stands
export function clashTake(G, e, d) {
  if (e.clash === 'core' && G.clash.turrets.some((q) => !q.dead)) {
    if (G.time - (G.clash.immT || -9) > 0.6) { G.clash.immT = G.time; G.text(e.x, e.y - e.hy - 14, 0, '#7ac8ff', false, '🛡️ BREAK THE TURRETS'); }
    return 0;
  }
  return d;
}

// a turret or their core died
export function clashProp(G, e) {
  G.burst(e.x, e.y - 12, 30, '#ff8a2a', 160, 0.8); G.ring(e.x, e.y, 44, '#ffcf4a'); sfx.boom(); G.shake = Math.max(G.shake, 7);
  G.clash.gold += e.clash === 'core' ? 60 : 25;
  if (e.clash === 'core') { G.scales += 8; G.endLevel('clear'); UI.banner('🏰 RIVAL BASE DESTROYED!', 'Victory!', 3000, 'win'); return; }
  G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: false, t: 0 }, { k: 'heart', x: e.x + 10, y: e.y, v: 20, mag: false, t: 0 });
  const left = G.clash.turrets.filter((q) => !q.dead).length;
  if (left) UI.toast(`🗼 Tower down! 🪙 +25 · ${left} left`); else { UI.banner('🛡️ SHIELD DOWN', 'Their core is open. Smash it!', 2600, 'win'); sfx.level(); }
}

// their boss is beaten: the clash goes on
export function clashBossDown(G, e) {
  G.boss = null; G.bossDone = true; G.scales += 4; G.clash.gold += 50; UI.bossBar(false); G.shake = 12; sfx.roar();
  G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: true, t: 0 }, { k: 'chest', x: e.x + 12, y: e.y, v: 1, mag: true, t: 0 });
  UI.banner(`${e.cfg.short} DOWN!`, 'Now finish their core', 2400, 'win');
}

// your base, drawn on the ground layer
export function drawClashGround(G, ctx, t) {
  const S = G.clash; if (!S) return;
  const H = S.home, hurt = G.time - H.hitT < 0.15, c = CH.color || '#5aff7a';
  E(ctx, H.x, H.y, 26, 10, '#00000055');
  R(ctx, H.x - 18, H.y - 24, 36, 24, hurt ? '#fff' : '#5a6a7a'); R(ctx, H.x - 18, H.y - 24, 36, 3, '#8a9aaa');
  for (let k = 0; k < 4; k++) R(ctx, H.x - 18 + k * 10, H.y - 30, 6, 6, '#5a6a7a');
  R(ctx, H.x - 5, H.y - 10, 10, 10, '#2a1a14');
  ctx.globalCompositeOperation = 'lighter'; E(ctx, H.x, H.y - 38, 8 + Math.sin(t * 3), 8 + Math.sin(t * 3), c + '44'); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(H.x, H.y - 46); ctx.lineTo(H.x + 5, H.y - 38); ctx.lineTo(H.x, H.y - 30); ctx.lineTo(H.x - 5, H.y - 38); ctx.fill();
  bar(ctx, H.x, H.y - 52, 40, H.hp / H.max, '#5aff7a');
  for (const g of S.guns) {
    E(ctx, g.x, g.y, 9, 4, '#00000055'); R(ctx, g.x - 6, g.y - 12, 12, 12, '#4a5a6a'); R(ctx, g.x - 6, g.y - 12, 12, 2, '#7a8a9a');
    ctx.strokeStyle = '#2a3440'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(g.x, g.y - 14); ctx.lineTo(g.x + Math.cos(g.a) * 11, g.y - 14 + Math.sin(g.a) * 11); ctx.stroke();
    E(ctx, g.x, g.y - 14, 4, 4, '#3ac0ff');
    if (g.tr) { ctx.strokeStyle = '#9af0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(g.x + Math.cos(g.a) * 11, g.y - 14 + Math.sin(g.a) * 11); ctx.lineTo(g.tr.x, g.tr.y); ctx.stroke(); }
  }
  drawTroops(G, ctx, t);
}
const bar = (ctx, x, y, w, f, col) => { R(ctx, x - w / 2 - 1, y - 1, w + 2, 4, '#000'); R(ctx, x - w / 2, y, w * clamp(f, 0, 1), 2, col); };

// their turrets and core (enemy props)
export function drawClashProp(G, ctx, e, t) {
  const x = e.x, y = e.y, fl = e.flash > 0, k = e.kick > 0 ? 1 : 0;
  E(ctx, x, y, e.r + 6, 6, '#00000066');
  if (e.clash === 'core') {
    const sh = G.clash.turrets.some((q) => !q.dead);
    R(ctx, x - 20, y - 26, 40, 26, fl ? '#fff' : '#6a2a2a'); R(ctx, x - 20, y - 26, 40, 3, '#9a4a3a');
    for (let n = 0; n < 4; n++) R(ctx, x - 20 + n * 11, y - 32, 6, 6, '#6a2a2a');
    E(ctx, x, y - 42, 9, 9, fl ? '#fff' : '#ff3a3a'); E(ctx, x - 2, y - 45, 3, 3, '#ffb0a0');
    if (sh) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(120,200,255,${0.4 + Math.sin(t * 5) * 0.15})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 24, 30, 34, 0, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
    bar(ctx, x, y - 60, 46, e.hp / e.maxHp, '#ff5a3a');
    return;
  }
  const a = Math.atan2(G.p.y - y, G.p.x - x);
  if (e.lock) { ctx.strokeStyle = `rgba(255,60,50,${0.35 + 0.35 * Math.sin(t * 14)})`; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(G.p.x, G.p.y - 10 - G.p.zs); ctx.stroke(); ctx.setLineDash([]); }
  ctx.strokeStyle = 'rgba(255,110,80,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 200, 200, 0, 0, TAU); ctx.stroke();
  R(ctx, x - 7, y - 14, 14, 14, fl ? '#fff' : '#5a3a3a'); R(ctx, x - 7, y - 14, 14, 2, '#8a5a4a');
  ctx.strokeStyle = '#2a1414'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + Math.cos(a) * (12 - k * 4), y - 17 + Math.sin(a) * (12 - k * 4)); ctx.stroke();
  E(ctx, x, y - 17, 5, 5, fl ? '#fff' : '#ff5a3a');
  if (e.tr) { ctx.strokeStyle = '#ff8a5a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(e.tr.x, e.tr.y); ctx.stroke(); }
  bar(ctx, x, y - 30, 22, e.hp / e.maxHp, '#ff8a3a');
}

// screen-space bars: your base and theirs
export function drawClashHud(G, ctx, W, H) {
  const S = G.clash; if (!S) return;
  const w = Math.min(150, W * 0.3), y = innerHeight < 460 ? 57 : 44, x1 = W / 2 - w - 6, x2 = W / 2 + 6;
  const row = (x, label, f, col) => {
    R(ctx, x - 1, y - 1, w + 2, 7, '#000000aa'); R(ctx, x, y, w * clamp(f, 0, 1), 5, col);
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#000'; itext(ctx, label, x + 1, y - 2); ctx.fillStyle = '#fff'; itext(ctx, label, x, y - 3);
  };
  row(x1, '🏠 YOUR BASE', S.home.hp / S.home.max, G.time - S.home.hitT < 0.3 ? '#ffcf4a' : '#5aff7a');
  row(x2, '🏰 RIVAL BASE', S.core.hp / S.core.maxHp, '#ff5a3a');
  if (!S.core.dead && S.waveT < 6) { ctx.textAlign = 'center'; ctx.fillStyle = '#ffcf4a'; ctx.font = 'bold 9px Rubik, sans-serif'; itext(ctx, `Next wave in ${Math.ceil(S.waveT)}`, W / 2, y + 18); }
}

// ───────── the Shadow: a dark copy of your own hero that hunts YOU, not your base ─────────
// It walks you down, dashes at you, throws shadow bolts and slams the ground. Beat it and it comes back
// later, stronger. Its hits take a share of your max HP, so it stays scary however strong you get.
function updateShadowSpawn(G, dt) {
  const S = G.clash;
  if (S.shadow && !S.shadow.dead) return;
  if (S.core.dead) return;
  S.shadowT -= dt;
  if (S.shadowT > 0) return;
  const p = G.p, x = 58 * TS, y = S.core.y, hp = dps(G) * 32 * (1 + 0.45 * S.shadowN);
  const e = G.spawnEnemy('skel', x, y);
  Object.assign(e, { shadow: true, spr: 'hero@shadow', hp, maxHp: hp, r: 7, hy: 18, xp: 60, dmg: 0, spd: p.speed * 0.82, lunge: 0, poise: 0.15, scaleDrop: 1, ducks: 0, st: 0, mv: 'walk', cool: 2.5, scale: 1 });
  S.shadow = e; S.shadowN++;
  UI.banner(`🌑 SHADOW ${CH.short.toUpperCase()}`, S.shadowN > 1 ? 'It\'s back, and stronger.' : 'It wears your face. It is coming for YOU.', 2800, 'dead');
  sfx.roar(); G.shake = Math.max(G.shake, 6);
}
export function updateShadow(G, e, dt) {
  const p = G.p, W = G.world, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
  e.st += dt; e.hitCd -= dt; e.cool -= dt;
  const go = (sp) => { const f = d > 24 && W.steer(e.x, e.y); const ux = f ? f[0] : dx / d, uy = f ? f[1] : dy / d; e.x += (ux * sp + e.kx) * dt; e.y += (uy * sp + e.ky) * dt; };
  e.kx *= 0.85; e.ky *= 0.85;
  if (e.mv === 'walk') {
    go(Math.max(e.spd, p.speed * 0.82)); // keeps pace with your speed upgrades
    if (e.cool <= 0) { e.mv = d < 70 ? 'slam' : d < 200 ? pick(['dash', 'dash', 'bolts']) : 'bolts'; e.st = 0; e.la = a; }
  } else if (e.mv === 'dash') { // lines up (you see the red line), then rushes through
    if (e.st < 0.55) e.la = e.st < 0.4 ? a : e.la;
    else if (e.st < 0.9) { e.x += Math.cos(e.la) * 340 * dt; e.y += Math.sin(e.la) * 340 * dt; if (Math.random() < 0.8) G.spark(e.x, e.y - 10, 1, '#8a4aff', 10, 0.4, 3, true); if (d < e.r + p.r + 6 && !e.hitDash) { e.hitDash = true; G.damagePlayer(p.maxHp * 0.2); } }
    else { e.mv = 'walk'; e.cool = rand(1.6, 2.4); e.hitDash = false; }
  } else if (e.mv === 'bolts') {
    go(e.spd * 0.3);
    if (e.st > 0.4 && !e.fired) { e.fired = true; for (let k = -2; k <= 2; k++) G.fireball(e.x, e.y - 14, a + k * 0.2, 150, p.maxHp * 0.07); sfx.boom(); }
    if (e.st > 0.9) { e.mv = 'walk'; e.cool = rand(1.6, 2.4); e.fired = false; }
  } else if (e.mv === 'slam') { // a ring warns, then a shadow burst
    if (e.st > 0.7 && !e.fired) {
      e.fired = true; G.ring(e.x, e.y, 64, '#8a4aff'); G.burst(e.x, e.y - 6, 20, '#5a2aa0', 140, 0.6); G.shake = Math.max(G.shake, 5); sfx.boom();
      if (d < 64) G.damagePlayer(p.maxHp * 0.16);
    }
    if (e.st > 1.1) { e.mv = 'walk'; e.cool = rand(1.6, 2.4); e.fired = false; }
  }
  W.collide(e);
  if (d < e.r + p.r + 2 && e.hitCd <= 0 && e.mv !== 'dash') { G.damagePlayer(p.maxHp * 0.1); e.hitCd = 0.8; }
}
export function shadowDown(G, e) {
  const S = G.clash; S.shadowT = 40;
  G.burst(e.x, e.y - 12, 40, '#8a4aff', 180, 0.9); G.ring(e.x, e.y, 60, '#c08aff'); G.shake = 10; sfx.roar();
  G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: true, t: 0 }); G.heal(G.p.maxHp * 0.3, true);
  UI.banner('🌑 SHADOW FADES', 'It will be back…', 2200, 'win');
}
export function drawShadow(G, ctx, e, t) {
  const y = e.y, flip = G.p.x < e.x, fr = Math.floor(t * 8) % 2;
  if (e.mv === 'dash' && e.st < 0.55) { ctx.globalAlpha = 0.35 + (e.st / 0.55) * 0.4; ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(e.x, y); ctx.lineTo(e.x + Math.cos(e.la) * 190, y + Math.sin(e.la) * 190); ctx.stroke(); ctx.globalAlpha = 1; }
  if (e.mv === 'slam' && !e.fired) { ctx.globalAlpha = 0.25 + (e.st / 0.7) * 0.4; ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, y, 64, 26, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.globalCompositeOperation = 'lighter'; E(ctx, e.x, y - 12, 16 + Math.sin(t * 4) * 2, 20, '#5a2aa033'); ctx.globalCompositeOperation = 'source-over';
  E(ctx, e.x, y + 1, 9, 3.5, '#000000aa');
  spr(ctx, 'hero@shadow', e.x, y + 1, e.mv === 'walk' ? fr : 0, flip, e.flash > 0);
  const ex = e.x + (flip ? -2 : 2); R(ctx, ex - 3, y - 22, 2, 1, '#ff3a5a'); R(ctx, ex + 1, y - 22, 2, 1, '#ff3a5a'); // red eyes
  if (Math.random() < 0.35) G.spark(e.x + rand(-6, 6), y - rand(4, 24), 1, '#7a3ad0', 8, 0.6, 2, true, -30);
  bar(ctx, e.x, y - 36, 30, e.hp / e.maxHp, '#a05aff');
}

// you went down: back at your base, and your base pays a little for it
export function clashRespawn(G) {
  const S = G.clash, p = G.p, H = S.home;
  S.deaths++; H.hp -= H.max * 0.1; H.hitT = G.time;
  G.burst(p.x, p.y - 10, 30, '#ffffff', 140, 0.8);
  Object.assign(p, { hp: p.maxHp, inv: 3, x: H.x + 34, y: H.y + 4, lv: 0, zs: 0, mv: null, jump: null, dashT: 0 });
  G.cam.x = p.x; G.cam.y = p.y; G.ebullets.length = 0;
  if (S.shadow && !S.shadow.dead) { S.shadow.x = 58 * TS; S.shadow.y = S.core.y; S.shadow.mv = 'walk'; S.shadow.cool = 3; } // it has to walk back to you
  G.ring(p.x, p.y, 40, '#5aff7a'); sfx.heart();
  UI.banner('💫 BACK AT YOUR BASE', `Your base took a hit while you were down (${S.deaths} down so far)`, 2200, 'win');
}

// ───────── your card hand: ⚡ energy fills up, spend it on troops, spells and a cannon ─────────
// 8 cards cycle through a hand of 4 (the one you play goes to the back). Tap a card or press 1-4.
// Troops drop where you stand and march on their fort; their turrets shoot troops before you.
// Once every turret is down, energy fills twice as fast.
const D = (G, f) => dps(G) * f;
const SPELLS = { firework, bell, repair, storm, horn, mirror };
// where the next troops go: three ways in, guard the base, or stay with you
const ROUTES = [['top', '⬆️', 'High road'], ['mid', '➡️', 'Centre'], ['low', '⬇️', 'Low road'], ['def', '🛡️', 'Guard'], ['me', '🚩', 'With me']];
const EMAX = 10;
let cur = null; // the game while a Base Clash is on (for the key handler)
addEventListener('keydown', (e) => { const i = '1234'.indexOf(e.key); if (i >= 0 && cur && cur.clash && !cur.busy && !cur.paused) play(cur, i); else if (e.key === '5' && cur && cur.clash) { const k = ROUTES.findIndex((r) => r[0] === cur.clash.route); setRoute(cur, ROUTES[(k + 1) % 5][0]); } });
function setRoute(G, r) { G.clash.route = r; document.querySelectorAll('#clashHand .ch-way button').forEach((b) => { b.classList.toggle('on', b.dataset.r === r); b.setAttribute('aria-pressed', b.dataset.r === r); }); sfx.tick(); }

function dealHand(G) {
  const S = G.clash, deck = campDeck().sort(() => Math.random() - 0.5);
  Object.assign(S, { hand: deck.slice(0, 4), next: deck[4], cycle: deck.slice(5), en: 5, double: false, troops: [], fx: [], handKey: '' });
  cur = G;
  let el = document.getElementById('clashHand');
  if (!el) {
    el = document.createElement('div'); el.id = 'clashHand';
    el.innerHTML = `<div class="ch-way" role="group" aria-label="Where troops go">${ROUTES.map(([r, ic, n]) => `<button data-r="${r}" aria-label="${n}">${ic}<small>${n}</small></button>`).join('')}</div><div class="ch-row"></div><div class="ch-next"><small>NEXT</small><span></span></div><div class="ch-en"><i></i><b></b></div>`;
    document.getElementById('hud').appendChild(el);
    el.querySelector('.ch-row').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && cur) { e.preventDefault(); play(cur, +b.dataset.i); } });
    el.querySelector('.ch-way').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && cur) { e.preventDefault(); setRoute(cur, b.dataset.r); } });
  }
  el.classList.remove('hidden'); setRoute(G, 'mid');
}
export function hideHand() { cur = null; const el = document.getElementById('clashHand'); if (el) el.classList.add('hidden'); }

function play(G, i) {
  const S = G.clash, id = S.hand[i], c = TROOPS[id];
  if (!c || S.core.dead || S.lost || G.p.dead) return false;
  if (S.en < c.cost) { UI.toast(`⚡ ${c.name} needs ${c.cost} energy`); return false; }
  if (c.spell === 'mirror' && !S.last) { UI.toast('🪞 Play a troop card first'); return false; }
  S.en -= c.cost; if (c.unit) { drop(G, id); S.last = id; } else SPELLS[c.spell](G, lvMul(id)); S.cycle.push(id); S.hand[i] = S.next; S.next = S.cycle.shift();
  G.text(G.p.x, G.p.y - 34, 0, '#ffe07a', true, `${c.icon} ${c.name}`); sfx.card();
  return true;
}

function drop(G, id, at = G.p, n = 0) {
  const S = G.clash, u = TROOPS[id].unit, m = lvMul(id), N = n || u.n, ox = at === G.p ? 18 : 0;
  if (S.troops.length > 48) S.troops.splice(0, S.troops.length - 48); // keep the field light: the oldest troops step aside
  for (let k = 0; k < N; k++) {
    const a = (k / N) * TAU, rr = N > 1 ? 12 + N : 0;
    S.troops.push({ ...u, kind: id, lv: cardLv(id), x: at.x + ox + Math.cos(a) * rr, y: at.y + Math.sin(a) * rr, r: u.r || 5, dmg: D(G, u.dmg) * m, taken: u.taken / m, hp: 100, max: 100, cd: 0.3, flash: 0, sw: 0, face: 1, route: S.route, way: 0, life0: u.life, ph: Math.random() * 9 });
  }
  if (!n) G.ring(at.x + ox, at.y, 26, '#ffe07a');
}
function mirror(G) { drop(G, G.clash.last); }
function horn(G) { G.clash.hornT = 7; G.ring(G.p.x, G.p.y, 120, '#ffcf4a'); sfx.infinite(); UI.toast('📯 CHARGE!'); }
function storm(G, m) {
  const S = G.clash, p = G.p, near = (e) => Math.hypot(e.x - p.x, e.y - p.y), tw = [...S.turrets, S.core].filter((e) => !e.dead && near(e) < 300 && !clashShut(G, e)).sort((a, b) => near(a) - near(b));
  const rd = G.enemies.filter((e) => !e.dead && !e.prop && near(e) < 280).sort((a, b) => b.hp - a.hp);
  for (const e of [...tw, ...rd].slice(0, 3)) { const pts = [[e.x + rand(-16, 16), e.y - 170]]; for (let k = 1; k < 6; k++) pts.push([e.x + (k < 5 ? rand(-10, 10) : 0), e.y - 170 + k * 34]); G.bolts.push({ pts, t: 0.25, c: '#e0d8ff', w: 3 }); G.hurt(e, D(G, 4) * m, { raw: true }); G.ring(e.x, e.y, 30, '#c0b0ff'); }
  sfx.boom(); G.shake = Math.max(G.shake, 6);
}
const clashShut = (G, e) => e.clash === 'core' && G.clash.turrets.some((q) => !q.dead);
function firework(G, m) {
  const S = G.clash, p = G.p, raid = G.enemies.filter((e) => !e.dead && !e.prop && Math.hypot(e.x - p.x, e.y - p.y) < 260);
  let best = null, bn = 0;
  for (const e of raid) { let n = 0; for (const o of raid) if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 2500) n++; if (n > bn) { bn = n; best = e; } }
  if (!best) for (const e of [...S.turrets, S.core]) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 280) { best = e; break; }
  const x = best ? best.x : p.x + 70, y = best ? best.y : p.y;
  S.fx.push({ x, y, t: 0.6, dmg: D(G, 3) * m });
}
function bell(G) {
  const p = G.p; let n = 0;
  G.near(p.x, p.y, 160, (o) => { if (!o.prop && !o.boss && !o.dead) { o.frz = Math.max(o.frz || 0, G.time + 3); n++; } });
  G.ring(p.x, p.y, 160, '#9ae8ff'); G.ring(p.x, p.y, 100, '#d8f8ff'); sfx.heart();
  G.clash.frzT = 3;
  if (n) UI.toast(`🔔 ${n} foe${n > 1 ? 's' : ''} frozen`);
}
function repair(G) {
  const H = G.clash.home; H.hp = Math.min(H.max, H.hp + H.max * 0.2); G.heal(G.p.maxHp * 0.15);
  G.spark(H.x, H.y - 20, 14, '#5aff7a', 60, 0.7, 2, true, -40); UI.toast('🔧 Base repaired');
}

// What a troop goes for. Fighters take on raiders in reach, siege and tanks only see buildings, guards stay home, "with me" stays close.
function troopTarget(G, a) {
  const S = G.clash, stay = a.route === 'def' || a.route === 'me';
  if (!a.bld || stay) {
    let tg = null, bd = Math.max(a.range || 60, stay ? 110 : 0) + 30, top = -1;
    G.near(a.x, a.y, bd, (o) => { if (o.prop || o.dead) return; const d = Math.hypot(o.x - a.x, o.y - a.y); if (a.elite ? d < bd && o.hp > top : d < (tg ? top : bd)) { top = a.elite ? o.hp : d; tg = o; } });
    if (tg) return tg;
  }
  let tg = null, bd = a.route === 'def' ? 0 : a.route === 'me' ? 150 : 1e9;
  for (const e of S.turrets) if (!e.dead) { const d = Math.hypot(e.x - a.x, e.y - a.y); if (d < bd) { bd = d; tg = e; } }
  if (!tg && !S.core.dead && !clashShut(G, S.core) && Math.hypot(S.core.x - a.x, S.core.y - a.y) < bd) tg = S.core;
  return tg;
}
// healers and drummers tag along with the closest fighting troop
function escort(G, a) { let b = null, bd = 1e9; for (const o of G.clash.troops) if (!o.heal && !o.drum && !o.fixed) { const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; b = o; } } return b || G.p; }
function updateTroops(G, dt) {
  const S = G.clash, W = G.world, gx = 57 * TS, cy = (W.h / 2) * TS + 8, drums = S.troops.filter((o) => o.drum), p = G.p;
  if (S.hornT > 0) S.hornT -= dt;
  for (let i = S.troops.length - 1; i >= 0; i--) {
    const a = S.troops[i]; a.cd -= dt; a.flash -= dt; a.sw -= dt; if (a.tr && (a.tr.t -= dt) <= 0) a.tr = null;
    if (a.life !== undefined && (a.life -= dt) <= 0) a.hp = 0;
    if (a.hp <= 0) { G.spark(a.x, a.y - 4, 8, '#ffd23a', 60, 0.4, 2, true); S.troops.splice(i, 1); continue; }
    const pep = (S.hornT > 0 ? 1.6 : 1) * (drums.some((o) => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < o.drum) ? 1.4 : 1);
    if (a.hatch) { if (a.cd <= 0) { a.cd = a.rate; const r0 = S.route; S.route = a.route; drop(G, 'rush', a, 1); S.route = r0; } continue; }
    let gx1, gy1, stop = 0;
    if (a.heal || a.drum) {
      if (a.heal && a.cd <= 0) { a.cd = a.rate; let any = false; for (const o of S.troops) if (o !== a && o.hp < o.max && Math.hypot(o.x - a.x, o.y - a.y) < a.range + 20) { o.hp = Math.min(o.max, o.hp + o.max * a.heal * lvMul('medic')); any = true; } if (Math.hypot(p.x - a.x, p.y - a.y) < a.range && p.hp < p.maxHp) { G.heal(p.maxHp * 0.02, true); any = true; } if (any) G.ring(a.x, a.y, a.range, '#7aff9a'); }
      const b = escort(G, a); gx1 = b.x - 14; gy1 = b.y; stop = 16;
    } else {
      const tg = troopTarget(G, a);
      if (tg) {
        const d = Math.hypot(tg.x - a.x, tg.y - a.y), reach = a.range || a.r + (tg.r || 8) + 6;
        if (d < reach) {
          a.face = tg.x < a.x ? -1 : 1;
          if (a.cd <= 0) {
            a.cd = a.rate; a.sw = 0.15; a.sneak = false; if (a.range) a.tr = { x: tg.x, y: tg.y - (tg.hy || 8), t: 0.1 };
            const dm = a.dmg * pep, { x, y } = tg; G.hurt(tg, dm, { noText: true, raw: true });
            const sp = a.splash || a.boom; if (sp) { G.near(x, y, sp, (o) => { if (o !== tg && !o.prop && Math.hypot(o.x - x, o.y - y) < sp) G.hurt(o, dm * 0.6, { noText: true, raw: true }); }); G.ring(x, y, sp, a.kind === 'wizard' ? '#c08aff' : '#ff9a4a'); if (a.boom || a.r > 7) sfx.boom(); }
            if (a.boom) { a.hp = 0; G.burst(x, y - 8, 24, '#ff8a2a', 150, 0.7); }
          }
          continue;
        }
      }
      if (a.fixed) continue;
      const side = a.route === 'top' ? cy - 9 * TS : a.route === 'low' ? cy + 8 * TS : 0;
      if (tg && (!tg.prop || !side || a.way > 1)) { gx1 = tg.x; gy1 = tg.y; }
      else if (a.route === 'me') { gx1 = p.x + Math.cos(a.ph * 4) * 26; gy1 = p.y + Math.sin(a.ph * 4) * 20; stop = 8; }
      else if (a.route === 'def') { gx1 = 13 * TS + Math.cos(a.ph * 4) * 30; gy1 = cy + Math.sin(a.ph * 4) * 46; stop = 8; }
      else if (side) { if (a.way === 0 && a.x > 12 * TS && Math.abs(a.y - side) < 14) a.way = 1; if (a.way === 1 && a.x > 50 * TS) a.way = 2; gx1 = a.way ? 53 * TS : Math.max(a.x + 30, 14 * TS); gy1 = side; if (a.way > 1 && !tg) continue; }
      else if (tg) { gx1 = tg.x; gy1 = tg.y; } else continue;
      if (!a.fly && gx1 > gx && a.x < gx + 8 && Math.abs(a.y - cy) > 2.5 * TS) { gx1 = gx - 8; gy1 = cy; } // into the fort by the gate
      else if (!a.fly && gx1 < gx && a.x > gx + 8 && Math.abs(a.y - cy) > 2.5 * TS) { gx1 = gx + 12; gy1 = cy; } // and out again
    }
    const dx = gx1 - a.x, dy = gy1 - a.y, l = Math.hypot(dx, dy) || 1; if (l < stop) continue;
    const sp = a.spd * (pep > 1 ? 1.3 : 1) * dt; a.x += (dx / l) * sp; a.y += (dy / l) * sp; a.face = dx < 0 ? -1 : 1;
    if (!a.fly) W.collide(a);
  }
  for (let i = S.fx.length - 1; i >= 0; i--) {
    const f = S.fx[i]; f.t -= dt; if (f.t > 0) continue; S.fx.splice(i, 1);
    G.near(f.x, f.y, 64, (o) => { if (!o.dead) G.hurt(o, o.prop || o.boss ? f.dmg * 0.4 : f.dmg, { raw: true }); });
    G.burst(f.x, f.y - 8, 40, '#ff6ad8', 200, 0.8); G.burst(f.x, f.y - 8, 30, '#ffe07a', 160, 0.7); G.ring(f.x, f.y, 64, '#ff9ae8'); sfx.boom(); G.shake = Math.max(G.shake, 5);
  }
}
// raiders pick a fight with a troop in their way, else head for your core (called from game.js)
export function clashGoal(G, e) {
  const S = G.clash; let best = null, bd = 56;
  for (const a of S.troops || []) { if (a.fly && !e.fly && !e.shoot) continue; const d = Math.hypot(a.x - e.x, a.y - e.y) - (a.taunt ? 50 : 0); if (d < bd) { bd = d; best = a; } }
  return best || S.home;
}
export function clashHit(G, e, T) {
  if (!T.kind) return raidCore(G, e);
  if (e.hitCd > 0) return;
  e.hitCd = 0.6; T.hp -= T.max * T.taken * (e.elite ? 2 : 1); T.flash = 0.1;
}
// a troop in range always takes the tower's shot before you do; taunting ones first, ninjas never until they strike
function turretTroop(G, e, rng) {
  let a = null, bd = 1e9;
  for (const o of G.clash.troops) { if (o.sneak) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < rng && d - (o.taunt ? 500 : 0) < bd) { bd = d - (o.taunt ? 500 : 0); a = o; } }
  if (!a) return false;
  if (e.cd <= 0) { e.cd = e.clash === 'core' ? 0.8 : 1; e.kick = 0.1; a.hp -= a.max * a.taken * 1.5; a.flash = 0.12; e.tr = { x: a.x, y: a.y - (a.fly ? 18 : 4), t: 0.1 }; }
  return true;
}
function updateHand(G, dt) {
  const S = G.clash, el = document.getElementById('clashHand'); if (!el) return;
  const up = S.turrets.some((q) => !q.dead);
  if (!up && !S.double) { S.double = true; UI.toast('⚡ DOUBLE ENERGY: their shield is down!'); }
  S.en = Math.min(EMAX, S.en + (dt / (S.double ? 1.2 : 2.4)) * (1 + 0.05 * baseLv('power')));
  const fill = (S.enFill = (S.enFill && S.enFill.isConnected && S.enFill) || el.querySelector('.ch-en i')), sx = (S.en / EMAX).toFixed(3);
  if (sx !== S.enSx) { S.enSx = sx; fill.style.transform = `scaleX(${sx})`; } // transform only: no layout every frame
  const key = S.hand.join() + '|' + S.next, n = Math.floor(S.en);
  if (key !== S.handKey) { // rebuild the cards only when the hand changes
    S.handKey = key; S.enShown = -1;
    el.querySelector('.ch-row').innerHTML = S.hand.map((id, i) => { const c = TROOPS[id]; return `<button data-i="${i}" aria-label="${c.name}, ${c.cost} energy"><em>${c.cost}</em><span>${c.icon}</span><small>${c.name}</small><i class="lv">${cardLv(id)}</i><kbd>${i + 1}</kbd></button>`; }).join('');
    el.querySelector('.ch-next span').textContent = TROOPS[S.next].icon;
  }
  if (n === S.enShown) return;
  S.enShown = n;
  el.querySelectorAll('.ch-row button').forEach((b, i) => b.classList.toggle('poor', n < TROOPS[S.hand[i]].cost));
  el.querySelector('.ch-en b').textContent = `⚡ ${n}`;
  el.classList.toggle('dbl', S.double);
}
function drawTroops(G, ctx, t) {
  const S = G.clash;
  for (const f of S.fx) { // a firework on its way down: a shrinking target ring and the rocket
    const k = f.t / 0.6; ctx.strokeStyle = '#ff6ad8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 64 * (0.3 + 0.7 * k), 0, TAU); ctx.stroke();
    R(ctx, f.x - 2, f.y - 8 - k * 120, 4, 10, '#ff3a6a'); E(ctx, f.x, f.y - k * 120 + 4, 3, 5, '#ffe07a');
  }
  for (const b of S.bolts) { ctx.globalCompositeOperation = 'lighter'; E(ctx, b.x, b.y, 9, 9, '#ff5a1a66'); E(ctx, b.x, b.y, 5, 5, '#ffb04a'); E(ctx, b.x, b.y, 2.5, 2.5, '#ffffff'); ctx.globalCompositeOperation = 'source-over'; }
  for (const a of S.troops) {
    if (S.hornT > 0) { ctx.globalAlpha = 0.5; E(ctx, a.x, a.y, a.r + 4, (a.r + 4) * 0.45, '#ffcf4a'); ctx.globalAlpha = 1; }
    if (a.drum) { ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 8); ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(a.x, a.y, a.drum, a.drum * 0.6, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    const top = drawTroop(ctx, a, t);
    if (a.tr) { ctx.strokeStyle = { cannon: '#ffcf4a', wizard: '#c08aff', sniper: '#ffffff' }[a.kind] || '#c8f08a'; ctx.lineWidth = a.kind === 'wizard' ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(a.x, a.y - 10); ctx.lineTo(a.tr.x, a.tr.y); ctx.stroke(); }
    if (a.hp < a.max && a.kind !== 'rush' && a.kind !== 'bees') { const w = a.r > 7 ? 18 : 12; R(ctx, a.x - w / 2 - 1, a.y - top - 5, w + 2, 4, '#000'); R(ctx, a.x - w / 2, a.y - top - 4, w * (a.hp / a.max), 2, '#5aff7a'); }
    if (a.life !== undefined) { R(ctx, a.x - 9, a.y - top - 10, 18, 3, '#000'); R(ctx, a.x - 8, a.y - top - 9, 16 * clamp(a.life / a.life0, 0, 1), 1, '#ffcf4a'); }
  }
}
// One troop, drawn at whole pixels from blocks and ellipses. Returns how tall it is (for its health bar).
function drawTroop(c, a, t) {
  const x = Math.round(a.x), f = a.face || 1, w = a.flash > 0, q = (col) => (w ? '#fff' : col), k = a.kind, mv = Math.sin(t * 12 + a.ph) > 0 ? 1 : 0;
  let y = Math.round(a.y); const r = (dx, dy, ww, h, col) => R(c, x + (f > 0 ? dx : -dx - ww), y + dy, ww, h, q(col)), e = (dx, dy, rx, ry, col) => E(c, x + f * dx, y + dy, rx, ry, q(col));
  E(c, x, y, a.r + 2, (a.r + 2) * 0.4, '#00000055');
  if (k === 'cannon') { r(-8, -6, 16, 6, '#6a4a2a'); e(-5, -1, 3, 3, '#3a2a1a'); e(5, -1, 3, 3, '#3a2a1a'); r(-2, -12, 13, 6, '#2a2a34'); r(-2, -12, 13, 1, '#5a5a6a'); e(-5, -12, 4, 4, '#ffd23a'); return 18; }
  if (k === 'hut') { r(-9, -10, 18, 10, '#a0703a'); r(-9, -10, 18, 1, '#c8955a'); for (let n = 0; n < 4; n++) r(-9 + n * 5, -9, 1, 9, '#7a5028'); r(-3, -8, 6, 8, '#2a1a10'); for (let n = 0; n < 6; n++) r(-12 + n * 2, -12 - n * 2, 24 - n * 4, 2, n % 2 ? '#d8a848' : '#b8862e'); return 25; }
  if (k === 'goose') { e(0, -7, 9, 7, '#e8ecf0'); e(-2, -5, 7, 4, '#c8ced8'); r(3, -20, 4, 12, '#e8ecf0'); e(5, -21, 4, 3, '#e8ecf0'); r(8, -21, 4, 2, '#ff8a1a'); r(6, -22, 1, 1, '#111'); r(1, -26, 8, 3, '#7a8494'); r(-7, -10, 14, 3, '#7a8494'); r(-7, -10, 14, 1, '#b0bac8'); r(-3, -1 - mv, 2, 2, '#ff8a1a'); r(2, -2 + mv, 2, 2, '#ff8a1a'); return 28; }
  if (k === 'turtle') { r(-7, -3, 3, 3 + mv, '#5a9a3a'); r(4, -3, 3, 4 - mv, '#5a9a3a'); e(0, -7, 10, 7, '#2c6a3a'); e(-1, -8, 8, 5, '#4a9a4a'); for (const [m, n] of [[-5, -9], [0, -11], [4, -8], [-1, -6]]) r(m, n, 3, 2, '#2c6a3a'); e(11, -7, 3.5, 3, '#7aca5a'); r(12, -8, 1, 1, '#111'); r(-10, -4, 20, 1, '#c8b070'); return 18; }
  if (k === 'mammoth') { for (const n of [-9, -3, 4, 9]) r(n - 2, -6, 4, 6 + ((n + 9) % 2 ? mv : 0), '#4a3020'); e(-1, -14, 14, 10, '#6a4630'); e(-3, -17, 11, 6, '#8a6244'); e(12, -16, 7, 7, '#6a4630'); e(12, -21, 5, 3, '#8a6244'); e(8, -15, 3, 5, '#543624'); r(16, -14, 3, 12, '#5a3a26'); r(15, -11, 7, 2, '#f4ecd8'); r(20, -14, 2, 4, '#f4ecd8'); r(14, -18, 1, 1, '#111'); r(-6, -25, 10, 4, '#c0302a'); r(-6, -25, 10, 1, '#ffcf4a'); return 29; }
  if (k === 'ram') { r(-6, -4, 2, 4 + mv, '#4a4a54'); r(3, -4, 2, 5 - mv, '#4a4a54'); e(-1, -8, 9, 6, '#f0ece4'); e(-2, -10, 6, 3, '#ffffff'); e(8, -10, 4, 4, '#4a4a54'); e(6, -13, 3.5, 3.5, '#c89a3a'); e(6, -13, 1.5, 1.5, '#7a5a1a'); r(10, -11, 1, 1, '#fff'); if (a.sw > 0) r(13, -11, 3, 3, '#ffe07a'); return 18; }
  if (k === 'balloon') { const b = Math.sin(t * 3 + a.ph) * 2; y -= 16 + Math.round(b); e(0, -14, 9, 10, '#d83a3a'); e(-3, -17, 3, 4, '#ff8a7a'); r(-1, -24, 2, 20, '#f0d060'); r(-5, -5, 1, 5, '#8a6a4a'); r(4, -5, 1, 5, '#8a6a4a'); r(-5, 0, 10, 6, '#a0703a'); r(-5, 0, 10, 1, '#c89a5a'); e(0, -2, 3, 3, '#ffd23a'); r(3, -2, 2, 1, '#ff8a1a'); return 44; }
  if (k === 'bees') { y -= 10 + Math.round(Math.sin(t * 9 + a.ph) * 2); e(-1, -4, 3, 2 + mv, '#dff4ffaa'); e(0, 0, 4, 3, '#ffd23a'); r(-2, -2, 1, 5, '#2a2014'); r(1, -2, 1, 5, '#2a2014'); r(3, -1, 1, 1, '#111'); r(-5, 0, 1, 1, '#2a2014'); return 14; }
  // the duck family: one body, dressed by kind
  const s = k === 'rush' ? 0.65 : 1, body = { ninja: '#2a2a38', dynamite: '#ff9a4a' }[k] || '#ffd23a', dk = { ninja: '#1a1a26', dynamite: '#d06a1a' }[k] || '#e0a41a';
  if (a.sneak) c.globalAlpha = 0.55;
  r(-2, -1 - mv, 2, 2, '#ff8a1a'); r(1, -2 + mv, 2, 2, '#ff8a1a');
  e(0, -5 * s, 6 * s, 4.5 * s, body); e(-1, -3.6 * s, 4.5 * s, 2.6 * s, dk); e(3 * s, -11 * s, 3.8 * s, 3.8 * s, body); r(6 * s, -11 * s, 3, 2, '#ff8a1a'); r(4 * s, -12 * s, 1, 1, '#111');
  if (k === 'knights') { r(-1, -16, 8, 3, '#9aa4b0'); r(-1, -16, 8, 1, '#d8e0ea'); r(2, -18, 2, 2, '#e03c32'); if (a.sw > 0) r(6, -6, 10, 2, '#e8eef4'); else r(7, -14, 2, 10, '#e8eef4'); r(6, -5, 4, 1, '#8a6a3a'); }
  else if (k === 'archers') { r(-1, -16, 8, 2, '#3a8a3a'); r(-3, -15, 3, 2, '#2c6a2c'); r(1, -18, 1, 3, '#e03c32'); r(9, -11, 1, 9, '#8a5a2a'); r(8, -12, 1, 2, '#8a5a2a'); r(8, -3, 1, 2, '#8a5a2a'); r(6, -7, 1, 1, '#eee'); }
  else if (k === 'ninja') { r(0, -13, 8, 3, '#f3c596'); r(4, -12, 1, 1, '#111'); r(-5, -14, 5, 1, '#e03c32'); r(-6, -13, 3, 1, '#e03c32'); r(a.sw > 0 ? 7 : -5, -13, a.sw > 0 ? 8 : 2, a.sw > 0 ? 1 : 8, '#d8e0ea'); }
  else if (k === 'sniper') { r(-1, -16, 9, 2, '#6a5a3a'); r(1, -18, 5, 2, '#6a5a3a'); r(0, -8, 16, 2, '#3a3444'); r(6, -10, 4, 2, '#86e4ff'); }
  else if (k === 'medic') { r(-1, -16, 8, 3, '#ffffff'); r(2, -16, 2, 3, '#e03c32'); r(1, -15, 4, 1, '#e03c32'); r(-6, -8, 5, 5, '#ffffff'); r(-4, -8, 1, 5, '#e03c32'); r(-6, -6, 5, 1, '#e03c32'); }
  else if (k === 'wizard') { for (let n = 0; n < 5; n++) r(-2 + n, -15 - n * 2, 10 - n * 2, 2, n % 2 ? '#7a4ac8' : '#9a6ae8'); r(3, -20, 1, 1, '#ffe07a'); r(9, -16, 1, 15, '#8a5a2a'); e(9.5, -17, 2, 2, '#c08aff'); }
  else if (k === 'drummer') { r(-1, -18, 7, 5, '#c0302a'); r(-1, -14, 8, 1, '#ffcf4a'); e(6, -4, 4.5, 4, '#d8d0c0'); r(2, -5, 9, 3, '#c0302a'); r(8, -9 - mv * 2, 1, 4, '#8a5a2a'); r(5, -11 + mv * 2, 1, 4, '#8a5a2a'); }
  else if (k === 'dynamite') { r(-7, -11, 4, 8, '#e03c32'); r(-7, -9, 4, 1, '#ffe8c0'); r(-6, -13, 1, 2, '#555'); if (mv) r(-7, -15, 2, 2, '#ffe07a'); r(-1, -16, 8, 2, '#8a8a94'); }
  c.globalAlpha = 1; return k === 'rush' ? 12 : 20;
}
