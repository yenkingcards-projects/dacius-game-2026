// In-run events: every ~50s on levels with `events: true`, Hell throws a mini-objective at Dacius.
// Each event: { name, icon, start(G) -> state|null, update(G, ev, dt), target(G, ev) -> [x,y], label(ev) }.
// Set ev.done = true for success. Time running out = fail. To add one, add an entry to EVENTS.
import { rand, pick, TAU } from './util.js';
import { TS } from './world.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';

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

export const EVENTS = {
  bounty: {
    name: 'Bounty', icon: '💀', desc: 'Kill the marked demon',
    start(G) {
      const table = G.L.spawns(G.t).filter((s) => s[1] > 0 && s[0] !== 'brute'), pos = G.spawnPos(false);
      if (!pos) return null;
      const e = G.spawnEnemy(pick(table)[0], pos[0], pos[1], true);
      e.hp *= 1.6; e.maxHp = e.hp; e.bounty = true; e.ducks = 2;
      return { e, t: 35 };
    },
    update(G, ev) { if (ev.e.dead) ev.done = true; },
    target: (G, ev) => [ev.e.x, ev.e.y],
    label: (ev) => `Kill the marked demon · ${Math.ceil(ev.t)}s`,
  },
  hill: {
    name: 'King of the Hill', icon: '⛰️', desc: 'Hold the high ground',
    start(G) {
      const s = openSpot(G, 140, 480, 2) || openSpot(G, 140, 480, 1);
      if (!s) return null;
      return { x: s[0], y: s[1], lv: s[2], prog: 0, need: 9, t: 45, r: 30 };
    },
    update(G, ev, dt) {
      const p = G.p, on = Math.hypot(p.x - ev.x, p.y - ev.y) < ev.r && p.lv === ev.lv;
      ev.on = on;
      if (on) { ev.prog += dt; G.spawnAcc += dt * 1.5; if (Math.random() < 0.3) G.spark(ev.x + rand(-ev.r, ev.r), ev.y + rand(-8, 8), 1, '#ffd84a', 20, 0.6, 2, true, -60); }
      if (ev.prog >= ev.need) ev.done = true;
    },
    target: (G, ev) => [ev.x, ev.y],
    label: (ev) => `Hold the hill ${ev.prog.toFixed(1)} / ${ev.need}s ${ev.on ? '🔥' : '(climb the stairs!)'} · ${Math.ceil(ev.t)}s`,
  },
  stampede: {
    name: 'Duck Stampede', icon: '🐥', desc: 'Catch the runaway ducks',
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
    label: (ev) => `Catch the runaway ducks ${ev.caught} / ${ev.total} · ${Math.ceil(ev.t)}s`,
    end(G, ev) { for (const k of G.pickups) if (k.run) k.life = 0; if (!ev.done && ev.caught >= Math.ceil(ev.total / 2)) ev.done = true; },
  },
  rift: {
    name: 'Hell Rift', icon: '🌀', desc: 'Close the portal',
    start(G) {
      const s = openSpot(G, 160, 300); if (!s) return null;
      const e = G.spawnEnemy('imp', s[0], s[1]);
      const hp = 260 * G.hpMul() * (1 + G.levelIdx);
      Object.assign(e, { rift: true, hp, maxHp: hp, spd: 0, r: 13, hy: 14, xp: 40, dmg: 0, spawnT: 1, scale: 1 });
      return { e, t: 40 };
    },
    update(G, ev) { if (ev.e.dead) ev.done = true; },
    target: (G, ev) => [ev.e.x, ev.e.y],
    label: (ev) => `Close the Hell Rift ${Math.max(0, Math.ceil(ev.e.hp / ev.e.maxHp * 100))}% · ${Math.ceil(ev.t)}s`,
  },
};

export function updateEvents(G, dt) {
  if (!G.L.events || G.endTimer > 0) return;
  const ev = G.ev;
  if (ev) {
    const def = EVENTS[ev.type];
    ev.t -= dt;
    def.update(G, ev, dt);
    if (!ev.done && ev.t <= 0 && def.end) def.end(G, ev);
    if (ev.done) succeed(G, ev);
    else if (ev.t <= 0) { UI.toast(`❌ ${def.name} failed`); if (ev.e && !ev.e.dead && ev.e.rift) { ev.e.rift = false; ev.e.dead = true; } G.ev = null; G.evT = 40; }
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
    G.ev = Object.assign(st, { type: k }); G.lastEv = k;
    sfx.card(); UI.banner(`${EVENTS[k].icon} ${EVENTS[k].name.toUpperCase()}`, EVENTS[k].desc, 2000);
    return;
  }
}
function succeed(G, ev) {
  const def = EVENTS[ev.type], p = G.p;
  if (def.end && ev.t > 0) def.end(G, ev);
  G.eventsDone++; G.ev = null; G.evT = rand(40, 55);
  G.pickups.push({ k: 'chest', x: p.x, y: p.y, v: 1, mag: true, t: 0 });
  for (let i = 0; i < 1 + (G.levelIdx >= 2 ? 1 : 0); i++) G.pickups.push({ k: 'scale', x: p.x + rand(-20, 20), y: p.y + rand(-20, 20), v: 1, mag: true, t: 0 });
  G.dropXp(p.x, p.y, 20 + G.levelIdx * 25);
  sfx.level(); G.ring(p.x, p.y, 70, '#ffd84a');
  UI.banner(`${def.icon} ${def.name.toUpperCase()} COMPLETE`, 'Treasure chest + dragon scale', 2000, 'win');
}
