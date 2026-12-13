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
import { CH } from './characters.js';

const WAVE_T = 24, HOME_HP = 1200;
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };

export function setupClash(G) {
  const W = G.world, cy = (W.h / 2) * TS + 8, hpm = G.mod.hpMul || 1;
  const home = { x: 4.5 * TS, y: cy, hp: HOME_HP, max: HOME_HP, hitT: -9 };
  const guns = [[10 * TS, cy - 4 * TS], [10 * TS, cy + 4 * TS]].map(([x, y]) => ({ x, y, cd: 0, a: 0, tr: null }));
  const S = (G.clash = { home, guns, wave: 0, waveT: 12, turrets: [], core: null, bossCalled: false, lostT: 0, status: '' });
  const prop = (x, y, kind, hp, r) => {
    const e = G.spawnEnemy('imp', x, y);
    Object.assign(e, { prop: true, clash: kind, hp: hp * hpm, maxHp: hp * hpm, r, hy: kind === 'core' ? 22 : 14, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, poise: 0, scaleDrop: 0, ducks: 0, cd: rand(0.5, 1.5) });
    return e;
  };
  for (const [tx, ty] of [[55, -5], [55, 5], [61, -6], [61, 6]]) S.turrets.push(prop(tx * TS + 8, cy + ty * TS, 'turret', 900, 9));
  S.core = prop(65 * TS, cy, 'core', 9000, 18);
}

// per frame (instead of normal spawning)
export function updateClash(G, dt) {
  const S = G.clash, p = G.p, H = S.home, up = S.turrets.filter((e) => !e.dead).length;
  // waves of raiders from their gate
  S.waveT -= dt;
  if (S.waveT <= 0 && !S.core.dead) {
    S.wave++; S.waveT = Math.max(14, WAVE_T - S.wave);
    const n = 5 + S.wave * 2, table = [['imp', 5], ['bat', 2], ['slime', S.wave > 1 ? 3 : 0], ['skel', S.wave > 2 ? 3 : 0], ['brute', S.wave > 3 ? 0.6 : 0]].filter((q) => q[1]);
    let tot = 0; for (const q of table) tot += q[1];
    for (let k = 0; k < n; k++) {
      let r = Math.random() * tot, type = table[0][0]; for (const q of table) { r -= q[1]; if (r <= 0) { type = q[0]; break; } }
      const e = G.spawnEnemy(type, 60 * TS + rand(-10, 10), S.core.y + rand(-2, 2) * TS, S.wave % 3 === 0 && k === 0, G.rollVariant(type));
      e.raid = true;
    }
    UI.banner(`⚔️ WAVE ${S.wave}`, 'Raiders are heading for your base!', 2000, 'dragon'); sfx.roar(); S.waveOn = true;
  }
  if (S.waveOn && !G.enemies.some((e) => e.raid && !e.dead)) { // a wave beaten: supplies
    S.waveOn = false; G.pickups.push({ k: 'heart', x: p.x + 14, y: p.y, v: 25, mag: true, t: 0 });
    if (S.wave % 2 === 0) G.pickups.push({ k: 'chest', x: p.x - 14, y: p.y, v: 1, mag: true, t: 0 });
    UI.toast('📦 Wave beaten: supplies!');
  }
  // their turrets and core shoot at you
  for (const e of [...S.turrets, S.core]) {
    if (e.dead) continue;
    e.cd -= dt;
    const d = Math.hypot(p.x - e.x, p.y - e.y), rng = e.clash === 'core' ? 200 : 230;
    if (e.cd <= 0 && d < rng) {
      e.cd = e.clash === 'core' ? 1.1 : 1.5;
      const a = Math.atan2(p.y - 8 - (e.y - e.hy), p.x - e.x), n = e.clash === 'core' ? 3 : 1;
      for (let k = 0; k < n; k++) G.fireball(e.x, e.y - e.hy, a + (k - (n - 1) / 2) * 0.22, 130, 10 + S.wave);
      e.kick = 0.12;
    }
    if (e.kick > 0) e.kick -= dt;
  }
  // your turrets shoot the nearest raider
  const dmg = p.baseDmg * 2.5 * (1 + G.lvl * 0.08);
  for (const t of S.guns) {
    t.cd -= dt; if (t.tr) { t.tr.t -= dt; if (t.tr.t <= 0) t.tr = null; }
    if (t.cd > 0) continue;
    let best = null, bd = 160 * 160;
    G.near(t.x, t.y, 160, (o) => { if (o.dead || o.prop) return; const d2 = (o.x - t.x) ** 2 + (o.y - t.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
    if (best) { t.cd = 0.45; t.a = Math.atan2(best.y - best.hy - t.y + 14, best.x - t.x); t.tr = { x: best.x, y: best.y - best.hy, t: 0.07 }; G.hurt(best, dmg, { noText: true }); sfx.hit(); }
  }
  // your core: raiders chew on it; stand next to it to repair
  if (Math.hypot(p.x - H.x, p.y - H.y) < 46 && H.hp < H.max) { H.hp = Math.min(H.max, H.hp + 40 * dt); if (Math.random() < dt * 8) G.spark(H.x + rand(-10, 10), H.y - 20, 1, '#5aff7a', 20, 0.6, 2, true, -40); }
  if (H.hp <= 0 && !S.lost) { S.lost = true; G.endLevel('dead'); UI.banner('🏠 YOUR BASE FELL', 'The raiders broke your core', 2600, 'dead'); }
  // the rival calls for help when its core is half gone
  if (!S.bossCalled && !up && S.core.hp < S.core.maxHp * 0.5) {
    S.bossCalled = true; G.L.boss = pick(['hiss', 'chomp', 'gnarlroot']); G.L.bossMul = 0.3; G.spawnBoss();
  }
  S.status = `Wave ${S.wave} · ${up ? `🛡️ ${up} turret${up > 1 ? 's' : ''} left` : '💥 core open!'}`;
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
