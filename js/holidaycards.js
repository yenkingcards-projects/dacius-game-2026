// Holiday cards: dealt only while their event is on (cards.js avail, deck.js pool). `holiday` is a HOLIDAYS key (holidays.js).
// Same fields and hooks as perks.js. To add a holiday, append its cards here with its id.
import { TAU, rand, pick } from './util.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';

const U = (G) => G.p.baseDmg * (1 + 0.08 * (G.lvl - 1)); // one honest hit at this hero level
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (G, s, c = '#ffe23a') => G.text(G.p.x, G.p.y - 36 - G.p.zs, 0, c, true, s);
const XMAS = ['#e03c32', '#5cc44c', '#ffd24c', '#fbf6ea'];
const zAt = (G, q) => G.world.zAt(q.x, q.y);
function near(G, at, r, ok = () => true) { // nearest foe to a point
  let best = null, bd = r;
  G.near(at.x, at.y, r, (e) => { const d = dist(e, at); if (!e.golden && !e.prop && d < bd && ok(e)) { bd = d; best = e; } });
  return best;
}
const draw = (G, c, ch, q, size, up = 0) => { c.font = `${size}px Rubik`; c.textAlign = 'center'; itext(c, ch, q.x, q.y - zAt(G, q) - up); };
const open = (G) => G.endTimer <= 0;

export const HOLIDAY_CARDS = [
  // ── common ──
  { id: 'xm_stocking', rar: 'common', max: 3, icon: '🧦', name: 'Stocking Stuffer', desc: 'Every level starts with a full stocking: a heart, a golden duck and some XP. One more of each per level.',
    hooks: { level(G, n) { const p = G.p; for (let i = 0; i < n; i++) for (const k of ['heart', 'duck', 'xp']) G.pickups.push({ k, x: p.x + rand(-40, 40), y: p.y + rand(-30, 30), v: k === 'heart' ? 25 : k === 'xp' ? 8 + G.lvl * 2 : 1, mag: false, t: 0 }); } } },
  { id: 'xm_cocoa', rar: 'common', max: 3, icon: '☕', name: 'Hot Cocoa', desc: 'Your burst warms you up: heal 2 HP a second for 4 seconds. +1 HP per level.',
    hooks: { burst(G) { G.pk.cocoa = G.time + 4; }, tick(G, dt, n) { if (!(G.pk.cocoa > G.time)) return; G.heal((1 + n) * dt, true); if (Math.random() < 0.12) G.spark(G.p.x + rand(-6, 6), G.p.y - 24, 1, '#fbf6ea', 8, 0.7, 2, false, -24); } } },
  { id: 'xm_nice', rar: 'common', max: 3, icon: '📜', name: 'Nice List', desc: 'Every 5 seconds without a scratch: +5% damage per level, up to 4 times. One hit and you start over.',
    hooks: { tick(G, dt) { const k = G.pk, a = Math.floor((k.nice || 0) / 5); k.nice = Math.min(20, (k.nice || 0) + dt); if (Math.floor(k.nice / 5) > a) { say(G, `📜 NICE ×${a + 1}`, '#7aff8a'); sfx.tick(); } }, hurt(G, d) { G.pk.nice = 0; return d; }, dmg: (G, d, e, o, n) => d * (1 + 0.05 * n * Math.floor((G.pk.nice || 0) / 5)) } },
  { id: 'xm_coal', rar: 'common', max: 3, icon: '🪨', name: 'Lump of Coal', desc: 'Your burst throws 5 hot coals that set foes on fire. +2 coals per level.',
    hooks: { burst(G, n) { const p = G.p, L = G.pk.coal || (G.pk.coal = []), c = 3 + 2 * n, a0 = rand(TAU); for (let i = 0; i < c; i++) { const a = a0 + (i / c) * TAU; L.push({ x: p.x, y: p.y, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0.6 }); } },
      tick(G, dt) { const L = G.pk.coal; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; const e = near(G, q, 14); if (e) { G.hurt(e, U(G) * 2, { kb: 60 }); e.burnT = 3; e.burnDps = Math.max(e.burnDps || 0, U(G) * 2); } if (e || q.t <= 0) { L.splice(i, 1); G.burst(q.x, q.y, 5, '#ff8a3a', 50, 0.3); } } },
      draw(G, c) { for (const q of G.pk.coal || []) draw(G, c, '🪨', q, 8, Math.sin(q.t * 5.2) * 14); } } },
  { id: 'xm_eggnog', rar: 'common', max: 4, icon: '🥛', name: 'Extra Thick Eggnog', desc: '+18 max HP, and hearts heal you 40% more per level.', apply: (G, p) => { p.maxHp += 18; p.hp += 18; },
    hooks: { grab(G, k, n) { if (k.k === 'heart') G.heal(k.v * 0.4 * n, true); } } },
  { id: 'xm_bells', rar: 'common', max: 3, icon: '🔔', name: 'Sleigh Bells', desc: '+6% speed. Your dash jingles and staggers everyone close for half a second. Wider per level.', apply: (G, p) => { p.speed *= 1.06; },
    hooks: { dash(G, n) { const p = G.p, r = 34 + 14 * n; G.near(p.x, p.y, r + 12, (e) => { if (!e.boss && !e.golden && dist(e, p) < r + e.r) e.stag = Math.max(e.stag || 0, G.time + 0.5); }); G.ring(p.x, p.y, r, '#ffd24c'); sfx.tick(); } } },
  // ── rare ──
  { id: 'xm_mistletoe', rar: 'rare', max: 3, icon: '🌿', name: 'Mistletoe', desc: 'Every 8 seconds the closest foe falls in love and stops to stare. Beat it while it dreams: heal 5% per level.',
    hooks: { tick(G, dt) { const k = G.pk; k.mis = (k.mis ?? 3) - dt; if (k.mis > 0) return; const e = near(G, G.p, 170, (o) => !o.boss); if (!e) return; k.mis = 8; k.love = e; e.frz = Math.max(e.frz || 0, G.time + 4); k.loveT = G.time + 4; G.text(e.x, e.y - e.hy - 14, 0, '#ff9ad0', true, '❤️'); sfx.heart(); },
      kill(G, e, n) { if (G.pk.love === e && G.pk.loveT > G.time) G.heal(G.p.maxHp * 0.05 * n); },
      draw(G, c) { const e = G.pk.love; if (!e || e.dead || G.pk.loveT < G.time) return; draw(G, c, '🌿', e, 9, e.hy * 2 + 8 + Math.sin(G.time * 5) * 2); } } },
  { id: 'xm_lights', rar: 'rare', max: 3, icon: '💡', name: 'Tangled Lights', desc: 'A loop of fairy lights hangs around you and zaps any foe that crosses it, twice a second. Hotter per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.lit = (k.lit || 0) - dt; if (k.lit > 0) return; k.lit = 0.5; const r = 42 * p.area; G.near(p.x, p.y, r + 16, (e) => { const d = dist(e, p); if (d > r - 16 && d < r + e.r + 8) G.hurt(e, U(G) * (0.5 + 0.6 * n), { color: pick(XMAS), kb: 20, noText: Math.random() < 0.6 }); }); },
      draw(G, c) { const p = G.p, r = 42 * p.area, N = 14, y0 = p.y - p.zs; c.strokeStyle = '#2c7d3e'; c.lineWidth = 1; c.beginPath(); c.ellipse(p.x, y0, r, r * 0.62, 0, 0, TAU); c.stroke(); for (let i = 0; i < N; i++) { const a = (i / N) * TAU + G.time * 0.4; c.fillStyle = XMAS[(i + Math.floor(G.time * 2)) % 4]; c.fillRect(Math.round(p.x + Math.cos(a) * r) - 1, Math.round(y0 + Math.sin(a) * r * 0.62) - 1, 3, 3); } } } },
  { id: 'xm_naughty', rar: 'rare', max: 3, icon: '📝', name: 'Naughty List', desc: 'Every 7 seconds the toughest foe nearby goes on the list: it takes +40% damage per level and drops double XP.',
    hooks: { tick(G, dt) { const k = G.pk; k.nty = (k.nty ?? 2) - dt; if (k.nty > 0) return; let e = null; G.near(G.p.x, G.p.y, 190, (o) => { if (!o.golden && !o.prop && !o.naughty && (!e || o.maxHp > e.maxHp)) e = o; }); if (G.boss && !G.boss.naughty && dist(G.boss, G.p) < 260) e = G.boss; if (!e) return; k.nty = 7; e.naughty = true; G.text(e.x, e.y - e.hy - 14, 0, '#ff6a5a', true, 'NAUGHTY!'); },
      dmg: (G, d, e, o, n) => (e.naughty ? d * (1 + 0.4 * n) : d), kill(G, e) { if (e.naughty && e.xp) G.dropXp(e.x, e.y, e.xp); },
      draw(G, c) { for (const e of G.enemies) if (e.naughty && !e.dead) draw(G, c, '📝', e, 8, e.hy * 2 + 8); } } },
  { id: 'xm_carol', rar: 'rare', max: 3, icon: '🎶', name: 'Carol Singers', desc: 'Every 22 kills you burst into song: foes around you are stunned for 1.2 seconds and hurt. Louder per level.',
    hooks: { kill(G, e, n) { const k = G.pk; k.carol = (k.carol || 0) + 1; if (k.carol % 22) return; k.sing = 1; }, tick(G, dt, n) { const k = G.pk, p = G.p; if (!k.sing) return; k.sing = 0; const r = (70 + 20 * n) * p.area; G.clap(r, U(G) * (1 + n), 1.2, true); G.ring(p.x, p.y, r, '#ffd24c'); for (let i = 0; i < 4; i++) G.note(p.x + rand(-30, 30), p.y - rand(20, 40)); say(G, pick(['🎶 FA LA LA!', '🎶 LA LA QUACK!', '🎶 HO HO HO!']), '#7aff8a'); sfx.level(); } } },
  { id: 'xm_elephant', rar: 'rare', max: 3, icon: '🎁', name: 'White Elephant', desc: 'Elites you beat leave a wrapped present. It could be anything. Usually good. 25% bigger per level.',
    hooks: { kill(G, e, n) { if (!e.elite || e.boss) return; const L = G.pk.pres || (G.pk.pres = []); L.push({ x: e.x, y: e.y, lv: G.levelIdx }); if (L.length > 6) L.shift(); },
      tick(G, dt, n) { const L = G.pk.pres, p = G.p; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; if (q.lv !== G.levelIdx) { L.splice(i, 1); continue; } if (dist(q, p) > 15) continue; L.splice(i, 1); const m = 0.75 + 0.25 * n; sfx.card(); G.burst(q.x, q.y - 6, 14, pick(XMAS), 90, 0.5);
        const r = Math.random(); if (r < 0.3) { G.heal(p.maxHp * 0.2 * m); say(G, '🎁 COOKIES!', '#7aff8a'); } else if (r < 0.55) { G.dropXp(q.x, q.y, (12 + G.lvl * 3) * m); say(G, '🎁 XP!'); } else if (r < 0.75) { G.pickups.push({ k: 'scale', x: q.x, y: q.y, v: 1, mag: true, t: 0 }); say(G, '🎁 TREASURE!', '#3affc0'); } else if (r < 0.9) { G.ult = Math.min(100, G.ult + 25 * m); say(G, '🎁 BATTERIES!', '#86e4ff'); } else { G.aoe(q.x, q.y, 70 * m, U(G) * 10 * m, 240); G.ring(q.x, q.y, 70 * m, '#ff8a3a'); G.shake = 6; say(G, '🎁 …A BOMB?!', '#ff8a5a'); sfx.boom(); } } },
      draw(G, c) { for (const q of G.pk.pres || []) draw(G, c, '🎁', q, 13, 2 + Math.abs(Math.sin(G.time * 4 + q.x)) * 3); } } },
  { id: 'xm_icicle', rar: 'rare', max: 3, icon: '🧊', name: 'Falling Icicles', desc: 'Critical hits drop an icicle on the same foe half a second later. It hurts and slows. Sharper per level.', apply: (G, p) => { p.crit += 0.04; },
    hooks: { hit(G, e, d, o) { const k = G.pk; if (!o.crit || o.ice || k.iceCd > G.time) return; k.iceCd = G.time + 0.18; (k.ice || (k.ice = [])).push({ e, x: e.x, y: e.y, t: 0.45 }); },
      tick(G, dt, n) { const L = G.pk.ice; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; if (!q.e.dead) { q.x = q.e.x; q.y = q.e.y; } if (q.t > 0) continue; L.splice(i, 1); if (!q.e.dead) { G.hurt(q.e, U(G) * (1.5 + 1.5 * n), { ice: true, color: '#86e4ff' }); if (!q.e.boss) q.e.slowE = G.time + 2; } G.burst(q.x, q.y - 6, 6, '#c8f4ff', 60, 0.35); } },
      draw(G, c) { for (const q of G.pk.ice || []) { const x = Math.round(q.x), y = Math.round(q.y - zAt(G, q) - 14 - q.t * 150); c.fillStyle = '#1d1420'; c.beginPath(); c.moveTo(x - 4, y - 13); c.lineTo(x + 4, y - 13); c.lineTo(x, y + 2); c.fill(); c.fillStyle = '#86e4ff'; c.beginPath(); c.moveTo(x - 3, y - 12); c.lineTo(x + 3, y - 12); c.lineTo(x, y); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - 2, y - 12, 1, 6); } } } },
  { id: 'xm_nose', rar: 'rare', max: 3, icon: '🔴', name: 'Red Nose', desc: 'Every 5 seconds your nose lights up and fires a red beam through the closest foe and all behind it. Brighter per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.nose = (k.nose ?? 2) - dt; if (k.nose > 0) return; const e = near(G, p, 180) || (G.boss && dist(G.boss, p) < 200 ? G.boss : null); if (!e) return; k.nose = 5; const a = Math.atan2(e.y - p.y, e.x - p.x), ids = new Set(), ca = Math.cos(a), sa = Math.sin(a); for (let i = 1; i <= 13; i++) G.meleeHit(p.x + ca * i * 17, p.y + sa * i * 17, 12, U(G) * (2 + 2 * n), 60, { ids, quiet: true }); const y = p.y - 24 - p.zs; G.bolts.push({ pts: [[p.x, y], [p.x + ca * 220, y + sa * 220 + 14]], t: 0.22, c: '#ff3a3a', w: 5 }); sfx.skill(); } } },
  // ── epic ──
  { id: 'xm_fruitcake', rar: 'epic', max: 3, icon: '🍰', name: 'Indestructible Fruitcake', desc: 'Every 7 seconds you hurl a fruitcake. It bounces off 5 foes and nobody wants to keep it. +2 bounces per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.fcT = (k.fcT ?? 3) - dt; const f = k.fc;
      if (!f) { if (k.fcT > 0) return; const e = near(G, p, 200) || (G.boss && dist(G.boss, p) < 220 ? G.boss : null); if (!e) return; k.fcT = 7; k.fc = { x: p.x, y: p.y, e, n: 3 + 2 * n, t: 3, ids: new Set(), a: 0 }; sfx.whoosh(); return; }
      f.t -= dt; f.a += dt * 12; const d = dist(f.e, f) || 1; f.x += (f.e.x - f.x) / d * 320 * dt; f.y += (f.e.y - f.y) / d * 320 * dt;
      if (d < f.e.r + 8) { G.hurt(f.e, U(G) * (3 + 2 * n), { kb: 180, kbA: Math.atan2(f.e.y - f.y, f.e.x - f.x) }); G.burst(f.x, f.y - 6, 6, '#c8783a', 80, 0.4); sfx.hit(); f.ids.add(f.e); const o = --f.n > 0 && near(G, f, 150, (q) => !f.ids.has(q)); if (o) f.e = o; else k.fc = null; } else if (f.t <= 0 || f.e.dead) k.fc = null; },
      level(G) { G.pk.fc = null; }, draw(G, c) { const f = G.pk.fc; if (f) draw(G, c, '🍰', f, 14, 6 + Math.abs(Math.sin(f.a)) * 8); } } },
  { id: 'xm_workshop', rar: 'epic', max: 3, icon: '🛠️', name: 'Toy Workshop', desc: 'Every 14 seconds an elf builds you a toy that shoots for 6 seconds. 2 seconds sooner per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.toy = (k.toy ?? 4) - dt; if (k.toy > 0 || !near(G, p, 200) && !G.boss) return; k.toy = 16 - 2 * n; G.gad.push({ k: 'turret', x: p.x + rand(-24, 24), y: p.y + rand(-10, 16), t: 6, ft: 0, col: '#5cc44c' }); say(G, '🛠️ TOY DONE!', '#7aff8a'); sfx.card(); } } },
  { id: 'xm_wind', rar: 'epic', max: 2, icon: '🌬️', name: 'North Wind', desc: 'Get hit and the North Wind blows every foe away and slows them for 3 seconds. 9s cooldown, 3s less per level.',
    hooks: { hurt(G, d, n) { const k = G.pk, p = G.p; if (k.wind > G.time || d <= 0) return d; k.wind = G.time + 12 - 3 * n; const r = 130 * p.area; G.near(p.x, p.y, r + 12, (e) => { const q = dist(e, p); if (e.boss || e.golden || e.prop || q > r + e.r) return; const f = e.elite ? 160 : 380; e.kx += (e.x - p.x) / (q || 1) * f; e.ky += (e.y - p.y) / (q || 1) * f; e.slowE = G.time + 3; }); for (let i = 0; i < 24; i++) { const a = rand(TAU); G.spark(p.x, p.y - 8, 1, '#e8faff', 0, 0.6, 3, true, 0, Math.cos(a) * 190, Math.sin(a) * 130); } G.ring(p.x, p.y, r, '#c8f4ff'); sfx.whoosh(); return d; } } },
  { id: 'xm_house', rar: 'epic', max: 3, icon: '🏠', name: 'Gingerbread House', desc: 'Every 16 seconds a cosy house pops up for 7 seconds. Inside: hits hurt 50% less and you heal 2% a second per level.',
    hooks: { level(G) { G.pk.hs = null; }, tick(G, dt, n) { const k = G.pk, p = G.p; k.hsT = (k.hsT ?? 5) - dt; if (k.hsT <= 0 && open(G)) { k.hsT = 16; k.hs = { x: p.x, y: p.y, t: 7 }; G.burst(p.x, p.y, 14, '#e0a050', 80, 0.5); sfx.grow(); } const h = k.hs; if (!h) return; h.t -= dt; h.in = dist(h, p) < 32; if (h.in) G.heal(p.maxHp * 0.02 * n * dt, true); if (h.t <= 0) k.hs = null; },
      hurt: (G, d) => (G.pk.hs && G.pk.hs.in ? d * 0.5 : d),
      draw(G, c) { const h = G.pk.hs; if (!h) return; const y = h.y - zAt(G, h); c.strokeStyle = h.in ? '#7aff8a' : '#ffd24c'; c.lineWidth = 2; c.beginPath(); c.ellipse(h.x, y, 32, 20, 0, 0, TAU); c.stroke(); c.globalAlpha = h.t < 1.5 && Math.sin(G.time * 20) > 0 ? 0.4 : 1; draw(G, c, '🏠', { x: h.x, y: h.y - 16 }, 24); c.globalAlpha = 1; } } },
  // ── legendary ──
  { id: 'xm_twelve', rar: 'legendary', max: 2, icon: '🎄', name: 'Twelve Days', desc: 'Every 12th hit you land throws 12 ornaments in every direction. Harder per level.',
    hooks: { hit(G, e, d, o, n) { const k = G.pk; if (k.twelving || o.noText) return; k.tw = (k.tw || 0) + 1; if (k.tw < 12 || k.twCd > G.time) return; k.tw = 0; k.twCd = G.time + 0.5; k.twelving = true; const p = G.p; for (let i = 0; i < 12; i++) G.bullet(p.x, p.y - 11, (i / 12) * TAU, 0.5 + 0.6 * n, p.zs, false, { look: 'bauble', pierce: 2 }); k.twelving = false; say(G, '🎄 ×12!', '#7aff8a'); } } },
  { id: 'xm_sleigh', rar: 'legendary', max: 2, icon: '🛷', name: 'Special Delivery', desc: 'Every 16 seconds a sleigh flies over and drops a line of presents on your foes. They explode. Faster per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.slT = (k.slT ?? 5) - dt; const s = k.sl;
      if (s) { s.x += s.d * 380 * dt; if (Math.abs(s.x - s.lx) > 34) { s.lx = s.x; if (Math.abs(s.x - p.x) < 230) G.duckBombs.push({ x: s.x, y: s.y + rand(-22, 22), t: 0.5, spr: 'drop_gift' }); } if ((s.x - s.ex) * s.d > 0) k.sl = null; return; }
      if (k.slT > 0 || !open(G)) return; const e = near(G, p, 220) || G.boss; if (!e) return; k.slT = 19 - 3 * n; const d = Math.random() < 0.5 ? 1 : -1; k.sl = { x: p.x - d * 330, lx: p.x - d * 330, ex: p.x + d * 330, y: e.y, d }; say(G, '🛷 HO HO QUACK!', '#ff8a7a'); sfx.level(); },
      level(G) { G.pk.sl = null; }, draw(G, c) { const s = G.pk.sl; if (!s) return; c.save(); c.translate(Math.round(s.x), Math.round(s.y - 80 + Math.sin(G.time * 6) * 4)); c.scale(s.d, 1); c.font = '24px Rubik'; c.textAlign = 'center'; itext(c, '🛷', 0, 0); c.font = '18px Rubik'; itext(c, '🦌', 26, -3); itext(c, '🦌', 44, -5); c.restore(); } } },
  { id: 'xm_miracle', rar: 'legendary', max: 1, icon: '🌠', name: 'Christmas Miracle', desc: 'Once per run, the hit that would finish you heals you to full instead, and every foe freezes for 4 seconds.',
    hooks: { hurt(G, d) { const k = G.pk, p = G.p; if (k.mira || d < p.hp) return d; k.mira = true; p.hp = p.maxHp; p.inv = 2; for (const e of G.enemies) if (!e.boss && !e.golden) e.frz = G.time + 4; G.ring(p.x, p.y, 160, '#ffd24c'); G.burst(p.x, p.y - 10, 50, '#fff6c0', 180, 1); G.shake = 8; say(G, '🌠 CHRISTMAS MIRACLE!'); sfx.infinite(); return 0; } } },
].map((c) => ({ holiday: 'christmas', apply: () => {}, ...c }));
