// Persistent progress (localStorage). Add a new field to DEF and it is picked up automatically.
const KEY = 'dacius-rage-2026';
const DEF = {
  ducksHeld: 0, ducksDelivered: 0, brother: false, runs: 0, wins: 0, bestLevel: 0, muted: false, autoAtk: true, seenIntro: false,
  scales: 0,            // 🐲 dragon scales: meta currency, mostly from Dragon's Maw
  upgrades: {},         // Royal Armoury ranks { id: rank }
  relics: {},           // easter eggs found { id: timesFound }
  treasures: {},        // hero treasures found { id: timesFound } (treasures.js)
  eggs: {},             // fan spots found (eggs.js) { id: 1 }
  mastery: {},          // skill-tree mastery XP { lead, wrath, fire }
  decrees: {},          // achievements earned { id: true }
  unlocked: {},         // { dragons: true } etc.
  maxHeat: 0,           // highest Hell Tier unlocked
  arenaBest: 0,         // most Boss Arena duels won in one run (0–4)
  arenaWins: 0,         // full Boss Arena clears
  bestGolden: 0,        // seconds survived in the Golden Chase
  deepBest: 0,          // deepest Endless Depths floor reached
  clashWins: 0,         // Base Clash wins
  clash: { gold: 150, own: {}, deck: [], base: {} }, // War Camp: gold, cards { id: { lv, n } }, the 8-card deck, base upgrades (warcamp.js)
  decks: [],            // pre-built run decks [{ cards: [], mods: [] }] ×3 (deck.js)
  deckOn: -1,           // deck in use, -1 = none
  lanesWins: 0,         // Lane Siege wins
  trials: {},           // Hero Trials passed { hell: true } (trials.js)
  geraldSeen: false,    // Dacius's rare Hell Run flashback (game.js maybeGerald)
  built: { hell: true }, // Hell Run is ready at the first visit; other garden portals are rebuilt (hub.js)
  portalsV: 0,          // 1 once older saves had their already-played portals marked built
  gauntletWins: 0, dragonKills: 0, totalKills: 0,
  weapons: {},          // weapons bought early in the Armoury { fists: true }
  pantry: { lettuce: 3, egg: 3, flour: 2, pepper: 2 }, // kitchen ingredients { id: count }
  wishes: {},           // flower wishes granted this garden { flowerName: true }
  gardenStars: 0,       // garden prestige: times the garden was replanted
  skins: {},            // Armoury skins owned { swamp: true }
  skin: 'default',      // skin being worn (shop.js SKINS)
  story: { ch: 0, epi: false }, // Story Mode: chapters finished (0–6) and the Gauntlet epilogue (story.js)
  seenCh: {},           // chapter openings already played { index: true }
  prestige: 0, prestigeWins: 0,          // ⭐ prestige count: Armoury, mastery and Hell Tiers reset; foes get tougher (meta.js)
  peak: { heat: 0, ups: 0, mastery: 0 }, // best ever before a prestige, so % complete never goes down
  hoard: 0,             // 🐲 Dragon Hoard stars: scales melted down for a permanent multiplier (meta.js)
  gold: {},             // golden weapons owned { minigun: true } (⭐1+, meta.js buyGold)
  ultAlt: '',           // hero ultimate swapped in for the weapon's own (weapons.js ALT_ULTS), '' = the weapon's
  lastWeapon: '',       // weapon picked last time at the portal (the picker starts on it)
  autoPick: false,      // auto-pick the best card at every level-up and chest
  dayRun: '',           // date of this hero's last run (meta.js settleRun: first run of the day pays ×1.5)
  bighack: false,       // BIGHACK code on (meta.js enterCode); bigBak / hackBak hold what to restore
};
// Every hero has their own profile (currency, garden, armoury, mastery). Dacius keeps the original key so old saves load.
const MKEY = KEY + ':meta';
const plain = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Always an object. A save that can't be read is copied to `<key>:bad` first, because the next write goes over it.
function read(k) {
  let raw = null;
  try { raw = localStorage.getItem(k); if (!raw) return {}; const v = JSON.parse(raw); if (plain(v)) return v; } catch (e) { /* kept below */ }
  try { if (raw && raw !== 'null') localStorage.setItem(`${k}:bad`, raw); } catch (e) { /* storage full or refused */ }
  return {};
}
// One damaged field must not lock the hero out: wrong kinds go back to the default, numbers are real and never below it
function mend(p) {
  for (const k in DEF) {
    const d = DEF[k], v = p[k];
    if (typeof d === 'number') { const n = v === null ? NaN : Number(v); p[k] = Number.isFinite(n) ? Math.max(d, n) : d; }
    else if (Array.isArray(d) ? !Array.isArray(v) : plain(d) ? !plain(v) : typeof v !== typeof d) p[k] = JSON.parse(JSON.stringify(d));
  }
  return p;
}
export const profileKey = (id) => (id === 'dacius' ? KEY : `${KEY}:${id}`);
export const meta = Object.assign({ hero: 'dacius' }, read(MKEY));
// meta.lore = { got: { pageId: 1 }, seen: { pageId: 1 } }: Grimoire pages found and read, shared by all heroes (grimoire.js)
export const save = {};
export function peekProfile(id) { return read(profileKey(id)); }
function fill(p) {
  for (const k of Object.keys(save)) delete save[k];
  mend(Object.assign(save, JSON.parse(JSON.stringify(DEF)), p));
}
export function loadProfile(id) {
  fill(read(profileKey(id)));
  meta.hero = id; try { localStorage.setItem(MKEY, JSON.stringify(meta)); } catch (e) { /* private mode */ }
}
loadProfile(meta.hero);
export function persistMeta() { try { localStorage.setItem(MKEY, JSON.stringify(meta)); } catch (e) { /* private mode */ } }
export function persist() { try { localStorage.setItem(profileKey(meta.hero), JSON.stringify(save)); } catch (e) { /* private mode */ } }
// The game open in two tabs: take in what the other one saved, or this tab's next write would undo it
export function fromOtherTab(e) { // main.js, on 'storage'
  if (!e.newValue) return;
  if (e.key === profileKey(meta.hero)) fill(read(e.key));
  if (e.key === MKEY) Object.assign(meta, read(MKEY), { hero: meta.hero });
}

// Holiday portals are account-wide, just like seasonal rewards. Record entry at run start,
// not on victory; even leaving the first regular run early is enough.
export function markPortalEntered() {
  if (!meta.enteredPortal) { meta.enteredPortal = true; persistMeta(); }
}
export function hasEnteredPortal(heroIds) {
  if (meta.enteredPortal) return true;
  // Grandfather existing saves across all heroes, including a previously started story
  // with no completed run. Never infer entry from a merely rebuilt arch or a cheat unlock.
  const used = heroIds.some(id => {
    const p = id === meta.hero ? save : peekProfile(id);
    return p.runs > 0 || p.seenRunTip === true || Object.values(p.seenCh || {}).some(Boolean);
  });
  if (used) markPortalEntered();
  return used;
}

export const HERO_CODES = { JOE: 'thrillhouse', BRANDON: 'bbear' }; // code -> the hero it opens (meta.heroes)
let ingredientIds = [];
export function setIngredientIds(ids) { ingredientIds = ids; } // kitchen.js fills this in (avoids an import cycle)
export function tryCode(s) {
  const c = String(s || '').trim().toUpperCase();
  if (c === 'BROTHER') { save.brother = !save.brother; persist(); return save.brother ? 'brother' : 'off'; } // typing it again turns it off
  if (c === 'HACKING') { // 9999 of every resource for the current hero; typing it again puts the old amounts back
    if (save.hackBak) { Object.assign(save, JSON.parse(save.hackBak)); delete save.hackBak; persist(); return 'hacking-off'; }
    save.hackBak = JSON.stringify({ scales: save.scales, ducksHeld: save.ducksHeld, pantry: save.pantry });
    save.scales = 9999; save.ducksHeld = 9999; save.pantry = { ...save.pantry };
    for (const id of Object.keys(save.pantry).concat(ingredientIds)) save.pantry[id] = 9999;
    persist(); return 'hacking';
  }
  const hero = HERO_CODES[c];
  if (hero) { // opens a hidden hero for every profile, and keeps them open (typing it again changes nothing)
    const had = meta.heroes && meta.heroes[hero]; meta.heroes = { ...meta.heroes, [hero]: true }; persistMeta(); return had ? `${hero}-again` : hero;
  }
  if (c === 'SIBLINGRIVALRY') { save.brother = false; persist(); return 'off'; }
  if (c === 'SCALES' && new URLSearchParams(location.search).has('debug')) { // +100, again −100
    save.scalesCode = !save.scalesCode; save.scales = Math.max(0, save.scales + (save.scalesCode ? 100 : -100)); persist(); return save.scalesCode ? 'scales' : 'scales-off';
  }
  return null;
}
