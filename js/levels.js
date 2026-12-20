// Enemies, bosses and game modes. Each mode is a list of levels the Game plays in order.
// To add a level: push an object to a mode's `levels`. To add a mode: add it to MODES and a portal in hub.js.
//
// Level fields:
//   name, theme (0 Brimstone, 1 Bone, 2 Dragon's Maw, 3–5 the swamps), dur (s), quota (kills to clear; omit for boss levels),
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
  xelf: { hp: 14, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'xelf' },             // the Christmas Lair (lair.js): naughty elf,
  xginger: { hp: 30, spd: 36, dmg: 11, r: 6, xp: 3, spr: 'xginger', lunge: 1 }, // gingerbread man,
  xsnow: { hp: 42, spd: 24, dmg: 10, r: 7, xp: 4, spr: 'xsnow', shoot: 3.2 },  // snowman that throws,
  xbear: { hp: 240, spd: 30, dmg: 19, r: 11, xp: 18, spr: 'xbear', lunge: 1 },  // and a giant toy bear
  // the other events' lairs (partylairs.js): a small one, one that leaps, a flier that shoots, a giant
  vike: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'vike' }, vcake: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'vcake', lunge: 1 }, vraven: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'vraven', fly: 12, shoot: 3.6 }, vtroll: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'vtroll', lunge: 1 },
  lvbug: { hp: 13, spd: 54, dmg: 8, r: 5, xp: 1.5, spr: 'lvbug' }, lvrose: { hp: 31, spd: 36, dmg: 11, r: 6, xp: 3, spr: 'lvrose', lunge: 1 }, lvcherub: { hp: 26, spd: 46, dmg: 9, r: 6, xp: 3.5, spr: 'lvcherub', fly: 11, shoot: 3.4 }, lvthorn: { hp: 260, spd: 27, dmg: 19, r: 11, xp: 18, spr: 'lvthorn', lunge: 1 },
  irlep: { hp: 13, spd: 56, dmg: 8, r: 5, xp: 1.5, spr: 'irlep' }, irmallow: { hp: 32, spd: 36, dmg: 11, r: 6, xp: 3, spr: 'irmallow', lunge: 1 }, ircoin: { hp: 25, spd: 50, dmg: 9, r: 6, xp: 3.5, spr: 'ircoin', fly: 11, shoot: 3.4 }, irstone: { hp: 280, spd: 25, dmg: 20, r: 11, xp: 18, spr: 'irstone', lunge: 1 },
  fgnome: { hp: 14, spd: 51, dmg: 8, r: 5, xp: 1.5, spr: 'fgnome' }, fshroom: { hp: 40, spd: 25, dmg: 10, r: 7, xp: 4, spr: 'fshroom', shoot: 3.2 }, fbook: { hp: 25, spd: 50, dmg: 9, r: 6, xp: 3.5, spr: 'fbook', fly: 12, shoot: 4 }, ftroll: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'ftroll', lunge: 1 },
  hhench: { hp: 16, spd: 53, dmg: 9, r: 5, xp: 1.5, spr: 'hhench' }, hgoat: { hp: 33, spd: 44, dmg: 12, r: 7, xp: 3, spr: 'hgoat', lunge: 1 }, hletter: { hp: 26, spd: 52, dmg: 10, r: 6, xp: 3.5, spr: 'hletter', fly: 12, shoot: 3.2 }, hogre: { hp: 280, spd: 30, dmg: 21, r: 11, xp: 18, spr: 'hogre', lunge: 1 },
  gburger: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'gburger' }, gdog: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'gdog', lunge: 1 }, gwasp: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'gwasp', fly: 12, shoot: 3.6 }, ggrill: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'ggrill', lunge: 1 },
  sfuse: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'sfuse' }, spop: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'spop', lunge: 1 }, sspark: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'sspark', fly: 12, shoot: 3.6 }, scannon: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'scannon', lunge: 1 },
  mclown: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'mclown' }, mduck: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'mduck', lunge: 1 }, mballoon: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'mballoon', fly: 12, shoot: 3.6 }, mbear: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'mbear', lunge: 1 },
  rpencil: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'rpencil' }, rfrog: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'rfrog', lunge: 1 }, rplane: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'rplane', fly: 12, shoot: 3.6 }, rlocker: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'rlocker', lunge: 1 },
  oskel: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'oskel' }, opump: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'opump', lunge: 1 }, obat: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'obat', fly: 12, shoot: 3.6 }, ofrank: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'ofrank', lunge: 1 },
  ncorn: { hp: 15, spd: 50, dmg: 8, r: 5, xp: 1.5, spr: 'ncorn' }, nturkey: { hp: 30, spd: 37, dmg: 11, r: 6, xp: 3, spr: 'nturkey', lunge: 1 }, ncrow: { hp: 24, spd: 52, dmg: 9, r: 6, xp: 3.5, spr: 'ncrow', fly: 12, shoot: 3.6 }, nscare: { hp: 250, spd: 29, dmg: 19, r: 11, xp: 18, spr: 'nscare', lunge: 1 },
  whelp: { hp: 48, spd: 52, dmg: 11, r: 8, xp: 4, spr: 'whelp', fly: 12, shoot: 3.4, scale: 0.06 },
  whelp_frost: { hp: 60, spd: 56, dmg: 12, r: 8, xp: 5, spr: 'whelp_frost', fly: 12, shoot: 2.6, scale: 0.07 },
  whelp_gold: { hp: 80, spd: 60, dmg: 14, r: 8, xp: 6, spr: 'whelp_gold', fly: 12, shoot: 3, scale: 0.08 },
};

// Enemy variants: tougher versions of normal spawns, each with its own tint and health-bar colour.
// sc size, hp/dmg/spd/xp multipliers, poise (knockback taken, 1 = normal), w = spawn weight, no = enemy types it never applies to.
// Chance per spawn starts at 10% and grows 4% per level and 3% per Hell Tier (see Game.rollVariant).
export const VARIANTS = {
  big: { name: 'Big', sc: 1.3, hp: 2.5, dmg: 1.3, spd: 0.95, xp: 3, poise: 0.8, tint: '#ff4a2a', a: 0.25, bar: '#3a9aff', w: 5 },
  swift: { name: 'Swift', sc: 0.85, hp: 0.8, dmg: 1, spd: 1.5, xp: 1.5, poise: 1, tint: '#5aff7a', a: 0.3, bar: '#5aff7a', w: 3 },
  armored: { name: 'Armoured', sc: 1.15, hp: 3.5, dmg: 1.15, spd: 0.85, xp: 4, poise: 0.35, tint: '#a8b0c8', a: 0.45, bar: '#e8e8f0', w: 2 },
  huge: { name: 'Huge', sc: 1.7, hp: 6, dmg: 1.7, spd: 0.75, xp: 8, poise: 0.3, tint: '#9a3aff', a: 0.3, bar: '#c05aff', w: 1, no: ['brute'] },
};

// Bosses. moves[phase] are added to the move pool once that phase is reached.
// Moves: breath, volley, swoop, summon, meteor, spit (aimed fans), roots (a line of bursting roots toward you).
// Optional: fly (hover height, default 24), mouth (px above feet the shots come from, default 52), mud (colour of its meteors/roots).
export const BOSSES = {
  scorch: { name: 'SCORCHMAW · DEVOURER OF DUCKS', short: 'SCORCHMAW', spr: 'dragon', minion: 'whelp', hp: 170000, dmg: 26, volley: 12, scales: 25, moves: { 1: ['breath', 'volley', 'swoop', 'summon'], 2: ['volley', 'breath'], 3: ['meteor', 'swoop', 'meteor'] } },
  frost: { name: 'FROSTFANG · THE CINDER-COLD', short: 'FROSTFANG', spr: 'dragon_frost', minion: 'whelp_frost', hp: 150000, dmg: 24, volley: 18, scales: 30, moves: { 1: ['volley', 'volley', 'breath', 'summon'], 2: ['volley', 'swoop'], 3: ['volley', 'meteor', 'summon'] } },
  aurum: { name: 'AURUM · THE GOLDEN WYRM', short: 'AURUM', spr: 'dragon_gold', minion: 'whelp_gold', hp: 240000, dmg: 30, volley: 14, scales: 45, moves: { 1: ['swoop', 'meteor', 'breath', 'summon'], 2: ['swoop', 'volley', 'meteor'], 3: ['meteor', 'swoop', 'breath'] } },
  // the six swamp bosses of the Hell Run, one per level
  mossback: { name: 'MOSSBACK · THE MIRE TURTLE', short: 'MOSSBACK', spr: 'boss_mossback', minion: 'slime', hp: 11000, dmg: 18, volley: 8, scales: 4, fly: 2, mouth: 30, mud: '#6a8a2a', moves: { 1: ['swoop', 'spit', 'summon'], 2: ['roots', 'swoop'], 3: ['volley', 'swoop'] } },
  gnarlroot: { name: 'GRANNY GNARLROOT · THE GRUMPY CYPRESS', short: 'GNARLROOT', spr: 'boss_gnarlroot', minion: 'imp', hp: 25000, dmg: 21, volley: 10, scales: 6, fly: 0, mouth: 40, mud: '#7a5a2a', moves: { 1: ['roots', 'roots', 'summon'], 2: ['volley', 'roots'], 3: ['meteor', 'roots', 'volley'] } },
  hiss: { name: 'QUEEN HISS · THE REED COBRA', short: 'QUEEN HISS', spr: 'boss_hiss', minion: 'bat', hp: 48000, dmg: 24, volley: 12, scales: 8, fly: 0, mouth: 72, mud: '#8ad03a', moves: { 1: ['spit', 'breath', 'swoop'], 2: ['spit', 'summon'], 3: ['breath', 'spit', 'volley'] } },
  chomp: { name: 'KING CHOMP · LORD OF THE GATORS', short: 'KING CHOMP', spr: 'boss_chomp', minion: 'slime', hp: 84000, dmg: 28, volley: 12, scales: 12, fly: 2, mouth: 34, mud: '#4a7a3a', moves: { 1: ['swoop', 'swoop', 'summon', 'spit'], 2: ['roots', 'swoop'], 3: ['swoop', 'volley', 'swoop'] } },
  croak: { name: 'CROAKZILLA · THE TOAD THAT ATE A SHED', short: 'CROAKZILLA', spr: 'boss_croak', minion: 'imp', hp: 140000, dmg: 31, volley: 16, scales: 16, fly: 2, mouth: 40, mud: '#9a8a3a', moves: { 1: ['meteor', 'spit', 'summon'], 2: ['volley', 'meteor'], 3: ['meteor', 'roots', 'volley'] } },
  muckmaw: { name: 'MUCKMAW · THE THREE-HEADED BOG HYDRA', short: 'MUCKMAW', spr: 'boss_muckmaw', minion: 'skel', hp: 240000, dmg: 36, volley: 18, scales: 30, fly: 0, mouth: 70, mud: '#5a5a22', moves: { 1: ['spit', 'roots', 'breath', 'summon'], 2: ['volley', 'swoop', 'spit'], 3: ['meteor', 'roots', 'breath', 'volley'] } },
};

// Six levels. Each one ends when its swamp boss is slain (dur is when the boss enrages).
const HELL = [
  { dur: 330, name: 'Soggy Bottom', theme: 0, hpm: 1.4, boss: 'mossback', bossAt: 100, events: true, scales: 1, spawns: (t) => [['imp', 6], ['bat', t > 30 ? 3 : 0], ['slime', t > 60 ? 3 : 0], ['skel', t > 90 ? 1.5 : 0]], rate: (t) => 1.8 + t * 0.035, brutes: [70] },
  { dur: 330, name: 'Cypress Crypt', theme: 1, hpm: 2.5, boss: 'gnarlroot', bossAt: 110, events: true, scales: 1, spawns: (t) => [['imp', 5], ['skel', 3], ['bat', 3], ['slime', 2], ['brute', t > 60 ? 0.3 : 0]], rate: (t) => 2.4 + t * 0.035, brutes: [60, 140] },
  { dur: 360, name: 'The Reed Maze', theme: 2, hpm: 4, boss: 'hiss', bossAt: 120, events: true, scales: 2, spawns: (t) => [['skel', 5], ['imp', 3], ['bat', 3], ['slime', 2], ['brute', 0.4], ['whelp', t > 80 ? 1 : 0]], rate: (t) => 2.8 + t * 0.038, brutes: [60, 140], shadow: 60 },
  { dur: 360, name: 'Gator Gulch', theme: 3, hpm: 5.8, boss: 'chomp', bossAt: 120, events: true, scales: 2, spawns: () => [['slime', 5], ['skel', 4], ['imp', 3], ['bat', 3], ['brute', 0.5], ['whelp', 1]], rate: (t) => 3.1 + t * 0.04, brutes: [50, 110, 170] },
  { dur: 390, name: 'Toadstool Bog', theme: 4, hpm: 8, boss: 'croak', bossAt: 130, events: true, scales: 3, spawns: () => [['imp', 4], ['slime', 4], ['skel', 4], ['bat', 3], ['brute', 0.6], ['whelp', 1.5]], rate: (t) => 3.4 + t * 0.042, brutes: [50, 110, 170] },
  { dur: 600, name: 'The Mire Heart', theme: 5, hpm: 10.5, boss: 'muckmaw', bossAt: 150, events: true, spawns: () => [['whelp', 3], ['skel', 4], ['imp', 3], ['bat', 3], ['slime', 2], ['brute', 0.7]], rate: (t) => 3.8 + Math.min(t, 300) * 0.022, brutes: [45, 100, 160, 220] },
];
const DRAGONS = [
  { dur: 300, name: 'Gauntlet I · Scorchmaw', theme: 2, hpm: 3.6, boss: 'scorch', bossAt: 12, spawns: () => [['whelp', 4], ['imp', 3], ['bat', 2]], rate: () => 2.2 },
  { dur: 300, name: 'Gauntlet II · Frostfang', theme: 1, hpm: 5.2, boss: 'frost', bossAt: 12, spawns: () => [['whelp_frost', 4], ['skel', 3], ['bat', 2]], rate: () => 2.5 },
  { dur: 300, name: 'Gauntlet III · Aurum', theme: 2, hpm: 7, boss: 'aurum', bossAt: 12, spawns: () => [['whelp_gold', 4], ['whelp', 2], ['brute', 0.6]], rate: () => 2.8 },
];
const GOLDEN = [
  { dur: 1e9, name: 'Golden Chase', theme: 0, hpm: 1, golden: true, events: true, spawns: (t) => [['imp', 6], ['bat', t > 25 ? 3 : 0], ['slime', t > 50 ? 3 : 0], ['skel', t > 90 ? 3 : 0], ['whelp', t > 150 ? 1.2 : 0], ['brute', t > 120 ? 0.25 : 0]], rate: (t) => 1.6 + Math.min(t, 400) * 0.02 },
];

// Endless Depths: tiers of five floors. Floors 1–4 of a tier are kill quotas, floor 5 is a boss.
// Every tier is tougher and adds new foes; bosses come weakest first, then loop round stronger (bossMul).
const DEPTH_BOSSES = ['mossback', 'gnarlroot', 'hiss', 'chomp', 'scorch', 'croak', 'frost', 'muckmaw', 'aurum'];
export const TIERS = ['The Shallows', 'The Catacombs', 'The Embers', 'The Deep Bog', 'The Abyss', 'The Void', 'The Beyond'];
export const tierName = (k) => TIERS[Math.min(k, TIERS.length - 1)] + (k >= TIERS.length - 1 ? ` ${k - TIERS.length + 2}` : '');
const ENDLESS = Array.from({ length: 60 }, (_, i) => {
  const tier = (i / 5) | 0, f = i % 5;
  const L = { name: `Floor ${i + 1}`, theme: tier % 6, hpm: 1.3 * 1.42 ** tier * (1 + f * 0.07), events: true, deep: { tier, f },
    spawns: (t) => [['imp', 6], ['bat', 3], ['slime', tier || t > 30 ? 3 : 0], ['skel', tier ? 3 : 1], ['brute', tier >= 2 ? 0.3 + tier * 0.08 : 0], ['whelp', tier >= 3 ? 1 : 0], ['whelp_frost', tier >= 5 ? 1 : 0], ['whelp_gold', tier >= 7 ? 1 : 0]],
    rate: (t) => 2 + tier * 0.45 + Math.min(t, 200) * 0.03, brutes: tier >= 1 ? [40] : [] };
  return f === 4 ? { ...L, dur: 300, boss: DEPTH_BOSSES[tier % 9], bossAt: 6, bossMul: 1 + 0.6 * ((tier / 9) | 0), scales: 2 } : { ...L, dur: 150, quota: 40 + tier * 12 + f * 6 };
});

// Boss Arena: four 1v1 duels (bosses, moves and mechanics live in arena.js). arena = key of ARENA, look = arena colours.
const DUELS = [
  { dur: 1e9, name: 'The Tin Can Tourney', theme: 1, arena: 'knight', spawns: () => [], rate: () => 0, look: { floor: ['#4a4a5a', '#54546a', '#3a3a48'], brick: ['#8a8aa0', '#5a5a70', '#2a2a38'], rock: ['#5a5a70', '#34344a', '#1a1a26'], bg: '#0c0c14', ring: '#c8d0e066' } },
  { dur: 1e9, name: 'The Backyard Pit', theme: 0, arena: 'grill', spawns: () => [], rate: () => 0, look: { floor: ['#5a3a2a', '#644232', '#4a2e20'], brick: ['#a04a2a', '#6a2a18', '#2a0e08'], rock: ['#6a3a24', '#3a1e12', '#1a0a06'], bg: '#140604', ring: '#ff8a2a55' } },
  { dur: 1e9, name: 'The Feedback Stage', theme: 2, arena: 'amp', spawns: () => [], rate: () => 0, look: { floor: ['#2a1a3a', '#342244', '#22142e'], brick: ['#5a3a7a', '#3a2450', '#1a0e26'], rock: ['#3a2450', '#22143a', '#0e0618'], bg: '#08040e', ring: '#c08aff66' } },
  { dur: 1e9, name: 'The Midnight Café', theme: 1, arena: 'wraith', spawns: () => [], rate: () => 0, look: { floor: ['#3a2a20', '#44322a', '#2e2018'], brick: ['#6a4a3a', '#44302a', '#1e140e'], rock: ['#44302a', '#2a1c16', '#120a08'], bg: '#0a0604', ring: '#ffcf8a55' } },
];

// Each Boss Arena run is five duels: the knight, a guest, the golem OR the amp, another guest, the wraith.
// Guests are campaign bosses brought into the ring, sized to where they stand in the run, so no two runs match.
const GUESTS = ['mossback', 'gnarlroot', 'hiss', 'chomp', 'croak', 'muckmaw', 'scorch', 'frost', 'aurum'];
const GUEST_HP = [0, 11000, 0, 19000, 0];
export function arenaRun() {
  const [kn, gr, amp, wr] = DUELS, bag = GUESTS.slice(), guest = (i) => {
    const k = bag.splice((Math.random() * bag.length) | 0, 1)[0], b = BOSSES[k], from = DUELS[(Math.random() * 4) | 0];
    return { dur: 1e9, name: `Guest Duel · ${b.short.split(' ').map((w) => w[0] + w.slice(1).toLowerCase()).join(' ')}`, theme: from.theme, duel: true, boss: k, bossAt: 1.2,
      bossMul: GUEST_HP[i] / b.hp, scales: 3, look: from.look, spawns: () => [['imp', 1]], rate: () => 0 };
  };
  return [kn, guest(1), Math.random() < 0.5 ? gr : amp, guest(3), wr];
}

// cap: cards you can earn by levelling in that mode (the 4/36 counter). Past it a level-up is an instant heal.
export const MODES = {
  hell: { name: 'Hell Run', icon: '🔥', cap: 36, levels: HELL },
  golden: { name: 'Golden Chase', icon: '👹', cap: 24, levels: GOLDEN },
  dragons: { name: 'Dragon Gauntlet', icon: '🐉', cap: 20, levels: DRAGONS, headStart: 7 },
  arena: { name: 'Boss Arena', icon: '⚔️', cap: 18, levels: DUELS, headStart: 8 },
  endless: { name: 'Endless Depths', icon: '♾️', cap: 50, levels: ENDLESS },
  lanes: { name: 'Lane Siege', icon: '🛡️', levels: [{ name: 'Lane Siege', lanes: true, theme: 0, dur: 1e9, hpm: 1.2,
    look: { floor: ['#4a5a3a', '#526442', '#3e4a2e'], brick: ['#7a6a5a', '#4a3a2a', '#2a2018'], rock: ['#3a4a3a', '#2a3a2a', '#101a10'], bg: '#081008' },
    spawns: () => [['imp', 1]], rate: () => 0 }] },
  clash: { name: 'Base Clash', icon: '🏰', cap: 20, headStart: 5, levels: [{ name: 'Base Clash', clash: true, theme: 0, dur: 1e9, hpm: 1.2,
    look: { floor: ['#3a5a3a', '#426442', '#2e4a2e'], brick: ['#8a7a6a', '#5a4a3a', '#2a2018'], rock: ['#5a6a5a', '#3a4a3a', '#1a261a'], bg: '#0a140a' },
    spawns: () => [['imp', 1]], rate: () => 0 }] },
};
