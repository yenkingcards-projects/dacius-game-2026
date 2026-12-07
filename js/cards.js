// Every upgrade, boon, modifier and meal is a card.
import { weighted, pick, shuffle } from './util.js';

export const TREES = {
  lead: { name: 'Lead Hymn', icon: '🔫', color: '#ffb02e', desc: 'Minigun mastery. More bullets. Then more bullets. Ends in a 16-bullet psalm.', start: 'Starts with +15% fire rate.' },
  wrath: { name: 'Wrath', icon: '💢', color: '#ff4a4a', desc: 'Bulk, armor, ground pounds and rage that never ends.', start: 'Starts with +30 HP and Ground Pound.' },
  fire: { name: 'Hellfire', icon: '🔥', color: '#ff7a1a', desc: 'Burning bullets, exploding demons, shoulder flamethrowers.', start: 'Starts with Shoulder Flamers.' },
};

export const CARDS = [
  // ── LEAD HYMN ──
  { id: 'hot_barrels', tree: 'lead', tier: 1, rar: 'common', max: 5, icon: '🌡️', name: 'Hot Barrels', desc: '+18% minigun fire rate', apply: (G, p) => { p.fireRate *= 1.18; } },
  { id: 'hollow', tree: 'lead', tier: 1, rar: 'common', max: 5, icon: '🎯', name: 'Hollow Points', desc: '+15% damage', apply: (G, p) => { p.dmgMul *= 1.15; } },
  { id: 'hose', tree: 'lead', tier: 2, rar: 'rare', max: 4, icon: '🚿', name: 'Bullet Hose', desc: '+1 bullet per shot', apply: (G, p) => { p.projectiles++; } },
  { id: 'ap', tree: 'lead', tier: 2, rar: 'rare', max: 3, icon: '🪡', name: 'Armor Piercing', desc: 'Bullets pierce +1 demon, +10% damage', apply: (G, p) => { p.pierce++; p.dmgMul *= 1.1; } },
  { id: 'rockets', tree: 'lead', tier: 3, rar: 'epic', max: 5, icon: '🚀', name: 'Rocket Pod', desc: 'Back-mounted homing rockets. More per level.', apply: (G) => { G.w.rockets++; } },
  { id: 'sharp', tree: 'lead', tier: 3, rar: 'rare', max: 3, icon: '💥', name: 'Sharpshooter', desc: '+10% crit chance, +50% crit damage', apply: (G, p) => { p.crit += 0.1; p.critMul += 0.5; } },
  { id: 'psalm', tree: 'lead', tier: 4, rar: 'legendary', max: 1, icon: '📜', name: 'Bullet Psalm', desc: 'Every 20th volley fires a 16-bullet nova. +20% damage. Hallelujah.', apply: (G, p) => { p.psalm = true; p.dmgMul *= 1.2; } },
  // ── WRATH ──
  { id: 'skull', tree: 'wrath', tier: 1, rar: 'common', max: 5, icon: '💀', name: 'Thick Skull', desc: '+25 max HP, heal 25', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
  { id: 'gut', tree: 'wrath', tier: 1, rar: 'common', max: 5, icon: '🛡️', name: 'Iron Gut', desc: '+1 armor, +8% damage', apply: (G, p) => { p.armor += 1; p.dmgMul *= 1.08; } },
  { id: 'pound', tree: 'wrath', tier: 2, rar: 'epic', max: 5, icon: '🦶', name: 'Ground Pound', desc: 'Stomp shockwave that knocks demons flying.', apply: (G) => { G.w.pound++; } },
  { id: 'bloodthirst', tree: 'wrath', tier: 2, rar: 'rare', max: 3, icon: '🩸', name: 'Bloodthirst', desc: 'Heal 0.5 HP per kill', apply: (G, p) => { p.killHeal += 0.5; } },
  { id: 'fuse', tree: 'wrath', tier: 3, rar: 'rare', max: 3, icon: '🧨', name: 'Short Fuse', desc: '+50% rage gain, rage lasts +2s', apply: (G, p) => { p.rageGain *= 1.5; p.rageDur += 2; } },
  { id: 'spikes', tree: 'wrath', tier: 3, rar: 'rare', max: 3, icon: '🦔', name: 'Spiked Pauldrons', desc: 'Demons touching you take 40 damage/sec', apply: (G, p) => { p.thorns += 40; } },
  { id: 'unending', tree: 'wrath', tier: 4, rar: 'legendary', max: 1, icon: '🌋', name: 'Unending Rage', desc: 'Kills during rage extend it. Rage refills 50% after it ends. +20% damage.', apply: (G, p) => { p.unending = true; p.dmgMul *= 1.2; } },
  // ── HELLFIRE ──
  { id: 'kindle', tree: 'fire', tier: 1, rar: 'common', max: 5, icon: '🪵', name: 'Kindling', desc: '+12% damage to burning demons', apply: (G, p) => { p.burnBonus = (p.burnBonus || 0) + 0.12; } },
  { id: 'incend', tree: 'fire', tier: 1, rar: 'common', max: 5, icon: '🔥', name: 'Incendiary Rounds', desc: 'Bullets ignite demons (+6 burn dmg/s)', apply: (G, p) => { p.burn += 6; } },
  { id: 'boots', tree: 'fire', tier: 3, rar: 'epic', max: 1, icon: '🥾', name: 'Lava Boots', desc: 'Purple-tier gear. Lava stops hurting and heals 3 HP/s. +10% speed', apply: (G, p) => { p.lavaImmune = true; p.speed *= 1.1; } },
  { id: 'flamers', tree: 'fire', tier: 2, rar: 'epic', max: 5, icon: '🧯', name: 'Shoulder Flamers', desc: 'Your pauldrons breathe fire. Bigger cone per level.', apply: (G) => { G.w.flamers++; } },
  { id: 'volatile', tree: 'fire', tier: 2, rar: 'rare', max: 3, icon: '💣', name: 'Volatile Demons', desc: '+20% chance slain demons explode', apply: (G, p) => { p.explode += 0.2; } },
  { id: 'grenade', tree: 'fire', tier: 3, rar: 'epic', max: 5, icon: '🍍', name: 'Frag Grenades', desc: 'Lob burning grenades into crowds.', apply: (G) => { G.w.grenade++; } },
  { id: 'blast', tree: 'fire', tier: 3, rar: 'rare', max: 3, icon: '🌀', name: 'Blast Radius', desc: '+25% area for explosions, flames & stomps', apply: (G, p) => { p.area *= 1.25; } },
  { id: 'inferno', tree: 'fire', tier: 4, rar: 'legendary', max: 1, icon: '❤️‍🔥', name: 'Inferno Heart', desc: 'A permanent fire aura scorches everything near you. +20% damage.', apply: (G, p) => { G.w.aura = 1; p.dmgMul *= 1.2; } },
  // ── GENERIC ──
  { id: 'sabatons', rar: 'common', max: 4, icon: '👟', name: 'Swift Sabatons', desc: '+10% move speed', apply: (G, p) => { p.speed *= 1.1; } },
  { id: 'magnet', rar: 'common', max: 3, icon: '🧲', name: 'Duck Magnet', desc: '+40% pickup range', apply: (G, p) => { p.pickup *= 1.4; } },
  { id: 'snack', rar: 'common', max: 99, icon: '🍗', name: 'Royal Snack', desc: 'Heal 40% HP', apply: (G, p) => { G.heal(p.maxHp * 0.4, true); } },
  { id: 'ducky', rar: 'rare', max: 5, icon: '🐤', name: 'Rubber Ducky', desc: 'Orbiting rubber ducks bonk demons. +1 duck per level.', apply: (G) => { G.w.ducks++; } },
  { id: 'scholar', rar: 'common', max: 3, icon: '📚', name: 'Scholar of Hell', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
  { id: 'feather', rar: 'rare', max: 1, icon: '🪶', name: 'Lucky Feather', desc: 'Level-ups show 4 cards', apply: (G, p) => { p.luck++; } },
  { id: 'wind', rar: 'rare', max: 3, icon: '💨', name: 'Second Wind', desc: 'Dash cooldown −20%, +0.6 HP/s regen', apply: (G, p) => { p.dashCd *= 0.8; p.regen += 0.6; } },
  { id: 'thunder', rar: 'epic', max: 5, icon: '⚡', name: 'Thunder Quack', desc: 'Lightning chains between demons. More chains per level.', apply: (G) => { G.w.lightning++; } },
  // ── ∞ COMBO PIECES (rare; BROTHER makes them common) ──
  { id: 'wizard', rar: 'combo', max: 1, icon: '🧙', name: 'Court Wizard', desc: '+50% damage. He doubles anything he can get his hands on.', flavor: 'Pairs with… something reflective.', apply: () => {} },
  { id: 'mirror', rar: 'combo', max: 1, icon: '🪞', name: 'Echo Mirror', desc: '15% of hits echo a second time.', flavor: 'What if something doubled the echo?', apply: () => {} },
  { id: 'kiss', rar: 'combo', max: 1, icon: '💋', name: "Princess's Kiss", desc: 'Every kill heals 1 HP.', flavor: 'Royalty loves a loop.', apply: () => {} },
  { id: 'decree', rar: 'combo', max: 1, icon: '📯', name: "Queen's Decree", desc: 'Healing smites the nearest demon for 10× the amount.', flavor: 'By royal order, health is a weapon.', apply: () => {} },
  { id: 'mitosis', rar: 'combo', max: 1, icon: '🐣', name: 'Duck Mitosis', desc: '+1 orbit duck. Ducks sometimes lay new ducks on hit.', flavor: 'Ducks make ducks make…', apply: (G) => { G.extraDucks++; } },
  { id: 'egg', rar: 'combo', max: 1, icon: '🥚', name: 'Golden Egg', desc: '+1 orbit duck. Each orbit duck adds +25% duck damage.', flavor: 'More ducks, more damage, more…', apply: (G) => { G.extraDucks++; } },
  // ── ROYAL BOONS (Queen L & Princess A) ──
  { id: 'favor', rar: 'royal', max: 1, icon: '👑', name: "Queen's Favor", desc: '+30% damage', apply: (G, p) => { p.dmgMul *= 1.3; } },
  { id: 'ribbon', rar: 'royal', max: 1, icon: '🎀', name: "Princess's Ribbon", desc: '+1 bullet per shot, +10% fire rate', apply: (G, p) => { p.projectiles++; p.fireRate *= 1.1; } },
  { id: 'picnic', rar: 'royal', max: 1, icon: '🧺', name: 'Royal Picnic', desc: '+50 max HP, full heal', apply: (G, p) => { p.maxHp += 50; p.hp = p.maxHp; } },
  { id: 'coronation', rar: 'royal', max: 1, icon: '🏰', name: 'Coronation', desc: '+1 level to every weapon you own (or a free Rubber Ducky)', apply: (G) => { let any = false; for (const k in G.w) if (G.w[k] > 0 && k !== 'aura') { G.w[k]++; any = true; } if (!any) G.w.ducks++; } },
  { id: 'ward', rar: 'royal', max: 1, icon: '🌹', name: 'Garden Ward', desc: '+2 armor, +1 HP/s regen', apply: (G, p) => { p.armor += 2; p.regen += 1; } },
  { id: 'treasury', rar: 'royal', max: 1, icon: '💰', name: 'Royal Treasury', desc: '+35% XP, +30% pickup range', apply: (G, p) => { p.xpMul *= 1.35; p.pickup *= 1.3; } },
  { id: 'lullaby', rar: 'royal', max: 1, icon: '🎶', name: 'Lullaby of Thorns', desc: 'All demons move 15% slower', apply: (G) => { G.slow *= 0.85; } },
  { id: 'escort', rar: 'royal', max: 1, icon: '🦆', name: 'Golden Escort', desc: '+2 orbit ducks', apply: (G) => { G.w.ducks += 2; } },
    // ── DRAGON'S MAW EXCLUSIVES (only offered on boss levels) ──
  { id: 'scalebreaker', rar: 'epic', max: 3, boss: true, icon: '🐲', name: 'Scalebreaker', desc: '+35% damage to dragons and whelps', apply: (G, p) => { p.dragonDmg = (p.dragonDmg || 1) * 1.35; } },
  // ── HELL MODIFIERS (drawn at the start of every level) ──
  { id: 'm_meteor', rar: 'mod', max: 1, icon: '☄️', name: 'Meteor Shower', desc: 'Meteors rain down on everyone. +25% XP.', apply: (G) => { G.mod.meteor = true; G.mod.xpMul *= 1.25; } },
  { id: 'm_bonanza', rar: 'mod', max: 1, icon: '🐥', name: 'Duck Bonanza', desc: 'Golden ducks appear twice as often.', apply: (G) => { G.mod.duckRate *= 2; } },
  { id: 'm_glass', rar: 'mod', max: 1, icon: '🥂', name: 'Glass Cannon', desc: '+50% damage dealt. +50% damage taken.', apply: (G) => { G.mod.dmgDealt *= 1.5; G.mod.dmgTaken *= 1.5; } },
  { id: 'm_swarm', rar: 'mod', max: 1, icon: '🐜', name: 'The Swarm', desc: '+50% demons. +35% XP.', apply: (G) => { G.mod.spawnMul *= 1.5; G.mod.xpMul *= 1.35; } },
  { id: 'm_blood', rar: 'mod', max: 1, icon: '🌕', name: 'Blood Moon', desc: 'Elite demons 3× as common. Every elite drops a card chest.', apply: (G) => { G.mod.eliteMul *= 3; G.mod.chests = true; } },
  { id: 'm_haste', rar: 'mod', max: 1, icon: '⏩', name: 'Hasty Hell', desc: 'Everything moves 15% faster. Including you.', apply: (G) => { G.mod.haste *= 1.15; } },
  { id: 'm_cursed', rar: 'mod', max: 1, icon: '💀', name: 'Cursed Gold', desc: 'Level-ups show +1 card. Max HP −20%.', apply: (G, p) => { p.luck++; p.maxHp *= 0.8; } },
  { id: 'm_fog', rar: 'mod', max: 1, icon: '🌫️', name: 'Fog of Brimstone', desc: 'Demons have 20% less HP. Pickup range halved.', apply: (G, p) => { G.mod.hpMul *= 0.8; p.pickup *= 0.5; } },
  // ── GARDEN KITCHEN MEALS (one per run) ──
  { id: 'chili', rar: 'meal', max: 1, icon: '🌶️', name: 'Hellfire Chili', desc: '+15% damage this run', apply: (G, p) => { p.dmgMul *= 1.15; } },
  { id: 'salad', rar: 'meal', max: 1, icon: '🥗', name: 'Garden Salad', desc: '+30 max HP this run', apply: (G, p) => { p.maxHp += 30; p.hp += 30; } },
  { id: 'pancakes', rar: 'meal', max: 1, icon: '🥞', name: 'Duck Pancakes', desc: '+30% pickup range, ducks appear 25% more often', apply: (G, p) => { p.pickup *= 1.3; G.mod.duckRate *= 1.25; } },
  { id: 'pizza', rar: 'meal', max: 1, icon: '🍕', name: 'Brick Oven Pizza', desc: '+10% move speed, +1 armor', apply: (G, p) => { p.speed *= 1.1; p.armor += 1; } },
  { id: 'espresso', rar: 'meal', max: 1, icon: '☕', name: 'Lava Espresso', desc: '+15% attack speed, dash and special cooldowns −20%', apply: (G, p) => { p.fireRate *= 1.15; p.dashCd *= 0.8; p.specMul *= 0.8; } },
  { id: 'platter', rar: 'meal', max: 1, icon: '🍖', name: 'Pitmaster Platter', desc: '+20% damage, +1 armor', apply: (G, p) => { p.dmgMul *= 1.2; p.armor += 1; } },
  { id: 'honeycake', rar: 'meal', max: 1, icon: '🍰', name: 'Golden Honey Cake', desc: 'Ultimate charges 50% faster, +40% XP', apply: (G, p) => { p.ultGain *= 1.5; p.xpMul *= 1.4; } },
  { id: 'dragondinner', rar: 'meal', max: 1, icon: '🥘', name: 'Dragon Steak Dinner', desc: '+25% damage, +40 max HP, +50% damage to dragons', apply: (G, p) => { p.dmgMul *= 1.25; p.maxHp += 40; p.hp += 40; p.dragonDmg *= 1.5; } },
  { id: 'phoenixfeast', rar: 'meal', max: 1, icon: '🔥', name: 'Phoenix Feast', desc: 'Come back to life once at full HP. +30% damage. Start with a full ultimate.', apply: (G, p) => { G.revives++; p.dmgMul *= 1.3; G.ult = 100; } },
];
export const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const COMBOS = [
  { a: 'wizard', b: 'mirror', name: "WIZARD'S RECURSION", lines: ['Wizard doubles the hit', 'Mirror echoes the double', 'Wizard doubles the echo', 'Mirror echoes THAT…'] },
  { a: 'kiss', b: 'decree', name: 'ROYAL FEEDBACK LOOP', lines: ['A kill heals Dacius', 'The heal smites a demon', 'The smite kills', 'The kill heals Dacius…'] },
  { a: 'mitosis', b: 'egg', name: 'INFINITE QUACK', lines: ['A duck bonks, lays a duck', 'The new duck doubles duck damage', 'More damage, more bonks', 'More bonks, more ducks…'] },
];
const PARTNER = {};
COMBOS.forEach((c) => { PARTNER[c.a] = c.b; PARTNER[c.b] = c.a; });

export function treeCount(G, t) { let n = 0; for (const c of CARDS) if (c.tree === t) n += G.owned[c.id] || 0; return n; }
// picks needed in a tree to open tier t (mastery 4 knocks one pick off each tier)
export const tierNeed = (t, G, tree) => Math.max(0, (t - 1) * 2 - (G && G.tierDisc && G.tierDisc[tree] ? (t > 1 ? 1 : 0) : 0));

// Tree set bonuses: reaching 3 / 6 / 9 picks in one tree turns on a passive. Game code checks G.bonus('lead', 6).
export const TREE_BONUS = {
  lead: [
    { at: 3, icon: '🎯', name: 'Steady Hands', desc: 'Every 6th bullet is a guaranteed crit.' },
    { at: 6, icon: '↩️', name: 'Ricochet', desc: 'Bullet kills fire a free bullet at the next demon.' },
    { at: 9, icon: '🎼', name: 'Hymn of Lead', desc: '+25% fire rate, +1 pierce.', apply: (G, p) => { p.fireRate *= 1.25; p.pierce++; } },
  ],
  wrath: [
    { at: 3, icon: '🐗', name: 'Rhino Dash', desc: 'Dashing through demons smashes them for heavy damage.' },
    { at: 6, icon: '🔋', name: 'Rage Battery', desc: 'Getting hit fills rage 3× faster. Rage aura is 50% bigger.' },
    { at: 9, icon: '🗿', name: 'Last Stand', desc: 'Below 35% HP: +60% damage and 4 HP/s regen.' },
  ],
  fire: [
    { at: 3, icon: '🔥', name: 'Hot Spots', desc: 'Burning demons take +25% damage from everything.' },
    { at: 6, icon: '🌋', name: 'Wildfire', desc: 'Burning demons spread their fire when they die.' },
    { at: 9, icon: '🐦‍🔥', name: 'Phoenix', desc: 'Once per level, lethal damage triggers a huge blast and heals you to 50%.' },
  ],
};

function avail(G, c) {
  if (c.rar === 'royal' || c.rar === 'mod' || c.rar === 'meal') return false;
  if ((G.owned[c.id] || 0) >= c.max) return false;
  if (c.rar === 'combo' && !combosOpen(G)) return false;
  if (c.boss && !(G.L && G.L.boss)) return false;
  if (c.tree && c.tier > 1 && treeCount(G, c.tree) < tierNeed(c.tier, G, c.tree)) return false;
  return true;
}
// ∞ combo pieces only show up on stage 3 (any dragon level) unless BROTHER mode is on.
export const combosOpen = (G) => !!(G.brother || (G.L && G.L.boss));
const RW = { common: 60, rare: 26, epic: 13, legendary: 10, combo: 4 };
function comboPick(G, pool) {
  const cp = pool.filter((c) => c.rar === 'combo' && !G.owned[c.id]);
  if (!cp.length) return null;
  return cp.find((c) => G.owned[PARTNER[c.id]]) || pick(cp);
}

export function offer(G, n, boost = 0) {
  const pool = CARDS.filter((c) => avail(G, c));
  const w = (c) => {
    let x = RW[c.rar];
    if (c.rar === 'combo') { if (G.owned[PARTNER[c.id]]) x *= 4; return x; }
    if (c.tree) x *= c.tree === G.tree ? 2.2 : 0.7;
    if (boost && c.rar !== 'common') x *= 1 + boost;
    if (c.id === 'snack') x = G.p.hp < G.p.maxHp * 0.5 ? 45 : 6;
    return x;
  };
  const res = [];
  for (let i = 0; i < n && pool.length; i++) { const c = weighted(pool, w); res.push(c); pool.splice(pool.indexOf(c), 1); }
  if (G.brother && res.length && !res.some((c) => c.rar === 'combo')) {
    const c = comboPick(G, CARDS);
    if (c) res[res.length - 1] = c;
  }
  return res;
}
export function royalOffer(G, n = 3) {
  const res = shuffle(CARDS.filter((c) => c.rar === 'royal' && !G.owned[c.id])).slice(0, n);
  if (combosOpen(G) && (G.brother || Math.random() < 0.06)) { const c = comboPick(G, CARDS); if (c) res[res.length - 1] = c; }
  return res;
}
export function modOffer(G, n = 2) { return shuffle(CARDS.filter((c) => c.rar === 'mod' && !G.owned[c.id])).slice(0, n); }
