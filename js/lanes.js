// Lane Siege: your base (bottom-left) vs a rival base (top-right), joined by three lanes. Single player.
// Both bases send squads down every lane: yours are duck knights, theirs are the usual foes. Each lane has two
// towers per side; their towers shoot your ducks first (walk in behind them), then you. Three rival heroes
// (the other heroes, gone bad) push one lane each and respawn when beaten. Clear every tower in one lane and
// their Warlord (a giant rival hero) steps out to guard the core; if nobody clears a lane by 2:30 he marches down mid at
// your base instead. Every 45s a Big Push (a siege captain and his squad) storms one lane: stop the captain for XP. Beat it, then smash the core to win.
// No level-up cards here: XP is spent on cards at your base shop (walk into your base). Standing still for a
// moment recalls you home. Dying sends you home too; if YOUR core falls, the run is over.
// Hooks in game.js mirror Base Clash: setupLevel, updateSpawns, updateEnemies (laneGoal / laneHit, updateChamp),
// hurt (lanesTake), kill (lanesProp / champDown), damagePlayer (lanesRespawn), addXp, draw*.
import { TAU, rand, pick, clamp } from './util.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';
import { CH, CHARACTERS, ORDER } from './characters.js';
import { spr, heroSpriteAs } from './sprites.js';
import { offer } from './cards.js';
import { input } from './input.js';
import { drawLanesLife } from './lanepaint.js';
import { setupJungle, updateJungle, drawJungleGround, drawJungleHud, drawBlessGlow } from './jungle.js';

const LANES = ['top', 'mid', 'bot'];
// their towers down each lane: [how far along it, from your base to theirs; hp before scaling]. Outer, inner, gate.
const TOWERS = [[0.62, 700], [0.75, 900], [0.88, 1200]];
export const LORD_AT = 150; // their Warlord comes out the moment a lane is open; by 2:30 he marches on you anyway
const PUSH_EVERY = 45; // a Big Push: one lane gets a siege squad led by a captain
// Recall: the 🏠 button (or B) channels home; moving or getting hit cancels it.
let want = false;
const rcBtn = () => document.getElementById('btnRecall');
addEventListener('keydown', (e) => { if (e.key === 'b' || e.key === 'B') want = true; });
if (rcBtn()) rcBtn().addEventListener('click', () => { want = true; });
const dps = (G) => { const p = G.p; return p.baseDmg * p.dmgMul * p.fireRate * Math.max(1, p.projectiles); };
const hit = (G, f) => G.p.maxHp * f * (1 + 0.04 * G.lanes.wave);
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(Math.round(x), Math.round(y), w, h); };
const E = (c, x, y, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const bar = (ctx, x, y, w, f, col) => { R(ctx, x - w / 2 - 1, y - 1, w + 2, 4, '#000'); R(ctx, x - w / 2, y, w * clamp(f, 0, 1), 2, col); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function setupLanes(G) {
  const W = G.world, hpm = ((G.mod.hpMul || 1) * dps(G)) / 42;
  const others = ORDER.filter((id) => id !== CH.id).sort(() => Math.random() - 0.5);
  const [hx, hy] = W.home;
  const S = (G.lanes = { paths: W.lanes, wave: 0, waveT: 3, queue: [], allies: [], towers: [], foe: [], core: null, champs: [], lord: null, lordId: others[3],
    home: { x: hx, y: hy, hp: 2600, max: 2600, hitT: -9 }, lordAt: LORD_AT, pushT: 38, pushN: 0, push: null, xp: 140, price: 60, bought: 0, inBase: true, shopping: false, still: 0, rc: 0, deaths: 0, cleared: null, status: '' });
  want = false; if (rcBtn()) rcBtn().classList.remove('hidden');
  for (const id of others.slice(0, 4)) heroSpriteAs(CHARACTERS[id].look, 'rival@' + id);
  const prop = (x, y, kind, hp, r, lane) => {
    const e = G.spawnEnemy('imp', x, y);
    Object.assign(e, { prop: true, ln: kind, lane, hp: hp * hpm, maxHp: hp * hpm, r, hy: kind === 'core' ? 22 : 16, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, poise: 0, scaleDrop: 0, ducks: 0, cd: rand(0.5, 1.5) });
    return e;
  };
  for (const k of LANES) {
    const P = S.paths[k], at = (f) => P[Math.round((P.length - 1) * f)];
    for (const [f, hp] of [[0.12, 1800], [0.25, 1500], [0.38, 1500]]) { const [x, y] = at(f); S.towers.push({ x, y, hp, max: hp, cd: 0, a: -0.8, tr: null, lane: k, hitT: -9 }); }
    for (const [f, hp] of TOWERS) { const [x, y] = at(f); S.foe.push(prop(x, y, 'tower', hp, 9, k)); }
  }
  S.core = prop(W.away[0], W.away[1], 'core', 5200, 18);
  others.slice(0, 3).forEach((id, i) => S.champs.push({ id, lane: LANES[i], n: 0, t: 6 + i * 2, e: null }));
  setupJungle(G);
}

// the core stays shielded until a lane is cleared AND their Warlord is beaten
const shielded = (S) => !S.cleared || !S.lord || !S.lord.dead;
export const lanesShield = (G, e) => e.ln === 'core' && shielded(G.lanes);

export function updateLanes(G, dt) {
  const S = G.lanes, p = G.p, H = S.home;
  // squads: theirs down every lane toward you, yours (duck knights) toward them
  S.waveT -= dt;
  if (S.waveT <= 0 && !S.core.dead) {
    S.wave++; S.waveT = 20;
    const n = Math.min(14, 5 + S.wave), mine = Math.min(7, 3 + Math.floor(S.wave / 3));
    const table = [['imp', 5], ['slime', S.wave > 1 ? 3 : 0], ['bat', 2], ['skel', S.wave > 2 ? 2 : 0], ['brute', S.wave > 4 ? 0.7 : 0]].filter((q) => q[1]);
    let tot = 0; for (const q of table) tot += q[1];
    for (const k of LANES) {
      for (let i = 0; i < n; i++) { let r = Math.random() * tot, type = table[0][0]; for (const q of table) { r -= q[1]; if (r <= 0) { type = q[0]; break; } } S.queue.push({ k, type, t: i * 0.5, elite: S.wave % 4 === 0 && i === 0 }); }
      for (let i = 0; i < mine; i++) S.queue.push({ k, ally: true, t: i * 0.5 });
    }
    if (S.wave === 1) UI.banner('🛡️ SQUADS MARCH', 'Walk in behind your duck knights. Their towers shoot ducks first.', 3000, 'win');
    else UI.toast(`⚔️ Wave ${S.wave}: squads in all three lanes`);
  }
  for (let i = S.queue.length - 1; i >= 0; i--) {
    const q = S.queue[i]; q.t -= dt; if (q.t > 0) continue; S.queue.splice(i, 1);
    const P = S.paths[q.k];
    if (q.ally) { const hp = (60 + S.wave * 8) * (S.jungle && S.jungle.bless > S.jungle.now ? 1.6 : 1); if (S.allies.length < 36) S.allies.push({ x: P[1][0] + rand(-6, 6), y: P[1][1] + rand(-6, 6), r: 5, hp, max: hp, cd: 0, wp: 1, lane: q.k, flash: 0, sw: 0, ally: true }); continue; }
    if (G.enemies.length >= 200) continue;
    const j = q.at || P.length - 2, e = G.spawnEnemy(q.type, P[j][0] + rand(-6, 6), P[j][1] + rand(-6, 6), q.elite, G.rollVariant(q.type));
    const tough = 1.6 + 0.1 * S.wave; // lane squads are beefier than dungeon demons, and get beefier every wave
    Object.assign(e, { raid: true, lane: q.k, wp: j, xp: e.xp * 1.6, hp: e.hp * tough, maxHp: e.maxHp * tough });
  }
  updateAllies(G, dt); updateJungle(G, dt);
  // their towers and core: your ducks first, then you
  for (const e of [...S.foe, S.core]) {
    if (e.dead) continue;
    e.cd -= dt; if (e.tr) { e.tr.t -= dt; if (e.tr.t <= 0) e.tr = null; }
    if (e.kick > 0) e.kick -= dt;
    if (e.cd > 0) continue;
    const rng = e.ln === 'core' ? 170 : 150;
    let a = null, bd = rng;
    for (const o of S.allies) { const d = dist(o, e) + (o.big ? 60 : 0); if (d < bd) { bd = d; a = o; } }
    if (a) { e.cd = 1.1; a.hp -= a.max * (a.big ? 0.035 : 0.45); a.flash = 0.12; e.tr = { x: a.x, y: a.y - 4, t: 0.1 }; e.kick = 0.1; continue; }
    if (dist(p, e) < rng) { // no duck knights to hide behind: the tower locks on to you and hits hard
      e.cd = e.ln === 'core' ? 1.0 : 1.1; e.kick = 0.12;
      const ang = Math.atan2(p.y - 8 - (e.y - e.hy), p.x - e.x), n = e.ln === 'core' ? 3 : 1;
      for (let k = 0; k < n; k++) G.fireball(e.x, e.y - e.hy, ang + (k - (n - 1) / 2) * 0.22, 150, hit(G, e.ln === 'core' ? 0.13 : 0.2), 0, 2.4);
      if (G.time - (S.towerWarn || -9) > 8) { S.towerWarn = G.time; UI.toast('🗼 No duck knights with you: the tower is aiming at YOU'); G.text(e.x, e.y - e.hy - 20, 0, '#ff5a3a', true, '⚠️ TARGETING YOU'); }
    }
  }
  // your towers shoot the nearest foe
  const td = dps(G) * 0.35;
  for (const t of S.towers) {
    if (t.dead) continue;
    if (t.hp <= 0) { t.dead = true; G.burst(t.x, t.y - 10, 24, '#9ab0c0', 140, 0.7); sfx.boom(); UI.toast(`🗼 Your ${t.lane} tower fell`); continue; }
    t.cd -= dt; if (t.tr) { t.tr.t -= dt; if (t.tr.t <= 0) t.tr = null; }
    if (t.cd > 0) continue;
    let best = null, bd = 150 * 150;
    G.near(t.x, t.y, 150, (o) => { if (o.prop || o.jg) return; const d2 = (o.x - t.x) ** 2 + (o.y - t.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
    if (best) { t.cd = 0.5; t.a = Math.atan2(best.y - best.hy - t.y + 18, best.x - t.x); t.tr = { x: best.x, y: best.y - best.hy, t: 0.07 }; G.hurt(best, td, { noText: true, raw: true }); }
  }
  // rival heroes: one per lane, back after a while when beaten (a bit tougher each time)
  for (const c of S.champs) { if (c.e && !c.e.dead) continue; c.t -= dt; if (c.t <= 0 && !S.core.dead) spawnChamp(G, c); }
  // a lane cleared: the Warlord comes out
  if (!S.cleared) { const k = LANES.find((l) => !S.foe.some((e) => e.lane === l && !e.dead)); if (k) { S.cleared = k; if (!S.lord) spawnLord(G); else if (S.lord.dead) UI.banner(`🗼 THE ${k.toUpperCase()} LANE IS OPEN`, 'Their core is open. Smash it!', 2800, 'win'); } }
  if (!S.lord && G.t >= LORD_AT && !S.core.dead) spawnLord(G, true); // he got tired of waiting: the Warlord marches on your base
  // Big Push: every 45s a siege squad with a captain storms one lane. Stop the captain before he reaches your towers.
  if (!S.core.dead) { S.pushT -= dt; if (S.pushT <= 0) bigPush(G); }
  const P0 = S.push;
  if (P0) {
    const cap = P0.cap;
    if (cap.dead) { S.push = null; S.xp += 50; G.text(cap.x, cap.y - 30, 0, '#7ad0ff', true, '+50 XP'); G.pickups.push({ k: 'heart', x: cap.x, y: cap.y, v: 20, mag: true, t: 0 }); UI.banner('🛡️ PUSH STOPPED!', `You held the ${P0.k} lane`, 2200, 'win'); sfx.roar(); }
    else if (!P0.broke && [...S.towers.filter((t) => !t.dead), S.home].some((t) => dist(t, cap) < 70)) { P0.broke = true; UI.toast(`⚠️ The captain reached your ${P0.k} tower!`); }
  }
  // your base: heal up, shop, recall
  const atHome = dist(p, H) < 64;
  if (atHome) { if (p.hp < p.maxHp) G.heal(p.maxHp * 0.3 * dt, true); if (!S.inBase) { S.inBase = true; if (S.xp >= S.price) shop(G); } } else S.inBase = false;
  recall(G, dt, atHome);
  if (H.hp <= 0 && !S.lost) { S.lost = true; G.endLevel('dead'); UI.banner('🏠 YOUR BASE FELL', 'They broke through', 2600, 'dead'); }
  const up = S.foe.filter((e) => !e.dead).length;
  S.status = `🔷 ${Math.floor(S.xp)} XP${S.xp >= S.price ? ' · 🛒 shop open at base' : ` · card ${S.price}`} · 🗼 ${up} left${S.deaths ? ` · 💫 ${S.deaths}` : ''}`;
}

// ───────── your duck knights ─────────
function updateAllies(G, dt) {
  const S = G.lanes, W = G.world, J = S.jungle, dmg = dps(G) * 0.12 * (J && J.bless > J.now ? 1.6 : 1);
  for (let i = S.allies.length - 1; i >= 0; i--) {
    const a = S.allies[i]; a.cd -= dt; a.flash -= dt; a.sw -= dt;
    if (a.hp <= 0) { G.spark(a.x, a.y - 4, 6, '#ffd23a', 60, 0.4, 2, true); S.allies.splice(i, 1); continue; }
    let tg = null, bd = 70 * 70;
    G.near(a.x, a.y, a.big ? 90 : 70, (o) => { if (o.prop || o.jg) return; const d2 = (o.x - a.x) ** 2 + (o.y - a.y) ** 2; if (d2 < bd) { bd = d2; tg = o; } });
    if (!tg) for (const e of [...S.foe, S.core]) if (!e.dead && dist(a, e) < 80 && !(e.ln === 'core' && shielded(S))) { tg = e; break; }
    let gx, gy;
    if (tg) {
      gx = tg.x; gy = tg.y;
      if (dist(a, tg) < a.r + tg.r + 6) { if (a.cd <= 0) { a.cd = a.big ? 1.1 : 0.9; a.sw = 0.15; G.hurt(tg, dmg * (a.big ? (tg.prop ? 9 : 4) : 1), { noText: true, raw: true }); if (a.big) { G.ring(tg.x, tg.y, 26, '#fff07a'); G.shake = Math.max(G.shake, 2); } } continue; }
    } else {
      const P = S.paths[a.lane];
      while (a.wp < P.length - 1 && Math.hypot(P[a.wp][0] - a.x, P[a.wp][1] - a.y) < 26) a.wp++;
      [gx, gy] = P[a.wp];
    }
    const dx = gx - a.x, dy = gy - a.y, d = Math.hypot(dx, dy) || 1;
    const v = a.big ? 34 : 44; a.x += (dx / d) * v * dt; a.y += (dy / d) * v * dt; a.face = dx < 0 ? -1 : 1;
    W.collide(a);
  }
}

// ───────── their squads (called from game.js updateEnemies for e.raid while you are not close) ─────────
// What a squad member walks to: a duck knight or tower of yours nearby, your core, or the next point down its lane.
export function laneGoal(G, e) {
  const S = G.lanes;
  let best = null, bd = 56;
  for (const a of S.allies) { const d = dist(a, e); if (d < bd) { bd = d; best = a; } }
  if (best) return best;
  for (const t of S.towers) if (!t.dead && dist(t, e) < 80) return t;
  if (dist(S.home, e) < 120) return S.home;
  const P = S.paths[e.lane] || S.paths.mid;
  if (e.wp === undefined) e.wp = P.length - 1;
  while (e.wp > 0 && Math.hypot(P[e.wp][0] - e.x, P[e.wp][1] - e.y) < 30) e.wp--;
  if (!e.gp) e.gp = { wp: true };
  e.gp.x = P[e.wp][0]; e.gp.y = P[e.wp][1];
  return e.gp;
}
export function laneHit(G, e, T) {
  if (T.wp || e.hitCd > 0) return;
  e.hitCd = 0.7; const d = e.dmg * (e.cap ? 1 : e.elite ? 2 : 1);
  T.hp -= d; T.flash = 0.1; T.hitT = G.time;
  if (T === G.lanes.home) { G.spark(T.x + rand(-8, 8), T.y - 16, 3, '#ff5a2a', 50, 0.4, 2, true); if (G.time - (T.warnT || -9) > 6) { T.warnT = G.time; UI.toast('🏠 Your base is under attack!'); } }
}

// damage gate for their core, and a little text so you know why
export function lanesTake(G, e, d) {
  if (lanesShield(G, e)) {
    const S = G.lanes;
    if (G.time - (S.immT || -9) > 0.7) { S.immT = G.time; G.text(e.x, e.y - e.hy - 14, 0, '#7ac8ff', false, !S.cleared ? '🛡️ CLEAR A LANE' : '🛡️ BEAT THE WARLORD'); }
    return 0;
  }
  if (e.champ && !e.boss) e.aggro = 3; // hit a rival and it turns on you
  return d;
}

// one of their towers (or the core) fell
export function lanesProp(G, e) {
  const S = G.lanes;
  G.burst(e.x, e.y - 12, 30, '#ff8a2a', 160, 0.8); G.ring(e.x, e.y, 44, '#ffcf4a'); sfx.boom(); G.shake = Math.max(G.shake, 7);
  if (e.ln === 'core') { G.scales += 10; G.endLevel('clear'); UI.banner('🏰 RIVAL BASE TOPPLED!', 'Lane Siege won!', 3000, 'win'); return; }
  S.xp += 60; G.text(e.x, e.y - 30, 0, '#7ad0ff', true, '+60 XP');
  G.pickups.push({ k: 'heart', x: e.x + 10, y: e.y, v: 20, mag: false, t: 0 });
  const left = S.foe.filter((q) => q.lane === e.lane && !q.dead).length;
  UI.toast(left ? `🗼 Tower down in the ${e.lane} lane!` : `🗼 The ${e.lane} lane is open!`);
}

// ───────── rival heroes ─────────
function spawnChamp(G, c) {
  const S = G.lanes, P = S.paths[c.lane], j = P.length - 2, hp = dps(G) * 15 * (1 + 0.3 * c.n + 0.04 * S.wave);
  const e = G.spawnEnemy('skel', P[j][0], P[j][1]);
  Object.assign(e, { champ: true, hero: c.id, lane: c.lane, wp: j, spr: 'rival@' + c.id, hp, maxHp: hp, r: 7, hy: 18, xp: 90 + 30 * c.n, dmg: 0, spd: G.p.speed * 0.74, lunge: 0, poise: 0.2, scaleDrop: 1, ducks: 0, st: 0, mv: 'walk', cool: 2, aggro: 0, sc: 1 });
  c.e = e; c.n++;
  UI.toast(`⚔️ ${CHARACTERS[c.id].short} pushes the ${c.lane} lane${c.n > 1 ? ' (stronger)' : ''}`);
}
function bigPush(G) {
  const S = G.lanes, live = LANES.filter((k) => S.towers.some((t) => t.lane === k && !t.dead));
  const k = live.length ? live[S.pushN % live.length] : 'mid', P = S.paths[k];
  S.pushN++; S.pushT = PUSH_EVERY;
  // they storm out from their front tower (or their base once those are gone), so the push reaches you fast
  const near = (o) => { let bi = 0, bd = 1e9; P.forEach(([x, y], i) => { const d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const fr = S.foe.filter((e) => e.lane === k && !e.dead).map(near);
  const j = fr.length ? Math.max(2, Math.min(...fr) - 2) : P.length - 2;
  const tough = 1.6 + 0.1 * S.wave;
  for (let i = 0; i < 6; i++) S.queue.push({ k, type: pick(['imp', 'skel', 'slime']), t: 0.6 + i * 0.35, at: j });
  const cap = G.spawnEnemy('brute', P[j][0], P[j][1], true);
  const chp = dps(G) * 12 * (1 + 0.15 * S.pushN); // about as tough as a rival hero
  Object.assign(cap, { raid: true, lane: k, wp: j, cap: true, xp: cap.xp * 3, hp: chp, maxHp: chp, dmg: cap.dmg * 0.7, spd: cap.spd * 1.1 });
  S.push = { k, cap, broke: false };
  UI.banner(`⚔️ BIG PUSH: ${k.toUpperCase()} LANE`, 'A siege captain is coming. Stop him before he reaches your towers!', 2600, 'dragon');
  sfx.roar(); G.shake = Math.max(G.shake, 4);
}
function spawnLord(G, march) {
  const S = G.lanes, id = S.lordId, [x, y] = G.world.away, hp = dps(G) * 70, name = CHARACTERS[id].short.toUpperCase();
  const e = G.spawnEnemy('skel', x - 40, y + 30);
  Object.assign(e, { champ: true, lord: true, boss: true, hero: id, spr: 'rival@' + id, hp, maxHp: hp, r: 12, hy: 30, xp: 400, dmg: 0, spd: G.p.speed * 0.6, lunge: 0, poise: 0, scaleDrop: 3, ducks: 1, st: 0, mv: 'walk', cool: 2.5, aggro: 0, sc: 1.7, home: { x, y } });
  if (march) Object.assign(e, { march: true, lane: 'mid', wp: S.paths.mid.length - 2 });
  S.lord = e; G.boss = e;
  UI.bossBar(true, `WARLORD ${name}`);
  UI.banner(`👑 WARLORD ${name}`, march ? 'He is marching down the MID lane at your base. Stop him!' : `The ${S.cleared} lane is open. Their Warlord guards the core.`, 3200, 'dragon');
  sfx.roar(); G.shake = Math.max(G.shake, 8);
}
// Rivals fight whatever is near: you (if close, or you hit them), your ducks, your towers, your core.
// Up close to you they dash (red line first), throw a bolt fan and stomp (red ring first).
export function updateChamp(G, e, dt) {
  const S = G.lanes, p = G.p, W = G.world, big = e.lord ? 1.4 : 1;
  e.st += dt; e.hitCd -= dt; e.cool -= dt; e.aggro -= dt; e.kx *= 0.85; e.ky *= 0.85;
  const dp = dist(p, e), leash = e.lord && !e.march && Math.hypot(e.x - e.home.x, e.y - e.home.y) > 240;
  let tg = null;
  if (e.mv === 'walk') {
    if ((dp < (e.lord ? 230 : 140) || e.aggro > 0) && !leash) tg = p;
    else if (!e.lord || e.march) {
      let bd = 90; for (const a of S.allies) { const d = dist(a, e); if (d < bd) { bd = d; tg = a; } }
      if (!tg) for (const t of S.towers) if (!t.dead && dist(t, e) < 130) { tg = t; break; }
      if (!tg && dist(S.home, e) < 140) tg = S.home;
    }
    let gx, gy;
    if (tg) { gx = tg.x; gy = tg.y; }
    else if (e.lord && !e.march) { gx = e.home.x - 30; gy = e.home.y + 30; }
    else { const P = S.paths[e.lane]; while (e.wp > 0 && Math.hypot(P[e.wp][0] - e.x, P[e.wp][1] - e.y) < 30) e.wp--; [gx, gy] = P[e.wp]; }
    const dx = gx - e.x, dy = gy - e.y, d = Math.hypot(dx, dy) || 1;
    if (tg && tg !== p && d < e.r + (tg.r || 16) + 4) { // hit a duck, tower or your core
      if (e.hitCd <= 0) { e.hitCd = 0.8; tg.hp -= tg.ally ? tg.max * (tg.big ? 0.03 : 0.4) : 30 + S.wave * 4; tg.flash = 0.1; tg.hitT = G.time; e.swing = 0.15; }
    } else if (d > (tg === p ? 18 : 6)) {
      const f = tg === p && d > 24 && W.steer(e.x, e.y), ux = f ? f[0] : dx / d, uy = f ? f[1] : dy / d;
      const v = Math.max(e.spd, G.p.speed * (e.lord ? 0.6 : 0.74)); e.x += (ux * v + e.kx) * dt; e.y += (uy * v + e.ky) * dt; e.face = ux < 0 ? -1 : 1;
    }
    if (tg === p && e.cool <= 0) { e.mv = dp < 60 * big ? 'slam' : dp < 190 ? pick(['dash', 'bolts']) : 'bolts'; if (e.lord && Math.random() < 0.25) e.mv = 'call'; e.st = 0; e.la = Math.atan2(p.y - e.y, p.x - e.x); }
  } else if (e.mv === 'dash') {
    if (e.st < 0.6) e.la = e.st < 0.45 ? Math.atan2(p.y - e.y, p.x - e.x) : e.la;
    else if (e.st < 0.92) { e.x += Math.cos(e.la) * 320 * dt; e.y += Math.sin(e.la) * 320 * dt; if (dp < e.r + p.r + 6 && !e.hitDash) { e.hitDash = true; G.damagePlayer(p.maxHp * 0.12 * big); } }
    else { e.mv = 'walk'; e.cool = rand(1.8, 2.8) / big; e.hitDash = false; }
  } else if (e.mv === 'bolts') {
    if (e.st > 0.45 && !e.fired) { e.fired = true; const a = Math.atan2(p.y - e.y, p.x - e.x), n = e.lord ? 3 : 1; for (let k = -n; k <= n; k++) G.fireball(e.x, e.y - e.hy * 0.7, a + k * 0.22, 140, p.maxHp * 0.045, 0, 2.2); sfx.boom(); }
    if (e.st > 0.9) { e.mv = 'walk'; e.cool = rand(1.8, 2.8) / big; e.fired = false; }
  } else if (e.mv === 'slam') {
    const rr = 58 * big;
    if (e.st > 0.75 && !e.fired) { e.fired = true; G.ring(e.x, e.y, rr, '#ff5a3a'); G.burst(e.x, e.y - 6, 18, '#ff8a3a', 130, 0.5); G.shake = Math.max(G.shake, 4); sfx.boom(); if (dp < rr) G.damagePlayer(p.maxHp * 0.1 * big); }
    if (e.st > 1.1) { e.mv = 'walk'; e.cool = rand(1.8, 2.8) / big; e.fired = false; }
  } else if (e.mv === 'call') { // the Warlord whistles up a few guards
    if (e.st > 0.5 && !e.fired) { e.fired = true; for (let k = 0; k < 4; k++) { const q = G.spawnEnemy(pick(['imp', 'skel', 'slime']), e.x + rand(-30, 30), e.y + rand(-30, 30)); q.lane = 'mid'; } UI.toast('📯 The Warlord calls for guards!'); }
    if (e.st > 1) { e.mv = 'walk'; e.cool = 2; e.fired = false; }
  }
  W.collide(e);
  if (dp < e.r + p.r + 2 && e.hitCd <= 0 && e.mv !== 'dash') { G.damagePlayer(p.maxHp * 0.06 * big); e.hitCd = 0.8; }
}
export function champDown(G, e) {
  const S = G.lanes, name = CHARACTERS[e.hero].short.toUpperCase();
  G.burst(e.x, e.y - 12, e.lord ? 60 : 30, '#ffcf4a', 180, 0.9); G.ring(e.x, e.y, e.lord ? 90 : 50, '#ffe07a'); G.shake = e.lord ? 14 : 8; sfx.roar();
  S.xp += e.lord ? 200 : 70; G.scales += e.lord ? 6 : 1; G.dragons++;
  G.text(e.x, e.y - 36, 0, '#7ad0ff', true, `+${e.lord ? 200 : 70} XP`);
  G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: true, t: 0 }, { k: 'heart', x: e.x + 12, y: e.y, v: 25, mag: true, t: 0 });
  if (e.lord) { G.boss = null; UI.bossBar(false); UI.banner(`👑 ${name} TOPPLED`, S.cleared ? 'Their core is open. Smash it!' : 'Knock out every tower in one lane to open their core', 2800, 'win'); return; }
  const c = S.champs.find((q) => q.e === e); if (c) c.t = 22 + 4 * c.n;
  UI.banner(`⚔️ ${name} DOWN`, 'Back in a little while, and tougher', 2000, 'win');
}

// ───────── shop, recall, respawn ─────────
async function shop(G) {
  const S = G.lanes; if (S.shopping || G.busy) return;
  S.shopping = true; G.busy = true;
  while (S.xp >= S.price && !(G.endTimer > 0)) {
    const cards = offer(G, 3 + G.p.luck);
    const c = await UI.chooseCard({ title: '🛒 Base Shop', sub: `🔷 ${Math.floor(S.xp)} XP · this card costs ${S.price} XP`, cards, levels: cards.map((x) => G.owned[x.id] || 0), skip: 'Back to the lanes' });
    if (!c) break;
    S.xp -= S.price; S.bought++; S.price = 60 + S.bought * 30;
    await G.take(c);
  }
  G.busy = false; S.shopping = false;
}
function recall(G, dt, atHome) {
  const S = G.lanes, p = G.p;
  const still = !input.mx && !input.my && !p.mv && !p.jump;
  S.still = still ? S.still + dt : 0;
  const hurt = p.hp < (S.lastHp ?? p.hp); S.lastHp = p.hp;
  const b = rcBtn();
  if (want) { want = false; if (!atHome && !S.force) { S.force = true; S.rc = 0; sfx.card(); } }
  if (S.force) { // asked for: a quick channel, any time, cancelled by moving or taking a hit
    if (!still || hurt || atHome) { S.force = false; S.rc = 0; if (b) b.classList.remove('on'); if (!atHome) UI.toast(hurt ? '🏠 Recall interrupted' : '🏠 Recall cancelled'); return; }
    S.rc += dt; if (b) b.classList.add('on');
    if (Math.random() < dt * 20) G.spark(p.x + rand(-10, 10), p.y, 1, '#7ad0ff', 10, 0.6, 2, true, -60);
    if (S.rc >= 1.6) { S.force = false; if (b) b.classList.remove('on'); goHome(G); }
    return;
  }
  let foe = false; if (S.still >= 1.2 && !atHome) G.near(p.x, p.y, 150, (o) => { if (!o.prop && !(o.jg && !(o.ag > 0))) { foe = true; return true; } });
  if (atHome || S.still < 1.2 || hurt || foe) { S.rc = 0; if (hurt || foe) S.still = 0; return; }
  S.rc += dt;
  if (Math.random() < dt * 14) G.spark(p.x + rand(-10, 10), p.y, 1, '#7ad0ff', 10, 0.6, 2, true, -60);
  if (S.rc >= 2.2) goHome(G);
}
function goHome(G) {
  const S = G.lanes, p = G.p;
  S.rc = 0; S.still = 0; Object.assign(p, { x: S.home.x + 30, y: S.home.y - 20 }); G.cam.x = p.x; G.cam.y = p.y; G.ring(p.x, p.y, 40, '#7ad0ff'); sfx.heart(); UI.toast('🏠 Recalled to base');
}
export function lanesRespawn(G) {
  const S = G.lanes, p = G.p, H = S.home;
  S.deaths++;
  G.burst(p.x, p.y - 10, 30, '#ffffff', 140, 0.8);
  Object.assign(p, { hp: p.maxHp, inv: 3, x: H.x + 30, y: H.y - 20, lv: 0, zs: 0, mv: null, jump: null, dashT: 0 });
  G.cam.x = p.x; G.cam.y = p.y; G.ebullets.length = 0;
  G.ring(p.x, p.y, 40, '#5aff7a'); sfx.heart();
  UI.banner('💫 BACK AT YOUR BASE', S.xp >= S.price ? 'Spend your XP at the shop, then head back out' : 'Head back out when you are ready', 2200, 'win');
  S.inBase = false;
}

// ───────── drawing ─────────
export function drawLanesGround(G, ctx, t) {
  const S = G.lanes; if (!S) return;
  drawLanesLife(G, ctx, t); drawJungleGround(G, ctx, t);
  const H = S.home, c = CH.color || '#5aff7a', hurt = G.time - H.hitT < 0.15;
  ctx.globalAlpha = 0.18 + Math.sin(t * 2) * 0.04; E(ctx, H.x, H.y, 64, 40, '#5aff7a'); ctx.globalAlpha = 1; // the shop / heal circle
  E(ctx, H.x, H.y, 28, 11, '#00000055');
  R(ctx, H.x - 20, H.y - 28, 40, 28, hurt ? '#fff' : '#5a6a7a'); R(ctx, H.x - 20, H.y - 28, 40, 3, '#8a9aaa');
  for (let k = 0; k < 4; k++) R(ctx, H.x - 20 + k * 11, H.y - 34, 7, 6, '#5a6a7a');
  R(ctx, H.x - 5, H.y - 12, 10, 12, '#2a1a14');
  ctx.globalCompositeOperation = 'lighter'; E(ctx, H.x, H.y - 42, 8 + Math.sin(t * 3), 8 + Math.sin(t * 3), c + '44'); ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(H.x, H.y - 50); ctx.lineTo(H.x + 5, H.y - 42); ctx.lineTo(H.x, H.y - 34); ctx.lineTo(H.x - 5, H.y - 42); ctx.fill();
  R(ctx, H.x + 24, H.y - 22, 14, 12, '#8a5a32'); R(ctx, H.x + 22, H.y - 26, 18, 4, '#3a9ad8'); // shop stall
  ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe07a'; itext(ctx, S.xp >= S.price ? '🛒 SHOP' : 'SHOP', H.x + 31, H.y - 30);
  bar(ctx, H.x, H.y - 58, 44, H.hp / H.max, '#5aff7a');
  for (const tw of S.towers) {
    E(ctx, tw.x, tw.y, 10, 4, '#00000055');
    if (tw.dead) { R(ctx, tw.x - 8, tw.y - 5, 16, 5, '#4a5a6a'); R(ctx, tw.x - 4, tw.y - 8, 6, 3, '#4a5a6a'); continue; }
    const f = G.time - tw.hitT < 0.1;
    R(ctx, tw.x - 7, tw.y - 20, 14, 20, f ? '#fff' : '#4a5a6a'); R(ctx, tw.x - 8, tw.y - 22, 16, 3, '#7a8a9a');
    ctx.strokeStyle = '#2a3440'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tw.x, tw.y - 24); ctx.lineTo(tw.x + Math.cos(tw.a) * 10, tw.y - 24 + Math.sin(tw.a) * 10); ctx.stroke();
    E(ctx, tw.x, tw.y - 24, 4, 4, '#3ac0ff');
    if (tw.tr) { ctx.strokeStyle = '#9af0ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(tw.x, tw.y - 24); ctx.lineTo(tw.tr.x, tw.tr.y); ctx.stroke(); }
    bar(ctx, tw.x, tw.y - 32, 20, tw.hp / tw.max, '#5aff7a');
  }
  for (const a of S.allies) { // duck knights: little yellow ducks with a helmet and a sword (Big Bill is one, scaled up, with a crown)
    drawBlessGlow(G, ctx, a);
    if (a.big) { ctx.save(); ctx.translate(Math.round(a.x), Math.round(a.y)); ctx.scale(2.4, 2.4); duck(ctx, { ...a, x: 0, y: 0 }, true); ctx.restore(); bar(ctx, a.x, a.y - 40, 30, a.hp / a.max, '#fff07a'); continue; }
    duck(ctx, a);
  }
  const p = G.p; if (S.rc > 0) { ctx.strokeStyle = '#7ad0ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 16, -Math.PI / 2, -Math.PI / 2 + TAU * (S.rc / 2.2)); ctx.stroke(); }
}
function duck(ctx, a, crown) {
  const x = a.x, y = a.y, f = a.face || 1, fl = a.flash > 0;
  E(ctx, x, y, 5, 2, '#00000055');
  E(ctx, x, y - 4, 5, 4, fl ? '#fff' : '#ffd23a'); E(ctx, x + f * 3, y - 9, 3, 3, fl ? '#fff' : '#ffd23a');
  R(ctx, x + f * 5 - (f < 0 ? 2 : 0), y - 9, 2, 1, '#ff8a1a'); R(ctx, x + f * 3 - 3, y - 13, 6, 2, '#9aa4b0'); R(ctx, x + f * 4, y - 10, 1, 1, '#111');
  ctx.strokeStyle = '#e0e8f0'; ctx.lineWidth = 1.5; ctx.beginPath(); const sa = a.sw > 0 ? 0.2 : -1.1; ctx.moveTo(x + f * 4, y - 4); ctx.lineTo(x + f * (4 + Math.cos(sa) * 7), y - 4 + Math.sin(sa) * 7); ctx.stroke();
  if (crown) { R(ctx, x + f * 3 - 3, y - 16, 6, 2, '#ffd23a'); R(ctx, x + f * 3 - 3, y - 18, 1, 2, '#ffd23a'); R(ctx, x + f * 3, y - 18, 1, 2, '#ffd23a'); R(ctx, x + f * 3 + 2, y - 18, 1, 2, '#ffd23a'); R(ctx, x + f * 3 - 1, y - 16, 1, 1, '#3ac0ff'); }
  else if (a.hp < a.max) bar(ctx, x, y - 17, 10, a.hp / a.max, '#5aff7a');
}
export function drawLaneProp(G, ctx, e, t) {
  const x = e.x, y = e.y, fl = e.flash > 0;
  E(ctx, x, y, e.r + 6, 6, '#00000066');
  if (e.tr) { ctx.strokeStyle = '#ff7a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - e.hy - 6); ctx.lineTo(e.tr.x, e.tr.y); ctx.stroke(); }
  if (e.ln === 'core') {
    const sh = shielded(G.lanes);
    R(ctx, x - 22, y - 28, 44, 28, fl ? '#fff' : '#6a2a2a'); R(ctx, x - 22, y - 28, 44, 3, '#9a4a3a');
    for (let n = 0; n < 4; n++) R(ctx, x - 22 + n * 12, y - 34, 7, 6, '#6a2a2a');
    E(ctx, x, y - 44, 10, 10, fl ? '#fff' : '#ff3a3a'); E(ctx, x - 2, y - 47, 3, 3, '#ffb0a0');
    if (sh) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(120,200,255,${0.4 + Math.sin(t * 5) * 0.15})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 26, 32, 36, 0, 0, TAU); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
    bar(ctx, x, y - 62, 48, e.hp / e.maxHp, '#ff5a3a');
    return;
  }
  const k = e.kick > 0 ? 2 : 0;
  R(ctx, x - 7, y - 22, 14, 22, fl ? '#fff' : '#5a3a3a'); R(ctx, x - 8, y - 24, 16, 3, '#8a5a4a'); R(ctx, x - 7, y - 12, 14, 1, '#3a2020');
  E(ctx, x, y - 27 + k, 5, 5, fl ? '#fff' : '#ff5a3a'); E(ctx, x - 1, y - 28 + k, 2, 2, '#ffb0a0');
  bar(ctx, x, y - 38, 22, e.hp / e.maxHp, '#ff8a3a');
}
export function drawChamp(G, ctx, e, t) {
  const y = e.y, flip = (e.face || (G.p.x < e.x ? -1 : 1)) < 0, fr = e.mv === 'walk' ? Math.floor(t * 8) % 2 : 0, sc = e.sc;
  if (e.mv === 'dash' && e.st < 0.6) { ctx.globalAlpha = 0.3 + (e.st / 0.6) * 0.4; ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 9 * sc; ctx.beginPath(); ctx.moveTo(e.x, y); ctx.lineTo(e.x + Math.cos(e.la) * 160, y + Math.sin(e.la) * 160); ctx.stroke(); ctx.globalAlpha = 1; }
  if (e.mv === 'slam' && !e.fired) { const rr = 58 * (e.lord ? 1.4 : 1); ctx.globalAlpha = 0.25 + (e.st / 0.75) * 0.4; ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, y, rr, rr * 0.42, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  E(ctx, e.x, y + 1, 9 * sc, 3.5 * sc, '#ff3a3a55'); // red team ring
  ctx.save(); ctx.translate(e.x, y + 1); ctx.scale(sc, sc); spr(ctx, e.spr, 0, 0, fr, flip, e.flash > 0); ctx.restore();
  const nm = CHARACTERS[e.hero].short;
  ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; itext(ctx, nm, e.x + 1, y - 37 * sc); ctx.fillStyle = '#ff9a8a'; itext(ctx, nm, e.x, y - 38 * sc);
  if (!e.lord) bar(ctx, e.x, y - 36 * sc + 2, 30, e.hp / e.maxHp, '#ff5a5a');
}
export function drawLanesHud(G, ctx, W, H) {
  const S = G.lanes; if (!S) return;
  const w = Math.min(150, W * 0.3), y = innerHeight < 460 ? 57 : 44, x1 = W / 2 - w - 6, x2 = W / 2 + 6;
  const row = (x, label, f, col) => {
    R(ctx, x - 1, y - 1, w + 2, 7, '#000000aa'); R(ctx, x, y, w * clamp(f, 0, 1), 5, col);
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#000'; itext(ctx, label, x + 1, y - 2); ctx.fillStyle = '#fff'; itext(ctx, label, x, y - 3);
  };
  row(x1, '🏠 YOUR BASE', S.home.hp / S.home.max, G.time - S.home.hitT < 0.3 ? '#ffcf4a' : '#5aff7a');
  row(x2, shielded(S) ? '🛡️ RIVAL BASE' : '🏰 RIVAL BASE (open!)', S.core.hp / S.core.maxHp, '#ff5a3a');
  // lane map: bases, towers, squads, rivals, you
  const m = G.world.mini, s = 0.56, mw = Math.round(m.width * s), mh = Math.round(m.height * s), mx = W - mw - 8, my = 34, f = s / 16;
  ctx.globalAlpha = 0.88; R(ctx, mx - 2, my - 2, mw + 4, mh + 4, '#000'); ctx.imageSmoothingEnabled = false; ctx.drawImage(m, mx, my, mw, mh); ctx.globalAlpha = 1;
  const dot = (x, y, c, r = 1.5) => R(ctx, mx + x * f - r, my + y * f - r, r * 2, r * 2, c);
  for (const a of S.allies) dot(a.x, a.y, '#ffd23a', a.big ? 2.5 : 1);
  for (const e of G.enemies) if (e.raid && !e.dead) dot(e.x, e.y, '#ff7a5a', 1);
  for (const tw of S.towers) if (!tw.dead) dot(tw.x, tw.y, '#3ac0ff', 2);
  for (const e of S.foe) if (!e.dead) dot(e.x, e.y, '#ff3a3a', 2);
  for (const c of S.champs) if (c.e && !c.e.dead) dot(c.e.x, c.e.y, '#ff9aff', 2);
  if (S.lord && !S.lord.dead) dot(S.lord.x, S.lord.y, '#ff3aff', 3);
  if (S.push && Math.sin(G.time * 10) > -0.2) dot(S.push.cap.x, S.push.cap.y, '#ff2a2a', 3);
  dot(S.home.x, S.home.y, '#5aff7a', 3); if (!S.core.dead) dot(S.core.x, S.core.y, '#ff3a3a', 3);
  drawJungleHud(G, ctx, W, y, { dot });
  dot(G.p.x, G.p.y, Math.sin(G.time * 8) > -0.3 ? '#fff' : '#6aff5a', 2);
  if (S.rc > 0) { ctx.textAlign = 'center'; ctx.fillStyle = '#7ad0ff'; ctx.font = 'bold 10px Rubik, sans-serif'; itext(ctx, S.force ? `🏠 Recalling… ${Math.max(0, 1.6 - S.rc).toFixed(1)}s` : '🏠 Recalling… move to stay', W / 2, y + 20); }
}
