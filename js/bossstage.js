// Stage tricks for the campaign bosses (dragon gauntlet + Hell Run). From phase 2 each one starts a little puzzle in the arena:
// solve it and the boss is stunned ('dizzy', e.win) and takes extra damage; get it wrong and it costs you.
// A trick belongs to the BOSSES key, so a hero's own gauntlet bosses (tall lady, yeti…) use the trick of the slot they fill.
// TRICKS[key] = { tip, win, t (stun seconds), start(G, e, S) → false if there is no room, update(G, e, S, dt) → 'win' | 'end' | undefined,
//   ground(G, ctx, S, t, e), over(G, ctx, S, t, e), hold (true: the boss stops its own moves and stands still while it runs), pose (its state) }.
// Everything drawn on the floor goes through zt() so it sits on raised ground.
import { TAU, rand, pick, clamp, angDiff } from './util.js';
import { text as itext, drawIcon } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';
import { E, R, P } from './sprites.js';
import { Puppet } from './rig.js';
import { BEASTS, beastOf } from './beasts.js';

const { hypot, sin, cos, atan2, max, min, PI } = Math;
const EVERY = [0, 0, 12, 9], MUL = 2; // seconds between tricks in phase 2 and 3; damage while stunned
const floor = (G, x, y) => G.world.tileAt(x, y) === 0 && G.world.flowAt(x, y) >= 0;
// a walkable spot r0–r1 from (x, y), at the player's height if possible, not on top of the others
function spot(G, x, y, r0, r1, list = [], gap = 50) {
  let best = null;
  for (let i = 0; i < 70; i++) {
    const a = rand(TAU), r = rand(r0, r1), q = { x: x + cos(a) * r, y: y + sin(a) * r * 0.8 };
    if (!floor(G, q.x, q.y) || !floor(G, q.x - 9, q.y) || !floor(G, q.x + 9, q.y) || list.some((o) => hypot(o.x - q.x, o.y - q.y) < gap)) continue;
    if (G.world.hAt(q.x, q.y) === (G.p.lv || 0)) return q;
    best = best || q;
  }
  return best;
}
function spots(G, n, r0, r1, gap) { const l = []; for (let i = 0; i < n; i++) { const q = spot(G, G.p.x, G.p.y, r0, r1, l, gap); if (!q) return null; l.push(q); } return l; }
export const muzzle = (e) => (e.muz ? [e.x + e.muz[0], e.y - e.fly + e.muz[1]] : [e.x, e.y - (e.cfg.mouth ?? 52)]);
const near = (G, q, r) => hypot(G.p.x - q.x, G.p.y - q.y) < r;
const ell = (ctx, x, y, r, c, w) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, TAU); if (w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); } };
const pie = (ctx, x, y, r, k, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, -PI / 2, -PI / 2 + TAU * clamp(k, 0, 1)); ctx.stroke(); };
const arrow = (ctx, x, y, t, c = '#ffe07a') => { const Y = y + sin(t * 7) * 2; P(ctx, [x - 5, Y - 7, x + 5, Y - 7, x, Y], '#140a12'); P(ctx, [x - 3.5, Y - 6, x + 3.5, Y - 6, x, Y - 1.5], c); };

export const TRICKS = {
  // three vents blow in turn: be somewhere else, and have the boss hovering over one
  scorch: { tip: '🌋 Vents! Lure the boss over one as it blows', win: 'SINGED!', t: 4.5,
    start(G, e, S) { S.v = spots(G, 3, 45, 120, 70); return S.v && (S.n = 0, S.u = 0, true); },
    update(G, e, S, dt) {
      S.u += dt; const v = S.v[S.n % 3];
      if (S.u < 1.6) return;
      if (!S.blown) { S.blown = true; sfx.boom(); G.shake = max(G.shake, 5); G.ring(v.x, v.y, 36, '#ff8a2a'); G.burst(v.x, v.y - 8, 24, '#ffcf4a', 130, 0.7); }
      for (let i = 0; i < 2; i++) G.spark(v.x + rand(-14, 14), v.y - rand(0, 20), 1, pick(['#ffcf4a', '#ff7a1a', '#ff3a1a']), 16, 0.6, rand(3, 6), true, -170);
      if (hypot(e.x - v.x, (e.y - v.y) * 1.3) < 27) return 'win';
      if (near(G, v, 28)) G.damagePlayer(e.dmg * 0.7);
      if (S.u > 2.3) { S.u = 0; S.blown = false; if (++S.n >= 5) return 'end'; }
    },
    ground(G, ctx, S, t) { S.v.forEach((v, i) => { const y = v.y - zt(G, v), on = i === S.n % 3, nx = i === (S.n + 1) % 3, k = on ? min(1, S.u / 1.6) : 0; ell(ctx, v.x, y, 27, '#2a1418'); ell(ctx, v.x, y, 21, '#4a1c14'); ell(ctx, v.x, y, 8 + k * 13, on ? (S.blown ? '#fff0b0' : '#ff7a1a') : '#8a2a14'); for (let j = 0; j < 7; j++) { const a = (j / 7) * TAU + i; E(ctx, v.x + cos(a) * 25, y + sin(a) * 15, 5, 3.4, j % 2 ? '#5a4448' : '#6e565a'); } if (on) { ell(ctx, v.x, y, 32, `rgba(255,90,40,${0.4 + sin(t * 18) * 0.3})`, 2); pie(ctx, v.x, y, 32, k, '#ffe07a'); } else if (nx) ell(ctx, v.x, y, 32, 'rgba(255,180,90,.3)', 1); }); } },
  // a blizzard: run from bonfire to bonfire
  frost: { tip: '🔥 Blizzard! Stay by the lit bonfire', win: 'THAWED OUT!', t: 4.5,
    start(G, e, S) { S.v = []; let o = G.p; for (let i = 0; i < 3; i++) { const q = spot(G, o.x, o.y, i ? 70 : 35, i ? 125 : 80, S.v, 60); if (!q) return false; S.v.push(q); o = q; } S.u = 0; S.cold = 0; S.bit = 0; S.hurt = 0; return true; },
    update(G, e, S, dt) {
      S.u += dt; const n = min(2, (S.u / 3.6) | 0); S.n = n; const warm = near(G, S.v[n], 36);
      if (warm) S.cold = max(0, S.cold - dt * 1.5); else S.cold = min(1, S.cold + dt * 0.45);
      if (S.cold >= 1) { S.bit -= dt; if (S.bit <= 0) { S.bit = 0.8; S.hurt++; G.damagePlayer(e.dmg * 0.45); } }
      if (Math.random() < dt * 14) G.spark(S.v[n].x + rand(-5, 5), S.v[n].y - 8, 1, '#ffb03a', 12, 0.7, 3, true, -60);
      if (S.u > 10.8) { if (S.hurt > 1) return 'end'; for (const v of S.v) G.burst(v.x, v.y - 10, 20, '#ffcf4a', 150, 0.8); return 'win'; }
    },
    ground(G, ctx, S, t) { S.v.forEach((v, i) => { const y = v.y - zt(G, v), on = i === S.n, nx = i === S.n + 1 && (S.u % 3.6) > 2.4; if (on) { ctx.globalCompositeOperation = 'lighter'; ell(ctx, v.x, y, 36, `rgba(255,150,40,${0.2 + sin(t * 9) * 0.04})`); ctx.globalCompositeOperation = 'source-over'; ell(ctx, v.x, y, 36, '#ffcf4a', 1.5); pie(ctx, v.x, y, 39, 1 - (S.u % 3.6) / 3.6, '#fff0b0'); } else if (nx) ell(ctx, v.x, y, 36, `rgba(255,207,74,${0.4 + sin(t * 16) * 0.4})`, 2);
      for (let j = 0; j < 6; j++) { const a = (j / 6) * TAU; E(ctx, v.x + cos(a) * 9, y + sin(a) * 5, 3, 2.2, '#7a7484'); } P(ctx, [v.x - 8, y, v.x + 6, y - 6, v.x + 8, y - 3, v.x - 6, y + 3], '#6a4426'); P(ctx, [v.x + 8, y, v.x - 6, y - 6, v.x - 8, y - 3, v.x + 6, y + 3], '#8a5a34'); if (on) flame(ctx, v.x, y - 3, 1.3, t + i); else if (nx) flame(ctx, v.x, y - 3, 0.5, t + i); if (on || nx) arrow(ctx, v.x, y - 28, t); }); },
    over(G, ctx, S, t) { // snow streaks round the player and a cold meter
      const p = G.p; ctx.fillStyle = `rgba(190,230,255,${0.16 + S.cold * 0.16})`; ctx.fillRect(p.x - 500, p.y - 400, 1000, 800); ctx.fillStyle = 'rgba(255,255,255,.75)';
      for (let i = 0; i < 130; i++) { const sp = 190 + (i % 5) * 40; ctx.fillRect(p.x - 360 + ((i * 97 + t * sp) % 720), p.y - 230 + ((i * 61 + t * sp * 0.45) % 460), 3 + (i % 5) * 2, i % 6 ? 1 : 2); }
      R(ctx, p.x - 12, p.y - zt(G, p) - 36, 24, 4, '#140a12'); R(ctx, p.x - 11, p.y - zt(G, p) - 35, 22 * S.cold, 2, S.cold >= 1 ? '#ffffff' : '#7ac8ff'); } },
  // the hoard spills: steal all five piles before the time is up
  aurum: { tip: '👑 Spilled gold! Grab all 5 piles before time runs out', win: 'GOLD TANTRUM!', t: 5,
    start(G, e, S) { S.v = spots(G, 5, 45, 135, 45); S.u = 9.5; return !!S.v; },
    update(G, e, S, dt) {
      S.u -= dt;
      for (const v of S.v) if (!v.got && near(G, v, 20)) { v.got = true; G.burst(v.x, v.y - 6, 16, '#ffcf3a', 110, 0.6); G.text(v.x, v.y - 20, 0, '#ffe07a', false, `${S.v.filter((q) => q.got).length}/5`); sfx.level(); }
      if (S.v.every((v) => v.got)) return 'win';
      if (S.u <= 0) { for (const v of S.v) if (!v.got) G.meteor(v.x, v.y, e.dmg * 0.8, 0.9, 34, '#ffcf3a'); for (let i = 0; i < 4; i++) G.meteor(G.p.x + rand(-50, 50), G.p.y + rand(-40, 40), e.dmg * 0.8, 1 + i * 0.25, 30, '#ffcf3a'); return 'end'; }
    },
    ground(G, ctx, S, t) { for (const v of S.v) { if (v.got) continue; const y = v.y - zt(G, v); pie(ctx, v.x, y, 18, S.u / 9.5, S.u < 3 ? '#ff5a3a' : '#ffe07a'); E(ctx, v.x, y, 13, 6, '#a87014'); E(ctx, v.x, y - 3, 10, 5, '#e0a82a'); E(ctx, v.x, y - 6, 6, 3.6, '#ffcf3a'); for (let i = 0; i < 5; i++) R(ctx, v.x - 9 + i * 4, y - 2 - (i % 3) * 2, 3, 1, '#fff0b0'); P(ctx, [v.x + 3, y - 8, v.x + 6, y - 12, v.x + 9, y - 8, v.x + 6, y - 4], '#ff3a5a'); if (sin(t * 5 + v.x) > 0.8) R(ctx, v.x - 3, y - 11, 2, 2, '#fff'); arrow(ctx, v.x, y - 18, t); } } },
  // bubbling mud: make it charge across a patch
  mossback: { tip: '💧 Bubbling mud! Make the boss charge over it', win: 'FLIPPED OVER!', t: 5,
    start(G, e, S) { S.v = spots(G, 2, 60, 120, 90); S.u = 11; e.force = 'swoop'; return !!S.v; },
    update(G, e, S, dt) {
      S.u -= dt; e.force = 'swoop'; if (e.state === 'idle') e.st += dt; // impatient while the mud is up
      if (e.state === 'swoop' && e.st > 0.9) for (const v of S.v) if (hypot(e.x - v.x, (e.y - v.y) * 1.3) < 27) { G.burst(v.x, v.y - 8, 34, '#8a7a3a', 170, 0.8); return 'win'; }
      if (S.u <= 0) { for (const v of S.v) G.meteor(v.x, v.y, e.dmg * 0.6, 0.8, 30, '#6a6a32'); return 'end'; }
    },
    ground(G, ctx, S, t) { S.v.forEach((v, i) => { const y = v.y - zt(G, v); ell(ctx, v.x, y, 28, '#2c2a14'); ell(ctx, v.x, y, 24, '#4a4420'); ell(ctx, v.x - 3, y - 2, 15, '#625a2a'); for (let j = 0; j < 4; j++) { const k = (t * 0.9 + j / 4 + i * 0.3) % 1, x = v.x - 14 + j * 9; E(ctx, x, y - 2 + (j % 2) * 5, 4 * k, 3.4 * k, k > 0.88 ? '#e0d890' : '#8a8040'); } ell(ctx, v.x, y, 30, `rgba(224,216,144,${0.35 + sin(t * 5 + i) * 0.2})`, 1.5); }); } },
  // heart-roots heal her until you smash them
  gnarlroot: { tip: '🌱 Heart-roots are healing the boss. Smash all 3!', win: 'UPROOTED!', t: 5,
    start(G, e, S) {
      const v = spots(G, 3, 60, 130, 70); if (!v) return false;
      S.cap = min(e.maxHp, e.hp + e.maxHp * 0.07); S.u = 22;
      S.props = v.map((q) => Object.assign(G.spawnEnemy('imp', q.x, q.y), { prop: true, root: true, hp: e.maxHp * 0.022, maxHp: e.maxHp * 0.022, r: 10, hy: 12, xp: 0, dmg: 0, spd: 0, lunge: 0, fly: 0, shoot: 0, elite: false, v: null, scale: 1, scaleDrop: 0, ducks: 0 }));
      return true;
    },
    update(G, e, S, dt) {
      const l = S.props.filter((q) => !q.dead); S.u -= dt;
      if (!l.length) return 'win';
      if (e.hp < S.cap) e.hp = min(S.cap, e.hp + e.maxHp * 0.003 * l.length * dt);
      if (S.u <= 0) { for (const q of l) { q.dead = true; G.burst(q.x, q.y - 8, 12, '#6a4426', 80, 0.6); } return 'end'; }
    },
    ground(G, ctx, S, t, e) { for (const q of S.props) { if (q.dead) continue; ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 4; ctx.beginPath(); const mx = (q.x + e.x) / 2, my = (q.y + e.y) / 2 + 14; ctx.moveTo(q.x, q.y - zt(G, q)); ctx.quadraticCurveTo(mx, my, e.x, e.y); ctx.stroke(); ctx.strokeStyle = '#6a4a26'; ctx.lineWidth = 1.5; ctx.stroke(); for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1, u = 1 - k; E(ctx, u * u * q.x + 2 * u * k * mx + k * k * e.x, u * u * q.y + 2 * u * k * my + k * k * e.y, 3, 2.4, '#c8ff5a'); } } } },
  // a hypnotic stare: put a mirror between you and her
  hiss: { tip: '👀 Hypno stare! Hide behind a mirror', win: 'HYPNOTISED!', t: 5, hold: true, pose: 'gaze',
    start(G, e, S) { S.v = spots(G, 3, 30, 85, 45); S.u = 0; S.x = G.p.x; S.y = G.p.y; return !!S.v && hypot(G.p.x - e.x, G.p.y - e.y) > 70; },
    update(G, e, S, dt) {
      S.u += dt; if (S.u < 3.6) { S.x += (G.p.x - S.x) * min(1, dt * 5); S.y += (G.p.y - S.y) * min(1, dt * 5); }
      e.ang = atan2(S.y - 12 - (e.y - 78), S.x - e.x);
      const dx = S.x - e.x, dy = S.y - e.y, L = dx * dx + dy * dy || 1; // the mirror standing in the line of sight
      S.m = S.v.find((v) => { const k = ((v.x - e.x) * dx + (v.y - e.y) * dy) / L; return k > 0.15 && k < 1.02 && hypot(e.x + dx * k - v.x, e.y + dy * k - v.y) < 16; });
      if (S.u > 3.95) {
        sfx.boom(); G.shake = max(G.shake, 6);
        if (S.m) { G.burst(S.m.x, S.m.y - 14, 26, '#ff9af0', 150, 0.7); return 'win'; }
        if (hypot(G.p.x - S.x, G.p.y - S.y) < 26) { G.damagePlayer(e.dmg * 1.1); G.text(G.p.x, G.p.y - 42, 0, '#ff9af0', true, 'DIZZY EYES!'); }
        G.burst(S.x, S.y - 10, 20, '#ff6af0', 110, 0.6); return 'end';
      }
    },
    ground(G, ctx, S, t, e) { for (const v of S.v) { const y = v.y - zt(G, v), on = v === S.m; ell(ctx, v.x, y, 13, 'rgba(0,0,0,.3)'); if (on) ell(ctx, v.x, y, 18, '#7affe0', 2); R(ctx, v.x - 7, y - 4, 14, 4, '#6a4426'); E(ctx, v.x, y - 17, 10, 14, '#c9962a'); E(ctx, v.x, y - 17, 8, 12, on ? '#e0fff8' : '#8ac0d8'); P(ctx, [v.x - 5, y - 14, v.x + 2, y - 26, v.x + 5, y - 24, v.x - 2, y - 10], '#ffffff'); E(ctx, v.x, y - 32, 3, 2, '#ffcf3a'); if (!on) arrow(ctx, v.x, y - 38, t); } },
    over(G, ctx, S, t, e) { const [mx, my] = muzzle(e), tg = S.m || S, tx = tg.x, ty = tg.y - zt(G, tg) - 14, lock = S.u >= 3.6, k = min(1, S.u / 3.6); ctx.strokeStyle = S.m ? 'rgba(122,255,224,.8)' : `rgba(255,106,240,${0.3 + k * 0.5})`; ctx.lineWidth = lock ? 6 : 1.5 + k * 2; ctx.beginPath(); ctx.moveTo(mx, my - 8); ctx.lineTo(tx, ty); ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.strokeStyle = i % 2 ? '#ffe07a' : '#ff6af0'; ctx.lineWidth = 1.5; const r = ((t * 14 + i * 7) % 21) + 2; ctx.globalAlpha = 1 - r / 24; ctx.beginPath(); ctx.arc(tx, ty, r, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; pie(ctx, S.x, S.y - zt(G, S), 22, k, lock ? '#ffffff' : '#ff6af0'); } },
  // feed the greedy gator a chili
  chomp: { tip: '🔥 Grab the chili and run it up to the boss to feed it', win: 'TOO SPICY!', t: 5,
    start(G, e, S) { S.q = spot(G, G.p.x, G.p.y, 50, 120); S.u = 11; S.hold = false; return !!S.q; },
    update(G, e, S, dt) {
      S.u -= dt;
      if (!S.hold && near(G, S.q, 18)) { S.hold = true; S.u = max(S.u, 7); sfx.level(); G.text(G.p.x, G.p.y - 40, 0, '#ff6a3a', false, 'FEED IT!'); }
      if (S.hold && near(G, e, 66)) { e.spicy = true; const [x, y] = muzzle(e); G.burst(x, y, 30, '#ff5a2a', 160, 0.8); return 'win'; }
      if (S.u <= 0) { e.force = 'spit'; return 'end'; } // eats it in its own time, and spits the rest at you
    },
    ground(G, ctx, S, t, e) { if (!S.hold) { const y = S.q.y - zt(G, S.q); pie(ctx, S.q.x, y, 18, S.u / 11, '#ff6a3a'); chili(ctx, S.q.x, y - 8, 1.3, sin(t * 4) * 0.2); arrow(ctx, S.q.x, y - 24, t, '#ff8a5a'); } else { ell(ctx, e.x, e.y, 66, `rgba(255,120,60,${0.5 + sin(t * 9) * 0.3})`, 2); pie(ctx, e.x, e.y, 70, S.u / 11, '#ffe07a'); } },
    over(G, ctx, S, t) { if (S.hold) chili(ctx, G.p.x, G.p.y - zt(G, G.p) - 40 + sin(t * 6), 1.2, 0.2); } },
  // three tongue lashes: dodge them all and the last one sticks
  croak: { tip: '🎯 Tongue lash! Dodge all 3 and it gets stuck', win: 'TONGUE TIED!', t: 5, hold: true, pose: 'lash',
    start(G, e, S) { const d = hypot(G.p.x - e.x, G.p.y - e.y); if (d > 190 || d < 45) return false; S.n = 0; S.u = 0; S.a = atan2(G.p.y - e.y, G.p.x - e.x); S.len = 0; return true; },
    update(G, e, S, dt) {
      const W = 1.15 - S.n * 0.12, p = G.p; S.u += dt; e.st2 = S.u < W ? 0 : 1;
      if (S.yank > 0) { S.yank -= dt; const d = hypot(e.x - p.x, e.y - p.y) || 1; if (d > 60) G.world.move(p, ((e.x - p.x) / d) * 420 * dt, ((e.y - p.y) / d) * 420 * dt); S.len = min(S.len, d); return S.yank <= 0 ? 'end' : undefined; }
      if (S.u < W) { if (S.u < W - 0.38) S.a += angDiff(atan2(p.y - e.y, p.x - e.x), S.a) * min(1, dt * 9); e.ang = S.a; S.len = 0; S.hit = false; return; }
      const k = S.u - W; S.len = 200 * (k < 0.12 ? k / 0.12 : k < 0.34 || S.n >= 2 ? 1 : max(0, 1 - (k - 0.34) / 0.2));
      if (!S.whip) { S.whip = true; sfx.boom(); }
      if (k < 0.34) { const dx = p.x - e.x, dy = p.y - e.y, al = dx * cos(S.a) + dy * sin(S.a), off = Math.abs(-dx * sin(S.a) + dy * cos(S.a)); if (al > 0 && al < S.len && off < 14 && p.dashT <= 0 && p.inv <= 0 && !p.mv) { G.damagePlayer(e.dmg * 0.8); S.yank = 0.35; G.text(p.x, p.y - 40, 0, '#ff8ab0', true, 'SLURP!'); return; } }
      if (S.n >= 2 && k > 0.4) { e.tongue = { x: e.x + cos(S.a) * 200, y: e.y + sin(S.a) * 200 }; return 'win'; }
      if (k > 0.54) { S.n++; S.u = 0; S.whip = false; }
    },
    ground(G, ctx, S, t, e) { if (S.yank > 0 || S.len) return; const W = 1.15 - S.n * 0.12, k = S.u / W, lock = S.u > W - 0.38; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(S.a); ctx.fillStyle = `rgba(255,60,90,${lock ? 0.5 : 0.22})`; ctx.fillRect(0, -13, 200, 26); ctx.fillStyle = 'rgba(255,150,170,.45)'; ctx.fillRect(0, -13, 200 * min(1, k), 26); ctx.restore(); for (let i = 0; i < 3; i++) E(ctx, e.x - 12 + i * 12, e.y + 14, 4, 3, i < S.n ? '#7affe0' : '#5a2a3a'); },
    over(G, ctx, S, t, e) { if (S.len > 4) tongue(ctx, e, e.x + cos(S.a) * S.len, e.y + sin(S.a) * S.len - 6, t); } },
  // three heads snap at you: run a ring round the boss and they tie themselves in a knot
  muckmaw: { tip: '🌀 The heads follow you. Run a full circle around the boss!', win: 'TIED IN A KNOT!', t: 5.5, hold: true, pose: 'bite',
    start(G, e, S) { // needs open floor all the way round: find it near the player, then walk there
      const lv = G.p.lv || 0, flat = (x, y) => floor(G, x, y) && G.world.hAt(x, y) === lv; // one height all round: a cliff or rail would stop you
      const ok = (x, y) => { for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; for (const r of [64, 80, 92]) if (!flat(x + cos(a) * r, y + sin(a) * r * 0.9)) return false; } return true; };
      for (let i = 0; i < 160 && !S.c; i++) { const r = i ? rand(0, 170) : 0, a = rand(TAU), x = (i ? G.p.x : e.x) + cos(a) * r, y = (i ? G.p.y : e.y) + sin(a) * r; if (ok(x, y)) S.c = { x, y }; }
      S.u = 11; S.acc = 0; S.la = null; S.b = 0.9; S.i = 0; S.bites = []; return !!S.c;
    },
    update(G, e, S, dt) {
      const p = G.p, dx = S.c.x - e.x, dy = S.c.y - e.y, d = hypot(dx, dy); if (d > 3) { const s = min(d, 190 * dt); e.x += (dx / d) * s; e.y += (dy / d) * s; if (d > 30) return; }
      S.u -= dt; const a = atan2((p.y - e.y) * 1.12, p.x - e.x), r = hypot(p.x - e.x, p.y - e.y);
      if (S.la !== null && r < 150) S.acc += angDiff(a, S.la); S.la = a;
      e.bite = e.bite || [null, null, null];
      S.b -= dt; if (S.b <= 0) { S.b = e.phase > 2 ? 0.75 : 0.95; const i = S.i++ % 3, q = { x: p.x, y: p.y, i, t: 0 }, m = hypot(q.x - e.x, q.y - e.y); if (m > 104) { q.x = e.x + ((q.x - e.x) / m) * 104; q.y = e.y + ((q.y - e.y) / m) * 104; } S.bites.push(q); }
      for (const q of S.bites) { q.t += dt; const X = q.x - e.x, Y = q.y - e.y; e.bite[q.i] = q.t < 0.62 ? [X * 0.75, Y * 0.75 - 46, 0] : [X, Y - 6, q.t > 0.72 ? 1 : 0]; if (q.t >= 0.72 && !q.hit) { q.hit = true; sfx.boom(); G.burst(q.x, q.y - 3, 12, '#8a8040', 90, 0.5); if (near(G, q, 23)) G.damagePlayer(e.dmg * 0.8); } if (q.t > 1.1) e.bite[q.i] = null; }
      S.bites = S.bites.filter((q) => q.t <= 1.1);
      if (Math.abs(S.acc) > 5.5) { e.knot = true; return 'win'; }
      if (S.u <= 0) return 'end';
    },
    ground(G, ctx, S, t, e) { const n = 26, k = Math.abs(S.acc) / 5.5, d = Math.sign(S.acc) || 1, a0 = (S.la || 0) - S.acc; for (let i = 0; i < n; i++) { const a = a0 + (d * i * TAU) / n, on = i / n < k; E(ctx, S.c.x + cos(a) * 82, S.c.y + sin(a) * 72, on ? 4 : 2.6, on ? 2.8 : 1.8, on ? '#c8ff3a' : 'rgba(255,255,255,.45)'); } for (const q of S.bites) if (!q.hit) { const y = q.y - zt(G, q); ell(ctx, q.x, y, 23, 'rgba(255,42,26,.35)'); pie(ctx, q.x, y, 23, q.t / 0.72, '#ffe07a'); } pie(ctx, e.x, e.y + 4, 56, S.u / 11, 'rgba(255,224,122,.7)'); } },
};
const zt = (G, q) => G.world.zAt(q.x, q.y);
const flame = (ctx, x, y, s, t) => { for (const [c, k] of [['#ff5a1a', 1], ['#ffa02a', 0.7], ['#fff0a0', 0.36]]) P(ctx, [x - 6 * s * k, y, x - 4 * s * k, y - 8 * s * k, x + sin(t * 11) * 3 * s, y - 19 * s * k, x + 4 * s * k, y - 7 * s * k, x + 6 * s * k, y], c); };
const chili = (ctx, x, y, s, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); P(ctx, [-4, -6, 4, -7, 5, -1, 1, 6, -7, 10, -2, 3], '#140a12'); P(ctx, [-3, -5, 3, -6, 4, -1, 0, 5, -5, 8, -1, 2], '#e0302a'); P(ctx, [-2, -4, 0, -5, 1, 0, -2, 4], '#ff8a6a'); R(ctx, -3, -8, 6, 2, '#4aa038'); R(ctx, 0, -11, 2, 3, '#2f7a2c'); ctx.restore(); };
function tongue(ctx, e, x, y, t) { const [mx, my] = muzzle(e); for (const [w, c] of [[10, '#140a12'], [8, '#c03a5a'], [4, '#ff8aa0']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mx, my); ctx.quadraticCurveTo((mx + x) / 2, (my + y) / 2 + 6 + sin(t * 20) * 3, x, y); ctx.stroke(); } ctx.lineCap = 'butt'; E(ctx, x, y, 8, 6, '#140a12'); E(ctx, x, y, 7, 5, '#e0506a'); E(ctx, x - 2, y - 2, 2.4, 1.4, '#ffc0cc'); }

// called on every phase change: bits fly off and the next trick is near
export function shedBits(G, e) {
  const B = beastOf(e.cfg), col = B ? B.shed : ['#5a4a50', '#8a7a80', '#c8b8a0']; e.bits = e.bits || [];
  for (let i = 0; i < 16; i++) { const a = rand(TAU), v = rand(40, 130); e.bits.push({ x: e.x, y: e.y, z: rand(20, 70), vx: cos(a) * v, vy: sin(a) * v * 0.6, vz: rand(60, 190), r: rand(TAU), w: rand(3, 8), h: rand(2, 5), c: pick(col), t: 9 }); }
  if (!e.sg && !e.win) e.sgT = min(e.sgT ?? 4, 4);
}
export function endStage(G, e) { if (e.sg) for (const q of e.sg.props || []) q.dead = true; e.sg = null; e.bite = null; e.force = null; e.warn = 0; }
export function stunBoss(G, e, t, txt) {
  endStage(G, e); e.win = { t, mul: MUL }; e.state = 'dizzy'; e.st = 0; G.stop(0.08); G.shake = max(G.shake, 8); G.slowT = 0.35;
  G.text(e.x, e.y - 70, 0, '#ffe07a', true, txt); G.ring(e.x, e.y, 60, '#ffe07a'); sfx.level(); G.ult = min(100, G.ult + 12); G.ebullets.length = 0;
}
// returns true while the trick (or the stun) has the boss: its normal moves wait
export function updateBossStage(G, e, dt) {
  const T = TRICKS[G.L.boss], fly = e.cfg.fly ?? 24;
  if (e.bits) { for (const b of e.bits) { b.t -= dt; if (b.z > 0 || b.vz > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 420 * dt; b.z += b.vz * dt; b.r += dt * 8; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -60 ? -b.vz * 0.35 : 0; b.vx *= 0.5; b.vy *= 0.5; } } } e.bits = e.bits.filter((b) => b.t > 0); }
  e.fly += ((e.win ? 0 : fly) - e.fly) * min(1, dt * 7);
  if (e.win) { e.win.t -= dt; if (e.win.t > 0) return true; e.win = null; e.spicy = e.knot = false; e.tongue = null; e.state = 'idle'; e.st = 0; e.cool = 1; e.sgT = EVERY[e.phase]; return false; }
  if (!T || e.phase < 2 || e.state === 'enter') return false;
  if (!e.sg) {
    e.sgT = (e.sgT ?? 4) - dt;
    if (e.sgT > 0 || e.state !== 'idle') return false;
    const S = {}; if (!T.start(G, e, S)) { e.force = null; e.sgT = 1.5; return false; } // no room here: try again soon
    e.sg = S; if (!G.tipped) G.tipped = {}; if (!G.tipped[G.L.boss]) { G.tipped[G.L.boss] = true; UI.toast(T.tip); } else G.text(e.x, e.y - 80, 0, '#ffe07a', false, '!');
    if (T.hold) { e.state = T.pose; e.st = 0; }
  }
  const r = T.update(G, e, e.sg, dt);
  if (r === 'win') { stunBoss(G, e, T.t, T.win); return true; }
  if (r === 'end') { const f = e.force; endStage(G, e); e.force = f === 'spit' ? f : null; e.sgT = EVERY[e.phase]; if (T.hold) { e.state = 'idle'; e.st = 0; e.cool = 1.2; } }
  return !!T.hold && r !== 'end';
}
// a heart-root died (from Game.kill)
export function stageProp(G, q) { G.burst(q.x, q.y - 10, 22, '#c8ff5a', 130, 0.7); G.ring(q.x, q.y, 30, '#c8ff5a'); sfx.boom(); const S = G.boss && G.boss.sg, n = S && S.props ? S.props.filter((o) => !o.dead).length : 0; if (n) G.text(q.x, q.y - 26, 0, '#c8ff5a', false, `${n} left`); }
export function drawRoot(G, ctx, e, t) {
  const x = e.x, y = e.y - zt(G, e), b = 1 + sin(t * 6 + e.id) * 0.09, w = e.flash > 0; ell(ctx, x, y, 15, 'rgba(200,255,90,.22)');
  for (const s of [-1, 1]) { ctx.strokeStyle = w ? '#fff' : '#5a3a1e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + s * 13, y + 2); ctx.quadraticCurveTo(x + s * 14, y - 14, x + s * 5, y - 24); ctx.stroke(); }
  E(ctx, x, y - 13, 9 * b + 1, 10 * b + 1, '#140a12'); E(ctx, x, y - 13, 9 * b, 10 * b, w ? '#fff' : '#6a9a2a'); E(ctx, x - 1, y - 14, 6 * b, 7 * b, w ? '#fff' : '#c8ff5a'); E(ctx, x - 3, y - 17, 2, 2, '#fff');
  R(ctx, x - 12, y - 34, 24, 4, '#140a12'); R(ctx, x - 11, y - 33, 22 * max(0, e.hp / e.maxHp), 2, '#c8ff5a');
}
export function drawStageGround(G, ctx, t) {
  const e = G.boss; if (!e || !e.cfg || e.arena) return;
  for (const b of e.bits || []) { ctx.save(); ctx.globalAlpha = min(1, b.t); ctx.translate(Math.round(b.x), Math.round(b.y - b.z)); ctx.rotate(b.z ? b.r : Math.round(b.r * 2) / 2); R(ctx, -b.w / 2 - 1, -b.h / 2 - 1, b.w + 2, b.h + 2, '#140a12'); R(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.c); ctx.restore(); }
  if (e.sg) TRICKS[G.L.boss].ground(G, ctx, e.sg, t, e);
}
export function drawStageOver(G, ctx, t) { const e = G.boss; if (!e || !e.cfg || e.arena) return; const T = TRICKS[G.L.boss]; if (e.sg && T.over) T.over(G, ctx, e.sg, t, e); if (e.win && e.tongue) tongue(ctx, e, e.tongue.x, e.tongue.y, t); }
// draws the boss as its puppet. false = this boss has no puppet (other heroes' art): the caller draws the flat sprite
export function drawBeast(G, ctx, e, t, bob) {
  const B = beastOf(e.cfg); if (!B) return false;
  const S = e.state, dx = G.p.x - e.x, want = S === 'breath' || S === 'lash' || S === 'gaze' ? cos(e.ang) * 99 : S === 'swoop' ? (e.sdx || 0) * 99 : S === 'dizzy' ? 0 : dx;
  if (Math.abs(want) > 8 || !e.face) e.face = want < 0 ? -1 : 1; // no flicker when you stand right under it
  if (e.faceLock && !e.sg && !e.win) e.face = e.faceLock; // Queen Hiss turns slowly (bossmech.js back stab)
  e.pup = e.pup || new Puppet(240, 180); const g = e.pup.begin(e, t);
  if (e.flash > 0 && !e.hitP) { e.pup.kick('lean', 0.7); e.pup.kick('head', 1.8); e.pup.kick('hat', 2.4); e.pup.kick('shed', 1.2); } e.hitP = e.flash > 0;
  const sq = B.draw(e.pup, g, t, e, e.face) || {}, rim = e.win ? ['#ffe07a', 0.55 + sin(t * 12) * 0.35] : e.warn || (S === 'lash' && !e.st2) ? ['#ff5a3a', 0.5 + sin(t * 24) * 0.4] : null;
  e.pup.finish(ctx, e.x, e.y - e.fly + bob, { flash: e.flash > 0, rim, ...sq });
  return true;
}
export function drawStun(G, ctx, e, t) { // stars and the damage window
  if (!e.win) return; const B = beastOf(e.cfg), y = e.y - min(74, (B ? B.top : 80) * 0.75);
  for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; drawIcon(ctx, '⭐', e.x + cos(a) * 22, y + sin(a) * 6, 10); }
  ctx.fillStyle = '#ffe07a'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, `×${e.win.mul}  ${Math.ceil(e.win.t)}s`, e.x, y - 14);
}
