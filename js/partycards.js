// Cards and modifiers for the events in calendar.js. Dealt only while their event is on (`holiday`), and some only in one of
// its two versions (`v: 0 | 1`). Most are built from the kit in partykit.js: WHEN it goes off (T) + WHAT it does (A), which also
// writes the description. Cards with their own rules are written out in full (hooks: see the top of perks.js).
// The Queen's set is exactly 100 cards and is dealt 80% of the time (calendar.js `share`).
import { rand, pick } from './util.js';
import { sfx } from './audio.js';
import { T, A, card, stat, when, soft, U, foes, close, dist, say, smack, put } from './partykit.js';

const bag = (G, id) => G.pk[id] || (G.pk[id] = {});
const tag = (holiday, L) => L.map((c) => ({ holiday, apply: () => {}, ...c }));
const mod = (id, pay, icon, name, desc, o) => ({ id, rar: 'mod', max: 1, pay, icon, name, desc, ...o });
// saves you from the hit that would finish you, once per level
const rescue = (id, heal, word, col, after) => ({ level: (G) => { bag(G, id).used = false; }, hurt(G, d, n) { const k = bag(G, id), p = G.p; if (k.used || d < p.hp) return d; k.used = true; p.hp = Math.max(1, p.maxHp * Math.min(1, heal * (0.5 + 0.5 * n))); p.inv = 2.5; G.ring(p.x, p.y, 120, col); G.burst(p.x, p.y - 10, 40, col, 170, 0.9); G.shake = 7; say(G, word, col); sfx.infinite(); if (after) after(G, n); return 0; } });

// ═════════ TWOBEARD'S BIRTHDAY ═════════
const TWOBEARD = [
  stat('tb_hat', 'common', '🥳', 'Pointy Party Hat', { maxHp: 18, crit: 0.03 }),
  stat('tb_beards', 'common', '🧔', 'A Beard for Each Day', { armor: 1, regen: 0.3 }),
  stat('tb_seconds', 'common', '🍰', 'Second Slice', { dmgMul: 0.06, maxHp: 10 }),
  card('tb_balloons', 'common', '🎈', 'Balloon Animals', T.walk(80), A.mines({ n: 3, icon: '🎈', things: 'balloons', col: '#ff6a5a' })),
  card('tb_horn', 'common', '📯', 'Party Blower', T.burst(), A.charm({ n: 4, verb: 'cover their ears', t: 2, col: '#ffd24c', icon: '🎶' })),
  card('tb_mead', 'common', '🍺', 'Root Beer of Valhalla', T.heart(), A.buff({ k: 'dmg', v: 0.2, t: 6, word: 'SKÅL!' })),
  card('tb_cakedrop', 'common', '🎂', 'Let Them Eat Cake', T.every(8), A.rain({ n: 3, icon: '🎂', things: 'birthday cakes', col: '#ff9ad0', slow: 1.5 })),
  card('tb_candles', 'rare', '🕯️', 'Trick Candles', T.hits(14), A.boom({ a: 'a candle', d: 3, col: '#ff8a2a', burn: 1, icon: '🔥' })),
  card('tb_ravens', 'rare', '🐦', 'Odin’s Ravens', T.every(7), A.shots({ n: 2, icon: '🐦', things: 'ravens', d: 3, col: '#8a9ac8' })),
  card('tb_rsvp', 'rare', '🌩️', 'Thor’s RSVP', T.spec(), A.zap({ n: 5, d: 3, a: 'lightning' })),
  card('tb_tail', 'rare', '📌', 'Pin the Tail', T.every(9), A.mark({ v: 0.35, word: 'PINNED!' })),
  card('tb_chairs', 'rare', '🪑', 'Musical Chairs', T.still(1.5), A.buff({ k: 'guard', v: 0.25, t: 3, word: 'SAT DOWN!', col: '#7aff8a' })),
  card('tb_shieldwall', 'rare', '🛡️', 'Shield Wall', T.level(), A.shield({ max: 2 })),
  card('tb_axes', 'rare', '🪓', 'Axe-Throwing Party', T.dash(), A.whirl({ a: 'axes circle you', icon: '🪓', t: 1.6, d: 1.3, col: '#c8d0e0' })),
  card('tb_valkyrie', 'epic', '🪽', 'Valkyrie Taxi', T.low(7), A.heal({ v: 0.1, up: 0.04 })),
  card('tb_longship', 'epic', '⛵', 'Longship Landing', T.crowd(6, 9), A.nova({ a: 'a longship', r: 95, d: 5, col: '#5ab4ff', kb: 260, word: 'ROW!' })),
  { id: 'tb_pinata', rar: 'epic', max: 3, icon: '🪅', name: 'Piñata Party', desc: 'Elites burst like piñatas: a heart, XP and a shower of sweets that hurts everyone close. +1 heart per level.',
    hooks: { kill(G, e, n) { if (!e.elite || e.boss) return; for (let i = 0; i < n; i++) G.pickups.push({ k: 'heart', x: e.x + rand(-20, 20), y: e.y + rand(-14, 14), v: 25, mag: false, t: 0 }); G.dropXp(e.x, e.y, 8 + G.lvl * 2); for (let i = 0; i < 6; i++) put(G, { k: 'kdrop', x: e.x + rand(-40, 40), y: e.y + rand(-28, 28), t: 0.3 + i * 0.08, icon: pick(['🍬', '🍭', '🍫']), d: 2.5, r: 24, col: '#ff9ad0', o: {} }); say(G, 'PIÑATA!', '#ff9ad0'); } } },
  { id: 'tb_wish', rar: 'epic', max: 2, icon: '🌠', name: 'Birthday Wish', desc: 'Every level one wish comes true: +25% damage, +20% speed, or 30% less damage taken. It lasts all level. Stronger per level.',
    hooks: { level(G, n) { const k = bag(G, 'tb_wish'); if (k.w === 1) G.p.speed /= k.s; k.w = (Math.random() * 3) | 0; k.s = 1 + 0.13 * n; if (k.w === 1) G.p.speed *= k.s; say(G, ['🌠 WISH: POWER', '🌠 WISH: SPEED', '🌠 WISH: ARMOUR'][k.w]); }, dmg: (G, d, e, o, n) => (bag(G, 'tb_wish').w === 0 ? d * (1.1 + 0.15 * n) : d), hurt: (G, d, n) => (bag(G, 'tb_wish').w === 2 ? d * (0.85 - 0.15 * n) : d) } },
  card('tb_blowout', 'legendary', '🌬️', 'Blow Out the Candles', T.every(12, 2), A.nova({ a: 'one huge breath', r: 130, d: 6, frz: 1.2, kb: 320, col: '#86e4ff', word: 'FWOOOSH!' })),
  { id: 'tb_mjolnir', rar: 'legendary', max: 2, v: 0, icon: '🔨', name: 'Worthy (It Was a Gift)', desc: 'Every 10 seconds a hammer falls from the sky on the toughest foe nearby: a huge hit, and everyone close is stunned for 1.5 seconds. Harder per level.',
    hooks: { tick(G, dt, n) { const k = bag(G, 'tb_mjolnir'); k.t = (k.t ?? 4) - dt; if (k.t > 0) return; let b = null; foes(G, G.p.x, G.p.y, 200, (e) => { if (!b || e.maxHp > b.maxHp) b = e; }); if (!b) return; k.t = 10; G.bolts.push({ pts: [[b.x + 8, b.y - 200], [b.x - 8, b.y - 120], [b.x + 6, b.y - 60], [b.x, b.y]], t: 0.3, c: '#bff4ff', w: 4 }); put(G, { k: 'kdrop', x: b.x, y: b.y, t: 0.35, icon: '🔨', d: 8 + 5 * n, r: 60, col: '#9af0ff', o: { frz: 1.5 } }); G.shake = Math.max(G.shake, 5); sfx.boom(); } } },
  card('tb_ragnarok', 'legendary', '🌋', 'Ragnarök Party Playlist', T.kills(45), A.rain({ n: 10, up: 4, icon: '🌋', things: 'little volcanoes', d: 6, r: 38, col: '#ff6a2a', burn: 1 }), { v: 1 }),
  // modifiers
  mod('tb_m_sugar', 10, '🍭', 'Sugar Rush', 'Everyone has had too much cake. Foes are 20% faster. You are 12% faster and attack 20% faster.', { apply: (G, p) => { G.slow *= 1.2; p.speed *= 1.12; p.fireRate *= 1.2; } }),
  mod('tb_m_guests', 12, '🎟️', 'Extra Guests', '40% more foes turn up. Every 40th one brought you a heart.', { apply: (G) => { G.mod.spawnMul *= 1.4; }, hooks: { kill(G, e) { const k = bag(G, 'tb_m_guests'); k.n = (k.n || 0) + 1; if (k.n % 40 === 0) G.pickups.push({ k: 'heart', x: e.x, y: e.y, v: 25, mag: false, t: 0 }); } } }),
  mod('tb_m_cake', 8, '🎂', 'Cake or Death', 'Foes leave cake one time in twenty: it heals 4%. Regen and hearts do nothing.', { apply: (G, p) => { p.regen = 0; G.mod.noHeart = true; }, hooks: { tick(G) { G.p.regen = 0; }, kill(G, e) { if (Math.random() < 0.05) put(G, { k: 'kpatch', x: e.x, y: e.y, t: 5, T: 5, r: 20, d: 0, heal: 0.04, col: '#ff9ad0', icon: '🍰', o: {}, tk: 0 }); } } }),
  mod('tb_m_thunder', 10, '⛈️', 'Thor Is Dancing', 'Lightning strikes at random: foes and you. Keep moving! +20% XP.', { apply: (G) => { G.mod.xpMul *= 1.2; }, hooks: { tick(G, dt) { const k = bag(G, 'tb_m_thunder'); k.t = (k.t ?? 3) - dt; if (k.t <= 0) { k.t = 1.6; G.meteor(G.p.x + rand(-110, 110), G.p.y + rand(-80, 80), 16, 1.1, 32, '#9af0ff'); } } } }),
];

// ═════════ LOVE IN THE AIR: 30 cards ═════════
const LOVE = [
  stat('lv_rose', 'common', '🌹', 'Every Rose', { thorns: 4, regen: 0.3 }),
  stat('lv_lock', 'common', '🔒', 'Love Lock', { armor: 1, maxHp: 12 }),
  stat('lv_secret', 'common', '😍', 'Secret Admirer', { crit: 0.04, speed: 0.04 }),
  card('lv_letter', 'common', '💌', 'Love Letters', T.every(6), A.shots({ n: 2, icon: '💌', things: 'love letters', d: 2.2, col: '#ff8ab0' })),
  card('lv_choc', 'common', '🍫', 'Box of Chocolates', T.heart(), A.buff({ k: 'dmg', v: 0.18, t: 7, word: 'SWEET!', col: '#c8783a' })),
  card('lv_kiss', 'common', '💋', 'Kiss It Better', T.kills(18), A.heal({ v: 0.04 })),
  card('lv_flowers', 'common', '💐', 'Flowers at the Door', T.level(), A.loot({ k: 'heart', a: 'a heart' })),
  card('lv_petals', 'common', '🌸', 'Petal Trail', T.dash(), A.patch({ a: 'a bed of petals', r: 30, t: 3, d: 1.2, col: '#ff9ac0', icon: '🌸' })),
  card('lv_shy', 'common', '🙈', 'Blind Date', T.every(9), A.charm({ n: 2, verb: 'are too shy to move', t: 3, icon: '💗' })),
  card('lv_cry', 'common', '💧', 'A Good Cry', T.hurt(6), A.patch({ a: 'a puddle of tears', r: 46, t: 5, slow: 1, at: 'you', col: '#86c4ff', icon: '💧', up: 'Wider' })),
  card('lv_hug', 'rare', '🤗', 'Group Hug', T.crowd(4, 7), A.nova({ a: 'a big hug', r: 60, d: 3, frz: 1.5, kb: 0, col: '#ff9ad0', word: 'HUG!' })),
  card('lv_crush', 'rare', '😳', 'Crush', T.every(8), A.mark({ v: 0.35, word: 'CRUSH!', icon: '💗', col: '#ff7ab0' })),
  card('lv_arrow', 'rare', '🏹', 'Cupid’s Arrow', T.crit(1.5), A.beam({ a: 'a golden arrow', d: 3, col: '#ffd24c' })),
  card('lv_serenade', 'rare', '🎸', 'Serenade', T.burst(), A.charm({ n: 4, verb: 'swoon', t: 2, icon: '🎵' })),
  card('lv_dinner', 'rare', '🕯️', 'Candlelit Dinner', T.every(13, 1), A.patch({ a: 'a table for two', r: 32, t: 6, heal: 0.025, d: 1, burn: 0.6, at: 'you', col: '#ffb07a', icon: '🕯️' })),
  card('lv_teddy', 'rare', '🧸', 'Big Teddy', T.every(14), A.pal({ a: 'a teddy bear', icon: '🧸', d: 3, size: 19, col: '#c8905a' })),
  card('lv_xoxo', 'rare', '❌', 'XOXO', T.hits(15), A.boom({ a: 'a kiss and a hug', d: 3.5, r: 44, col: '#ff5a7a', icon: '💋' })),
  card('lv_swipe', 'rare', '👈', 'Swipe Left', T.dash(), A.nova({ a: 'a rude gust', r: 52, d: 1.5, kb: 300, col: '#ffffff', word: 'NOPE!' })),
  card('lv_dance', 'rare', '💃', 'Slow Dance', T.walk(100), A.whirl({ a: 'roses twirl around you', icon: '🌹', t: 2.4, d: 1, col: '#ff5a7a' })),
  card('lv_flutter', 'rare', '🦋', 'Butterflies in Your Stomach', T.spec(), A.shots({ n: 4, icon: '🦋', things: 'butterflies', d: 2, col: '#c08aff', slow: 2 })),
  when('lv_together', 'rare', '👫', 'Better Together', 0.14, 'against foes standing next to another foe', (G, e) => { let k = 0; G.near(e.x, e.y, 34, (o) => { if (o !== e && !o.dead && dist(o, e) < 30) k = 1; }); return k; }),
  card('lv_breakup', 'epic', '💔', 'Bad Breakup', T.elite(), A.boom({ a: 'a broken heart', r: 95, d: 6, frz: 1, col: '#ff4a7a', icon: '💔' })),
  card('lv_ring', 'epic', '💍', 'Promise Ring', T.safe(9), A.shield({ a: 'a promise', icon: '💍' })),
  card('lv_anniversary', 'epic', '🥂', 'Anniversary', T.ult(), A.heal({ v: 0.2, up: 0.08 })),
  { id: 'lv_heartbeat', rar: 'epic', max: 3, icon: '💓', name: 'Racing Heart', desc: 'Your heart beats out loud and hurts everyone close. The less HP you have, the faster it beats. Harder per level.',
    hooks: { tick(G, dt, n) { const k = bag(G, 'lv_heartbeat'), p = G.p, f = p.hp / p.maxHp; k.t = (k.t ?? 1) - dt; if (k.t > 0) return; k.t = 0.5 + 1.8 * f; const r = 58 * p.area; if (foes(G, p.x, p.y, r, (e) => smack(G, e, U(G) * (0.8 + 0.7 * n), { kb: 40, col: '#ff5a7a' }))) { G.ring(p.x, p.y, r, '#ff5a7a'); sfx.heart(); } } } },
  { id: 'lv_match', rar: 'epic', max: 3, icon: '💞', name: 'Matchmaker', desc: 'Every 5 seconds two foes nearby fall for each other. For 5 seconds, 50% of the damage one takes also hits the other. +25% per level.',
    hooks: { tick(G, dt) { const k = bag(G, 'lv_match'); k.t = (k.t ?? 2) - dt; if (k.q) { const [e, d] = k.q; k.q = null; if (!e.dead) G.hurt(e, d, { raw: true, kit: true, color: '#ff8ab0' }); } if (k.t > 0) return; const L = close(G, G.p, 190, 2); if (L.length < 2) return; k.t = 5; k.a = L[0]; k.b = L[1]; G.text(k.a.x, k.a.y - k.a.hy - 12, 0, '#ff8ab0', true, '💗'); },
      hit(G, e, d, o, n) { const k = bag(G, 'lv_match'); if (o.kit || k.q || (e !== k.a && e !== k.b) || !isFinite(d)) return; const m = e === k.a ? k.b : k.a; if (m && !m.dead) k.q = [m, d * (0.25 + 0.25 * n)]; },
      draw(G, c) { const { a, b } = bag(G, 'lv_match'); if (!a || !b || a.dead || b.dead) return; const z = (e) => e.y - G.world.zAt(e.x, e.y) - e.hy; c.strokeStyle = '#ff7ab0'; c.lineWidth = 2; c.setLineDash([4, 4]); c.lineDashOffset = -G.time * 20; c.beginPath(); c.moveTo(a.x, z(a)); c.lineTo(b.x, z(b)); c.stroke(); c.setLineDash([]); } } },
  card('lv_doves', 'legendary', '🕊️', 'Release the Doves', T.every(11, 1), A.shots({ n: 8, up: 3, icon: '🕊️', things: 'doves', d: 3, sp: 270, col: '#ffffff' })),
  { id: 'lv_bigheart', rar: 'legendary', max: 1, icon: '💝', name: 'Big Heart', desc: '+40 max HP. Every 4 max HP you have above 100 gives +1% damage.', apply: (G, p) => { p.maxHp += 40; p.hp += 40; }, hooks: { dmg: (G, d) => d * (1 + Math.max(0, G.p.maxHp - 100) / 400) } },
  { id: 'lv_true', rar: 'legendary', max: 1, icon: '💘', name: 'True Love’s Kiss', desc: 'Once per level, the hit that would finish you brings you back with half your HP instead, and every foe nearby swoons for 3 seconds.',
    hooks: rescue('lv_true', 0.5, '💘 TRUE LOVE!', '#ff8ab0', (G) => foes(G, G.p.x, G.p.y, 200, (e) => { if (!e.boss) e.frz = G.time + 3; })) },
  card('lv_candlelit', 'rare', '🕯️', 'Table for Two', T.safe(10), A.heal({ v: 0.08 })),
  // modifiers
  mod('lv_m_thorns', 10, '🌹', 'Bed of Roses', 'Foes that touch you get hurt back (+12 thorns). Everything hits you 15% harder.', { apply: (G, p) => { p.thorns += 12; G.mod.dmgTaken *= 1.15; } }),
  mod('lv_m_pairs', 12, '👯', 'Plus One', 'Every foe brought a date: 30% more foes, but all of them have 12% less HP.', { apply: (G) => { G.mod.spawnMul *= 1.3; G.mod.hpMul *= 0.88; } }),
  mod('lv_m_blind', 8, '🙈', 'Love Is Blind', 'You crit 15% more often and deal 10% less damage.', { apply: (G, p) => { p.crit += 0.15; G.mod.dmgDealt *= 0.9; } }),
];

// ═════════ THE LUCK OF THE IRISH ═════════
// Luck (G.pk.luck): every point makes all the chances below 15% better and rarer cards show up more (cards.js offer).
const lucky = (G, p) => Math.random() < p * (1 + 0.15 * (G.pk.luck || 0));
const luckUp = (k) => (G) => { G.pk.luck = (G.pk.luck || 0) + k; };
const IRISH = [
  { id: 'ir_clover', rar: 'common', max: 4, icon: '🍀', name: 'Four-Leaf Clover', desc: '+1 Luck. Each point makes every “chance” on your lucky cards 15% better, and brings rarer cards.', apply: luckUp(1) },
  { id: 'ir_gold', rar: 'common', max: 3, icon: '💰', name: 'Pot o’ Gold', desc: 'Every kill has a 1% chance per level to drop treasure.', hooks: { kill(G, e, n) { if (!e.boss && lucky(G, 0.01 * n)) { G.pickups.push({ k: 'scale', x: e.x, y: e.y, v: 1, mag: true, t: 0 }); G.text(e.x, e.y - 20, 0, '#ffd24c', true, '🪙 LUCKY!'); } } } },
  { id: 'ir_magpie', rar: 'common', max: 3, icon: '🐦', name: 'Two for Joy', desc: 'Every kill has a 2% chance per level to drop a heart.', hooks: { kill(G, e, n) { if (lucky(G, 0.02 * n)) G.pickups.push({ k: 'heart', x: e.x, y: e.y, v: 25, mag: false, t: 0 }); } } },
  { id: 'ir_horseshoe', rar: 'common', max: 3, icon: '🧲', name: 'Horseshoe Over the Door', desc: 'Every hit on you has a 10% chance per level to miss.', hooks: { hurt(G, d, n) { if (!(d > 0) || !lucky(G, 0.1 * n)) return d; G.p.inv = Math.max(G.p.inv, 0.4); say(G, '🍀 MISSED!', '#7aff8a'); sfx.card(); return 0; } } },
  { id: 'ir_jig', rar: 'common', max: 3, icon: '🕺', name: 'Irish Jig', desc: '+4% speed. Every dash has a 20% chance per level to be ready again at once.', apply: (G, p) => { p.speed *= 1.04; }, hooks: { dash(G, n) { if (lucky(G, 0.2 * n)) { G.p.dashCdT = 0.2; say(G, '🕺 AGAIN!', '#7aff8a'); } } } },
  { id: 'ir_wishbone', rar: 'common', max: 3, icon: '🦴', name: 'Wishbone', desc: 'Hearts have a 20% chance per level to heal you three times as much.', hooks: { grab(G, k, n) { if (k.k === 'heart' && lucky(G, 0.2 * n)) { G.heal(k.v * 2); say(G, '🍀 BIG HALF!', '#7aff8a'); } } } },
  stat('ir_green', 'common', '💚', 'Wearing Green', { crit: 0.03, dmgMul: 0.05 }),
  card('ir_mallow', 'common', '🍡', 'Marshmallow Weather', T.every(7), A.rain({ n: 3, icon: '🍡', things: 'marshmallows', col: '#ffc0e0', slow: 2 })),
  { id: 'ir_four', rar: 'rare', max: 3, icon: '🎲', name: 'Four Times Lucky', desc: 'Every hit has a 4% chance per level to do 4× damage.', hooks: { dmg(G, d, e, o, n) { if (o.kit || !lucky(G, 0.04 * n)) return d; G.text(e.x, e.y - e.hy - 14, 0, '#7aff8a', true, '×4!'); return d * 4; } } },
  { id: 'ir_shoes', rar: 'rare', max: 3, icon: '👞', name: 'Cobbler’s Trick', desc: 'Your special has a 20% chance per level to come straight back.', hooks: { spec(G, n) { if (lucky(G, 0.2 * n)) { G.p.specCdT = 0.4; say(G, '🍀 FREE SPECIAL!', '#7aff8a'); sfx.level(); } } } },
  { id: 'ir_pinch', rar: 'rare', max: 3, icon: '🤏', name: 'Pinch!', desc: 'When you get hurt there is a 50% chance every foe close by gets pinched for heavy damage. Harder per level.', hooks: { hurt(G, d, n) { if (d > 0 && lucky(G, 0.5)) bag(G, 'ir_pinch').go = n; return d; }, tick(G) { const k = bag(G, 'ir_pinch'); if (!k.go) return; const n = k.go; k.go = 0; foes(G, G.p.x, G.p.y, 75 * G.p.area, (e) => smack(G, e, U(G) * (3 + 3 * n), { kb: 120, col: '#5cc44c' })); G.ring(G.p.x, G.p.y, 75 * G.p.area, '#5cc44c'); say(G, '🤏 PINCH!', '#7aff8a'); } } },
  { id: 'ir_flip', rar: 'rare', max: 3, icon: '🪙', name: 'Heads or Tails', desc: 'Every 8 seconds a coin flips. Heads: +30% damage. Tails: 30% less damage taken. Lasts until the next flip. +10% per level.',
    hooks: { tick(G, dt) { const k = bag(G, 'ir_flip'); k.t = (k.t ?? 1) - dt; if (k.t <= 0) { k.t = 8; k.h = Math.random() < 0.5; say(G, k.h ? '🪙 HEADS!' : '🪙 TAILS!'); sfx.tick(); } }, dmg: (G, d, e, o, n) => (bag(G, 'ir_flip').h === true ? d * (1.2 + 0.1 * n) : d), hurt: (G, d, n) => (bag(G, 'ir_flip').h === false ? d * (0.8 - 0.1 * n) : d) } },
  card('ir_rainbow', 'rare', '🌈', 'Taste of the Rainbow', T.kills(20), A.beam({ a: 'a rainbow', d: 5, w: 20, col: '#ff9ad0', frz: 0.6 })),
  card('ir_wee', 'rare', '🧙', 'Wee Helper', T.every(15, 1), A.pal({ a: 'a tiny leprechaun', icon: '🎩', d: 3, size: 13, sp: 160, col: '#5cc44c' })),
  { id: 'ir_seven', rar: 'rare', max: 3, icon: '🎰', name: 'Lucky Seven', desc: 'Every 7th kill has a 77% chance to explode into coins. Bigger per level.', hooks: { kill(G, e, n) { const k = bag(G, 'ir_seven'); k.n = (k.n || 0) + 1; if (k.n % 7 === 0 && lucky(G, 0.77)) put(G, { k: 'kdrop', x: e.x, y: e.y, t: 0.12, icon: '🪙', d: 3 + 2 * n, r: 38 + 6 * n, col: '#ffd24c', o: {} }); } } },
  { id: 'ir_dice', rar: 'epic', max: 2, icon: '🎲', name: 'Loaded Dice', desc: 'Roll a die every level: +4% damage per pip until the next roll. A six also fills your ultimate. +2% a pip per level.', hooks: { level(G) { const k = bag(G, 'ir_dice'); k.r = Math.max(1 + ((Math.random() * 6) | 0), G.pk.luck > 2 ? 3 : 1); if (k.r === 6) G.ult = 100; say(G, `🎲 ${k.r}!`); }, dmg: (G, d, e, o, n) => d * (1 + (bag(G, 'ir_dice').r || 0) * (0.02 + 0.02 * n)) } },
  { id: 'ir_slots', rar: 'epic', max: 3, icon: '🎰', name: 'One-Armed Bandit', desc: 'Every 10 seconds the slots spin. Three of a kind: a huge blast. A pair: heal 8%. Nothing: some XP. Better per level.',
    hooks: { tick(G, dt, n) { const k = bag(G, 'ir_slots'), p = G.p; k.t = (k.t ?? 4) - dt; if (k.t > 0 || (!G.boss && !close(G, p, 220).length)) return; k.t = 10; const S = ['🍀', '🌈', '🪙'], r = [pick(S), pick(S), pick(S)]; if (lucky(G, 0.12)) r[1] = r[2] = r[0]; const same = new Set(r).size; say(G, r.join('')); if (same === 1) { const R = 130 * p.area; foes(G, p.x, p.y, R, (e) => smack(G, e, U(G) * (8 + 4 * n), { kb: 220, col: '#ffd24c' })); G.ring(p.x, p.y, R, '#ffd24c'); G.burst(p.x, p.y, 40, '#ffd24c', 180, 0.9); G.shake = 6; sfx.infinite(); } else if (same === 2) { G.heal(p.maxHp * (0.06 + 0.02 * n)); sfx.level(); } else { G.dropXp(p.x + 16, p.y, (4 + G.lvl) * n); sfx.tick(); } } } },
  { id: 'ir_blarney', rar: 'epic', max: 1, icon: '🪨', name: 'Kiss the Blarney Stone', desc: '+3 Luck. +15 max HP.', apply: (G, p) => { luckUp(3)(G); p.maxHp += 15; p.hp += 15; } },
  { id: 'ir_jackpot', rar: 'legendary', max: 2, icon: '💎', name: 'JACKPOT!', desc: 'Every kill has a 0.6% chance per level to hit the jackpot: full heal, full ultimate, and coins rain on every foe.', hooks: { kill(G, e, n) { const k = bag(G, 'ir_jackpot'); if (k.cd > G.time || !lucky(G, 0.006 * n)) return; k.cd = G.time + 12; G.heal(G.p.maxHp); G.ult = 100; for (const q of close(G, G.p, 260, 16)) put(G, { k: 'kdrop', x: q.x, y: q.y, t: rand(0.2, 0.9), icon: '🪙', d: 8, r: 40, col: '#ffd24c', o: {} }); say(G, '💎 JACKPOT!!!'); G.shake = 7; sfx.infinite(); } } },
  { id: 'ir_crown', rar: 'legendary', max: 1, v: 0, icon: '👑', name: 'Crown of Clovers', desc: '+2 Luck. Each point of Luck also gives +4% damage.', apply: luckUp(2), hooks: { dmg: (G, d) => d * (1 + 0.04 * (G.pk.luck || 0)) } },
  { id: 'ir_over', rar: 'legendary', max: 1, v: 1, icon: '🌈', name: 'Over the Rainbow', desc: 'Every 6 seconds you turn the next colour. Red: +40% damage. Gold: every hit crits more (+25%). Green: heal 2% a second. Blue: 40% less damage taken.',
    hooks: { tick(G, dt) { const k = bag(G, 'ir_over'), c = Math.floor(G.time / 6) % 4; if (c !== k.c) { if (k.c === 1) G.p.crit -= 0.25; if (c === 1) G.p.crit += 0.25; k.c = c; say(G, ['RED!', 'GOLD!', 'GREEN!', 'BLUE!'][c], ['#ff5a4a', '#ffd24c', '#5cc44c', '#5ab4ff'][c]); } if (c === 2) G.heal(G.p.maxHp * 0.02 * dt, true); if (Math.random() < 0.3) G.spark(G.p.x + rand(-9, 9), G.p.y - rand(0, 24), 1, ['#ff5a4a', '#ffd24c', '#5cc44c', '#5ab4ff'][c], 12, 0.6, 2, true, -24); }, dmg: (G, d) => (bag(G, 'ir_over').c === 0 ? d * 1.4 : d), hurt: (G, d) => (bag(G, 'ir_over').c === 3 ? d * 0.6 : d) } },
  // modifiers: all of them are a gamble
  mod('ir_m_charm', 8, '🍀', 'The Luck o’ the Draw', '+3 Luck. Foes have 15% more HP.', { apply: (G) => { luckUp(3)(G); G.mod.hpMul *= 1.15; } }),
  mod('ir_m_wild', 10, '🎲', 'All Over the Place', 'Every hit you land does anything from 40% to 200% damage.', { hooks: { dmg: (G, d) => d * rand(0.4, 2) } }),
  mod('ir_m_coin', 10, '🪙', 'Flip for It', 'Each foe flips a coin. Heads: +60% HP and double XP. Tails: half HP.', { hooks: { spawn(G, e) { if (e.boss || e.prop) return; const h = Math.random() < 0.5, m = h ? 1.6 : 0.5; e.hp *= m; e.maxHp *= m; if (h) e.xp *= 2; } } }),
  mod('ir_m_thirteen', 13, '🐈‍⬛', 'Unlucky Thirteen', '13% of hits on you do double damage. 13% of your hits do triple.', { hooks: { dmg: (G, d) => (Math.random() < 0.13 ? d * 3 : d), hurt: (G, d) => (Math.random() < 0.13 ? d * 2 : d) } }),
  mod('ir_m_wheel', 10, '🎡', 'Wheel of Fortune', 'Every level spins a wheel: you get +40% damage, +25% speed, a full heal… or 30% more foes.', { hooks: { level(G) { const k = bag(G, 'ir_m_wheel'); if (k.w === 1) G.p.speed /= 1.25; if (k.w === 3) G.mod.spawnMul /= 1.3; k.w = (Math.random() * 4) | 0; if (k.w === 1) G.p.speed *= 1.25; if (k.w === 2) G.p.hp = G.p.maxHp; if (k.w === 3) G.mod.spawnMul *= 1.3; say(G, ['🎡 POWER!', '🎡 SPEED!', '🎡 HEALED!', '🎡 COMPANY!'][k.w]); }, dmg: (G, d) => (bag(G, 'ir_m_wheel').w === 0 ? d * 1.4 : d) } }),
  mod('ir_m_rainbow', 12, '🌈', 'Double or Nothing', 'Elites have twice the HP, and half of them drop a card chest.', { hooks: { spawn(G, e) { if (e.elite && !e.boss) { e.hp *= 2; e.maxHp *= 2; } }, kill(G, e) { if (e.elite && !e.boss && Math.random() < 0.5) G.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: false, t: 0 }); } } }),
];

// ═════════ THE QUEEN'S BIRTHDAY: exactly 100 cards ═════════
const QUEEN = [
  // ── the dressing table (15) ──
  stat('qn_lipstick', 'common', '💄', 'Lipstick Warpaint', { crit: 0.03, critMul: 0.12 }),
  card('qn_blush', 'common', '😊', 'Blush', T.hurt(7), A.charm({ n: 2, verb: 'stop to stare', t: 2.5, icon: '💗' })),
  card('qn_mascara', 'rare', '👁️', 'Waterproof Mascara', T.every(7), A.beam({ a: 'one look', d: 4, col: '#5a4a7a' })),
  card('qn_powder', 'common', '☁️', 'Powder Puff', T.dash(), A.patch({ a: 'a cloud of powder', r: 34, t: 3, slow: 1, col: '#ffd8e8', up: 'Longer lasting' })),
  card('qn_mirror', 'rare', '🪞', 'Magic Mirror', T.every(14, 2), A.shield({ a: 'a mirror', icon: '🪞' })),
  card('qn_perfume', 'common', '🧴', 'Royal Perfume', T.burst(), A.patch({ a: 'a cloud of perfume', r: 44, t: 4, d: 1.3, at: 'you', col: '#c08aff', icon: '🌸' })),
  card('qn_glitter', 'rare', '✨', 'Glitter Gets Everywhere', T.crit(1), A.boom({ a: 'a glitter bomb', d: 2.5, r: 36, col: '#ffd0f0', icon: '✨' })),
  stat('qn_nails', 'common', '💅', 'Fresh Manicure', { thorns: 4, fireRate: 0.03 }),
  stat('qn_contour', 'common', '🖌️', 'Contouring', { armor: 1, dmgMul: 0.04 }),
  when('qn_eyeliner', 'rare', '🪶', 'Winged Eyeliner', 0.15, 'against foes far away from you', (G, e) => dist(e, G.p) > 105),
  stat('qn_glow', 'common', '🌅', 'Healthy Glow', { regen: 0.5 }),
  card('qn_hairspray', 'rare', '💨', 'Extra Strong Hairspray', T.spec(), A.nova({ a: 'a cloud of hairspray', r: 80, d: 2, frz: 1.4, kb: 0, col: '#c8f0ff', word: 'HOLD!' })),
  card('qn_curlers', 'rare', '🌀', 'Hot Curlers', T.every(9), A.mines({ n: 4, icon: '🌀', things: 'hot curlers', d: 4, burn: 1, col: '#ff8a5a' })),
  { id: 'qn_palette', rar: 'epic', max: 3, icon: '🎨', name: 'Eyeshadow Palette', desc: 'Your look changes every 5 seconds. Ruby: hits burn. Sapphire: hits slow. Gold: +25% damage. Rose: kills heal 1 HP. Stronger per level.',
    hooks: { tick(G) { const k = bag(G, 'qn_palette'), c = Math.floor(G.time / 5) % 4; if (c !== k.c) { k.c = c; G.burst(G.p.x, G.p.y - 24, 8, ['#e0305a', '#5ab4ff', '#ffd24c', '#ff9ac0'][c], 60, 0.5); } }, dmg: (G, d, e, o, n) => (bag(G, 'qn_palette').c === 2 ? d * (1.1 + 0.15 * n) : d), hit(G, e, d, o, n) { const c = bag(G, 'qn_palette').c; if (c === 0) { e.burnT = 2; e.burnDps = Math.max(e.burnDps || 0, U(G) * 0.7 * n); } else if (c === 1 && !e.boss) e.slowE = G.time + 1 + n * 0.5; }, kill(G, e, n) { if (bag(G, 'qn_palette').c === 3) G.heal(n, true); } } },
  { id: 'qn_makeover', rar: 'legendary', max: 2, icon: '💇', name: 'Total Makeover', desc: 'Every 16 seconds the toughest foe nearby (not a boss) gets a makeover, feels wonderful and goes home. It leaves its XP and a heart. 4 seconds sooner per level.',
    hooks: { tick(G, dt, n) { const k = bag(G, 'qn_makeover'); k.t = (k.t ?? 5) - dt; if (k.t > 0) return; let b = null; foes(G, G.p.x, G.p.y, 190, (e) => { if (!e.boss && !e.champ && (!b || e.maxHp > b.maxHp)) b = e; }); if (!b) return; k.t = 20 - 4 * n; G.text(b.x, b.y - b.hy - 16, 0, '#ff9ac0', true, '💇 GORGEOUS!'); G.burst(b.x, b.y - 10, 24, '#ff9ac0', 110, 0.8); G.pickups.push({ k: 'heart', x: b.x, y: b.y, v: 25, mag: false, t: 0 }); sfx.level(); G.hurt(b, b.maxHp * 1.1, { raw: true, kit: true }); } } },
  // ── the doctor is in (17) ──
  card('qn_bandaid', 'common', '🩹', 'Plaster with Ducks On', T.hurt(6), A.heal({ v: 0.04 })),
  stat('qn_vitamins', 'common', '🍊', 'Daily Vitamins', { maxHp: 22 }),
  when('qn_thermometer', 'common', '🌡️', 'You Have a Fever', 0.15, 'against burning foes', (G, e) => e.burnT > 0),
  card('qn_booster', 'common', '💉', 'Booster Shot', T.hits(30), A.heal({ v: 0.02 })),
  card('qn_checkup', 'rare', '🩺', 'Yearly Check-Up', T.every(8), A.mark({ v: 0.35, word: 'SAY AAH!', icon: '🩺', col: '#86e4ff' })),
  when('qn_xray', 'rare', '🦴', 'X-Ray Vision', 0.25, 'against foes that are not hurt yet', (G, e) => e.hp >= e.maxHp * 0.98),
  card('qn_prescription', 'common', '💊', 'Prescription', T.kills(35), A.loot({ k: 'heart', a: 'a heart' })),
  card('qn_ambulance', 'epic', '🚑', 'Ambulance', T.low(7), A.heal({ v: 0.09, up: 0.04 })),
  stat('qn_hands', 'common', '🧤', 'Steady Hands', { fireRate: 0.06, range: 0.06 }),
  soft('qn_cast', 'rare', '🦿', 'Signed Plaster Cast', 0.12, 'while you are below half health', (G) => G.p.hp < G.p.maxHp * 0.5),
  card('qn_nurse', 'rare', '🐤', 'Nurse Duckling', T.level(), A.pal({ a: 'Nurse Duckling', icon: '🐤', t: 30, d: 2.2, size: 13, sp: 150 })),
  card('qn_waiting', 'rare', '🛋️', 'The Waiting Room', T.every(10), A.charm({ n: 3, verb: 'fall asleep', t: 3.5, icon: '💤', col: '#9ad0ff' })),
  card('qn_apple', 'common', '🍎', 'An Apple a Day', T.safe(6), A.heal({ v: 0.03 })),
  card('qn_soap', 'rare', '🧼', 'Wash Your Hands', T.kills(15), A.sap({ a: 'all germs nearby', v: 0.2, r: 90, col: '#9af0ff' })),
  card('qn_note', 'common', '📝', 'Doctor’s Note', T.heart(), A.buff({ k: 'guard', v: 0.3, t: 5, word: 'EXCUSED!', col: '#9ad0ff' })),
  { id: 'qn_clear', rar: 'epic', max: 2, icon: '⚡', name: 'CLEAR!', desc: 'Once per level, the hit that would finish you restarts your heart instead: back to 30% HP, and everyone close gets a shock. More HP per level.',
    hooks: rescue('qn_clear', 0.3, '⚡ CLEAR!', '#9af0ff', (G, n) => foes(G, G.p.x, G.p.y, 110, (e) => smack(G, e, U(G) * 5 * n, { kb: 200, frz: 1 }))) },
  { id: 'qn_medicine', rar: 'legendary', max: 2, icon: '⚕️', name: 'Queen of Medicine', desc: '+1 HP a second. Healing you do not need is saved up: every 15 HP of it bursts out and hurts everyone close. Harder per level.', apply: (G, p) => { p.regen += 1; },
    hooks: { over(G, a) { const k = bag(G, 'qn_medicine'); k.v = (k.v || 0) + a; }, tick(G, dt, n) { const k = bag(G, 'qn_medicine'), p = G.p; if (!(k.v >= 15) || k.cd > G.time) return; k.v = Math.min(15, k.v - 15); k.cd = G.time + 0.6; const r = 95 * p.area; foes(G, p.x, p.y, r, (e) => smack(G, e, U(G) * (3 + 3 * n), { kb: 90, col: '#7affc0' })); G.ring(p.x, p.y, r, '#7affc0'); sfx.heart(); } } },
  // ── centre stage (15) ──
  stat('qn_slippers', 'common', '🩰', 'Satin Slippers', { speed: 0.05, dashCd: 0.05 }),
  card('qn_pirouette', 'common', '💃', 'Pirouette', T.dash(), A.whirl({ a: 'you spin', icon: '🎀', t: 1, d: 1.4, r: 44, col: '#ff9ac0' })),
  card('qn_arabesque', 'rare', '🦩', 'Arabesque', T.still(1.2), A.nova({ a: 'perfect balance', r: 74, d: 3.5, col: '#ffc0e0' })),
  card('qn_jete', 'rare', '🦘', 'Grand Jeté', T.dash(), A.buff({ k: 'rate', v: 0.15, t: 2.5, col: '#ff9ac0' })),
  soft('qn_tutu', 'common', '👗', 'Bouncy Tutu', 0.07, 'while you are moving', (G) => Math.hypot(G.p.x - (G.p._qx ?? G.p.x), G.p.y - (G.p._qy ?? G.p.y)) > 0.2, { hooks: null }),
  card('qn_swan', 'legendary', '🦢', 'Swan Lake', T.every(12, 2), A.shots({ n: 7, up: 3, icon: '🦢', things: 'swans', d: 3.5, sp: 240, col: '#ffffff', frz: 0.5 })),
  card('qn_encore', 'epic', '👏', 'Encore!', T.ult(), A.buff({ k: 'dmg', v: 0.4, up: 0.15, t: 10, word: 'ENCORE!' })),
  card('qn_recital', 'rare', '🎹', 'Surprise Recital', T.crowd(6, 8), A.nova({ a: 'a very loud chord', r: 90, d: 3, frz: 1, kb: 120, col: '#c08aff', word: 'DUN DUN DUN!' })),
  card('qn_ribbon', 'rare', '🎀', 'Ribbon Dance', T.every(9), A.pull({ a: 'foes' })),
  card('qn_bow', 'common', '🙇', 'Take a Bow', T.elite(), A.charge({ k: 'ult', v: 12 })),
  when('qn_tiptoe', 'common', '👣', 'On Tiptoe', 0.1, 'in the 3 seconds after a dash', (G) => bag(G, 'qn_tiptoe').t > G.time),
  card('qn_musicbox', 'common', '🎼', 'Music Box', T.walk(110), A.patch({ a: 'a lullaby', r: 48, t: 4, slow: 1.5, d: 0.6, col: '#ffe0a0', icon: '🎵' })),
  stat('qn_rosin', 'common', '🧱', 'Sturdy Landing', { kbMul: 0.2, armor: 1 }),
  card('qn_lights', 'rare', '🔦', 'Stage Lights', T.burst(), A.rain({ n: 3, icon: '🌟', things: 'stage lights', d: 2.5, col: '#fff0a0' })),
  { id: 'qn_prima', rar: 'legendary', max: 1, icon: '👯', name: 'Prima Ballerina', desc: 'Every second you go without getting hurt: +2% damage and +1% speed, up to 20 times. One hit takes half of it away.',
    hooks: { tick(G, dt) { const k = bag(G, 'qn_prima'), o = k.n || 0; k.t = Math.min(20, (k.t || 0) + dt); k.n = Math.floor(k.t); if (k.n !== o) { G.p.speed *= (1 + 0.01 * k.n) / (1 + 0.01 * o); if (k.n === 20) { say(G, '🩰 PERFECT!', '#ff9ac0'); sfx.level(); } } }, hurt(G, d) { const k = bag(G, 'qn_prima'); if (d > 0) k.t = (k.t || 0) / 2; return d; }, dmg: (G, d) => d * (1 + 0.02 * (bag(G, 'qn_prima').n || 0)) } },
  // ── the fairy garden (18) ──
  card('qn_seeds', 'common', '🌱', 'Packet of Seeds', T.kills(14), A.patch({ a: 'a flower bed', r: 28, t: 6, heal: 0.015, col: '#8ae07a', icon: '🌼' })),
  card('qn_bees', 'rare', '🐝', 'Royal Bees', T.every(6), A.shots({ n: 3, icon: '🐝', things: 'bees', d: 1.8, col: '#ffd24c', sp: 260 })),
  card('qn_butterflies', 'common', '🦋', 'Butterfly House', T.dash(), A.shots({ n: 2, icon: '🦋', things: 'butterflies', d: 1.8, col: '#c08aff' })),
  card('qn_toadstool', 'common', '🍄', 'Toadstool Ring', T.hurt(7), A.mines({ n: 4, icon: '🍄', things: 'toadstools', d: 3, col: '#ff6a5a', slow: 2 })),
  stat('qn_dew', 'common', '💧', 'Morning Dew', { regen: 0.3, pickup: 0.15 }),
  card('qn_ladybird', 'common', '🐞', 'Lucky Ladybird', T.level(), A.shield({ a: 'a ladybird', icon: '🐞' })),
  card('qn_ivy', 'rare', '🌿', 'Poison Ivy', T.crit(2), A.patch({ a: 'a tangle of ivy', r: 32, t: 3, d: 1.4, slow: 1, col: '#5cc44c', icon: '🌿' })),
  card('qn_gnome', 'rare', '🧙', 'Garden Gnome', T.every(13), A.pal({ a: 'a grumpy gnome', icon: '🧙', d: 3, col: '#e03c32' })),
  card('qn_sunflower', 'common', '🌻', 'Sunflower', T.still(2), A.heal({ v: 0.03 })),
  card('qn_pixie', 'rare', '🧚', 'Pixie Dust', T.hits(18), A.zap({ n: 4, d: 2.2, a: 'a pixie', col: '#ffc0f0' })),
  soft('qn_snail', 'common', '🐌', 'Snail Shell', 0.14, 'while you stand still', (G) => bag(G, 'qn_snail').s),
  card('qn_can', 'common', '🚿', 'Watering Can', T.walk(90), A.rain({ n: 3, icon: '💧', things: 'big fat raindrops', d: 2.2, col: '#86c4ff', slow: 1 })),
  card('qn_ring', 'epic', '🧿', 'Fairy Ring', T.every(15, 1), A.patch({ a: 'a fairy ring', r: 46, t: 7, heal: 0.02, d: 1.6, at: 'you', col: '#ff9ad0', icon: '🍄' })),
  card('qn_bloom', 'rare', '🌸', 'In Full Bloom', T.elite(), A.rain({ n: 5, icon: '🌸', things: 'blossoms', d: 3.5, col: '#ffb0d0' })),
  card('qn_hedge', 'rare', '🌹', 'Royal Rose Hedge', T.crowd(5, 8), A.patch({ a: 'a wall of thorns', r: 58, t: 4, d: 2, at: 'you', col: '#e0305a', icon: '🌹' })),
  stat('qn_wings', 'common', '🪽', 'Borrowed Fairy Wings', { speed: 0.04, area: 0.05 }),
  card('qn_dragonfly', 'rare', '🛩️', 'Dragonfly Dart', T.spec(), A.beam({ a: 'a dragonfly', d: 4.5, col: '#5affd8' })),
  card('qn_hive', 'legendary', '🍯', 'The Queen Bee', T.kills(9), A.shots({ n: 4, up: 2, icon: '🐝', things: 'angry bees', d: 2.6, col: '#ffd24c', sp: 280 })),
  // ── once upon a time (18) ──
  card('qn_bookmark', 'common', '🔖', 'Bookmark', T.safe(5), A.buff({ k: 'dmg', v: 0.15, t: 5 })),
  card('qn_pages', 'rare', '📄', 'Page Turner', T.kills(18), A.beam({ a: 'a torn page', d: 4, col: '#fff0d0' })),
  card('qn_dragons', 'rare', '🐉', 'Here Be Dragons', T.every(11), A.rain({ n: 3, icon: '🐉', things: 'tiny dragons', d: 4, burn: 1, col: '#ff8a3a' })),
  card('qn_spindle', 'rare', '🧵', 'Spinning Wheel', T.hits(25), A.charm({ n: 3, verb: 'prick a finger and sleep', t: 3, icon: '💤' })),
  card('qn_porridge', 'common', '🥣', 'Just-Right Porridge', T.heart(), A.heal({ v: 0.05 })),
  card('qn_slipper', 'rare', '👠', 'Glass Slipper', T.dash(), A.nova({ a: 'breaking glass', r: 46, d: 2, col: '#c8f4ff' })),
  stat('qn_beanstalk', 'common', '🫘', 'Magic Beans', { area: 0.06, maxHp: 8 }),
  when('qn_hood', 'rare', '🐺', 'What Big Teeth', 0.2, 'against elites and bosses', (G, e) => e.elite || e.boss),
  { id: 'qn_wishes', rar: 'epic', max: 2, icon: '🧞', name: 'Three Wishes', desc: 'Every level comes with three wishes: the first three times you fall below half health you heal 15% and shine: 1 second where nothing hurts. +5% per level.', hooks: { level(G) { bag(G, 'qn_wishes').n = 3; }, tick(G, dt, n) { const k = bag(G, 'qn_wishes'), p = G.p; if (k.n === undefined) k.n = 3; if (k.n <= 0 || p.hp > p.maxHp * 0.5 || p.hp <= 0 || k.cd > G.time) return; k.n--; k.cd = G.time + 3; G.heal(p.maxHp * (0.1 + 0.05 * n)); p.inv = Math.max(p.inv, 1); say(G, `🧞 ${k.n} WISH${k.n === 1 ? '' : 'ES'} LEFT`, '#c08aff'); G.ring(p.x, p.y, 40, '#c08aff'); sfx.level(); } } },
  card('qn_pumpkin', 'epic', '🎃', 'Pumpkin Carriage', T.ult(), A.rain({ n: 9, up: 3, icon: '🎃', things: 'pumpkins', d: 5, r: 36, col: '#ff9a3a' })),
  card('qn_apprentice', 'rare', '🪄', 'The Sorcerer’s Apprentice', T.spec(), A.zap({ n: 5, d: 2.8, a: 'a stray spell', col: '#d0a0ff' })),
  card('qn_once', 'common', '📖', 'Once Upon a Time', T.level(), A.buff({ k: 'speed', v: 0.15, t: 25 })),
  card('qn_moral', 'rare', '🦉', 'The Moral of the Story', T.low(5), A.nova({ a: 'a wise owl', r: 80, d: 4, kb: 220, col: '#d8b080', word: 'HOO!' })),
  card('qn_twist', 'common', '🙃', 'Plot Twist', T.kills(25), A.charge({ k: 'spec', v: 3 })),
  { id: 'qn_plot', rar: 'epic', max: 3, icon: '🛡️', name: 'Plot Armour', desc: 'You are the main character. 10% of hits per level simply do not happen.', hooks: { hurt(G, d, n) { if (!(d > 0) || Math.random() > 0.1 * n) return d; G.p.inv = Math.max(G.p.inv, 0.4); say(G, '📖 NOT IN THIS STORY', '#ffe0a0'); sfx.card(); return 0; } } },
  { id: 'qn_ever', rar: 'legendary', max: 1, icon: '🏰', name: 'Happily Ever After', desc: 'For every different birthday card of the Queen you hold: +2% damage and 1% less damage taken.', hooks: { dmg: (G, d) => d * (1 + 0.02 * held(G)), hurt: (G, d) => d * Math.max(0.5, 1 - 0.01 * held(G)) } },
  card('qn_toll', 'common', '🧌', 'Troll Toll', T.elite(), A.loot({ k: 'xp', a: 'a bag of XP', n: 2 })),
  stat('qn_library', 'common', '📚', 'Library Card', { xpMul: 0.1 }),
  // ── tea with the Queen (17) ──
  card('qn_tea', 'common', '🫖', 'Tea at Four', T.every(10), A.heal({ v: 0.03 })),
  stat('qn_scone', 'common', '🥯', 'Scones and Jam', { maxHp: 12, killHeal: 0.1 }),
  card('qn_cupcake', 'common', '🧁', 'Birthday Cupcake', T.burst(), A.heal({ v: 0.025 })),
  card('qn_candles', 'rare', '🕯️', 'How Many Candles?', T.hits(12), A.boom({ a: 'a candle', d: 2.4, burn: 1, col: '#ffb04a', icon: '🕯️' })),
  when('qn_jewels', 'common', '💎', 'Crown Jewels', 0.1, 'while you are above 90% HP', (G) => G.p.hp >= G.p.maxHp * 0.9),
  card('qn_sceptre', 'rare', '🔱', 'Royal Sceptre', T.burst(), A.beam({ a: 'a royal ray', d: 3.5, col: '#ffd24c' })),
  card('qn_guard', 'rare', '💂', 'Royal Guard', T.hurt(10), A.pal({ a: 'a royal guard', icon: '💂', d: 3.2, t: 9, col: '#e03c32', size: 16 })),
  card('qn_present', 'epic', '🎁', 'Birthday Present', T.kills(130), A.loot({ k: 'chest', a: 'a card chest', up: 0 }), { max: 1 }),
  card('qn_balloons', 'common', '🎈', 'Pink Balloons', T.walk(75), A.mines({ n: 3, icon: '🎈', things: 'balloons', d: 3, col: '#ff7ac0' })),
  card('qn_confetti', 'common', '🎉', 'Confetti Popper', T.heart(), A.nova({ a: 'a popper', r: 70, d: 3, kb: 140, col: '#ffd24c', word: 'SURPRISE!' })),
  card('qn_teapot', 'rare', '☕', 'Short and Stout', T.kills(22), A.pal({ a: 'a furious teapot', icon: '🫖', d: 3.4, t: 7, col: '#ffc0e0', size: 16 })),
  stat('qn_slice', 'common', '🍰', 'A Corner Slice', { dmgMul: 0.06 }),
  card('qn_decree', 'legendary', '📜', 'By Royal Decree', T.every(14, 2), A.nova({ a: 'a royal order', r: 150, d: 4, frz: 2.2, kb: 0, col: '#ffd24c', word: '👑 KNEEL!' })),
  card('qn_ducklings', 'common', '🐥', 'Royal Ducklings', T.burst(), A.shots({ n: 2, icon: '🐥', things: 'ducklings', d: 2, col: '#ffe14a' })),
  card('qn_wave', 'common', '👋', 'The Royal Wave', T.spec(), A.charm({ n: 4, verb: 'wave back', t: 1.8, icon: '👋', col: '#ffd24c' })),
  stat('qn_bow2', 'common', '🎗️', 'Pink Ribbons', { ultGain: 0.1, specMul: 0.05 }),
  card('qn_curtsy', 'common', '🤲', 'Curtsy', T.crowd(7, 6), A.buff({ k: 'guard', v: 0.3, t: 4, word: 'M’LADY!', col: '#ff9ac0' })),
];
const held = (G) => QUEEN.reduce((n, c) => n + (G.owned[c.id] ? 1 : 0), 0);
{ // the four that watch how you move
  const by = Object.fromEntries(QUEEN.map((c) => [c.id, c]));
  by.qn_tiptoe.hooks.dash = (G) => { bag(G, 'qn_tiptoe').t = G.time + 3; };
  const still = (id) => ({ tick(G) { const k = bag(G, id), p = G.p; k.s = k.x === p.x && k.y === p.y; k.x = p.x; k.y = p.y; } });
  Object.assign(by.qn_snail.hooks, still('qn_snail'));
  by.qn_tutu.hooks = { ...still('qn_tutu'), hurt: (G, d, n) => (bag(G, 'qn_tutu').s ? d : d * (1 - 0.07 * n)) };
}
const QUEEN_MODS = [
  mod('qn_m_ball', 10, '💃', 'The Royal Ball', 'Everyone dances: you and every foe move 18% faster. Dash comes back 25% sooner.', { apply: (G, p) => { G.slow *= 1.18; p.speed *= 1.18; p.dashCd *= 0.75; } }),
  mod('qn_m_midnight', 12, '🕛', 'Before Midnight', 'The first minute of every level you do +40% damage. After that, 15% less.', { hooks: { dmg: (G, d) => d * (G.t < 60 ? 1.4 : 0.85) } }),
  mod('qn_m_pink', 5, '🩷', 'Everything Is Pink Now', '+25 max HP, and hearts drop twice as often. Foes have 12% more HP.', { apply: (G, p) => { p.maxHp += 25; p.hp += 25; p.heartDrop += 0.012; G.mod.hpMul *= 1.12; } }),
  mod('qn_m_court', 12, '👑', 'Uninvited Courtiers', 'Elites are twice as common. Every elite you beat heals you 6%.', { apply: (G) => { G.mod.eliteMul *= 2; }, hooks: { kill(G, e) { if (e.elite && !e.boss) G.heal(G.p.maxHp * 0.06); } } }),
];

// ═════════ DACIUS RAGE'S BIRTHDAY ═════════
// Any weapon with `gerald: true` (weapons.js) counts as a Gerald.
const gerald = (G) => !!(G.wpn && G.wpn.gerald), gx = (G) => (gerald(G) ? 2 : 1), G2 = ' Doubled with a Gerald.';
const addRage = (G, v) => { if (!G.rageOn) G.rage = Math.min(100, G.rage + v * G.p.rageGain); };
const RAGE = [
  { id: 'rg_love', rar: 'common', max: 4, icon: '🔫', name: 'Love You, Gerald', desc: `+6% damage.${G2}`, hooks: { dmg: (G, d, e, o, n) => d * (1 + 0.06 * n * gx(G)) } },
  { id: 'rg_oil', rar: 'common', max: 4, icon: '🛢️', name: 'Oil Change for Gerald', desc: `+5% attack speed.${G2}`, apply: (G, p) => { p.fireRate *= 1 + 0.05 * gx(G); } },
  { id: 'rg_polish', rar: 'common', max: 3, icon: '🧽', name: 'Gerald’s Spa Day', desc: `+3% crit chance and +6% crit damage.${G2}`, apply: (G, p) => { p.crit += 0.03 * gx(G); p.critMul += 0.06 * gx(G); } },
  stat('rg_temper', 'common', '😠', 'Short Fuse', { rageGain: 0.2 }),
  stat('rg_tantrum', 'common', '😤', 'Professional Tantrum', { rageDur: 0.12, dmgMul: 0.03 }),
  card('rg_grudge', 'common', '🤬', 'Hold a Grudge', T.hurt(2), A.charge({ k: 'rage', v: 8 })),
  card('rg_stomp', 'common', '🥾', 'Stompy Feet', T.walk(90), A.nova({ a: 'a stomp', r: 52, d: 2, col: '#ff8a3a' })),
  card('rg_wings', 'common', '🍗', 'Extra Hot Wings', T.heart(), A.nova({ a: 'fiery breath', r: 74, d: 3, burn: 1.5, col: '#ff6a1a', word: 'SPICY!' })),
  when('rg_seeing', 'rare', '🔴', 'Seeing Red', 0.18, 'while your rage is above half', (G) => G.rageOn || G.rage >= 50),
  when('rg_boil', 'rare', '🌡️', 'Boiling Point', 0.2, 'while you are below half health', (G) => G.p.hp < G.p.maxHp * 0.5),
  { id: 'rg_vein', rar: 'rare', max: 3, icon: '💢', name: 'That Vein on His Forehead', desc: 'Every 10 rage you have gives +2% damage per level. A full RAGE counts as 100.', hooks: { dmg: (G, d, e, o, n) => d * (1 + 0.002 * n * (G.rageOn ? 100 : G.rage || 0)) } },
  { id: 'rg_junior', rar: 'rare', max: 3, icon: '🔫', name: 'Gerald Junior', desc: 'Every 14 seconds a little Gerald sets up next to you and shoots for 6 seconds. With a Gerald in your hands, two of them come. 2 seconds sooner per level.',
    hooks: { tick(G, dt, n) { const k = bag(G, 'rg_junior'), p = G.p; k.t = (k.t ?? 4) - dt; if (k.t > 0 || (!G.boss && !close(G, p, 220).length)) return; k.t = 16 - 2 * n; for (let i = 0; i < gx(G); i++) G.gad.push({ k: 'geraldjr', x: p.x + (i ? -18 : 18), y: p.y + rand(-6, 10), t: 6, ft: 0, born: G.time }); say(G, 'GERALD JUNIOR!', '#ffb02e'); sfx.card(); } } },
  { id: 'rg_warm', rar: 'rare', max: 3, icon: '♨️', name: 'Warm Barrels', desc: 'The longer you keep hitting, the hotter it gets: up to +20% damage per level. Cools off after 2 seconds without a hit. Heats up twice as fast with a Gerald.',
    hooks: { hit(G, e, d, o) { if (o.kit) return; const k = bag(G, 'rg_warm'); k.h = Math.min(1, (k.h || 0) + 0.012 * gx(G)); k.t = G.time + 2; }, tick(G, dt) { const k = bag(G, 'rg_warm'); if (k.h && k.t < G.time) k.h = Math.max(0, k.h - dt); if (k.h > 0.8 && Math.random() < 0.2) G.spark(G.p.x + rand(-8, 8), G.p.y - 14, 1, '#ff8a3a', 14, 0.5, 2, true, -40); }, dmg: (G, d, e, o, n) => d * (1 + 0.2 * n * (bag(G, 'rg_warm').h || 0)) } },
  card('rg_scream', 'rare', '📢', 'Scream into a Pillow', T.burst(), A.nova({ a: 'a scream', r: 95, d: 1.5, frz: 0.8, kb: 180, col: '#ff5a3a' })),
  card('rg_flip', 'rare', '🪑', 'Table Flip', T.crowd(6, 8), A.nova({ a: 'a flying table', r: 80, d: 5, kb: 320, col: '#c8905a', word: 'ENOUGH!' })),
  card('rg_coals', 'rare', '🔥', 'Walk on Hot Coals', T.dash(), A.patch({ a: 'a strip of hot coals', r: 30, t: 4, d: 1.5, burn: 1, col: '#ff6a1a', icon: '🔥' })),
  card('rg_brim', 'rare', '☄️', 'Fire and Brimstone', T.kills(18), A.rain({ n: 4, icon: '☄️', things: 'fireballs', d: 4, burn: 1, col: '#ff7a1a' })),
  card('rg_letter', 'rare', '✉️', 'Return to Sender', T.hurt(6), A.shots({ n: 4, icon: '✉️', things: 'angry letters', d: 2.6, col: '#ffe0b0' })),
  card('rg_valley', 'rare', '🕯️', 'I Will Fear No Evil', T.low(6), A.patch({ a: 'a still, quiet light', r: 44, t: 5, heal: 0.04, slow: 1, at: 'you', col: '#fff0b0', icon: '🕯️' })),
  { id: 'rg_boom', rar: 'epic', max: 3, icon: '💥', name: 'Anger Management', desc: 'While your RAGE is on, every kill explodes. Bigger and harder per level.', hooks: { kill(G, e, n) { if (G.rageOn && !e.boss && G.gad.length < 60) put(G, { k: 'kdrop', x: e.x, y: e.y, t: 0.05, icon: '💥', d: 1.5 + 1.5 * n, r: 30 + 5 * n, col: '#ff7a1a', o: {} }); } } },
  { id: 'rg_bday', rar: 'epic', max: 2, icon: '🎂', name: 'It’s My Birthday and I’ll Rage If I Want To', desc: 'Every level starts with full rage. Rage lasts 15% longer per level.', apply: (G, p) => { p.rageDur *= 1.15; }, hooks: { level(G) { G.rage = 100; } } },
  card('rg_geraldrain', 'epic', '🦆', 'Ducks of Damnation', T.every(10, 1), A.rain({ n: 5, up: 2, icon: '🦆', things: 'furious ducks', d: 4.5, r: 34, col: '#ffe14a' })),
  { id: 'rg_family', rar: 'legendary', max: 1, icon: '👪', name: 'The Gerald Family Reunion', desc: '+20% damage and +15% attack speed. With a Gerald in your hands, also +1 bullet per shot and +1 pierce.', apply: (G, p) => { p.dmgMul *= 1.2; p.fireRate *= 1.15; if (gerald(G)) { p.projectiles++; p.pierce++; } } },
  { id: 'rg_hulk', rar: 'legendary', max: 1, icon: '👹', name: 'You Wouldn’t Like Him Angry', desc: 'While your RAGE is on you take 40% less damage, and every kill keeps it burning a little longer.', hooks: { hurt: (G, d) => (G.rageOn ? d * 0.6 : d), kill(G) { if (G.rageOn) G.rageT = Math.min(G.p.rageDur, G.rageT + 0.05); } } },
  { id: 'rg_inferno', rar: 'legendary', max: 1, v: 0, icon: '🌋', name: 'Mega Hell Is Other People', desc: 'Foes near you are always on fire, and burning foes take +20% damage.', hooks: { tick(G, dt) { const k = bag(G, 'rg_inferno'); k.t = (k.t || 0) - dt; if (k.t > 0) return; k.t = 0.5; foes(G, G.p.x, G.p.y, 85 * G.p.area, (e) => { e.burnT = 1.5; e.burnDps = Math.max(e.burnDps || 0, U(G) * 1.2); }); }, dmg: (G, d, e) => (e.burnT > 0 ? d * 1.2 : d) } },
  { id: 'rg_freeze', rar: 'legendary', max: 1, v: 1, icon: '🧊', name: 'A Cold Day in Hell', desc: 'Foes near you are always slowed. Slowed and frozen foes take +25% damage.', hooks: { tick(G, dt) { const k = bag(G, 'rg_freeze'); k.t = (k.t || 0) - dt; if (k.t > 0) return; k.t = 0.5; foes(G, G.p.x, G.p.y, 85 * G.p.area, (e) => { if (!e.boss) e.slowE = G.time + 1; }); }, dmg: (G, d, e) => (e.slowE > G.time || e.frz > G.time ? d * 1.25 : d) } },
  // modifiers
  mod('rg_m_anger', 10, '🤬', 'Everyone Is Angry', 'Rage fills twice as fast. Foes hit 20% harder.', { apply: (G, p) => { p.rageGain *= 2; G.mod.dmgTaken *= 1.2; } }),
  mod('rg_m_hot', 12, '🥵', 'Hotter Than Usual', 'Your hits set foes on fire. So does the floor: fireballs fall now and then.', { hooks: { hit(G, e) { e.burnT = 2; e.burnDps = Math.max(e.burnDps || 0, U(G) * 0.8); }, tick(G, dt) { const k = bag(G, 'rg_m_hot'); k.t = (k.t ?? 4) - dt; if (k.t <= 0) { k.t = 2.2; G.meteor(G.p.x + rand(-120, 120), G.p.y + rand(-80, 80), 16, 1.2, 32, '#ff7a1a'); } } } }),
  mod('rg_m_gerald', 8, '🔫', 'Bring Your Gerald to Work', '+25% damage with a Gerald. 10% less without one.', { hooks: { dmg: (G, d) => d * (gerald(G) ? 1.25 : 0.9) } }),
  mod('rg_m_legion', 15, '👿', 'Legion', '50% more foes, with 20% less HP. Your rage lasts 30% longer.', { apply: (G, p) => { G.mod.spawnMul *= 1.5; G.mod.hpMul *= 0.8; p.rageDur *= 1.3; } }),
];

export const PARTY_CARDS = [...tag('twobeard', TWOBEARD), ...tag('love', LOVE), ...tag('irish', IRISH), ...tag('queen', [...QUEEN, ...QUEEN_MODS]), ...tag('ragefest', RAGE)];
