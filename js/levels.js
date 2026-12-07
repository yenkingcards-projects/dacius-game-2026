// Enemies, bosses and game modes. Each mode is a list of levels the Game plays in order.
// To add a level: push an object to a mode's `levels`. To add a mode: add it to MODES and a portal in hub.js.
//
// Level fields:
//   name, theme (0 Brimstone, 1 Bone, 2 Dragon's Maw), dur (s), quota (kills to clear; omit for boss levels),
//   hpm (enemy HP multiplier), spawns(t) -> [[enemyType, weight]], rate(t) -> spawns/sec,
//   brutes: [times], shadow: time of the dragon fly-by, boss: key of BOSSES, bossAt: time,
//   events: true to allow random in-run events, golden: true for the Golden Chase, scales: bonus on clear.
// Enemy field lunge: 1 = stops, telegraphs with a red wedge, then leaps (dash through it for a PERFECT).

export const ET = {
  imp: { hp: 10, spd: 44, dmg: 7, r: 5, xp: 1, spr: 'imp' },
  slime: { hp: 22, spd: 30, dmg: 9, r: 6, xp: 2, spr: 'slime' },
  bat: { hp: 7, spd: 70, dmg: 5, r: 5, xp: 1, spr: 'bat', fly: 7 },
  skel: { hp: 34, spd: 38, dmg: 11, r: 6, xp: 3, spr: 'skel', lunge: 1 },
  brute: { hp: 240, spd: 30, dmg: 20, r: 11, xp: 18, spr: 'brute', lunge: 1 },
  whelp: { hp: 48, spd: 52, dmg: 11, r: 8, xp: 4, spr: 'whelp', fly: 12, shoot: 3.4, scale: 0.06 },
  whelp_frost: { hp: 60, spd: 56, dmg: 12, r: 8, xp: 5, spr: 'whelp_frost', fly: 12, shoot: 2.6, scale: 0.07 },
  whelp_gold: { hp: 80, spd: 60, dmg: 14, r: 8, xp: 6, spr: 'whelp_gold', fly: 12, shoot: 3, scale: 0.08 },
};

// Dragon bosses. moves[phase] are added to the move pool once that phase is reached.
export const BOSSES = {
  scorch: { name: 'SCORCHMAW · DEVOURER OF DUCKS', short: 'SCORCHMAW', spr: 'dragon', minion: 'whelp', hp: 170000, dmg: 26, volley: 12, scales: 25, moves: { 1: ['breath', 'volley', 'swoop', 'summon'], 2: ['volley', 'breath'], 3: ['meteor', 'swoop', 'meteor'] } },
  frost: { name: 'FROSTFANG · THE CINDER-COLD', short: 'FROSTFANG', spr: 'dragon_frost', minion: 'whelp_frost', hp: 150000, dmg: 24, volley: 18, scales: 30, moves: { 1: ['volley', 'volley', 'breath', 'summon'], 2: ['volley', 'swoop'], 3: ['volley', 'meteor', 'summon'] } },
  aurum: { name: 'AURUM · THE GOLDEN WYRM', short: 'AURUM', spr: 'dragon_gold', minion: 'whelp_gold', hp: 240000, dmg: 30, volley: 14, scales: 45, moves: { 1: ['swoop', 'meteor', 'breath', 'summon'], 2: ['swoop', 'volley', 'meteor'], 3: ['meteor', 'swoop', 'breath'] } },
};

const HELL = [
  { dur: 270, quota: 500, name: 'Brimstone Flats', theme: 0, hpm: 1.2, events: true, scales: 1, spawns: (t) => [['imp', 6], ['bat', t > 30 ? 3 : 0], ['slime', t > 70 ? 3 : 0], ['skel', t > 130 ? 2 : 0], ['brute', t > 150 ? 0.4 : 0]], rate: (t) => 1.5 + t * 0.03, brutes: [150, 270] },
  { dur: 270, quota: 750, name: 'Bone Citadel', theme: 1, hpm: 3.4, events: true, scales: 2, spawns: (t) => [['skel', 5], ['imp', 3], ['bat', 3], ['slime', 2], ['brute', 0.5], ['whelp', t > 200 ? 1.5 : 0]], rate: (t) => 2.6 + t * 0.032, brutes: [100, 200, 280], shadow: 150 },
  { dur: 600, name: "Dragon's Maw", theme: 2, hpm: 7, boss: 'scorch', bossAt: 150, events: true, spawns: () => [['whelp', 3], ['skel', 4], ['imp', 3], ['bat', 3], ['brute', 0.7]], rate: (t) => 3 + Math.min(t, 300) * 0.018, brutes: [75] },
];
const DRAGONS = [
  { dur: 300, name: 'Gauntlet I · Scorchmaw', theme: 2, hpm: 3.6, boss: 'scorch', bossAt: 12, spawns: () => [['whelp', 4], ['imp', 3], ['bat', 2]], rate: () => 2.2 },
  { dur: 300, name: 'Gauntlet II · Frostfang', theme: 1, hpm: 5.2, boss: 'frost', bossAt: 12, spawns: () => [['whelp_frost', 4], ['skel', 3], ['bat', 2]], rate: () => 2.5 },
  { dur: 300, name: 'Gauntlet III · Aurum', theme: 2, hpm: 7, boss: 'aurum', bossAt: 12, spawns: () => [['whelp_gold', 4], ['whelp', 2], ['brute', 0.6]], rate: () => 2.8 },
];
const GOLDEN = [
  { dur: 1e9, name: 'Golden Chase', theme: 0, hpm: 1, golden: true, events: true, spawns: (t) => [['imp', 6], ['bat', t > 25 ? 3 : 0], ['slime', t > 50 ? 3 : 0], ['skel', t > 90 ? 3 : 0], ['whelp', t > 150 ? 1.2 : 0], ['brute', t > 120 ? 0.25 : 0]], rate: (t) => 1.6 + Math.min(t, 400) * 0.02 },
];

export const MODES = {
  hell: { name: 'Hell Run', icon: '🔥', levels: HELL },
  golden: { name: 'Golden Chase', icon: '👹', levels: GOLDEN },
  dragons: { name: 'Dragon Gauntlet', icon: '🐉', levels: DRAGONS, headStart: 7 },
};
