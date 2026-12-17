// Shrines: one building per Hell Run / Endless stage can hold a puzzle room with moving parts.
//   blocks    push two stone blocks onto two plates. Pillars are in the way, a spiked roller sweeps a row
//             (it bounces off blocks, so a block can pen it in), and a reset rune puts the blocks back.
//   sequence  step on the start rune, watch the floor runes flash, then step on them in that order
//             while a fire arm sweeps round the room. Dash through the arm to dodge it.
// The first time you step in, every foe is held outside for CALM seconds and the stage clock stops (the wheel under
// the minimap counts down). The timer only runs while you are inside.
// Solving one opens the shrine chest. Walk up to it: a full heal and a pick of 3 Shrine Blessings (BLESSINGS in perks.js),
// run-long powers you can't get any other way, plus ducks, currency and a top ingredient.
import { TAU, rand, angDiff } from './util.js';
import { TS } from './world.js';
import { R } from './sprites.js';
import { text as itext } from './icons.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';

export const CALM = 30;
const C = (t) => t * TS + 8; // tile centre
const COLS = ['#ff5a4a', '#4aa8ff', '#5ae07a', '#ffcf3a'];

export const shrineOk = (G) => G.mode === 'hell' || G.mode === 'endless';

export function placeShrine(G, r) {
  const cx = r.x + (r.w >> 1), cy = r.y + (r.h >> 1), ry0 = r.y + 1, ry1 = r.y + r.h - 2;
  const kind = (G.levelIdx + (G.shrineFlip || 0)) % 2 ? 'sequence' : 'blocks';
  const S = (G.shrine = { kind, room: r, cx, cy, chest: [cx, ry0 + 1], done: false, seen: false, open: false, calm: CALM, away: null, rx0: r.x + 1, rx1: r.x + r.w - 2, ry0, ry1 });
  if (kind === 'blocks') {
    S.plates = [[cx - 3, ry0 + 2], [cx + 3, ry0 + 2]];
    S.start = [[cx - 1, cy + 2], [cx + 1, cy + 2]];
    S.blocks = S.start.map(([x, y]) => ({ tx: x, ty: y, x: C(x), y: C(y), push: 0 }));
    S.pillars = [[cx - 3, cy], [cx + 3, cy], [cx, ry0 + 2]];
    S.reset = [cx, ry1 - 1];
    S.roll = { ty: cy - 1, x: C(S.rx0 + 1), dir: 1, spd: 46 + Math.min(G.levelIdx, 8) * 4 };
  } else {
    S.runes = [[cx - 4, cy], [cx, cy - 3], [cx + 4, cy], [cx, cy + 2]];
    S.go = [cx, ry1];
    S.len = 4 + (G.levelIdx >= 3 ? 1 : 0);
    S.arm = { a: rand(TAU), spd: 1.05 + Math.min(G.levelIdx, 8) * 0.06, len: 5.3 * TS };
    S.phase = 'idle'; S.order = []; S.step = 0; S.show = 0; S.lit = -1;
  }
}

const solid = (S, tx, ty) => tx < S.rx0 || tx > S.rx1 || ty < S.ry0 || ty > S.ry1 || (tx === S.chest[0] && ty === S.chest[1] && !S.done) || S.pillars.some((q) => q[0] === tx && q[1] === ty) || S.blocks.some((b) => b.tx === tx && b.ty === ty);
const onPlate = (S, b) => S.plates.some((q) => q[0] === b.tx && q[1] === b.ty);

// push a circle out of a tile-sized box
function boxOut(o, bx, by, h = 8) {
  const nx = Math.max(bx - h, Math.min(o.x, bx + h)), ny = Math.max(by - h, Math.min(o.y, by + h)), dx = o.x - nx, dy = o.y - ny, d2 = dx * dx + dy * dy, r = o.r || 6;
  if (d2 >= r * r) return false;
  if (d2 < 0.0001) { o.y = by + h + r; return true; }
  const d = Math.sqrt(d2); o.x += dx / d * (r - d); o.y += dy / d * (r - d); return true;
}

// ── the calm: foes are put away whole (elites keep their loot, a boss keeps its health) and come back later ──
export const calmOn = (G) => !!(G.shrine && G.shrine.away);
function hush(G, S) {
  for (const e of G.enemies) if (Math.hypot(e.x - G.p.x, e.y - G.p.y) < 260) G.spark(e.x, e.y - 8, 5, '#ffe9a0', 40, 0.5, 2, true, -40);
  S.away = { foes: G.enemies, boss: G.boss }; G.enemies = []; G.boss = null; G.target = null;
  G.ebullets.length = 0; G.meteors.length = 0; UI.bossBar(false); G.buildGrid();
}
export function endCalm(G) {
  const S = G.shrine; if (!S || !S.away) return;
  const p = G.p, { foes, boss } = S.away; S.away = null;
  for (const e of foes) {
    if (e.dead) continue;
    if (!e.boss && !e.prop && (G.world.roomAt(e.x, e.y) === S.room || Math.hypot(e.x - p.x, e.y - p.y) < 130)) { // nobody waits right on the doorstep
      const s = G.spawnPos(!!e.fly); if (s) { e.x = s[0]; e.y = s[1]; e.ti = undefined; e.lv = G.world.hAt(e.x, e.y); }
    }
    G.enemies.push(e);
  }
  if (boss && !boss.dead) { G.boss = boss; UI.bossBar(true); }
  G.buildGrid();
}
function updateCalm(G, S, dt, inside) {
  if (!inside || S.calm <= 0) return endCalm(G);
  if (!S.away) hush(G, S);
  const was = Math.ceil(S.calm); S.calm -= dt;
  if (S.calm <= 0) { S.calm = 0; endCalm(G); sfx.roar(); UI.banner('👹 THEY FOUND YOU', S.done ? '' : 'The puzzle still works', 1600, 'rage'); } else if (S.calm < 5 && Math.ceil(S.calm) !== was) sfx.tick();
}
// the countdown wheel, drawn by game.js under the minimap (cx, cy = its centre)
export function drawCalm(G, ctx, cx, cy) {
  const S = G.shrine; if (!S || !S.away) return;
  const k = S.calm / CALM, low = S.calm < 8, col = low ? '#ff6a4a' : k < 0.5 ? '#ffd24a' : '#7aff9a', r = low ? 13 + Math.abs(Math.sin(G.time * 5)) : 13;
  ctx.fillStyle = '#000000c0'; ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a2030'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16101c'; ctx.beginPath(); ctx.arc(cx, cy, r - 4, 0, TAU); ctx.fill();
  ctx.font = 'bold 10px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(S.calm), cx, cy + 3.5);
}

export function updateShrine(G, dt) {
  const S = G.shrine; if (!S) return;
  if (S.away && G.world.roomAt(G.p.x, G.p.y) !== S.room) endCalm(G);
  const p = G.p, near = Math.abs(p.x - C(S.cx)) < S.room.w * 8 + 40 && Math.abs(p.y - C(S.cy)) < S.room.h * 8 + 40;
  if (!near) return;
  const inside = G.world.roomAt(p.x, p.y) === S.room;
  if (inside && !S.seen) {
    S.seen = true; sfx.chord();
    UI.banner('🕯️ SHRINE', S.kind === 'blocks' ? 'Push both stone blocks onto the glowing plates' : 'Step on the bottom rune, watch the order, then repeat it', 2600, 'win');
    UI.toast(`🕯️ ${CALM}s of calm: no foes in here`);
  }
  updateCalm(G, S, dt, inside);
  if (S.done && !S.open && Math.hypot(p.x - C(S.chest[0]), p.y - C(S.chest[1])) < 20) openChest(G, S);
  if (S.kind === 'blocks') updateBlocks(G, S, dt, inside); else updateSeq(G, S, dt, inside);
  if (!S.done) for (const [x, y] of [S.chest]) boxOut(p, C(x), C(y));
}

function updateBlocks(G, S, dt, inside) {
  const p = G.p;
  // pillars and blocks are solid to the hero
  for (const [x, y] of S.pillars) boxOut(p, C(x), C(y));
  for (const b of S.blocks) {
    b.x += (C(b.tx) - b.x) * Math.min(1, dt * 14); b.y += (C(b.ty) - b.y) * Math.min(1, dt * 14);
    const moving = Math.abs(C(b.tx) - b.x) + Math.abs(C(b.ty) - b.y) > 1;
    const touch = boxOut(p, b.x, b.y);
    // pushing: lean on a block for a moment along one axis
    const mx = input.mx, my = input.my, ax = Math.abs(mx) > Math.abs(my) ? Math.sign(mx) : 0, ay = ax ? 0 : Math.sign(my);
    const side = ax ? Math.sign(b.x - p.x) === ax && Math.abs(p.y - b.y) < 7 : ay && Math.sign(b.y - p.y) === ay && Math.abs(p.x - b.x) < 7;
    if (touch && !moving && !S.done && (ax || ay) && side) {
      b.push += dt;
      if (b.push > 0.22) {
        b.push = 0;
        const nx = b.tx + ax, ny = b.ty + ay, rl = S.roll, rollTile = ny === rl.ty && Math.abs(C(nx) - rl.x) < 14;
        if (!solid(S, nx, ny) && !rollTile) {
          b.tx = nx; b.ty = ny; sfx.hit(); G.spark(b.x, b.y, 4, '#c8b89a', 40, 0.3, 2, true);
          if (onPlate(S, b)) { sfx.card(); G.ring(C(nx), C(ny), 16, '#ffe07a'); }
        } else G.spark(b.x + ax * 8, b.y + ay * 8, 2, '#ffffff', 20, 0.2, 2, true);
      }
    } else if (!touch) b.push = 0;
  }
  // foes get shoved off blocks and pillars
  G.near(C(S.cx), C(S.cy), S.room.w * 8, (e) => { if (e.boss || e.fly) return; for (const b of S.blocks) boxOut(e, b.x, b.y); for (const [x, y] of S.pillars) boxOut(e, C(x), C(y)); });
  // the roller: bounces off walls and blocks
  const rl = S.roll; if (!S.done) {
    rl.x += rl.dir * rl.spd * dt;
    const ahead = Math.floor((rl.x + rl.dir * 8) / TS);
    if (ahead < S.rx0 || ahead > S.rx1 || S.blocks.some((b) => b.ty === rl.ty && b.tx === ahead) || S.pillars.some((q) => q[1] === rl.ty && q[0] === ahead)) { rl.dir *= -1; rl.x += rl.dir * 2; }
    const ry = C(rl.ty);
    if (Math.abs(p.x - rl.x) < 10 + p.r && Math.abs(p.y - ry) < 8 + p.r) {
      if (p.inv <= 0 && p.dashT <= 0) { G.damagePlayer(9 + Math.min(G.levelIdx, 10) * 3); p.y += Math.sign(p.y - ry || 1) * 10; G.world.collide(p); }
    }
  }
  // reset rune
  if (inside && !S.done) {
    const on = Math.floor(p.x / TS) === S.reset[0] && Math.floor(p.y / TS) === S.reset[1];
    if (on && !S.resetHeld && S.blocks.some((b, i) => b.tx !== S.start[i][0] || b.ty !== S.start[i][1])) {
      S.blocks.forEach((b, i) => { b.tx = S.start[i][0]; b.ty = S.start[i][1]; });
      sfx.whoosh(); UI.toast('↩️ Blocks reset');
    }
    S.resetHeld = on;
  }
  if (!S.done && S.blocks.every((b) => onPlate(S, b) && Math.abs(C(b.tx) - b.x) < 1)) solve(G, S);
}

function updateSeq(G, S, dt, inside) {
  const p = G.p, A = S.arm, px = C(S.cx), py = C(S.cy);
  boxOut(p, px, py, 6);
  if (!S.done) {
    A.a += A.spd * dt;
    const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy);
    if (d < A.len && d > 6 && Math.abs(angDiff(Math.atan2(dy, dx), A.a)) < Math.atan2(p.r + 3, d) && p.dashT <= 0 && p.inv <= 0) G.damagePlayer(10 + Math.min(G.levelIdx, 10) * 3);
  }
  if (S.done || !inside) return;
  const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), on = S.runes.findIndex((q) => q[0] === tx && q[1] === ty), onGo = tx === S.go[0] && ty === S.go[1];
  if (S.phase === 'idle' && onGo) {
    S.order = []; for (let i = 0; i < S.len; i++) { let k; do k = (Math.random() * 4) | 0; while (k === S.order[i - 1]); S.order.push(k); }
    S.phase = 'show'; S.show = 0; S.step = 0; sfx.card();
  } else if (S.phase === 'show') {
    S.show += dt; const i = Math.floor(S.show / 0.7);
    S.lit = i < S.len && S.show % 0.7 < 0.55 ? S.order[i] : -1;
    if (i >= S.len) { S.phase = 'input'; S.lit = -1; S.last = -1; UI.toast(`🎵 Now step on them in order (${S.len})`); }
  } else if (S.phase === 'input') {
    if (on >= 0 && on !== S.last) {
      if (on === S.order[S.step]) { S.step++; sfx.skill(); G.ring(C(S.runes[on][0]), C(S.runes[on][1]), 16, COLS[on]); S.flash = [on, 0.4]; if (S.step >= S.len) solve(G, S); }
      else { S.phase = 'idle'; S.lit = -1; sfx.hit(); G.shake = 3; UI.toast('❌ Wrong rune! Step on the start rune to watch again'); }
    }
    S.last = on;
  }
  if (S.flash && (S.flash[1] -= dt) <= 0) S.flash = null;
}

function solve(G, S) {
  S.done = true; S.phase = 'done';
  const [tx, ty] = S.chest, x = C(tx), y = C(ty) + 14;
  G.shrines = (G.shrines || 0) + 1;
  sfx.chord(); setTimeout(() => sfx.relic(), 300); G.shake = Math.max(G.shake, 5);
  G.ring(x, y - 14, 60, '#ffe07a'); G.burst(x, y - 14, 30, '#ffe07a', 140, 0.8);
  UI.banner('🕯️ SHRINE CLEARED!', 'Claim the shrine chest', 2200, 'win');
}
// The blessing itself is picked in Game.doBless (or auto-picked if the level ends first).
export function openChest(G, S) {
  S.open = true; G.pendingBless++;
  const [tx, ty] = S.chest, x = C(tx), y = C(ty) + 20;
  sfx.infinite(); G.heal(G.p.maxHp, true); G.shake = Math.max(G.shake, 6);
  for (const [r, c] of [[40, '#ffffff'], [70, '#ffe07a'], [110, '#9af0ff']]) G.ring(x, y - 14, r, c);
  G.burst(x, y - 18, 50, '#ffe07a', 190, 1.1);
  const put = (k, v, dx, dy) => G.pickups.push({ k, x: x + dx, y: y + dy, v, mag: false, t: 0 });
  for (let k = 0; k < 5; k++) put('duck', 1, -32 + k * 16, 14);
  for (let k = 0; k < 4; k++) put('scale', 1, -39 + k * 26, 2);
  G.dropIng(x, y + 24, 4);
}

// floor art (plates, runes, roller, arm) goes under everyone; blocks and pillars too, they are low
export function drawShrine(G, ctx, vis) {
  const S = G.shrine; if (!S || !vis(C(S.cx), C(S.cy), S.room.w * 8 + 20)) return;
  const t = G.time;
  // shrine chest with a cage until solved
  { const [tx, ty] = S.chest, x = C(tx), y = C(ty) + 6, hot = S.done && !S.open;
    R(ctx, x - 14, y - 2, 28, 5, '#4a4458'); R(ctx, x - 14, y - 2, 28, 1, '#8a849a'); // a stone step
    if (hot) { // unlocked: a column of light calls you over
      ctx.globalCompositeOperation = 'lighter'; const a = 0.2 + Math.sin(t * 5) * 0.07;
      for (const [w, f] of [[26, 0.5], [16, 0.8], [7, 1]]) { ctx.fillStyle = `rgba(255,224,122,${(a * f).toFixed(3)})`; ctx.fillRect(x - w / 2, y - 70, w, 70); }
      ctx.globalCompositeOperation = 'source-over'; if (Math.random() < 0.3) G.spark(x + rand(-10, 10), y - 6, 1, '#fff2a0', 10, 0.8, 2, true, -40);
    }
    R(ctx, x - 11, y - 12, 22, 12, '#1d1420'); R(ctx, x - 10, y - 11, 20, 10, '#3a4a9a'); R(ctx, x - 10, y - 4, 20, 3, '#26326e');
    if (S.open) { R(ctx, x - 11, y - 22, 22, 9, '#1d1420'); R(ctx, x - 10, y - 21, 20, 7, '#26326e'); R(ctx, x - 9, y - 12, 18, 4, '#120a1a'); } else { R(ctx, x - 11, y - 17, 22, 7, '#1d1420'); R(ctx, x - 10, y - 16, 20, 6, '#5a6ed0'); R(ctx, x - 10, y - 16, 20, 1, '#a8b8ff'); }
    for (const q of [-10, 7]) R(ctx, x + q, y - (S.open ? 11 : 16), 3, S.open ? 10 : 15, '#e0a83a'); if (!S.open) { R(ctx, x - 3, y - 12, 6, 6, '#ffd24c'); R(ctx, x - 1, y - 10, 2, 3, '#1d1420'); }
    if (!S.done) { for (let k = 0; k < 6; k++) R(ctx, x - 14 + k * 5, y - 24, 2, 25, k ? '#a8b4c4' : '#dfe8f4'); R(ctx, x - 15, y - 26, 30, 3, '#5a6676'); R(ctx, x - 15, y - 26, 30, 1, '#a8b4c4'); }
  }
  if (S.kind === 'blocks') {
    for (const [px, py] of S.plates) { const x = C(px), y = C(py), on = S.blocks.some((b) => b.tx === px && b.ty === py); R(ctx, x - 7, y - 7, 14, 14, on ? '#ffe07a' : '#5a5040'); R(ctx, x - 5, y - 5, 10, 10, on ? '#fff0a0' : `rgba(255,224,122,${0.3 + Math.sin(t * 4) * 0.15})`); }
    { const x = C(S.reset[0]), y = C(S.reset[1]); R(ctx, x - 7, y - 7, 14, 14, '#3a3a5a'); ctx.fillStyle = '#9ab0ff'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, '↩️', x, y + 4); }
    if (!S.done) { // roller: a spiked log rolling along its row
      const rl = S.roll, y = C(rl.ty), x = rl.x, sp = Math.floor(t * 12) % 2;
      R(ctx, S.rx0 * TS + 2, y - 1, (S.rx1 - S.rx0 + 1) * TS - 4, 2, '#00000033');
      R(ctx, x - 8, y - 12, 16, 14, '#7a4a24'); R(ctx, x - 8, y - 12, 16, 3, '#a8683a'); R(ctx, x - 8, y - 1, 16, 2, '#4a2a14');
      for (let k = 0; k < 3; k++) R(ctx, x - 10 + k * 8 + sp * 3, y - 15, 2, 3, '#d8d8e0'), R(ctx, x - 10 + k * 8 + sp * 3, y + 1, 2, 2, '#d8d8e0');
    }
    const box = (x, y, top, side, hi) => { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 8, y + 4, 16, 4); R(ctx, x - 8, y - 12, 16, 16, side); R(ctx, x - 8, y - 12, 16, 10, top); R(ctx, x - 8, y - 12, 16, 1, hi); };
    for (const [px, py] of S.pillars) box(C(px), C(py), '#6a6a7a', '#4a4a58', '#9a9aaa');
    for (const b of S.blocks) { box(b.x, b.y, onPlate(S, b) ? '#c8a860' : '#a89878', '#7a6a50', '#e0d0b0'); R(ctx, b.x - 3, b.y - 9, 6, 4, '#00000022'); }
  } else {
    const px = C(S.cx), py = C(S.cy);
    S.runes.forEach(([rx, ry], i) => {
      const x = C(rx), y = C(ry), lit = S.lit === i || (S.flash && S.flash[0] === i);
      R(ctx, x - 7, y - 7, 14, 14, '#2a2a3a'); R(ctx, x - 5, y - 5, 10, 10, lit ? '#ffffff' : COLS[i]);
      if (lit) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = COLS[i] + '88'; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    });
    { const x = C(S.go[0]), y = C(S.go[1]); R(ctx, x - 7, y - 7, 14, 14, '#3a2a4a'); ctx.fillStyle = '#ffe07a'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, S.phase === 'input' ? `${S.step}/${S.len}` : '🎵', x, y + 4); }
    if (!S.done) { // fire arm
      const A = S.arm, ex = px + Math.cos(A.a) * A.len, ey = py + Math.sin(A.a) * A.len;
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,90,30,0.35)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(px, py - 4); ctx.lineTo(ex, ey - 4); ctx.stroke();
      ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineCap = 'butt';
      if (Math.random() < 0.5) { const k = Math.random(); G.spark(px + (ex - px) * k, py + (ey - py) * k - 4, 1, '#ff7a1a', 15, 0.3, 2, true, -30); }
    }
    R(ctx, px - 6, py - 12, 12, 12, '#4a4a58'); R(ctx, px - 6, py - 12, 12, 2, '#8a8a9a'); R(ctx, px - 3, py - 16, 6, 4, S.done ? '#4a4a58' : '#ff8a2a');
  }
}

export function miniShrine(G, dot, seen) {
  const S = G.shrine; if (S && !S.done && seen(C(S.cx), C(S.cy))) dot(C(S.cx), C(S.cy), '#ffe07a', 2);
}
