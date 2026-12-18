// A little kit for event cards (partycards.js): a card = WHEN it goes off (T) + WHAT it does (A). Both halves write their own
// part of the description from the same numbers the code uses, so the text on a card can never drift from what it does.
//   card('id', 'rare', '🍰', 'Name', T.every(8), A.rain({ n: 3, icon: '🍰', things: 'slices of cake' }))
//   stat('id', 'common', '💪', 'Name', { maxHp: 20, speed: 0.05 })         plain stats, every level
//   when('id', 'rare', '🎯', 'Name', 0.2, 'against elites', (G, e, o) => e.elite)      +20% damage per level if true
//   soft('id', 'rare', '🛡️', 'Name', 0.12, 'while you stand still', (G) => …)            12% less damage taken per level if true
// Anything left on the ground is a gadget (G.gad), so it lives, draws and clears like the weapon gadgets.
import { TAU, rand, clamp } from './util.js';
import { E } from './sprites.js';
import { drawIcon } from './icons.js';
import { GAD } from './holidayfx.js';
import { sfx } from './audio.js';

export const U = (G) => G.p.baseDmg * (1 + 0.08 * (G.lvl - 1)); // one honest hit at this hero level
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const say = (G, s, c = '#ffe23a') => G.text(G.p.x, G.p.y - 36 - G.p.zs, 0, c, true, s);
const pct = (v) => `${Math.round(v * 100)}%`, sec = (s) => `${+s.toFixed(1)} second${s === 1 ? '' : 's'}`;
// every foe in r, the boss once. Golden demons and props are left alone.
export function foes(G, x, y, r, fn) {
  const seen = new Set(), go = (e) => { if (!e || seen.has(e) || e.dead || e.golden || e.prop || Math.hypot(e.x - x, e.y - y) > r + e.r) return; seen.add(e); fn(e); };
  G.near(x, y, r + 14, go); if (G.boss) go(G.boss); return seen.size;
}
export function close(G, at, r, n = 1, ok = () => true) { const L = []; foes(G, at.x, at.y, r, (e) => { if (ok(e)) L.push(e); }); L.sort((a, b) => dist(a, at) - dist(b, at)); return L.slice(0, n); }
const floor = (G, x, y) => G.world.tileAt(x, y) !== 2;
const spread = (G, at, a, b) => { for (let k = 0; k < 8; k++) { const q = rand(TAU), d = rand(a, b), x = at.x + Math.cos(q) * d, y = at.y + Math.sin(q) * d * 0.7; if (floor(G, x, y)) return [x, y]; } return [at.x, at.y]; };
export const put = (G, g) => { if (G.gad.length < 110) G.gad.push({ born: G.time, ...g }); };
// what a hit does besides hurting
function afflict(G, e, o) {
  if (e.dead) return; if (o.burn) { e.burnT = 3; e.burnDps = Math.max(e.burnDps || 0, U(G) * o.burn); } if (e.boss) return;
  if (o.frz) e.frz = Math.max(e.frz || 0, G.time + o.frz); if (o.slow) e.slowE = Math.max(e.slowE || 0, G.time + o.slow);
}
export function smack(G, e, d, o = {}) { G.hurt(e, d, { kit: true, kb: o.kb || 0, kbA: o.a ?? Math.atan2(e.y - G.p.y, e.x - G.p.x), color: o.col, noText: Math.random() < 0.5 }); afflict(G, e, o); }
const also = (o) => [o.frz && `stuns for ${sec(o.frz)}`, o.slow && `slows for ${sec(o.slow)}`, o.burn && 'sets foes on fire', o.kb > 150 && 'sends them flying'].filter(Boolean);
const andAlso = (o, pre = ' and ') => { const L = also(o); return L.length ? pre + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]) : ''; };

// ── WHEN ── { text, hooks(fire): fire(G, n, at) runs the action. Hits and kills queue it for the next tick, so cards can't set each other off in a loop.
const st = (G, id) => G.pk[id] || (G.pk[id] = {});
const queued = (ev, test) => (id, fire) => ({ [ev]: (G, ...a) => { const n = a[a.length - 1], s = st(G, id), at = test(G, s, n, ...a); if (at) s.go = at === true ? G.p : { x: at.x, y: at.y, r: at.r, e: at }; return ev === 'hurt' ? a[0] : undefined; }, tick: (G, dt, n) => { const s = st(G, id); if (s.go) { const at = s.go; s.go = null; fire(G, n, at); } } });
const direct = (ev) => (id, fire) => ({ [ev]: (G, ...a) => fire(G, a[a.length - 1], G.p) });
export const T = {
  every: (s, less = 0) => ({ text: `Every ${sec(s)}, `, up: less ? `${sec(less)} sooner` : '', hooks: (id, fire) => ({ tick: (G, dt, n) => { const q = st(G, id); q.t = (q.t ?? s * 0.4) - dt; if (q.t <= 0 && G.endTimer <= 0 && (G.boss || close(G, G.p, 230).length)) { q.t = Math.max(1, s - less * (n - 1)); fire(G, n, G.p); } } }) }),
  still: (s) => ({ text: `Stand still for ${sec(s)} and `, hooks: (id, fire) => ({ tick: (G, dt, n) => { const q = st(G, id), p = G.p; q.t = q.x === p.x && q.y === p.y ? (q.t || 0) + dt : 0; q.x = p.x; q.y = p.y; if (q.t >= s) { q.t = 0; fire(G, n, p); } } }) }),
  walk: (d) => ({ text: `Every ${d} steps you take, `, hooks: (id, fire) => ({ tick: (G, dt, n) => { const q = st(G, id), p = G.p, v = q.x === undefined ? 0 : Math.hypot(p.x - q.x, p.y - q.y); q.x = p.x; q.y = p.y; if (v < 30) q.d = (q.d || 0) + v / 8; if (q.d >= d) { q.d = 0; fire(G, n, p); } } }) }),
  low: (s) => ({ text: `While you are below 40% HP, every ${sec(s)} `, hooks: (id, fire) => ({ tick: (G, dt, n) => { const q = st(G, id), p = G.p; q.t = (q.t || 0) - dt; if (p.hp < p.maxHp * 0.4 && q.t <= 0) { q.t = s; fire(G, n, p); } } }) }),
  safe: (s) => ({ text: `Go ${sec(s)} without getting hurt and `, hooks: (id, fire) => ({ hurt: (G, d) => { st(G, id).t = 0; return d; }, tick: (G, dt, n) => { const q = st(G, id); q.t = (q.t || 0) + dt; if (q.t >= s) { q.t = 0; fire(G, n, G.p); } } }) }),
  crowd: (k, cd) => ({ text: `When ${k} foes crowd you, `, after: ` ${sec(cd)} cooldown.`, hooks: (id, fire) => ({ tick: (G, dt, n) => { const q = st(G, id); if (G.time < (q.cd || 0) || (q.c = (q.c || 0) - dt) > 0) return; q.c = 0.25; if (close(G, G.p, 75, k).length >= k) { q.cd = G.time + cd; fire(G, n, G.p); } } }) }),
  kills: (k) => ({ text: `Every ${k} kills, `, hooks: queued('kill', (G, s, n, e) => { s.k = (s.k || 0) + 1; if (s.k % k) return 0; return e; }) }),
  elite: () => ({ text: 'When you beat an elite, ', hooks: queued('kill', (G, s, n, e) => e.elite && !e.boss && e) }),
  hits: (k) => ({ text: `Every ${k} hits, `, hooks: queued('hit', (G, s, n, e, d, o) => { if (o.kit) return 0; s.k = (s.k || 0) + 1; if (s.k < k) return 0; s.k = 0; return e; }) }),
  crit: (cd) => ({ text: 'Critical hits: ', after: ` ${sec(cd)} cooldown.`, hooks: queued('hit', (G, s, n, e, d, o) => { if (!o.crit || o.kit || G.time < (s.cd || 0)) return 0; s.cd = G.time + cd; return e; }) }),
  hurt: (cd) => ({ text: 'When you get hurt, ', after: ` ${sec(cd)} cooldown.`, hooks: queued('hurt', (G, s, n, d) => { if (!(d > 0) || G.time < (s.cd || 0)) return 0; s.cd = G.time + cd; return true; }) }),
  heart: () => ({ text: 'When you pick up a heart, ', hooks: queued('grab', (G, s, n, k) => k.k === 'heart') }),
  level: () => ({ text: 'At the start of every level, ', hooks: direct('level') }),
  dash: () => ({ text: 'When you dash, ', hooks: direct('dash') }), burst: () => ({ text: 'When you burst, ', hooks: direct('burst') }),
  spec: () => ({ text: 'After your special, ', hooks: direct('spec') }), ult: () => ({ text: 'When you use your ultimate, ', hooks: direct('ult') }),
};

// ── WHAT ── { text, up, go(G, n, at), hooks? }
const POW = 'Hits harder';
export const A = {
  // a ring around you. a: what it is, r: radius, d: damage (× U), up: damage per level
  nova: ({ a = 'a blast', r = 60, d = 3, up = d * 0.6, col = '#ffd24c', word, ...o }) => ({ text: `${a} hits every foe around you${andAlso(o)}.`, up: POW, go(G, n) { const p = G.p, R = r * p.area; foes(G, p.x, p.y, R, (e) => smack(G, e, U(G) * (d + up * (n - 1)), { kb: 70, col, ...o })); G.ring(p.x, p.y, R, col); G.burst(p.x, p.y - 8, 10, col, 110, 0.4); if (word) say(G, word, col); sfx.smash(); } }),
  // an explosion where it happened (or on the closest foe)
  boom: ({ a = 'a blast', r = 40, d = 3, up = d * 0.6, col = '#ffd24c', icon, ...o }) => ({ text: `${a} goes off on the spot${andAlso(o)}.`, up: POW, go(G, n, at) { const q = at === G.p ? close(G, G.p, 200)[0] || at : at, R = r * G.p.area; foes(G, q.x, q.y, R, (e) => smack(G, e, U(G) * (d + up * (n - 1)), { kb: 60, a: Math.atan2(e.y - q.y, e.x - q.x), col, ...o })); G.ring(q.x, q.y, R, col); G.burst(q.x, q.y - 6, 12, col, 110, 0.5); if (icon) put(G, { k: 'kpop', x: q.x, y: q.y, t: 0.5, icon }); sfx.boom(); } }),
  heal: ({ v = 0.04, up = v * 0.5 }) => ({ text: `heal ${pct(v)} of your HP.`, up: `+${+(up * 100).toFixed(1)}%`, go(G, n) { G.heal(G.p.maxHp * (v + up * (n - 1))); G.spark(G.p.x, G.p.y - 16, 5, '#ff9ac0', 40, 0.6, 2, true, -40); } }),
  // things that fly at the nearest foes
  shots: ({ n: c = 3, up = 1, icon, things, d = 2, col, sp = 230, ...o }) => ({ text: `${c} ${things} fly at the closest foes${andAlso(o)}.`, up: `+${up}`, go(G, n, at) { const L = close(G, at, 230, 12); if (!L.length) return; const N = c + up * (n - 1); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; put(G, { k: 'kshot', x: at.x + Math.cos(a) * 8, y: at.y + Math.sin(a) * 6, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, e: L[i % L.length], t: 2.2, icon, d, sp, col, o }); } sfx.whoosh(); } }),
  // things that drop from the sky onto foes
  rain: ({ n: c = 3, up = 1, icon, things, d = 3, r = 28, col = '#ffd24c', ...o }) => ({ text: `${c} ${things} drop on foes nearby${andAlso(o)}.`, up: `+${up}`, go(G, n) { const L = close(G, G.p, 220, 20), N = c + up * (n - 1); for (let i = 0; i < N; i++) { const e = L.length ? L[(Math.random() * L.length) | 0] : null; put(G, { k: 'kdrop', x: (e ? e.x : G.p.x + rand(-90, 90)) + rand(-5, 5), y: (e ? e.y : G.p.y + rand(-60, 60)) + rand(-5, 5), t: 0.45 + i * 0.09, icon, d, r, col, o }); } } }),
  // a spot on the floor. heal: % max HP a second while you stand in it, d: damage a second to foes inside
  patch: ({ a = 'a patch', r = 34, t = 4, d = 0, heal = 0, up, col = '#ff9ad0', icon, at: where, ...o }) => ({ text: `${a} appears for ${sec(t)}. ${[d && `Foes inside ${o.slow ? 'get hurt and slowed' : 'get hurt'}`, !d && o.slow && 'Foes inside are slowed', heal && `you heal ${pct(heal)} a second inside`].filter(Boolean).join(', ').replace(/^y/, 'Y')}.`, up: up || (heal ? 'Better' : POW), go(G, n, at) { const q = where === 'you' ? G.p : at; put(G, { k: 'kpatch', x: q.x, y: q.y, t, T: t, r: r * G.p.area, d: d * (0.6 + 0.4 * n), heal: heal * (0.7 + 0.3 * n), col, icon, o, tk: 0 }); sfx.grow(); } }),
  // a timed boost: dmg, rate, speed or guard
  buff: ({ k = 'dmg', v = 0.2, up = v * 0.5, t = 4, word, col = '#ffe07a' }) => ({ text: `${{ dmg: `+${pct(v)} damage`, rate: `+${pct(v)} attack speed`, speed: `+${pct(v)} speed`, guard: `take ${pct(v)} less damage` }[k]} for ${sec(t)}.`, up: `+${pct(up)}`, id: null,
    go(G, n) { const s = st(G, this.id + '_b'); s.till = G.time + t; s.v = v + up * (n - 1); if (word) say(G, word, col); G.ring(G.p.x, G.p.y, 18, col); sfx.tick(); },
    hooks(id) { const on = (G) => { const s = G.pk[id + '_b']; return s && s.till > G.time ? s.v : 0; };
      if (k === 'dmg') return { dmg: (G, d) => d * (1 + on(G)) }; if (k === 'guard') return { hurt: (G, d) => d * (1 - Math.min(0.8, on(G))) };
      const f = k === 'rate' ? 'fireRate' : 'speed'; return { tick(G) { const s = st(G, id + '_b'), want = on(G), have = s.have || 0; if (want !== have) { G.p[f] *= (1 + want) / (1 + have); s.have = want; } if (want && Math.random() < 0.1) G.spark(G.p.x + rand(-8, 8), G.p.y - 10, 1, col, 10, 0.5, 2, true, -30); } }; } }),
  // blocks hits. Holds up to `up` per level
  shield: ({ a = 'a shield', icon = '🛡️', max = 1 }) => ({ text: `get ${a} that blocks one hit. You can hold ${max}.`, up: '+1 held', go(G, n) { const s = st(G, this.id + '_s'); if ((s.c || 0) < max + n - 1) { s.c = (s.c || 0) + 1; G.ring(G.p.x, G.p.y, 20, '#9ad0ff'); sfx.card(); } },
    hooks: (id) => ({ hurt(G, d) { const s = st(G, id + '_s'); if (!(d > 0) || !s.c) return d; s.c--; G.p.inv = Math.max(G.p.inv, 0.5); G.burst(G.p.x, G.p.y - 12, 10, '#9ad0ff', 80, 0.4); say(G, 'BLOCKED!', '#9ad0ff'); sfx.hit(); return 0; }, draw(G, c) { const s = G.pk[id + '_s'], p = G.p; if (s) for (let i = 0; i < (s.c || 0); i++) drawIcon(c, icon, p.x - 12 + i * 9, p.y - p.zs - 34, 8); } }) }),
  // foes nearby stop what they are doing
  charm: ({ n: c = 3, up = 1, t = 2.5, verb = 'fall asleep', col = '#ff9ad0', icon }) => ({ text: `the closest ${c > 1 ? c + ' foes' : 'foe'} ${verb} for ${sec(t)}.`, up: `+${up} foe${up > 1 ? 's' : ''}`, go(G, n) { for (const e of close(G, G.p, 180, c + up * (n - 1), (q) => !q.boss)) { e.frz = Math.max(e.frz || 0, G.time + t); if (icon) put(G, { k: 'kpop', x: e.x, y: e.y - e.hy, t: 0.8, icon }); G.ring(e.x, e.y, 14, col); } sfx.heart(); } }),
  zap: ({ n: c = 4, up = 2, d = 2.5, col = '#9af0ff', a = 'a spark' }) => ({ text: `${a} jumps through ${c} foes.`, up: `+${up} foes`, go(G, n, at) { let cur = { x: at.x, y: at.y - 14 }, from = at; const hit = new Set(); for (let i = 0; i < c + up * (n - 1); i++) { const e = close(G, from, i ? 90 : 190, 1, (q) => !hit.has(q))[0]; if (!e) break; hit.add(e); const to = { x: e.x, y: e.y - e.hy }; G.bolts.push({ pts: [[cur.x, cur.y], [(cur.x + to.x) / 2 + rand(-6, 6), (cur.y + to.y) / 2 + rand(-6, 6)], [to.x, to.y]], t: 0.18, c: col }); smack(G, e, U(G) * d, { col }); cur = to; from = e; } if (hit.size) sfx.hit(); } }),
  beam: ({ a = 'a beam', d = 4, up = d * 0.6, col = '#ff9ad0', w = 14, ...o }) => ({ text: `${a} shoots through every foe in a line${andAlso(o)}.`, up: POW, go(G, n) { const p = G.p, e = close(G, p, 220)[0]; if (!e) return; const a0 = Math.atan2(e.y - p.y, e.x - p.x), ca = Math.cos(a0), sa = Math.sin(a0), L = 250; foes(G, p.x + ca * L / 2, p.y + sa * L / 2, L / 2, (q) => { const dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(-dx * sa + dy * ca) < w + q.r && dx * ca + dy * sa > 0) smack(G, q, U(G) * (d + up * (n - 1)), { kb: 60, col, ...o }); }); const y = p.y - 14 - p.zs; G.bolts.push({ pts: [[p.x, y], [p.x + ca * L, y + sa * L]], t: 0.25, c: col, w: 6 }); sfx.whoosh(); } }),
  pull: ({ a = 'foes', r = 130, d = 1.5 }) => ({ text: `${a} are pulled in close and hurt.`, up: 'Wider', go(G, n) { const p = G.p, R = (r + 20 * (n - 1)) * p.area; foes(G, p.x, p.y, R, (e) => { smack(G, e, U(G) * d * n); if (e.boss) return; const q = dist(e, p) || 1, f = Math.max(0, q - 30) * 8 * (e.elite ? 0.5 : 1); e.kx = (p.x - e.x) / q * f; e.ky = (p.y - e.y) / q * f; }); G.ring(p.x, p.y, R, '#c08aff'); sfx.whoosh(); } }),
  charge: ({ k = 'ult', v = 10, up = v * 0.5 }) => ({ text: { ult: `charge your ultimate by ${v}%.`, rage: `gain ${v} rage.`, spec: `your special comes back ${sec(v)} sooner.`, dash: 'your dash is ready again.' }[k], up: k === 'dash' ? 'Also +2% speed' : k === 'spec' ? `+${sec(up)}` : `+${up}`, go(G, n) { const x = v + up * (n - 1), p = G.p; if (k === 'ult') G.ult = Math.min(100, G.ult + x); else if (k === 'rage') { if (!G.rageOn) G.rage = Math.min(100, G.rage + x); } else if (k === 'spec') p.specCdT -= x; else p.dashCdT = 0; G.spark(p.x, p.y - 18, 5, '#ffe07a', 50, 0.5, 2, true, -30); }, apply: k === 'dash' ? (G, p) => { p.speed *= 1.02; } : null }),
  // a friend who fights beside you, then leaves
  pal: ({ a = 'a friend', icon, t = 8, d = 2.5, col = '#ffd24c', size = 15, sp = 125 }) => ({ text: `${a} fights beside you for ${sec(t)}.`, up: POW, go(G, n, at) { const [x, y] = spread(G, at, 14, 34); put(G, { k: 'kpal', x, y, t, d: d * (0.6 + 0.4 * n), icon, col, size, sp, cd: 0 }); G.burst(x, y - 6, 8, col, 70, 0.4); sfx.grow(); } }),
  mines: ({ n: c = 4, up = 1, icon, things, d = 4, r = 34, col = '#ffd24c', ...o }) => ({ text: `drop ${c} ${things}. They pop when a foe steps on one${andAlso(o)}.`, up: `+${up}`, go(G, n, at) { const N = c + up * (n - 1); for (let i = 0; i < N; i++) { const [x, y] = spread(G, at, 14, 56); put(G, { k: 'kmine', x, y, sx: at.x, sy: at.y, t: 10, st: 0, icon, d, r, col, o }); } } }),
  whirl: ({ a = 'you spin', icon, t = 2, d = 1.2, r = 46, col = '#ffffff' }) => ({ text: `${a} for ${sec(t)}, hitting everyone close.`, up: POW, go(G, n) { if (G.gad.some((g) => g.k === 'kwhirl' && g.icon === icon)) return; put(G, { k: 'kwhirl', x: G.p.x, y: G.p.y, t, d: d * (0.6 + 0.4 * n), r: r * G.p.area, icon, col, tk: 0 }); sfx.whoosh(); } }),
  loot: ({ k = 'heart', a = 'a heart', n: c = 1, up = 1 }) => ({ text: `${a} drop${c > 1 ? '' : 's'}.`, up: `+${up}`, go(G, n, at) { for (let i = 0; i < c + up * (n - 1); i++) { const [x, y] = spread(G, at, 8, 34); if (k === 'xp') G.dropXp(x, y, 4 + G.lvl); else G.pickups.push({ k, x, y, v: k === 'heart' ? 25 : 1, mag: k !== 'heart', t: 0 }); } } }),
  mark: ({ v = 0.3, t = 6, word = 'MARKED!', col = '#ff6a5a', icon = '🎯' }) => ({ text: `the toughest foe nearby takes +${pct(v)} damage for ${sec(t)}.`, up: `+${pct(v)}`, go(G) { let b = null; foes(G, G.p.x, G.p.y, 210, (e) => { if (!b || e.maxHp > b.maxHp) b = e; }); if (!b) return; const s = st(G, this.id + '_m'); s.e = b; s.till = G.time + t; G.text(b.x, b.y - b.hy - 14, 0, col, true, word); sfx.tick(); },
    hooks: (id) => ({ dmg(G, d, e, o, n) { const s = G.pk[id + '_m']; return s && s.e === e && s.till > G.time ? d * (1 + v * n) : d; }, draw(G, c) { const s = G.pk[id + '_m']; if (s && s.e && !s.e.dead && s.till > G.time) drawIcon(c, icon, s.e.x, s.e.y - G.world.zAt(s.e.x, s.e.y) - s.e.hy * 2 - 4, 11); } }) }),
  // takes a share of each foe's own health (not bosses)
  sap: ({ a = 'foes nearby', v = 0.15, r = 80, col = '#8ae07a' }) => ({ text: `${a} lose ${pct(v)} of their health.`, up: `+${pct(v * 0.5)}`, go(G, n) { const p = G.p; foes(G, p.x, p.y, r * p.area, (e) => { if (e.boss) smack(G, e, U(G) * 4, { col }); else G.hurt(e, e.maxHp * v * (0.5 + 0.5 * n) * (e.elite ? 0.5 : 1), { kit: true, raw: true, color: col, noText: Math.random() < 0.5 }); }); G.ring(p.x, p.y, r * p.area, col); sfx.hit(); } }),
};

// ── the gadgets behind the actions ──
const pop = (G, g) => { foes(G, g.x, g.y, g.r * G.p.area, (e) => smack(G, e, U(G) * g.d, { kb: 60, a: Math.atan2(e.y - g.y, e.x - g.x), col: g.col, ...g.o })); G.ring(g.x, g.y, g.r * G.p.area, g.col); G.burst(g.x, g.y - 4, 8, g.col, 90, 0.4); if (Math.random() < 0.5) sfx.smash(); };
Object.assign(GAD, {
  kpop: { draw(G, c, g, y) { drawIcon(c, g.icon, g.x, y - 12 - (0.8 - g.t) * 18, 13); } },
  kshot: {
    tick(G, g, dt) {
      if (!g.e || g.e.dead) g.e = close(G, g, 180)[0]; const e = g.e; if (!e) { g.x += g.vx * dt; g.y += g.vy * dt; return; }
      const ty = e.y, d = Math.hypot(e.x - g.x, ty - g.y) || 1, k = Math.min(1, dt * 7); g.vx += ((e.x - g.x) / d * g.sp - g.vx) * k; g.vy += ((ty - g.y) / d * g.sp - g.vy) * k; g.x += g.vx * dt; g.y += g.vy * dt;
      if (d < e.r + 9) { g.t = 0; smack(G, e, U(G) * g.d, { kb: 50, col: g.col, ...g.o }); G.burst(g.x, g.y - 8, 4, g.col || '#ffd24c', 60, 0.3); sfx.hit(); }
    },
    draw(G, c, g, y, t) { c.save(); c.translate(Math.round(g.x), Math.round(y - 9)); c.rotate(Math.sin(t * 9 + g.born) * 0.4); drawIcon(c, g.icon, 0, 5, 11); c.restore(); } },
  kdrop: { end: pop, draw(G, c, g, y) { const h = g.t * 220; E(c, g.x, y, 6, 2.5, '#0004'); drawIcon(c, g.icon, g.x, y + 2 - h, 15); } },
  kpatch: {
    tick(G, g, dt) { const p = G.p; if (g.heal && dist(p, g) < g.r) G.heal(p.maxHp * g.heal * dt, true); g.tk -= dt; if (g.tk > 0) return; g.tk = 0.4; foes(G, g.x, g.y, g.r, (e) => { if (g.d) smack(G, e, U(G) * g.d * 0.4, { col: g.col, ...g.o }); else afflict(G, e, g.o); }); if (Math.random() < 0.5) G.spark(g.x + rand(-g.r, g.r) * 0.7, g.y + rand(-g.r, g.r) * 0.4, 1, g.col, 8, 0.7, 2, true, -24); },
    draw(G, c, g, y, t) { const k = clamp(Math.min((G.time - g.born) * 5, g.t * 3), 0, 1), r = g.r * k; c.globalAlpha = 0.22; E(c, g.x, y, r, r * 0.62, g.col); c.globalAlpha = 0.8; c.strokeStyle = g.col; c.lineWidth = 1.5; c.beginPath(); c.ellipse(g.x, y, r, r * 0.62, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; if (g.icon) for (let i = 0; i < 5; i++) { const a = i * 1.26 + g.born; drawIcon(c, g.icon, g.x + Math.cos(a) * r * 0.62, y + 4 + Math.sin(a) * r * 0.38 + Math.sin(t * 3 + i) * 1, 10); } } },
  kpal: {
    tick(G, g, dt) {
      g.cd -= dt; const p = G.p, e = close(G, g, 200)[0], q = e || { x: p.x + Math.cos(g.born * 7) * 24, y: p.y + 14, r: 4 }, d = dist(q, g) || 1;
      if (d > q.r + 7) { const v = Math.min(d / dt, g.sp); g.x += (q.x - g.x) / d * v * dt; g.y += (q.y - g.y) / d * v * dt; g.f = q.x < g.x; }
      else if (e && g.cd <= 0) { g.cd = 0.5; g.hop = 0.2; smack(G, e, U(G) * g.d, { kb: 70, a: Math.atan2(e.y - g.y, e.x - g.x), col: g.col }); G.burst(g.x, g.y - 8, 3, g.col, 50, 0.3); }
      g.hop = Math.max(0, (g.hop || 0) - dt);
    },
    end(G, g) { G.burst(g.x, g.y - 8, 10, g.col, 80, 0.5); },
    draw(G, c, g, y, t) { E(c, g.x, y, g.size * 0.4, 2.6, '#0004'); c.save(); c.translate(Math.round(g.x), Math.round(y - (g.hop ? 7 : Math.abs(Math.sin(t * 8 + g.born)) * 3))); if (g.f) c.scale(-1, 1); drawIcon(c, g.icon, 0, 1, g.size); c.restore(); } },
  kmine: { tick(G, g, dt) { g.st += dt; if (g.st > 0.4 && close(G, g, 9).length) g.t = 0; }, end: pop, draw(G, c, g, y) { const k = clamp(g.st / 0.35, 0, 1); E(c, g.x, y, 5, 2, '#0004'); drawIcon(c, g.icon, g.sx + (g.x - g.sx) * k, g.sy + (y - g.sy) * k + 2 - Math.sin(k * Math.PI) * 24, 11); } },
  kwhirl: {
    tick(G, g, dt) { const p = G.p; g.x = p.x; g.y = p.y; g.tk -= dt; if (g.tk > 0) return; g.tk = 0.2; foes(G, p.x, p.y, g.r, (e) => smack(G, e, U(G) * g.d, { kb: 45, col: g.col })); },
    draw(G, c, g, y, t) { for (let i = 0; i < 5; i++) { const a = t * 9 + (i / 5) * TAU; drawIcon(c, g.icon, g.x + Math.cos(a) * g.r * 0.85, y - 6 + Math.sin(a) * g.r * 0.5, 12); } } },
});

// ── putting a card together ──
export function merge(...L) { // several cards' worth of hooks on one card; dmg and hurt pass their value along
  const out = {}; for (const h of L) for (const k in h || {}) { const a = out[k], b = h[k]; out[k] = !a ? b : k === 'dmg' || k === 'hurt' ? (G, d, ...r) => b(G, a(G, d, ...r), ...r) : (...r) => { a(...r); b(...r); }; } return out;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const perLevel = (...L) => { const u = L.filter(Boolean); return u.length ? ` ${cap(u.join(' and '))} per level.` : ''; };
export function card(id, rar, icon, name, when, what, more = {}) {
  what.id = id; const max = more.max || (rar === 'legendary' ? 2 : 3);
  return { id, rar, max, icon, name, desc: cap(when.text + what.text) + (when.after || '') + (max > 1 ? perLevel(when.up || '', what.up || '') : ''), apply: what.apply || (() => {}), hooks: merge(when.hooks(id, (G, n, at) => what.go(G, n, at)), what.hooks && what.hooks(id)), ...more };
}
const STAT = { // field: [how it reads, how it applies]
  maxHp: [(v) => `+${v} max HP`, (p, v) => { p.maxHp += v; p.hp += v; }], armor: [(v) => `+${v} armour`, (p, v) => { p.armor += v; }], regen: [(v) => `+${v} HP a second`, (p, v) => { p.regen += v; }],
  killHeal: [(v) => `heal ${v} HP per kill`, (p, v) => { p.killHeal += v; }], crit: [(v) => `+${pct(v)} crit chance`, (p, v) => { p.crit += v; }], critMul: [(v) => `+${pct(v)} crit damage`, (p, v) => { p.critMul += v; }], thorns: [(v) => `+${v} thorns`, (p, v) => { p.thorns += v; }],
  chill: [(v) => `${pct(v)} chance to freeze foes you hit`, (p, v) => { p.chill += v; }], burn: [(v) => `your hits burn (+${v})`, (p, v) => { p.burn += v; }], heartDrop: [(v) => `+${pct(v)} heart drops`, (p, v) => { p.heartDrop += v * 0.012; }],
  dashCd: [(v) => `dash back ${pct(v)} sooner`, (p, v) => { p.dashCd *= 1 - v; }], burstCd: [(v) => `burst back ${pct(v)} sooner`, (p, v) => { p.burstCd *= 1 - v; }], specMul: [(v) => `special back ${pct(v)} sooner`, (p, v) => { p.specMul *= 1 - v; }],
  ...Object.fromEntries(Object.entries({ dmgMul: 'damage', speed: 'speed', fireRate: 'attack speed', area: 'area', xpMul: 'XP', pickup: 'pickup range', rageGain: 'rage', ultGain: 'ultimate charge', kbMul: 'knockback', range: 'range', rageDur: 'rage time' }).map(([k, w]) => [k, [(v) => `${v < 0 ? '−' : '+'}${pct(Math.abs(v))} ${w}`, (p, v) => { p[k] *= 1 + v; }]])),
};
export function stat(id, rar, icon, name, S, more = {}) { const L = Object.entries(S); return { id, rar, max: 4, icon, name, desc: cap(L.map(([k, v]) => STAT[k][0](v)).join(', ')) + '.', apply: (G, p) => { for (const [k, v] of L) STAT[k][1](p, v); }, ...more }; }
export function when(id, rar, icon, name, v, text, ok, more = {}) { return { id, rar, max: 3, icon, name, desc: `+${pct(v)} damage ${text}, per level.`, apply: () => {}, hooks: { dmg: (G, d, e, o, n) => (ok(G, e, o) ? d * (1 + v * n) : d) }, ...more }; }
export function soft(id, rar, icon, name, v, text, ok, more = {}) { return { id, rar, max: 3, icon, name, desc: `Take ${pct(v)} less damage ${text}, per level.`, apply: () => {}, hooks: { hurt: (G, d, n) => (ok(G) ? d * Math.max(0.25, 1 - v * n) : d) }, ...more }; }
