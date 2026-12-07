// Persistent progress (localStorage). Add a new field to DEF and it is picked up automatically.
const KEY = 'dacius-rage-2026';
const DEF = {
  ducksHeld: 0, ducksDelivered: 0, brother: false, runs: 0, wins: 0, bestLevel: 0, muted: false, seenIntro: false,
  scales: 0,            // 🐲 dragon scales: meta currency, mostly from Dragon's Maw
  upgrades: {},         // Royal Armoury ranks { id: rank }
  relics: {},           // easter eggs found { id: timesFound }
  mastery: {},          // skill-tree mastery XP { lead, wrath, fire }
  decrees: {},          // achievements earned { id: true }
  unlocked: {},         // { dragons: true } etc.
  maxHeat: 0,           // highest Hell Tier unlocked
  bestGolden: 0,        // seconds survived in the Golden Chase
  gauntletWins: 0, dragonKills: 0, totalKills: 0,
  weapons: {},          // weapons bought early in the Armoury { fists: true }
  pantry: { lettuce: 3, egg: 3, flour: 2, pepper: 2 }, // kitchen ingredients { id: count }
  wishes: {},           // flower wishes granted this garden { flowerName: true }
  gardenStars: 0,       // garden prestige: times the garden was replanted
};
let loaded = {};
try { loaded = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { loaded = {}; }
export const save = Object.assign(JSON.parse(JSON.stringify(DEF)), loaded);
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

export function tryCode(s) {
  const c = String(s || '').trim().toUpperCase();
  if (c === 'BROTHER') { save.brother = true; persist(); return 'brother'; }
  if (c === 'SIBLINGRIVALRY') { save.brother = false; persist(); return 'off'; }
  if (c === 'SCALES' && new URLSearchParams(location.search).has('debug')) { save.scales += 100; persist(); return 'scales'; }
  return null;
}
