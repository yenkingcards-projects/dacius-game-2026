// Boss mechanics: each Hell Run swamp boss has one rule that lasts the whole fight (bossstage.js tricks come on top from phase 2).
// MECHS[key of BOSSES] = { tip, start(G, e, M) → false if there is no room yet, update(G, e, M, dt), mul(G, e, M, o) → [damage ×, tag],
//   ground(G, ctx, M, t, e), over(G, ctx, M, t, e) }. tag 'x10' = a gold ×10 callout, 'block' = a grey "do the mechanic" hint (say).
// A boss in a stun (e.win: a stage trick, a pillar crash, a bomb, the duck squad) takes its stun damage and skips its mechanic.
// Infinite damage skips mechanics too (bossguard.js has its own pace).
// Test one: ?debug&boss=<key> starts the Hell Run at that boss's level and brings it out in 4 seconds.
import { TAU, rand, pick, clamp } from './util.js';
import { text as itext, drawIcon } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';
import { E, R, P } from './sprites.js';
import { endStage, muzzle } from './bossstage.js';

const { hypot, sin, cos, atan2, max, min, abs, sign, PI } = Math;
const OFF = 0.35; // your damage when you are not doing the mechanic
const floor = (G, x, y) => G.world.tileAt(x, y) === 0 && G.world.flowAt(x, y) >= 0;
const clear = (G, a, b) => { const d = hypot(b.x - a.x, b.y - a.y), n = max(1, (d / 8) | 0); for (let i = 0; i <= n; i++) { const k = i / n; if (!floor(G, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)) return false; } return true; };
// a walkable spot r0–r1 from (x, y), on the player's height if possible, away from the others (and wide enough: gap all round)
function spot(G, x, y, r0, r1, list = [], gap = 50, wide = 9) {
  let best = null;
  for (let i = 0; i < 80; i++) {
    const a = rand(TAU), r = rand(r0, r1), q = { x: x + cos(a) * r, y: y + sin(a) * r * 0.8 };
    if (!floor(G, q.x, q.y) || !floor(G, q.x - wide, q.y) || !floor(G, q.x + wide, q.y) || !floor(G, q.x, q.y - wide) || !floor(G, q.x, q.y + wide) || list.some((o) => hypot(o.x - q.x, o.y - q.y) < gap)) continue;
    if (G.world.hAt(q.x, q.y) === (G.p.lv || 0)) return q;
    best = best || q;
  }
  return best;
}
function spots(G, n, x, y, r0, r1, gap, wide) { const l = []; for (let i = 0; i < n; i++) { const q = spot(G, x, y, r0, r1, l, gap, wide); if (!q) return null; l.push(q); } return l; }
const zt = (G, q) => G.world.zAt(q.x, q.y);
const near = (G, q, r) => hypot(G.p.x - q.x, G.p.y - q.y) < r;
const ell = (ctx, x, y, r, c, w) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, TAU); if (w) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } else { ctx.fillStyle = c; ctx.fill(); } };
const pie = (ctx, x, y, r, k, c, w = 2) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, -PI / 2, -PI / 2 + TAU * clamp(k, 0, 1)); ctx.stroke(); };
const arrow = (ctx, x, y, t, c = '#ffe07a') => { const Y = y + sin(t * 7) * 2; P(ctx, [x - 5, Y - 7, x + 5, Y - 7, x, Y], '#140a12'); P(ctx, [x - 3.5, Y - 6, x + 3.5, Y - 6, x, Y - 1.5], c); };
const label = (ctx, s, x, y, c = '#ffe07a') => { ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#140a12'; itext(ctx, s, x + 1, y + 1); ctx.fillStyle = c; itext(ctx, s, x, y); };
const top = (e) => e.y - e.fly - min(90, (e.hy || 52) + 20);

// the boss is knocked down for t seconds and takes mul× damage (stars and "×10 5s" come from bossstage.js drawStun)
export function daze(G, e, t, txt, mul = 10) {
  endStage(G, e); e.win = { t, mul }; e.state = 'dizzy'; e.st = 0; G.stop(0.09); G.shake = max(G.shake, 9); G.slowT = 0.35;
  G.text(e.x, e.y - 74, 0, '#ffe07a', true, txt); G.ring(e.x, e.y, 70, '#ffe07a'); sfx.level(); G.ult = min(100, G.ult + 15); G.ebullets.length = 0;
}

// ☀️ the sun circle: Granny Gnarlroot only feels it in the sunlight. The gold spot in the middle does 10×.
const SUN = { tip: '☀️ Granny only takes damage while you stand in the sun circle. The gold spot does ×10!',
  start(G, e, M) { const q = spot(G, G.p.x, G.p.y, 20, 70, [], 0, 20); if (!q) return false; M.c = { ...q }; M.to = null; M.r = 56; M.a = 0; M.go = 0; return true; },
  update(G, e, M, dt) {
    const sp = e.phase >= 3 ? 34 : e.phase >= 2 ? 28 : 22, p = G.p;
    M.go -= dt;
    if (!M.to || M.go <= 0 || hypot(M.to.x - M.c.x, M.to.y - M.c.y) < 4) { // drift toward the player's side of the fight, along open floor
      M.go = 7;
      for (let i = 0; i < 12; i++) { const q = spot(G, (M.c.x * 2 + p.x) / 3, (M.c.y * 2 + p.y) / 3, 50, 120, [], 0, 20); if (q && clear(G, M.c, q)) { M.to = q; break; } }
    }
    if (M.to) { const dx = M.to.x - M.c.x, dy = M.to.y - M.c.y, d = hypot(dx, dy) || 1, s = min(d, sp * dt); M.c.x += (dx / d) * s; M.c.y += (dy / d) * s; }
    M.a += dt * (e.phase >= 3 ? 1.5 : 1.1); M.g = { x: M.c.x + cos(M.a) * 22, y: M.c.y + sin(M.a) * 22 * 0.62 };
    M.inR = hypot(p.x - M.c.x, (p.y - M.c.y) / 0.62) < M.r; M.inG = hypot(p.x - M.g.x, (p.y - M.g.y) / 0.62) < 15;
    if (M.inG && Math.random() < dt * 20) G.spark(p.x + rand(-8, 8), p.y - rand(4, 24), 1, pick(['#fff0a0', '#ffcf3a']), 20, 0.5, 2, true, -60);
  },
  mul(G, e, M) { return M.inG ? [10, 'x10'] : M.inR ? [1] : [0, 'block', '☀️ STAND IN THE SUN']; },
  ground(G, ctx, M, t) {
    const c = M.c, y = c.y - zt(G, c), gy = M.g.y - zt(G, M.g), on = M.inR;
    ctx.globalCompositeOperation = 'lighter'; ell(ctx, c.x, y, M.r, `rgba(255,214,90,${on ? 0.32 : 0.22 + sin(t * 3) * 0.05})`); ell(ctx, c.x, y, M.r * 0.7, 'rgba(255,240,170,.14)');
    ell(ctx, M.g.x, gy, 15, `rgba(255,190,40,${0.55 + sin(t * 10) * 0.2})`); ctx.globalCompositeOperation = 'source-over';
    ell(ctx, c.x, y, M.r, '#ffe07a', 2); ell(ctx, M.g.x, gy, 15, M.inG ? '#ffffff' : '#ffcf3a', 2);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.4; R(ctx, Math.round(c.x + cos(a) * (M.r + 5)), Math.round(y + sin(a) * (M.r + 5) * 0.62), 2, 2, '#fff0a0'); }
    label(ctx, '×10', M.g.x, gy + 3, M.inG ? '#ffffff' : '#7a4a10');
    if (!on) arrow(ctx, c.x, y - 16, t);
  },
  over(G, ctx, M, t) { // the sunbeam coming down from the sky
    const c = M.c, y = c.y - zt(G, c); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, y - 300, 0, y); g.addColorStop(0, 'rgba(255,230,140,0)'); g.addColorStop(1, `rgba(255,220,110,${0.16 + sin(t * 2) * 0.03})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(c.x - M.r * 0.55 - 30, y - 300); ctx.lineTo(c.x + M.r * 0.55 - 30, y - 300); ctx.lineTo(c.x + M.r, y); ctx.lineTo(c.x - M.r, y); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  } };

// 🗡️ back stab: Queen Hiss turns slowly. Her back has a glowing weak spot that takes 10×; her front scales shrug hits off.
const BACK = { tip: '🗡️ Get behind Queen Hiss! The glowing spot on her back takes ×10. She turns slowly.',
  start(G, e, M) { M.face = e.face || 1; M.turn = 0; return true; },
  update(G, e, M, dt) {
    const p = G.p, dx = p.x - e.x, T = e.phase >= 3 ? 1 : e.phase >= 2 ? 1.25 : 1.5;
    if (e.sg || e.win) { M.face = e.face || M.face; M.turn = 0; e.faceLock = 0; M.back = !!e.win; return; } // a stage trick or a stun has her
    const want = abs(dx) > 16 ? sign(dx) : M.face;
    if (want !== M.face) { M.turn += dt; if (M.turn >= T) { M.face = want; M.turn = 0; sfx.whoosh(); } } else M.turn = max(0, M.turn - dt * 2);
    M.T = T; e.faceLock = M.face; M.back = sign(dx) === -M.face && abs(dx) > 10;
  },
  mul(G, e, M) { return M.back ? [10, 'x10'] : [OFF, 'block', '🗡️ GET BEHIND HER']; },
  ground(G, ctx, M, t, e) { // the safe-to-stab half of the floor behind her
    if (e.win || e.sg) return; const f = M.face, y = e.y;
    ctx.fillStyle = M.back ? 'rgba(122,255,170,.16)' : 'rgba(122,255,170,.08)'; ctx.beginPath(); ctx.ellipse(e.x, y, 110, 68, 0, f > 0 ? PI / 2 : -PI / 2, f > 0 ? PI * 1.5 : PI / 2); ctx.lineTo(e.x, y); ctx.fill();
    ctx.strokeStyle = 'rgba(122,255,170,.5)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(e.x, y, 110, 68, 0, f > 0 ? PI / 2 : -PI / 2, f > 0 ? PI * 1.5 : PI / 2); ctx.stroke(); ctx.setLineDash([]);
  },
  over(G, ctx, M, t, e) {
    if (e.sg) return; const f = M.face, x = e.x - f * 20, y = e.y - e.fly - 44, b = M.back ? 1.25 : 1 + sin(t * 6) * 0.12;
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,120,230,${M.back ? 0.55 : 0.3})`; ctx.beginPath(); ctx.arc(x, y, 12 * b, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    E(ctx, x, y, 6 * b + 1, 7 * b + 1, '#140a12'); E(ctx, x, y, 6 * b, 7 * b, M.back ? '#ffffff' : '#ff5ae0'); E(ctx, x - 1.5, y - 2, 2.2, 2.4, '#ffe0ff');
    if (!e.win) { if (!M.back) arrow(ctx, x, y - 12, t, '#ff9af0'); else label(ctx, '×10', x, y - 12, '#ffffff'); }
    if (M.turn > 0 && !e.win) { pie(ctx, e.x, e.y - e.fly - 92, 9, M.turn / M.T, '#ff5a3a', 3); label(ctx, 'TURNING', e.x, e.y - e.fly - 100, '#ff8a6a'); }
  } };

// 🪨 pillar slam: King Chomp charges. Stand behind a pillar so he runs into it: dazed for 5s, taking 10×.
const PR = 13;
const PILLAR = { tip: '🪨 King Chomp charges at you. Hide behind a pillar so he crashes into it: ×10 for 5s!',
  start(G, e, M) { const v = spots(G, 3, G.p.x, G.p.y, 60, 150, 85, 24); if (!v) return false; M.v = v.map((q) => ({ ...q, up: 1, back: 0 })); M.since = 0; return true; },
  update(G, e, M, dt) {
    const p = G.p; M.since += dt;
    for (const q of M.v) {
      if (!q.up) { q.back -= dt; if (q.back <= 0) { const n = spot(G, p.x, p.y, 70, 150, M.v.filter((o) => o !== q && o.up), 85, 24); if (n && hypot(n.x - p.x, n.y - p.y) > 30) { Object.assign(q, n, { up: 1 }); G.burst(q.x, q.y - 10, 14, '#a8a090', 90, 0.5); } else q.back = 1; } continue; }
      const d = hypot(p.x - q.x, (p.y - q.y) * 1.3); if (d < PR + p.r) { const k = (PR + p.r - d) / (d || 1); p.x += (p.x - q.x) * k; p.y += (p.y - q.y) * k; } // solid for you
      if (!(e.state === 'swoop' && e.st > 0.9) && !e.win) { const b = hypot(e.x - q.x, e.y - q.y); if (b < PR + 18) { const k = (PR + 18 - b) / (b || 1); e.x += (e.x - q.x) * k; e.y += (e.y - q.y) * k; } } // he walks round it
    }
    M.aim = null;
    if (e.win || e.sg) return;
    if (e.state === 'swoop') {
      M.since = 0;
      if (e.st < 0.9 && e.sdx != null) { // where the charge will go, and the pillar it would hit
        let best = 300; for (const q of M.v) { if (!q.up) continue; const ax = q.x - e.x, ay = q.y - e.y, k = ax * e.sdx + ay * e.sdy; if (k > 0 && k < 300 && abs(-ax * e.sdy + ay * e.sdx) < PR + 16 && k < best) { best = k; M.aim = q; } }
        M.len = M.aim ? best : 300;
      } else if (e.st < 1.7) for (const q of M.v) if (q.up && hypot(e.x - q.x, e.y - q.y) < PR + 22) {
        q.up = 0; q.back = 9; sfx.boom(); sfx.smash(); G.burst(q.x, q.y - 12, 40, '#a8a090', 190, 0.8); G.burst(q.x, q.y - 20, 16, '#e8e0c8', 120, 0.6);
        e.x -= e.sdx * 10; e.y -= e.sdy * 10; return daze(G, e, 5, 'CRASH! ×10');
      }
    } else if (e.state === 'idle' && !e.force && M.since > 4.5) e.force = 'swoop'; // more charges: that's the point
  },
  mul(G, e, M) { return [OFF, 'block', '🪨 MAKE HIM HIT A PILLAR']; },
  ground(G, ctx, M, t, e) {
    if (e.state === 'swoop' && e.st < 0.9 && !e.win) { // the charge line
      const L = M.len || 300; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(atan2(e.sdy, e.sdx)); ctx.fillStyle = M.aim ? 'rgba(255,224,122,.35)' : `rgba(255,60,40,${0.2 + sin(t * 20) * 0.08})`; ctx.fillRect(0, -16, L, 32); ctx.fillStyle = M.aim ? 'rgba(255,240,180,.4)' : 'rgba(255,120,90,.35)'; ctx.fillRect(0, -16, L * min(1, e.st / 0.9), 32); ctx.restore();
    }
    for (const q of M.v) {
      const y = q.y - zt(G, q); if (!q.up) { for (let i = 0; i < 5; i++) E(ctx, q.x - 10 + i * 5, y + (i % 2) * 2, 4, 2.6, i % 2 ? '#6a6458' : '#8a8478'); continue; }
      ell(ctx, q.x, y + 1, 17, 'rgba(0,0,0,.32)'); const hot = q === M.aim, h = 30;
      R(ctx, q.x - 12, y - h - 1, 24, h + 3, '#140a12'); R(ctx, q.x - 11, y - h, 22, h, hot ? '#d8c890' : '#8a8478'); R(ctx, q.x - 11, y - h, 6, h, hot ? '#f0e0a8' : '#a8a296');
      for (let r = 0; r < 4; r++) R(ctx, q.x - 11 + (r % 2) * 6, y - h + 6 + r * 7, 10, 1, '#5a564c');
      R(ctx, q.x - 13, y - h - 5, 26, 6, '#140a12'); R(ctx, q.x - 12, y - h - 4, 24, 4, hot ? '#fff0b0' : '#b8b2a4');
      if (hot) { label(ctx, 'CRASH!', q.x, y - h - 10, '#ffffff'); } else if (e.state !== 'swoop' && !e.win) arrow(ctx, q.x, y - h - 8, t, '#d8d0b8');
    }
  } };

// 💣 hot potato: Croakzilla lobs a bomb. Grab it and carry it into him before it blows.
const POTATO = { tip: '💣 Hot potato! Grab Croakzilla\'s bomb and run it into him before it blows: ×10 for 5s!',
  start(G, e, M) { M.b = null; M.next = 3; return true; },
  update(G, e, M, dt) {
    const p = G.p, b = M.b;
    if (!b) { M.next -= dt; if (M.next <= 0 && !e.win && !e.sg && e.state === 'idle') { const q = spot(G, p.x, p.y, 35, 85, [], 0, 10); if (!q) { M.next = 1; return; } const [mx, my] = muzzle(e); M.b = { x0: mx, y0: my, x: mx, y: my, tx: q.x, ty: q.y, k: 0, s: 'fly', fuse: 6 }; sfx.whoosh(); G.text(e.x, e.y - 80, 0, '#ff8a3a', false, '💣 CATCH!'); } return; }
    if (b.s === 'fly') { b.k += dt / 0.9; const k = min(1, b.k); b.x = b.x0 + (b.tx - b.x0) * k; b.y = b.y0 + (b.ty - b.y0) * k; b.z = sin(k * PI) * 70; if (k >= 1) { b.s = 'ground'; b.z = 0; sfx.smash(); G.ring(b.x, b.y, 20, '#ff8a3a'); } return; }
    b.fuse -= dt; if (Math.random() < dt * 20) G.spark(b.x + 5, b.y - zt(G, b) - (b.s === 'held' ? 52 : 18), 1, pick(['#ffcf4a', '#ff7a1a', '#ffffff']), 30, 0.3, 2, true, -40);
    if (b.s === 'ground' && near(G, b, 18)) { b.s = 'held'; b.fuse = max(b.fuse, 4); sfx.level(); G.text(p.x, p.y - 42, 0, '#ff8a3a', true, 'RUN IT TO HIM!'); }
    if (b.s === 'held') { b.x = p.x; b.y = p.y; if (hypot(p.x - e.x, p.y - e.y) < 62 && !e.win) { M.b = null; M.next = e.phase >= 3 ? 6 : e.phase >= 2 ? 7 : 8; const [mx, my] = muzzle(e); sfx.boom(); G.burst(mx, my, 50, '#ff8a3a', 220, 0.9); G.burst(e.x, e.y - 20, 30, '#ffe07a', 160, 0.7); return daze(G, e, 5, 'KABOOM! ×10'); } }
    if (b.fuse <= 0) { M.b = null; M.next = 5; sfx.boom(); G.shake = max(G.shake, 7); G.burst(b.x, b.y - 10, 40, '#ff7a1a', 200, 0.8); G.ring(b.x, b.y, 44, '#ff5a1a'); if (near(G, b, 44)) G.damagePlayer(e.dmg * 0.9); }
  },
  mul(G, e, M) { return [OFF, 'block', '💣 GRAB THE BOMB']; },
  ground(G, ctx, M, t, e) {
    const b = M.b; if (!b) return;
    if (b.s === 'fly') { E(ctx, b.x, b.y, 8, 4, 'rgba(0,0,0,.35)'); ell(ctx, b.tx, b.ty - zt(G, { x: b.tx, y: b.ty }), 18, `rgba(255,138,58,${0.4 + sin(t * 20) * 0.3})`, 2); return; }
    if (b.s === 'ground') { const y = b.y - zt(G, b); pie(ctx, b.x, y, 18, b.fuse / 6, b.fuse < 2 ? '#ff3a1a' : '#ffe07a', 3); bomb(ctx, b.x, y - 8, 1.2, t, b.fuse); arrow(ctx, b.x, y - 26, t, '#ff8a3a'); label(ctx, 'GRAB', b.x, y - 34, '#ffcf8a'); }
    else { ell(ctx, e.x, e.y, 62, `rgba(255,138,58,${0.5 + sin(t * 12) * 0.35})`, 3); label(ctx, 'BRING IT HERE', e.x, e.y + 50, '#ffcf8a'); }
  },
  over(G, ctx, M, t) { const b = M.b; if (!b) return; if (b.s === 'fly') bomb(ctx, b.x, b.y - b.z - 8, 1.2, t, 9); else if (b.s === 'held') { const y = b.y - zt(G, b) - 44 + sin(t * 9) * 1.5; bomb(ctx, b.x, y, 1.2, t, b.fuse); pie(ctx, b.x, y + 1, 13, b.fuse / 4, b.fuse < 1.5 ? '#ff3a1a' : '#ffe07a', 2); } } };
function bomb(ctx, x, y, s, t, fuse) {
  const f = fuse < 2 && sin(t * 30) > 0; ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(s, s);
  E(ctx, 0, 0, 8, 8, '#140a12'); E(ctx, 0, 0, 7, 7, f ? '#ff5a3a' : '#3a3448'); E(ctx, -2, -2, 3, 3, f ? '#ffb090' : '#6a6480'); R(ctx, -2, -10, 4, 3, '#140a12'); R(ctx, -1, -9, 2, 2, '#8a8090');
  ctx.strokeStyle = '#c8a060'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(4, -14, 5, -12); ctx.stroke(); E(ctx, 5, -12, 2, 2, sin(t * 40) > 0 ? '#ffffff' : '#ffcf3a');
  ctx.restore();
}

// 🥁 beat armour: Muckmaw's scales open on the drum beat. On-beat hits do 4×, every 4th (gold) beat 10×. Off-beat hits clang off.
const BEAT = { tip: '🥁 Muckmaw\'s armour opens on the drum beat! Hit on the beat: ×4, and ×10 on the gold beat.',
  start(G, e, M) { M.t = 0; M.n = -1; return true; },
  update(G, e, M, dt) {
    M.P = e.phase >= 3 ? 0.8 : e.phase >= 2 ? 0.9 : 1; M.t += dt; const n = (M.t / M.P) | 0, ph = M.t - n * M.P;
    M.ph = ph; M.big = n % 4 === 3; M.on = ph < 0.24 || ph > M.P - 0.06; if (ph > M.P - 0.06) M.big = (n + 1) % 4 === 3;
    if (n !== M.n) { M.n = n; sfx.drum(n % 4 === 3); if (n % 4 === 3) { G.ring(e.x, e.y, 80, '#ffcf3a'); G.shake = max(G.shake, 2); } }
  },
  mul(G, e, M) { return M.on ? (M.big ? [10, 'x10'] : [4, 'x4']) : [0.15, 'block', '🥁 HIT ON THE BEAT']; },
  ground(G, ctx, M, t, e) {
    if (e.win) return; const k = M.ph / M.P, nb = (M.n + 1) % 4 === 3, r = 46 + 70 * (1 - k); // a ring closes in on the boss and lands on the beat
    ell(ctx, e.x, e.y, 46, M.on ? (M.big ? '#ffcf3a' : '#7affe0') : 'rgba(255,255,255,.35)', M.on ? 4 : 2);
    if (!M.on || M.ph > M.P / 2) ell(ctx, e.x, e.y, r, nb ? `rgba(255,207,58,${0.4 + k * 0.5})` : `rgba(122,255,224,${0.3 + k * 0.5})`, nb ? 3 : 2);
    for (let i = 0; i < 4; i++) { const now = M.n % 4 === i, g = i === 3, x = e.x - 18 + i * 12, y = e.y + 40; E(ctx, x, y, g ? 5 : 4, g ? 4 : 3, '#140a12'); E(ctx, x, y, g ? 4 : 3, g ? 3 : 2.2, now ? (g ? '#ffffff' : '#7affe0') : g ? '#a8801a' : '#3a5a54'); }
  },
  over(G, ctx, M, t, e) { // armour plates: shut (grey shell) or open (a flash of light)
    if (e.win) return; const y = e.y - e.fly - (e.hy || 60) * 0.6;
    if (M.on) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = M.big ? 'rgba(255,200,60,.16)' : 'rgba(122,255,224,.12)'; ctx.beginPath(); ctx.ellipse(e.x, y, 54, 48, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; label(ctx, M.big ? 'HIT! ×10' : 'HIT! ×4', e.x, top(e), M.big ? '#ffe07a' : '#7affe0'); }
    else { ctx.strokeStyle = 'rgba(170,180,200,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { const a = -PI * 0.95 + i * PI * 0.19; ctx.beginPath(); ctx.ellipse(e.x, y, 56, 50, 0, a, a + PI * 0.15); ctx.stroke(); } }
  } };

// 🦆 duck rescue: Mossback keeps ducks in cages. Stand by a cage to free its duck; freed ducks fire at him. Free them all and they knock him over.
const DUCKS = { tip: '🦆 Free the caged ducks! Stand next to a cage. Ducks fight for you, and all 4 flip Mossback over!',
  start(G, e, M) { M.ducks = M.ducks || []; M.eggs = M.eggs || []; return cage(G, e, M); },
  update(G, e, M, dt) {
    const p = G.p;
    if (e.phase > M.ph) { M.ph = e.phase; for (const d of M.ducks) G.burst(d.x, d.y - 6, 10, '#ffe07a', 80, 0.5); M.ducks = []; if (cage(G, e, M)) { G.text(e.x, e.y - 70, 0, '#ffe07a', true, 'DUCKS CAUGHT AGAIN!'); UI.toast('🦆 Mossback caged the ducks again. Free them!'); } }
    for (const c of M.c || []) {
      if (c.free) continue;
      if (near(G, c, 22)) { c.k += dt / 0.9; if (Math.random() < dt * 12) G.spark(c.x + rand(-10, 10), c.y - rand(4, 20), 1, '#ffe07a', 30, 0.4, 2, true, -40); }
      else c.k = max(0, c.k - dt * 0.5);
      if (c.k >= 1) {
        c.free = true; sfx.quack(); G.burst(c.x, c.y - 10, 18, '#c8a060', 110, 0.6); M.ducks.push({ x: c.x, y: c.y - 4, a: rand(TAU), cool: 0.4 });
        const n = M.c.filter((q) => q.free).length; G.text(c.x, c.y - 30, 0, '#ffe07a', true, `DUCK FREED ${n}/${M.c.length}`);
        if (n === M.c.length && !e.win) { for (const d of M.ducks) M.eggs.push({ x: d.x, y: d.y - 8, k: 0, big: true }); daze(G, e, 5, 'DUCK SQUAD! ×10'); }
      }
    }
    M.ducks.forEach((d, i) => { // waddle in a fan behind you and lob eggs at the boss
      const a = PI / 2 + (i - (M.ducks.length - 1) / 2) * 0.85 + sin(G.time * 2 + i) * 0.1, tx = p.x + cos(a) * 34, ty = p.y + sin(a) * 20 - 2, dx = tx - d.x, dy = ty - d.y, dd = hypot(dx, dy);
      if (dd > 2) { const s = min(dd, (dd > 60 ? 220 : 110) * dt); d.x += (dx / dd) * s; d.y += (dy / dd) * s; d.w = (d.w || 0) + dt * 12; }
      d.cool -= dt; if (d.cool <= 0 && hypot(e.x - d.x, e.y - d.y) < 280) { d.cool = rand(0.8, 1.1); M.eggs.push({ x: d.x, y: d.y - 8, k: 0 }); if (Math.random() < 0.3) sfx.quack(); }
    });
    for (const g of M.eggs) {
      g.k += dt / 0.4; if (g.k < 1) continue; g.done = true;
      if (!e.dead) { G.hurt(e, p.baseDmg * (g.big ? 12 : 2.2), { duck: true, noText: !g.big && Math.random() < 0.6, color: '#ffe07a' }); G.burst(e.x + rand(-12, 12), e.y - 24, 6, '#fff0b0', 70, 0.4); }
    }
    M.eggs = M.eggs.filter((g) => !g.done);
  },
  mul() { return [1]; },
  ground(G, ctx, M, t) {
    for (const c of M.c || []) {
      if (c.free) { const y = c.y - zt(G, c); R(ctx, c.x - 11, y - 2, 22, 3, '#5a3a1e'); continue; }
      const y = c.y - zt(G, c); ell(ctx, c.x, y + 1, 15, 'rgba(0,0,0,.3)'); if (c.k > 0) pie(ctx, c.x, y, 22, c.k, '#ffe07a', 3); else ell(ctx, c.x, y, 22, 'rgba(255,224,122,.4)', 1);
      duck(ctx, c.x, y - 6, 1, t + c.x, 0);
      for (let i = 0; i < 5; i++) R(ctx, c.x - 11 + i * 5, y - 22, 2, 21, '#140a12'), R(ctx, c.x - 10.5 + i * 5, y - 21, 1, 19, '#a8a090');
      R(ctx, c.x - 13, y - 24, 26, 4, '#140a12'); R(ctx, c.x - 12, y - 23, 24, 2, '#7a5430'); R(ctx, c.x - 13, y - 1, 26, 3, '#140a12'); R(ctx, c.x - 12, y - 1, 24, 2, '#7a5430');
      arrow(ctx, c.x, y - 30, t);
    }
  },
  over(G, ctx, M, t, e) {
    for (const d of M.ducks) duck(ctx, d.x, d.y - zt(G, d), 1, t, d.w || 0);
    for (const g of M.eggs) { const k = g.k, x = g.x + (e.x - g.x) * k, y = g.y + (e.y - 24 - g.y) * k - sin(k * PI) * 30; E(ctx, x, y, 3 + (g.big ? 2 : 0), 4 + (g.big ? 2 : 0), '#140a12'); E(ctx, x, y, 2 + (g.big ? 2 : 0), 3 + (g.big ? 2 : 0), g.big ? '#ffe07a' : '#fff8e0'); }
  } };
function cage(G, e, M) {
  const v = spots(G, 4, G.p.x, G.p.y, 70, 170, 70, 14); if (!v) return false;
  M.c = v.map((q) => ({ ...q, k: 0, free: false })); M.ph = e.phase; return true;
}
function duck(ctx, x, y, s, t, w) {
  x = Math.round(x); y = Math.round(y + (w ? -abs(sin(w)) * 2 : 0));
  E(ctx, x, y, 7, 5, '#140a12'); E(ctx, x, y, 6, 4, '#ffd23a'); E(ctx, x + 4, y - 5, 4, 4, '#140a12'); E(ctx, x + 4, y - 5, 3, 3, '#ffd23a');
  R(ctx, x + 7, y - 5, 4, 2, '#ff8a1a'); R(ctx, x + 4, y - 6, 1, 1, '#140a12'); E(ctx, x - 2, y - 1, 3, 2, '#f0b020');
}

export const MECHS = { mossback: DUCKS, gnarlroot: SUN, hiss: BACK, chomp: PILLAR, croak: POTATO, muckmaw: BEAT };

// every frame of a campaign boss (game.js updateDragon), before its stage trick
export function updateMech(G, e, dt) {
  const k = G.L.boss, T = MECHS[k]; if (!T || e.arena) return;
  if (!e.mech) {
    if (e.state === 'enter') return;
    const M = { k, sayT: 0, xT: 0 }; if (!T.start(G, e, M)) return; // no room here: try again next frame
    e.mech = M; if (!G.tippedM) G.tippedM = {}; if (!G.tippedM[k]) { G.tippedM[k] = true; UI.toast(T.tip); }
  }
  T.update(G, e, e.mech, dt);
}
// your damage to the boss (game.js hurt), after its stun multiplier and before the phase gates
export function mechTake(G, e, d, o) {
  const M = e.mech; if (!M || e.win || G.infinite || o.duck) return d;
  const [m, tag, say] = MECHS[M.k].mul(G, e, M, o);
  if (tag === 'block' && !(M.sayT > G.time)) { M.sayT = G.time + 0.9; G.text(e.x + rand(-8, 8), e.y - e.hy - 14, 0, '#c8d0e0', false, say); }
  if ((tag === 'x10' || tag === 'x4') && !(M.xT > G.time)) { M.xT = G.time + 0.3; G.text(e.x + rand(-14, 14), e.y - e.hy - 24, 0, tag === 'x10' ? '#ffe07a' : '#7affe0', true, tag === 'x10' ? '×10!' : '×4'); if (tag === 'x10') G.stop(0.03); }
  return d * m;
}
export function drawMechGround(G, ctx, t) { const e = G.boss; if (!e || !e.mech || e.dead) return; MECHS[e.mech.k].ground(G, ctx, e.mech, t, e); }
export function drawMechOver(G, ctx, t) { const e = G.boss; if (!e || !e.mech || e.dead) return; const T = MECHS[e.mech.k]; if (T.over) T.over(G, ctx, e.mech, t, e); }
