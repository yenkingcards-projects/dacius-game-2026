// The Christmas Lair (mode 'yule', the event portal): five rooms in a row, elite-four style. Each room is a hall of foes in
// waves, a gate that opens when they are beaten, and a ring with one boss. Bosses run on the Boss Arena's engine (arena.js):
// this file only adds their stats (ARENA), their own moves (EXTRA.moves), their puppets (EXTRA.art) and the rooms (ROOMS).
// Another holiday's lair: copy ROOMS + the boss entries, register a new MODES key and name it in holidays.js `mode`.
import { TAU, rand, pick, clamp, angDiff } from './util.js';
import { TS } from './world.js';
import { MODES } from './levels.js';
import { ARENA, EXTRA, hz, spot, ray, openWindow, spawnArenaBoss } from './arena.js';
import { line, crack } from './bossart.js';
import { limb, ribbon } from './rig.js';
import { R, E, P } from './sprites.js';
import { drawIcon } from './icons.js';
import { sfx } from './audio.js';
import * as UI from './ui.js';

const INK = '#1d1420', XMAS = ['#e03c32', '#5cc44c', '#ffd24c', '#5ab4ff'];

// ── the bosses (fields: see ARENA in arena.js; ai: whose footwork to use when idle) ──
Object.assign(ARENA, {
  ginger: { name: 'GENERAL GINGERSNAP', short: 'GENERAL GINGERSNAP', ai: 'knight', hp: 6500, r: 14, hy: 28, dmg: 14, spd: 54, armor: 0.25, scales: 5, mech: 'pylons', pylon: 'cane', pylons: 'three giant candy canes', col: '#c8783a', shed: ['#c8783a', '#8a4a20', '#fbf6ea'],
    tip: 'He is baked hard. Stand by a pillar and dodge his CHARGE: he crumbles when he hits it!', moves: { 1: ['charge', 'gumdrops', 'slam'], 2: ['icing', 'charge'], 3: ['icing', 'gumdrops'] }, shield: ['gumdrops', 'slam'] },
  nut: { name: 'KING CRUNCH · THE NUTCRACKER', short: 'KING CRUNCH', ai: 'knight', hp: 9200, r: 13, hy: 32, dmg: 16, spd: 50, armor: 0.22, scales: 7, mech: 'pylons', pylon: 'drum', pylons: 'three toy drums', col: '#e03c32', shed: ['#e03c32', '#2f56b4', '#ffd24c'],
    stage: 'pony', stageTip: 'Toy horses! Lure him into their lane', tip: 'He bites three times, then his JAW STICKS. Back off, then hit him while he is stuck!', moves: { 1: ['crunch', 'walnuts', 'crunch'], 2: ['spin', 'crunch'], 3: ['walnuts', 'spin'] }, shield: ['walnuts', 'spin'] },
  frost: { name: 'BIG FROST · THE ABOMINABLE SNOWBALL', short: 'BIG FROST', ai: 'knight', hp: 12500, r: 16, hy: 30, dmg: 17, spd: 40, armor: 0.2, scales: 9, mech: 'pedals', mechTip: 'Watch the bells light up, then STOMP them in the same order!', col: '#c8f0ff', shed: ['#fbf6ea', '#bcd8ec', '#3c3446'],
    tip: 'Let him ROLL into a pillar, or get out of his icy breath until he is OUT OF BREATH!', moves: { 1: ['breath', 'charge', 'icicles'], 2: ['charge', 'icicles'], 3: ['breath', 'charge'] }, shield: ['icicles'] },
  tree: { name: 'TANNENBOOM · THE LAST CHRISTMAS TREE', short: 'TANNENBOOM', ai: 'amp', hp: 16000, r: 16, hy: 36, dmg: 18, spd: 26, armor: 0.2, scales: 12, mech: 'pylons', pylon: 'gift', pylons: 'three ticking presents', col: '#5cc44c', shed: ['#2c7d3e', '#1c5430', '#e03c32'],
    stage: 'spot', stageTip: 'Spotlight! Stand in it to steal his show', tip: 'Find the GAP in the tinsel. Hide behind a pillar from the star beam, then hit it while it OVERHEATS!', moves: { 1: ['waves', 'baubles', 'beam'], 2: ['baubles', 'beam'], 3: ['notes', 'waves', 'beam'] }, shield: ['baubles'] },
  krumpus: { name: 'THE KRUMPUS · KING OF THE NAUGHTY LIST', short: 'THE KRUMPUS', ai: 'wraith', fly: 5, hp: 21000, r: 12, hy: 34, dmg: 20, spd: 95, armor: 0.2, scales: 20, mech: 'counter', col: '#ff6a5a', shed: ['#4a3440', '#8a1418', '#e8dcc0'],
    stage: 'flood', stageTip: 'Eggnog flood! Get on a saucer', floodCols: ['#fff2cc', '#f0d898', '#dcbc74'], floodTxt: 'STICKY!', crash: '😵 SUGAR CRASH', tip: 'Dash THROUGH his rush at the last moment to COUNTER. Run between his chains.', moves: { 1: ['rush', 'chains', 'gifts'], 2: ['rush', 'beans'], 3: ['chains', 'rush', 'gifts'] }, shield: ['rush'] },
});

// ── their own moves: (G, e, dt, m) with m = { once, toP, sp, dmg, done, walk, turn, d } ──
Object.assign(EXTRA.moves, {
  gumdrops(G, e, dt, m) { // sticky sweets lobbed at you, the last one huge
    const n = 4 + e.phase; m.turn(m.toP, 4);
    if (e.n < n && e.st > 0.45 + e.n * 0.2) { e.n++; const last = e.n === n, [x, y] = spot(G, G.p.x + rand(-34, 34), G.p.y + rand(-30, 30), 0, 8); hz(G, { k: 'circle', x, y, r: last ? 40 : 21, warn: last ? 1.3 : 1, act: 0.12, dmg: m.dmg * (last ? 1.2 : 0.8), lob: [e.x, e.y - 34], look: 'gum', col: XMAS[e.n % 4] }); sfx.dash(); }
    if (e.st > 0.45 + n * 0.2 + 1.3) m.done(1.2);
  },
  icing(G, e, dt, m) { // stars of icing squirted along the floor, each turned from the last
    const n = 1 + e.phase; m.turn(m.toP, 3);
    for (let k = 0; k < n; k++) if (m.once(0.1 + k * 0.7)) { const a0 = k % 2 ? m.toP + Math.PI / 6 : m.toP; for (let i = 0; i < 6; i++) { const a = a0 + (i * TAU) / 6; hz(G, { k: 'line', x: e.x, y: e.y, a, len: ray(G, e.x, e.y, a, 340), w: 20, warn: 0.95, act: 0.16, dmg: m.dmg, col: '#ff9ad0' }); } }
    if (e.st > 0.1 + n * 0.7 + 0.8) m.done(1.2);
  },
  crunch(G, e, dt, m) { // three lunging bites, then the jaw jams open
    const T = 0.85 / Math.min(1.3, m.sp), k = Math.floor(e.st / T), q = e.st - k * T;
    if (k < 3) {
      if (m.once(k * T + 0.02)) { e.ca = m.toP; e.face = e.ca; hz(G, { k: 'cone', x: e.x, y: e.y, a: e.ca, sp: 0.62, len: 92, warn: T * 0.72, act: 0.12, dmg: m.dmg * 1.15 }); }
      if (q > T * 0.72) { if (!e.bit) { e.bit = true; sfx.smash(); G.shake = Math.max(G.shake, 4); } m.walk(e.ca, 190); } else e.bit = false;
    } else if (!e.done) { e.done = true; openWindow(G, e, 3.6, 2, '🦷 JAW STUCK!'); }
  },
  walnuts(G, e, dt, m) { // cannon rows: whole walnuts down three lanes, aimed where you stand
    const n = 2 + e.phase; m.turn(m.toP, 5);
    if (e.n < n && e.st > 0.3 + e.n * 0.5) { e.n++; for (const o of [-0.3, 0, 0.3]) { const a = m.toP + o; hz(G, { k: 'line', x: e.x, y: e.y, a, len: ray(G, e.x, e.y, a, 420), w: 15, warn: 0.75, act: 0.14, dmg: m.dmg * 0.9, shot: 'nut' }); } sfx.tick(); }
    if (e.st > 0.3 + n * 0.5 + 0.9) m.done(1.3);
  },
  breath(G, e, dt, m) { // a long icy blow that turns slowly. Then he needs a moment
    if (m.once(0.01)) { e.fl = hz(G, { k: 'cone', x: e.x, y: e.y, a: e.face, sp: 0.55, len: 170, warn: 0.9, act: 2.1, dmg: m.dmg * 0.4, tick: true, follow: e, col: '#86e4ff' }); G.text(e.x, e.y - 74, 0, '#86e4ff', true, 'INHALE…'); }
    m.turn(m.toP, e.st < 0.9 ? 2 : 0.75 * m.sp); if (e.fl) e.fl.a = e.face;
    if (e.st > 0.9 && e.st < 3) for (let i = 0; i < 3; i++) { const a = e.face + rand(-0.5, 0.5), v = rand(150, 240); G.spark(e.x, e.y - 34, 1, pick(['#ffffff', '#c8f0ff', '#86e4ff']), 0, 0.6, 3, false, 0, Math.cos(a) * v, Math.sin(a) * v + 30); }
    if (e.st > 3.05) openWindow(G, e, 2.8, 1.8, '💨 OUT OF BREATH', '#86e4ff');
  },
  icicles(G, e, dt, m) { // a ring of icicles with one way out, then one on your head
    const n = e.phase; m.turn(m.toP, 4);
    for (let k = 0; k < n; k++) if (m.once(0.2 + k * 1.15)) { const gap = rand(TAU), N = 9, x0 = G.p.x, y0 = G.p.y; for (let i = 0; i < N; i++) { const a = gap + 0.45 + (i / N) * (TAU - 0.9); hz(G, { k: 'circle', x: x0 + Math.cos(a) * 52, y: y0 + Math.sin(a) * 52, r: 19, warn: 0.95, act: 0.14, dmg: m.dmg * 0.85, col: '#86e4ff', look: 'ice' }); } hz(G, { k: 'circle', x: x0, y: y0, r: 34, warn: 1.35, act: 0.14, dmg: m.dmg, col: '#86e4ff', look: 'ice' }); sfx.tick(); }
    if (e.st > 0.2 + n * 1.15 + 0.6) m.done(1.2);
  },
  baubles(G, e, dt, m) { // shakes its branches: ornaments all over the ring
    const n = 8 + e.phase * 3;
    if (e.n < n && e.st > 0.35 + e.n * 0.11) { e.n++; const near = e.n % 3 === 0, [x, y] = near ? spot(G, G.p.x, G.p.y, 0, 20) : spot(G, G.p.x, G.p.y, 40, 170); hz(G, { k: 'circle', x, y, r: 24, warn: 1.1, act: 0.12, dmg: m.dmg * 0.85, lob: [e.x + rand(-16, 16), e.y - 50], look: 'bauble', col: XMAS[e.n % 4] }); if (e.n % 3 === 1) sfx.card(); }
    if (e.st > 0.35 + n * 0.11 + 1.3) m.done(1.3);
  },
  gifts(G, e, dt, m) { // a chain of presents marches toward you, ticking
    const n = 5 + e.phase;
    if (m.once(0.02)) { e.gx = e.x; e.gy = e.y; e.ga = m.toP; sfx.roar(); }
    if (e.n < n && e.st > 0.3 + e.n * 0.2) { e.n++; const a = Math.atan2(G.p.y - e.gy, G.p.x - e.gx); e.ga += clamp(angDiff(a, e.ga), -0.7, 0.7); for (let s = 34; s > 0; s -= 4) if (ray(G, e.gx, e.gy, e.ga, 4) >= 4) { e.gx += Math.cos(e.ga) * 4; e.gy += Math.sin(e.ga) * 4; } for (const o of e.phase > 1 ? [-40, 0, 40] : [0]) { const x = e.gx - Math.sin(e.ga) * o, y = e.gy + Math.cos(e.ga) * o; hz(G, { k: 'circle', x, y, r: 23, warn: 1, act: 0.14, dmg: m.dmg * 0.9, look: 'gift' }); } sfx.tick(); }
    if (e.st > 0.3 + n * 0.2 + 1.1) m.done(1.1);
  },
  chains(G, e, dt, m) { // chains snap across the whole ring, through where you stand
    const n = 2 + e.phase;
    if (e.n < n && e.st > 0.25 + e.n * 0.45) { e.n++; const a = rand(TAU), b = ray(G, G.p.x, G.p.y, a + Math.PI, 400), x = G.p.x - Math.cos(a) * b, y = G.p.y - Math.sin(a) * b; hz(G, { k: 'line', x, y, a, len: b + ray(G, G.p.x, G.p.y, a, 400), w: 18, warn: 0.9, act: 0.2, dmg: m.dmg * 0.95, look: 'chain' }); sfx.whoosh(); }
    if (e.st > 0.25 + n * 0.45 + 1) m.done(1);
  },
});
// What flies in on a lobbed hazard, or stands on it while it warns (arena.js calls this for any `look` it does not know)
EXTRA.look = (G, ctx, h, k, x, y, t) => {
  if (h.look === 'gum') { P(ctx, [x - 7, y + 5, x - 5, y - 5, x, y - 8, x + 5, y - 5, x + 7, y + 5], INK); P(ctx, [x - 6, y + 4, x - 4, y - 4, x, y - 7, x + 4, y - 4, x + 6, y + 4], h.col); R(ctx, x - 2, y - 5, 2, 1, '#fff'); }
  else if (h.look === 'bauble') { E(ctx, x, y, 6, 6, INK); E(ctx, x, y, 5, 5, h.col); R(ctx, x - 5, y - 1, 10, 2, '#fff6c0'); R(ctx, x - 3, y - 4, 2, 2, '#fff'); R(ctx, x - 1, y - 8, 3, 2, '#ffd24c'); }
  else if (h.look === 'ice') { const yy = h.y - (1 - k) ** 2 * 170; P(ctx, [h.x - 7, yy - 26, h.x + 7, yy - 26, h.x, yy + 2], INK); P(ctx, [h.x - 5, yy - 25, h.x + 5, yy - 25, h.x, yy], '#86e4ff'); P(ctx, [h.x - 5, yy - 25, h.x - 1, yy - 25, h.x, yy - 2], '#ffffff'); }
  else if (h.look === 'gift') drawIcon(ctx, '🎁', h.x + (k > 0.6 ? Math.sin(t * 50) * 1.5 : 0), h.y + 5, 18);
  else if (h.look === 'chain') { const ca = Math.cos(h.a), sa = Math.sin(h.a); ctx.globalAlpha = 0.4 + k * 0.6; for (let d = 0; d < h.len * Math.min(1, k * 1.6); d += 11) { E(ctx, h.x + ca * d, h.y + sa * d, 5, 4, INK); E(ctx, h.x + ca * d, h.y + sa * d, 3.6, 2.6, (d / 11) % 2 < 1 ? '#aeb4c4' : '#7c8294'); } ctx.globalAlpha = 1; }
};
EXTRA.pylon = (ctx, e, x, y, t) => {
  const f = e.flash > 0;
  if (e.pylon === 'cane') { for (let k = 0; k < 7; k++) R(ctx, x - 4, y - 4 - k * 4, 7, 4, f ? '#fff' : k % 2 ? '#e03c32' : '#fbf6ea'); ctx.lineWidth = 7; ctx.strokeStyle = f ? '#fff' : '#e03c32'; ctx.beginPath(); ctx.arc(x + 5, y - 29, 6, Math.PI, TAU + 0.6); ctx.stroke(); E(ctx, x, y, 11, 4, '#e8f4ff'); }
  else if (e.pylon === 'drum') { R(ctx, x - 11, y - 18, 22, 18, f ? '#fff' : '#2f56b4'); E(ctx, x, y, 11, 4, '#ffd24c'); for (let k = -2; k < 3; k++) line(ctx, [x + k * 5 - 2, y - 17, x + k * 5 + 2, y], 1, '#fff2b8'); E(ctx, x, y - 18, 11, 4, '#ffd24c'); E(ctx, x, y - 18, 9, 3, '#fbf6ea'); }
  else { const s = Math.sin(t * 20) * 0.8; R(ctx, x - 11 + s, y - 19, 22, 19, INK); R(ctx, x - 10 + s, y - 18, 20, 17, f ? '#fff' : '#e03c32'); R(ctx, x - 12 + s, y - 22, 24, 6, f ? '#fff' : '#ff6a5a'); R(ctx, x - 2 + s, y - 22, 4, 21, '#ffd24c'); E(ctx, x - 4 + s, y - 25, 4, 3, '#ffd24c'); E(ctx, x + 4 + s, y - 25, 4, 3, '#ffd24c'); }
};

// ── the puppets (p, g, t, e, f): see bossart.js. Each phase breaks something off ──
Object.assign(EXTRA.top, { ginger: 78, nut: 88, frost: 82, tree: 96, krumpus: 90 });
const candy = (g, x0, y0, x1, y1, w = 5) => { const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4)); line(g, [x0, y0, x1, y1], w + 2, INK); for (let i = 0; i < n; i++) line(g, [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (i + 1) / n], w, i % 2 ? '#e03c32' : '#fbf6ea'); };
const states = (e) => { const S = e.state; return { S, diz: S === 'dizzy', wind: S === 'charge' && !!e.tele, run: S === 'charge' && !!e.lt, air: S === 'slam' && e.z > 2, stuck: S === 'slam' && e.done, cast: ['gumdrops', 'icing', 'walnuts', 'icicles', 'baubles', 'gifts', 'chains'].includes(S) }; };
Object.assign(EXTRA.art, {
  ginger(p, g, t, e, f) {
    const q = states(e), C = '#c8783a', H = '#e0985a', D = '#8a4a20', W = '#fbf6ea';
    const lean = p.spring('lean', q.run ? 0.35 : q.wind ? -0.25 : q.diz ? Math.sin(t * 4) * 0.14 + 0.15 : clamp(p.vx * f * 0.003, -0.15, 0.2), 110, 9), hip = p.spring('hip', q.diz ? -16 : q.stuck ? -15 : -20, 140, 10) + Math.sin(t * 2.6) * 0.8;
    const feet = q.air ? [[-9 * f, -6, 0], [10 * f, -9, 0]] : p.feet([[-11 * f, 0], [11 * f, 0]], q.run ? 18 : 12, 8, q.run ? 15 : 8);
    g.save(); g.scale(f, 1);
    for (const i of [0, 1]) { const [x, y, l] = feet[i], X = x * f, Y = y - l; line(g, [i ? 7 : -7, hip, X, Y - 6], 15, INK); line(g, [i ? 7 : -7, hip, X, Y - 6], 12, i ? C : D); E(g, X, Y - 5, 8, 6, i ? C : D); line(g, [X - 6, Y - 8, X - 2, Y - 6, X + 2, Y - 8, X + 6, Y - 6], 2, W); }
    g.save(); g.translate(0, hip); g.rotate(lean);
    const arm = (s, ax, ay) => { const x = p.spring('ax' + s, ax, 130, 9), y = p.spring('ay' + s, ay, 130, 9); line(g, [s * 11, -22, x, y], 13, INK); line(g, [s * 11, -22, x, y], 10, s > 0 ? C : D); E(g, x, y, 6.4, 6, s > 0 ? H : C); line(g, [x - 4, y - 4, x, y - 2, x + 4, y - 4], 2, W); return [x, y]; };
    const up = q.cast || q.wind || q.air; arm(-1, up ? -24 : q.diz ? -20 : -23, up ? -38 + Math.sin(t * 12) * 3 : q.diz ? -4 : -14);
    E(g, 0, -15, 17, 19, INK); E(g, 0, -15, 15.5, 17.5, C); E(g, -4, -20, 8, 9, H); E(g, 5, -8, 9, 8, '#b86a30');
    for (let i = 0; i < 3; i++) { const c = XMAS[i]; E(g, 1, -24 + i * 8, 3.4, 3, INK); E(g, 1, -24 + i * 8, 2.6, 2.2, c); R(g, 0, -25 + i * 8, 1, 1, '#fff'); }
    if (e.phase > 1) crack(g, t, [-12, -22, -7, -17, -10, -11, -5, -6], '#ffcf8a'); if (e.phase > 2) crack(g, t, [12, -20, 7, -15, 9, -8], '#ffcf8a');
    const [hx, hy] = arm(1, q.run ? 26 : up ? 22 : q.diz ? 20 : 23, q.run ? -24 : up ? -42 : q.diz ? -3 : -18), sa = p.spring('sa', q.run ? 0.1 : up ? -0.4 : q.diz ? 1 : -0.2, 100, 8);
    g.save(); g.translate(hx, hy); g.rotate(sa); candy(g, 0, 16, 0, -30, 5); g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.arc(6, -30, 6, Math.PI, TAU + 0.7); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#e03c32'; g.stroke(); g.restore();
    const ht = p.spring('head', -lean * 0.4 + (q.diz ? Math.sin(t * 5) * 0.2 : 0), 70, 5); g.translate(0, -31); g.rotate(ht);
    E(g, 0, -12, 18, 16, INK); E(g, 0, -12, 16.5, 14.5, C); E(g, -5, -16, 9, 7, H); g.save(); if (e.phase > 1) { g.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[-15, -22], [-10, -26], [-18, -16]]) E(g, x, y, 5, 5, '#000'); } g.restore();
    g.lineWidth = 2; g.strokeStyle = W; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = 0.3 + i / 10 * 2.5; g.lineTo(Math.cos(a) * 14, -12 + Math.sin(a) * 12 + (i % 2) * 2); } g.stroke();
    const mad = q.diz ? 0 : 3; for (const x of [-2, 8]) { E(g, x, -14, 3.6, 4, W); if (q.diz) { line(g, [x - 2, -16, x + 2, -12], 1.4, INK); line(g, [x + 2, -16, x - 2, -12], 1.4, INK); } else R(g, x, -15, 2, 3, INK); } line(g, [-7, -21, 1, -21 + mad], 2.4, D); line(g, [12, -21, 5, -21 + mad], 2.4, D);
    if (q.wind || q.run || q.cast) { E(g, 3, -5, 6, 3.6, '#4a1a10'); R(g, -2, -8, 10, 1.6, W); } else line(g, [-3, -5, 1, -7, 5, -7, 9, -5], 2, '#6a2a14');
    if (e.phase < 3) { P(g, [-18, -24, -12, -33, 0, -39, 12, -33, 19, -24, 0, -28], INK); P(g, [-15, -25, -10, -32, 0, -37, 10, -32, 16, -25, 0, -29], '#4a2614'); line(g, [-14, -26, 0, -30, 15, -26], 1.6, '#ffd24c'); E(g, 0, -32, 3, 3, '#e03c32'); } // general's hat
    g.restore(); g.restore();
    return { sx: q.stuck ? 1.08 : 1, sy: q.air ? 1.06 : q.stuck ? 0.94 : 1 };
  },
  nut(p, g, t, e, f) {
    const q = states(e), S = q.S, bite = S === 'crunch' && !e.done, spin = S === 'spin' && e.st > 0.75, k = bite ? (e.st % 0.8) / 0.8 : 0;
    const lean = p.spring('lean', bite ? (k > 0.65 ? 0.4 : -0.12) : q.diz ? 0.2 : clamp(p.vx * f * 0.002, -0.1, 0.14), 160, 10), hip = -27 + Math.sin(t * 2) * 0.6, feet = p.feet([[-6 * f, 0], [7 * f, 0]], 11, 6, 9);
    g.save(); g.scale(spin ? Math.cos(t * 20) * f || 0.05 : f, 1);
    for (const i of [0, 1]) { const [x, y, l] = feet[i], X = x * f, Y = y - l; line(g, [i ? 5 : -5, hip, X, Y - 3], 9, INK); line(g, [i ? 5 : -5, hip, X, Y - 10], 6.5, i ? '#fbf6ea' : '#d0c8c0'); R(g, X - 5, Y - 14, 10, 14, INK); R(g, X - 4, Y - 13, 8, 12, '#2a2432'); R(g, X - 4, Y - 3, 11, 3, INK); R(g, X - 4, Y - 13, 8, 2, '#ffd24c'); }
    g.save(); g.translate(0, hip); g.rotate(lean);
    const arm = (s, x, y) => limb(g, s * 12, -24, p.spring('nx' + s, x, 140, 9), p.spring('ny' + s, y, 140, 9), 11, 11, s * 0.8, 7, s > 0 ? '#c42a2a' : '#8a1418', s > 0 ? '#e03c32' : '#a82024', '#ffd24c');
    arm(-1, spin ? -26 : -18, spin ? -26 : -6);
    P(g, [-14, -31, 14, -31, 12, 4, -12, 4], INK); P(g, [-13, -30, 13, -30, 11, 3, -11, 3], '#e03c32'); P(g, [4, -30, 13, -30, 11, 3, 5, 3], '#a82024'); R(g, -12, -5, 24, 4, '#2a2432'); R(g, -3, -6, 6, 6, '#ffd24c');
    for (let i = 0; i < 3; i++) { R(g, -8, -27 + i * 7, 16, 2, '#ffd24c'); E(g, -8, -26 + i * 7, 2, 2, '#fff2b8'); E(g, 8, -26 + i * 7, 2, 2, '#cf9022'); }
    for (const s of [-1, 1]) { if (s < 0 && e.phase > 1) { crack(g, t, [-12, -29, -8, -24, -11, -18]); continue; } E(g, s * 14, -29, 6, 4, INK); E(g, s * 14, -29, 5, 3, '#ffd24c'); for (let i = -2; i < 3; i++) R(g, s * 14 + i * 2, -27, 1, 4, '#cf9022'); }
    const [ax, ay] = arm(1, spin ? 26 : q.cast ? 24 : 19, spin ? -26 : q.cast ? -34 : -10); g.save(); g.translate(ax, ay); g.rotate(q.cast ? 0.5 : 0.1); R(g, -2, -26, 4, 40, INK); R(g, -1, -25, 2, 38, '#ffd24c'); E(g, 0, -29, 5.6, 5.6, INK); E(g, 0, -29, 4.4, 4.4, '#a8703c'); line(g, [0, -33, 0, -25], 1, '#6a3a20'); g.restore();
    // the head: a block with a lever jaw
    const jaw = p.spring('jaw', q.diz ? 13 : bite ? (k < 0.65 ? 12 : 0) : q.cast ? 7 : 1, 260, 14); g.translate(0, -31); g.rotate(p.spring('head', q.diz ? Math.sin(t * 4) * 0.1 : -lean * 0.4, 90, 7));
    R(g, -10, -7 + jaw, 21, 10, INK); R(g, -9, -7 + jaw, 19, 9, '#e8b88a'); P(g, [-9, -1 + jaw, 10, -1 + jaw, 7, 14 + jaw, 0, 18 + jaw, -7, 14 + jaw], '#fbf6ea'); P(g, [3, -1 + jaw, 10, -1 + jaw, 7, 14 + jaw, 2, 16 + jaw], '#d8d0cc');
    if (jaw > 2) { R(g, -8, -8, 17, jaw + 1, '#3a0a10'); } for (let i = 0; i < 5; i++) { R(g, -7 + i * 3.4, -8, 2.8, 4, '#ffffff'); R(g, -7 + i * 3.4, -8 + jaw, 2.8, 3, '#f0e8dc'); }
    R(g, -11, -25, 23, 18, INK); R(g, -10, -24, 21, 16, '#f3c596'); R(g, 6, -24, 5, 16, '#d89a68'); P(g, [-10, -10, 1, -13, 12, -10, 10, -7, 1, -10, -8, -7], '#fbf6ea'); E(g, -5, -13, 2.4, 1.6, '#ff8a7a'); E(g, 9, -13, 2.4, 1.6, '#ff8a7a');
    for (const x of [-4, 6]) { E(g, x, -18, 3, 3, '#fff'); if (q.diz) line(g, [x - 2, -20, x + 2, -16], 1.4, INK); else R(g, x, -19, 2, 3, '#1c5a9a'); } line(g, [-8, -23, -1, q.diz ? -23 : -20.6], 2.2, INK); line(g, [11, -23, 4, q.diz ? -23 : -20.6], 2.2, INK); E(g, 2, -14, 2, 2.4, '#e0a070');
    if (e.phase < 3) { R(g, -12, -30, 25, 6, INK); R(g, -11, -29, 23, 4, '#ffd24c'); for (let i = 0; i < 4; i++) { P(g, [-11 + i * 6, -29, -8 + i * 6, -39, -5 + i * 6, -29], '#ffd24c'); E(g, -8 + i * 6, -39, 1.6, 1.6, i % 2 ? '#e03c32' : '#5ab4ff'); } E(g, 1, -32, 8, 4, '#a82024'); } else { for (let i = 0; i < 5; i++) line(g, [-9 + i * 4.6, -24, -11 + i * 5.4, -31], 2.4, '#fbf6ea'); }
    g.restore(); g.restore(); return {};
  },
  frost(p, g, t, e, f) {
    const q = states(e), S = q.S, W = '#fbf6ea', B = '#bcd8ec', D = '#8ab0d0';
    if (q.run) { const a = t * 12; E(g, 0, -24, 26, 26, INK); E(g, 0, -24, 24.5, 24.5, W); E(g, 5 * f, -19, 18, 18, B); for (let i = 0; i < 5; i++) { const b = a * f + i * 1.26; R(g, Math.cos(b) * 15 - 2, -24 + Math.sin(b) * 15, 5, 3, D); } E(g, Math.cos(a * f) * 14, -24 + Math.sin(a * f) * 14, 3, 3, INK); E(g, Math.cos(a * f + 0.5) * 14, -24 + Math.sin(a * f + 0.5) * 14, 3, 3, INK); P(g, [Math.cos(a * f + 0.25) * 12, -24 + Math.sin(a * f + 0.25) * 12, Math.cos(a * f + 0.35) * 26, -24 + Math.sin(a * f + 0.35) * 26, Math.cos(a * f + 0.5) * 11, -24 + Math.sin(a * f + 0.5) * 11], '#f5852a'); return {}; }
    const blow = S === 'breath', inh = blow && e.st < 0.9, out = blow && !inh, sq = p.spring('sq', q.wind ? 0.8 : inh ? 1.14 : out ? 0.94 : q.diz ? 0.88 : 1, 120, 8), lean = p.spring('lean', q.wind ? -0.2 : out ? 0.2 : q.diz ? Math.sin(t * 3) * 0.12 : clamp(p.vx * f * 0.003, -0.12, 0.12), 90, 8), bob = Math.abs(Math.sin(t * 4)) * (Math.abs(p.vx) > 8 ? 3 : 0.6);
    g.save(); g.scale(f, 1); g.translate(0, -bob);
    E(g, 0, -15, 25, 17 * sq, INK); E(g, 0, -15, 23.5, 15.6 * sq, W); E(g, 6, -10, 17, 10 * sq, B);
    g.translate(0, -26 * sq); g.rotate(lean);
    const arm = (s, x, y) => { const X = p.spring('fx' + s, x, 120, 8), Y = p.spring('fy' + s, y, 120, 8); line(g, [s * 13, -12, X, Y], 5, INK); line(g, [s * 13, -12, X, Y], 3, '#7a4a28'); for (const a of [-0.7, 0, 0.7]) line(g, [X, Y, X + Math.cos(a + (s < 0 ? Math.PI : 0) - 0.6 * s) * 8, Y + Math.sin(a - 0.6) * 8], 2.4, '#7a4a28'); };
    const up = q.cast || q.wind; if (e.phase < 3) arm(-1, up ? -30 : -31, up ? -34 : q.diz ? 4 : -14);
    E(g, 0, -10, 17.5, 14.5, INK); E(g, 0, -10, 16, 13, W); E(g, 4, -6, 11, 9, B); for (let i = 0; i < 3; i++) E(g, 3, -16 + i * 7, 2.2, 2.2, INK);
    if (e.phase > 1) { crack(g, t, [-12, -14, -7, -9, -10, -3], '#86e4ff'); } arm(1, up ? 30 : 31, up ? -36 : out ? -22 : q.diz ? 5 : -10);
    g.translate(1, -23); g.rotate(p.spring('head', q.diz ? Math.sin(t * 5) * 0.2 : -lean * 0.4, 70, 5));
    R(g, -12, -1, 25, 6, INK); R(g, -11, 0, 23, 4, '#e03c32'); const sc = p.chain('scarf', -9, -46 * sq, 5, 4, { wind: -10 }); if (sc) { P(g, [-11, 2, -6, 2, -9, 17 + Math.sin(t * 5) * 2, -15, 16], '#a82024'); }
    E(g, 0, -9, 13.5, 12, INK); E(g, 0, -9, 12, 10.6, W); E(g, 4, -6, 8, 7, B);
    for (const x of [-2, 7]) { if (q.diz) { line(g, [x - 2, -14, x + 2, -10], 1.8, INK); line(g, [x + 2, -14, x - 2, -10], 1.8, INK); } else { E(g, x, -12, 2.8, 2.8, INK); R(g, x, -13, 1, 1, '#86e4ff'); } } if (!q.diz) { line(g, [-7, -18, 1, -15.5], 2.2, INK); line(g, [12, -18, 5, -15.5], 2.2, INK); }
    P(g, [2, -9.5, 19, -6.5, 2, -5], INK); P(g, [3, -8.6, 16, -6.5, 3, -5.6], '#f5852a');
    if (out) { E(g, 6, -1.5, 4, 3.4, '#24406a'); } else if (inh) { E(g, 6, -1.5, 2, 2, '#24406a'); E(g, 9, -3, 4, 4, W); } else for (let i = 0; i < 4; i++) R(g, 0 + i * 3, -2 + (i % 3 ? -1 : 0), 2, 2, INK);
    if (e.phase < 2) { R(g, -14, -21, 28, 4, INK); R(g, -9, -37, 18, 17, INK); R(g, -8, -36, 5, 15, '#4a4258'); R(g, -9, -25, 18, 4, '#e03c32'); R(g, 3, -27, 4, 3, '#5cc44c'); } else if (e.phase < 3) { g.save(); g.rotate(-0.25); R(g, -14, -21, 28, 4, INK); R(g, -9, -32, 18, 12, INK); P(g, [-9, -32, -4, -28, 1, -33, 5, -28, 9, -32, 9, -36, -9, -36], 'rgba(0,0,0,0)'); R(g, -9, -25, 18, 4, '#e03c32'); g.restore(); } else for (let i = 0; i < 4; i++) P(g, [-9 + i * 5, -18, -6 + i * 5, -27 - (i % 2) * 4, -4 + i * 5, -18], '#86e4ff');
    g.restore(); return { sx: 2 - sq > 1 ? 1 + (1 - sq) * 0.3 : 1, sy: 1 };
  },
  tree(p, g, t, e, f) {
    const q = states(e), S = q.S, beam = S === 'beam', hot = e.guard === 'open', sh = q.cast ? Math.sin(t * 34) * 2 : 0, lean = p.spring('lean', q.diz ? Math.sin(t * 3) * 0.1 : beam ? -0.06 : clamp(p.vx * 0.002, -0.08, 0.08), 70, 5), by = Math.sin(t * 2) * 0.8;
    for (let i = 0; i < 5; i++) { const a = -20 + i * 10, l = Math.max(0, Math.sin(t * 5 + i * 2)) * (Math.abs(p.vx) > 6 ? 4 : 0); line(g, [a * 0.3, -12, a, -2 - l, a * 1.25, 0 - l], 6, INK); line(g, [a * 0.3, -12, a, -2 - l, a * 1.25, 0 - l], 3.6, '#8a5a32'); }
    R(g, -8, -22, 16, 16, INK); R(g, -7, -21, 14, 14, '#6a4020'); R(g, -7, -21, 4, 14, '#8a5a32');
    g.save(); g.translate(sh, -16 + by); g.rotate(lean);
    const arm = (s) => { const x = p.spring('tx' + s, q.cast ? s * 34 : beam ? s * 30 : s * 33, 90, 7), y = p.spring('ty' + s, q.cast ? -44 + Math.sin(t * 18 + s) * 5 : q.diz ? 0 : -20, 90, 7); line(g, [s * 16, -20, x, y], 9, INK); line(g, [s * 16, -20, x, y], 6, '#2c7d3e'); for (let i = 0; i < 4; i++) { const a = -1.4 + i * 0.9; line(g, [x, y, x + Math.cos(a) * 8 * s, y + Math.sin(a) * 8], 3, i % 2 ? '#3fa457' : '#2c7d3e'); } };
    arm(-1); arm(1);
    const tier = (y, w, h, i) => { const o = p.spring('tr' + i, -p.vx * 0.02 * i, 60, 5), z = []; for (let k = 0; k <= 6; k++) z.push(-w + (k * w) / 3 + o, y + (k % 2 ? 5 : 0)); P(g, [o * 1.5, y - h - 3, w + 4 + o, y + 2, ...[].concat(...Array.from({ length: 7 }, (_, k) => [w - (k * w) / 3 + o, y + (k % 2 ? 7 : 2)])), -w - 4 + o, y + 2], INK); P(g, [o * 1.5, y - h, ...z], '#2c7d3e'); P(g, [o * 1.5, y - h, -w + o, y, -w * 0.3 + o, y + 4], '#3fa457'); P(g, [o * 1.5, y - h, w + o, y, w * 0.45 + o, y + 3], '#1c5430'); for (let k = 0; k < 4; k++) E(g, -w * 0.7 + k * w * 0.42 + o, y - 2, 4, 1.6, '#ffffffcc'); return o; };
    tier(0, 30, 32, 1); tier(-18, 25, 28, 2); tier(-36, 18, 24, 3);
    for (let i = 0; i < 13; i++) { const r = i % 3, y = -2 - r * 18 - (i % 2) * 5, w = [24, 18, 11][r], x = Math.sin(i * 2.4) * w; if (e.phase > 1 && i % 4 === 0) continue; if (e.phase > 2 && i % 4 === 1) continue; const on = Math.sin(t * (hot ? 14 : 5) + i * 1.9) > -0.2; E(g, x, y, 2.6, 2.6, INK); E(g, x, y, 1.9, 1.9, on ? XMAS[i % 4] : '#4a3a3a'); }
    // the face
    const dx = clamp(Math.cos(e.face) * 4, -4, 4); for (const s of [-1, 1]) { P(g, [dx + s * 3, -24, dx + s * 13, -28, dx + s * 11, -19, dx + s * 4, -19], INK); if (q.diz) R(g, dx + s * 8 - 3, -24, 6, 2, '#ffd24c'); else { P(g, [dx + s * 4, -23, dx + s * 11, -26, dx + s * 10, -20, dx + s * 5, -20], '#ffe07a'); R(g, dx + s * 7 - 1, -24, 2, 4, '#a82024'); } }
    const mo = p.spring('mo', q.cast || beam ? 8 : q.diz ? 5 : 3, 140, 10); P(g, [dx - 13, -14, dx - 6, -12, dx, -14, dx + 6, -12, dx + 13, -14, dx + 8, -11 + mo, dx, -9 + mo, dx - 8, -11 + mo], INK); for (let i = 0; i < 5; i++) P(g, [dx - 9 + i * 4, -13, dx - 6 + i * 4, -13, dx - 7.5 + i * 4, -10], '#fbf6ea');
    if (e.phase > 1) crack(g, t, [-18, -8, -12, -5, -14, 0]); if (e.phase > 2) crack(g, t, [16, -30, 11, -34, 13, -40]);
    const k = beam ? 1.5 + Math.sin(t * 30) * 0.15 : 1.1 + Math.sin(t * 3) * 0.06, sx = p.spring('star', -p.vx * 0.05, 60, 4), star = (r, c) => { const z = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5 + sx * 0.02, rr = i % 2 ? r * 0.45 : r; z.push(sx + Math.cos(a) * rr, -66 + Math.sin(a) * rr); } P(g, z, c); }; star(11 * k, INK); star(9 * k, beam ? '#ffffff' : hot ? '#ff8a5a' : '#ffd24c'); star(4.5 * k, '#fff6c0');
    g.restore(); return {};
  },
  krumpus(p, g, t, e, f) {
    const q = states(e), S = q.S, rush = S === 'rush' && !!e.lt, wind = S === 'rush' && !!e.tele, F = '#4a3440', H = '#6a4c5c', D = '#2e1e2a';
    const lean = p.spring('lean', rush ? 0.75 : wind ? -0.35 : q.diz ? Math.sin(t * 3) * 0.15 + 0.2 : clamp(p.vx * f * 0.003, -0.2, 0.3), 120, 9);
    g.save(); g.scale(f, 1);
    const tail = p.chain('cloak', -6 * f, -30, 7, 5, { wind: -f * 14, flut: 3 }).map((z) => ({ x: z.x * f, y: z.y })); ribbon(g, tail, 14, 24, INK); ribbon(g, tail, 12, 21, '#8a1418'); ribbon(g, tail.map((z) => ({ x: z.x - 3, y: z.y })), 4, 8, '#c42a2a');
    const ft = Math.sin(t * 5) * 2; for (const s of [-1, 1]) { line(g, [s * 6, -22, s * 9 - 3, -11 + ft * s, s * 7, -2], 8, INK); line(g, [s * 6, -22, s * 9 - 3, -11 + ft * s, s * 7, -3], 5.6, s > 0 ? F : D); P(g, [s * 7 - 4, -5, s * 7 + 5, -5, s * 7 + 6, 0, s * 7 - 5, 0], '#c8b088'); }
    g.translate(0, -22); g.rotate(lean);
    if (e.phase < 3) { E(g, -15, -20, 13, 16, INK); E(g, -15, -20, 11.6, 14.6, '#7a5a3a'); E(g, -18, -25, 6, 7, '#a07a4e'); R(g, -22, -18, 6, 6, '#5a4028'); line(g, [-9, -33, 8, -10], 2.6, '#5a4028'); } // the naughty sack
    const arm = (s, x, y) => { const [X, Y] = limb(g, s * 9, -24, p.spring('kx' + s, x, 150, 10), p.spring('ky' + s, y, 150, 10), 13, 13, s * 0.9, 6.4, s > 0 ? F : D, s > 0 ? H : F, H); for (const a of [-0.5, 0.1, 0.7]) line(g, [X, Y, X + Math.cos(a) * 7, Y + Math.sin(a) * 7], 2, '#e8dcc0'); return [X, Y]; };
    const up = q.cast || S === 'beans'; arm(-1, rush ? -18 : up ? -22 : -14, rush ? -22 : up ? -46 : -4);
    E(g, 0, -16, 13.5, 17.5, INK); E(g, 0, -16, 12, 16, F); E(g, -3, -21, 7, 9, H); P(g, [-11, -28, 11, -28, 13, -6, 5, -2, 0, -8, -6, -1, -13, -7], '#a82024'); P(g, [2, -28, 11, -28, 13, -6, 5, -2], '#7a1418'); for (let i = 0; i < 5; i++) E(g, -10 + i * 5, -28, 3.6, 3, '#e8dcd0'); R(g, -12, -9, 25, 3, INK); R(g, -2, -11, 6, 6, '#ffd24c');
    const [ax, ay] = arm(1, rush ? 28 : wind ? -6 : up ? 24 : 18, rush ? -18 : wind ? -34 : up ? -46 : -4); const ch = p.chain('ch', (ax + 0) * f, ay - 22, 6, 4, { grav: 220 }); ch.forEach((z, i) => { E(g, z.x * f, z.y + 22, 3.2, 2.6, INK); E(g, z.x * f, z.y + 22, 2, 1.6, i % 2 ? '#aeb4c4' : '#7c8294'); }); { const z = ch[ch.length - 1]; E(g, z.x * f, z.y + 26, 4.6, 4.6, INK); E(g, z.x * f, z.y + 26, 3.4, 3.4, '#ffd24c'); }
    g.translate(3, -34); g.rotate(p.spring('head', q.diz ? Math.sin(t * 5) * 0.2 : -lean * 0.6, 80, 6));
    for (const s of [-1, 1]) { const br = s < 0 && e.phase > 1; g.lineCap = 'round'; const pts = br ? [s * 6, -16, s * 12, -22] : [s * 6, -16, s * 14, -23, s * 16, -33, s * 10, -40]; line(g, pts, 8, INK); line(g, pts, 5.6, '#c8b088'); if (!br) { line(g, [s * 14, -23, s * 16, -33], 2, '#8a7452'); line(g, [s * 16, -33, s * 10, -40], 3, '#f0e4c4'); } g.lineCap = 'butt'; P(g, [s * 10, -10, s * 20, -14, s * 11, -5], INK); P(g, [s * 10, -9.4, s * 17, -12.6, s * 10, -6], H); }
    E(g, 0, -9, 12.5, 12, INK); E(g, 0, -9, 11, 10.6, F); E(g, -3, -14, 7, 5, H); E(g, 6, -4, 8, 6, INK); E(g, 6, -4, 6.8, 4.8, '#7a5a68'); E(g, 11, -6, 2.6, 2, '#1d1014');
    const eye = q.diz ? '#ffe07a' : wind || rush ? '#ffffff' : '#ffcf3a'; for (const x of [-1, 7]) { E(g, x, -12, 3, q.diz ? 1.2 : 2.8, eye); if (!q.diz) R(g, x, -13, 1.6, 3, '#a01418'); } line(g, [-5, -17, 2, -14.5], 2.4, INK); line(g, [12, -17, 5, -14.5], 2.4, INK);
    R(g, 2, -1.4, 10, 1.6, INK); P(g, [3, -1, 5, -1, 4, 2.4], '#fff'); P(g, [9, -1, 11, -1, 10, 2.4], '#fff'); const tl = p.spring('tl', q.diz || rush ? 17 : 10, 70, 5); line(g, [7, 0, 9 + Math.sin(t * 6) * 2, tl * 0.6, 8 + Math.sin(t * 6 - 1) * 4, tl], 4.4, INK); line(g, [7, 0, 9 + Math.sin(t * 6) * 2, tl * 0.6, 8 + Math.sin(t * 6 - 1) * 4, tl], 2.8, '#ff6a8a'); // that tongue
    P(g, [0, 0, 5, 2, 1, 12, -4, 3], '#2e1e2a');
    g.restore(); return rush ? { alpha: 0.92 } : {};
  },
});

// ── the rooms ──
// waves: each a list of [foe, count, elite?]. say: who talks before the room. carpet: colour of the runner.
const look = (floor, brick, rock, bg, ring, carpet) => ({ floor, brick, rock, bg, ring, paint: (c, W) => paint(c, W, carpet) });
const ROOMS = [
  { name: 'The Cookie Barracks', arena: 'ginger', hpm: 1.2, waves: [[['xelf', 12]], [['xelf', 10], ['xginger', 6]], [['xginger', 11], ['xginger', 1, 1]]],
    look: look(['#7a5238', '#84593e', '#6a4630'], ['#e8b070', '#b87840', '#5a3018'], ['#8a5a3a', '#5a3826', '#2a1810'], '#140a06', '#fbf6ea66', '#e03c32') },
  { name: 'The Toy Throne', arena: 'nut', hpm: 1.7, waves: [[['xginger', 12]], [['xelf', 16], ['xbear', 1]], [['xginger', 12], ['xbear', 2]]],
    look: look(['#3a4468', '#424d74', '#30395a'], ['#d04a4a', '#8a2430', '#3a0e16'], ['#4a5688', '#2c3558', '#141a30'], '#080a16', '#ffd24c66', '#2c9a4a'),
    say: [['queen', 'One wing down! Next door lives a king made of wood. Mind his teeth.'], ['princess', 'He BITES! Three times! Then his jaw gets stuck. It is so silly.']] },
  { name: 'The Frozen Pond', arena: 'frost', hpm: 2.3, waves: [[['xsnow', 7], ['xelf', 10]], [['xsnow', 11], ['xsnow', 1, 1]], [['xsnow', 8], ['xginger', 12], ['xbear', 2]]],
    look: look(['#8ab8d4', '#96c2dc', '#7cabc8'], ['#e8f4ff', '#a8c8e0', '#4a6a8a'], ['#a8c8e0', '#6a8cac', '#2a4058'], '#0a1420', '#ffffff99', '#4a7aa8'),
    say: [['queen', 'It is getting colder, champion. The next one started as a very small snowball.'], ['princess', 'When he rolls, stand next to a pillar. Then do NOT stand next to a pillar.']] },
  { name: 'The Evergreen Hall', arena: 'tree', hpm: 3, waves: [[['xelf', 22]], [['xsnow', 10], ['xbear', 3]], [['xelf', 14], ['xginger', 12], ['xbear', 1, 1]]],
    look: look(['#2a4a36', '#30543e', '#223e2c'], ['#8a5a32', '#5a3820', '#2a180c'], ['#2c6a3e', '#1a4428', '#0a2012'], '#050e08', '#ffd24c66', '#a82024'),
    say: [['princess', 'Is that a Christmas tree? It looks cross. Nobody watered it!'], ['queen', 'Hide behind the pillars when the star lights up, champion.']] },
  { name: 'The Naughty Throne', arena: 'krumpus', hpm: 3.8, waves: [[['xginger', 18], ['xbear', 2]], [['xsnow', 11], ['xelf', 18]], [['xbear', 5], ['xelf', 12], ['xbear', 1, 1]]],
    look: look(['#3a2430', '#422a38', '#301c28'], ['#7a3444', '#4a1c2a', '#1e0a12'], ['#4a2a3a', '#2c1824', '#120810'], '#08040a', '#ff6a5a66', '#ffd24c'),
    say: [['queen', 'The last door. The Krumpus stole every present on the list. He says nobody is nice enough.'], ['princess', 'WE are nice! Go get Christmas back! Dash right through him!']] },
].map((r, i) => ({ ...r, lair: true, theme: 1, dur: 1e9, i, spawns: () => [], rate: () => 0 }));
MODES.yule = { name: 'Christmas Lair', icon: '🎄', cap: 26, levels: ROOMS, headStart: 6 };

// baked into the floor once: a runner from the door to the ring, snow drifts and garlands along the hall
function paint(c, W, carpet) {
  const r = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }, x1 = W.gate[0] * TS + 5 * TS, y = W.cy - 22;
  r(3 * TS, y, x1 - 3 * TS, 44, '#0003'); r(3 * TS, y + 2, x1 - 3 * TS, 40, carpet); r(3 * TS, y + 5, x1 - 3 * TS, 2, '#ffffff88'); r(3 * TS, y + 37, x1 - 3 * TS, 2, '#ffffff88');
  for (let x = 3 * TS + 10; x < x1 - 10; x += 34) { r(x + 6, y + 18, 2, 8, '#ffffff66'); r(x + 3, y + 21, 8, 2, '#ffffff66'); r(x + 4, y + 19, 6, 6, '#ffffff33'); }
  for (let i = 0; i < 70; i++) { const s = (n) => ((Math.sin(i * 12.9 + n) * 43758.5) % 1 + 1) % 1, x = s(1) * W.pw, q = s(2) * W.ph; if (W.g[W.idx(x, q)] === 2) continue; const rx = 5 + s(3) * 9, ry = 3 + s(4) * 3; E(c, x + 2, q + 2, rx + 1, ry, '#0a10283a'); for (let k = 0; k < 4; k++) E(c, x + (s(5 + k) - 0.5) * rx, q + (s(9 + k) - 0.5) * ry, rx * 0.7, ry * 0.75, '#a9bfe0'); for (let k = 0; k < 4; k++) E(c, x - 1 + (s(5 + k) - 0.5) * rx, q - 1.5 + (s(9 + k) - 0.5) * ry, rx * 0.62, ry * 0.62, '#eef5ff'); R(c, x - rx * 0.3, q - ry * 0.5, 2, 1, '#ffffff'); }
  for (let x = 4 * TS; x < 37 * TS; x += 3) { const k = (x / TS) % 6 / 6, yy = 8 * TS + 2 + Math.sin(k * Math.PI) * 10; r(x, yy, 4, 4, x % 2 ? '#2c7d3e' : '#3fa457'); if (Math.round(x / 3) % 5 === 0) r(x, yy + 3, 3, 3, XMAS[Math.round(x / 15) % 4]); }
}

// ── a room in play ──
const GATE = (G, shut) => { const W = G.world, [x0, y0, y1] = W.gate; for (let y = y0; y < y1; y++) for (let x = x0; x < x0 + 2; x++) W.g[y * W.w + x] = shut ? 2 : 3; W.ftx = -1; };
export function updateLair(G, dt) { // from Game.updateSpawns
  const L = G.L, W = G.world, p = G.p; let S = G.lair;
  if (!S || S.W !== W) { S = G.lair = { W, wave: -1, wait: 0.8, open: 0, st: 'hall' }; GATE(G, true); }
  S.status = S.st === 'hall' ? `Wave ${Math.max(1, S.wave + 1)}/${L.waves.length} · ${S.left || 0} left` : S.st === 'go' ? 'Through the gate' : 'SLAY THE BOSS';
  if (S.st === 'hall') {
    S.left = G.enemies.filter((e) => !e.dead && !e.prop).length;
    if (S.left > (S.wave < L.waves.length - 1 ? 2 : 0)) { S.wait = 0.7; return; } // the next wave comes when two or fewer are left
    S.wait -= dt; if (S.wait > 0) return;
    S.wave++;
    if (S.wave >= L.waves.length) { S.st = 'go'; GATE(G, false); sfx.portal(); G.shake = 6; UI.banner('🔔 THE GATE IS OPEN', `${ARENA[L.arena].short} is waiting`, 2200, 'win'); for (let i = 0; i < 2; i++) G.pickups.push({ k: 'heart', x: W.gate[0] * TS - 30, y: W.cy + (i ? 24 : -24), v: 25, mag: false, t: 0 }); G.burst(W.gate[0] * TS + TS, W.cy, 40, '#ffd24c', 150, 0.9); return; }
    if (S.wave) UI.toast(`⚔️ Wave ${S.wave + 1} of ${L.waves.length}`);
    for (const [type, n, elite] of L.waves[S.wave]) for (let i = 0; i < n; i++) { const [x, y] = hallSpot(G); G.spawnEnemy(type, x, y, !!elite); G.burst(x, y - 4, 6, L.gate ? L.gate.puff : '#f4faff', 60, 0.5); }
    sfx.whoosh(); S.wait = 0.7;
  } else if (S.st === 'go') { if (p.x > (W.gate[0] + 7) * TS) { S.st = 'boss'; GATE(G, true); sfx.smash(); G.shake = 5; spawnArenaBoss(G); } }
}
function hallSpot(G) { const W = G.world, p = G.p; for (let k = 0; k < 40; k++) { const x = rand(5, 37) * TS, y = rand(10, 25) * TS; if (Math.hypot(x - p.x, y - p.y) > 105 && [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].every(([a, b]) => W.g[W.idx(x + a, y + b)] === 3)) return [x, y]; } return [30 * TS, W.cy]; }
const YULE = { a: '#fbf6ea', b: '#e03c32', top: '#ffffff', lamp: ['#ffd24c', '#ff8a5a'], door: ['#ffd24c', '#a8741a'] }; // gate colours; other lairs set L.gate
export function drawLair(G, ctx, t) { // the gate, and an arrow to it once it is open
  const C = G.L.gate || YULE;
  const W = G.world, S = G.lair, [gx, y0, y1] = W.gate, x = gx * TS, y = y0 * TS, h = (y1 - y0) * TS; if (!S) return;
  for (const py of [y - 2, y + h + 8]) { R(ctx, x + 3, py - 34, 26, 36, INK); for (let k = 0; k < 8; k++) R(ctx, x + 5, py - 32 + k * 4, 22, 4, k % 2 ? C.b : C.a); R(ctx, x + 1, py - 38, 30, 6, C.top); R(ctx, x + 1, py - 33, 30, 2, C === YULE ? '#b8d0e4' : '#0005'); if (C.icon) drawIcon(ctx, C.icon, x + 16, py - 6, 18); E(ctx, x + 16, py - 42, 6, 6, INK); E(ctx, x + 16, py - 42, 4.6, 4.6, C.lamp[Math.sin(t * 4) > 0 ? 0 : 1]); }
  S.open += ((S.st === 'go' ? 1 : 0) - S.open) * 0.12;
  const k = 1 - S.open; if (k > 0.03) { for (let i = 0; i < 9; i++) { const yy = Math.round(y + 2 + i * h / 9), w = 22 * k; R(ctx, x + 5, yy, w + 2, 10, INK); for (let q = 0; q < 3; q++) R(ctx, x + 6 + q * w / 3, yy + 1, w / 3, 8, C.door[(q + i) % 2 ? 0 : 1]); } drawIcon(ctx, '🔒', x + 16, y + h / 2 + 9, 18); }
  if (S.st === 'go') for (let i = 0; i < 3; i++) { const q = x - 62 + i * 18 + ((t * 26) % 18); ctx.globalAlpha = 0.9; P(ctx, [q, W.cy - 9, q + 11, W.cy, q, W.cy + 9, q + 4, W.cy], '#fff6c0'); ctx.globalAlpha = 1; }
}
