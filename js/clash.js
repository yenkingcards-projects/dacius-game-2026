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

const HOME_HP = 1200;
// how hard you hit right now (base damage × upgrades × fire rate): foes made here scale to it, so a
// maxed-out hero and a fresh one both get a fair fight. Their shots hurt a share of YOUR max HP for the same reason.
const dps = (G) => { const p = G.p; return p.baseDmg * p.dmgMul * p.fireRate * Math.max(1, p.projectiles) * (1 + 0.08 * (G.lvl - 1)); };
const hit = (G, f) => G.p.maxHp * f * (1 + 0.03 * G.clash.wave);
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

export function setupClash(G) {
  const W = G.world, cy = (W.h / 2) * TS + 8, hpm = (G.mod.hpMul || 1) * dps(G) / 42; // 42 = a fresh hero
  const home = { x: 4.5 * TS, y: cy, hp: HOME_HP, max: HOME_HP, hitT: -9 };
  const guns = [[10 * TS, cy - 4 * TS], [10 * TS, cy + 4 * TS]].map(([x, y]) => ({ x, y, cd: 0, a: 0, tr: null }));
  const S = (G.clash = { home, guns, wave: 0, waveT: 8, trickT: 6, queue: [], turrets: [], core: null, bossCalled: false, deaths: 0, shadow: null, shadowT: 30, shadowN: 0, status: '' });
  delete SP['hero@shadow']; tint('hero', 'hero@shadow', '#140a24', 0.84); // your own hero, gone dark
  const prop = (x, y, kind, hp, r) => {
    const e = G.spawnEnemy('imp', x, y);
    Object.assign(e, { prop: true, clash: kind, hp: hp * hpm, maxHp: hp * hpm, r, hy: kind === 'core' ? 22 : 14, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, poise: 0, scaleDrop: 0, ducks: 0, cd: rand(0.5, 1.5) });
    return e;
  };
  for (const [tx, ty] of [[55, -5], [55, 5], [61, -6], [61, 6]]) S.turrets.push(prop(tx * TS + 8, cy + ty * TS, 'turret', 750, 9));
  S.core = prop(65 * TS, cy, 'core', 6000, 18);
  dealHand(G);
}

// per frame (instead of normal spawning)
export function updateClash(G, dt) {
  const S = G.clash, p = G.p, H = S.home, up = S.turrets.filter((e) => !e.dead).length;
  // waves of raiders from their gate (they march out in a stream), plus flankers round the top and bottom
  S.waveT -= dt;
  if (S.waveT <= 0 && !S.core.dead) {
    S.wave++; S.waveT = Math.max(11, 19 - S.wave * 0.6);
    const big = S.wave % 4 === 0, n = Math.min(40, 6 + S.wave * 3) + (big ? 6 : 0);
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
    UI.toast('📦 Wave beaten: supplies!');
  }
  // their turrets and core shoot at you
  for (const e of [...S.turrets, S.core]) {
    if (e.dead) continue;
    e.cd -= dt;
    const d = Math.hypot(p.x - e.x, p.y - e.y), rng = e.clash === 'core' ? 200 : 230;
    if (e.cd <= 0 && turretTroop(G, e, rng)) continue;
    if (e.tr && (e.tr.t -= dt) <= 0) e.tr = null;
    if (e.cd <= 0 && d < rng) {
      e.cd = e.clash === 'core' ? 1.1 : 1.5;
      const a = Math.atan2(p.y - 8 - (e.y - e.hy), p.x - e.x), n = e.clash === 'core' ? 3 : 1;
      for (let k = 0; k < n; k++) G.fireball(e.x, e.y - e.hy, a + (k - (n - 1) / 2) * 0.22, 130, hit(G, e.clash === 'core' ? 0.06 : 0.08));
      e.kick = 0.12;
    }
    if (e.kick > 0) e.kick -= dt;
  }
  // your turrets shoot the nearest raider
  const dmg = dps(G) * 0.3; // your turrets grow with you
  for (const t of S.guns) {
    t.cd -= dt; if (t.tr) { t.tr.t -= dt; if (t.tr.t <= 0) t.tr = null; }
    if (t.cd > 0) continue;
    let best = null, bd = 160 * 160;
    G.near(t.x, t.y, 160, (o) => { if (o.dead || o.prop) return; const d2 = (o.x - t.x) ** 2 + (o.y - t.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
    if (best) { t.cd = 0.45; t.a = Math.atan2(best.y - best.hy - t.y + 14, best.x - t.x); t.tr = { x: best.x, y: best.y - best.hy, t: 0.07 }; G.hurt(best, dmg, { noText: true, raw: true }); sfx.hit(); }
  }
  // your core: raiders chew on it; stand next to it to repair
  if (Math.hypot(p.x - H.x, p.y - H.y) < 46 && H.hp < H.max) { H.hp = Math.min(H.max, H.hp + 40 * dt); if (Math.random() < dt * 8) G.spark(H.x + rand(-10, 10), H.y - 20, 1, '#5aff7a', 20, 0.6, 2, true, -40); }
  if (H.hp <= 0 && !S.lost) { S.lost = true; G.endLevel('dead'); UI.banner('🏠 YOUR BASE FELL', 'The raiders broke your core', 2600, 'dead'); }
  // the rival calls for help when its core is half gone
  if (!S.bossCalled && !up && S.core.hp < S.core.maxHp * 0.5) {
    S.bossCalled = true; const k = pick(['mossback', 'gnarlroot', 'hiss', 'chomp', 'croak', 'muckmaw', 'scorch', 'frost']);
    G.L.boss = k; G.L.bossMul = (dps(G) * 80) / BOSSES[k].hp; G.spawnBoss(); // about 80s of your fire, whoever turns up
  }
  S.status = `Wave ${S.wave}${S.deaths ? ` · 💫 ${S.deaths}` : ''} · ${up ? `🛡️ ${up} turret${up > 1 ? 's' : ''} left` : '💥 core open!'}`;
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
  if (e.clash === 'core') { G.scales += 8; G.endLevel('clear'); UI.banner('🏰 RIVAL BASE DESTROYED!', 'Victory!', 3000, 'win'); return; }
  G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: false, t: 0 }, { k: 'heart', x: e.x + 10, y: e.y, v: 20, mag: false, t: 0 });
  const left = G.clash.turrets.filter((q) => !q.dead).length;
  if (left) UI.toast(`🗼 Turret down! ${left} left`); else { UI.banner('🛡️ SHIELD DOWN', 'Their core is open. Smash it!', 2600, 'win'); sfx.level(); }
}

// their boss is beaten: the clash goes on
export function clashBossDown(G, e) {
  G.boss = null; G.bossDone = true; G.scales += 4; UI.bossBar(false); G.shake = 12; sfx.roar();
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
  R(ctx, x - 7, y - 14, 14, 14, fl ? '#fff' : '#5a3a3a'); R(ctx, x - 7, y - 14, 14, 2, '#8a5a4a');
  ctx.strokeStyle = '#2a1414'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + Math.cos(a) * (12 - k * 4), y - 17 + Math.sin(a) * (12 - k * 4)); ctx.stroke();
  E(ctx, x, y - 17, 5, 5, fl ? '#fff' : '#ff5a3a');
  if (e.tr) { ctx.strokeStyle = '#ff8a5a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(e.tr.x, e.tr.y); ctx.stroke(); }
  bar(ctx, x, y - 30, 22, e.hp / e.maxHp, '#ff8a3a');
}

// screen-space bars: your base and theirs
export function drawClashHud(G, ctx, W, H) {
  const S = G.clash; if (!S) return;
  const w = Math.min(150, W * 0.3), y = 44, x1 = W / 2 - w - 6, x2 = W / 2 + 6;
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
const CARDS = {
  knights: { icon: '🦆', name: 'Duck Knights', cost: 3, tip: '3 sword ducks', go: (G) => troops(G, 3, { kind: 'knight', hp: 90, spd: 46, dmg: D(G, 0.16), rate: 0.9, taken: 0.25 }) },
  archers: { icon: '🏹', name: 'Archer Ducks', cost: 3, tip: '2 ranged ducks', go: (G) => troops(G, 2, { kind: 'archer', hp: 55, spd: 42, dmg: D(G, 0.12), rate: 1, range: 115, taken: 0.34 }) },
  goose: { icon: '🪿', name: 'Iron Goose', cost: 5, tip: 'Tank. Hits buildings only', go: (G) => troops(G, 1, { kind: 'goose', hp: 600, spd: 30, dmg: D(G, 0.6), rate: 1.2, taken: 0.05, bld: true, r: 9 }) },
  rush: { icon: '🐥', name: 'Duckling Rush', cost: 2, tip: '6 fast ducklings', go: (G) => troops(G, 6, { kind: 'duckling', hp: 20, spd: 82, dmg: D(G, 0.07), rate: 0.6, taken: 0.6, r: 3 }) },
  cannon: { icon: '💣', name: 'Cannon Duck', cost: 4, tip: 'A cannon here for 20s', go: (G) => troops(G, 1, { kind: 'cannon', hp: 300, spd: 0, dmg: D(G, 0.32), rate: 0.5, range: 155, taken: 0.08, fixed: true, life: 20, r: 8 }) },
  firework: { icon: '🎆', name: 'Firework', cost: 4, tip: 'Big blast on the biggest crowd', go: firework },
  bell: { icon: '🔔', name: 'Freeze Bell', cost: 3, tip: 'Freezes foes near you 2.5s', go: bell },
  repair: { icon: '🔧', name: 'Repair Crew', cost: 2, tip: '+20% base HP, heal 15%', go: repair },
};
const EMAX = 10;
let cur = null; // the game while a Base Clash is on (for the key handler)
addEventListener('keydown', (e) => { const i = '1234'.indexOf(e.key); if (i >= 0 && cur && cur.clash && !cur.busy && !cur.paused) play(cur, i); });

function dealHand(G) {
  const S = G.clash, deck = Object.keys(CARDS).sort(() => Math.random() - 0.5);
  Object.assign(S, { hand: deck.slice(0, 4), next: deck[4], cycle: deck.slice(5), en: 5, double: false, troops: [], fx: [], handKey: '' });
  cur = G;
  let el = document.getElementById('clashHand');
  if (!el) {
    el = document.createElement('div'); el.id = 'clashHand';
    el.innerHTML = '<div class="ch-row"></div><div class="ch-next"><small>NEXT</small><span></span></div><div class="ch-en"><i></i><b></b></div>';
    document.getElementById('hud').appendChild(el);
    el.querySelector('.ch-row').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b && cur) { e.preventDefault(); play(cur, +b.dataset.i); } });
  }
  el.classList.remove('hidden');
}
export function hideHand() { cur = null; const el = document.getElementById('clashHand'); if (el) el.classList.add('hidden'); }

function play(G, i) {
  const S = G.clash, id = S.hand[i], c = CARDS[id];
  if (!c || S.core.dead || S.lost || G.p.dead) return false;
  if (S.en < c.cost) { UI.toast(`⚡ ${c.name} needs ${c.cost} energy`); return false; }
  S.en -= c.cost; c.go(G); S.cycle.push(id); S.hand[i] = S.next; S.next = S.cycle.shift();
  G.text(G.p.x, G.p.y - 34, 0, '#ffe07a', true, `${c.icon} ${c.name}`); sfx.card();
  return true;
}

function troops(G, n, o) {
  const p = G.p, S = G.clash;
  if (S.troops.length > 40) S.troops.splice(0, S.troops.length - 40); // keep the field light: the oldest troops step aside
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, rr = n > 1 ? 12 + n : 0;
    S.troops.push({ x: p.x + 18 + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr, r: 5, max: o.hp * (1 + 0.06 * S.wave), cd: 0.3, flash: 0, sw: 0, face: 1, ...o, hp: o.hp * (1 + 0.06 * S.wave) });
  }
  G.ring(p.x + 18, p.y, 26, '#ffe07a');
}
function firework(G) {
  const S = G.clash, p = G.p, raid = G.enemies.filter((e) => !e.dead && !e.prop && Math.hypot(e.x - p.x, e.y - p.y) < 260);
  let best = null, bn = 0;
  for (const e of raid) { let n = 0; for (const o of raid) if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 < 2500) n++; if (n > bn) { bn = n; best = e; } }
  if (!best) for (const e of [...S.turrets, S.core]) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 280) { best = e; break; }
  const x = best ? best.x : p.x + 70, y = best ? best.y : p.y;
  S.fx.push({ x, y, t: 0.6, dmg: D(G, 3) });
}
function bell(G) {
  const p = G.p; let n = 0;
  G.near(p.x, p.y, 160, (o) => { if (!o.prop && !o.boss && !o.dead) { o.stun = Math.max(o.stun || 0, 2.5); n++; } });
  G.ring(p.x, p.y, 160, '#9ae8ff'); G.ring(p.x, p.y, 100, '#d8f8ff'); sfx.heart();
  if (n) UI.toast(`🔔 ${n} foe${n > 1 ? 's' : ''} frozen`);
}
function repair(G) {
  const H = G.clash.home; H.hp = Math.min(H.max, H.hp + H.max * 0.2); G.heal(G.p.maxHp * 0.15);
  G.spark(H.x, H.y - 20, 14, '#5aff7a', 60, 0.7, 2, true, -40); UI.toast('🔧 Base repaired');
}

// what a troop goes for: a raider near it (not the goose), else a turret, else their core once it is open
function troopTarget(G, a) {
  const S = G.clash;
  if (!a.bld) {
    let tg = null, bd = (a.range || 60) + 30; bd *= bd;
    G.near(a.x, a.y, Math.sqrt(bd), (o) => { if (o.prop || o.dead) return; const d2 = (o.x - a.x) ** 2 + (o.y - a.y) ** 2; if (d2 < bd) { bd = d2; tg = o; } });
    if (tg) return tg;
  }
  let tg = null, bd = 1e12;
  for (const e of S.turrets) if (!e.dead) { const d2 = (e.x - a.x) ** 2 + (e.y - a.y) ** 2; if (d2 < bd) { bd = d2; tg = e; } }
  return tg || (S.core.dead ? null : S.core);
}
function updateTroops(G, dt) {
  const S = G.clash, W = G.world, gx = 57 * TS, cy = (W.h / 2) * TS + 8;
  for (let i = S.troops.length - 1; i >= 0; i--) {
    const a = S.troops[i]; a.cd -= dt; a.flash -= dt; a.sw -= dt;
    if (a.life !== undefined && (a.life -= dt) <= 0) a.hp = 0;
    if (a.hp <= 0) { G.spark(a.x, a.y - 4, 8, '#ffd23a', 60, 0.4, 2, true); S.troops.splice(i, 1); continue; }
    const tg = troopTarget(G, a); if (!tg) continue;
    const d = Math.hypot(tg.x - a.x, tg.y - a.y), reach = a.range || a.r + (tg.r || 8) + 6;
    if (d < reach) {
      a.face = tg.x < a.x ? -1 : 1;
      if (a.cd <= 0) { a.cd = a.rate; a.sw = 0.15; if (a.range) a.tr = { x: tg.x, y: tg.y - (tg.hy || 8), t: 0.08 }; G.hurt(tg, a.dmg, { noText: true, raw: true }); }
      if (a.tr && (a.tr.t -= dt) <= 0) a.tr = null;
      continue;
    }
    if (a.tr && (a.tr.t -= dt) <= 0) a.tr = null;
    if (a.fixed) continue;
    let tx = tg.x, ty = tg.y; // inside the fort? go through the gate first
    if (tx > gx && a.x < gx + 8 && Math.abs(a.y - cy) > 2.5 * TS) { tx = gx - 8; ty = cy; }
    const dx = tx - a.x, dy = ty - a.y, l = Math.hypot(dx, dy) || 1;
    a.x += (dx / l) * a.spd * dt; a.y += (dy / l) * a.spd * dt; a.face = dx < 0 ? -1 : 1;
    W.collide(a);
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
  for (const a of S.troops || []) { const d = Math.hypot(a.x - e.x, a.y - e.y); if (d < bd) { bd = d; best = a; } }
  return best || S.home;
}
export function clashHit(G, e, T) {
  if (!T.kind) return raidCore(G, e);
  if (e.hitCd > 0) return;
  e.hitCd = 0.6; T.hp -= T.max * T.taken * (e.elite ? 2 : 1); T.flash = 0.1;
}
// their turrets and core shoot a troop in range before you
function turretTroop(G, e, rng) {
  let a = null, bd = rng;
  for (const o of G.clash.troops) { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < bd) { bd = d; a = o; } }
  if (!a) return false;
  e.cd = e.clash === 'core' ? 1 : 1.3; e.kick = 0.1; a.hp -= a.max * a.taken * 1.4; a.flash = 0.12; e.tr = { x: a.x, y: a.y - 4, t: 0.1 };
  return true;
}
function updateHand(G, dt) {
  const S = G.clash, el = document.getElementById('clashHand'); if (!el) return;
  const up = S.turrets.some((q) => !q.dead);
  if (!up && !S.double) { S.double = true; UI.toast('⚡ DOUBLE ENERGY: their shield is down!'); }
  S.en = Math.min(EMAX, S.en + dt / (S.double ? 1.3 : 2.6));
  const fill = (S.enFill = (S.enFill && S.enFill.isConnected && S.enFill) || el.querySelector('.ch-en i')), sx = (S.en / EMAX).toFixed(3);
  if (sx !== S.enSx) { S.enSx = sx; fill.style.transform = `scaleX(${sx})`; } // transform only: no layout every frame
  const key = S.hand.join() + '|' + S.next, n = Math.floor(S.en);
  if (key !== S.handKey) { // rebuild the cards only when the hand changes
    S.handKey = key; S.enShown = -1;
    el.querySelector('.ch-row').innerHTML = S.hand.map((id, i) => { const c = CARDS[id]; return `<button data-i="${i}" aria-label="${c.name}, ${c.cost} energy"><em>${c.cost}</em><span>${c.icon}</span><small>${c.name}</small><kbd>${i + 1}</kbd></button>`; }).join('');
    el.querySelector('.ch-next span').textContent = CARDS[S.next].icon;
  }
  if (n === S.enShown) return;
  S.enShown = n;
  el.querySelectorAll('.ch-row button').forEach((b, i) => b.classList.toggle('poor', n < CARDS[S.hand[i]].cost));
  el.querySelector('.ch-en b').textContent = `⚡ ${n}`;
  el.classList.toggle('dbl', S.double);
}
function drawTroops(G, ctx, t) {
  const S = G.clash;
  for (const f of S.fx) { // a firework on its way down: a shrinking target ring and the rocket
    const k = f.t / 0.6; ctx.strokeStyle = '#ff6ad8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.x, f.y, 64 * (0.3 + 0.7 * k), 0, TAU); ctx.stroke();
    R(ctx, f.x - 2, f.y - 8 - k * 120, 4, 10, '#ff3a6a'); E(ctx, f.x, f.y - k * 120 + 4, 3, 5, '#ffe07a');
  }
  for (const a of S.troops) {
    const x = a.x, y = a.y, f = a.face || 1, fl = a.flash > 0, Y = fl ? '#fff' : '#ffd23a';
    if (a.kind === 'cannon') {
      E(ctx, x, y, 10, 3, '#00000055'); R(ctx, x - 8, y - 6, 16, 6, '#6a4a2a'); E(ctx, x - 5, y - 1, 3, 3, '#3a2a1a'); E(ctx, x + 5, y - 1, 3, 3, '#3a2a1a');
      R(ctx, x - 2, y - 12, 13, 6, fl ? '#fff' : '#2a2a34'); E(ctx, x - 5, y - 12, 4, 4, Y); R(ctx, x - 9, y - 26, 12, 3, '#000000aa'); R(ctx, x - 9, y - 26, 12 * Math.max(0, a.life / 20), 3, '#ffcf4a');
    } else if (a.kind === 'goose') {
      E(ctx, x, y, 9, 3, '#00000055'); E(ctx, x, y - 7, 9, 7, fl ? '#fff' : '#e8ecf0'); R(ctx, x + f * 4 - 2, y - 20, 4, 10, fl ? '#fff' : '#e8ecf0');
      E(ctx, x + f * 5, y - 21, 4, 3, fl ? '#fff' : '#e8ecf0'); R(ctx, x + f * 8 - (f < 0 ? 4 : 0), y - 21, 4, 2, '#ff8a1a'); R(ctx, x + f * 5 - 4, y - 26, 8, 3, '#7a8494'); R(ctx, x - 7, y - 10, 14, 3, '#7a8494');
    } else {
      const s = a.kind === 'duckling' ? 0.6 : 1;
      E(ctx, x, y, 5 * s, 2 * s, '#00000055'); E(ctx, x, y - 4 * s, 5 * s, 4 * s, Y); E(ctx, x + f * 3 * s, y - 9 * s, 3 * s, 3 * s, Y);
      R(ctx, x + f * 5 * s - (f < 0 ? 2 : 0), y - 9 * s, 2, 1, '#ff8a1a'); R(ctx, x + f * 4 * s, y - 10 * s, 1, 1, '#111');
      if (a.kind === 'knight') { R(ctx, x + f * 3 - 3, y - 13, 6, 2, '#9aa4b0'); ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 1.5; ctx.beginPath(); const sa = a.sw > 0 ? 0.2 : -1.1; ctx.moveTo(x + f * 4, y - 4); ctx.lineTo(x + f * (4 + Math.cos(sa) * 7), y - 4 + Math.sin(sa) * 7); ctx.stroke(); }
      if (a.kind === 'archer') { R(ctx, x + f * 3 - 3, y - 13, 6, 2, '#3a8a3a'); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + f * 5, y - 5, 5, f > 0 ? -1.2 : 1.9, f > 0 ? 1.2 : 4.4); ctx.stroke(); }
    }
    if (a.tr) { ctx.strokeStyle = a.kind === 'cannon' ? '#ffcf4a' : '#c8f08a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - 10); ctx.lineTo(a.tr.x, a.tr.y); ctx.stroke(); }
    if (a.hp < a.max && a.kind !== 'duckling') { R(ctx, x - 6, y - (a.kind === 'goose' ? 30 : 17), 12, 2, '#000000aa'); R(ctx, x - 6, y - (a.kind === 'goose' ? 30 : 17), 12 * (a.hp / a.max), 2, '#5aff7a'); }
  }
}
