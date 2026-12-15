// Zelda-style environment puzzles. world.js carves the secret chambers (world.secrets); this file
// seals them, scatters boom barrels, and decides which skill breaks what.
//
// Kinds (G.puz.list):
//   crack   cracked wall sealing a grotto. Broken by a blast: Burst (U), Jump Slam (K), Ultimate (P) or a barrel.
//   boulder gold-veined boulder sealing a big grotto. Only Jump Slam or Ultimate.
//   bars    rune bars sealing a vault. Open when every crystal of its set is lit within VAULT_T seconds.
//   crystal rune crystal. Lit by aimed skills: Special (I), tree skill (O), skill shots, Ultimate.
//   barrel  boom barrel. Anything sets it off; the blast breaks cracks and chains to other barrels.
//
// Skills report what they hit with smash(G, x, y, r, tag); tag is burst | slam | skill | ult | boom | hit.
// Add a kind: a BREAKS entry, a placement in setupPuzzles, a draw case and a HINTS line.
import { text as itext, strokeText } from './icons.js';
import { TAU, rand, isTouch } from './util.js';
import { TS, LH } from './world.js';
import { R } from './sprites.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';

const VAULT_T = 12;
const BREAKS = {
  crack: ['burst', 'slam', 'ult', 'boom'],
  boulder: ['slam', 'ult'],
  crystal: ['skill', 'ult'],
  barrel: ['burst', 'slam', 'skill', 'ult', 'boom', 'hit'],
};
const key = (k, t) => (isTouch ? t : k);
const HINTS = {
  crack: () => `🪨 Cracked wall! Blast it with Burst ${key('(U)', '💥')} or Jump Slam`,
  boulder: () => `🗿 A huge boulder… only Jump Slam ${key('(K)', '')} or your Ultimate ${key('(P)', '')} can shift it`,
  crystal: () => `💎 Rune crystal! Hit it with your Special ${key('(I)', '')} or tree skill ${key('(O)', '')}`,
  bars: () => '🔒 Rune bars. Light every crystal nearby before they fade',
  barrel: () => '🛢️ Boom barrel! Shoot it next to cracked walls',
};

export function setupPuzzles(G) {
  const W = G.world, list = [], secrets = W.secrets.slice();
  G.puz = { list, found: 0, total: secrets.length };
  G.puzHints = G.puzHints || new Set();
  const inChamber = (x, y) => secrets.some((s) => Math.abs(s.cx - x) < 3.5 * TS && Math.abs(s.cy - y) < 3.5 * TS);
  const open = (i) => { const t = W.g[i]; return (t === 0 || t === 3) && !W.st[i]; };
  const spx = W.spawnX, spy = W.spawnY;
  secrets.forEach((s, n) => {
    const tiles = s.seal.map((i) => [(i % W.w) * TS + 8, ((i / W.w) | 0) * TS + 8]);
    const x = tiles[1][0], y = tiles[1][1];
    let kind = n === 3 ? 'boulder' : n % 3 === 2 ? 'bars' : 'crack';
    let set = null;
    if (kind === 'bars') { // rune crystals spread around the entrance
      const want = 3 + (G.levelIdx >= 3 ? 1 : 0), pts = [];
      for (let k = 0; k < 400 && pts.length < want; k++) {
        const a = rand(TAU), d = rand(5, 11) * TS, cx = s.ex + Math.cos(a) * d, cy = s.ey + Math.sin(a) * d, i = W.idx(cx, cy);
        if (i < 0 || !open(i) || inChamber(cx, cy) || W.roomAt(cx, cy)) continue;
        if (pts.some((q) => Math.hypot(q.x - cx, q.y - cy) < 5 * TS)) continue;
        pts.push({ x: Math.floor(cx / TS) * TS + 8, y: Math.floor(cy / TS) * TS + 10 });
      }
      if (pts.length < want) kind = 'crack';
      else set = pts.map((q) => ({ k: 'crystal', x: q.x, y: q.y, lit: false }));
    }
    const o = { k: kind, sec: s, tiles, x, y, h: s.h };
    list.push(o);
    if (set) { o.set = set; o.timer = 0; for (const c of set) { c.bars = o; list.push(c); } }
    if (kind === 'crack' && Math.random() < 0.5) list.push({ k: 'barrel', x: s.ex - s.dir[0] * 10 + s.dir[1] * 18, y: s.ey - s.dir[1] * 10 + s.dir[0] * 18 }); // a bomb flower by the wall
  });
  // loose barrels in the open
  for (let k = 0, n = 0; k < 600 && n < 14; k++) {
    const x = rand(3, W.w - 3) * TS, y = rand(3, W.h - 3) * TS, i = W.idx(x, y);
    if (i < 0 || W.g[i] !== 0 || W.st[i] || inChamber(x, y) || Math.hypot(x - spx, y - spy) < 9 * TS) continue;
    list.push({ k: 'barrel', x: Math.floor(x / TS) * TS + 8, y: Math.floor(y / TS) * TS + 10 }); n++;
  }
}

// a skill (or blast) touched the circle x, y, r
export function smash(G, x, y, r, tag) {
  if (!G.puz) return;
  for (const o of G.puz.list) {
    if (o.done) continue;
    const B = BREAKS[o.k];
    if (o.k === 'crack' || o.k === 'boulder' || o.k === 'bars') {
      if (!o.tiles.some((t) => Math.hypot(t[0] - x, t[1] - y) < r + 12)) continue;
      if (B && B.includes(tag)) { openSeal(G, o); continue; }
      if (tag !== 'hit' || Math.random() < 0.04) nudge(G, o, tag);
      continue;
    }
    if (Math.hypot(o.x - x, o.y - y) > r + 8) continue;
    if (o.k === 'barrel' && !o.fuse) { o.fuse = tag === 'boom' ? 0.15 : 0.4; sfx.hit(); }
    else if (o.k === 'crystal' && !o.lit && B.includes(tag)) lightCrystal(G, o);
  }
}

// the wrong tool: a clink, and a reminder of the right one
function nudge(G, o, tag) {
  if (o.nudgeT > G.time) return;
  o.nudgeT = G.time + 2.5;
  G.zHint = o.h * LH; G.burst(o.x, o.y - 6, 6, '#d8d0c0', 70, 0.3); G.zHint = null; sfx.hit();
  if (o.k === 'crack' && tag !== 'hit') UI.toast(`🪨 Needs a blast: Burst ${key('(U)', '💥')}, Jump Slam or a barrel`);
  else if (o.k === 'boulder') UI.toast(`🗿 Too tough! Jump Slam ${key('(K)', '')} or Ultimate ${key('(P)', '')}`);
  else if (o.k === 'bars') UI.toast(`🔒 Light the ${o.set.length} rune crystals nearby`);
}

function lightCrystal(G, c) {
  const b = c.bars; c.lit = true;
  if (!b.timer) b.timer = VAULT_T;
  const n = b.set.filter((q) => q.lit).length;
  G.zHint = G.world.hAt(c.x, c.y) * LH; G.ring(c.x, c.y, 26, '#9af0ff'); G.burst(c.x, c.y - 14, 14, '#9af0ff', 110, 0.5); G.zHint = null;
  sfx.skill(); G.text(c.x, c.y - 30, 0, '#9af0ff', true, `💎 ${n}/${b.set.length}`);
  if (n === b.set.length) openSeal(G, b);
}

function openSeal(G, o) {
  const W = G.world, P = G.puz;
  o.done = true; P.found++;
  for (const i of o.sec.seal) W.g[i] = 0;
  W.ftx = -1; // re-run the flow field so demons can path in too
  G.zHint = o.h * LH;
  for (const [x, y] of o.tiles) { G.burst(x, y - 8, o.k === 'bars' ? 10 : 18, o.k === 'bars' ? '#9af0ff' : W.th.rock[0], 130, 0.6); G.spark(x, y - 6, 6, W.th.rock[1], 90, 0.7, 3, false, 220); }
  G.ring(o.x, o.y, 50, o.k === 'bars' ? '#9af0ff' : '#ffe07a'); G.zHint = null;
  G.shake = Math.max(G.shake, o.k === 'bars' ? 4 : 8); G.stop(0.06);
  if (o.k === 'bars') sfx.chord(); else { sfx.smash(); sfx.boom(); }
  setTimeout(() => sfx.relic(), 250);
  UI.banner('🔍 SECRET FOUND!', `${P.found}/${P.total} this level`, 1800, 'win');
  G.secretsRun = (G.secretsRun || 0) + 1;
  // the prize waits inside
  const { cx, cy } = o.sec, put = (k, v, dx = 0, dy = 0) => G.pickups.push({ k, x: cx + dx, y: cy + dy, v, mag: false, t: 0 });
  put('chest', 1);
  const scales = o.k === 'crack' ? 1 : 3;
  for (let k = 0; k < scales; k++) put('scale', 1, (k - (scales - 1) / 2) * 12, 14);
  if (o.k !== 'crack') put('heart', 25, -18, -8);
  if (o.k === 'bars') for (let k = 0; k < 3; k++) put('duck', 1, 18 + k * 6, -8 + (k % 2) * 6);
  G.dropXp(cx, cy + 6, 6 + G.levelIdx * 3);
}

function explode(G, o) {
  o.done = true;
  const R0 = 46, z = G.world.hAt(o.x, o.y) * LH;
  G.zHint = z; G.ring(o.x, o.y, R0, '#ffaa3a'); G.ring(o.x, o.y, R0 * 0.55, '#ffffff'); G.burst(o.x, o.y - 6, 30, '#ff8a2a', 160, 0.6); G.spark(o.x, o.y - 6, 10, '#3a2a20', 80, 0.9, 3, false, -20); G.zHint = null;
  G.shake = Math.max(G.shake, 6); sfx.boom();
  smash(G, o.x, o.y, R0, 'boom');
  G.aoe(o.x, o.y, R0, 40 + G.lvl * 8, 220); // hurts demons, never the hero
  if (Math.random() < 0.3) G.dropXp(o.x, o.y, 3 + G.levelIdx);
}

export function updatePuzzles(G, dt) {
  if (!G.puz) return;
  const p = G.p, list = G.puz.list;
  for (const o of list) {
    if (o.done) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < 64 && !G.puzHints.has(o.k)) { G.puzHints.add(o.k); UI.toast(HINTS[o.k]()); }
    if (o.k === 'barrel') {
      if (o.fuse) { o.fuse -= dt; if (o.fuse <= 0) explode(G, o); continue; }
      if (d > 520) continue;
      for (const b of G.bullets) if (Math.abs(b.x - o.x) < 7 && Math.abs(b.y + 8 - o.y) < 9) { o.fuse = 0.4; b.life = 0; sfx.hit(); break; }
    } else if (o.k === 'crystal') {
      if (o.lit || d > 520) continue;
      for (const b of G.bullets) if (b.sk && Math.abs(b.x - o.x) < 8 && Math.abs(b.y + 6 - o.y) < 12) { lightCrystal(G, o); break; }
    } else if (o.k === 'bars' && o.timer > 0) {
      o.timer -= dt;
      if (o.timer <= 0) {
        o.timer = 0;
        for (const c of o.set) c.lit = false;
        sfx.hit(); UI.toast(`⏳ The runes faded… light all ${o.set.length} within ${VAULT_T}s`);
      }
    }
  }
  for (const s of G.shots) if (!s.done) smash(G, s.x, s.y, s.r, 'skill'); // skill shots light crystals in flight
}

export function drawPuzzles(G, ctx, vis) {
  if (!G.puz) return;
  const W = G.world, th = W.th, t = G.time;
  for (const o of G.puz.list) {
    if (o.done || !vis(o.x, o.y, 60)) continue;
    if (o.k === 'crack' || o.k === 'bars') {
      const z = o.h * LH;
      for (const [cx, cy] of o.tiles) {
        const x = cx - 8, y = cy - 8 - z;
        if (o.k === 'crack') {
          R(ctx, x, y - 6, TS, TS, th.rock[0]); R(ctx, x, y + 10, TS, 6, th.rock[1]); R(ctx, x, y + 15, TS, 1, th.rock[2]);
          R(ctx, x, y - 6, TS, 1, '#ffffff22');
          ctx.strokeStyle = '#120a06'; ctx.lineWidth = 1; ctx.beginPath(); // the tell-tale crack
          ctx.moveTo(x + 2, y - 4); ctx.lineTo(x + 6, y + 1); ctx.lineTo(x + 4, y + 5); ctx.lineTo(x + 9, y + 9); ctx.lineTo(x + 8, y + 14);
          ctx.moveTo(x + 6, y + 1); ctx.lineTo(x + 12, y - 1); ctx.moveTo(x + 9, y + 9); ctx.lineTo(x + 14, y + 6); ctx.stroke();
          if (Math.sin(t * 2 + cx) > 0.97) R(ctx, x + 5, y, 2, 2, '#ffffffaa');
        } else {
          const k = o.set.filter((c) => c.lit).length / o.set.length;
          R(ctx, x, y + 10, TS, 6, '#26222e'); R(ctx, x, y - 16, TS, 4, '#4a4658'); R(ctx, x, y - 16, TS, 1, '#7a7690');
          for (let b = 0; b < 4; b++) { R(ctx, x + 1 + b * 4, y - 12, 2, 24, '#a8b4c4'); R(ctx, x + 2 + b * 4, y - 12, 1, 24, '#5a6676'); }
          if (k) { ctx.globalCompositeOperation = 'lighter'; R(ctx, x, y - 16, TS, 4, `rgba(120,230,255,${0.3 + 0.5 * k})`); ctx.globalCompositeOperation = 'source-over'; }
        }
      }
      if (o.k === 'bars') {
        const top = Math.min(...o.tiles.map((q) => q[1])), x = o.x, y = top - o.h * LH - 28, txt = o.timer > 0 ? `⏳ ${Math.ceil(o.timer)}s` : '🔒';
        ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#000';
        ctx.globalAlpha = o.timer > 0 ? 1 : 0.7 + Math.sin(t * 3) * 0.2; strokeText(ctx, txt, x, y); ctx.fillStyle = o.timer > 0 && o.timer < 4 ? '#ff8a6a' : '#9af0ff'; itext(ctx, txt, x, y); ctx.globalAlpha = 1;
      }
    } else if (o.k === 'boulder') {
      const z = o.h * LH, x = o.x, y = o.y - z - 4;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y + 12, 26, 7, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = th.rock[1]; ctx.beginPath(); ctx.ellipse(x, y, 25, 17, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = th.rock[0]; ctx.beginPath(); ctx.ellipse(x - 3, y - 4, 20, 12, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(x - 14, y - 6); ctx.lineTo(x - 6, y - 2); ctx.lineTo(x - 2, y - 9); ctx.lineTo(x + 8, y - 4); ctx.lineTo(x + 15, y + 3);
      ctx.moveTo(x - 6, y - 2); ctx.lineTo(x - 8, y + 8); ctx.stroke();
      R(ctx, x - 10, y - 12, 6, 2, '#ffffff33');
      if (Math.sin(t * 2.5) > 0.95) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffe07a88'; ctx.beginPath(); ctx.arc(x - 2, y - 9, 3, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    } else if (o.k === 'crystal') {
      const z = W.hAt(o.x, o.y) * LH, x = o.x, y = o.y - z, bob = Math.sin(t * 2.4 + o.x) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, TAU); ctx.fill();
      R(ctx, x - 6, y - 5, 12, 5, '#3e3a4a'); R(ctx, x - 6, y - 5, 12, 1, '#6a6680');
      if (o.lit) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,230,255,${0.3 + Math.sin(t * 8) * 0.1})`; ctx.beginPath(); ctx.arc(x, y - 16 + bob, 14, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.fillStyle = o.lit ? '#9af0ff' : '#4a3a7a'; ctx.beginPath();
      ctx.moveTo(x, y - 27 + bob); ctx.lineTo(x + 6, y - 16 + bob); ctx.lineTo(x, y - 6 + bob); ctx.lineTo(x - 6, y - 16 + bob); ctx.closePath(); ctx.fill();
      ctx.fillStyle = o.lit ? '#ffffff' : '#8a7ad0'; ctx.beginPath(); ctx.moveTo(x, y - 25 + bob); ctx.lineTo(x + 3, y - 16 + bob); ctx.lineTo(x, y - 9 + bob); ctx.closePath(); ctx.fill();
    } else if (o.k === 'barrel') {
      const z = W.hAt(o.x, o.y) * LH, x = o.x, y = o.y - z, hot = o.fuse && Math.sin(t * 40) > 0;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 7, 3, 0, 0, TAU); ctx.fill();
      R(ctx, x - 5, y - 13, 10, 13, hot ? '#ffffff' : '#b03a20'); R(ctx, x - 5, y - 13, 2, 13, hot ? '#ffffff' : '#d8583a'); R(ctx, x + 3, y - 13, 2, 13, hot ? '#ffe0a0' : '#7a2414');
      R(ctx, x - 5, y - 11, 10, 2, '#ffcf3a'); R(ctx, x - 5, y - 4, 10, 2, '#ffcf3a');
      R(ctx, x - 4, y - 15, 8, 2, '#5a1a10'); R(ctx, x - 1, y - 9, 2, 3, '#2a0a06'); R(ctx, x - 1, y - 5, 2, 1, '#2a0a06');
    }
  }
}

// minimap: seen seals and crystals
export function miniPuzzles(G, dot, seen) {
  if (!G.puz) return;
  for (const o of G.puz.list) {
    if (o.done || !seen(o.x, o.y)) continue;
    if (o.k === 'crack' || o.k === 'boulder') dot(o.x, o.y, '#e0c8a0', 1.5);
    else if (o.k === 'bars') dot(o.x, o.y, '#9af0ff', 1.5);
    else if (o.k === 'crystal' && !o.lit) dot(o.x, o.y, '#7a6ad0', 1);
  }
}

// debug: walk to the nearest unopened seal
export function nearestSeal(G) {
  let best = null, bd = 1e9;
  if (G.puz) for (const o of G.puz.list) if (!o.done && o.tiles) { const d = Math.hypot(o.x - G.p.x, o.y - G.p.y); if (d < bd) { bd = d; best = o; } }
  return best;
}
