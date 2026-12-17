// Hook cards and Hell modifiers: cards whose effect is a little rule instead of a stat. cards.js adds both lists to CARDS.
// A card here has the usual fields plus `hooks`: functions the run calls while you own the card (n = copies you own).
//   tick(G, dt, n)        every frame            kill(G, e, n)       a foe died
//   dmg(G, d, e, o, n)    returns your damage    hit(G, e, d, o, n)  damage landed
//   hurt(G, d, n)         returns damage taken, 0 blocks it
//   dash / burst / spec / ult (G, n)             the moment you use that move
//   spawn(G, e, n)        a foe appeared (change it)     level(G, n) / clear(G, n)  a level starts / is cleared
//   grab(G, k, n)         a pickup was taken (k.k = xp, duck, scale, heart, chest, ing)
//   over(G, a, n)         healing that went past full health
//   draw(G, ctx, n)       under the actors
// G.pk is a free bag for a card's own state. Modifiers (rar 'mod') also have `pay`: extra currency % when picked before a run.
import { TAU, rand, pick, clamp } from './util.js';
import { text as itext } from './icons.js';
import { sfx } from './audio.js';

const U = (G) => G.p.baseDmg * (1 + 0.08 * (G.lvl - 1)); // one honest hit at this hero level, before damage cards
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(G, x, y, r, not) {
  let best = null, bd = r;
  G.near(x, y, r, (e) => { const d = Math.hypot(e.x - x, e.y - y); if (e !== not && !e.golden && d < bd) { bd = d; best = e; } });
  return best;
}
const say = (G, s, c = '#ffe23a') => G.text(G.p.x, G.p.y - 36 - G.p.zs, 0, c, true, s);
const calm = (G) => !!(G.shrine && G.shrine.away) || G.endTimer > 0; // safe in a shrine: no pranks
const chill = (G) => { const p = G.p; if (p.hp > p.maxHp * 0.08) p.hp -= p.maxHp * 0.04; };
// the sedan, side on, nose to the right
function R4(c) { const r = (x, y, w, h, k) => { c.fillStyle = k; c.fillRect(x, y, w, h); }; r(-13, -8, 26, 7, '#1d1420'); r(-8, -13, 15, 6, '#1d1420'); r(-12, -7, 24, 5, '#c8ccd4'); r(-12, -7, 24, 1, '#f4f6fa'); r(-7, -12, 13, 5, '#aeb4c0'); r(-6, -11, 5, 4, '#6ac0e8'); r(0, -11, 5, 4, '#6ac0e8'); r(11, -6, 2, 2, '#ffe9a0'); r(-13, -6, 1, 2, '#e03c32'); for (const x of [-9, 5]) { r(x, -4, 5, 5, '#1d1420'); r(x + 1, -3, 3, 3, '#6f6b80'); } }

export const HOOK_CARDS = [
  // ── COMMON ──
  { id: 'hk_static', rar: 'common', max: 3, icon: '🧦', name: 'Static Socks', desc: 'Walking builds a charge. A full charge zaps 3 foes. More damage per level.',
    hooks: { tick(G, dt, n) {
      const k = G.pk, p = G.p; k.sock = (k.sock || 0) + Math.hypot(p.x - (k.sx ?? p.x), p.y - (k.sy ?? p.y)); k.sx = p.x; k.sy = p.y;
      if (k.sock < 260) return; let at = p, z = 20; const hit = new Set();
      for (let i = 0; i < 3; i++) {
        let e = null, bd = 130; G.near(at.x, at.y, 130, (o) => { const d = dist(o, at); if (!hit.has(o) && !o.golden && d < bd) { bd = d; e = o; } });
        if (!e) break; hit.add(e); G.bolts.push({ pts: [[at.x, at.y - z], [e.x, e.y - e.hy]], t: 0.18, c: '#aee8ff' }); G.hurt(e, U(G) * (2 + 2 * n), { color: '#aee8ff' }); at = e; z = e.hy;
      }
      if (hit.size) { k.sock = 0; sfx.tick(); } } } },
  { id: 'hk_cold', rar: 'common', max: 2, icon: '🧊', name: 'Cold Shoulder', desc: 'Foes that hit you freeze for 2 seconds. Each level freezes longer.',
    hooks: { hurt(G, d, n) { const p = G.p; G.near(p.x, p.y, 46, (e) => { if (!e.boss && !e.golden && dist(e, p) < 46) e.frz = Math.max(e.frz || 0, G.time + 1 + n); }); G.ring(p.x, p.y, 46, '#bfefff'); return d; } } },
  { id: 'hk_paint', rar: 'common', max: 3, icon: '🎨', name: 'Wet Paint', desc: 'Foes you hit stay painted for 3 seconds and take +12% damage per level.',
    hooks: { dmg: (G, d, e, o, n) => (e.paint > G.time ? d * (1 + 0.12 * n) : d), hit(G, e) { if (!(e.paint > G.time)) G.burst(e.x, e.y - e.hy, 3, pick(['#ff5ab0', '#3ac8ff', '#ffe23a']), 40, 0.4); e.paint = G.time + 3; } } },
  { id: 'hk_gem', rar: 'common', max: 3, icon: '💎', name: 'Lucky Strike', desc: 'Critical hits have a 10% chance per level to pop out XP.', apply: (G, p) => { p.crit += 0.03; },
    hooks: { hit(G, e, d, o, n) { if (o.crit && Math.random() < 0.1 * n) G.dropXp(e.x, e.y, 2 + G.lvl * 0.4); } } },
  { id: 'hk_toast', rar: 'common', max: 3, icon: '🍞', name: 'Rocket Toast', desc: 'Your special gives +35% damage for 4 seconds. +15% per level.',
    hooks: { spec(G) { G.pk.toast = G.time + 4; }, dmg: (G, d, e, o, n) => (G.pk.toast > G.time ? d * (1.2 + 0.15 * n) : d) } },
  // ── RARE ──
  { id: 'hk_bubble', rar: 'rare', max: 3, icon: '🫧', name: 'Bubble Wrap', desc: 'A bubble blocks one whole hit. It comes back after 16 seconds, 4 sooner per level.',
    hooks: { hurt(G, d, n) { const k = G.pk; if (k.bubT > G.time) return d; k.bubT = G.time + 20 - 4 * n; G.p.inv = 0.6; G.ring(G.p.x, G.p.y, 26, '#bfefff'); say(G, 'POP!', '#bfefff'); sfx.tick(); return 0; },
      draw(G, c) { if (G.pk.bubT > G.time) return; const p = G.p; c.strokeStyle = '#bfefffaa'; c.lineWidth = 1; c.beginPath(); c.ellipse(p.x, p.y - 10 - p.zs, 14, 17, 0, 0, TAU); c.stroke(); } } },
  { id: 'hk_dice', rar: 'rare', max: 3, icon: '🎲', name: 'Loaded Dice', desc: 'Every 12th hit does 6× damage. 3 hits sooner per level.',
    hooks: { dmg(G, d, e, o, n) { if (o.raw || o.noText) return d; const k = G.pk; k.dice = (k.dice || 0) + 1; if (k.dice < 15 - 3 * n) return d; k.dice = 0; G.text(e.x, e.y - e.hy - 18, 0, '#ffe23a', true, '6×!'); return d * 6; } } },
  { id: 'hk_hotfeet', rar: 'rare', max: 3, icon: '👣', name: 'Hot Feet', desc: 'Dashing leaves a trail of fire for 3 seconds. Hotter per level.',
    hooks: { dash(G) { G.pk.feetT = G.time + 0.2; }, tick(G, dt, n) {
      const k = G.pk, p = G.p, L = k.fires || (k.fires = []);
      if (k.feetT > G.time && (!L.length || dist(L[L.length - 1], p) > 9)) L.push({ x: p.x, y: p.y, t: 3 });
      k.fireT = (k.fireT || 0) - dt; const tick = k.fireT <= 0; if (tick) k.fireT = 0.4;
      for (let i = L.length - 1; i >= 0; i--) { const f = L[i]; f.t -= dt; if (f.t <= 0) { L.splice(i, 1); continue; }
        if (tick) G.near(f.x, f.y, 14, (e) => { if (dist(e, f) < 14 + e.r) { e.burnT = 2; e.burnDps = Math.max(e.burnDps, U(G) * (1 + n)); } });
        if (Math.random() < 0.25) G.spark(f.x + rand(-4, 4), f.y, 1, pick(['#ffcf4a', '#ff7a1a']), 10, 0.4, 3, true, -40); } } } },
  { id: 'hk_skate', rar: 'rare', max: 3, icon: '🛹', name: 'Skate Punk', desc: 'Keep moving to build up to +25% damage per level. Stop and it fades.',
    hooks: { tick(G, dt) { const k = G.pk, p = G.p, mv = Math.hypot(p.x - (k.px ?? p.x), p.y - (k.py ?? p.y)) > 0.3; k.px = p.x; k.py = p.y; k.skate = clamp((k.skate || 0) + (mv ? dt / 4 : -dt), 0, 1); }, dmg: (G, d, e, o, n) => d * (1 + 0.25 * n * (G.pk.skate || 0)) } },
  { id: 'hk_anchor', rar: 'rare', max: 2, icon: '⚓', name: 'Stand Your Ground', desc: 'Stand still for a second: +35% damage per level and hits hurt 25% less.',
    hooks: { tick(G, dt) { const k = G.pk, p = G.p, mv = Math.hypot(p.x - (k.ax ?? p.x), p.y - (k.ay ?? p.y)) > 0.3; k.ax = p.x; k.ay = p.y; k.anch = mv ? 0 : (k.anch || 0) + dt; },
      dmg: (G, d, e, o, n) => (G.pk.anch > 1 ? d * (1 + 0.35 * n) : d), hurt: (G, d) => (G.pk.anch > 1 ? d * 0.75 : d),
      draw(G, c) { if (!(G.pk.anch > 1)) return; c.strokeStyle = '#ffcf4a88'; c.lineWidth = 2; c.beginPath(); c.ellipse(G.p.x, G.p.y - G.p.zs, 16, 7, 0, 0, TAU); c.stroke(); } } },
  { id: 'hk_gnome', rar: 'rare', max: 4, icon: '🍄', name: 'Lawn Gnome Army', desc: 'Plants a mushroom mine every 5 seconds. Foes set it off. Bigger per level.',
    hooks: { tick(G, dt, n) {
      const k = G.pk, p = G.p, L = k.mines || (k.mines = []); k.mineT = (k.mineT ?? 2) - dt;
      if (k.mineT <= 0) { k.mineT = 5; L.push({ x: p.x, y: p.y, lv: G.levelIdx }); if (L.length > 8) L.shift(); }
      for (let i = L.length - 1; i >= 0; i--) { const m = L[i]; if (m.lv !== G.levelIdx) { L.splice(i, 1); continue; } let boom = false; G.near(m.x, m.y, 18, (e) => { if (dist(e, m) < 12 + e.r) { boom = true; return true; } });
        if (boom) { L.splice(i, 1); const r = (34 + 8 * n) * p.area; G.aoe(m.x, m.y, r, U(G) * (3 + 3 * n), 160); G.ring(m.x, m.y, r, '#ff6a5a'); G.burst(m.x, m.y, 12, '#ff8a6a', 100, 0.5); sfx.boom(); } } },
      draw(G, c) { c.font = '10px Rubik'; c.textAlign = 'center'; for (const m of G.pk.mines || []) itext(c, '🍄', m.x, m.y + 2); } } },
  { id: 'hk_piggy', rar: 'rare', max: 3, icon: '🐷', name: 'Piggy Bank', desc: 'Clear a level: +3 currency per level. +1% damage for each coin you carry, up to 30%.',
    hooks: { clear(G, n) { G.scales += 3 * n; }, dmg: (G, d) => d * (1 + Math.min(30, G.scales) / 100) } },
  { id: 'hk_night', rar: 'rare', max: 3, icon: '🌙', name: 'Midnight Snack', desc: 'Every elite you slay gives +3 max HP per level, for good.',
    hooks: { kill(G, e, n) { if (!e.elite) return; G.p.maxHp += 3 * n; G.heal(3 * n, true); G.text(e.x, e.y - 24, 0, '#7aff8a', true, `+${3 * n} max HP`); } } },
  { id: 'hk_storm', rar: 'rare', max: 3, icon: '🌧️', name: 'Rain Check', desc: 'Damage you take is saved up. Your next dash pays it back ×5 per level to everyone near.',
    hooks: { hurt(G, d) { G.pk.rain = (G.pk.rain || 0) + d; return d; }, dash(G, n) { const r = G.pk.rain || 0; if (r < 5) return; G.pk.rain = 0; const p = G.p; G.aoe(p.x, p.y, 80 * p.area, r * 5 * n, 200); G.ring(p.x, p.y, 80 * p.area, '#7ac8ff'); sfx.boom(); } } },
  { id: 'hk_buddy', rar: 'rare', max: 3, icon: '🪨', name: 'Pet Rock', desc: 'Your rock rolls at the closest foe every 4 seconds and never misses. Heavier per level.',
    hooks: { tick(G, dt, n) {
      const k = G.pk, p = G.p; k.rockT = (k.rockT ?? 2) - dt;
      if (!k.rock) { if (k.rockT <= 0) { const e = nearest(G, p.x, p.y, 170); if (e) { k.rock = { x: p.x, y: p.y, e, t: 2, a: 0 }; k.rockT = 4; } } return; }
      const r = k.rock, e = r.e; r.t -= dt; r.a += dt * 14; const d = dist(e, r) || 1; r.x += (e.x - r.x) / d * 260 * dt; r.y += (e.y - r.y) / d * 260 * dt;
      if (d < e.r + 8) { G.hurt(e, U(G) * (5 + 5 * n), { kb: 220, kbA: Math.atan2(e.y - p.y, e.x - p.x) }); G.burst(r.x, r.y, 8, '#b8b0a4', 80, 0.4); sfx.smash(); k.rock = null; } else if (r.t <= 0 || e.dead) k.rock = null; },
      draw(G, c) { const r = G.pk.rock; if (r) { c.font = '12px Rubik'; c.textAlign = 'center'; itext(c, '🪨', r.x, r.y + Math.sin(r.a) * 2); } } } },
  // ── EPIC ──
  { id: 'hk_snow', rar: 'epic', max: 3, icon: '⛄', name: 'Snowball Effect', desc: 'Every 30 kills: +1% damage per level for the rest of the run.',
    hooks: { kill(G, e, n) { const k = G.pk; k.snow = (k.snow || 0) + 1; if (k.snow % 30) return; G.p.dmgMul *= 1 + 0.01 * n; say(G, `⛄ +${n}% damage`, '#dff4ff'); } } },
  { id: 'hk_hole', rar: 'epic', max: 3, icon: '🕳️', name: 'Pocket Black Hole', desc: 'Every 11 seconds a hole drags foes into a pile, then pops. Wider per level.',
    hooks: { tick(G, dt, n) {
      const k = G.pk, p = G.p; k.holeT = (k.holeT ?? 4) - dt; const R = 60 + 18 * n;
      if (!k.hole) { if (k.holeT <= 0) { const e = nearest(G, p.x, p.y, 180); if (e) { k.hole = { x: e.x, y: e.y, t: 2 }; k.holeT = 11; sfx.portal(); } } return; }
      const h = k.hole; h.t -= dt;
      G.near(h.x, h.y, R, (e) => { if (e.boss || e.golden || e.prop) return; const d = dist(e, h); if (d < R && d > 6) { const f = 620 * dt * (e.elite ? 0.4 : 1); e.kx += (h.x - e.x) / d * f; e.ky += (h.y - e.y) / d * f; } });
      if (h.t <= 0) { G.aoe(h.x, h.y, R * 0.7, U(G) * (5 + 4 * n), 120); G.ring(h.x, h.y, R * 0.7, '#b06aff'); G.burst(h.x, h.y, 20, '#b06aff', 120, 0.6); sfx.boom(); k.hole = null; } },
      draw(G, c, n) { const h = G.pk.hole; if (!h) return; const R = 60 + 18 * n; c.fillStyle = '#0a0414'; c.beginPath(); c.ellipse(h.x, h.y, 13, 8, 0, 0, TAU); c.fill(); c.lineWidth = 2; for (let i = 0; i < 3; i++) { const f = (h.t * 1.5 + i / 3) % 1; c.globalAlpha = 1 - f; c.strokeStyle = '#b06aff'; c.beginPath(); c.ellipse(h.x, h.y, 10 + f * R, (10 + f * R) * 0.6, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1; } } },
  { id: 'hk_encore', rar: 'epic', max: 1, icon: '🎤', name: 'Encore', desc: 'Your burst goes off a second time, half a second later.',
    hooks: { burst(G) { if (!G.pk.encoring) G.pk.encore = 0.5; }, tick(G, dt) { const k = G.pk; if (!(k.encore > 0)) return; k.encore -= dt; if (k.encore > 0) return; const cd = G.p.burstCdT; k.encoring = true; G.burstAttack(); k.encoring = false; G.p.burstCdT = cd; } } },
  { id: 'hk_bowl', rar: 'epic', max: 1, icon: '🎳', name: 'Bowling Night', desc: 'Damage left over from a kill carries on to the next closest foe.',
    hooks: { kill(G, e) { const over = -e.hp, k = G.pk; if (!(over > 1) || !isFinite(over) || (k.bowl || 0) > 5) return; const o = nearest(G, e.x, e.y, 90, e); if (!o) return; k.bowl = (k.bowl || 0) + 1; G.bolts.push({ pts: [[e.x, e.y - 6], [o.x, o.y - 6]], t: 0.12, c: '#ffd7a0' }); G.hurt(o, over, { raw: true }); k.bowl--; } } },
  { id: 'hk_snip', rar: 'epic', max: 2, icon: '✂️', name: 'Snip Snip', desc: 'Foes under 12% health drop on the spot. +8% per level. Not bosses.',
    hooks: { hit(G, e, d, o, n) { if (!e.boss && !e.prop && !e.champ && !e.shadow && e.hp > 0 && e.hp < e.maxHp * (0.04 + 0.08 * n)) { e.hp = 0; G.text(e.x, e.y - e.hy - 14, 0, '#ff9ad0', false, 'SNIP!'); } } } },
  { id: 'hk_double', rar: 'epic', max: 2, icon: '🎬', name: 'Double Feature', desc: 'Each ultimate has a 35% chance per level to refill itself halfway.',
    hooks: { ult(G, n) { if (Math.random() < 0.35 * n) { G.ult = 50; say(G, '🎬 DOUBLE FEATURE!'); } } } },
  { id: 'hk_last', rar: 'epic', max: 1, icon: '⏳', name: 'Last Second', desc: 'Drop under 30% HP and time slows for 3 seconds. You heal 15%. 30s cooldown.',
    hooks: { tick(G) { const k = G.pk, p = G.p; if (p.hp > p.maxHp * 0.3 || p.hp <= 0 || k.lastT > G.time) return; k.lastT = G.time + 30; G.slowT = 1.2; G.slowFoes = G.time + 3; G.heal(p.maxHp * 0.15, true); say(G, '⏳ LAST SECOND', '#7affe0'); sfx.heart(); } } },
  { id: 'hk_socks', rar: 'epic', max: 1, icon: '🃏', name: 'One of Everything', desc: '+3% damage for every different card you own.',
    hooks: { dmg: (G, d) => d * (1 + 0.03 * Object.keys(G.owned).length) } },
  // ── LEGENDARY ──
  { id: 'hk_crown', rar: 'legendary', max: 1, icon: '🏆', name: 'Victory Lap', desc: 'Every 100 kills: 5 seconds where nothing can hurt you and you hit twice as hard.',
    hooks: { kill(G) { const k = G.pk; k.lap = (k.lap || 0) + 1; if (k.lap % 100) return; k.lapT = G.time + 5; say(G, '🏆 VICTORY LAP!'); sfx.infinite(); }, hurt: (G, d) => (G.pk.lapT > G.time ? 0 : d), dmg: (G, d) => (G.pk.lapT > G.time ? d * 2 : d),
      tick(G) { if (G.pk.lapT > G.time && Math.random() < 0.6) G.spark(G.p.x + rand(-10, 10), G.p.y - rand(0, 20), 1, pick(['#ffe23a', '#ff6ad8', '#3ac8ff']), 20, 0.6, 2, true, -40); } } },
  { id: 'hk_copy', rar: 'legendary', max: 1, icon: '🖨️', name: 'Photocopier', desc: 'Every third card you take is copied: you get it twice.',
    hooks: {} }, // handled in Game.take
  // ── TRADE-OFFS ──
  { id: 'deal_snake', rar: 'deal', max: 1, icon: '🐍', name: 'Confused Snake', desc: 'Every hit rolls between 40% and 240% damage.', hooks: { dmg: (G, d) => d * rand(0.4, 2.4) } },
  { id: 'deal_basket', rar: 'deal', max: 1, icon: '🧺', name: 'All Eggs, One Basket', desc: '+12% damage per maxed-out card. Cards you have not taken yet show up half as often.', apply: (G) => { G.basket = true; }, hooks: { dmg: (G, d) => d * (1 + 0.12 * (G.maxed || 0)) } },
  { id: 'deal_shy', rar: 'deal', max: 1, icon: '🙈', name: 'Too Cool for Ultimates', desc: '+45% damage. Your ultimate never charges again.', apply: (G, p) => { p.dmgMul *= 1.45; p.ultGain = 0; G.ult = 0; } },
  { id: 'deal_sandwich', rar: 'deal', max: 1, icon: '🥪', name: 'Giant Sandwich', desc: '+80% max HP and a full heal. You are 12% slower.', apply: (G, p) => { p.maxHp *= 1.8; p.hp = p.maxHp; p.speed *= 0.88; } },
  // ── SECOND BATCH: common ──
  { id: 'hk_balloon', rar: 'common', max: 3, icon: '🎈', name: 'Balloon Animals', desc: '1 in 8 foes you beat floats up as a balloon and pops on its friends. Bigger pop per level.',
    hooks: { kill(G, e) { if (e.boss || e.prop || Math.random() > 0.125) return; const L = G.pk.ball || (G.pk.ball = []); if (L.length < 10) L.push({ x: e.x, y: e.y, t: 1.1 }); },
      tick(G, dt, n) { const L = G.pk.ball; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t -= dt; if (b.t > 0) continue; L.splice(i, 1); const r = (36 + 8 * n) * G.p.area; G.aoe(b.x, b.y, r, U(G) * (3 + 3 * n), 130); G.ring(b.x, b.y, r, '#ff6a8a'); G.burst(b.x, b.y - 18, 10, pick(['#ff6a8a', '#7ac8ff', '#ffe23a']), 110, 0.5); sfx.smash(); } },
      draw(G, c) { for (const b of G.pk.ball || []) { c.font = '13px Rubik'; c.textAlign = 'center'; itext(c, '🎈', b.x + Math.sin(b.t * 9) * 2, b.y - (1.1 - b.t) * 20); } } } },
  { id: 'hk_list', rar: 'common', max: 3, icon: '📝', name: 'Shopping List', desc: 'Pick up 20 things and your next hit does 8× damage. +4× per level.',
    hooks: { grab(G) { const k = G.pk; k.list = (k.list || 0) + 1; if (k.list === 20) { say(G, '📝 LIST DONE!'); sfx.card(); } }, dmg(G, d, e, o, n) { const k = G.pk; if (!(k.list >= 20) || o.raw || o.noText) return d; k.list = 0; const m = 4 + 4 * n; G.text(e.x, e.y - e.hy - 18, 0, '#7aff9a', true, `${m}×!`); return d * m; } } },
  { id: 'hk_bell', rar: 'common', max: 2, icon: '🔔', name: 'Dinner Bell', desc: 'Every 15 seconds a bell calls all nearby loot to you and heals 4 HP. Rings 5 seconds sooner per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.bell = (k.bell ?? 6) - dt; if (k.bell > 0) return; k.bell = 20 - 5 * n; let any = 0; for (const q of G.pickups) if (!q.run && q.k !== 'chest' && dist(q, p) < 320 && G.world.hAt(q.x, q.y) === p.lv) { q.mag = true; any++; } G.heal(4, true); if (any) { G.ring(p.x, p.y, 120, '#ffd24c'); say(G, '🔔 DING!'); sfx.tick(); } } } },
  { id: 'hk_honey', rar: 'common', max: 1, icon: '🍯', name: 'Sticky Honey', desc: 'Your hits slow foes by 40% for 1.5 seconds. Slowed foes take +10% damage.',
    hooks: { hit(G, e) { if (!e.boss && !e.golden) e.slowE = G.time + 1.5; }, dmg: (G, d, e) => (e.slowE > G.time ? d * 1.1 : d) } },
  { id: 'hk_stairs', rar: 'common', max: 3, icon: '🪜', name: 'King of the Stairs', desc: 'On raised ground: +18% damage per level and you heal 1 HP every second.',
    hooks: { dmg: (G, d, e, o, n) => (G.p.lv > 0 ? d * (1 + 0.18 * n) : d), tick(G, dt) { if (G.p.lv > 0) G.heal(dt, true); } } },
  { id: 'hk_salt', rar: 'common', max: 3, icon: '🧂', name: 'Extra Salty', desc: 'The first hit on a fresh foe does +50% damage per level.',
    hooks: { dmg: (G, d, e, o, n) => (e.hp >= e.maxHp ? d * (1 + 0.5 * n) : d) } },
  // ── rare ──
  { id: 'hk_boomer', rar: 'rare', max: 3, icon: '🪃', name: 'Boomerang Lunch', desc: 'Every 4 seconds a boomerang flies out and back, hitting everyone twice. Heavier per level.',
    hooks: { tick(G, dt, n) {
      const k = G.pk, p = G.p; k.bmT = (k.bmT ?? 2) - dt;
      if (!k.bm) { if (k.bmT > 0) return; const e = nearest(G, p.x, p.y, 200); if (!e) return; k.bm = { x: p.x, y: p.y, a: Math.atan2(e.y - p.y, e.x - p.x), t: 0, ids: new Set() }; k.bmT = 4; sfx.whoosh(); return; }
      const b = k.bm, out = b.t < 0.55; b.t += dt; if (out && b.t >= 0.55) b.ids.clear();
      const a = out ? b.a : Math.atan2(p.y - b.y, p.x - b.x); b.x += Math.cos(a) * 300 * dt; b.y += Math.sin(a) * 300 * dt;
      G.near(b.x, b.y, 24, (e) => { if (b.ids.has(e.id) || dist(e, b) > e.r + 14) return; b.ids.add(e.id); G.hurt(e, U(G) * (2.5 + 2.5 * n), { kb: 90, kbA: a }); });
      if ((!out && dist(b, p) < 12) || b.t > 3) k.bm = null; },
      draw(G, c) { const b = G.pk.bm; if (!b) return; c.save(); c.translate(Math.round(b.x), Math.round(b.y - 8)); c.rotate(b.t * 18); c.font = '14px Rubik'; c.textAlign = 'center'; itext(c, '🪃', 0, 5); c.restore(); } } },
  { id: 'hk_twister', rar: 'rare', max: 3, icon: '🌪️', name: 'Pocket Tornado', desc: 'Your burst leaves a tornado that roams for 5 seconds and flings foes about. Stronger per level.',
    hooks: { burst(G) { const p = G.p; (G.pk.tor || (G.pk.tor = [])).push({ x: p.x, y: p.y, a: p.aim, t: 5, h: 0 }); if (G.pk.tor.length > 3) G.pk.tor.shift(); },
      tick(G, dt, n) { const L = G.pk.tor; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t -= dt; if (q.t <= 0) { L.splice(i, 1); continue; } q.a += rand(-3, 3) * dt; q.x += Math.cos(q.a) * 60 * dt; q.y += Math.sin(q.a) * 60 * dt; q.h -= dt; if (q.h > 0) continue; q.h = 0.35;
        G.near(q.x, q.y, 46, (e) => { if (dist(e, q) < 40 + e.r) G.hurt(e, U(G) * (0.8 + 0.8 * n), { kb: 170, kbA: Math.atan2(q.y - e.y, q.x - e.x) + 1.2 }); }); } },
      draw(G, c) { for (const q of G.pk.tor || []) for (let k = 0; k < 6; k++) { c.strokeStyle = k % 2 ? '#e8f4ffcc' : '#a8c4d8cc'; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x + Math.sin(G.time * 9 + k) * 2, q.y - k * 6, 5 + k * 3, 2 + k, 0, G.time * 10 + k, G.time * 10 + k + 4.6); c.stroke(); } } } },
  { id: 'hk_fworks', rar: 'rare', max: 3, icon: '🎆', name: 'Fireworks Show', desc: 'Every 25 kills sets off 5 fireworks over the crowd. +2 per level.',
    hooks: { kill(G, e, n) { const k = G.pk; k.fw = (k.fw || 0) + 1; if (k.fw % 25) return; say(G, '🎆 OOOOH!', '#ff9ad0'); k.fwL = k.fwL || []; for (let i = 0; i < 3 + 2 * n; i++) k.fwL.push({ t: 0.15 + i * 0.16, c: pick(['#ff6ad8', '#3ac8ff', '#ffe23a', '#7aff5a']) }); },
      tick(G, dt) { const L = G.pk.fwL; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const f = L[i]; f.t -= dt; if (f.t > 0) continue; L.splice(i, 1); const p = G.p, o = { x: p.x + rand(-110, 110), y: p.y + rand(-80, 80) }, e = nearest(G, o.x, o.y, 110) || o; G.aoe(e.x, e.y, 42 * p.area, U(G) * 6, 110); G.ring(e.x, e.y, 42 * p.area, f.c); G.burst(e.x, e.y - 16, 18, f.c, 150, 0.8); sfx.boom(); } } } },
  { id: 'hk_call', rar: 'rare', max: 3, icon: '🦆', name: 'Duck Call', desc: 'Every golden duck you pick up calls 5 rubber ducks down on your foes. +3 ducks per level.',
    hooks: { grab(G, k, n) { if (k.k !== 'duck') return; const p = G.p, L = G.pk.call || (G.pk.call = []); for (let i = 0; i < 2 + 3 * n; i++) { const o = { x: p.x + rand(-120, 120), y: p.y + rand(-90, 90) }, e = nearest(G, o.x, o.y, 100) || o; L.push({ x: e.x, y: e.y, t: 0.5 + i * 0.1 }); } },
      tick(G, dt) { const L = G.pk.call; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const d = L[i]; d.t -= dt; if (d.t > 0) continue; L.splice(i, 1); G.aoe(d.x, d.y, 30 * G.p.area, U(G) * 6, 120); G.ring(d.x, d.y, 30, '#ffcc2a'); G.burst(d.x, d.y, 8, '#ffcc2a', 90, 0.4); sfx.quack(); } },
      draw(G, c) { for (const d of G.pk.call || []) { c.font = '13px Rubik'; c.textAlign = 'center'; itext(c, '🦆', d.x, d.y - d.t * 150); } } } },
  { id: 'hk_drum', rar: 'rare', max: 3, icon: '🥁', name: 'Drum Solo', desc: 'Every 10th hit is a drum boom that hits everyone around the foe. 2 hits sooner per level.',
    hooks: { hit(G, e, d, o, n) { const k = G.pk; if (k.drumming || o.noText) return; k.drum = (k.drum || 0) + 1; if (k.drum < 12 - 2 * n) return; k.drum = 0; k.drumming = true; const r = 44 * G.p.area; G.aoe(e.x, e.y, r, U(G) * 4, 100); G.ring(e.x, e.y, r, '#ff8a4a'); G.text(e.x, e.y - e.hy - 16, 0, '#ffb06a', true, 'BOOM!'); sfx.smash(); k.drumming = false; } } },
  { id: 'hk_globe', rar: 'rare', max: 3, icon: '❄️', name: 'Snow Globe', desc: 'Every 7 seconds the 3 closest foes freeze for 2 seconds. +2 foes per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.globe = (k.globe ?? 3) - dt; if (k.globe > 0) return; const L = []; G.near(p.x, p.y, 130, (e) => { if (!e.boss && !e.golden && !e.prop && !(e.frz > G.time) && dist(e, p) < 130) L.push(e); }); if (!L.length) { k.globe = 0.5; return; } k.globe = 7; L.sort((a, b) => dist(a, p) - dist(b, p)); for (const e of L.slice(0, 1 + 2 * n)) { e.frz = G.time + 2; G.bolts.push({ pts: [[p.x, p.y - 14], [e.x, e.y - e.hy]], t: 0.15, c: '#dff6ff' }); G.burst(e.x, e.y - e.hy, 5, '#dff6ff', 50, 0.5); } sfx.tick(); } } },
  { id: 'hk_tea', rar: 'rare', max: 3, icon: '🫖', name: 'Tea Time', desc: 'A teapot appears nearby every 14 seconds. Reach it: heal 12% and hit 30% harder for 6 seconds. +15% per level.',
    hooks: { level(G) { G.pk.tea = null; }, tick(G, dt) { const k = G.pk, p = G.p; k.teaT = (k.teaT ?? 5) - dt; if (!k.tea && k.teaT <= 0) { for (let i = 0; i < 12; i++) { const x = p.x + rand(-90, 90), y = p.y + rand(-70, 70); if (G.world.flowAt(x, y) >= 0 && G.world.hAt(x, y) === p.lv && Math.hypot(x - p.x, y - p.y) > 40) { k.tea = { x, y }; break; } } k.teaT = k.tea ? 14 : 1; }
      if (k.tea && dist(k.tea, p) < 16) { k.tea = null; k.teaB = G.time + 6; G.heal(p.maxHp * 0.12, true); say(G, '🫖 AAAH!', '#c8ffb0'); sfx.heart(); } },
      dmg: (G, d, e, o, n) => (G.pk.teaB > G.time ? d * (1.15 + 0.15 * n) : d),
      draw(G, c) { const q = G.pk.tea; if (!q) return; const z = G.world.zAt(q.x, q.y); c.strokeStyle = '#c8ffb088'; c.lineWidth = 2; c.beginPath(); c.ellipse(q.x, q.y - z, 12, 6, 0, 0, TAU); c.stroke(); c.font = '14px Rubik'; c.textAlign = 'center'; itext(c, '🫖', q.x, q.y - z - 1 + Math.sin(G.time * 4)); } } },
  { id: 'hk_yarn', rar: 'rare', max: 3, icon: '🧶', name: 'Ball of Yarn', desc: 'Your special ties 6 foes together for 6 seconds. Hurt one and the others feel 40% of it. +15% per level.',
    hooks: { spec(G) { const p = G.p, L = []; G.near(p.x, p.y, 170, (e) => { if (!e.golden && !e.prop) L.push(e); }); L.sort((a, b) => dist(a, p) - dist(b, p)); G.pk.yarn = { t: G.time + 6, L: L.slice(0, 6) }; },
      hit(G, e, d, o, n) { const k = G.pk, Y = k.yarn; if (k.yarning || !Y || Y.t < G.time || !isFinite(d) || !Y.L.includes(e)) return; k.yarning = true; for (const q of Y.L) if (q !== e && !q.dead) G.hurt(q, d * (0.25 + 0.15 * n), { raw: true, noText: true }); k.yarning = false; },
      draw(G, c) { const Y = G.pk.yarn; if (!Y || Y.t < G.time) return; const L = Y.L.filter((e) => !e.dead); if (L.length < 2) return; c.strokeStyle = '#ff90c4'; c.lineWidth = 1.5; c.beginPath(); L.forEach((e, i) => (i ? c.lineTo(e.x, e.y - 6 - (e.zs || 0)) : c.moveTo(e.x, e.y - 6 - (e.zs || 0)))); c.closePath(); c.stroke(); } } },
  { id: 'hk_cheese', rar: 'rare', max: 3, icon: '📱', name: 'Say Cheese!', desc: 'Every 9 seconds a camera flash stuns nearby foes for 1.5 seconds. They take +25% damage for 4. +10% per level.',
    hooks: { tick(G, dt) { const k = G.pk, p = G.p; k.snap = (k.snap ?? 4) - dt; if (k.snap > 0 || !nearest(G, p.x, p.y, 90)) return; k.snap = 9; G.near(p.x, p.y, 100, (e) => { if (e.golden || dist(e, p) > 100) return; e.snap = G.time + 4; if (!e.boss) e.stag = G.time + 1.5; }); G.ring(p.x, p.y, 100, '#ffffff'); G.burst(p.x, p.y - 12, 16, '#ffffff', 150, 0.3); say(G, 'CHEESE!', '#ffffff'); sfx.tick(); },
      dmg: (G, d, e, o, n) => (e.snap > G.time ? d * (1.15 + 0.1 * n) : d) } },
  { id: 'hk_ghost', rar: 'rare', max: 3, icon: '👻', name: 'Ghost of You', desc: 'Dashing leaves a ghost behind. A second later it goes BOO and blasts everyone near. Louder per level.',
    hooks: { dash(G) { const p = G.p, L = G.pk.boo || (G.pk.boo = []); L.push({ x: p.x, y: p.y, z: p.zs, t: 1 }); if (L.length > 4) L.shift(); },
      tick(G, dt, n) { const L = G.pk.boo; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const b = L[i]; b.t -= dt; if (b.t > 0) continue; L.splice(i, 1); const r = 50 * G.p.area; G.aoe(b.x, b.y, r, U(G) * (3 + 3 * n), 220); G.ring(b.x, b.y, r, '#d8d0ff'); G.text(b.x, b.y - 24, 0, '#e8e0ff', true, 'BOO!'); sfx.smash(); } },
      draw(G, c) { for (const b of G.pk.boo || []) { c.globalAlpha = 0.5 + Math.sin(b.t * 14) * 0.25; c.font = '17px Rubik'; c.textAlign = 'center'; itext(c, '👻', b.x, b.y - b.z - 2); } c.globalAlpha = 1; } } },
  { id: 'hk_clover', rar: 'rare', max: 3, icon: '🍀', name: 'Four-Leaf Clover', desc: 'Beaten foes have a 2% chance per level to drop a heart, currency or a golden duck.',
    hooks: { kill(G, e, n) { if (e.prop || Math.random() > 0.02 * n) return; const k = pick(['heart', 'scale', 'duck']); G.pickups.push({ k, x: e.x, y: e.y, v: k === 'heart' ? 20 : 1, mag: false, t: 0 }); G.text(e.x, e.y - 22, 0, '#7aff8a', true, '🍀 LUCKY!'); } } },
  // ── epic ──
  { id: 'hk_wish', rar: 'epic', max: 2, icon: '☄️', name: 'Wish Upon a Comet', desc: 'Your ultimate also drops 10 comets on the crowd. +4 per level. They never hurt you.',
    hooks: { ult(G, n) { const L = G.pk.wish || (G.pk.wish = []); for (let i = 0; i < 6 + 4 * n; i++) L.push({ t: 0.3 + i * 0.14, x: 0 }); },
      tick(G, dt) { const L = G.pk.wish; if (!L) return; for (let i = L.length - 1; i >= 0; i--) { const m = L[i], p = G.p; m.t -= dt; if (!m.x && m.t < 0.4) { const o = { x: p.x + rand(-140, 140), y: p.y + rand(-100, 100) }, e = nearest(G, o.x, o.y, 120) || o; m.x = e.x; m.y = e.y; } if (m.t > 0) continue; L.splice(i, 1); G.aoe(m.x, m.y, 46 * p.area, U(G) * 11, 180); G.ring(m.x, m.y, 46 * p.area, '#ffb04a'); G.burst(m.x, m.y, 16, '#ff8a2a', 140, 0.6); G.shake = Math.max(G.shake, 3); sfx.boom(); } },
      draw(G, c) { for (const m of G.pk.wish || []) if (m.x) { const q = Math.max(0, m.t) * 260; c.font = '18px Rubik'; c.textAlign = 'center'; itext(c, '☄️', m.x + q * 0.5, m.y - q); } } } },
  { id: 'hk_mimic', rar: 'epic', max: 3, icon: '📦', name: 'Hungry Box', desc: 'A pet box hops after you and swallows a whole foe every 6 seconds. It burps up XP. 1 second faster per level.',
    hooks: { level(G) { G.pk.box = null; }, tick(G, dt, n) {
      const k = G.pk, p = G.p, b = k.box || (k.box = { x: p.x - 18, y: p.y, cd: 2, e: null }); b.cd -= dt;
      if (b.e && (b.e.dead || dist(b.e, p) > 260 || !G.enemies.includes(b.e))) b.e = null;
      if (!b.e && b.cd <= 0) { let bd = 150; G.near(p.x, p.y, 150, (e) => { const d = dist(e, b); if (!e.boss && !e.elite && !e.golden && !e.prop && !e.champ && !e.shadow && !e.rift && d < bd) { bd = d; b.e = e; } }); }
      const q = b.e || { x: p.x - p.face * 20, y: p.y + 5 }, d = dist(q, b); if (d > 3) { const v = Math.min(d, (b.e ? 260 : Math.max(80, d * 4)) * dt); b.x += (q.x - b.x) / d * v; b.y += (q.y - b.y) / d * v; }
      if (b.e && d < 12) { const e = b.e; b.e = null; b.cd = 7 - n; G.kill(e); G.dropXp(b.x, b.y, 3 + G.lvl * 0.6); G.text(b.x, b.y - 18, 0, '#ffd24c', true, pick(['GULP!', 'BURP!', 'YUM!'])); sfx.smash(); } },
      draw(G, c) { const b = G.pk.box; if (!b) return; const z = G.world.zAt(b.x, b.y), h = Math.abs(Math.sin(G.time * (b.e ? 16 : 7))) * 4; c.fillStyle = '#00000044'; c.beginPath(); c.ellipse(b.x, b.y - z, 7, 3, 0, 0, TAU); c.fill(); c.font = '13px Rubik'; c.textAlign = 'center'; itext(c, '📦', b.x, b.y - z - h); c.fillStyle = '#fff'; c.fillRect(Math.round(b.x - 4), Math.round(b.y - z - h - 8), 3, 3); c.fillRect(Math.round(b.x + 1), Math.round(b.y - z - h - 8), 3, 3); c.fillStyle = '#000'; c.fillRect(Math.round(b.x - 3), Math.round(b.y - z - h - 7), 1, 2); c.fillRect(Math.round(b.x + 2), Math.round(b.y - z - h - 7), 1, 2); } } },
  { id: 'hk_planet', rar: 'epic', max: 3, icon: '🌍', name: 'Heavy Planet', desc: 'Every 12 seconds gravity doubles: foes near you lose 20% of their max HP. Elites and bosses far less. +5% per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.grav = (k.grav ?? 5) - dt; if (k.grav > 0 || !nearest(G, p.x, p.y, 120)) return; k.grav = 12; const f = 0.15 + 0.05 * n, L = []; G.near(p.x, p.y, 150, (e) => { if (!e.golden && !e.prop && dist(e, p) < 150) L.push(e); }); for (const e of L) { G.hurt(e, e.maxHp * f * (e.boss ? 0.04 : e.elite || e.champ ? 0.3 : 1), { raw: true, color: '#9ad0ff' }); if (!e.boss) e.stag = G.time + 0.6; } G.ring(p.x, p.y, 150, '#4390f2'); G.ring(p.x, p.y, 110, '#86e4ff'); G.shake = Math.max(G.shake, 4); sfx.boom(); } } },
  { id: 'hk_valet', rar: 'epic', max: 3, icon: '🚗', name: 'Sedan Valet', desc: 'Every 12 seconds your silver sedan drives through the fight and runs everyone over. Faster service per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p; k.valT = (k.valT ?? 4) - dt;
      if (!k.val) { if (k.valT > 0) return; const e = nearest(G, p.x, p.y, 190); if (!e) return; const s = e.x > p.x ? 1 : -1; k.val = { x: e.x - s * 340, y: e.y, s, t: 2, ids: new Set() }; k.valT = 14 - 2 * n; sfx.honk(); return; }
      const v = k.val; v.t -= dt; v.x += v.s * 360 * dt; if (Math.random() < 0.6) G.spark(v.x - v.s * 16, v.y, 1, '#c8ccd4', 20, 0.5, 3, false, -10);
      G.near(v.x, v.y, 40, (e) => { if (v.ids.has(e.id) || Math.abs(e.x - v.x) > e.r + 20 || Math.abs(e.y - v.y) > e.r + 14) return; v.ids.add(e.id); G.hurt(e, U(G) * (8 + 5 * n), { kb: 300, kbA: v.s > 0 ? -0.5 : Math.PI + 0.5 }); sfx.smash(); }); if (v.t <= 0) k.val = null; },
      draw(G, c) { const v = G.pk.val; if (!v) return; c.save(); c.translate(Math.round(v.x), Math.round(v.y - G.world.zAt(v.x, v.y))); c.scale(v.s * 1.5, 1.5); R4(c); c.restore(); } } },
  { id: 'hk_over', rar: 'epic', max: 3, icon: '⏱️', name: 'Overtime', desc: 'Every kill takes 0.15 seconds off all your cooldowns. +0.1 per level.',
    hooks: { kill(G, e, n) { const p = G.p, s = 0.05 + 0.1 * n; for (const q of ['specCdT', 'dashCdT', 'burstCdT', 'jumpCdT', 'treeCdT']) if (p[q] > 0) p[q] -= s; } } },
  { id: 'hk_band', rar: 'epic', max: 3, icon: '🩹', name: 'Band-Aid Bank', desc: 'Healing past full is saved as a shield, up to 20% of max HP per level.',
    hooks: { over(G, a, n) { G.pk.bank = Math.min(G.p.maxHp * 0.2 * n, (G.pk.bank || 0) + a); }, hurt(G, d) { const k = G.pk, b = Math.min(d, k.bank || 0); if (b <= 0) return d; k.bank -= b; if (d - b <= 0) { G.p.inv = 0.4; G.text(G.p.x, G.p.y - 34, 0, '#ffd8a0', false, '🩹 SAVED'); } return d - b; },
      draw(G, c, n) { const b = G.pk.bank || 0, p = G.p; if (b < 1) return; c.strokeStyle = '#ffd8a0cc'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y - p.zs, 14, 7, 0, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, b / (p.maxHp * 0.2 * n))); c.stroke(); } } },
  // ── legendary ──
  { id: 'hk_drake', rar: 'legendary', max: 2, icon: '🐉', name: 'Baby Dragon', desc: 'It hatched, and it thinks you are its mum. Breathes fire at your foes every 2.5 seconds. Hotter per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p, b = k.drk || (k.drk = { x: p.x, y: p.y, cd: 1, f: 0, a: 0, h: 0 }), gx = p.x + p.face * 22, gy = p.y - 4; b.x += (gx - b.x) * Math.min(1, dt * 4); b.y += (gy - b.y) * Math.min(1, dt * 4); b.cd -= dt;
      if (b.f > 0) { b.f -= dt; b.h -= dt; for (let i = 0; i < 2; i++) { const a = b.a + rand(-0.35, 0.35), s = rand(120, 190); G.spark(b.x, b.y - 22, 1, pick(['#ffcf4a', '#ff7a1a', '#ff4a2a']), 0, 0.45, 4, true, 0, Math.cos(a) * s, Math.sin(a) * s); }
        if (b.h <= 0) { b.h = 0.2; G.near(b.x, b.y, 90, (e) => { if (dist(e, b) > 88 + e.r) return; let q = Math.abs(Math.atan2(e.y - b.y, e.x - b.x) - b.a); if (q > Math.PI) q = TAU - q; if (q > 0.55) return; G.hurt(e, U(G) * (1.5 + 1.5 * n), { color: '#ff9a3a' }); e.burnT = 2.5; e.burnDps = Math.max(e.burnDps, U(G) * 2 * n); }); } }
      else if (b.cd <= 0) { const e = nearest(G, b.x, b.y, 100); if (e) { b.a = Math.atan2(e.y - b.y, e.x - b.x); b.f = 0.8; b.h = 0; b.cd = 3.3; } } },
      draw(G, c) { const b = G.pk.drk; if (!b) return; c.fillStyle = '#00000044'; c.beginPath(); c.ellipse(b.x, b.y - G.p.zs, 7, 3, 0, 0, TAU); c.fill(); c.font = '17px Rubik'; c.textAlign = 'center'; itext(c, '🐉', b.x, b.y - G.p.zs - 14 + Math.sin(G.time * 5) * 2); } } },
  { id: 'hk_redo', rar: 'legendary', max: 1, icon: '🌀', name: 'Do-Over', desc: 'Once per level, a hit that would finish you rewinds you 4 seconds instead.',
    hooks: { level(G) { G.pk.hist = []; G.pk.redo = false; }, tick(G, dt) { const k = G.pk, p = G.p, H = k.hist || (k.hist = []); k.histT = (k.histT || 0) - dt; if (k.histT > 0 || p.jump || p.mv) return; k.histT = 0.25; H.push([p.x, p.y, p.lv, p.hp]); if (H.length > 16) H.shift(); },
      hurt(G, d) { const k = G.pk, p = G.p; if (k.redo || d < p.hp || !k.hist || !k.hist.length) return d; k.redo = true; const [x, y, lv, hp] = k.hist[0]; G.burst(p.x, p.y - 10, 30, '#b07aff', 150, 0.8); p.x = x; p.y = y; p.lv = lv; p.sx = p.ti = undefined; p.hp = Math.max(hp, p.maxHp * 0.4); p.inv = 2; G.slowFoes = G.time + 2; G.ring(x, y, 90, '#b07aff'); say(G, '🌀 DO-OVER!', '#d0a8ff'); sfx.portal(); return 0; } } },
  { id: 'hk_nova', rar: 'legendary', max: 2, icon: '🌟', name: 'Supernova', desc: 'Every 60 hits you go off like a star and blast everyone on screen. 20 hits sooner per level.',
    hooks: { hit(G, e, d, o, n) { const k = G.pk; if (k.novaing || o.noText) return; k.nova = (k.nova || 0) + 1; if (k.nova < 80 - 20 * n) return; k.nova = 0; k.novaing = true; const p = G.p; G.aoe(p.x, p.y, 230, U(G) * 12, 200); k.novaing = false; for (const [r, c] of [[230, '#ffe23a'], [170, '#ffffff'], [110, '#ff9a3a']]) G.ring(p.x, p.y, r, c); G.burst(p.x, p.y - 10, 50, '#ffe9a0', 260, 0.9); say(G, '🌟 SUPERNOVA!'); G.shake = Math.max(G.shake, 6); sfx.infinite(); },
      draw(G, c, n) { const k = (G.pk.nova || 0) / (80 - 20 * n), p = G.p; if (k < 0.5) return; c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,220,90,${(k - 0.5) * 0.5})`; c.beginPath(); c.arc(p.x, p.y - 10 - p.zs, 10 + k * 12, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; } } },
  // ── trade-offs ──
  { id: 'deal_circus', rar: 'deal', max: 1, icon: '🎪', name: 'Circus Act', desc: '+70% attack speed. 1 hit in 4 does nothing at all.', apply: (G, p) => { p.fireRate *= 1.7; }, hooks: { dmg: (G, d, e, o) => (!o.raw && Math.random() < 0.25 ? d * 0.001 : d) } },
  { id: 'deal_early', rar: 'deal', max: 1, icon: '🌅', name: 'Early Bird', desc: '+80% damage for the first 75 seconds of every level. −15% after that.', hooks: { dmg: (G, d) => d * (G.t < 75 ? 1.8 : 0.85) } },
  { id: 'deal_freeze', rar: 'deal', max: 1, icon: '🍨', name: 'Brain Freeze', desc: 'Special, burst and dash come back 45% sooner. Each special or burst costs 4% of your max HP.', apply: (G, p) => { p.specMul *= 0.55; p.burstCd *= 0.55; p.dashCd *= 0.55; },
    hooks: { spec(G) { chill(G); }, burst(G) { if (!G.pk.encoring) chill(G); } } },
];

const big = (e, s, hp) => { e.scale *= s; e.r *= s; e.hp *= hp; e.maxHp *= hp; };
export const HOOK_MODS = [
  { id: 'm_spite', pay: 10, icon: '💣', name: 'Party Bombs', desc: 'One in four foes leaves a bomb. It hurts everybody, them too.', hooks: { kill(G, e) { if (!e.boss && Math.random() < 0.25) G.meteor(e.x, e.y, 14, 1.2, 34, '#ff6ad8'); } } },
  { id: 'm_honor', pay: 12, icon: '🎖️', name: 'Everyone Is the Boss', desc: 'Elites 4× as common with 45% less HP.', apply: (G) => { G.mod.eliteMul *= 4; }, hooks: { spawn(G, e) { if (e.elite) { e.hp *= 0.55; e.maxHp *= 0.55; } } } },
  { id: 'm_kin', pay: 5, icon: '👯', name: 'Family Reunion', desc: 'Only one kind of foe each level. +20% XP.', apply: (G) => { G.mod.kin = true; G.mod.xpMul *= 1.2; } },
  { id: 'm_ghost', pay: 10, icon: '👻', name: 'Ghost Town', desc: 'One in five foes comes back once as a quick little ghost. +15% XP.', apply: (G) => { G.mod.xpMul *= 1.15; },
    hooks: { kill(G, e) { if (e.boss || e.ghost || e.prop || e.elite || e.champ || Math.random() > 0.2 || G.enemies.length > 120) return; const g = G.spawnEnemy('bat', e.x, e.y); g.ghost = true; g.hp = g.maxHp = Math.max(1, e.maxHp * 0.25); } } },
  { id: 'm_molasses', pay: 0, icon: '🐌', name: 'Molasses Monday', desc: 'Foes are 25% slower with 25% more HP.', apply: (G) => { G.mod.hpMul *= 1.25; G.slow *= 0.75; } },
  { id: 'm_giant', pay: 8, icon: '🦣', name: 'Supersized', desc: '35% fewer foes, but all of them are huge: +90% HP, double XP.', apply: (G) => { G.mod.spawnMul *= 0.65; }, hooks: { spawn(G, e) { if (!e.ghost) { big(e, 1.4, 1.9); e.hy *= 1.4; e.xp *= 2; } } } },
  { id: 'm_tiny', pay: 8, icon: '🐁', name: 'Shrunk in the Wash', desc: 'Foes are tiny and quick: −45% HP, +25% speed.', hooks: { spawn(G, e) { big(e, 0.7, 0.55); e.hy *= 0.7; e.spd *= 1.25; } } },
  { id: 'm_nap', pay: 5, icon: '🛏️', name: 'Power Nap', desc: 'Every level starts with a full heal. −15% max HP.', apply: (G, p) => { p.maxHp *= 0.85; }, hooks: { level(G) { G.p.hp = G.p.maxHp; } } },
  { id: 'm_vampire', pay: 8, icon: '🧛', name: 'Vampire Rules', desc: 'Every kill heals half an HP. Hearts and regen do nothing.', apply: (G, p) => { p.killHeal += 0.5; p.regen = 0; G.mod.noHeart = true; }, hooks: { tick(G) { G.p.regen = 0; } } },
  { id: 'm_pinball', pay: 5, icon: '🎱', name: 'Pinball', desc: 'You knock foes back 2.5× as far. They hit 15% harder.', apply: (G, p) => { p.kbMul *= 2.5; G.mod.dmgTaken *= 1.15; } },
  { id: 'm_moon', pay: 5, icon: '🌝', name: 'Moon Shoes', desc: 'Dash comes back 40% sooner. Lava and fireballs hurt 50% more.', apply: (G, p) => { p.dashCd *= 0.6; G.mod.hot = 1.5; } },
  { id: 'm_drizzle', pay: 15, icon: '☔', name: 'Acid Drizzle', desc: 'You slowly lose HP (never the last 20%). +45% damage.', apply: (G) => { G.mod.dmgDealt *= 1.45; }, hooks: { tick(G, dt) { const p = G.p; if (p.hp > p.maxHp * 0.2) p.hp -= p.maxHp * 0.012 * dt; } } },
  { id: 'm_midas', pay: 0, icon: '🪙', name: 'Midas Touch', desc: 'Double currency from this run. Foes have 35% more HP.', apply: (G) => { G.coin += 1; G.mod.hpMul *= 1.35; } },
  { id: 'm_binary', pay: 0, icon: '🔀', name: 'This or That', desc: 'Level-ups show only 2 cards, but both are rare or better.', apply: (G) => { G.mod.binary = true; } },
  { id: 'm_hoard', pay: 5, icon: '📦', name: 'Hoarder', desc: 'Every common card you take counts twice. Foes have 25% more HP.', apply: (G) => { G.mod.hoard = true; G.mod.hpMul *= 1.25; } },
  { id: 'm_dark', pay: 12, icon: '🌑', name: 'Lights Out', desc: 'You only see what is close. +40% XP.', apply: (G) => { G.mod.dark = true; G.mod.xpMul *= 1.4; } },
  { id: 'm_disco', pay: 8, icon: '🪩', name: 'Disco Inferno', desc: 'Every 10 seconds the beat drops for 4: foes dance faster, you hit 60% harder.',
    hooks: { tick(G) { const on = G.time % 14 > 10, k = G.pk; if (on && !k.disco) { say(G, '🪩 DISCO!', '#ff6ad8'); sfx.infinite(); } k.disco = on; G.discoMul = on ? 1.35 : 1; }, dmg: (G, d) => (G.pk.disco ? d * 1.6 : d) } },
  { id: 'm_sugar', pay: 5, icon: '🍭', name: 'Sugar Rush', desc: '15 seconds of +50% attack speed, then a 7 second crash at −20%. Repeat.',
    hooks: { tick(G) { const k = G.pk, m = G.time % 22 < 15 ? 1.5 : 0.8; if (k.sugar === m) return; G.p.fireRate *= m / (k.sugar || 1); k.sugar = m; say(G, m > 1 ? '🍭 SUGAR RUSH' : '😴 crash…', m > 1 ? '#ff9ad0' : '#9ab0c8'); } } },
  { id: 'm_pinata', pay: 0, icon: '🪅', name: 'Piñata Day', desc: 'One in 40 foes is a piñata: it runs slow, takes a beating and bursts into XP.',
    hooks: { spawn(G, e) { if (e.elite || Math.random() > 0.025) return; e.pinata = true; big(e, 1.5, 4); e.hy *= 1.5; e.spd *= 0.6; e.bar = '#ff6ad8'; }, kill(G, e) { if (!e.pinata) return; for (let i = 0; i < 12; i++) G.dropXp(e.x + rand(-26, 26), e.y + rand(-18, 18), 2 + G.lvl * 0.5); for (const c of ['#ff6ad8', '#3ac8ff', '#ffe23a', '#7aff5a']) G.burst(e.x, e.y - 8, 10, c, 130, 0.9); G.text(e.x, e.y - 30, 0, '#ff6ad8', true, 'PIÑATA!'); sfx.level(); } } },
  { id: 'm_game', pay: 10, icon: '🦌', name: 'Big Game', desc: 'Bosses have 35% more HP and leave 2 card chests.', apply: (G) => { G.mod.bossHp = 1.35; }, hooks: { kill(G, e) { if (e.boss) G.pendingChest += 2; } } },
  { id: 'm_quiet', pay: 5, icon: '🤫', name: 'Quiet Night', desc: '40% fewer foes, worth 80% more XP. They hit 25% harder.', apply: (G) => { G.mod.spawnMul *= 0.6; G.mod.xpMul *= 1.8; G.mod.dmgTaken *= 1.25; } },
  { id: 'm_toll', pay: 8, icon: '🎫', name: 'Toll Road', desc: 'Dash has almost no cooldown, but each one costs 3 HP.', apply: (G, p) => { p.dashCd *= 0.3; }, hooks: { dash(G) { if (G.p.hp > 8) G.p.hp -= 3; } } },
  { id: 'm_wheel', pay: 5, icon: '🎡', name: 'Wheel of Fate', desc: 'Every 25 seconds the wheel spins. Anything can happen.',
    hooks: { tick(G, dt) {
      const k = G.pk, p = G.p; k.wheel = (k.wheel ?? 12) - dt; if (k.wheel > 0) return; k.wheel = 25;
      const W = [['💚 Healed!', () => G.heal(p.maxHp * 0.3, true)], ['😡 Full rage!', () => { G.rage = 100; }], ['📚 XP shower!', () => { for (let i = 0; i < 14; i++) G.dropXp(p.x + rand(-50, 50), p.y + rand(-40, 40), 2 + G.lvl * 0.4); }],
        ['☄️ Meteors!', () => { for (let i = 0; i < 7; i++) G.meteor(p.x + rand(-110, 110), p.y + rand(-80, 80), 16, 1.2 + i * 0.12); }], ['🧊 Deep freeze!', () => { for (const e of G.enemies) if (!e.boss && !e.prop) e.frz = G.time + 3; }],
        ['👹 Surprise elites!', () => { for (let i = 0; i < 2; i++) { const s = G.spawnPos(false); if (s && !G.L.arena && !G.L.duel) G.spawnEnemy('skel', s[0], s[1], true); } }]];
      const [t, f] = pick(W); f(); say(G, `🎡 ${t}`); sfx.card(); } } },
  { id: 'm_bumper', pay: 0, icon: '🚐', name: 'Bumper Cars', desc: 'Getting hit sends you flying, but hurts 35% less. You bonk everyone you fly into.', apply: (G) => { G.mod.dmgTaken *= 0.65; },
    hooks: { hurt(G, d) { const p = G.p, e = nearest(G, p.x, p.y, 80), a = e ? Math.atan2(p.y - e.y, p.x - e.x) : rand(TAU); G.pk.bump = { x: Math.cos(a) * 330, y: Math.sin(a) * 330, t: 0.35, ids: new Set() }; return d; },
      tick(G, dt) { const b = G.pk.bump, p = G.p; if (!b || p.jump || p.mv) return; b.t -= dt; G.world.move(p, b.x * dt, b.y * dt); G.near(p.x, p.y, 30, (e) => { if (b.ids.has(e.id) || dist(e, p) > e.r + 14) return; b.ids.add(e.id); G.hurt(e, U(G) * 5, { kb: 260 }); sfx.smash(); }); if (b.t <= 0) G.pk.bump = null; } } },
  { id: 'm_potato', pay: 12, icon: '🧨', name: 'Hot Potato', desc: 'Every 15 seconds you are handed a lit firework. Run into a foe to pass it on, or it blows up on you.',
    hooks: { tick(G, dt) { const k = G.pk, p = G.p; if (calm(G)) return; k.potT = (k.potT ?? 10) - dt; if (!k.pot) { if (k.potT <= 0 && nearest(G, p.x, p.y, 200)) { k.pot = 5; k.potT = 15; say(G, '🧨 PASS IT ON!', '#ff6a4a'); sfx.tick(); } return; }
      const w = Math.ceil(k.pot * 2); k.pot -= dt; if (Math.ceil(k.pot * 2) !== w) sfx.tick(); const e = nearest(G, p.x, p.y, 40);
      if (e && dist(e, p) < e.r + 18) { k.pot = 0; G.aoe(e.x, e.y, 80 * p.area, U(G) * 16, 260); G.ring(e.x, e.y, 80 * p.area, '#ffb04a'); G.burst(e.x, e.y - 8, 30, '#ff7a1a', 180, 0.7); G.text(e.x, e.y - 26, 0, '#ffe23a', true, 'TAG!'); G.shake = Math.max(G.shake, 5); sfx.boom(); }
      else if (k.pot <= 0) { k.pot = 0; G.damagePlayer(p.maxHp * 0.18, true); G.ring(p.x, p.y, 60, '#ff3a1a'); G.burst(p.x, p.y - 10, 30, '#ff5a1a', 160, 0.7); G.shake = Math.max(G.shake, 6); sfx.boom(); } },
      draw(G, c) { const k = G.pk, p = G.p; if (!k.pot) return; c.font = `${14 + (Math.sin(k.pot * 14) > 0 ? 3 : 0)}px Rubik`; c.textAlign = 'center'; itext(c, '🧨', p.x, p.y - p.zs - 34); } } },
  { id: 'm_nest', pay: 8, icon: '🥚', name: 'Nesting Dolls', desc: '1 foe in 4 has two smaller ones inside. +15% XP.', apply: (G) => { G.mod.xpMul *= 1.15; },
    hooks: { kill(G, e) { if (e.boss || e.prop || e.nest || e.elite || e.champ || e.ghost || e.shadow || e.rift || e.raid || !e.type || Math.random() > 0.25 || G.enemies.length > 120) return; for (const s of [-1, 1]) { const q = G.spawnEnemy(e.type, e.x + s * 8, e.y); q.nest = true; big(q, 0.65, 0.3); q.spd *= 1.2; q.kx = s * 120; } } } },
  { id: 'm_rush', pay: 0, icon: '💰', name: 'Gold Rush', desc: 'Foes drop currency far more often. Every hit you take knocks 1 out of your pocket.', hooks: { kill(G, e) { if (!e.prop && Math.random() < 0.035) G.pickups.push({ k: 'scale', x: e.x, y: e.y, v: 1, mag: false, t: 0 }); }, hurt(G, d) { if (G.scales > 0) { G.scales--; G.text(G.p.x, G.p.y - 38, 0, '#ff8a6a', false, '−1 💰'); } return d; } } },
  { id: 'm_floor', pay: 10, icon: '🌋', name: 'The Floor Is Lava', desc: 'Stand still for 2 seconds and the ground burns you, and everyone near you. +10% move speed.', apply: (G, p) => { p.speed *= 1.1; },
    hooks: { tick(G, dt) { const k = G.pk, p = G.p, mv = Math.hypot(p.x - (k.fx ?? p.x), p.y - (k.fy ?? p.y)) > 0.3; k.fx = p.x; k.fy = p.y; if (mv || calm(G)) { k.still = 0; return; } k.still = (k.still || 0) + dt; if (k.still < 2) return; k.still = 1.5; G.damagePlayer(p.maxHp * 0.04, true); G.aoe(p.x, p.y, 56, U(G) * 5, 60); G.ring(p.x, p.y, 56, '#ff6a1a'); G.burst(p.x, p.y, 12, '#ffb02e', 90, 0.5); },
      draw(G, c) { const s = G.pk.still || 0, p = G.p; if (s < 0.7) return; c.fillStyle = `rgba(255,90,20,${Math.min(0.5, (s - 0.7) * 0.4)})`; c.beginPath(); c.ellipse(p.x, p.y - p.zs, 8 + s * 10, 4 + s * 5, 0, 0, TAU); c.fill(); } } },
  { id: 'm_speed', pay: 5, icon: '🏃', name: 'Speedrun', desc: 'Levels are 25% shorter and bosses show up sooner. 30% more foes.', apply: (G) => { G.mod.spawnMul *= 1.3; for (const L of G.levels.slice(G.L ? G.levelIdx : 0)) { if (L.quota) L.quota = Math.round(L.quota * 0.75); if (!L.boss && L.dur) L.dur = Math.round(L.dur * 0.75); if (L.bossAt) L.bossAt = Math.round(L.bossAt * 0.75); } } },
  { id: 'm_chairs', pay: 10, icon: '🎵', name: 'Musical Chairs', desc: 'Every 20 seconds the music stops. Stand still and all foes freeze for 3 seconds. Move and it stings.',
    hooks: { tick(G, dt) { const k = G.pk, p = G.p, mv = Math.hypot(p.x - (k.cx ?? p.x), p.y - (k.cy ?? p.y)) > 0.4; k.cx = p.x; k.cy = p.y; if (calm(G)) return; const was = k.chair ?? 14; k.chair = was - dt;
      if (was > 1.8 && k.chair <= 1.8) { say(G, '🎵 FREEZE IN 1…', '#ffe23a'); sfx.tick(); } else if (was > 0.8 && k.chair <= 0.8) { k.moved = false; say(G, '🤫 DON\'T MOVE!', '#ff6a4a'); sfx.tick(); }
      if (k.chair < 0.55 && mv) k.moved = true; if (k.chair > 0) return; k.chair = 20;
      if (k.moved) { G.damagePlayer(p.maxHp * 0.1, true); say(G, '❌ YOU MOVED!', '#ff6a4a'); sfx.hit(); } else { for (const e of G.enemies) if (!e.boss && !e.prop && !e.golden) e.frz = G.time + 3; G.ring(p.x, p.y, 200, '#dff6ff'); say(G, '❄️ EVERYBODY FROZE!', '#dff6ff'); sfx.chord(); } } } },
  { id: 'm_guards', pay: 12, icon: '🪖', name: 'Bodyguards', desc: 'Every elite brings 3 tough guards. Elites are worth double XP.', hooks: { spawn(G, e) { if (!e.elite || e.boss || G.enemies.length > 130) return; e.xp *= 2; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, g = G.spawnEnemy(e.fly ? e.type : 'skel', e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14); big(g, 1.15, 1.8); g.bar = '#9ab0ff'; } } } },
  { id: 'm_ducks', pay: 5, icon: '🐤', name: 'Duck Season', desc: '1 foe in 45 is running off with a golden duck. It is fast and tough. Catch it!', hooks: { spawn(G, e) { if (e.elite || e.boss || e.nest || Math.random() > 0.022) return; e.ducks = 1; e.spd *= 1.35; e.hp *= 2.5; e.maxHp *= 2.5; e.bar = '#ffd24c'; e.thief = true; }, draw(G, c) { c.font = '9px Rubik'; c.textAlign = 'center'; for (const e of G.enemies) if (e.thief && !e.dead) itext(c, '🐤', e.x, e.y - e.hy * 2 - 10 - (e.zs || 0) + Math.sin(G.time * 8) * 2); } } },
  { id: 'm_bath', pay: 8, icon: '🫧', name: 'Bubble Bath', desc: '1 foe in 3 wears a bubble that eats the first hit. Popping one heals you 1 HP.',
    hooks: { spawn(G, e) { if (!e.boss && Math.random() < 0.33) e.bub = true; }, dmg(G, d, e, o) { if (!e.bub || o.raw) return d; e.bub = false; o.noText = true; G.heal(1, true); G.burst(e.x, e.y - e.hy, 8, '#bfefff', 80, 0.4); G.text(e.x, e.y - e.hy - 12, 0, '#bfefff', false, 'POP'); return 0.001; },
      draw(G, c) { c.strokeStyle = '#bfefffcc'; c.lineWidth = 1; c.beginPath(); for (const e of G.enemies) if (e.bub && !e.dead) { const r = e.r + 8, y = e.y - e.hy - (e.fly ? 0 : e.zs || 0); c.moveTo(e.x + r, y); c.arc(e.x, y, r, 0, TAU); } c.stroke(); } } },
  { id: 'm_grudge', pay: 8, icon: '😾', name: 'Grudge Match', desc: 'A foe that hits you grows big and cocky. Beat it for 8× XP and 8 HP.', hooks: { hurt(G, d) { const e = nearest(G, G.p.x, G.p.y, 40); if (e && !e.boss && !e.elite && !e.grudge && !e.prop && !e.champ) { e.grudge = true; big(e, 1.35, 2); e.hy *= 1.35; e.xp *= 8; e.bar = '#ff4a4a'; G.text(e.x, e.y - e.hy - 20, 0, '#ff6a6a', true, 'HA HA!'); } return d; }, kill(G, e) { if (!e.grudge) return; G.heal(8, true); G.text(e.x, e.y - 26, 0, '#7aff8a', true, 'PAYBACK!'); } } },
].map((m) => ({ rar: 'mod', max: 1, ...m }));
// ── Shrine Blessings: only from shrine chests. Same fields as a hook card; they last the whole run and stack. ──
const zap = (G, n) => {
  const p = G.p, k = G.pk, R0 = 170; let best = null, bd = R0;
  G.near(p.x, p.y, R0, (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (!e.golden && d < bd) { bd = d; best = e; } });
  if (!best) return; G.bolts.push({ pts: [[k.lanX || p.x, (k.lanY || p.y) - 4], [best.x, best.y - best.hy]], t: 0.16, w: 3, c: '#ffe9a0' });
  G.hurt(best, p.baseDmg * (1 + 0.08 * (G.lvl - 1)) * (6 + 6 * n), { color: '#ffe9a0' }); G.ring(best.x, best.y, 18, '#ffe9a0');
};
export const BLESSINGS = [
  { id: 'bl_sun', icon: '☀️', name: 'Heart of the Sun', desc: 'Come back to life once, at half health. +60 max HP.', apply: (G, p) => { G.revives++; p.maxHp += 60; p.hp += 60; } },
  { id: 'bl_moon', icon: '🌙', name: 'Moonlit Blade', desc: '+45% damage. Crits hit 50% harder.', apply: (G, p) => { p.dmgMul *= 1.45; p.critMul += 0.5; } },
  { id: 'bl_clock', icon: '⏳', name: 'Stopped Clock', desc: 'Every cooldown is 30% shorter.', apply: (G, p) => { p.specMul *= 0.7; p.dashCd *= 0.7; p.burstCd *= 0.7; p.jumpCd *= 0.7; p.treeMul *= 0.7; } },
  { id: 'bl_lantern', icon: '🕯️', name: 'Guardian Lantern', desc: 'A lantern floats beside you and strikes a foe with light every 1.5 seconds. More damage per level.',
    hooks: { tick(G, dt, n) { const k = G.pk, p = G.p, t = G.time; k.lanX = p.x - p.face * 20 + Math.sin(t * 1.3) * 4; k.lanY = p.y - 26 - p.zs + Math.sin(t * 2.4) * 3; k.lanT = (k.lanT ?? 1) - dt; if (k.lanT <= 0) { k.lanT = 1.5; zap(G, n); } },
      draw(G, c) { const k = G.pk; if (!k.lanX) return; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffd86a33'; c.beginPath(); c.arc(k.lanX, k.lanY, 13 + Math.sin(G.time * 6), 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; c.font = '11px Rubik'; c.textAlign = 'center'; itext(c, '🕯️', k.lanX, k.lanY + 4); } } },
  { id: 'bl_eye', icon: '🔮', name: 'Eye of the Shrine', desc: 'Level-ups and chests show 1 more card. +2 rerolls every level.', apply: (G, p) => { p.luck++; G.rerolls += 2; G.rerollLeft += 2; } },
  { id: 'bl_mask', icon: '👹', name: 'Ember Mask', desc: 'Every level starts with full rage. Rage lasts 4 seconds longer.', apply: (G, p) => { G.startRage = 100; G.rage = 100; p.rageDur += 4; } },
  { id: 'bl_crown', icon: '👑', name: 'Crown of Thunder', desc: 'Your ultimate is ready at the start of every level and charges 60% faster.', apply: (G, p) => { p.ultGain *= 1.6; G.ult = 100; }, hooks: { level(G) { G.ult = 100; } } },
  { id: 'bl_boots', icon: '🥾', name: 'Cloud Boots', desc: '+22% move speed. Lava heals you. You slip past 1 hit in 5.', apply: (G, p) => { p.speed *= 1.22; p.lavaImmune = true; },
    hooks: { hurt(G, d, n) { if (Math.random() > 1 - 0.8 ** n) return d; G.p.inv = 0.5; G.text(G.p.x, G.p.y - 34, 0, '#c8f4ff', true, 'MISSED!'); return 0; } } },
  { id: 'bl_twin', icon: '🎁', name: 'Twin Keys', desc: 'Every card chest you find opens twice.', hooks: { grab(G, k) { if (k.k === 'chest') G.pendingChest++; } } },
].map((c) => ({ rar: 'shrine', max: 9, apply: () => {}, ...c }));
// 3 to pick from: ones you don't have come first
export const blessOffer = (G) => BLESSINGS.filter((c) => c.id !== 'bl_twin' || !G.owned.bl_twin).sort((a, b) => (G.owned[a.id] || 0) - (G.owned[b.id] || 0) || Math.random() - 0.5).slice(0, 3);
for (const c of [...HOOK_CARDS, ...HOOK_MODS]) if (!c.apply) c.apply = () => {};
