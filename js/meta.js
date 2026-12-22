// Meta progression between runs: Royal Armoury upgrades (bought with 🐲 dragon scales),
// skill-tree mastery, Hell Tiers, Royal Decrees (achievements) and run settlement.
import { settleHoliday } from './holidays.js';
import { settleClash } from './warcamp.js';
import { scanLore } from './grimoire.js';
import { save, persist, peekProfile, tryCode } from './save.js';
import { RELICS, RELIC_SETS, setDone, relicList } from './relics.js';
import { TREES, byId, heroTrees } from './cards.js';
import { CH, CHARACTERS, fellowship } from './characters.js';
import { FLOWERS } from './flowers.js';
import { WEAPONS, weaponOpen, heroWeapons, ALT_ULTS, heroAltUlts, altUltOpen } from './weapons.js';
import { STORY, CH_REWARD, EPI_REWARD, STORY_LEN, storyOf, storyDone, storyCount } from './story.js';
import { ORDER } from './characters.js';
import { SKINS } from './shop.js';
import { familyStars, settleTrials, settleBounty } from './trials.js';

// ── Royal Armoury: permanent upgrades. cost(rank) = price of the next rank. ──
export const UPGRADES = [
  { id: 'hp', icon: '❤️', name: 'Royal Plate', desc: '+12 max HP per rank', max: 5, cost: (r) => 4 + r * 4 },
  { id: 'dmg', icon: '⚔️', name: 'Gerald Tune-up', desc: '+6% damage per rank', max: 5, cost: (r) => 5 + r * 5 },
  { id: 'rage', icon: '💢', name: 'Quick Spark', desc: 'Start every level with +25% rage per rank', max: 4, cost: (r) => 4 + r * 3 },
  { id: 'magnet', icon: '🧲', name: 'Duck Sense', desc: '+12% pickup range per rank', max: 3, cost: (r) => 3 + r * 3 },
  { id: 'reroll', icon: '🎲', name: 'Royal Reroll', desc: '+1 card reroll per level', max: 3, cost: (r) => 8 + r * 8 },
  { id: 'luck', icon: '🍀', name: 'Four-Leaf Clover', desc: 'Level-ups show a 4th card', max: 1, cost: () => 30 },
  { id: 'revive', icon: '🪽', name: 'Second Breakfast', desc: 'Once per run, get back up at 50% HP', max: 1, cost: () => 35 },
  { id: 'blessing', icon: '👑', name: 'Royal Favor', desc: 'The Queen offers 4 blessings instead of 3', max: 1, cost: () => 12 },
  { id: 'scales', icon: '🐲', name: 'Dragon Tax', desc: '+20% dragon scales earned per rank', max: 3, cost: (r) => 10 + r * 10 },
];
// Each hero's Armoury: their own names for the core upgrades and one signature upgrade (ARMOURY[hero], applied in applyMeta).
const ARMOURY = {
  dacius: { hp: ['❤️', 'Royal Plate'], dmg: ['⚔️', 'Gerald Tune-up'], rage: ['💢', 'Quick Spark'], magnet: ['🧲', 'Duck Sense'],
    sig: { icon: '🌡️', name: 'Hot Barrels', desc: '+8% attack speed per rank', max: 3, apply: (p, r) => { p.fireRate *= 1 + 0.08 * r; } } },
  twobeard: { hp: ['🛡️', 'Blue Plate'], dmg: ['👏', 'Clap Training'], rage: ['🙌', 'Loud Hands'], magnet: ['🐟', 'Fish Sense'],
    sig: { icon: '💨', name: 'Second Wind', desc: '−8% dash cooldown per rank', max: 3, apply: (p, r) => { p.dashCd *= 1 - 0.08 * r; } } },
  kenny: { hp: ['🐈', 'Cat-Crest Armour'], dmg: ['🔫', 'Fresh Mags'], rage: ['💻', 'Overclocked Laptop'], magnet: ['🔍', 'Cat Radar'],
    sig: { icon: '🎯', name: 'Scope Polish', desc: '+4% crit chance per rank', max: 3, apply: (p, r) => { p.crit += 0.04 * r; } } },
  barnold: { hp: ['🦅', 'Eagle Plate'], dmg: ['⚔️', 'Saber Polish'], rage: ['🙏', 'Quiet Time'], magnet: ['🧲', 'Good Shepherd'],
    sig: { icon: '✝️', name: 'Armour of God', desc: '+1 armour per rank', max: 2, apply: (p, r) => { p.armor += r; } } },
  thrillhouse: { hp: ['🛡️', 'Silver Plate'], dmg: ['📚', 'Lesson Plans'], rage: ['🙋', 'Group Chat'], magnet: ['🎒', 'Lost and Found'],
    sig: { icon: '📝', name: 'Extra Credit', desc: '+10% XP per rank', max: 3, apply: (p, r) => { p.xpMul *= 1 + 0.1 * r; } } },
  bbear: { hp: ['🦺', 'Paint-Proof Overalls'], dmg: ['🎹', 'Perfect Pitch'], rage: ['💛', 'Big Smile'], magnet: ['🦋', 'Butterfly Net'],
    sig: { icon: '🎨', name: 'Bigger Strokes', desc: '+8% attack area per rank', max: 3, apply: (p, r) => { p.area *= 1 + 0.08 * r; } } },
};
// the Armoury list for the current hero (the signature upgrade's id is 'sig' in every profile)
export function heroUpgrades() {
  const A = ARMOURY[CH.id] || {}, sig = A.sig && { id: 'sig', cost: (r) => 8 + r * 8, ...A.sig };
  return [...UPGRADES.map((u) => (A[u.id] ? { ...u, icon: A[u.id][0], name: A[u.id][1], desc: u.id === 'rage' ? `Start every level with +25% ${CH.power.name} per rank` : u.desc } : u)), ...(sig ? [sig] : [])];
}
export const up = (id) => save.upgrades[id] || 0;
export function buyWeapon(id) {
  const w = WEAPONS[id];
  if (!w || !w.unlock || weaponOpen(save, id) || save.scales < w.unlock.cost) return false;
  save.scales -= w.unlock.cost; save.weapons[id] = true; persist(); return true;
}
export function buyUpgrade(id) {
  const u = heroUpgrades().find((x) => x.id === id), r = up(id);
  if (!u || r >= u.max || save.scales < u.cost(r)) return false;
  save.scales -= u.cost(r); save.upgrades[id] = r + 1; persist(); return true;
}

// ── Mastery: playing a tree levels it up. Perks apply at the start of every run with that tree. ──
export const MASTERY_XP = [0, 300, 900, 2000, 4000, 7500];
export const MASTERY = {
  lead: ['+10% fire rate', 'Start with Hollow Points', '+1 bullet per shot', 'Lead Hymn tiers need 1 fewer pick', 'Start with a Rocket Pod'],
  wrath: ['+20 max HP', 'Start with Iron Gut', 'Rage lasts +2s', 'Wrath tiers need 1 fewer pick', 'Start with Spiked Pauldrons'],
  fire: ['+4 burn damage', 'Start with Incendiary Rounds', '+15% explosion area', 'Hellfire tiers need 1 fewer pick', 'Start with Frag Grenades'],
};
const START_CARD = { lead: ['hollow', 'rockets'], wrath: ['gut', 'spikes'], fire: ['incend', 'grenade'] };
// hero trees get a generic mastery ladder built from their `open` cards
for (const [k, t] of Object.entries(TREES)) if (!MASTERY[k]) MASTERY[k] = ['+6% damage', `Start with ${byId[t.open[0]].name}`, '+15 max HP', `${t.name} tiers need 1 fewer pick`, `Start with ${byId[t.open[1]].name}`];
export function masteryLevel(tree) { const xp = save.mastery[tree] || 0; let l = 0; while (l < 5 && xp >= MASTERY_XP[l + 1]) l++; return l; }

// ── Hell Tiers: win a Hell Run on tier N to unlock N+1. ──
export const HEAT = [
  { name: 'Tier 0 · Normal', desc: '👹 Normal foes' },
  { name: 'Tier 1 · Warm', desc: '👹 +30% HP · ⚔️ +12% dmg · 🐲 +25%' },
  { name: 'Tier 2 · Hot', desc: '👹 +60% HP · ⚔️ +24% dmg · more foes · 🐲 +50%' },
  { name: 'Tier 3 · Scorching', desc: '👹 +90% HP · ⚔️ +36% dmg · more foes · 🐲 +75%' },
  { name: 'Tier 4 · Molten', desc: '👹 +120% HP · ⚔️ +48% dmg · faster · 🐲 +100%' },
  { name: 'Tier 5 · Dacius Rage', desc: '👹 +150% HP · ⚔️ +60% dmg · faster · 🐲 +125%' },
  { name: 'Tier 6 · Infernal', desc: '👹 +180% HP · ⚔️ +72% dmg · elites · 🐲 +150%' },
  { name: 'Tier 7 · Abyssal', desc: '👹 +210% HP · ⚔️ +84% dmg · no healing · 🐲 +175%' },
  { name: 'Tier 8 · Ducks of Damnation', desc: '👹 +240% HP · ⚔️ +96% dmg · 🐲 +200%' },
];

// Apply every permanent bonus to a fresh Game. Called once in the Game constructor.
export function applyMeta(G) {
  const p = G.p;
  p.maxHp += 12 * up('hp'); p.hp = p.maxHp;
  p.dmgMul *= 1 + 0.06 * up('dmg');
  p.pickup *= 1 + 0.12 * up('magnet');
  if (up('luck')) p.luck++;
  const A = ARMOURY[CH.id]; if (A && A.sig && up('sig')) A.sig.apply(p, up('sig'));
  G.startRage = 25 * up('rage'); G.rerolls = up('reroll'); G.revives = up('revive');
  if (setDone('coffee')) { p.speed *= 1.1; p.dashCd *= 0.85; }
  if (setDone('pedal')) G.pedalboard = true;
  if (setDone('bbq') && G.o.meal) G.queued.push(G.o.meal);
  const m = masteryLevel(G.tree), t = G.tree;
  if (!START_CARD[t]) { // hero tree
    if (m >= 1) p.dmgMul *= 1.06;
    if (m >= 2) G.queued.push(TREES[t].open[0]);
    if (m >= 3) { p.maxHp += 15; p.hp += 15; }
    if (m >= 4) G.tierDisc[t] = 1;
    if (m >= 5) G.queued.push(TREES[t].open[1]);
  } else {
  if (m >= 1) { if (t === 'lead') p.fireRate *= 1.1; if (t === 'wrath') { p.maxHp += 20; p.hp += 20; } if (t === 'fire') p.burn += 4; }
  if (m >= 2) G.queued.push(START_CARD[t][0]);
  if (m >= 3) { if (t === 'lead') p.projectiles++; if (t === 'wrath') p.rageDur += 2; if (t === 'fire') p.area *= 1.15; }
  if (m >= 4) G.tierDisc[t] = 1;
  if (m >= 5) G.queued.push(START_CARD[t][1]);
  }
  for (const [k, st] of Object.entries(RELIC_SETS)) if (st.apply && setDone(k)) st.apply(G, p); // hero relic sets
  const fs = fellowship(peekProfile); if (fs) p.dmgMul *= 1 + 0.04 * fs; // other heroes who slew a boss
  const fam = familyStars(CH.id); if (fam) { p.dmgMul *= 1 + 0.01 * fam; p.maxHp += fam; p.hp = p.maxHp; } // ⭐ Family Stars: Hero Trials passed by every hero (trials.js)
  const lg = legends(); if (lg) { p.dmgMul *= 1 + 0.05 * lg; p.maxHp += 10 * lg; p.hp = p.maxHp; } // other heroes who finished their story
  const st = save.gardenStars || 0; // garden prestige
  if (st) { G.mod.duckRate *= 1 + 0.1 * st; p.dmgMul *= 1 + 0.05 * st; }
  const h = G.heat || 0;
  G.mod.hpMul *= 1 + 0.3 * h; G.heatDmg = 1 + 0.12 * h;
  if (h >= 2) G.mod.spawnMul *= 1 + 0.06 * h;
  if (h >= 4) G.foeSpd = 1.1;
  if (h >= 6) G.mod.eliteMul *= 1.5;
  if (h >= 7) G.noInterludeHeal = true;
  const pr = save.prestige || 0; // ⭐ prestige: everything is faster, tougher and meaner, but so are you
  if (pr) { p.dmgMul *= 1 + 0.1 * pr; p.maxHp += 10 * pr; p.hp = p.maxHp; G.rarePicks = Math.min(3, pr); }
  const hd = save.hoard || 0; if (hd) p.dmgMul *= 1 + 0.05 * hd; // 🐲 Dragon Hoard stars
  if (save.gold[G.weapon]) { p.baseDmg *= 1.4; p.fireRate *= 1.1; G.gold = true; } // golden weapon
  if (save.bighack) G.queued.push('bighack');
  if (pr) { G.mod.hpMul *= 1 + 0.4 * pr; G.heatDmg *= 1 + 0.2 * pr; G.foeSpd = (G.foeSpd || 1) * (1 + 0.12 * pr); G.mod.spawnMul *= 1 + 0.1 * pr; G.bigMul = 1 + 0.5 * pr; }
}

// ── Prestige: start the hero over (Armoury, mastery, Hell Tiers, currency) for a ⭐. Story, relics, skins,
// weapons, decrees and the garden stay. Each ⭐: foes +40% HP, +20% damage, +12% speed, +10% spawns, more
// big foes; currency earned +30%. Needs one Hell Run win. ──
// Each ⭐ also makes the hero stronger for good (+10% damage, +10 HP), starts every run with a free blue-or-better
// card per ⭐ (max 3) and opens golden weapons in the Armoury. Max ⭐10.
export const MAX_PRESTIGE = 10;
export const PRESTIGE_DESC = 'Foes +40% HP, +20% damage, +12% speed, more big ones. +30% currency. You: +10% damage, +10 HP, a free blue+ card each run, golden weapons.';
export const canPrestige = () => save.wins > (save.prestigeWins || 0) && (save.prestige || 0) < MAX_PRESTIGE; // a new Hell Run win since the last ⭐

// ── Dragon Hoard: melt down your currency for a 🐲 Hoard star. Scales go to 0; each star is a permanent ×0.5 more
// scales earned and +5% damage. Hoard stars survive hero prestige. Max 10. ──
export const MAX_HOARD = 10;
export const hoardCost = (n = save.hoard || 0) => 250 * (n + 1);
export const canHoard = () => (save.hoard || 0) < MAX_HOARD && save.scales >= hoardCost();
export function meltHoard() { if (!canHoard()) return false; save.hoard = (save.hoard || 0) + 1; save.scales = 0; persist(); return true; }
export const scaleMul = () => 1 + 0.5 * (save.hoard || 0);

// ── Golden weapons: ⭐1+ only. A gold version of a weapon you own: +40% damage, +10% attack speed, shiny. ──
export const GOLD_COST = 120;
export function buyGold(id) {
  if (!(save.prestige > 0) || save.gold[id] || !weaponOpen(save, id) || save.scales < GOLD_COST) return false;
  save.scales -= GOLD_COST; save.gold[id] = true; persist(); return true;
}
const lvOf = (xp) => { let l = 0; while (l < 5 && xp >= MASTERY_XP[l + 1]) l++; return l; };
const treesOf = (id) => CHARACTERS[id].trees.filter((k) => TREES[k]);
const sumUps = (s) => UPGRADES.reduce((a, u) => a + Math.min(u.max, (s.upgrades || {})[u.id] || 0), 0);
const sumMast = (s, id) => treesOf(id).reduce((a, k) => a + lvOf((s.mastery || {})[k] || 0), 0);
export function prestige() {
  const pk = save.peak || {};
  save.peak = { heat: Math.max(pk.heat || 0, save.maxHeat), ups: Math.max(pk.ups || 0, sumUps(save)), mastery: Math.max(pk.mastery || 0, sumMast(save, CH.id)) };
  save.prestige = (save.prestige || 0) + 1; save.upgrades = {}; save.mastery = {}; save.maxHeat = 0; save.scales = 0; save.prestigeWins = save.wins;
  persist();
}

// ── % complete for a hero's profile (any profile: works on peekProfile too). Seven equal parts. ──
export function completion(s = save, id = CH.id) {
  const ch = CHARACTERS[id] || CH, pk = s.peak || {}, rl = relicList(ch), last = FLOWERS[FLOWERS.length - 1].at;
  const parts = {
    story: storyCount(s) / STORY_LEN,
    tiers: Math.max(s.maxHeat || 0, pk.heat || 0) / (HEAT.length - 1),
    relics: rl.filter((r) => (s.relics || {})[r.id]).length / rl.length,
    decrees: DECREES.filter((d) => (s.decrees || {})[d.id]).length / DECREES.length,
    armoury: Math.max(sumUps(s), pk.ups || 0) / UPGRADES.reduce((a, u) => a + u.max, 0),
    mastery: Math.max(sumMast(s, id), pk.mastery || 0) / (5 * treesOf(id).length),
    garden: s.gardenStars ? 1 : Math.min(1, (s.ducksDelivered || 0) / last),
  };
  const v = Object.values(parts), pct = Math.floor((v.reduce((a, b) => a + Math.min(1, b), 0) / v.length) * 100);
  return { pct, parts };
}

// ── Royal Decrees (achievements). check(run, save) runs after every run. reward = scales. ──
export const DECREES = [
  { id: 'first', icon: '🚪', name: 'First Descent', desc: 'Finish any run', reward: 2, check: () => true },
  { id: 'stage2', icon: '💀', name: 'Bone Collector', desc: 'Reach the Bone Citadel', reward: 3, check: (r) => r.mode === 'hell' && r.level >= 2 },
  { id: 'stage3', icon: '🐉', name: 'Wait… Dragons?', desc: "Reach the Dragon's Maw", reward: 5, check: (r) => r.mode === 'hell' && r.level >= 3 },
  { id: 'slayer', icon: '⚔️', name: 'Dragonslayer', desc: 'Slay Muckmaw, the last swamp boss', reward: 10, check: (r) => r.mode === 'hell' && r.result === 'win' },
  { id: 'kills1k', icon: '🧹', name: 'Demon Janitor', desc: 'Slay 1,000 demons in one run', reward: 4, check: (r) => r.kills >= 1000 },
  { id: 'ducks20', icon: '🐤', name: 'Quackmaster', desc: 'Rescue 20 ducks in one run', reward: 4, check: (r) => r.ducks >= 20 },
  { id: 'explore', icon: '🗺️', name: 'Cartographer', desc: 'Explore 85% of a level', reward: 4, check: (r) => r.explore >= 0.85 },
  { id: 'relic5', icon: '🎸', name: 'Collector', desc: 'Find 5 different relics', reward: 5, check: (r, s) => Object.keys(s.relics).length >= 5 },
  { id: 'relicAll', icon: '🏆', name: 'Hoarder of Hell', desc: 'Find every relic', reward: 20, check: (r, s) => RELICS.every((x) => s.relics[x.id]) },
  { id: 'events5', icon: '📜', name: 'Busy Day in Hell', desc: 'Complete 5 events in one run', reward: 4, check: (r) => r.events >= 5 },
  { id: 'golden60', icon: '👟', name: 'Golden Legs', desc: 'Survive 60s in the Golden Chase', reward: 3, check: (r) => r.mode === 'golden' && r.time >= 60 },
  { id: 'golden180', icon: '🥇', name: 'Untouchable', desc: 'Survive 3:00 in the Golden Chase', reward: 10, check: (r) => r.mode === 'golden' && r.time >= 180 },
  { id: 'gauntlet', icon: '🐲', name: 'Dragon Gauntlet', desc: 'Win the All-Dragon Run', reward: 25, check: (r) => r.mode === 'dragons' && r.result === 'win' },
  { id: 'infinite', icon: '∞', name: 'Math Is Broken', desc: 'Trigger an infinite combo', reward: 3, check: (r) => r.infinite },
  { id: 'heat3', icon: '🌡️', name: 'Hotter Than Hell', desc: 'Win a Hell Run on Tier 3+', reward: 15, check: (r) => r.mode === 'hell' && r.result === 'win' && r.heat >= 3 },
  { id: 'heat6', icon: '🌋', name: 'Infernal', desc: 'Win a Hell Run on Tier 6+', reward: 30, check: (r) => r.mode === 'hell' && r.result === 'win' && r.heat >= 6 },
  { id: 'heat8', icon: '🦆', name: 'Duck of Damnation', desc: 'Win a Hell Run on Tier 8', reward: 50, check: (r) => r.mode === 'hell' && r.result === 'win' && r.heat >= 8 },
  { id: 'story', icon: '📖', name: 'The End… ?', desc: 'Finish your story (all six chapters)', reward: 10, check: (r, s) => storyDone(s) },
  { id: 'legend', icon: '🏰', name: 'Legends of the Garden', desc: 'Finish every hero\'s story', reward: 50, check: (r, s) => storyDone(s) && legends() >= ORDER.length - 1 },
  { id: 'mastery5', icon: '🎓', name: 'Grandmaster', desc: 'Reach mastery 5 in any tree', reward: 10, check: () => heroTrees().some((t) => masteryLevel(t) >= 5) },
];

// Fold a finished run into the save. Returns what to show on the results screen.
export function settleRun(r) {
  const out = { scales: 0, decrees: [], unlocks: [], mastery: null, wishes: [] };
  const wasOpen = Object.keys(WEAPONS).filter((id) => weaponOpen(save, id));
  const ultWas = heroAltUlts().filter((id) => altUltOpen(save, id));
  save.runs++; save.ducksHeld += r.ducks; save.totalKills += r.kills; save.dragonKills += r.dragons || 0;
  if (r.mode === 'hell') {
    if (r.result === 'win') save.wins++;
    if (r.result === 'win' && save.wins === 1 && !ORDER.some((id) => id !== CH.id && (peekProfile(id).wins || 0) > 0)) out.unlocks.push('🔓 New heroes: Thrillhouse and BBear');
    save.bestLevel = Math.max(save.bestLevel, r.level - (r.result === 'win' ? 0 : 1));
    if (r.result === 'win' && r.heat >= save.maxHeat && save.maxHeat < HEAT.length - 1) { save.maxHeat = r.heat + 1; out.unlocks.push(`🌡️ Hell ${HEAT[save.maxHeat].name} unlocked`); }
  }
  if (r.mode === 'golden' && r.time > save.bestGolden) { save.bestGolden = Math.floor(r.time); out.unlocks.push('👹 New Golden Chase record!'); }
  if (r.mode === 'dragons' && r.result === 'win') save.gauntletWins++;
  if (r.mode === 'lanes' && r.result === 'win') { save.lanesWins = (save.lanesWins || 0) + 1; out.unlocks.push(`🛡️ Lane Siege won! (${save.lanesWins} win${save.lanesWins > 1 ? 's' : ''})`); }
  if (r.mode === 'clash' && r.result === 'win') { save.clashWins = (save.clashWins || 0) + 1; out.unlocks.push(`🏰 Rival base destroyed! (${save.clashWins} win${save.clashWins > 1 ? 's' : ''})`); }
  if (r.mode === 'arena') {
    const beat = r.level - 1 + (r.result === 'win' ? 1 : 0);
    if (beat > save.arenaBest) { save.arenaBest = beat; out.unlocks.push(`⚔️ New arena best: ${beat}/${r.levels} duels`); }
    if (r.result === 'win') { save.arenaWins++; out.scales += 20; out.unlocks.push('🏆 Arena Champion · +20'); }
  }
  // story mode: chapters pay the first time, the last one gives the story skin
  const sv = save.story = storyOf(save), S = STORY[CH.id];
  if (S && r.mode === 'hell') {
    const got = Math.min(6, r.result === 'win' ? 6 : r.level - 1);
    for (let n = sv.ch + 1; n <= got; n++) { out.scales += CH_REWARD(n); out.unlocks.push(`📖 Chapter ${n} done: ${S.chapters[n - 1].title} · ${CH.words.currency.icon} +${CH_REWARD(n)}`); }
    if (got >= 6 && sv.ch < 6) { save.skins[S.skin.id] = true; out.unlocks.push(`${S.skin.icon} Story skin unlocked: ${S.skin.name} (Armoury)`, `🏰 Legend: every other hero gets +5% damage and +10 HP`); }
    sv.ch = Math.max(sv.ch, got);
  }
  if (S && r.mode === 'dragons' && r.result === 'win' && !sv.epi) { sv.epi = true; out.scales += EPI_REWARD; out.unlocks.push(`📖 Epilogue done · ${CH.words.currency.icon} +${EPI_REWARD}`); }
  // mastery
  const before = masteryLevel(r.tree);
  const xp = Math.round(r.kills + r.ducks * 20 + (r.level - 1) * 150 + (r.dragons || 0) * 400 + (r.result === 'win' ? 600 : 0));
  save.mastery[r.tree] = (save.mastery[r.tree] || 0) + xp;
  out.mastery = { tree: r.tree, xp, before, after: masteryLevel(r.tree) };
  // scales
  // each hero's first run of the day pays half again (a reason to rotate heroes; the results screen says so)
  const day = new Date().toDateString(), firstToday = save.dayRun !== day; save.dayRun = day;
  const got = Math.round(r.scales * (1 + 0.25 * (r.heat || 0)) * (1 + 0.2 * up('scales')) * (1 + 0.3 * (save.prestige || 0)) * scaleMul() * (firstToday ? 1.5 : 1));
  out.scales += got; out.firstToday = firstToday;
  // each new mastery level pays out and names the perk it just switched on
  for (let l = before + 1; l <= out.mastery.after; l++) { const pay = 25 * l; out.scales += pay; out.unlocks.push(`🎓 ${TREES[r.tree] ? TREES[r.tree].name : 'Tree'} Mastery ${l}: ${MASTERY[r.tree][l - 1]} · ${CH.words.currency.icon} +${pay}`); }
  for (const d of DECREES) if (!save.decrees[d.id] && d.check(r, save)) { save.decrees[d.id] = true; out.decrees.push(d); out.scales += d.reward; }
  // Princess A's flower wishes (only for flowers already blooming)
  for (const f of FLOWERS) if (save.ducksDelivered >= f.at && !save.wishes[f.n] && f.wish.check(r, save)) { save.wishes[f.n] = true; out.wishes.push(f); out.scales += f.wish.reward; }
  if (r.mode === 'clash') settleClash(r, out);
  settleHoliday(r, out); settleBounty(r, CH, out); settleTrials(CH, out);
  out.why = [['picked up', r.scales], ['bonuses', got - r.scales], ['rewards', out.scales - got]].filter(([, n]) => n > 0);
  for (const id of heroWeapons()) if (!wasOpen.includes(id) && weaponOpen(save, id)) out.unlocks.push(`${WEAPONS[id].icon} New weapon unlocked: ${WEAPONS[id].name}!`);
  for (const id of heroAltUlts()) if (!ultWas.includes(id) && altUltOpen(save, id)) { save.ultAlt = id; out.unlocks.push(`${ALT_ULTS[id].icon} New ultimate unlocked: ${ALT_ULTS[id].name}! Swap it at the weapon pick`); } // a new hero ultimate goes on at once
  const pages = scanLore(); // new Grimoire pages (lore.js)
  if (pages.length) out.unlocks.push(pages.length > 1 ? `📖 ${pages.length} new Grimoire pages (the reading stand in the garden)` : `📖 New Grimoire page: ${pages[0].title}`);
  save.scales += out.scales;
  persist();
  return out;
}

// Legend: other heroes who finished their story.
export function legends() { return ORDER.filter((id) => id !== CH.id && storyDone(peekProfile(id))).length; }

// ── Codes. Every code is a toggle: typing it again undoes it. BIGHACK lives here (it needs the meta data);
// the rest are in save.js tryCode. ──
const BIG = ['prestige', 'prestigeWins', 'hoard', 'upgrades', 'mastery', 'maxHeat', 'weapons', 'gold', 'skins', 'unlocked', 'relics', 'wins', 'bestLevel', 'dragonKills', 'story', 'peak'];
export function enterCode(s) {
  if (String(s || '').trim().toUpperCase() !== 'BIGHACK') return tryCode(s);
  if (save.bighack) { // undo: put everything back the way it was
    Object.assign(save, JSON.parse(save.bigBak || '{}')); save.bighack = false; delete save.bigBak; persist(); return 'bighack-off';
  }
  save.bigBak = JSON.stringify(Object.fromEntries(BIG.map((k) => [k, save[k]])));
  save.bighack = true; save.prestige = MAX_PRESTIGE; save.hoard = MAX_HOARD; save.maxHeat = HEAT.length - 1;
  save.wins = Math.max(save.wins, 1); save.prestigeWins = save.wins; save.bestLevel = Math.max(save.bestLevel, 6); save.dragonKills = Math.max(save.dragonKills, 1);
  for (const u of heroUpgrades()) save.upgrades[u.id] = u.max;
  for (const k of treesOf(CH.id)) save.mastery[k] = MASTERY_XP[5];
  for (const id of Object.keys(WEAPONS)) { save.weapons[id] = true; save.gold[id] = true; }
  for (const [id, k] of Object.entries(SKINS)) if (!k.hero || k.hero === CH.id) save.skins[id] = true;
  if (STORY[CH.id]) save.skins[STORY[CH.id].skin.id] = true;
  for (const r of relicList(CH)) save.relics[r.id] = Math.max(1, save.relics[r.id] || 0);
  save.unlocked.dragons = true; save.story = { ch: 6, epi: true };
  persist(); return 'bighack';
}
