// Main weapons. Picked at the portal after the skill tree. Each has an auto attack, a special (I)
// and an ultimate (P) that charges from kills. Each hero lists which weapons they can use (characters.js).
// Fields: name, icon, desc, color, base(p) stat changes, unlock: { desc, cost, auto(save) },
//   kind: gun | fists | hammer | saber  (the auto attack in game.js)
//   draw: gun | gun2 | fists | scissors | hammer | saber | toss | bow | staff  (how it's held, drawPlayer)
//   gun: { len, body, band } colours for drawn guns. pellets: bullets per shot. bullet: { look: line|card|book|ball|spark, col, bounce, sp (speed), arrow (tip), home (curves to your target) }
//   fists/scissors: rate, cone, dmg. saber: blade colour, red: upgrades to a red blade at hero level 12
//   spec { name, icon, cd, desc, shout (stun only), kind: stomp|uppercut|leap|noscope|trick|nova|beam|grenade|stun|spin }
//   ult  { name, icon, desc, kind: rain|fury|quake|missiles|freeze|dance|stall|bounce|storm, drop: sprite for rain }
//   zap: hits can arc lightning to nearby foes. reach: saber reach multiplier (big blades). len: drawn blade length
//   shop: { cost } = traded for currency at the Trading Post (hub). Any hero can use a shop weapon once it's owned.
//   power: true = a superhero power (own Trading Post section). draw 'palm' = energy from both hands.
//   Skill-shot specials: spec.kind 'shot' with fx (laser|frost|goo|shield|gravity|mallet), sp (speed), range, r (hit radius),
//   dmg (× base damage), bounce. They travel, so they have to be aimed; landing one refunds cooldown (skillShot in game.js).
import { CH, CHARACTERS } from './characters.js';
import { ownsHoliday, gearLine } from './holidays.js';
import { PARTY_WEAPONS } from './partyweapons.js';

export const WEAPONS = {
  minigun: {
    name: 'Gerald the Minigun', gerald: true, icon: '🔫', color: '#ffb02e', kind: 'gun', draw: 'gun',
    desc: 'Long range. Aims itself. Every bullet card makes it scarier.',
    base: () => {},
    spec: { name: 'Tantrum Stomp', icon: '💢', cd: 5, kind: 'stomp', desc: 'Stomp so hard the ground pops: demons nearby get knocked back and dizzy, and your rage meter fills up' },
    ult: { name: 'Duck Airstrike', icon: '🦆', kind: 'rain', desc: 'Explosive rubber ducks rain on every demon nearby' },
  },
  fists: {
    name: 'Gatling Gauntlets', icon: '🥊', color: '#ff4a4a', kind: 'fists', draw: 'fists', rate: 1.7, cone: 0.9, dmg: 1.15,
    desc: 'Melee. Rapid-fire punches hit everything in front of you. Tougher armour. Bullet cards = more punch damage.',
    base: (p) => { p.maxHp += 25; p.hp += 25; p.armor += 1; p.speed *= 1.06; },
    spec: { name: 'Rocket Uppercut', icon: '🚀', cd: 5, kind: 'uppercut', desc: 'Rocket forward and uppercut a crowd into orbit' },
    ult: { name: 'Thousand Fist Fury', icon: '👊', kind: 'fury', desc: '3 seconds of untouchable punching frenzy' },
    unlock: { desc: 'Clear level 1 of a Hell Run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  hammer: {
    name: 'Hellhammer', icon: '🔨', color: '#c08aff', kind: 'hammer', draw: 'hammer',
    desc: 'Melee AoE. Slow, huge smashes that flatten whole crowds. Heaviest armour. Area cards make it bigger.',
    base: (p) => { p.maxHp += 40; p.hp += 40; p.armor += 2; p.speed *= 0.95; },
    spec: { name: 'Leap Slam', icon: '🌋', cd: 7, kind: 'leap', desc: 'Leap at the demons and crater the ground' },
    ult: { name: 'Earthquake', icon: '🌍', kind: 'quake', desc: 'Six rolling shockwaves knock everything flying' },
    unlock: { desc: 'Slay any dragon', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
  duckgun: {
    name: 'Duck Launcher', icon: '🦆', color: '#ffe14a', kind: 'gun', draw: 'gun', gun: { len: 1.0, body: '#e8c020', band: '#ff8a2a' }, bullet: { look: 'duck', sp: 230, boom: 40 },
    desc: 'Lobs rubber ducks that pop on the first demon they hit and splash everything around it.',
    base: (p) => { p.fireRate *= 0.45; p.baseDmg *= 1.7; p.range *= 0.9; },
    spec: { name: 'Giant Rubber Duck', icon: '🛁', cd: 9, kind: 'decoy', desc: 'Drop a giant rubber duck. Demons nearby chase it instead of you, then it pops.' },
    ult: { name: 'Duck Airstrike', icon: '🦆', kind: 'rain', desc: 'Explosive rubber ducks rain on every demon nearby' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  // ── Twobeard ──
  clapcannon: {
    name: 'Clap Cannon', icon: '🙌', color: '#5a9aff', kind: 'gun', draw: 'gun', gun: { len: 0.85, body: '#1e3a7a', band: '#7ab0ff' }, bullet: { col: '#9ad0ff', w: 3 },
    desc: 'Fires rolled-up claps. Slower than Gerald, but every shot punches through two swamp beasts.',
    base: (p) => { p.fireRate *= 0.75; p.baseDmg *= 1.35; p.pierce += 1; },
    spec: { name: 'Thunder Clap', icon: '👏', cd: 6, kind: 'stun', shout: '👏 CLAP!', desc: 'One giant clap: everything nearby is stunned for 2.5s' },
    ult: { name: 'Standing Ovation', icon: '🌩️', kind: 'storm', desc: 'The crowd goes wild: lightning strikes everything nearby' },
  },
  knuckles: {
    name: 'Double Knuckles', icon: '🤜', color: '#3a7aff', kind: 'fists', draw: 'fists', rate: 2.1, cone: 0.8, dmg: 0.95,
    desc: 'Melee. The fastest punches in the game, one for each beard. Quick on your feet.',
    base: (p) => { p.maxHp += 15; p.hp += 15; p.armor += 1; p.speed *= 1.08; },
    spec: { name: 'Clap Dash', icon: '💨', cd: 4, kind: 'uppercut', desc: 'Dash through a crowd and clap them into the air' },
    ult: { name: 'Encore', icon: '👊', kind: 'fury', desc: '3 seconds of untouchable double punches' },
    unlock: { desc: 'Clear level 1 of a run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  trimmer: {
    name: 'Beard Trimmer', icon: '⚡', color: '#7ac8ff', kind: 'saber', draw: 'saber', blade: '#7ac8ff', steel: true, zap: true,
    desc: 'A giant electric razor blade. Wide buzzing swings, and hits arc to the next beast.',
    base: (p) => { p.maxHp += 20; p.hp += 20; p.armor += 1; },
    spec: { name: 'Close Shave', icon: '🌪️', cd: 5, kind: 'spin', desc: 'A full-circle buzz cut' },
    ult: { name: 'Thunderstruck', icon: '⛈️', kind: 'storm', desc: 'Lightning strikes every beast nearby' },
    unlock: { desc: 'Defeat any boss', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
  bearderang: {
    name: 'Bearderang', icon: '🪃', color: '#c8a05a', kind: 'gun', draw: 'toss', bullet: { look: 'rang', sp: 260, rang: true },
    desc: 'A boomerang that flies out and comes back to you, cutting through every beast both ways.',
    base: (p) => { p.fireRate *= 0.6; p.baseDmg *= 1.25; p.range *= 0.75; },
    spec: { name: 'Beard Tornado', icon: '🌪️', cd: 8, kind: 'vortex', desc: 'Spin up a tornado that pulls beasts together, then blows them apart.' },
    ult: { name: 'Standing Ovation', icon: '🌩️', kind: 'storm', desc: 'The crowd goes wild: lightning strikes everything nearby' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  // ── Wheresscuba ──
  mp5k: {
    name: 'MP5K', icon: '🔫', color: '#9a9aa8', kind: 'gun', draw: 'gun', gun: { len: 0.8, body: '#26262c', band: '#9a9aa8' }, bullet: { col: '#e8e8ff' },
    desc: 'Compact SMG. Shreds up close, crits often. Short range, tiny bullets, huge fire rate.',
    base: (p) => { p.fireRate *= 1.8; p.baseDmg *= 0.55; p.range *= 0.8; p.spread = 0.12; p.crit += 0.08; },
    spec: { name: '360 No Scope', icon: '🌀', cd: 6, kind: 'noscope', desc: 'Spin and fire a full circle of guaranteed crits' },
    ult: { name: 'Goon Missiles', icon: '🚀', kind: 'missiles', desc: 'A swarm of homing missiles hunts every bot nearby' },
  },
  cards: {
    name: 'Throwing Cards', icon: '🃏', color: '#ff5a6a', kind: 'gun', draw: 'toss', bullet: { look: 'card' },
    desc: 'Razor-edged trading cards. Slower, but every card slices through several enemies.',
    base: (p) => { p.fireRate *= 0.7; p.baseDmg *= 1.35; p.pierce += 2; p.spread = 0.1; },
    spec: { name: '52 Card Pickup', icon: '🎴', cd: 6, kind: 'nova', desc: 'Fling the whole deck in every direction' },
    ult: { name: 'Royal Flush', icon: '👑', kind: 'rain', drop: 'drop_card', desc: 'Giant cards rain down and explode' },
    unlock: { desc: 'Clear level 1 of a run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  shotguns: {
    name: 'Dual Shotguns', icon: '💥', color: '#ff9a3a', kind: 'gun', draw: 'gun2', pellets: 4, gun: { len: 0.9, body: '#3a2a1a', band: '#8a5a2a' },
    desc: 'One in each hand. Huge pellet spreads at close range. Tankier.',
    base: (p) => { p.fireRate *= 0.3; p.range *= 0.62; p.baseDmg *= 0.95; p.spread = 0.2; p.maxHp += 20; p.hp += 20; p.armor += 1; },
    spec: { name: 'Trick Shot', icon: '🎯', cd: 5, kind: 'trick', desc: 'Six slugs that ricochet between enemies' },
    ult: { name: 'Ladder Stall', icon: '🪜', kind: 'stall', desc: 'Untouchable for 3.5s and fire three times as fast' },
    unlock: { desc: 'Defeat any boss', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
  warhammer: {
    name: 'Warhammer', icon: '⚒️', color: '#c8ccd4', kind: 'hammer', draw: 'hammer',
    desc: 'Melee AoE. Slow, huge smashes that flatten whole crowds. Heaviest armour.',
    base: (p) => { p.maxHp += 40; p.hp += 40; p.armor += 2; p.speed *= 0.95; },
    spec: { name: 'Leap Slam', icon: '🌋', cd: 7, kind: 'leap', desc: 'Leap in and crater the ground' },
    ult: { name: 'Earthquake', icon: '🌍', kind: 'quake', desc: 'Six rolling shockwaves knock everything flying' },
    unlock: { desc: 'Win a Warzone Drop', cost: 40, auto: (s) => s.wins >= 1 },
  },
  sword: {
    name: 'Katana', icon: '🗡️', color: '#e8eef8', kind: 'saber', draw: 'saber', blade: '#e8eef8', steel: true,
    desc: 'Fast melee arcs. Spin to win.',
    base: (p) => { p.maxHp += 15; p.hp += 15; p.armor += 1; p.speed *= 1.04; },
    spec: { name: 'Spin to Win', icon: '🌪️', cd: 5, kind: 'spin', desc: 'A full-circle slash' },
    ult: { name: 'Sweet Laughs', icon: '😂', kind: 'dance', desc: 'Laugh so hard you spin-slash everything for 3 seconds' },
    unlock: { desc: 'Win a Boss Rush', cost: 45, auto: (s) => s.gauntletWins >= 1 },
  },
  laserdot: {
    name: 'Laser Pointer', icon: '🔴', color: '#ff3a3a', kind: 'gun', draw: 'gun', gun: { len: 0.55, body: '#2a2a30', band: '#ff3a3a' }, bullet: { col: '#ff3a3a', w: 2, sp: 620, slow: true },
    desc: 'Fast red dots that zip through 3 bots. Every bot it touches gets distracted and slows down.',
    base: (p) => { p.fireRate *= 1.15; p.baseDmg *= 0.7; p.pierce += 2; p.range *= 1.2; },
    spec: { name: 'Print-a-Turret', icon: '🖨️', cd: 9, kind: 'turret', desc: 'Print a little turret that shoots for you for 6 seconds.' },
    ult: { name: 'Goon Missiles', icon: '🚀', kind: 'missiles', desc: 'A swarm of homing missiles hunts every bot nearby' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  // ── Barnold ──
  saber: {
    name: 'Laser Sword', icon: '⚔️', color: '#4aff5a', kind: 'saber', draw: 'saber', blade: '#5aff6a', red: true,
    desc: 'Fast glowing arcs. Burns from green to RED at hero level 12 (+35% damage).',
    base: (p) => { p.maxHp += 15; p.hp += 15; p.armor += 1; p.speed *= 1.04; },
    spec: { name: 'Force Spin', icon: '🌪️', cd: 5, kind: 'spin', desc: 'A full-circle laser slash' },
    ult: { name: 'Dance Party', icon: '🕺', kind: 'dance', desc: 'Dance for 3 seconds: untouchable, slicing everything around you' },
  },
  blaster: {
    name: 'Blaster', icon: '🔫', color: '#5aff6a', kind: 'gun', draw: 'gun', gun: { len: 0.7, body: '#d8d8e0', band: '#3ad84a' }, bullet: { col: '#5aff6a', w: 3 },
    desc: 'Slow, heavy laser bolts that punch through lines of goblins.',
    base: (p) => { p.fireRate *= 0.42; p.baseDmg *= 2.4; p.pierce += 2; p.range *= 1.1; },
    spec: { name: 'Charged Shot', icon: '⚡', cd: 5, kind: 'beam', desc: 'A long piercing beam' },
    ult: { name: 'Netflix & Chill', icon: '🧊', kind: 'freeze', desc: 'Everything freezes for 4 seconds while you heal 30%' },
    unlock: { desc: 'Clear level 1 of a run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  rifle: {
    name: 'Assault Rifle', icon: '🪖', color: '#a0a060', kind: 'gun', draw: 'gun', gun: { len: 1.05, body: '#3a3a2a', band: '#7a7a4a' },
    desc: 'Reliable, long range, steady damage. An underbarrel grenade for crowds.',
    base: (p) => { p.fireRate *= 1.1; p.range *= 1.15; p.maxHp += 10; p.hp += 10; },
    spec: { name: 'Underbarrel Grenade', icon: '💣', cd: 5, kind: 'grenade', desc: 'Lob three grenades into the crowd' },
    ult: { name: 'Air Support', icon: '✈️', kind: 'missiles', desc: 'Call in a missile barrage' },
    unlock: { desc: 'Defeat any boss', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
  // ── Barnold: bow ──
  eaglebow: {
    name: 'Eagle Eye Longbow', icon: '🏹', color: '#e8d0a0', kind: 'gun', draw: 'bow', bullet: { col: '#f4e2b4', w: 2, sp: 470, arrow: true },
    desc: 'Slow, heavy arrows from very far away. Each one punches through a line of goblins.',
    base: (p) => { p.fireRate *= 0.55; p.baseDmg *= 2.2; p.pierce += 2; p.range *= 1.35; p.crit += 0.05; },
    spec: { name: 'Hawk Shot', icon: '🦅', cd: 5, kind: 'beam', desc: 'One arrow that never stops: pierces everything in a long line' },
    ult: { name: 'Arrow Rain', icon: '🏹', kind: 'rain', drop: 'drop_arrow', desc: 'A storm of arrows falls on every goblin nearby' },
    unlock: { desc: 'Clear level 2 of a run', cost: 20, auto: (s) => s.bestLevel >= 2 },
  },
  baguette: {
    name: 'French Baguette', icon: '🥖', color: '#e0a050', kind: 'saber', draw: 'saber', blade: '#e0a050', reach: 1.3, crumbs: true,
    desc: 'Melee. A very long, very crunchy bread sword. Long reach, and every finisher drops crumbs that heal you.',
    base: (p) => { p.maxHp += 20; p.hp += 20; p.armor += 1; },
    spec: { name: 'Bread Spin', icon: '🌀', cd: 5, kind: 'spin', desc: 'A full-circle bread slash' },
    ult: { name: 'Snack Break', icon: '🧊', kind: 'freeze', desc: 'Everything freezes for 4 seconds while you heal 30%' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  // ── Thrillhouse ──
  books: {
    name: 'Throwing Books', icon: '📚', color: '#c8603a', kind: 'gun', draw: 'toss', bullet: { look: 'book' },
    desc: 'Hardcovers. Slow, heavy, and they knock zombies back a full chapter.',
    base: (p) => { p.fireRate *= 0.55; p.baseDmg *= 1.9; p.range *= 0.9; p.kbMul = 3; },
    spec: { name: 'Pop Quiz', icon: '📝', cd: 7, kind: 'stun', shout: '📝 POP QUIZ!', desc: 'Everything nearby freezes in panic for 2.5s' },
    ult: { name: 'Library Avalanche', icon: '📚', kind: 'rain', drop: 'drop_book', desc: 'Books rain from the sky' },
  },
  scissors: {
    name: 'Big Scissors', icon: '✂️', color: '#5ad8ff', kind: 'fists', draw: 'scissors', rate: 1.0, cone: 1.25, dmg: 2.0,
    desc: 'Melee. Huge snips in a wide arc. Tougher armour.',
    base: (p) => { p.maxHp += 25; p.hp += 25; p.armor += 1; },
    spec: { name: 'Snip Dash', icon: '💨', cd: 5, kind: 'uppercut', desc: 'Dash forward snipping everything, then a big final cut' },
    ult: { name: 'Paper Cut Frenzy', icon: '✂️', kind: 'fury', desc: '3 seconds of untouchable snipping' },
    unlock: { desc: 'Clear level 1 of a run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  basketball: {
    name: 'Basketballs', icon: '🏀', color: '#ff8a2a', kind: 'gun', draw: 'toss', bullet: { look: 'ball', bounce: 3 },
    desc: 'Every ball bounces to three more zombies. Nothing but net.',
    base: (p) => { p.fireRate *= 0.5; p.baseDmg *= 1.5; },
    spec: { name: 'Alley-Oop', icon: '🦘', cd: 7, kind: 'leap', desc: 'Jump in and slam dunk the ground' },
    ult: { name: 'Full-Court Press', icon: '🏀', kind: 'bounce', desc: 'Three waves of bouncing balls in every direction' },
    unlock: { desc: 'Defeat any villain', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
  redpen: {
    name: 'Red Pen', icon: '✏️', color: '#ff4a4a', kind: 'gun', draw: 'toss', bullet: { look: 'pen' },
    desc: 'Quick red marks from across the room. Lots of small hits, and they crit often. See me after class.',
    base: (p) => { p.fireRate *= 1.3; p.baseDmg *= 0.75; p.crit += 0.06; p.range *= 1.1; },
    spec: { name: 'Grading on a Curve', icon: '📝', cd: 5, kind: 'trick', desc: 'Six marks that bounce from zombie to zombie' },
    ult: { name: 'Detention', icon: '🧊', kind: 'freeze', desc: 'Everyone freezes for 4 seconds while you heal 30%' },
    unlock: { desc: 'Win a Hell Run', cost: 40, auto: (s) => s.wins >= 1 },
  },
  gemstaff: {
    name: 'Six-Gem Staff', icon: '🪄', color: '#c08aff', kind: 'gun', draw: 'staff', bullet: { look: 'spark', sp: 250, home: true },
    desc: 'Magic. Slow sparkles that curve into whatever you are aiming at. Hard to miss.',
    base: (p) => { p.fireRate *= 0.8; p.baseDmg *= 1.45; p.range *= 1.1; },
    spec: { name: 'Gem Nova', icon: '💎', cd: 6, kind: 'nova', desc: 'A ring of magic sparkles bursts out in every direction' },
    ult: { name: 'Magic Missiles', icon: '🔮', kind: 'missiles', desc: 'A volley of homing magic bolts hunts every zombie nearby' },
    unlock: { desc: 'Clear level 2 of a run', cost: 20, auto: (s) => s.bestLevel >= 2 },
  },
  dice: {
    name: 'Lucky Dice', icon: '🎲', color: '#f4f4f8', kind: 'gun', draw: 'toss', bullet: { look: 'die', dice: true },
    desc: 'Every die rolls on hit: a 1 barely tickles, a 6 crits and pops. Feeling lucky?',
    base: (p) => { p.fireRate *= 0.8; p.baseDmg *= 1.35; },
    spec: { name: 'Roll for Initiative', icon: '🎲', cd: 6, kind: 'gamble', desc: 'Roll a die for a random skill: a turret, a tornado, a decoy, a nova, a stun or grenades.' },
    ult: { name: 'Full-Court Press', icon: '🏀', kind: 'bounce', desc: 'Three waves of bouncing balls in every direction' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  // ── BBear ──
  keytar: {
    name: 'Keyboard Piano', icon: '🎹', color: '#f4f4f8', kind: 'gun', draw: 'gun', gun: { len: 1.0, body: '#f4f4f8', band: '#1a1a1a' }, bullet: { look: 'note' },
    desc: 'A classically trained keytar. Plays a melody of music notes that pierce right through critters.',
    base: (p) => { p.fireRate *= 0.9; p.pierce += 1; },
    spec: { name: 'Flaps Its Wings', icon: '🦋', cd: 7, kind: 'stun', shout: '🦋 FLAP!', desc: 'One huge flap of the wings: everything nearby is blown dizzy for 2.5s' },
    ult: { name: 'Tsunami', icon: '🌊', kind: 'quake', desc: 'Six rolling tidal waves wash every critter away' },
  },
  brush: {
    name: 'Paint Brush', icon: '🖌️', color: '#ff5ab0', kind: 'saber', draw: 'saber', blade: '#ff5ab0',
    desc: 'Melee. Big sweeping strokes of wet paint. Art class is in session.',
    base: (p) => { p.maxHp += 15; p.hp += 15; p.armor += 1; p.speed *= 1.04; },
    spec: { name: 'Color Wheel', icon: '🎨', cd: 5, kind: 'spin', desc: 'A full-circle rainbow swirl of paint' },
    ult: { name: 'Metamorphosis', icon: '✨', kind: 'dance', desc: 'Burst into butterfly form: 3 seconds untouchable, painting everything around you' },
    unlock: { desc: 'Clear level 1 of a run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  butterflies: {
    name: 'Butterfly Swarm', icon: '🦋', color: '#ff8a1a', kind: 'gun', draw: 'palm', bullet: { look: 'fly', bounce: 2 },
    desc: 'Monarch butterflies flutter out of both hands and bounce from critter to critter.',
    base: (p) => { p.fireRate *= 0.75; p.baseDmg *= 1.3; },
    spec: { name: 'Butterfly Burst', icon: '💥', cd: 6, kind: 'nova', desc: 'A cloud of butterflies bursts out in every direction' },
    ult: { name: 'Flying South for the Winter', icon: '🧭', kind: 'missiles', desc: 'A whole migration of homing butterflies hunts every critter nearby' },
    unlock: { desc: 'Befriend any boss', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
};
// ── Trading Post (any hero) ──
Object.assign(WEAPONS, {
  bugnet: {
    name: 'Bug Net', icon: '🥅', color: '#7ac85a', kind: 'saber', draw: 'saber', blade: '#b8e8a0', reach: 1.25, slow: true,
    desc: 'Melee. Wide sweeps that tangle every bug they touch, so they slow right down.',
    base: (p) => { p.maxHp += 20; p.hp += 20; p.armor += 1; p.speed *= 1.04; },
    spec: { name: 'Catch and Release', icon: '🌀', cd: 8, kind: 'vortex', desc: 'Sweep everything nearby into one big pile, then let it go with a bang.' },
    ult: { name: 'Dance Party', icon: '🕺', kind: 'dance', desc: 'Dance for 3 seconds: untouchable, sweeping everything around you' },
    unlock: { desc: 'Clear level 3 of a run', cost: 35, auto: (s) => s.bestLevel >= 3 },
  },
  zapper: {
    name: 'Shock Zapper', icon: '⚡', color: '#7ae0ff', kind: 'gun', draw: 'gun', gun: { len: 0.85, body: '#24304a', band: '#7ae0ff' }, bullet: { col: '#9af0ff', w: 2 }, zap: true,
    desc: 'Crackling bolts. Hits arc lightning to the next foe over, then the next.',
    base: (p) => { p.fireRate *= 0.85; p.baseDmg *= 1.1; },
    spec: { name: 'Static Field', icon: '🌩️', cd: 6, kind: 'stun', desc: 'Everything nearby locks up in a static shock' },
    ult: { name: 'Thunderstorm', icon: '⛈️', kind: 'storm', desc: 'Lightning strikes foes all around you for 4 seconds' },
    shop: { cost: 25 },
  },
  huntbow: {
    name: 'Hunting Bow', icon: '🏹', color: '#d8b880', kind: 'gun', draw: 'bow', bullet: { col: '#eedcb0', w: 2, sp: 440, arrow: true },
    desc: 'Anyone can learn the bow. Long range arrows that pierce two foes.',
    base: (p) => { p.fireRate *= 0.65; p.baseDmg *= 1.8; p.pierce += 1; p.range *= 1.25; },
    spec: { name: 'Piercing Arrow', icon: '🎯', cd: 5, kind: 'beam', desc: 'One arrow that pierces everything in a long line' },
    ult: { name: 'Arrow Rain', icon: '🏹', kind: 'rain', drop: 'drop_arrow', desc: 'A storm of arrows falls on everything nearby' },
    shop: { cost: 35 },
  },
  wand: {
    name: 'Spark Wand', icon: '🪄', color: '#7ad8ff', kind: 'gun', draw: 'staff', short: true, bullet: { look: 'spark', sp: 260, home: true },
    desc: 'A little wand of homing sparkles. Magic for any hero.',
    base: (p) => { p.fireRate *= 0.9; p.baseDmg *= 1.25; },
    spec: { name: 'Sparkle Burst', icon: '✨', cd: 6, kind: 'nova', desc: 'Sparkles burst out in every direction' },
    ult: { name: 'Magic Missiles', icon: '🔮', kind: 'missiles', desc: 'Homing magic bolts hunt every foe nearby' },
    shop: { cost: 35 },
  },
  thundersword: {
    name: 'Big Electric Sword', icon: '🗡️', color: '#5ac8ff', kind: 'saber', draw: 'saber', blade: '#7ae0ff', zap: true, reach: 1.45, len: 44,
    desc: 'A huge sword full of lightning. Wide, slow swings that shock everything they touch.',
    base: (p) => { p.maxHp += 30; p.hp += 30; p.armor += 1; p.speed *= 0.97; p.fireRate *= 0.8; p.baseDmg *= 1.3; },
    spec: { name: 'Thunder Spin', icon: '🌪️', cd: 5, kind: 'spin', desc: 'A full-circle lightning slash' },
    ult: { name: 'Thunderstorm', icon: '⛈️', kind: 'storm', desc: 'Lightning strikes foes all around you for 4 seconds' },
    shop: { cost: 40 },
  },
  // ── Hero Powers: superhero-style weapons. Every special is a long-cooldown skill shot. ──
  palms: {
    name: 'Plasma Palms', icon: '🔥', color: '#ff5a2a', kind: 'gun', draw: 'palm', bullet: { col: '#ff6a3a', w: 3 }, power: true,
    desc: 'Blast plasma from both hands. Shots pierce and set foes burning.',
    base: (p) => { p.fireRate *= 0.8; p.baseDmg *= 1.4; p.pierce += 1; p.burn += 4; p.range *= 1.1; },
    spec: { name: 'Solar Beam', icon: '☀️', cd: 12, kind: 'shot', fx: 'laser', sp: 640, range: 340, r: 12, dmg: 14, desc: 'Aim a searing beam that pierces everything in a long line and burns it' },
    ult: { name: 'Supernova Stare', icon: '🔆', kind: 'sweep', desc: 'A giant laser sweeps all the way around you for 3 seconds' },
    shop: { cost: 35 },
  },
  frost: {
    name: 'Frost Fists', icon: '❄️', color: '#9ae8ff', kind: 'fists', draw: 'fists', rate: 1.5, cone: 1, dmg: 1.25, power: true,
    desc: 'Melee. Icy punches that can freeze foes solid. Tough.',
    base: (p) => { p.maxHp += 20; p.hp += 20; p.armor += 1; p.chill += 0.12; },
    spec: { name: 'Glacier Spear', icon: '🧊', cd: 12, kind: 'shot', fx: 'frost', sp: 430, range: 270, r: 12, dmg: 12, desc: 'Hurl an ice spear that freezes every foe it passes, then bursts into a frost nova' },
    ult: { name: 'Deep Freeze', icon: '🥶', kind: 'freeze', desc: 'Everything freezes for 4 seconds while you heal 30%' },
    shop: { cost: 35 },
  },
  goo: {
    name: 'Goo Slinger', icon: '🕸️', color: '#7aff5a', kind: 'gun', draw: 'palm', bullet: { col: '#8aff5a', w: 3 }, power: true,
    desc: 'Rapid sticky goo shots. Weak alone, great at holding a crowd in place.',
    base: (p) => { p.fireRate *= 1.25; p.baseDmg *= 0.8; p.chill += 0.05; },
    spec: { name: 'Goo Net', icon: '🕸️', cd: 11, kind: 'shot', fx: 'goo', sp: 400, range: 290, r: 11, dmg: 8, desc: 'A goo glob that splats on the first foe into a big net that sticks everything for 3s' },
    ult: { name: 'Goo Storm', icon: '💚', kind: 'rain', desc: 'Goo bombs rain down on every foe nearby' },
    shop: { cost: 30 },
  },
  shield: {
    name: 'Ricochet Shield', icon: '🛡️', color: '#ffcf4a', kind: 'fists', draw: 'fists', rate: 1.3, cone: 1.1, dmg: 1.4, power: true,
    desc: 'Melee. Shield bashes. The heaviest armour in the shop.',
    base: (p) => { p.maxHp += 40; p.hp += 40; p.armor += 3; p.speed *= 0.97; },
    spec: { name: 'Shield Toss', icon: '🥏', cd: 10, kind: 'shot', fx: 'shield', sp: 470, range: 220, r: 10, dmg: 11, bounce: 6, desc: 'Throw your shield. It bounces between up to 7 foes, stunning each one' },
    ult: { name: 'Shield Flurry', icon: '👊', kind: 'fury', desc: '3 seconds of untouchable shield bashing' },
    shop: { cost: 40 },
  },
  gravity: {
    name: 'Gravity Gauntlet', icon: '🌌', color: '#b07aff', kind: 'gun', draw: 'palm', bullet: { col: '#c09aff', w: 4 }, power: true,
    desc: 'Slow, crushing gravity bolts that punch through lines of foes.',
    base: (p) => { p.fireRate *= 0.6; p.baseDmg *= 1.9; p.pierce += 1; p.kbMul = 2; },
    spec: { name: 'Black Hole', icon: '🕳️', cd: 14, kind: 'shot', fx: 'gravity', sp: 190, range: 210, r: 14, dmg: 6, desc: 'Launch a slow black hole. It drags foes in along its path, then implodes' },
    ult: { name: 'Gravity Crush', icon: '🌍', kind: 'quake', desc: 'Six crushing gravity waves knock everything flying' },
    shop: { cost: 45 },
  },
  mallet: {
    name: 'Storm Mallet', icon: '🔨', color: '#7ac8ff', kind: 'hammer', draw: 'hammer', zap: true, power: true,
    desc: 'Melee AoE. A lightning mallet: huge smashes that arc to nearby foes.',
    base: (p) => { p.maxHp += 40; p.hp += 40; p.armor += 2; p.speed *= 0.95; p.baseDmg *= 1.1; },
    spec: { name: 'Mallet Boomerang', icon: '🪃', cd: 10, kind: 'shot', fx: 'mallet', sp: 390, range: 210, r: 13, dmg: 10, desc: 'Hurl the mallet. It smashes through foes, then flies back and hits them again' },
    ult: { name: 'Thunderstorm', icon: '⛈️', kind: 'storm', desc: 'Lightning strikes foes all around you for 4 seconds' },
    shop: { cost: 45 },
  },
  // ── event weapons (`holiday`): earned from that event's pass or merchant, then every hero keeps them. Their moves live in holidayfx.js ──
  candycane: {
    name: 'Candy Cane Cutlass', icon: '🍭', color: '#ff5a5a', kind: 'saber', draw: 'saber', blade: '#ff5a5a', candy: true, len: 33, reach: 1.1, holiday: 'christmas',
    desc: 'Melee. Licked to a very sharp point. Long, quick swings that send shots back.',
    base: (p) => { p.maxHp += 25; p.hp += 25; p.armor += 1; p.baseDmg *= 1.15; p.crit += 0.05; },
    spec: { name: 'Hook Line & Sinker', icon: '🎣', cd: 9, kind: 'hook', desc: 'Hook every foe in a long line and yank them to your feet, dazed' },
    ult: { name: 'Peppermint Twister', icon: '🌪️', kind: 'mint', desc: 'Become a minty tornado for 4 seconds: foes get sucked in and nothing can hurt you' },
  },
  snowcannon: {
    name: 'Snowball Cannon', icon: '⛄', color: '#c8f0ff', kind: 'gun', draw: 'gun', gun: { body: '#d8e8f4', band: '#e03c32', len: 1.15 }, bullet: { look: 'snow', sp: 270, boom: 22, slow: true }, holiday: 'christmas',
    desc: 'Fires packed snowballs that burst and slow everyone they splash.',
    base: (p) => { p.fireRate *= 0.5; p.baseDmg *= 1.55; p.chill += 0.04; p.spread *= 0.6; },
    spec: { name: 'Snow Day', icon: '☃️', cd: 11, kind: 'snowroll', desc: 'Roll a snowball that scoops up foes and grows, then bursts and freezes them' },
    ult: { name: 'Blizzard', icon: '❄️', kind: 'blizzard', desc: '5 seconds of snowstorm: foes crawl, freeze and take damage everywhere' },
  },
  ornaments: {
    name: 'Explosive Ornaments', icon: '🎐', color: '#ff8a7a', kind: 'gun', draw: 'toss', bullet: { look: 'bauble', sp: 260, boom: 30 }, holiday: 'christmas',
    desc: 'Grandma said not to touch them. Shatter in a wide blast.',
    base: (p) => { p.fireRate *= 0.42; p.baseDmg *= 1.9; p.area *= 1.1; },
    spec: { name: 'O Tannenboom', icon: '🎄', cd: 14, kind: 'xtree', desc: 'Plant a tree for 8 seconds. It throws ornaments, heals you up close, then explodes' },
    ult: { name: 'Gift Wrapped', icon: '🎁', kind: 'rain', drop: 'drop_gift', desc: 'Presents rain on every foe nearby. They did not ask for these' },
  },
  jinglebell: {
    name: 'Jingle Bell Basher', icon: '🔔', color: '#ffd24c', kind: 'hammer', draw: 'hammer', bell: true, holiday: 'christmas',
    desc: 'Melee AoE. One huge bell on a stick. Every smash rings.',
    base: (p) => { p.maxHp += 50; p.hp += 50; p.armor += 2; p.speed *= 0.95; p.baseDmg *= 1.15; },
    spec: { name: 'Ding Dong Drop', icon: '🔔', cd: 12, kind: 'bigbell', desc: 'A giant bell lands on your target and rings three times, stunning wider each time' },
    ult: { name: 'Sleigh Ride', icon: '🛷', kind: 'sleigh', desc: 'A runaway sleigh ploughs through the crowd three times' },
  },
  gingerfists: {
    name: 'Gingerbread Gauntlets', icon: '🍪', color: '#e8a060', kind: 'fists', draw: 'fists', rate: 1.25, cone: 1.0, dmg: 1.2, crumbs: true, fist: ['#c8783a', '#e8a060', '#8a4a20', '#fbf6ea'], holiday: 'christmas',
    desc: 'Melee. Fresh from the oven. Every finisher drops crumbs that heal you 3 HP.',
    base: (p) => { p.maxHp += 35; p.hp += 35; p.armor += 2; p.fireRate *= 1.05; },
    spec: { name: 'Gumdrop Mines', icon: '🍬', cd: 10, kind: 'gumdrops', desc: 'Toss 6 sticky gumdrops. Step on one and it pops, gluing foes in place' },
    ult: { name: 'Gingerbread Army', icon: '🍪', kind: 'cookies', desc: 'Heal 25% and call 7 gingerbread men who fight for you for 8 seconds' },
  },
  ...PARTY_WEAPONS, // the other five events (partyweapons.js)
});
export const weaponOpen = (save, id) => WEAPONS[id].holiday ? !!save.weapons[id] || ownsHoliday('weapons', id) : WEAPONS[id].shop ? !!save.weapons[id] : !WEAPONS[id].unlock || !!save.weapons[id] || WEAPONS[id].unlock.auto(save);
// Hero ultimates: a second ultimate a hero can swap in for any weapon's own (weapon picker, save.ultAlt).
//   heroes: who can use it. kind: its ULT entry (heroults.js). unlock: { desc, auto(save) }
export const ALT_ULTS = {
  patdown: { name: 'Western Pat Down', icon: '🖐️', kind: 'patdown', heroes: ['dacius', 'twobeard'], desc: 'Hands rain down and pat every foe nearby. You get a shield and fast feet.',
    unlock: { desc: 'Defeat any boss', auto: (s) => s.dragonKills >= 1 } },
};
export const heroAltUlts = () => Object.keys(ALT_ULTS).filter((id) => ALT_ULTS[id].heroes.includes(CH.id));
export const altUltOpen = (save, id) => !!ALT_ULTS[id] && ALT_ULTS[id].heroes.includes(CH.id) && (!!save.bighack || ALT_ULTS[id].unlock.auto(save));
// the ultimate a run uses: the swapped-in hero ultimate if it's picked and open, else the weapon's own
export const ultOf = (save, wid) => { const a = save && save.ultAlt; return a && altUltOpen(save, a) ? ALT_ULTS[a] : WEAPONS[wid].ult; };
export const SHOP_WEAPONS = Object.keys(WEAPONS).filter((id) => WEAPONS[id].shop);
const EVENT_WEAPONS = Object.keys(WEAPONS).filter((id) => WEAPONS[id].holiday);
for (const id of EVENT_WEAPONS) WEAPONS[id].desc += ' ' + gearLine(WEAPONS[id].holiday); // holiday gear bonus (holidays.js GEAR_BONUS)
// Hero Colours (Armoury skins hc_<hero>, shop.js): wearing another hero's armour colours lends you their signature weapon
export const borrowed = (save) => { const m = /^hc_(\w+)$/.exec((save && save.skin) || ''), c = m && m[1] !== CH.id && CHARACTERS[m[1]]; return c && !CH.weapons.includes(c.weapons[0]) ? c.weapons[0] : null; };
export const heroWeapons = (save) => { const b = borrowed(save); return [...CH.weapons.filter((id) => WEAPONS[id]), ...(b ? [b] : []), ...SHOP_WEAPONS, ...EVENT_WEAPONS.filter((id) => ownsHoliday('weapons', id))]; };
// the portal picker (UI.chooseWeapon): the hero's own weapons first, then Trading Post ones they own
export function weaponCards(save) {
  const b = borrowed(save);
  return heroWeapons(save).filter((id) => id === b || weaponOpen(save, id)).map((id) => {
    const w = WEAPONS[id];
    return { id, icon: w.icon, name: w.name, color: w.color, desc: w.desc, spec: w.spec, ult: w.ult, shop: !!(w.shop || w.holiday), borrow: id === b, tags: traits(w) };
  });
}
// Shop chips: what a weapon is in a word or two, read off its own numbers so they never drift from the stats.
export function traits(w) {
  const p = { maxHp: 100, hp: 100, armor: 0, speed: 1, fireRate: 1, baseDmg: 1, range: 1, pierce: 0, crit: 0, burn: 0, chill: 0, kbMul: 1, spread: 0 };
  if (w.base) w.base(p);
  const rate = p.fireRate * (w.rate || 1), melee = w.kind !== 'gun';
  const role = melee ? (w.kind === 'hammer' ? ['💥', 'Melee AoE'] : ['⚔️', 'Melee']) : w.draw === 'bow' ? ['🏹', 'Bow'] : w.draw === 'staff' ? ['✨', 'Magic'] : ['🎯', 'Ranged'];
  const t = [
    p.armor >= 2 || p.maxHp >= 130 ? ['🛡️', 'Tanky'] : null,
    w.zap ? ['⚡', 'Chains'] : null,
    p.burn ? ['🔥', 'Burns'] : null,
    p.chill ? ['❄️', 'Slows'] : null,
    w.bullet && w.bullet.home ? ['🌀', 'Homing'] : null,
    p.pierce ? ['💫', 'Pierces'] : null,
    rate >= 1.3 ? ['💨', 'Rapid'] : rate <= 0.5 ? ['💥', 'Big hits'] : null,
    p.crit >= 0.05 ? ['🎯', 'Crits'] : null,
    p.kbMul > 1 ? ['💢', 'Knockback'] : null,
    !melee && p.range >= 1.25 ? ['🔭', 'Long range'] : !melee && p.range <= 0.8 ? ['👀', 'Close range'] : null,
    p.armor === 1 ? ['🛡️', '+1 armour'] : null,
  ].filter(Boolean);
  return [role, ...(t.length ? t.slice(0, 2) : [['⭐', 'All-rounder']])];
}
