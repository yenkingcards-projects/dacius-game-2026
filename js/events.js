// In-run events: every ~50s on levels with `events: true`, Hell throws a mini-objective at Dacius.
// Each event: { name, icon, desc, start(G) -> state|null, update(G, ev, dt), target(G, ev) -> [x,y],
//   goal(ev) short HUD line, prog(ev) 0..1 for the HUD bar, label(ev) long text, fail: line when time runs out, end?(G, ev) }.
// Set ev.done = true for success. Time running out = fail. To add one, add an entry to EVENTS.
// Finishing fast pays more: a medal by the time left (MEDALS). The HUD card is in ui.js hud(); world marks are drawEventGround/drawEventTop.
import { rand, pick, TAU } from './util.js';
import { TS, LH } from './world.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';
import { text as itext } from './icons.js';

function openSpot(G, minD, maxD, needH = 0) {
  const W = G.world, p = G.p;
  for (let k = 0; k < 300; k++) {
    const a = rand(TAU), d = rand(minD, maxD), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    const i = W.idx(x, y); if (i < 0 || W.g[i] === 1 || W.g[i] === 2 || W.st[i] || W.dist[i] === 65535) continue;
    if (W.hgt[i] < needH) continue;
    return [Math.floor(x / TS) * TS + 8, Math.floor(y / TS) * TS + 8, W.hgt[i]];
  }
  return null;
}
// guards that walk with the marked demon
function guards(G, ev, n) {
  const table = G.L.spawns(G.t).filter((s) => s[1] > 0 && s[0] !== 'brute'), b = ev.e;
  for (let k = 0; k < n; k++) { const a = rand(TAU), g = G.spawnEnemy(pick(table)[0], b.x + Math.cos(a) * 22, b.y + Math.sin(a) * 14); g.bguard = true; G.burst(g.x, g.y - 8, 6, '#ff5aff', 60, 0.4); }
}
// 🥇 at least half the time left, 🥈 a quarter, 🥉 anything else
export const MEDALS = [
  { at: 0.5, icon: '🥇', name: 'GOLD', scales: 2, ducks: 1, col: '#ffd84a' },
  { at: 0.25, icon: '🥈', name: 'SILVER', scales: 1, ducks: 0, col: '#d8e4ff' },
  { at: 0, icon: '🥉', name: 'BRONZE', scales: 0, ducks: 0, col: '#e09a5a' },
];
export const medalOf = (ev) => MEDALS.find((m) => ev.t / ev.T0 >= m.at) || MEDALS[2];

export const EVENTS = {
  bounty: {
    name: 'Bounty', icon: '💀', desc: 'Hunt the WANTED demon and its guards', fail: 'The bounty got away',
    start(G) {
      const table = G.L.spawns(G.t).filter((s) => s[1] > 0 && s[0] !== 'brute'), pos = G.spawnPos(false);
      if (!pos) return null;
      const e = G.spawnEnemy(pick(table)[0], pos[0], pos[1], true);
      e.hp *= 1.6; e.maxHp = e.hp; e.bounty = true; e.ducks = 2;
      const ev = { e, t: 35 }; guards(G, ev, 2);
      return ev;
    },
    update(G, ev) {
      const e = ev.e;
      if (!ev.half && !e.dead && e.hp < e.maxHp * 0.5) { // at half health it whistles for help, once
        ev.half = true; guards(G, ev, 2); G.text(e.x, e.y - 34, 0, '#ff9aff', true, 'GUARDS!'); sfx.roar();
      }
      if (e.dead) ev.done = true;
    },
    target: (G, ev) => [ev.e.x, ev.e.y],
    goal: (ev) => ev.half ? 'It called for help!' : 'Kill the WANTED demon',
    prog: (ev) => 1 - Math.max(0, ev.e.hp / ev.e.maxHp),
    label: (ev) => `Kill the marked demon · ${Math.ceil(ev.t)}s`,
  },
  hill: {
    name: 'King of the Hill', icon: '⛰️', desc: 'Stand on the high ground until the flag is up', fail: 'Hell kept the hill',
    start(G) {
      const s = openSpot(G, 140, 480, 2) || openSpot(G, 140, 480, 1);
      if (!s) return null;
      return { x: s[0], y: s[1], lv: s[2], prog: 0, need: 9, t: 45, r: 30, foes: 0, step: 0 };
    },
    update(G, ev, dt) {
      const p = G.p, on = Math.hypot(p.x - ev.x, (p.y - ev.y) / 0.6) < ev.r && p.lv === ev.lv;
      let foes = 0; // demons standing in the ring slow the capture: clear them out
      if (on) for (const e of G.enemies) if (!e.dead && !e.prop && e.lv === ev.lv && Math.hypot(e.x - ev.x, (e.y - ev.y) / 0.6) < ev.r) foes++;
      ev.on = on; ev.foes = foes;
      if (on) {
        ev.prog += dt * (foes ? 0.4 : 1); G.spawnAcc += dt * 1.5;
        if (Math.random() < 0.3) G.spark(ev.x + rand(-ev.r, ev.r), ev.y + rand(-8, 8), 1, foes ? '#ff8a5a' : '#ffd84a', 20, 0.6, 2, true, -60);
        const st = Math.floor(ev.prog / ev.need * 4); // a chime at every quarter
        if (st > ev.step && st < 4) { ev.step = st; sfx.tick(); G.ring(ev.x, ev.y, ev.r + 6, '#ffe07a'); G.text(ev.x, ev.y - ev.lv * LH - 34, 0, '#ffe07a', true, `${st * 25}%`); }
      }
      if (ev.prog >= ev.need) ev.done = true;
    },
    target: (G, ev) => [ev.x, ev.y],
    goal: (ev) => !ev.on ? 'Climb up to the flag' : ev.foes ? `CONTESTED · clear ${ev.foes} foe${ev.foes > 1 ? 's' : ''}` : 'Capturing!',
    prog: (ev) => Math.min(1, ev.prog / ev.need),
    label: (ev) => `Hold the hill ${ev.prog.toFixed(1)} / ${ev.need}s ${ev.on ? '🔥' : '(climb the stairs!)'} · ${Math.ceil(ev.t)}s`,
  },
  stampede: {
    name: 'Duck Stampede', icon: '🐥', desc: 'Catch the runaway ducks', fail: 'The ducks ran off',
    start(G) {
      const c = openSpot(G, 150, 260); if (!c) return null;
      let n = 0;
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU, x = c[0] + Math.cos(a) * rand(20, 60), y = c[1] + Math.sin(a) * rand(14, 40);
        const i = G.world.idx(x, y); if (i < 0 || G.world.g[i] === 2) continue;
        G.pickups.push({ k: 'duck', x, y, v: 1, mag: false, t: 0, run: true, life: 24, r: 3, lv: G.world.hgt[i] }); n++;
      }
      return { t: 24, total: n, caught: 0, cx: c[0], cy: c[1] };
    },
    update(G, ev) { if (ev.caught >= ev.total) ev.done = true; },
    target(G, ev) {
      let best = null, bd = 1e9;
      for (const k of G.pickups) if (k.run) { const d = Math.hypot(k.x - G.p.x, k.y - G.p.y); if (d < bd) { bd = d; best = k; } }
      return best ? [best.x, best.y] : null;
    },
    goal: (ev) => `Ducks ${ev.caught} / ${ev.total}`,
    prog: (ev) => ev.total ? ev.caught / ev.total : 0,
    label: (ev) => `Catch the runaway ducks ${ev.caught} / ${ev.total} · ${Math.ceil(ev.t)}s`,
    end(G, ev) { for (const k of G.pickups) if (k.run) k.life = 0; if (!ev.done && ev.caught >= Math.ceil(ev.total / 2)) ev.done = true; },
  },
  rift: {
    name: 'Hell Rift', icon: '🌀', desc: 'Smash the portal before it floods the map', fail: 'The rift stayed open',
    start(G) {
      const s = openSpot(G, 160, 300); if (!s) return null;
      const e = G.spawnEnemy('imp', s[0], s[1]);
      const hp = 260 * G.hpMul() * (1 + G.levelIdx);
      Object.assign(e, { rift: true, hp, maxHp: hp, spd: 0, r: 13, hy: 14, xp: 40, dmg: 0, spawnT: 1, scale: 1 });
      return { e, t: 40, surge: 0 };
    },
    update(G, ev) {
      const e = ev.e, k = e.hp / e.maxHp, s = k < 0.34 ? 2 : k < 0.67 ? 1 : 0;
      if (s > ev.surge && !e.dead) { // it lashes out at 2/3 and 1/3: a burst of foes and a shove
        ev.surge = s; G.ring(e.x, e.y, 60, '#c05aff'); G.text(e.x, e.y - 44, 0, '#d89aff', true, 'SURGE!'); sfx.boom();
        const table = G.L.spawns(G.t).filter((q) => q[1] > 0 && q[0] !== 'brute');
        for (let i = 0; i < 3; i++) { const a = rand(TAU), m = G.spawnEnemy(pick(table)[0], e.x + Math.cos(a) * 16, e.y + Math.sin(a) * 12); G.burst(m.x, m.y - 8, 6, '#c05aff', 60, 0.5); }
      }
      if (e.dead) ev.done = true;
    },
    target: (G, ev) => [ev.e.x, ev.e.y],
    goal: (ev) => `Rift ${Math.max(0, Math.ceil(ev.e.hp / ev.e.maxHp * 100))}%`,
    prog: (ev) => 1 - Math.max(0, ev.e.hp / ev.e.maxHp),
    label: (ev) => `Close the Hell Rift ${Math.max(0, Math.ceil(ev.e.hp / ev.e.maxHp * 100))}% · ${Math.ceil(ev.t)}s`,
  },
};

export function updateEvents(G, dt) {
  if (!G.L.events || G.endTimer > 0) return;
  const ev = G.ev;
  if (ev) {
    const def = EVENTS[ev.type];
    const s0 = Math.ceil(ev.t);
    ev.t -= dt; ev.age = (ev.age || 0) + dt;
    if (ev.t <= 5 && Math.ceil(ev.t) < s0 && ev.t > 0) sfx.tick(); // the last five seconds tick
    def.update(G, ev, dt);
    if (!ev.done && ev.t <= 0 && def.end) def.end(G, ev);
    if (ev.done) succeed(G, ev);
    else if (ev.t <= 0) {
      UI.banner(`${def.icon} ${def.name.toUpperCase()} FAILED`, def.fail, 1700, 'dead');
      if (ev.e && !ev.e.dead && ev.e.rift) { ev.e.rift = false; ev.e.dead = true; }
      if (ev.e && !ev.e.dead) ev.e.bounty = false;
      G.ev = null; G.evT = 40;
    }
    return;
  }
  if (G.boss) return;
  G.evT -= dt;
  if (G.evT > 0) return;
  G.evT = rand(42, 58);
  const keys = Object.keys(EVENTS).sort(() => Math.random() - 0.5);
  for (const k of keys) {
    if (k === G.lastEv) continue;
    const st = EVENTS[k].start(G);
    if (!st) continue;
    G.ev = Object.assign(st, { type: k, T0: st.t, age: 0 }); G.lastEv = k;
    sfx.card(); UI.banner(`${EVENTS[k].icon} ${EVENTS[k].name.toUpperCase()}`, `${EVENTS[k].desc} · fast = 🥇`, 2200, 'ev');
    return;
  }
}
function succeed(G, ev) {
  const def = EVENTS[ev.type], p = G.p, m = medalOf(ev);
  if (def.end && ev.t > 0) def.end(G, ev);
  G.eventsDone++; G.ev = null; G.evT = rand(40, 55);
  G.pickups.push({ k: 'chest', x: p.x, y: p.y, v: 1, mag: true, t: 0 });
  const sc = 1 + (G.levelIdx >= 2 ? 1 : 0) + m.scales;
  for (let i = 0; i < sc; i++) G.pickups.push({ k: 'scale', x: p.x + rand(-20, 20), y: p.y + rand(-20, 20), v: 1, mag: true, t: 0 });
  for (let i = 0; i < m.ducks; i++) G.pickups.push({ k: 'duck', x: p.x + rand(-16, 16), y: p.y + rand(-16, 16), v: 1, mag: true, t: 0 });
  G.dropXp(p.x, p.y, 20 + G.levelIdx * 25);
  sfx.level(); G.ring(p.x, p.y, 70, m.col); G.ring(p.x, p.y, 40, '#ffffff');
  for (let i = 0; i < 18; i++) G.spark(p.x, p.y - 10, 1, pick([m.col, '#ffffff', '#ffd84a']), 140, 0.9, 3, true, 120);
  UI.banner(`${m.icon} ${def.name.toUpperCase()} · ${m.name}`, `Treasure chest + ${sc} ${sc > 1 ? 'dragon scales' : 'dragon scale'}${m.ducks ? ' + a golden duck' : ''}`, 2200, 'win');
}

// ───── world marks ─────
// under everything: the hill's capture ring and flag
export function drawEventGround(G, ctx, t) {
  const ev = G.ev; if (!ev || ev.type !== 'hill') return;
  const z = ev.lv * LH, k = Math.min(1, ev.prog / ev.need), cx = ev.x, cy = ev.y - z, rx = ev.r, ry = ev.r * 0.6;
  const col = !ev.on ? '#ffb02e' : ev.foes ? '#ff6a3a' : '#ffe07a';
  ctx.globalAlpha = 0.24; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
  // dashed edge that turns slowly, and a solid arc for how much is captured
  ctx.globalAlpha = 0.7 + Math.sin(t * 6) * 0.25; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t * 12;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  if (k > 0) { ctx.globalAlpha = 1; ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
    ctx.strokeStyle = ev.foes ? '#ff8a5a' : '#ffe07a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // the flag climbs its pole as you capture
  const ph = 30, fy = cy - 8 - (ph - 12) * k, wv = Math.sin(t * 5);
  ctx.fillStyle = '#000'; ctx.fillRect(cx - 1, cy - ph - 1, 4, ph + 1); ctx.fillStyle = '#8a5a30'; ctx.fillRect(cx, cy - ph, 2, ph);
  ctx.fillStyle = '#ffcf3a'; ctx.fillRect(cx - 1, cy - ph - 3, 4, 3);
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(cx + 2, fy - 5); ctx.lineTo(cx + 16, fy - 2 + wv); ctx.lineTo(cx + 2, fy + 4); ctx.fill();
  ctx.fillStyle = k >= 1 ? '#8aff6a' : '#ffcf3a'; ctx.beginPath(); ctx.moveTo(cx + 2, fy - 4); ctx.lineTo(cx + 14, fy - 2 + wv); ctx.lineTo(cx + 2, fy + 3); ctx.fill();
  ctx.fillStyle = '#c01818'; ctx.fillRect(cx + 4, fy - 2, 4, 3);
}
// over everything: a beam of light on the objective for its first seconds, so you can see where it is
export function drawEventTop(G, ctx, t) {
  const ev = G.ev; if (!ev || !(ev.age < 3.5)) return;
  const tg = EVENTS[ev.type].target(G, ev); if (!tg) return;
  const z = G.world.hAt(tg[0], tg[1]) * LH, a = Math.min(1, ev.age * 3) * Math.min(1, (3.5 - ev.age) * 1.5), w = 10 + Math.sin(t * 8) * 2;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 * a;
  const g = ctx.createLinearGradient(0, tg[1] - z - 160, 0, tg[1] - z); g.addColorStop(0, 'rgba(255,120,255,0)'); g.addColorStop(1, 'rgba(255,150,255,1)');
  ctx.fillStyle = g; ctx.fillRect(tg[0] - w, tg[1] - z - 160, w * 2, 160); ctx.fillRect(tg[0] - w / 3, tg[1] - z - 160, w * 2 / 3, 160);
  ctx.globalAlpha = 0.5 * a; ctx.beginPath(); ctx.ellipse(tg[0], tg[1] - z, 16 + ev.age * 10, (16 + ev.age * 10) * 0.5, 0, 0, TAU); ctx.strokeStyle = '#ff9aff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
// the bounty's mark: a spinning gold ring on the ground and a WANTED tag that bobs over its head
export function drawBountyMark(ctx, e, y, top, t) {
  const r = e.r + 6;
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, y, r, r * 0.45, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#ff5aff'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.lineDashOffset = t * 14; ctx.beginPath(); ctx.ellipse(e.x, y, r, r * 0.45, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  const by = top - 6 + Math.sin(t * 6) * 1.5;
  ctx.fillStyle = '#000'; ctx.fillRect(e.x - 23, by - 9, 46, 11); ctx.fillStyle = '#5a0a4a'; ctx.fillRect(e.x - 22, by - 8, 44, 9);
  ctx.fillStyle = '#ffd84a'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, 'WANTED', e.x + 5, by - 1);
  ctx.font = 'bold 7px Rubik, sans-serif'; itext(ctx, '💀', e.x - 16, by + 1);
}
