// Every upgrade, boon, modifier and meal is a card.
import { weighted, pick, shuffle } from './util.js';
import { CH } from './characters.js';
import { HOOK_CARDS, HOOK_MODS, BLESSINGS } from './perks.js';
import { HOLIDAY_CARDS } from './holidaycards.js';
import { HOLIDAYS, activeHoliday, inSeason } from './holidays.js';
import { PARTY_CARDS } from './partycards.js';

export const TREES = {
  lead: { name: 'Lead Hymn', icon: '🔫', color: '#ffb02e', desc: 'Minigun mastery. More bullets. Then more bullets. Ends in a 16-bullet psalm.', start: 'Starts with +15% fire rate.' },
  wrath: { name: 'Wrath', icon: '💢', color: '#ff4a4a', desc: 'Bulk, armor, ground pounds and rage that never ends.', start: 'Starts with +30 HP and Ground Pound.' },
  fire: { name: 'Hellfire', icon: '🔥', color: '#ff7a1a', desc: 'Burning bullets, exploding demons, shoulder flamethrowers.', start: 'Starts with Shoulder Flamers.' },
  // Hero trees: kit(G, p) is the starting kit, open: [mastery 2 card, mastery 5 card].
  // Wheresscuba
  headshot: { name: 'Headshots Only', icon: '🎯', color: '#ff4a6a', desc: 'Crit chance, crit damage, 360 no scopes. Every bullet is a headshot eventually.', start: 'Starts with +10% crit chance.', kit: (G, p) => { p.crit += 0.1; }, open: ['hs_aim', 'noscope'] },
  trick: { name: 'Trick Shots', icon: '🌀', color: '#5ad8ff', desc: 'Ricochets, throwing cards, goon missiles and sweet laughs.', start: 'Bullets bounce to 1 more bot.', kit: (G, p) => { p.bounce++; }, open: ['ts_fast', 'goon'] },
  stall: { name: 'Ladder Stall', icon: '🪜', color: '#ffb02e', desc: 'Dig in. Armour, regen, an orbiting cat squad and a spray bottle.', start: 'Starts with +25 HP and +1 armour.', kit: (G, p) => { p.maxHp += 25; p.hp += 25; p.armor++; }, open: ['ls_plate', 'spray'] },
  // Barnold
  scripture: { name: 'Scripture', icon: '📖', color: '#ffe07a', desc: 'Read the Word: holy smites, pillars of fire, the sword of the Spirit.', start: 'Starts with Smite.', kit: (G) => { G.w.lightning = 1; }, open: ['verse', 'pillar'] },
  prayer: { name: 'Prayer', icon: '🙏', color: '#9ad8ff', desc: 'Healing, shields of faith and a guardian angel.', start: 'Starts with +1 HP/s regen.', kit: (G, p) => { p.regen += 1; }, open: ['grace', 'fasting'] },
  service: { name: 'Acts of Service', icon: '🤝', color: '#ff9a5a', desc: 'Helping hands: orbiting footballs, dance breaks, carpools and chill.', start: 'Starts with +1 armour.', kit: (G, p) => { p.armor++; }, open: ['hands', 'dancebreak'] },
  // Thrillhouse: six gem paths, three tiers each
  amber: { name: 'Amber', icon: '🟠', color: '#ffb02e', desc: 'Warm and sticky: burning hits, fossilizing freezes, sun flamers.', start: 'Hits burn (+4/s).', kit: (G, p) => { p.burn += 4; }, open: ['am_glow', 'am_sun'] },
  amethyst: { name: 'Amethyst', icon: '🟣', color: '#c08aff', desc: 'Arcane focus: chain lightning and violet storms.', start: 'Starts with Arcane Shard lightning.', kit: (G) => { G.w.lightning = 1; }, open: ['at_focus', 'at_storm'] },
  emerald: { name: 'Emerald', icon: '🟢', color: '#3ae07a', desc: 'Growth: health, regen and a grove of squirrels.', start: 'Starts with +1 HP/s regen.', kit: (G, p) => { p.regen += 1; }, open: ['em_vigor', 'em_grove'] },
  ruby: { name: 'Ruby', icon: '🔴', color: '#ff3a5a', desc: 'Raw power: damage, crits and supercharged friends.', start: 'Starts with +10% damage.', kit: (G, p) => { p.dmgMul *= 1.1; }, open: ['rb_edge', 'rb_rage'] },
  sapphire: { name: 'Sapphire', icon: '🔵', color: '#4a8aff', desc: 'Speed and tides: attack speed, extra shots and tidal waves.', start: 'Starts with +8% move speed.', kit: (G, p) => { p.speed *= 1.08; }, open: ['sp_swift', 'sp_tide'] },
  steel: { name: 'Steel', icon: '⚙️', color: '#c8ccd4', desc: 'Unbreakable: armour, spikes and a fortress of HP.', start: 'Starts with +2 armour.', kit: (G, p) => { p.armor += 2; }, open: ['st_plate', 'st_fort'] },
  // BBear
  wings: { name: 'Monarch Wings', icon: '🦋', color: '#ff8a1a', desc: 'Flutter, fly south, flap up a tsunami. Ends in a full metamorphosis.', start: 'Starts with +8% move speed.', kit: (G, p) => { p.speed *= 1.08; }, open: ['bw_flutter', 'bw_tsunami'] },
  cocoon: { name: 'Cocoon', icon: '🐛', color: '#7ac85a', desc: 'Wrap up safe: silk armour, milkweed snacks, a hard shell and hatching again.', start: 'Starts with +1 armour and +10 HP.', kit: (G, p) => { p.armor++; p.maxHp += 10; p.hp += 10; }, open: ['cc_silk', 'cc_shell'] },
  kindness: { name: 'Kindness', icon: '💛', color: '#ffd23a', desc: 'Kill them with kindness: big smiles, group hugs, a caterpillar buddy and sing-alongs.', start: 'Starts with +15% XP.', kit: (G, p) => { p.xpMul *= 1.15; }, open: ['kd_smile', 'kd_song'] },
};
// Tree skills: the run's leading tree (most picks, ties go to the starting tree) gives an active skill on the
// tree button (O / the skill arc on mobile) once it has SKILL_AT picks. More picks in that tree make it hit harder.
// kind is handled in game.js treeSkill(); aim: true makes it a skill shot (drag to aim on mobile).
export const SKILL_AT = 2;
// Jump Slam (K) is not a starting move: a card for it shows up at every level-up from JUMP_AT until you take it.
export const JUMP_AT = 10;
export const TREE_SKILLS = {
  lead: { kind: 'volley', icon: '🎶', name: 'Psalm Volley', cd: 12, aim: true, desc: 'A tight fan of piercing bullets.' },
  wrath: { kind: 'quake', icon: '💢', name: 'Ground Pound', cd: 8, desc: 'Slam the ground: big hit, stuns everything close.' },
  fire: { kind: 'flame', icon: '🔥', name: 'Hellbreath', cd: 12, aim: true, desc: 'A cone of fire that sets demons burning.' },
  headshot: { kind: 'snipe', icon: '🎯', name: 'Headshot', cd: 12, aim: true, desc: 'Aim a fast piercing crit lance. Land it for cooldown back.' },
  trick: { kind: 'ricochet', icon: '🌀', name: 'Trick Shot', cd: 11, aim: true, desc: 'Bullets that bounce from bot to bot.' },
  stall: { kind: 'fort', icon: '🛡️', name: 'Dig In', cd: 12, desc: 'Brief invulnerability, a heal and a shove.' },
  scripture: { kind: 'smite', icon: '⚡', name: 'Smite', cd: 12, aim: true, desc: 'Lightning strikes where you aim.' },
  prayer: { kind: 'heal', icon: '🙏', name: 'Grace', cd: 14, desc: 'Heal a chunk and shine for a moment.' },
  service: { kind: 'helpers', icon: '🤝', name: 'Helping Hands', cd: 10, desc: 'A friendly clap that stuns and patches you up.' },
  amber: { kind: 'flame', icon: '🟠', name: 'Sun Flare', cd: 12, aim: true, desc: 'A cone of amber fire.' },
  amethyst: { kind: 'smite', icon: '🟣', name: 'Violet Bolt', cd: 12, aim: true, desc: 'Arcane lightning where you aim.' },
  emerald: { kind: 'heal', icon: '🟢', name: 'Regrow', cd: 14, desc: 'Leafy healing burst.' },
  ruby: { kind: 'snipe', icon: '🔴', name: 'Ruby Lance', cd: 12, aim: true, desc: 'Aim a fast piercing crit lance. Land it for cooldown back.' },
  sapphire: { kind: 'wave', icon: '🔵', name: 'Tidal Wave', cd: 12, aim: true, desc: 'A wide wave that washes foes away.' },
  steel: { kind: 'fort', icon: '⚙️', name: 'Iron Wall', cd: 12, desc: 'Brief invulnerability, a heal and a shove.' },
  wings: { kind: 'wave', icon: '🦋', name: 'Flap Its Wings', cd: 12, aim: true, desc: 'One giant flap: a wide gust that washes critters away.' },
  cocoon: { kind: 'fort', icon: '🐛', name: 'Cocoon', cd: 12, desc: 'Wrap up in a cocoon: brief invulnerability, a heal, then burst out with a shove.' },
  kindness: { kind: 'helpers', icon: '💛', name: 'Kill With Kindness', cd: 10, desc: 'A warm hug-wave that stuns critters and patches you up.' },
};
// A tree as the current hero sees it (Twobeard renames the shared trees).
export const treeInfo = (k) => ({ ...TREES[k], ...((CH.treeSkin || {})[k] || {}) });
export const heroTrees = () => CH.trees.filter((k) => TREES[k]);

const SHOES = {
  dacius: { icon: '🩴', name: 'Flip Flops', desc: '+10% move speed, +5% rage gain', flavor: 'Flip, flop, FIRED UP.', also: (p) => { p.rageGain *= 1.05; } },
  twobeard: { icon: '🥿', name: 'Purple & Gold Hi-Tops', desc: '+10% move speed, −5% dash cooldown', flavor: 'Showtime footwork.', also: (p) => { p.dashCd *= 0.95; } },
  kenny: { icon: '👞', name: 'The Concords', desc: '+10% move speed, +3% crit chance', flavor: 'Black and grey. Never creased.', also: (p) => { p.crit += 0.03; } },
  barnold: { icon: '🛼', name: 'Woah, Are Those Jordans?', desc: '+10% move speed, +5% damage', flavor: 'Yes. Yes they are.', also: (p) => { p.dmgMul *= 1.05; } },
  thrillhouse: { icon: '👡', name: 'Dad Shoes', desc: '+10% move speed, +8 max HP', flavor: 'Comfortable. Supportive. Great for mowing.', also: (p) => { p.maxHp += 8; p.hp += 8; } },
  bbear: { icon: '👢', name: 'Paint-Splattered Dad Shoes', desc: '+10% move speed, +5% XP', flavor: 'Every splat is a happy little accident.', also: (p) => { p.xpMul *= 1.05; } },
};
const shoe = () => SHOES[CH.id] || SHOES.dacius;
const BASE_CARDS = [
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
  { id: 'incend', tree: 'fire', tier: 1, rar: 'common', max: 5, icon: '🔥', name: 'Incendiary Rounds', desc: 'Hits ignite demons (+6 burn dmg/s)', apply: (G, p) => { p.burn += 6; } },
  { id: 'boots', tree: 'fire', tier: 3, rar: 'epic', max: 1, icon: '🥾', name: 'Lava Boots', desc: 'Purple-tier gear. Lava stops hurting and heals 3 HP/s. +10% speed', apply: (G, p) => { p.lavaImmune = true; p.speed *= 1.1; } },
  { id: 'flamers', tree: 'fire', tier: 2, rar: 'epic', max: 5, icon: '🧯', name: 'Shoulder Flamers', desc: 'Your pauldrons breathe fire. Bigger cone per level.', apply: (G) => { G.w.flamers++; } },
  { id: 'volatile', tree: 'fire', tier: 2, rar: 'rare', max: 3, icon: '💣', name: 'Volatile Demons', desc: '+20% chance slain demons explode', apply: (G, p) => { p.explode += 0.2; } },
  { id: 'grenade', tree: 'fire', tier: 3, rar: 'epic', max: 5, icon: '🍍', name: 'Frag Grenades', desc: 'Lob burning grenades into crowds.', apply: (G) => { G.w.grenade++; } },
  { id: 'blast', tree: 'fire', tier: 3, rar: 'rare', max: 3, icon: '🌀', name: 'Blast Radius', desc: '+25% area for explosions, flames & stomps', apply: (G, p) => { p.area *= 1.25; } },
  { id: 'inferno', tree: 'fire', tier: 4, rar: 'legendary', max: 1, icon: '❤️‍🔥', name: 'Inferno Heart', desc: 'A permanent fire aura scorches everything near you. +20% damage.', apply: (G, p) => { G.w.aura = 1; p.dmgMul *= 1.2; } },
  // ── HEADSHOTS ONLY (Wheresscuba) ──
  { id: 'hs_aim', tree: 'headshot', tier: 1, rar: 'common', max: 5, icon: '🎯', name: 'Steady Aim', desc: '+6% crit chance', apply: (G, p) => { p.crit += 0.06; } },
  { id: 'hs_dmg', tree: 'headshot', tier: 1, rar: 'common', max: 5, icon: '🔫', name: 'Match Grade Ammo', desc: '+12% damage', apply: (G, p) => { p.dmgMul *= 1.12; } },
  { id: 'hs_machine', tree: 'headshot', tier: 2, rar: 'rare', max: 3, icon: '💀', name: 'Headshot Machine', desc: '+60% crit damage', apply: (G, p) => { p.critMul += 0.6; } },
  { id: 'hs_scope', tree: 'headshot', tier: 2, rar: 'rare', max: 3, icon: '🔭', name: 'Scope Glint', desc: '+20% range, +10% damage', apply: (G, p) => { p.range *= 1.2; p.dmgMul *= 1.1; } },
  { id: 'noscope', tree: 'headshot', tier: 3, rar: 'epic', max: 5, icon: '🌀', name: '360 No Scope', desc: 'Every few seconds you spin and fire a ring of guaranteed crits. More bullets per level.', apply: (G) => { G.w.noscope++; } },
  { id: 'collateral', tree: 'headshot', tier: 3, rar: 'rare', max: 3, icon: '🎳', name: 'Collateral', desc: 'Bullets pierce +1, +10% crit chance', apply: (G, p) => { p.pierce++; p.crit += 0.1; } },
  { id: 'quickscope', tree: 'headshot', tier: 4, rar: 'legendary', max: 1, icon: '👑', name: 'Quickscope God', desc: '+15% crit chance, crits deal +100% more. +20% damage.', apply: (G, p) => { p.crit += 0.15; p.critMul += 1; p.dmgMul *= 1.2; } },
  // ── TRICK SHOTS (Wheresscuba) ──
  { id: 'ts_bank', tree: 'trick', tier: 1, rar: 'common', max: 4, icon: '↩️', name: 'Bank Shot', desc: 'Bullets bounce to +1 more bot', apply: (G, p) => { p.bounce++; } },
  { id: 'ts_fast', tree: 'trick', tier: 1, rar: 'common', max: 5, icon: '🖐️', name: 'Fast Hands', desc: '+15% attack speed', apply: (G, p) => { p.fireRate *= 1.15; } },
  { id: 'ts_double', tree: 'trick', tier: 2, rar: 'rare', max: 4, icon: '✌️', name: 'Double Tap', desc: '+1 bullet per shot', apply: (G, p) => { p.projectiles++; } },
  { id: 'ts_cards', tree: 'trick', tier: 2, rar: 'epic', max: 5, icon: '🃏', name: 'Throwing Cards', desc: 'Flick a fan of piercing trading cards at bots. More cards per level.', apply: (G) => { G.w.cards++; } },
  { id: 'goon', tree: 'trick', tier: 3, rar: 'epic', max: 5, icon: '🚀', name: 'Goon Missiles', desc: 'Homing missiles launch off your back. More per level.', apply: (G) => { G.w.rockets++; } },
  { id: 'laughs', tree: 'trick', tier: 3, rar: 'epic', max: 5, icon: '😂', name: 'Sweet Laughs', desc: 'Your laugh is so good it stuns nearby bots. Bigger laughs per level.', apply: (G) => { G.w.laugh++; } },
  { id: 'montage', tree: 'trick', tier: 4, rar: 'legendary', max: 1, icon: '🎬', name: 'Montage Clip', desc: '+25% attack speed, bullets bounce +2, +20% damage.', apply: (G, p) => { p.fireRate *= 1.25; p.bounce += 2; p.dmgMul *= 1.2; } },
  // ── LADDER STALL (Wheresscuba) ──
  { id: 'ls_hp', tree: 'stall', tier: 1, rar: 'common', max: 5, icon: '🪜', name: 'Top of the Ladder', desc: '+20 max HP, heal 20', apply: (G, p) => { p.maxHp += 20; G.heal(20, true); } },
  { id: 'ls_plate', tree: 'stall', tier: 1, rar: 'common', max: 5, icon: '🦺', name: 'Plate Carrier', desc: '+1 armour, +5% damage', apply: (G, p) => { p.armor++; p.dmgMul *= 1.05; } },
  { id: 'catsquad', tree: 'stall', tier: 2, rar: 'epic', max: 5, icon: '🐈', name: 'Cat Squad', desc: 'A cat orbits you and swats bots. Each level swats harder.', apply: (G) => { G.w.ducks++; } },
  { id: 'ls_snack', tree: 'stall', tier: 2, rar: 'rare', max: 3, icon: '🥤', name: 'Snack Break', desc: '+0.8 HP/s regen', apply: (G, p) => { p.regen += 0.8; } },
  { id: 'camper', tree: 'stall', tier: 3, rar: 'rare', max: 3, icon: '⛺', name: 'Camper', desc: '+20% damage, +15% range', apply: (G, p) => { p.dmgMul *= 1.2; p.range *= 1.15; } },
  { id: 'spray', tree: 'stall', tier: 3, rar: 'epic', max: 5, icon: '💦', name: 'Spray Bottle', desc: 'A spritz shockwave knocks bots back (works on bad cats too).', apply: (G) => { G.w.pound++; } },
  { id: 'unkillable', tree: 'stall', tier: 4, rar: 'legendary', max: 1, icon: '🛡️', name: 'Final Circle', desc: '+50 max HP and get back up once more this run.', apply: (G, p) => { p.maxHp += 50; G.heal(50, true); G.revives++; } },
  // ── SCRIPTURE (Barnold) ──
  { id: 'verse', tree: 'scripture', tier: 1, rar: 'common', max: 5, icon: '📖', name: 'Daily Verse', desc: '+12% damage', apply: (G, p) => { p.dmgMul *= 1.12; } },
  { id: 'psalm23', tree: 'scripture', tier: 1, rar: 'common', max: 5, icon: '🎵', name: 'Psalm Singer', desc: '+15% attack speed', apply: (G, p) => { p.fireRate *= 1.15; } },
  { id: 'smite', tree: 'scripture', tier: 2, rar: 'epic', max: 5, icon: '⚡', name: 'Smite', desc: 'Holy lightning chains between goblins. More chains per level.', apply: (G) => { G.w.lightning++; } },
  { id: 'armorgod', tree: 'scripture', tier: 2, rar: 'rare', max: 3, icon: '🛡️', name: 'Armour of God', desc: '+2 armour', apply: (G, p) => { p.armor += 2; } },
  { id: 'pillar', tree: 'scripture', tier: 3, rar: 'epic', max: 5, icon: '🔥', name: 'Pillar of Fire', desc: 'Holy fire falls on crowds of goblins.', apply: (G) => { G.w.grenade++; } },
  { id: 'spirit', tree: 'scripture', tier: 3, rar: 'rare', max: 3, icon: '🗡️', name: 'Sword of the Spirit', desc: '+10% crit chance, +50% crit damage', apply: (G, p) => { p.crit += 0.1; p.critMul += 0.5; } },
  { id: 'revelation', tree: 'scripture', tier: 4, rar: 'legendary', max: 1, icon: '☀️', name: 'Revelation', desc: 'A permanent halo of light burns everything close. +25% damage.', apply: (G, p) => { G.w.aura = 1; p.dmgMul *= 1.25; } },
  // ── PRAYER (Barnold) ──
  { id: 'morning', tree: 'prayer', tier: 1, rar: 'common', max: 5, icon: '🌅', name: 'Morning Prayer', desc: '+20 max HP, heal 20', apply: (G, p) => { p.maxHp += 20; G.heal(20, true); } },
  { id: 'grace', tree: 'prayer', tier: 1, rar: 'common', max: 5, icon: '🕊️', name: 'Grace', desc: '+0.5 HP/s regen', apply: (G, p) => { p.regen += 0.5; } },
  { id: 'answered', tree: 'prayer', tier: 2, rar: 'rare', max: 3, icon: '🙌', name: 'Answered Prayer', desc: 'Heal 0.5 HP per kill', apply: (G, p) => { p.killHeal += 0.5; } },
  { id: 'faith', tree: 'prayer', tier: 2, rar: 'epic', max: 5, icon: '🛡️', name: 'Shield of Faith', desc: 'Your shield pulses a shockwave that knocks goblins flying.', apply: (G) => { G.w.pound++; } },
  { id: 'fasting', tree: 'prayer', tier: 3, rar: 'rare', max: 3, icon: '⏳', name: 'Fasting', desc: '+50% prayer charge, prayer lasts +2s', apply: (G, p) => { p.rageGain *= 1.5; p.rageDur += 2; } },
  { id: 'angel', tree: 'prayer', tier: 3, rar: 'epic', max: 1, icon: '😇', name: 'Guardian Angel', desc: 'Get back up one more time this run.', apply: (G) => { G.revives++; } },
  { id: 'amazing', tree: 'prayer', tier: 4, rar: 'legendary', max: 1, icon: '✨', name: 'Amazing Grace', desc: '+3 HP/s regen, +60 max HP, +20% damage.', apply: (G, p) => { p.regen += 3; p.maxHp += 60; G.heal(60, true); p.dmgMul *= 1.2; } },
  // ── ACTS OF SERVICE (Barnold) ──
  { id: 'hands', tree: 'service', tier: 1, rar: 'common', max: 4, icon: '🤲', name: 'Helping Hands', desc: '+40% pickup range', apply: (G, p) => { p.pickup *= 1.4; } },
  { id: 'volunteer', tree: 'service', tier: 1, rar: 'common', max: 3, icon: '🙋', name: 'Volunteer', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
  { id: 'huddle', tree: 'service', tier: 2, rar: 'rare', max: 5, icon: '🏈', name: 'Team Huddle', desc: 'An orbiting football bonks goblins. Each level bonks harder.', apply: (G) => { G.w.ducks++; } },
  { id: 'netflix', tree: 'service', tier: 2, rar: 'epic', max: 1, icon: '🍿', name: 'Netflix & Chill', desc: 'Everybody chills: goblins move 20% slower and hits can freeze (8%).', apply: (G, p) => { G.slow *= 0.8; p.chill += 0.08; } },
  { id: 'dancebreak', tree: 'service', tier: 3, rar: 'epic', max: 5, icon: '🕺', name: 'Dance Break', desc: 'Bust a move: a dance pulse stuns goblins around you. Bigger per level.', apply: (G) => { G.w.laugh++; } },
  { id: 'carpool', tree: 'service', tier: 3, rar: 'rare', max: 3, icon: '🚐', name: 'Carpool', desc: '+12% move speed, dash cooldown −20%', apply: (G, p) => { p.speed *= 1.12; p.dashCd *= 0.8; } },
  { id: 'servant', tree: 'service', tier: 4, rar: 'legendary', max: 1, icon: '👐', name: 'Servant Leader', desc: 'Orbiting football (+2 power), heal 1 HP per kill, +25% damage.', apply: (G, p) => { G.w.ducks += 2; p.killHeal += 1; p.dmgMul *= 1.25; } },
  // ── GEM PATHS (Thrillhouse) ──
  { id: 'am_glow', tree: 'amber', tier: 1, rar: 'common', max: 5, icon: '🟠', name: 'Amber Glow', desc: 'Hits burn +5/s', apply: (G, p) => { p.burn += 5; } },
  { id: 'am_fossil', tree: 'amber', tier: 2, rar: 'rare', max: 3, icon: '🦴', name: 'Fossilize', desc: 'Hits have a 10% chance to freeze', apply: (G, p) => { p.chill += 0.1; } },
  { id: 'am_sun', tree: 'amber', tier: 3, rar: 'epic', max: 5, icon: '☀️', name: 'Sun Amber', desc: 'Your pauldrons breathe amber fire. Bigger cone per level.', apply: (G) => { G.w.flamers++; } },
  { id: 'at_focus', tree: 'amethyst', tier: 1, rar: 'common', max: 5, icon: '🟣', name: 'Amethyst Focus', desc: '+10% damage', apply: (G, p) => { p.dmgMul *= 1.1; } },
  { id: 'at_shard', tree: 'amethyst', tier: 2, rar: 'rare', max: 4, icon: '🔮', name: 'Arcane Shard', desc: 'Lightning chains +1 level', apply: (G) => { G.w.lightning++; } },
  { id: 'at_storm', tree: 'amethyst', tier: 3, rar: 'epic', max: 3, icon: '🌩️', name: 'Violet Storm', desc: 'Lightning +2 levels, +5% crit chance', apply: (G, p) => { G.w.lightning += 2; p.crit += 0.05; } },
  { id: 'em_vigor', tree: 'emerald', tier: 1, rar: 'common', max: 5, icon: '🟢', name: 'Emerald Vigor', desc: '+20 max HP, heal 20', apply: (G, p) => { p.maxHp += 20; G.heal(20, true); } },
  { id: 'em_ever', tree: 'emerald', tier: 2, rar: 'rare', max: 3, icon: '🌲', name: 'Evergreen', desc: '+0.8 HP/s regen, heal 0.3 per kill', apply: (G, p) => { p.regen += 0.8; p.killHeal += 0.3; } },
  { id: 'em_grove', tree: 'emerald', tier: 3, rar: 'epic', max: 3, icon: '🐿️', name: 'Emerald Grove', desc: 'An orbiting squirrel (+2 power)', apply: (G) => { G.w.ducks += 2; } },
  { id: 'rb_edge', tree: 'ruby', tier: 1, rar: 'common', max: 5, icon: '🔴', name: 'Ruby Edge', desc: '+12% damage', apply: (G, p) => { p.dmgMul *= 1.12; } },
  { id: 'rb_blood', tree: 'ruby', tier: 2, rar: 'rare', max: 3, icon: '🩸', name: 'Blood Ruby', desc: '+10% crit chance, +50% crit damage', apply: (G, p) => { p.crit += 0.1; p.critMul += 0.5; } },
  { id: 'rb_rage', tree: 'ruby', tier: 3, rar: 'epic', max: 3, icon: '💖', name: 'Heart of Ruby', desc: 'Friends come 60% faster and stay +2s. +15% damage.', apply: (G, p) => { p.rageGain *= 1.6; p.rageDur += 2; p.dmgMul *= 1.15; } },
  { id: 'sp_swift', tree: 'sapphire', tier: 1, rar: 'common', max: 5, icon: '🔵', name: 'Sapphire Swift', desc: '+15% attack speed', apply: (G, p) => { p.fireRate *= 1.15; } },
  { id: 'sp_tidal', tree: 'sapphire', tier: 2, rar: 'rare', max: 4, icon: '🌊', name: 'Tidal Sapphire', desc: '+1 projectile per throw', apply: (G, p) => { p.projectiles++; } },
  { id: 'sp_tide', tree: 'sapphire', tier: 3, rar: 'epic', max: 3, icon: '🌀', name: 'Sapphire Tide', desc: 'Tidal waves roll out from you. Two levels per pick.', apply: (G) => { G.w.pound += 2; } },
  { id: 'st_plate', tree: 'steel', tier: 1, rar: 'common', max: 5, icon: '⚙️', name: 'Steel Plate', desc: '+1 armour, +10 max HP', apply: (G, p) => { p.armor++; p.maxHp += 10; G.heal(10, true); } },
  { id: 'st_spikes', tree: 'steel', tier: 2, rar: 'rare', max: 3, icon: '🦔', name: 'Steel Spikes', desc: 'Zombies touching you take 40 damage/sec', apply: (G, p) => { p.thorns += 40; } },
  { id: 'st_fort', tree: 'steel', tier: 3, rar: 'epic', max: 2, icon: '🏰', name: 'Fortress', desc: '+60 max HP, +2 armour', apply: (G, p) => { p.maxHp += 60; G.heal(60, true); p.armor += 2; } },
  // ── MONARCH WINGS (BBear) ──
  { id: 'bw_flutter', tree: 'wings', tier: 1, rar: 'common', max: 5, icon: '🦋', name: 'Flutter', desc: '+10% move speed, +8% attack speed', apply: (G, p) => { p.speed *= 1.1; p.fireRate *= 1.08; } },
  { id: 'bw_south', tree: 'wings', tier: 1, rar: 'common', max: 5, icon: '🧭', name: 'Flying South for the Winter', desc: 'Dash cooldown −15%, +8% damage', apply: (G, p) => { p.dashCd *= 0.85; p.dmgMul *= 1.08; } },
  { id: 'bw_kaleido', tree: 'wings', tier: 2, rar: 'epic', max: 5, icon: '🌈', name: 'Kaleidoscope', desc: 'A flutter of butterflies zips from critter to critter. More per level.', apply: (G) => { G.w.lightning++; } },
  { id: 'bw_extra', tree: 'wings', tier: 2, rar: 'rare', max: 4, icon: '🪽', name: 'Extra Wings', desc: '+1 projectile per shot', apply: (G, p) => { p.projectiles++; } },
  { id: 'bw_tsunami', tree: 'wings', tier: 3, rar: 'epic', max: 5, icon: '🌊', name: 'Tsunami', desc: 'Flap so hard a tidal wave rolls out and knocks critters back. Bigger per level.', apply: (G) => { G.w.pound++; } },
  { id: 'bw_eyes', tree: 'wings', tier: 3, rar: 'rare', max: 3, icon: '👀', name: 'Compound Eyes', desc: '+10% crit chance, +50% crit damage', apply: (G, p) => { p.crit += 0.1; p.critMul += 0.5; } },
  { id: 'bw_meta', tree: 'wings', tier: 4, rar: 'legendary', max: 1, icon: '✨', name: 'Metamorphosis', desc: '+25% damage, +15% move speed, +1 projectile.', apply: (G, p) => { p.dmgMul *= 1.25; p.speed *= 1.15; p.projectiles++; } },
  // ── COCOON (BBear) ──
  { id: 'cc_silk', tree: 'cocoon', tier: 1, rar: 'common', max: 5, icon: '🧵', name: 'Silk Wrap', desc: '+1 armour, +10 max HP', apply: (G, p) => { p.armor++; p.maxHp += 10; G.heal(10, true); } },
  { id: 'cc_leaf', tree: 'cocoon', tier: 1, rar: 'common', max: 5, icon: '🌿', name: 'Milkweed Snack', desc: '+20 max HP, heal 20', apply: (G, p) => { p.maxHp += 20; G.heal(20, true); } },
  { id: 'cc_nap', tree: 'cocoon', tier: 2, rar: 'rare', max: 3, icon: '😴', name: 'Chrysalis Nap', desc: '+0.8 HP/s regen', apply: (G, p) => { p.regen += 0.8; } },
  { id: 'cc_prickly', tree: 'cocoon', tier: 2, rar: 'rare', max: 3, icon: '🌵', name: 'Prickly Pear', desc: 'Critters touching you take 40 damage/sec', apply: (G, p) => { p.thorns += 40; } },
  { id: 'cc_shell', tree: 'cocoon', tier: 3, rar: 'epic', max: 2, icon: '🛡️', name: 'Hard Shell', desc: '+60 max HP, +2 armour', apply: (G, p) => { p.maxHp += 60; G.heal(60, true); p.armor += 2; } },
  { id: 'cc_hatch', tree: 'cocoon', tier: 3, rar: 'epic', max: 1, icon: '🐣', name: 'Hatch Again', desc: 'Get back up one more time this run.', apply: (G) => { G.revives++; } },
  { id: 'cc_emerge', tree: 'cocoon', tier: 4, rar: 'legendary', max: 1, icon: '🦋', name: 'Emerge', desc: '+3 HP/s regen, +60 max HP, +20% damage.', apply: (G, p) => { p.regen += 3; p.maxHp += 60; G.heal(60, true); p.dmgMul *= 1.2; } },
  // ── KINDNESS (BBear) ──
  { id: 'kd_smile', tree: 'kindness', tier: 1, rar: 'common', max: 3, icon: '😁', name: 'Winning Smile', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
  { id: 'kd_cheer', tree: 'kindness', tier: 1, rar: 'common', max: 5, icon: '📣', name: 'You Can Do It!', desc: '+12% damage', apply: (G, p) => { p.dmgMul *= 1.12; } },
  { id: 'kd_buddy', tree: 'kindness', tier: 2, rar: 'epic', max: 5, icon: '🐛', name: 'Caterpillar Buddy', desc: 'A caterpillar orbits you and bonks critters. Each level bonks harder.', apply: (G) => { G.w.ducks++; } },
  { id: 'kd_hug', tree: 'kindness', tier: 2, rar: 'rare', max: 3, icon: '🤗', name: 'Group Hug', desc: 'Heal 0.5 HP per kill', apply: (G, p) => { p.killHeal += 0.5; } },
  { id: 'kd_song', tree: 'kindness', tier: 3, rar: 'epic', max: 5, icon: '🎹', name: 'Sing-Along', desc: 'Everyone stops to sing: a music pulse stuns critters around you. Bigger per level.', apply: (G) => { G.w.laugh++; } },
  { id: 'kd_lunch', tree: 'kindness', tier: 3, rar: 'rare', max: 3, icon: '🥪', name: 'Lunch for Everyone', desc: '+50% kindness charge, kindness lasts +2s', apply: (G, p) => { p.rageGain *= 1.5; p.rageDur += 2; } },
  { id: 'kd_friend', tree: 'kindness', tier: 4, rar: 'legendary', max: 1, icon: '💛', name: 'Friend to Everyone', desc: 'Caterpillar buddy (+2 power), heal 1 HP per kill, +25% damage.', apply: (G, p) => { G.w.ducks += 2; p.killHeal += 1; p.dmgMul *= 1.25; } },
  // ── HERO SIGNATURES (char: only that hero sees it) ──
  { id: 'sketch', char: 'bbear', rar: 'rare', max: 3, icon: '✏️', name: 'Quick Sketch', desc: '+20% XP, +10% damage', apply: (G, p) => { p.xpMul *= 1.2; p.dmgMul *= 1.1; } },
  { id: 'recital', char: 'bbear', rar: 'rare', max: 3, icon: '🎼', name: 'Piano Recital', desc: '+15% attack speed, +10% kindness charge', apply: (G, p) => { p.fireRate *= 1.15; p.rageGain *= 1.1; } },
  { id: 'slowclap', char: 'twobeard', rar: 'epic', max: 5, icon: '👏', name: 'Slow Clap', desc: 'A big clap stuns everything around you every few seconds. Bigger per level.', apply: (G) => { G.w.laugh++; } },
  { id: 'boosterbox', char: 'twobeard', rar: 'rare', max: 2, icon: '📦', name: 'Sealed Booster Box', desc: '+25% XP and level-ups show 1 more card (once).', apply: (G, p) => { p.xpMul *= 1.25; if (!G.owned.boosterbox) p.luck++; } },
  { id: 'fishfry', char: 'twobeard', rar: 'common', max: 3, icon: '🐟', name: 'Fish Fry', desc: '+30 max HP, heal 30', apply: (G, p) => { p.maxHp += 30; G.heal(30, true); } },
  { id: 'catnap', char: 'kenny', rar: 'rare', max: 3, icon: '😴', name: 'Cat Nap', desc: '+1 HP/s regen, +10% hack charge', apply: (G, p) => { p.regen += 1; p.rageGain *= 1.1; } },
  { id: 'print', char: 'kenny', rar: 'rare', max: 3, icon: '🖨️', name: '3D Printed Mag', desc: '+1 bullet per shot, −5% damage', apply: (G, p) => { p.projectiles++; p.dmgMul *= 0.95; } },
  { id: 'baguette', char: 'barnold', rar: 'common', max: 3, icon: '🥖', name: 'Fresh Baguette', desc: '+30 max HP, heal 30', apply: (G, p) => { p.maxHp += 30; G.heal(30, true); } },
  { id: 'bibleplan', char: 'barnold', rar: 'rare', max: 3, icon: '📅', name: 'Reading Plan', desc: '+20% XP, +10% prayer charge', apply: (G, p) => { p.xpMul *= 1.2; p.rageGain *= 1.1; } },
  { id: 'lesson', char: 'thrillhouse', rar: 'rare', max: 3, icon: '🍎', name: 'Lesson Plan', desc: '+20% XP, +10% damage', apply: (G, p) => { p.xpMul *= 1.2; p.dmgMul *= 1.1; } },
  { id: 'deck', char: 'thrillhouse', rar: 'epic', max: 5, icon: '🃏', name: 'Card Trick', desc: 'Flick a fan of piercing playing cards. More cards per level.', apply: (G) => { G.w.cards++; } },
  // ── MELEE (only offered while a melee weapon is equipped; gun-only cards hide instead) ──
  { id: 'mc_tempo', melee: true, rar: 'common', max: 5, icon: '⚡', name: 'Quick Hands', desc: '+15% attack speed, +5% melee damage', apply: (G, p) => { p.fireRate *= 1.15; p.mDmg *= 1.05; } },
  { id: 'mc_heavy', melee: true, rar: 'common', max: 5, icon: '🏋️', name: 'Heavy Hitter', desc: '+18% melee damage, +4% crit chance', apply: (G, p) => { p.mDmg *= 1.18; p.crit += 0.04; } },
  { id: 'mc_arc', melee: true, rar: 'rare', max: 3, icon: '🌙', name: 'Wide Arc', desc: 'Swings reach 20% further and sweep wider', apply: (G, p) => { p.mArc *= 1.2; } },
  { id: 'mc_knock', melee: true, rar: 'rare', max: 3, icon: '💥', name: 'Haymaker', desc: '+50% knockback, +10% melee damage. Finishers send foes flying.', apply: (G, p) => { p.kbMul *= 1.5; p.mDmg *= 1.1; } },
  { id: 'mc_lunge', melee: true, rar: 'rare', max: 2, icon: '💨', name: 'Step In', desc: 'Swings lunge you forward. Start swings from further away.', apply: (G, p) => { p.mLunge++; } },
  { id: 'mc_leech', melee: true, rar: 'rare', max: 3, icon: '🍎', name: 'Second Helping', desc: 'Every melee hit heals 0.4 HP (up to 4 foes a swing)', apply: (G, p) => { p.mLeech += 0.4; } },
  { id: 'mc_combo', melee: true, rar: 'epic', max: 1, icon: '🎵', name: 'One-Two', desc: 'Your finisher comes every 2nd hit instead of every 3rd', apply: (G, p) => { p.comboN = 2; } },
  { id: 'mc_wave', melee: true, rar: 'epic', max: 3, icon: '🌊', name: 'Shockwave Finisher', desc: 'Finishers send a shockwave rolling forward. Bigger per level.', apply: (G, p) => { p.mWave++; } },
  // ── GENERIC ──
  // the speed card is each hero's own shoes (SHOES below)
  { id: 'sabatons', rar: 'common', max: 4, get icon() { return shoe().icon; }, get name() { return shoe().name; }, get desc() { return shoe().desc; }, get flavor() { return shoe().flavor; }, apply: (G, p) => { p.speed *= 1.1; shoe().also(p); } },
  { id: 'magnet', rar: 'common', max: 3, icon: '🧲', name: 'Duck Magnet', desc: '+40% pickup range', apply: (G, p) => { p.pickup *= 1.4; } },
  { id: 'surge', filler: true, rar: 'common', max: 999, icon: '⚡', name: 'Power Surge', desc: '+4% damage, +5 max HP. (Shows up once most cards are maxed.)', apply: (G, p) => { p.dmgMul *= 1.04; p.maxHp += 5; G.heal(5, true); } },
  { id: 'snack', rar: 'common', max: 99, icon: '🍗', name: 'Royal Snack', desc: 'Heal 40% HP', apply: (G, p) => { G.heal(p.maxHp * 0.4, true); } },
  { id: 'ducky', rar: 'rare', max: 5, icon: '🐤', name: 'Rubber Ducky', desc: 'An orbiting rubber duck bonks demons. Each level bonks harder.', apply: (G) => { G.w.ducks++; } },
  { id: 'scholar', rar: 'common', max: 3, icon: '📚', name: 'Scholar of Hell', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
  { id: 'feather', rar: 'rare', max: 1, icon: '🪶', name: 'Lucky Feather', desc: 'Level-ups show 4 cards', apply: (G, p) => { p.luck++; } },
  { id: 'wind', rar: 'rare', max: 3, icon: '💨', name: 'Second Wind', desc: 'Dash cooldown −20%, +0.6 HP/s regen', apply: (G, p) => { p.dashCd *= 0.8; p.regen += 0.6; } },
  { id: 'thunder', rar: 'epic', max: 5, icon: '⚡', name: 'Thunder Quack', desc: 'Lightning chains between demons. More chains per level.', apply: (G) => { G.w.lightning++; } },
  // ── ∞ COMBO PIECES (rare; BROTHER makes them common) ──
  { id: 'wizard', rar: 'combo', max: 1, icon: '🧙', name: 'Court Wizard', desc: '+50% damage. He doubles anything he can get his hands on.', flavor: 'Pairs with… something reflective.', apply: () => {} },
  { id: 'mirror', rar: 'combo', max: 1, icon: '🪞', name: 'Echo Mirror', desc: '15% of hits echo a second time.', flavor: 'What if something doubled the echo?', apply: () => {} },
  { id: 'kiss', rar: 'combo', max: 1, icon: '💋', name: "Princess's Kiss", desc: 'Every kill heals 1 HP.', flavor: 'Royalty loves a loop.', apply: () => {} },
  { id: 'decree', rar: 'combo', max: 1, icon: '📯', name: "Queen's Decree", desc: 'Healing smites the nearest demon for 10× the amount.', flavor: 'By royal order, health is a weapon.', apply: () => {} },
  { id: 'mitosis', rar: 'combo', max: 1, icon: '🐣', name: 'Duck Mitosis', desc: 'Orbit duck power +1. It sometimes grows stronger on hit.', flavor: 'Ducks make ducks make…', apply: (G) => { G.extraDucks++; } },
  { id: 'egg', rar: 'combo', max: 1, icon: '🥚', name: 'Golden Egg', desc: 'Orbit duck power +1. Each power adds +25% duck damage.', flavor: 'More ducks, more damage, more…', apply: (G) => { G.extraDucks++; } },
  { id: 'bighack', rar: 'combo', gift: true, max: 1, icon: '💻', name: 'BIGHACK', desc: 'Infinite damage. Every hit, every foe.', apply: (G) => { G.infinite = true; } }, // BIGHACK code only
  // ── ROYAL BOONS (Queen L & Princess A) ──
  // ── JUMP SLAM: offered from level JUMP_AT (doLevelUp in game.js), never from the normal pool ──
  { id: 'jump_slam', gift: true, rar: 'epic', max: 1, get icon() { return (CH.moves && CH.moves.slam.icon) || '🦘'; }, get name() { return (CH.moves && CH.moves.slam.name) || 'Jump Slam'; }, desc: 'Unlocks <b>K</b>: leap over cliffs and crash down. Huge stomp, wide stun. 30s cooldown.', apply: (G, p) => { p.canJump = true; p.jumpCdT = 0; } },
  { id: 'favor', rar: 'royal', max: 1, icon: '👑', name: "Queen's Favor", desc: '+30% damage', apply: (G, p) => { p.dmgMul *= 1.3; } },
  { id: 'ribbon', rar: 'royal', max: 1, icon: '🎀', name: "Princess's Ribbon", desc: '+1 bullet per shot, +10% fire rate', apply: (G, p) => { p.projectiles++; p.fireRate *= 1.1; } },
  { id: 'picnic', rar: 'royal', max: 1, icon: '🧺', name: 'Royal Picnic', desc: '+50 max HP, full heal', apply: (G, p) => { p.maxHp += 50; p.hp = p.maxHp; } },
  { id: 'coronation', rar: 'royal', max: 1, icon: '🏰', name: 'Coronation', desc: '+1 level to every weapon you own (or a free Rubber Ducky)', apply: (G) => { let any = false; for (const k in G.w) if (G.w[k] > 0 && k !== 'aura') { G.w[k]++; any = true; } if (!any) G.w.ducks++; } },
  { id: 'ward', rar: 'royal', max: 1, icon: '🌹', name: 'Garden Ward', desc: '+2 armor, +1 HP/s regen', apply: (G, p) => { p.armor += 2; p.regen += 1; } },
  { id: 'treasury', rar: 'royal', max: 1, icon: '💰', name: 'Royal Treasury', desc: '+35% XP, +30% pickup range', apply: (G, p) => { p.xpMul *= 1.35; p.pickup *= 1.3; } },
  { id: 'lullaby', rar: 'royal', max: 1, icon: '🎶', name: 'Lullaby of Thorns', desc: 'All demons move 15% slower', apply: (G) => { G.slow *= 0.85; } },
  { id: 'escort', rar: 'royal', max: 1, icon: '🦆', name: 'Golden Escort', desc: 'An orbit duck (+2 power)', apply: (G) => { G.w.ducks += 2; } },
    // ── DRAGON'S MAW EXCLUSIVES (only offered on boss levels) ──
  { id: 'scalebreaker', rar: 'epic', max: 3, boss: true, icon: '🐲', name: 'Scalebreaker', desc: '+35% damage to dragons and whelps', apply: (G, p) => { p.dragonDmg = (p.dragonDmg || 1) * 1.35; } },
  // ── HELL MODIFIERS (drawn at the start of every level) ──
  // ⚖️ Trade-offs: a big upside with a real cost. One of each, three per run at most, from level 3 on.
  { id: 'deal_heavy', rar: 'deal', max: 1, icon: '🐘', name: 'Heavy Hitter', desc: '+60% damage. −30% attack speed.', apply: (G, p) => { p.dmgMul *= 1.6; p.fireRate *= 0.7; } },
  { id: 'deal_feather', rar: 'deal', max: 1, icon: '🪶', name: 'Featherweight', desc: '+25% move speed and dash 30% sooner. −25% max HP.', apply: (G, p) => { p.speed *= 1.25; p.dashCd *= 0.7; p.maxHp *= 0.75; } },
  { id: 'deal_turtle', rar: 'deal', max: 1, icon: '🐢', name: 'Turtle Shell', desc: '+4 armour and +40 max HP. −20% move speed.', apply: (G, p) => { p.armor += 4; p.maxHp += 40; G.heal(40, true); p.speed *= 0.8; } },
  { id: 'deal_allin', rar: 'deal', max: 1, icon: '🎰', name: 'All In', desc: 'Every level-up shows 1 more card. Demons get +25% HP.', apply: (G, p) => { p.luck++; G.mod.hpMul *= 1.25; } },
  { id: 'deal_magnet', rar: 'deal', max: 1, icon: '🧲', name: 'Treasure Magnet', desc: 'Pickup range ×2.5 and +30% XP. −15% damage.', apply: (G, p) => { p.pickup *= 2.5; p.xpMul *= 1.3; p.dmgMul *= 0.85; } },
  { id: 'deal_overclock', rar: 'deal', max: 1, icon: '⚡', name: 'Overclock', desc: 'Special, dash and E come back 35% faster. −25% max HP.', apply: (G, p) => { p.specMul *= 0.65; p.dashCd *= 0.65; p.burstCd *= 0.65; p.maxHp *= 0.75; } },
  { id: 'deal_patience', rar: 'deal', max: 1, gun: true, icon: '🎯', name: 'Patience', desc: '+20% crit chance and +25% range. −20% move speed.', apply: (G, p) => { p.crit += 0.2; p.range *= 1.25; p.speed *= 0.8; } },
  { id: 'deal_brawl', rar: 'deal', max: 1, melee: true, icon: '🥊', name: 'Brawler\'s Oath', desc: '+45% damage and every swing heals you a little. You take 25% more damage.', apply: (G, p) => { p.dmgMul *= 1.45; p.mLeech += 0.5; G.mod.dmgTaken *= 1.25; } },
  { id: 'deal_lone', rar: 'deal', max: 1, icon: '🐺', name: 'Lone Wolf', desc: '+35% damage. Orbiting buddies never show up in your cards again.', apply: (G, p) => { p.dmgMul *= 1.35; G.lone = true; } },
  { id: 'm_meteor', rar: 'mod', pay: 10, max: 1, icon: '☄️', name: 'Meteor Shower', desc: 'Meteors rain down on everyone. +25% XP.', apply: (G) => { G.mod.meteor = true; G.mod.xpMul *= 1.25; } },
  { id: 'm_bonanza', rar: 'mod', max: 1, icon: '🐥', name: 'Duck Bonanza', desc: 'Golden ducks appear twice as often.', apply: (G) => { G.mod.duckRate *= 2; } },
  { id: 'm_glass', rar: 'mod', pay: 10, max: 1, icon: '🥂', name: 'Glass Cannon', desc: '+50% damage dealt. +50% damage taken.', apply: (G) => { G.mod.dmgDealt *= 1.5; G.mod.dmgTaken *= 1.5; } },
  { id: 'm_swarm', rar: 'mod', pay: 15, max: 1, icon: '🐜', name: 'The Swarm', desc: '+50% demons. +35% XP.', apply: (G) => { G.mod.spawnMul *= 1.5; G.mod.xpMul *= 1.35; } },
  { id: 'm_blood', rar: 'mod', pay: 10, max: 1, icon: '🌕', name: 'Blood Moon', desc: 'Elite demons 3× as common. Every elite drops a card chest.', apply: (G) => { G.mod.eliteMul *= 3; G.mod.chests = true; } },
  { id: 'm_haste', rar: 'mod', pay: 10, max: 1, icon: '⏩', name: 'Hasty Hell', desc: 'Everything moves 15% faster. Including you.', apply: (G) => { G.mod.haste *= 1.15; } },
  { id: 'm_cursed', rar: 'mod', pay: 10, max: 1, icon: '💀', name: 'Cursed Gold', desc: 'Level-ups show +1 card. Max HP −20%.', apply: (G, p) => { p.luck++; p.maxHp *= 0.8; } },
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
  { id: 'berrytart', rar: 'meal', max: 1, icon: '🥧', name: 'Bog Berry Tart', desc: '+2 HP per second, +20% XP', apply: (G, p) => { p.regen += 2; p.xpMul *= 1.2; } },
  { id: 'trufflepasta', rar: 'meal', max: 1, icon: '🍝', name: 'Glow Truffle Pasta', desc: '+25% damage, +15% attack speed, +20 max HP', apply: (G, p) => { p.dmgMul *= 1.25; p.fireRate *= 1.15; p.maxHp += 20; p.hp += 20; } },
  { id: 'starsundae', rar: 'meal', max: 1, icon: '🍨', name: 'Starlight Sundae', desc: '+40% damage, +20% attack speed, +60 max HP, +10% move speed', apply: (G, p) => { p.dmgMul *= 1.4; p.fireRate *= 1.2; p.maxHp += 60; p.hp += 60; p.speed *= 1.1; } },
  { id: 'royalbanquet', rar: 'meal', max: 1, icon: '🍽️', name: 'Royal Banquet', desc: 'Come back to life once. +50% damage, +50 max HP, full ultimate, golden ducks 50% more often.', apply: (G, p) => { G.revives++; p.dmgMul *= 1.5; p.maxHp += 50; p.hp += 50; G.ult = 100; G.mod.duckRate *= 1.5; } },
];
export const CARDS = [...BASE_CARDS, ...HOOK_CARDS, ...HOOK_MODS, ...BLESSINGS, ...HOLIDAY_CARDS, ...PARTY_CARDS];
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
  headshot: [
    { at: 3, icon: '🔒', name: 'Locked In', desc: '+10% crit chance.', apply: (G, p) => { p.crit += 0.1; } },
    { at: 6, icon: '💀', name: 'Headshot Spree', desc: 'Crits deal +75% damage.', apply: (G, p) => { p.critMul += 0.75; } },
    { at: 9, icon: '🤖', name: 'Aimbot (Legit)', desc: '+15% crit chance, +15% attack speed.', apply: (G, p) => { p.crit += 0.15; p.fireRate *= 1.15; } },
  ],
  trick: [
    { at: 3, icon: '↩️', name: 'Ricochet King', desc: 'Bullets bounce +1.', apply: (G, p) => { p.bounce++; } },
    { at: 6, icon: '🎪', name: 'Showboat', desc: '+1 bullet per shot.', apply: (G, p) => { p.projectiles++; } },
    { at: 9, icon: '🏆', name: 'Clip of the Year', desc: '+25% damage, bullets bounce +1.', apply: (G, p) => { p.dmgMul *= 1.25; p.bounce++; } },
  ],
  stall: [
    { at: 3, icon: '🧱', name: 'Dug In', desc: '+2 armour.', apply: (G, p) => { p.armor += 2; } },
    { at: 6, icon: '🩹', name: 'Regen Spot', desc: '+2 HP/s regen.', apply: (G, p) => { p.regen += 2; } },
    { at: 9, icon: '⭕', name: 'Final Circle', desc: '+60 max HP, +20% damage.', apply: (G, p) => { p.maxHp += 60; G.heal(60, true); p.dmgMul *= 1.2; } },
  ],
  scripture: [
    { at: 3, icon: '🕯️', name: 'Lamp unto My Feet', desc: '+10% damage, +15% range.', apply: (G, p) => { p.dmgMul *= 1.1; p.range *= 1.15; } },
    { at: 6, icon: '⚡', name: 'Fire from Heaven', desc: 'Smite +2 levels.', apply: (G) => { G.w.lightning += 2; } },
    { at: 9, icon: '👑', name: 'Crown of Glory', desc: '+30% damage.', apply: (G, p) => { p.dmgMul *= 1.3; } },
  ],
  prayer: [
    { at: 3, icon: '🙏', name: 'Pray Without Ceasing', desc: 'Prayer charges 40% faster.', apply: (G, p) => { p.rageGain *= 1.4; } },
    { at: 6, icon: '💧', name: 'Living Water', desc: '+2 HP/s regen.', apply: (G, p) => { p.regen += 2; } },
    { at: 9, icon: '🕊️', name: 'Peace That Passes', desc: '+3 armour, +50 max HP.', apply: (G, p) => { p.armor += 3; p.maxHp += 50; G.heal(50, true); } },
  ],
  service: [
    { at: 3, icon: '🧺', name: 'Potluck', desc: '+25% XP, +25% pickup range.', apply: (G, p) => { p.xpMul *= 1.25; p.pickup *= 1.25; } },
    { at: 6, icon: '🏈', name: 'Two-Minute Drill', desc: '+15% damage.', apply: (G, p) => { p.dmgMul *= 1.15; } },
    { at: 9, icon: '❤️', name: 'Love Your Neighbour', desc: 'Heal 1 HP per kill, +20% damage.', apply: (G, p) => { p.killHeal += 1; p.dmgMul *= 1.2; } },
  ],
  amber: [{ at: 3, icon: '🔥', name: 'Ember Core', desc: '+8 burn damage.', apply: (G, p) => { p.burn += 8; } }, { at: 6, icon: '🦟', name: 'Trapped in Amber', desc: 'Freeze chance +8%.', apply: (G, p) => { p.chill += 0.08; } }],
  amethyst: [{ at: 3, icon: '🔮', name: 'Third Eye', desc: '+8% crit chance.', apply: (G, p) => { p.crit += 0.08; } }, { at: 6, icon: '🌩️', name: 'Tempest', desc: 'Lightning +2 levels.', apply: (G) => { G.w.lightning += 2; } }],
  emerald: [{ at: 3, icon: '🌱', name: 'Sprout', desc: '+40 max HP.', apply: (G, p) => { p.maxHp += 40; G.heal(40, true); } }, { at: 6, icon: '🌳', name: 'Old Growth', desc: '+2 HP/s regen, +10% damage.', apply: (G, p) => { p.regen += 2; p.dmgMul *= 1.1; } }],
  ruby: [{ at: 3, icon: '💥', name: 'Brilliant Cut', desc: '+15% damage.', apply: (G, p) => { p.dmgMul *= 1.15; } }, { at: 6, icon: '❤️‍🔥', name: 'Burning Heart', desc: '+25% damage, +50% crit damage.', apply: (G, p) => { p.dmgMul *= 1.25; p.critMul += 0.5; } }],
  sapphire: [{ at: 3, icon: '💨', name: 'Riptide', desc: '+10% move speed, −20% dash cooldown.', apply: (G, p) => { p.speed *= 1.1; p.dashCd *= 0.8; } }, { at: 6, icon: '🌊', name: 'High Tide', desc: '+20% attack speed, +1 projectile.', apply: (G, p) => { p.fireRate *= 1.2; p.projectiles++; } }],
  wings: [
    { at: 3, icon: '💨', name: 'Tailwind', desc: '+10% move speed, −20% dash cooldown.', apply: (G, p) => { p.speed *= 1.1; p.dashCd *= 0.8; } },
    { at: 6, icon: '🌊', name: 'Big Wave', desc: 'Tsunami +2 levels.', apply: (G) => { G.w.pound += 2; } },
    { at: 9, icon: '🦋', name: 'Migration', desc: '+25% damage, +1 projectile.', apply: (G, p) => { p.dmgMul *= 1.25; p.projectiles++; } },
  ],
  cocoon: [
    { at: 3, icon: '🧵', name: 'Double Silk', desc: '+2 armour.', apply: (G, p) => { p.armor += 2; } },
    { at: 6, icon: '🌿', name: 'Milkweed Patch', desc: '+2 HP/s regen.', apply: (G, p) => { p.regen += 2; } },
    { at: 9, icon: '🐛', name: 'Very Hungry', desc: '+60 max HP, +20% damage.', apply: (G, p) => { p.maxHp += 60; G.heal(60, true); p.dmgMul *= 1.2; } },
  ],
  kindness: [
    { at: 3, icon: '📚', name: 'Story Time', desc: '+25% XP, +25% pickup range.', apply: (G, p) => { p.xpMul *= 1.25; p.pickup *= 1.25; } },
    { at: 6, icon: '☀️', name: 'Sunny Day', desc: '+15% damage, +1 HP/s regen.', apply: (G, p) => { p.dmgMul *= 1.15; p.regen += 1; } },
    { at: 9, icon: '💛', name: 'Too Nice to Beat', desc: 'Heal 1 HP per kill, +20% damage.', apply: (G, p) => { p.killHeal += 1; p.dmgMul *= 1.2; } },
  ],
  steel: [{ at: 3, icon: '🛡️', name: 'Tempered', desc: '+2 armour.', apply: (G, p) => { p.armor += 2; } }, { at: 6, icon: '🗡️', name: 'Emerald Steel Would Be Proud', desc: '+3 armour, +20% damage.', apply: (G, p) => { p.armor += 3; p.dmgMul *= 1.2; } }],
};

function avail(G, c) {
  if (!inSeason(c)) return false; // event cards (holidaycards.js)
  if (c.melee && !isMelee(G)) return false;
  if (c.gun && isMelee(G)) return false;
  if (c.rar === 'deal' && (G.lvl < 3 || dealsHeld(G) >= 3)) return false;
  if (G.lone && ORB.has(c.id)) return false;
  if (GUN_ONLY.has(c.id) && isMelee(G)) return false;
  if (c.tree && !CH.trees.includes(c.tree)) return false;
  if (c.char && c.char !== CH.id) return false;
  if (c.gift || c.filler || c.rar === 'shrine' || c.rar === 'royal' || c.rar === 'mod' || c.rar === 'meal') return false;
  if ((G.owned[c.id] || 0) >= c.max) return false;
  if (c.rar === 'combo' && !combosOpen(G)) return false;
  if (c.boss && !(G.L && G.L.boss)) return false;
  if (c.tree && c.tier > 1 && (G.deck && G.deck.has(c.id) ? G.picks : treeCount(G, c.tree)) < tierNeed(c.tier, G, c.tree)) return false; // cards from your own deck open with any picks
  return true;
}
// ∞ combo pieces only show up on the final boss level of a run unless BROTHER mode is on.
export const combosOpen = (G) => !!(G.brother || (G.L && G.L.boss && G.levelIdx === G.levels.length - 1));
// Cards that only make sense for guns (bounce, range, bullets per shot). Melee weapons get the MELEE cards instead.
export const GUN_ONLY = new Set(['hot_barrels', 'hose', 'ap', 'hs_scope', 'collateral', 'ts_bank', 'ts_double', 'print', 'camper', 'montage']);
export const isMelee = (G) => !!(G.wpn && G.wpn.kind !== 'gun');
const RW = { common: 60, rare: 26, epic: 13, legendary: 10, combo: 2, deal: 9 };
const dealsHeld = (G) => CARDS.reduce((n, c) => n + (c.rar === 'deal' && G.owned[c.id] ? 1 : 0), 0);
function comboPick(G, pool) {
  const cp = pool.filter((c) => c.rar === 'combo' && !c.gift && !G.owned[c.id]);
  if (!cp.length) return null;
  return cp.find((c) => G.owned[PARTNER[c.id]]) || pick(cp);
}

const ORB = new Set(['catsquad', 'huddle', 'servant', 'em_grove', 'kd_buddy', 'kd_friend', 'ducky', 'escort', 'mitosis', 'egg']);
// blue: only rare (blue) or better cards (the prestige head start)
export function offer(G, n, boost = 0, blue = false) {
  // the snack only shows when you're hurt; at full health it would just clog the offers once cards are maxed
  if (G.mod.binary) { n = 2; blue = true; } // This or That
  boost += 0.35 * ((G.pk && G.pk.luck) || 0); // luck (St. Patrick's cards): rarer cards
  const ev = activeHoliday(), share = (ev && HOLIDAYS[ev].share) || 0;
  const pool = CARDS.filter((c) => avail(G, c) && (c.id !== 'snack' || G.p.hp < G.p.maxHp * 0.6) && (!blue || (c.rar !== 'common' && c.id !== 'snack')));
  const w = (c) => {
    let x = RW[c.rar];
    if (c.rar === 'combo') { if (G.owned[PARTNER[c.id]]) x *= 2; return x; }
    if (c.tree) x *= c.tree === G.tree ? 2.2 : CH.trees.length > 3 ? 0.45 : 0.7;
    if (boost && c.rar !== 'common') x *= 1 + boost;
    if (c.holiday) x *= G.mode === HOLIDAYS[c.holiday].mode ? 2.4 : 1.3; // a little festive, very festive in the event's own mode
    if (ORB.has(c.id) && !(G.w.ducks + G.extraDucks)) x *= 0.12; // the first orbiting buddy is a lucky find
    if (G.basket && !G.owned[c.id]) x *= 0.5;
    if (c.id === 'snack') x = G.p.hp < G.p.maxHp * 0.35 ? 30 : 4;
    return x;
  };
  // An event with a `share` (the Queen's birthday: 0.8) deals that part of all cards from its own set, the rest from the base game.
  const side = (L, k) => { if (!k) return L; const want = Math.random() < k, A = L.filter((c) => (c.holiday === ev) === want); return A.length ? A : L; };
  const res = [];
  const mine = G.deck ? pool.filter((c) => G.deck.has(c.id)) : [];
  for (let i = 0; i < n && pool.length; i++) {
    const own = mine.length && (i < n - 1 || pool.length === mine.length), c = own ? weighted(mine, (x) => (G.owned[x.id] ? 1.3 : 1)) : weighted(side(pool, share), w); // a deck fills every slot but the last (the wild card)
    if (mine.includes(c)) mine.splice(mine.indexOf(c), 1);
    res.push(c); pool.splice(pool.indexOf(c), 1); }
  if (res.length < Math.min(n, 3)) res.push(byId.surge); // maxed out: a small stat boost instead of a pile of snacks
  if (G.brother && res.length && !res.some((c) => c.rar === 'combo')) {
    const c = comboPick(G, CARDS);
    if (c) res[res.length - 1] = c;
  }
  return res;
}
export function royalOffer(G, n = 3) {
  const res = shuffle(CARDS.filter((c) => c.rar === 'royal' && !G.owned[c.id])).slice(0, n);
  if (combosOpen(G) && (G.brother || Math.random() < 0.03)) { const c = comboPick(G, CARDS); if (c) res[Math.max(0, res.length - 1)] = c; }
  if (!res.length) res.push(byId.surge); // every boon owned (deep Endless runs): never an empty choice
  return res;
}
export function modOffer(G, n = 2) { return shuffle(CARDS.filter((c) => c.rar === 'mod' && inSeason(c) && !G.owned[c.id])).slice(0, n); }
