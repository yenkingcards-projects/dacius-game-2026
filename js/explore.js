// More reasons to explore a stage (not the Golden Chase or the special arenas):
//   stash   a glinting dirt mound; walk over it to dig up a random prize
//   lore    3 old rune stones; each one read gives +3% damage for the run, all 3 give a chest
//   ambush  a skull chest; opening it calls a ring of foes, and beating them all pays big
// game.js calls setupExplore after the rooms, updateExplore each frame, drawExplore / miniExplore to show them.
import { TAU, rand, pick } from './util.js';
import { TS, LH } from './world.js';
import { R } from './sprites.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';

const LORE = [
  'The swamp keeps what it swallows. Dig where the ground sparkles.',
  'Old ferry folk say a duck that hums is a duck that knows the way home.',
  'Builders sealed the best rooms behind cracked walls. Something loud opens them.',
  'Every shrine was built by a family that played games after supper.',
  'The bog hydra once lost a staring contest to a duckling. It still sulks.',
  'Gold flowers grow only where a hero stood their ground.',
  'If the runes flash, watch closely. The floor remembers the order.',
  'A brave hero is not one who never runs. It is one who comes back.',
  'Mossback the turtle naps for a hundred years and wakes up grumpy.',
  'The first golden duck was a gift from a queen to a kid who never gave up.',
  'Some foes split, some heal, some blink. All of them hate a good team.',
  'Stairs lead up. Up is where the archers stand. Stand where the archers stand.',
];

export function setupExplore(G) {
  G.exp = null;
  if (G.L.golden || G.L.arena || G.L.duel || G.L.clash || G.L.lanes) return;
  const W = G.world, list = [], spx = W.spawnX, spy = W.spawnY;
  const free = (x, y, far = 9) => { const i = W.idx(x, y); return i >= 0 && W.g[i] === 0 && !W.st[i] && !W.roomAt(x, y) && Math.hypot(x - spx, y - spy) > far * TS && !list.some((o) => Math.hypot(o.x - x, o.y - y) < 6 * TS); };
  const place = (k, n, extra = {}) => {
    for (let t = 0, c = 0; t < 800 && c < n; t++) {
      const x = Math.floor(rand(3, W.w - 3)) * TS + 8, y = Math.floor(rand(3, W.h - 3)) * TS + 10;
      if (!free(x, y, k === 'stash' ? 7 : 14)) continue;
      list.push({ k, x, y, ...extra, n: c }); c++;
    }
  };
  place('lore', 3);
  if (G.levelIdx >= 1 || G.mode !== 'hell') place('ambush', 1);
  place('stash', 6 + Math.min(4, G.levelIdx));
  const lines = LORE.slice().sort(() => Math.random() - 0.5);
  list.filter((o) => o.k === 'lore').forEach((o, i) => { o.line = lines[i]; });
  G.exp = { list, lore: 0, stash: 0, ambush: null };
}

const pk = (G, k, x, y, v = 1) => G.pickups.push({ k, x: x + rand(-6, 6), y: y + rand(-6, 6), v, mag: false, t: 0 });

function dig(G, o) {
  o.done = true; G.exp.stash++; sfx.smash();
  G.burst(o.x, o.y - 4, 12, '#a07a4a', 80, 0.5); G.spark(o.x, o.y - 6, 6, '#ffe07a', 60, 0.5, 2, true);
  const r = Math.random();
  let msg;
  if (r < 0.08) { pk(G, 'chest', o.x, o.y); msg = 'a chest!'; }
  else if (r < 0.26) { for (let k = 0; k < 2; k++) pk(G, 'duck', o.x, o.y); msg = '2 golden ducks'; }
  else if (r < 0.42) { pk(G, 'scale', o.x, o.y); pk(G, 'scale', o.x, o.y); msg = '2 scales'; }
  else if (r < 0.62) { G.dropIng(o.x, o.y, 1); G.dropIng(o.x, o.y, 0); msg = 'ingredients'; }
  else if (r < 0.74) { pk(G, 'heart', o.x, o.y, 30); msg = 'a heart'; }
  else { G.dropXp(o.x, o.y, 8 + G.levelIdx * 4); G.dropXp(o.x, o.y, 8 + G.levelIdx * 4); msg = 'buried gems'; }
  G.text(o.x, o.y - 20, 0, '#ffe07a', true, `⛏️ ${msg}`);
}

function readLore(G, o) {
  o.done = true; const E = G.exp; E.lore++;
  G.p.dmgMul *= 1.03; sfx.chord(); G.ring(o.x, o.y, 40, '#9af0ff');
  UI.toast(`📜 ${o.line}`);
  G.text(o.x, o.y - 30, 0, '#9af0ff', true, `📜 ${E.lore}/3 · +3% dmg`);
  if (E.lore === 3) { pk(G, 'chest', o.x, o.y + 10); UI.banner('📜 ALL 3 STONES READ', 'A chest for the scholar', 1800, 'win'); }
}

function springAmbush(G, o) {
  o.open = true; const E = G.exp, n = 5 + Math.min(4, G.levelIdx), foes = [];
  sfx.roar(); G.shake = Math.max(G.shake, 6);
  UI.banner('💀 AMBUSH!', 'Beat them all to claim the skull chest', 2000);
  const types = ['imp', 'skel', 'slime', 'bat'];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, x = o.x + Math.cos(a) * 70, y = o.y + Math.sin(a) * 50;
    const e = G.spawnEnemy(pick(types), x, y, k === 0, k === 0 ? null : 'big'); e.ambush = true; foes.push(e);
    G.burst(x, y - 6, 8, '#c05aff', 60, 0.4);
  }
  E.ambush = { o, foes };
}

export function updateExplore(G) {
  const E = G.exp; if (!E) return;
  const p = G.p;
  for (const o of E.list) {
    if (o.done || Math.abs(o.x - p.x) > 30 || Math.abs(o.y - p.y) > 30 || G.world.hAt(o.x, o.y) !== p.lv) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (o.k === 'stash' && d < 12) dig(G, o);
    else if (o.k === 'lore' && d < 16) readLore(G, o);
    else if (o.k === 'ambush' && !o.open && d < 16) springAmbush(G, o);
  }
  const A = E.ambush;
  if (A && A.foes.every((e) => e.dead)) {
    E.ambush = null; A.o.done = true;
    sfx.chord(); setTimeout(() => sfx.relic(), 250); G.ring(A.o.x, A.o.y, 60, '#ffe07a');
    UI.banner('💀 AMBUSH BEATEN!', 'The skull chest is yours', 2000, 'win');
    pk(G, 'chest', A.o.x, A.o.y); for (let k = 0; k < 4; k++) pk(G, 'duck', A.o.x, A.o.y + 10); pk(G, 'scale', A.o.x, A.o.y); pk(G, 'scale', A.o.x, A.o.y);
    G.dropIng(A.o.x, A.o.y + 12, 2);
  }
}

export function drawExplore(G, ctx, vis) {
  const E = G.exp; if (!E) return;
  const t = G.time, zt = (x, y) => G.world.hAt(x, y) * LH;
  for (const o of E.list) {
    if (o.done || !vis(o.x, o.y, 30)) continue;
    const x = o.x, y = o.y - zt(x, o.y);
    if (o.k === 'stash') {
      R(ctx, x - 6, y - 3, 12, 4, '#5a3a1a'); R(ctx, x - 4, y - 5, 8, 2, '#7a5228'); R(ctx, x - 2, y - 6, 4, 1, '#9a6a38');
      if ((t * 0.7 + o.n * 0.37) % 2 < 0.25) { R(ctx, x + 1, y - 10, 1, 5, '#fff6c0'); R(ctx, x - 1, y - 8, 5, 1, '#fff6c0'); }
    } else if (o.k === 'lore') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, TAU); ctx.fill();
      R(ctx, x - 6, y - 20, 12, 20, '#5a5a6a'); R(ctx, x - 6, y - 20, 12, 2, '#8a8a9a'); R(ctx, x - 4, y - 22, 8, 2, '#5a5a6a');
      const g = 0.5 + Math.sin(t * 3 + o.n) * 0.3;
      ctx.globalAlpha = g; R(ctx, x - 3, y - 16, 6, 1, '#9af0ff'); R(ctx, x - 1, y - 14, 2, 6, '#9af0ff'); R(ctx, x - 3, y - 7, 6, 1, '#9af0ff'); ctx.globalAlpha = 1;
    } else if (o.k === 'ambush') {
      if (!o.open) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(200,60,255,${0.15 + Math.sin(t * 4) * 0.06})`; ctx.beginPath(); ctx.ellipse(x, y - 4, 16, 9, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      R(ctx, x - 9, y - 10, 18, 10, '#3a1a2a'); R(ctx, x - 9, y - 14, 18, 5, '#5a2a3a'); R(ctx, x - 9, y - 14, 18, 1, '#8a4a5a');
      ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; itext(ctx, '💀', x, y - 4);
    }
  }
}

export function miniExplore(G, dot, seen) {
  const E = G.exp; if (!E) return;
  for (const o of E.list) if (!o.done && o.k !== 'stash' && seen(o.x, o.y)) dot(o.x, o.y, o.k === 'lore' ? '#9af0ff' : '#c05aff', 1.5);
}
