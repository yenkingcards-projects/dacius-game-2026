// Hook cards and Hell modifiers: cards whose effect is a little rule instead of a stat. cards.js adds both lists to CARDS.
// A card here has the usual fields plus `hooks`: functions the run calls while you own the card (n = copies you own).
//   tick(G, dt, n)        every frame            kill(G, e, n)       a foe died
//   dmg(G, d, e, o, n)    returns your damage    hit(G, e, d, o, n)  damage landed
//   hurt(G, d, n)         returns damage taken, 0 blocks it
//   dash / burst / spec / ult (G, n)             the moment you use that move
//   spawn(G, e, n)        a foe appeared (change it)     level(G, n) / clear(G, n)  a level starts / is cleared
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
].map((m) => ({ rar: 'mod', max: 1, ...m }));
for (const c of [...HOOK_CARDS, ...HOOK_MODS]) if (!c.apply) c.apply = () => {};
