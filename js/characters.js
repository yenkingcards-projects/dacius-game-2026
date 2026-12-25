// Playable heroes. Every hero is a full reskin + playstyle: look, family, words, hub, dungeons, enemies,
// bosses, weapons, skill trees, rage power (L), passive perk, story and relics. Each hero keeps its own save
// profile (currency, garden, armoury, mastery), see save.js.
//
// To add a hero: copy a block below, change the fields, and add it to ORDER. Fields:
//   name, short (used in dialogue), icon, color, tagline, blurb (one short line for hero select)
//   locked: text shown on hero select until any hero has won a Hell Run (heroOpen)
//   look: armour (a aHi aLo), trim (t tHi tLo), skin skinLo, hair hairHi hairStyle (short|mullet|buzz|spiky|bald),
//         beard (stub|two|none) stub, mustache (true|'dungeon'), glasses, emblem (flame|cat|eagle|gem) core,
//         shirt shirt2 (garden clothes), boots
//   royals: queen { name, title, hair, dress, skin, glasses, book, ears }, princesses [{ name, hair, dress, skin, eyes, short, prince }]
//           keeper: emoji drawn where the princess stands when there are no princesses
//   words: currency { one, many, icon }, collect { one, many, icon }, foe { one, many }, hub, hell, chaser, + extra { from: to }
//   modes: names for hell / golden / dragons. levelNames: { hell: [3], dragons: [3] }
//   hub: { style: garden|swamp|beach|hall|castle, grass[3], grassFx[2], path[3], hedge[4], patio[2] }
//   themes: [3] partial dungeon palettes merged over world.js THEMES. gauntlet: theme used by every Gauntlet level
//   foes: { enemyType: { art } (pixel art from foes.js, optional tint/a) | { emoji } | { tint, a } }. bosses: { scorch|frost|aurum: { name, short, art | emoji | tint } }
//   chaserArt / chaserEmoji: what chases you in the Golden Chase (default: a gold tint of the hero's brute)
//   orbit / friend: emoji for orbiting helpers and summoned friends
//   weapons: ids from weapons.js (first = starter). trees: ids from cards.js. treeSkin: rename a shared tree
//   power: Q ability { kind: rage|clap|hack|prayer|friends, name, icon, desc }
//   perk: passive { name, icon, desc, apply(G, p) }
//   moves: the hero's own E burst { name, icon, c: [3 colours], fx: rage|daze|hack|heal|knock, desc } and C slam { name, icon }
//   story: { intro, interlude: { dragons: [[lines], [lines]] }, lose(run) }. The six-chapter Hell Run story, finale,
//          epilogue and story skin live in story.js (STORY[id])
//   relics: { sets: { cat: { name, icon, desc, apply } }, list: [{ id, cat, icon, name, desc, apply }] } (omit = Dacius's)

import { meta } from './save.js';
export const CHARACTERS = {
  dacius: {
    blurb: 'Minigun, fists, hammer. Rage builds fast.',
    name: 'Dacius Rage', short: 'Dacius', icon: '🔥', color: '#ff4a1a',
    tagline: 'The original. Red plate, a minigun named Gerald, and a big heart that runs on rage. Mess with his ducks and he gets FIRED UP.',
    look: { a: '#b8241a', aHi: '#ec4a36', aLo: '#7a140c', t: '#e3a83a', tHi: '#ffe08a', tLo: '#8a5418', skin: '#eba57c', skinLo: '#c27650', hair: '#2a1610', hairHi: '#55301c', hairStyle: 'short', beard: 'stub', stub: '#9a6a52', emblem: 'flame', shirt: '#ff8fb0', shirt2: '#f2efe6', boots: '#2a1a1c' },
    royals: { queen: { name: 'Queen <span class="scr">L</span>', title: 'Queen L', hair: '#f4d35e', dress: '#5b7fd6' }, princesses: [{ name: 'Princess <span class="scr">A</span>', hair: '#d2401f', dress: '#e86aa8' }] },
    words: { currency: { one: 'dragon scale', many: 'dragon scales', icon: '🐲' }, collect: { one: 'golden duck', many: 'golden ducks', icon: '🐤' }, foe: { one: 'demon', many: 'demons' }, hub: 'garden', hell: 'Hell', chaser: 'Golden Demon' },
    modes: { hell: 'Hell Run', golden: 'Golden Chase', dragons: 'Dragon Gauntlet' },
    hub: { style: 'garden' },
    weapons: ['minigun', 'fists', 'hammer', 'duckgun'], trees: ['lead', 'wrath', 'fire'],
    moves: { burst: { name: 'Rage Pop', icon: '💥', c: ['#ff8a3a', '#ffffff', '#ff4a1a'], fx: 'rage', desc: 'knock everything back and fill your rage per hit' }, slam: { name: 'Belly Flop', icon: '🌋' } },
    power: { kind: 'rage', name: 'RAGE', icon: '💢', desc: 'Get FIRED UP: double damage, 1.5× attack speed and a warm glowing aura.' },
    perk: { name: 'Fired Up', icon: '🔥', desc: 'Rage builds 15% faster. While raging, a warm glow toasts everything close.', apply: (G, p) => { p.rageGain *= 1.15; } },
    story: {},
  },

  twobeard: {
    blurb: 'Clap Cannon, double knuckles, a giant beard trimmer. Every dash claps and stuns.',
    name: 'Twobeard', short: 'Twobeard', icon: '👏', color: '#3a7aff',
    tagline: 'Blue plate, two beards, his own Clap Cannon. Faster on his feet and every dash is a clap.',
    look: { a: '#2a5ac8', aHi: '#5a9aff', aLo: '#183a8a', t: '#e3a83a', tHi: '#ffe08a', tLo: '#8a5418', skin: '#eba57c', skinLo: '#c27650', hair: '#5a3418', hairHi: '#8a5a2a', hairStyle: 'short', beard: 'two', stub: '#b8401a', emblem: 'gem', core: '#4ac8ff', shirt: '#3aa05a', shirt2: '#e8f0e0', boots: '#1a2a3a' },
    royals: { queen: { name: 'Dr. M', title: 'Dr. M', hair: '#f4d35e', dress: '#3a9a7a', glasses: true }, princesses: [], keeper: '🐠' },
    words: { currency: { one: 'sealed box', many: 'sealed boxes', icon: '📦' }, collect: { one: 'fish', many: 'fish', icon: '🐟' }, foe: { one: 'swamp beast', many: 'swamp beasts' }, hub: 'swamp', hell: 'the Bog', chaser: 'Golden Gator',
      extra: { 'Golden Duck Fountain': 'Fish Fountain', 'Princess': 'Dr. M', 'the princess': 'Dr. M' } },
    modes: { hell: 'Bog Run', golden: 'Gator Chase', dragons: 'Swamp Gauntlet' },
    levelNames: { hell: ['Mudflat Marsh', 'Ogre Hollow', 'The Drowned Maw'], dragons: ['Gauntlet I · Bogmaw', 'Gauntlet II · Mudjaw', 'Gauntlet III · Emerald Wyrm'] },
    hub: { style: 'swamp', grass: ['#4a6a2a', '#52722e', '#456426'], grassFx: ['#3a5a20', '#6a8a3a'], path: ['#8a7a5a', '#766848', '#a0906a'], hedge: ['#2a4a1a', '#3a5e22', '#1e3a12', '#142a0c'], patio: ['#6a5a3a', '#4a3e26'] },
    themes: [
      { name: 'Mudflat Marsh', ground: ['#3a4a22', '#42522a', '#34421e'], rock: ['#5a6a3a', '#33401f', '#1a220e'], lava: '#5aa03a', lava2: '#a0d84a', crust: '#2a4a12', bg: '#0c1406', brick: ['#5a6a4a', '#3a4630', '#1a2214'], floor: ['#3a4030', '#444a36', '#30362a'], roof: ['#3a5a2a', '#4a7a32', '#1a2a12'], stair: ['#7a7a5a', '#4a4a32'], rooms: ['Bait Shop', 'Gator Nest', 'Card Shop Basement', 'Sealed Box Vault', 'Fish Hatchery', 'Server Shack', 'Mossy Library', 'Frog Choir Hall'] },
      { name: 'Ogre Hollow', ground: ['#3a3424', '#423c2a', '#342e1e'], rock: ['#6a5a40', '#3e3424', '#1d1810'], lava: '#4a8a3a', lava2: '#8ad04a', crust: '#2a3a12', bg: '#100e06', brick: ['#7a6a50', '#4a4030', '#221c12'], floor: ['#3a3428', '#443c2e', '#2e2820'], roof: ['#4a3a22', '#6a5430', '#221a0e'], stair: ['#8a7a5a', '#5a4c34'], rooms: ['Ogre Kitchen', 'Club Rack', 'Smelly Sock Pile', 'Ogre Throne', 'Grub Larder', 'Trade Binder Room', 'Mud Spa', 'LAN Party Cave'] },
      { name: 'The Drowned Maw', ground: ['#1e2a1a', '#24321e', '#182414'], rock: ['#3a4a34', '#1e2a1a', '#0c140a'], lava: '#3ac06a', lava2: '#c0ff6a', crust: '#1a3a12', bg: '#060c04', brick: ['#3a5a3a', '#223a22', '#0e1a0e'], floor: ['#1e2c1e', '#263626', '#182418'], roof: ['#1a4a2a', '#2a6a3a', '#0a220e'], stair: ['#5a6a4a', '#323e2a'], rooms: ['Hoard of Sealed Boxes', 'Egg Bog', 'Sunken Den', 'Scale Shrine', 'Fish Larder', 'Algae Gallery', 'Treasure Pile', 'Bone Grill'] },
    ],
    foes: { imp: { art: 'bogling' }, slime: { art: 'gator' }, bat: { art: 'skeeter' }, skel: { art: 'ogre' }, brute: { art: 'bigogre' }, whelp: { art: 'bogdrake' }, whelp_frost: { art: 'bogdrake', tint: '#8a6a3a', a: 0.55 }, whelp_gold: { art: 'bogdrake', tint: '#2ae0a0', a: 0.5 } },
    bosses: { scorch: { name: 'BOGMAW · EATER OF FISH', short: 'BOGMAW', art: 'bogmaw' }, frost: { name: 'MUDJAW · THE SWAMP KING', short: 'MUDJAW', art: 'mudjaw' }, aurum: { name: 'EMERALD WYRM · HOARDER OF SEALED BOXES', short: 'EMERALD WYRM', art: 'emeraldwyrm' } },
    orbit: '🃏', friend: '🐸',
    weapons: ['clapcannon', 'knuckles', 'trimmer', 'bearderang'], trees: ['lead', 'wrath', 'fire'],
    treeSkin: { lead: { name: 'Card Shark', icon: '🃏', desc: 'Minigun mastery, dealt fast. More bullets, then more bullets.' }, wrath: { name: 'Clap Back', icon: '👏', desc: 'Bulk, armour, ground pounds and a clap that never ends.' }, fire: { name: 'Overclock', icon: '💻', desc: 'Overheated rigs: burning bullets, exploding beasts, fan exhaust flamers.' } },
    moves: { burst: { name: 'Clap Back', icon: '👏', c: ['#9ad0ff', '#ffffff', '#3a7aff'], fx: 'daze', desc: 'a quick clap that knocks back and dazes' }, slam: { name: 'Fish Flop', icon: '🐟' } },
    power: { kind: 'clap', name: 'CLAP', icon: '👏', desc: 'THUNDER CLAP: a stunning shockwave, then a clap every half second. Double damage while it lasts.' },
    perk: { name: 'Player Two', icon: '🎮', desc: '+12% move speed, −25% dash cooldown, every dash claps and stuns. 8% less damage.', apply: (G, p) => { p.speed *= 1.12; p.dashCd *= 0.75; p.dmgMul *= 0.92; p.dashClap = true; } },
    story: {
      intro: [
        ['queen', 'Twobeard! Something in the bog has been stealing the sealed boxes. Every booster box in the county, gone.'],
        ['casual', 'Not the sealed boxes. Anything but the sealed boxes.'],
        ['queen', 'Catch fish down there and bring them to the tank, it keeps the swamp healthy. Cook, take a blessing, then step through the BOG RUN portal.'],
        ['casual', 'Same armour as my buddy Dacius. Just blue. And I clap. Loudly.'],
      ],
      interlude: {
        dragons: [[['queen', 'Bogmaw is down. Mudjaw is next, and he hates baths.']], [['casual', 'The Emerald Wyrm. It sleeps on a pile of sealed boxes.'], ['queen', 'Take them back, Twobeard. All of them.']]],
      },
    },
    relics: {
      sets: { kicks: { name: 'Hoop Dreams', icon: '👟', desc: '+12% move speed and −20% dash cooldown, forever.', apply: (G, p) => { p.speed *= 1.12; p.dashCd *= 0.8; } },
        orchard: { name: 'An Apple a Day', icon: '🍎', desc: '+1.5 HP/s regen and +25 max HP, forever.', apply: (G, p) => { p.regen += 1.5; p.maxHp += 25; p.hp += 25; } },
        rig: { name: 'Battlestation', icon: '🖥️', desc: '+15% attack speed and +15% XP, forever.', apply: (G, p) => { p.fireRate *= 1.15; p.xpMul *= 1.15; } } },
      list: [
        { id: 'hightops', cat: 'kicks', icon: '👟', name: 'Hi-Top Hoop Shoes', desc: '+12% move speed', apply: (G, p) => { p.speed *= 1.12; } },
        { id: 'retro', cat: 'kicks', icon: '🥾', name: 'Retro Court Shoes', desc: 'Dash cooldown −25%', apply: (G, p) => { p.dashCd *= 0.75; } },
        { id: 'apple_red', cat: 'orchard', icon: '🍎', name: 'Red Apple', desc: '+25 max HP', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
        { id: 'apple_green', cat: 'orchard', icon: '🍏', name: 'Green Apple', desc: '+1 HP/s regen', apply: (G, p) => { p.regen += 1; } },
        { id: 'apple_pie', cat: 'orchard', icon: '🥧', name: 'Apple Pie', desc: 'Heal 0.3 HP per kill', apply: (G, p) => { p.killHeal += 0.3; } },
        { id: 'gpu', cat: 'rig', icon: '🖥️', name: 'Graphics Card', desc: '+12% fire rate', apply: (G, p) => { p.fireRate *= 1.12; } },
        { id: 'keyboard', cat: 'rig', icon: '⌨️', name: 'Clicky Keyboard', desc: '+10% damage', apply: (G, p) => { p.dmgMul *= 1.1; } },
        { id: 'sealed', cat: 'rig', icon: '📦', name: 'Sealed Booster Box', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
      ],
    },
  },

  kenny: {
    blurb: 'Crits hit 3×. Hack freezes every bot.',
    name: 'Wheresscuba', short: 'Wheresscuba', icon: '🐈', color: '#e8e8ee',
    tagline: 'Black-and-white cat-crest armour, a mullet, fresh hoop shoes. Headshots only. His three cats are missing.',
    look: { a: '#2a2a30', aHi: '#5a5a66', aLo: '#141418', t: '#e8e8ee', tHi: '#ffffff', tLo: '#8a8a96', skin: '#e8b88a', skinLo: '#c08a5a', hair: '#141414', hairHi: '#3a3a3a', hairStyle: 'mullet', beard: 'none', emblem: 'cat', shirt: '#6a6a76', shirt2: '#e8e8ee', boots: '#d8303a' },
    royals: { queen: { name: 'Queen <span class="scr">R</span>', title: 'Queen R', hair: '#f4d35e', dress: '#c87aa0', glasses: true, book: true },
      princesses: [{ name: 'Princess <span class="scr">E</span>', hair: '#141414', dress: '#7a5ad8', short: true }, { name: 'Prince <span class="scr">L</span>', hair: '#3a2410', dress: '#3a6ad8', short: true, prince: true }] },
    words: { currency: { one: 'rack', many: 'racks', icon: '💵' }, collect: { one: 'cat toy', many: 'cat toys', icon: '🧶' }, foe: { one: 'bot', many: 'bots' }, hub: 'beach', hell: 'the Warzone', chaser: 'Bane',
      extra: { dragons: 'bosses', dragon: 'boss', 'Dragon': 'Boss' } },
    modes: { hell: 'Warzone Drop', golden: 'Bane Chase', dragons: 'Boss Rush' },
    levelNames: { hell: ['Dusty Outpost', 'The Server Farm', 'Laundry Room of Doom'], dragons: ['Boss Rush I · Laundry Monster', 'Boss Rush II · The Tall Lady', 'Boss Rush III · Natasha'] },
    hub: { style: 'beach', grass: ['#e8d39a', '#efdaa2', '#e2cc90'], grassFx: ['#d8c080', '#fff0c0'], path: ['#b89a6a', '#a0845a', '#d0b888'], hedge: ['#3a7a8a', '#5aa0b0', '#2a5a6a', '#1a3a4a'], patio: ['#9a7a5a', '#7a5a3a'] },
    themes: [
      { name: 'Dusty Outpost', ground: ['#b89a6a', '#c0a272', '#ae905e'], rock: ['#8a8070', '#5a5448', '#2a2620'], lava: '#ff7a1a', lava2: '#ffcf4a', crust: '#5a3a1a', bg: '#1a140c', brick: ['#a09a8a', '#6a665a', '#2e2c26'], floor: ['#8a7a5a', '#948462', '#7a6a4e'], roof: ['#6a6a5a', '#8a8a76', '#34342a'], stair: ['#c0b090', '#8a7a5a'], rooms: ['Ammo Dump', 'Comms Tent', '3D Print Shop', 'Shoe Closet', 'Card Binder Bunker', 'Cat Food Depot', 'Game Room', 'Ladder Room'] },
      { name: 'The Server Farm', ground: ['#1e2434', '#242a3c', '#1a1e2c'], rock: ['#4a5a7a', '#2a3448', '#121824'], lava: '#3ae0ff', lava2: '#c0ffff', crust: '#1a4a6a', bg: '#06080e', brick: ['#3a4a6a', '#24304a', '#0e1424'], floor: ['#20283a', '#283044', '#1a2030'], roof: ['#2a3a5a', '#3a5080', '#121a2a'], stair: ['#5a6a8a', '#343e56'], rooms: ['Server Rack Row', 'AI Core', 'Cooling Room', 'Data Vault', 'Robot Assembly', 'Search History Archive', 'Firewall', 'Break Room'] },
      { name: 'Laundry Room of Doom', ground: ['#c8d0dc', '#d0d8e4', '#bcc4d0'], rock: ['#8a94a4', '#5a6474', '#2a3240'], lava: '#5ab8ff', lava2: '#e0f4ff', crust: '#3a6a9a', bg: '#10141c', brick: ['#a0aabb', '#6a7484', '#30384a'], floor: ['#b0b8c4', '#b8c0cc', '#a4acb8'], roof: ['#6a7a9a', '#8a9aba', '#3a4a6a'], stair: ['#d8e0ea', '#9aa4b4'], rooms: ['Lost Sock Pit', 'Lint Trap', 'Dryer Drum', 'Folding Table', 'Mountain of Towels', 'Bleach Shrine', 'Hamper Hoard', 'Iron Board'] },
    ],
    foes: { imp: { art: 'bot' }, slime: { art: 'laundry' }, bat: { art: 'drone' }, skel: { art: 'owner' }, brute: { art: 'mech' }, whelp: { art: 'sock' }, whelp_frost: { art: 'heel' }, whelp_gold: { art: 'note' } },
    bosses: { scorch: { name: 'THE LAUNDRY MONSTER · WASH CYCLE OF DOOM', short: 'LAUNDRY MONSTER', art: 'laundrymonster' },
      frost: { name: 'THE GIANT TALL BEAUTIFUL LADY', short: 'THE TALL LADY', art: 'tallady' },
      aurum: { name: 'NATASHA BEDDINGFIELD · THE UNWRITTEN BOSS', short: 'NATASHA', art: 'popstar' } },
    orbit: '🐈', friend: '🐈', chaserArt: 'banecat',
    weapons: ['mp5k', 'cards', 'shotguns', 'warhammer', 'sword', 'laserdot'], trees: ['headshot', 'trick', 'stall'],
    moves: { burst: { name: 'Ping', icon: '💻', c: ['#9aff9a', '#ffffff', '#3ac85a'], fx: 'hack', desc: 'knock back and hack every bot hit for 3s (+50% damage taken)' }, slam: { name: 'Cat Pounce', icon: '🐈' } },
    power: { kind: 'hack', name: 'HACK', icon: '💻', desc: 'Hack every bot on screen: frozen for 3.5s, +50% damage taken, +25% crit chance while hacked.' },
    perk: { name: 'Headshots Only', icon: '🎯', desc: '+15% crit chance and crits hit 3×. Body shots deal 15% less.', apply: (G, p) => { p.crit += 0.15; p.critMul += 1; p.dmgMul *= 0.85; } },
    story: {
      intro: [
        ['queen', 'Wheresscuba. Sit down. Breathe. I have some news, and I want you to process it calmly.'],
        ['casual', 'Where are my cats.'],
        ['queen', 'Sasha, Ollie and Tux are gone. The trail leads into the Warzone. Bots, drones… and a lot of laundry.'],
        ['princess', 'Bring them HOME! And find cat toys down there, I want to build the coolest cat beach ever.'],
        ['casual', 'Cook something, grab a blessing from R, then the WARZONE DROP portal. Headshots only.'],
      ],
      interlude: {
        dragons: [[['queen', 'The laundry monster is folded. Next is… her. Stay grounded, Wheresscuba.']], [['princess', 'The tall lady is down! Only Natasha left!'], ['casual', 'Release your inhibitions. Feel the rain on your skin.']]],
      },
    },
    relics: {
      sets: { printer: { name: 'Print Farm', icon: '🖨️', desc: '+18% damage every run.', apply: (G, p) => { p.dmgMul *= 1.18; } },
        kicks: { name: 'Sneakerhead', icon: '👟', desc: '+12% move speed and −20% dash cooldown, forever.', apply: (G, p) => { p.speed *= 1.12; p.dashCd *= 0.8; } },
        cats: { name: 'Crazy Cat Guy', icon: '🐈', desc: '+12% speed and +10% damage every run.', apply: (G, p) => { p.speed *= 1.12; p.dmgMul *= 1.1; } } },
      list: [
        { id: 'printer3d', cat: 'printer', icon: '🖨️', name: '3D Printer', desc: '+10% damage', apply: (G, p) => { p.dmgMul *= 1.1; } },
        { id: 'filament', cat: 'printer', icon: '🧵', name: 'Spool of Filament', desc: 'Bullets pierce +1', apply: (G, p) => { p.pierce++; } },
        { id: 'jordans', cat: 'kicks', icon: '👟', name: 'Grail Sneakers', desc: '+12% move speed', apply: (G, p) => { p.speed *= 1.12; } },
        { id: 'slides', cat: 'kicks', icon: '🩴', name: 'Beach Slides', desc: 'Dash cooldown −25%', apply: (G, p) => { p.dashCd *= 0.75; } },
        { id: 'sponge', cat: 'kicks', icon: '🧽', name: 'Yellow Sponge Plush', desc: '+20% XP. He\'s ready.', apply: (G, p) => { p.xpMul *= 1.2; } },
        { id: 'catnip', cat: 'cats', icon: '🌿', name: 'Catnip', desc: '+8% damage', apply: (G, p) => { p.dmgMul *= 1.08; } },
        { id: 'kitten', cat: 'cats', icon: '🐱', name: 'Another Cat', desc: '+25 max HP', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
        { id: 'laser', cat: 'cats', icon: '🔴', name: 'Laser Pointer', desc: '+10% crit chance', apply: (G, p) => { p.crit += 0.1; } },
      ],
    },
  },

  barnold: {
    blurb: 'Laser sword. Gets back up once a run.',
    name: 'Barnold', short: 'Barnold', icon: '🦅', color: '#3ac85a',
    tagline: 'Green plate, white eagle, laser sword that burns from green to red. The mustache only comes out in the dungeon.',
    look: { a: '#2a8a3a', aHi: '#4ac85a', aLo: '#145a20', t: '#e8e8e8', tHi: '#ffffff', tLo: '#8a9a8a', skin: '#7a4a2a', skinLo: '#5a3218', hair: '#141010', hairHi: '#2e2420', hairStyle: 'buzz', beard: 'none', mustache: 'dungeon', emblem: 'eagle', shirt: '#2a3a8a', shirt2: '#e8e8e8', boots: '#1a1a1a' },
    royals: { queen: { name: 'Queen <span class="scr">B</span>', title: 'Queen B', hair: '#4a2a14', dress: '#d84a6a', skin: '#d8a07a', short: true },
      princesses: [{ name: 'Princess <span class="scr">M</span>', hair: '#2a1a10', dress: '#ff9ad0' }, { name: 'Princess <span class="scr">N</span>', hair: '#2a1a10', dress: '#ffd23a' }] },
    words: { currency: { one: 'stuffed animal', many: 'stuffed animals', icon: '🧸' }, collect: { one: 'football', many: 'footballs', icon: '🏈' }, foe: { one: 'money goblin', many: 'money goblins' }, hub: 'Hall', hell: 'the Wonders', chaser: 'Golden Goblin',
      extra: { dragons: 'goblin bosses', dragon: 'goblin boss', 'Dragon': 'Goblin Boss', garden: 'Hall' } },
    modes: { hell: 'Wonders Run', golden: 'Goblin Chase', dragons: 'Stadium Showdown' },
    levelNames: { hell: ['Pyramids of Giza', 'The Great Wall', 'Colosseum of Coins', 'Gator Gulch', 'Toadstool Bog', 'The Dark Throne'], dragons: ['Showdown I · Big Money Goblin', 'Showdown II · The Angry Mechanic', 'Showdown III · The Police Chief'] },
    hub: { style: 'hall', grass: ['#5aa83a', '#62b240', '#56a036'], grassFx: ['#4a9030', '#78c450'], path: ['#b06a4a', '#9a5a3a', '#c88a6a'], hedge: ['#2f6a24', '#3a7e2c', '#24561c', '#1c4416'], patio: ['#a8a8a0', '#8a8a82'] },
    themes: [
      { name: 'Pyramids of Giza', ground: ['#d8b070', '#e0b878', '#ceA666'], rock: ['#c09050', '#8a6634', '#4a3418'], lava: '#3a8ad8', lava2: '#8ad0ff', crust: '#c0a060', bg: '#1a1206', brick: ['#d8b878', '#a08450', '#4a3a20'], floor: ['#b8945a', '#c09c62', '#ac8a50'], roof: ['#c8a060', '#e0c080', '#6a5030'], stair: ['#e8c890', '#b09060'], rooms: ['Pharaoh\'s Bank', 'Treasure Tomb', 'Scarab Hall', 'Sphinx Lounge', 'Mummy Laundry', 'Hieroglyph Library', 'Camel Stable', 'Sand Vault'] },
      { name: 'The Great Wall', ground: ['#6a7a5a', '#728262', '#627250'], rock: ['#9a9a8a', '#6a6a5a', '#34342a'], lava: '#3a9ad8', lava2: '#a0e0ff', crust: '#4a5a3a', bg: '#0e120a', brick: ['#a0a090', '#6a6a5a', '#30302a'], floor: ['#7a7a6a', '#848474', '#6e6e5e'], roof: ['#8a3a2a', '#b04a34', '#4a1a12'], stair: ['#b0b0a0', '#7a7a6a'], rooms: ['Watchtower', 'Dumpling Kitchen', 'Lantern Hall', 'Goblin Toll Booth', 'Dragon Kite Room', 'Tea House', 'Coin Counting Room', 'Bell Tower'] },
      { name: 'Colosseum of Coins', ground: ['#a08060', '#a88868', '#987858'], rock: ['#c8b8a0', '#8a7a64', '#3a3228'], lava: '#ffcf3a', lava2: '#fff2a0', crust: '#8a6a20', bg: '#120e08', brick: ['#d0c0a8', '#9a8a74', '#40382c'], floor: ['#a08a70', '#aa9478', '#968064'], roof: ['#a04a2a', '#c8603a', '#4a2010'], stair: ['#e0d0b8', '#a8987e'], rooms: ['Gold Hoard', 'Gladiator Gym', 'Coin Mint', 'Emperor\'s Box', 'Lion Den', 'Stuffed Animal Prize Booth', 'Tax Office', 'Snack Stand'] },
      null, null, // Gator Gulch and Toadstool Bog keep the swamp look
      { name: 'The Dark Throne', ground: ['#1a1622', '#1e1a28', '#16121c'], rock: ['#3a3448', '#221e2c', '#0e0a14'], lava: '#8a7aff', lava2: '#e0d8ff', crust: '#2a2240', bg: '#06040a', lavaF: 0.14, wallF: 0.14, brick: ['#4a4458', '#2a2636', '#120e18'], floor: ['#22202c', '#2a2634', '#1a1822'], roof: ['#3a2a5a', '#5a4a8a', '#120a22'], stair: ['#5a5468', '#34303e'], rooms: ['Throne Room', 'Tax Office of Doom', 'Lightning Lab', 'Cloak Closet', 'Goblin Payroll', 'Hall of Receipts', 'Hood Dry Cleaner', 'Royal Shredder'] },
    ],
    gauntlet: { name: 'Football Stadium', ground: ['#2a8a3a', '#329a42', '#24803a'], rock: ['#d8d8d8', '#8a8a8a', '#3a3a3a'], lava: '#ffffff', lava2: '#e8ffe8', crust: '#1a5a24', bg: '#0a120a', lavaF: 0.06, brick: ['#c8c8d0', '#8a8a94', '#3a3a44'], floor: ['#2a7a34', '#30843a', '#26702e'], roof: ['#2a3a8a', '#3a50b0', '#121a44'], stair: ['#e8e8e8', '#a8a8a8'], rooms: ['Locker Room', 'End Zone', 'Press Box', 'Concession Stand', 'Trophy Case', 'Coach\'s Office', 'Tunnel', 'Fifty Yard Line'] },
    foes: { imp: { art: 'goblin' }, slime: { art: 'coins' }, bat: { art: 'cashbat' }, skel: { art: 'banker' }, brute: { art: 'biggoblin' }, whelp: { art: 'cashwing' }, whelp_frost: { art: 'wrench' }, whelp_gold: { art: 'cruiser' } },
    bosses: { scorch: { name: 'BIG MONEY GOBLIN · HE SAYS JESUS ISN\'T GOD (HE IS WRONG)', short: 'BIG MONEY GOBLIN', art: 'goblinking' },
      frost: { name: 'THE ANGRY MECHANIC · $4,000 FOR AN OIL CHANGE', short: 'ANGRY MECHANIC', art: 'mechanic' },
      aurum: { name: 'THE ANGRY POLICE CHIEF · MEGA BOSS', short: 'POLICE CHIEF', art: 'chief' },
      // his own Wonders Run bosses (they replace the six swamp bosses; hp and damage stay the same)
      mossback: { name: 'MUMMY MONEYBAGS · WRAPPED IN RECEIPTS', short: 'MUMMY MONEYBAGS', art: 'mummybags', arrive: 'MUMMY MONEYBAGS UNWRAPS', fly: 0, mouth: 62, mud: '#d8b070', moves: { 1: ['spit', 'summon', 'roots'], 2: ['roots', 'swoop'], 3: ['volley', 'roots'] } },
      gnarlroot: { name: 'THE TOLL TROLL · YOU MUST PAY TO PASS', short: 'TOLL TROLL', art: 'tolltroll', arrive: 'THE TOLL TROLL BLOCKS THE WALL', fly: 0, mouth: 62, mud: '#9a9a8a' },
      hiss: { name: 'GOLDTOOTH THE GLADIATOR · CHAMPION OF COIN', short: 'GOLDTOOTH', art: 'goldtooth', arrive: 'GOLDTOOTH ENTERS THE ARENA', fly: 0, mouth: 62, mud: '#ffcf3a', moves: { 1: ['swoop', 'spit', 'swoop'], 2: ['summon', 'meteor'], 3: ['swoop', 'volley', 'swoop'] } },
      chomp: { name: 'THE LOAN SHARK · BITES ON INTEREST', short: 'LOAN SHARK', art: 'loanshark', arrive: 'THE LOAN SHARK WANTS HIS MONEY', fly: 0, mouth: 58, mud: '#4a7a9a' },
      croak: { name: 'PIGGY BANKZILLA · THE VAULT THAT OINKS', short: 'PIGGY BANKZILLA', art: 'piggybank', arrive: 'PIGGY BANKZILLA OINKS', fly: 2, mouth: 40, mud: '#ffcf3a' },
      muckmaw: { name: 'EMPEROR PALPATAX · THE DARK LORD OF TAXES', short: 'PALPATAX', art: 'emperor', arrive: 'EMPEROR PALPATAX HAS RETURNED', cut: 'emperor', fly: 4, mouth: 60, mud: '#9a8aff',
        moves: { 1: ['lightning', 'storm', 'summon', 'blink'], 2: ['lightning', 'volley', 'storm'], 3: ['lightning', 'storm', 'blink', 'lightning'] },
        phases: [['PALPATAX IS ANNOYED', 'More lightning!'], ['PALPATAX: SO. MUCH. POWER!', 'Lightning everywhere!']] } },
    orbit: '🏈', friend: '🧸',
    weapons: ['saber', 'blaster', 'rifle', 'eaglebow', 'baguette'], trees: ['scripture', 'prayer', 'service'],
    moves: { burst: { name: 'Holy Pulse', icon: '✨', c: ['#fff2a0', '#ffffff', '#ffd23a'], fx: 'heal', desc: 'knock back and heal 2 HP per goblin hit (up to 10)' }, slam: { name: 'Eagle Dive', icon: '🦅' } },
    power: { kind: 'prayer', name: 'PRAYER', icon: '🙏', desc: 'Kneel and pray: 2.5s untouchable, steady healing, and pulses of holy light. Double damage while it lasts.' },
    perk: { name: 'Substitutionary Atonement', icon: '✝️', desc: 'Get back up once every run. Acts of Service: +1 armour and goblins sometimes drop hearts.', apply: (G, p) => { G.revives++; p.armor += 1; p.heartDrop = 0.03; } },
    story: {
      intro: [
        ['queen', 'Barnold. The money goblins are back, and they took every stuffed animal in Philadelphia.'],
        ['princess', 'MY CAMEL. They took my camel. And the bunny. And the other bunny.'],
        ['casual', 'Not on my watch. Let me grab my laser sword. Green today. Red when it gets serious.'],
        ['queen', 'Eat, pray, then the WONDERS RUN portal. Bring footballs home for the girls and stuffed animals for the shop.'],
      ],
      interlude: {
        dragons: [[['casual', 'One down. The mechanic is next. I\'m not paying for blinker fluid.']], [['queen', 'The chief himself. Stay humble, stay kind, swing hard.']]],
      },
    },
    relics: {
      sets: { drip: { name: 'Drip', icon: '💎', desc: '+15% damage and +1 armour, forever.', apply: (G, p) => { p.dmgMul *= 1.15; p.armor += 1; } },
        world: { name: 'World Traveler', icon: '✈️', desc: '+12% move speed and +20% XP, forever.', apply: (G, p) => { p.speed *= 1.12; p.xpMul *= 1.2; } },
        studio: { name: 'Creative Studio', icon: '✏️', desc: 'Prayer charges 30% faster and lasts +2s.', apply: (G, p) => { p.rageGain *= 1.3; p.rageDur += 2; } } },
      list: [
        { id: 'necklace', cat: 'drip', icon: '💎', name: 'Diamond Necklace', desc: '+10% damage', apply: (G, p) => { p.dmgMul *= 1.1; } },
        { id: 'glove', cat: 'drip', icon: '🧤', name: 'Single White Glove', desc: '+12% attack speed', apply: (G, p) => { p.fireRate *= 1.12; } },
        { id: 'socks', cat: 'drip', icon: '🧦', name: 'Fresh Socks', desc: '+10% move speed', apply: (G, p) => { p.speed *= 1.1; } },
        { id: 'tickets', cat: 'world', icon: '🎫', name: 'Plane Tickets', desc: 'Dash cooldown −25%', apply: (G, p) => { p.dashCd *= 0.75; } },
        { id: 'baguette', cat: 'world', icon: '🥖', name: 'French Baguette', desc: '+25 max HP', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
        { id: 'camel', cat: 'world', icon: '🐫', name: 'Camel Plushie', desc: '+8% damage', apply: (G, p) => { p.dmgMul *= 1.08; } },
        { id: 'snowball', cat: 'world', icon: '❄️', name: 'Snowball', desc: 'Hits have a 6% chance to freeze', apply: (G, p) => { p.chill += 0.06; } },
        { id: 'pencil', cat: 'studio', icon: '✏️', name: 'Apple Pencil', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
        { id: 'grumpy', cat: 'studio', icon: '😾', name: 'Grumpy Cat Shirt', desc: '+1 armour', apply: (G, p) => { p.armor += 1; } },
      ],
    },
  },

  thrillhouse: {
    blurb: 'Beaten big foes become friends.', locked: 'Clear a Hell Run with any hero to unlock.',
    name: 'Thrillhouse', short: 'Thrillhouse', icon: '💎', color: '#c8ccd4',
    tagline: 'Silver knight, English teacher, six gem paths. Big zombies he beats become friends and wander off happy.',
    look: { a: '#a0a8b4', aHi: '#e0e6ee', aLo: '#5a6270', t: '#5ad8ff', tHi: '#c0f4ff', tLo: '#2a6a8a', skin: '#eba57c', skinLo: '#c27650', hair: '#5a3a20', hairHi: '#8a5a32', hairStyle: 'bald', beard: 'stub', stub: '#8a6a52', emblem: 'gem', core: '#3ae07a', shirt: '#8a2a3a', shirt2: '#f2efe6', boots: '#3a3a44' },
    royals: { queen: { name: 'Queen <span class="scr">J</span>', title: 'Queen J', hair: '#6a3a1a', dress: '#f4f4f8', ears: true },
      princesses: [{ name: 'Princess <span class="scr">J</span>', hair: '#6a3a1a', dress: '#4a8ad8' }, { name: 'Princess <span class="scr">D</span>', hair: '#6a3a1a', dress: '#e86aa8' }] },
    words: { currency: { one: 'friend made along the way', many: 'friends made along the way', icon: '🤝' }, collect: { one: 'book', many: 'books', icon: '📖' }, foe: { one: 'zombie', many: 'zombies' }, hub: 'castle', hell: 'the Manor', chaser: 'Golden Ghoul',
      extra: { dragons: 'villains', dragon: 'villain', 'Dragon': 'Villain' } },
    modes: { hell: 'Haunted Manor', golden: 'Ghoul Chase', dragons: 'Villain Parade' },
    levelNames: { hell: ['The Haunted Foyer', 'Pirate Grotto', 'Scrooge\'s Counting House'], dragons: ['Parade I · Big Scrooge', 'Parade II · The Sea Witch', 'Parade III · The Grinch'] },
    hub: { style: 'castle', grass: ['#dfe8f0', '#e8eff6', '#d6e0ea'], grassFx: ['#b8d0c0', '#ffffff'], path: ['#b0a8c0', '#9a92ac', '#cac4d8'], hedge: ['#2f5a3a', '#e8f0f8', '#244a2e', '#1c3a24'], patio: ['#8a7ab0', '#6a5a90'] },
    themes: [
      { name: 'The Haunted Foyer', ground: ['#59496f', '#685780', '#4d3e61'], rock: ['#9183a6', '#645572', '#392f45'], lava: '#5aff8a', lava2: '#d0ffd8', crust: '#2a6a3a', bg: '#241c30', brick: ['#a293b9', '#695878', '#392e45'], floor: ['#5e506f', '#6c5e7e', '#4d415d'], roof: ['#4a2a5a', '#6a3a80', '#22122a'], stair: ['#b4a5ce', '#776687'], rooms: ['Stretching Room', 'Ghost Ballroom', 'Séance Parlor', 'Endless Hallway', 'Attic of Brides', 'Library of Banned Books', 'Graveyard Choir', 'Teacher\'s Lounge'] },
      { name: 'Pirate Grotto', ground: ['#475e6b', '#536b78', '#3f535f'], rock: ['#859d9e', '#526a6b', '#2c4145'], lava: '#3a8ad8', lava2: '#a0e0ff', crust: '#1a4a6a', bg: '#20303a', brick: ['#98a998', '#5c7268', '#34453f'], floor: ['#646453', '#71715e', '#505044'], roof: ['#6a3a1a', '#8a5a2a', '#2a160a'], stair: ['#b7b69b', '#76765c'], rooms: ['Treasure Cave', 'Jail Cell (Dog Has Keys)', 'Captain\'s Quarters', 'Powder Magazine', 'Skull Rock', 'Rum-Free Snack Bar', 'Map Room', 'Card Table'] },
      { name: 'Scrooge\'s Counting House', ground: ['#5e5039', '#705e46', '#50422f'], rock: ['#aa9773', '#716046', '#3e3223'], lava: '#ffcf3a', lava2: '#fff2a0', crust: '#7a5a1a', bg: '#281e14', brick: ['#b6a37b', '#84704f', '#473a27'], floor: ['#716045', '#826e50', '#5f4e36'], roof: ['#5a1a1a', '#7a2a2a', '#2a0a0a'], stair: ['#cbb488', '#927a53'], rooms: ['Money Bin', 'Ledger Room', 'Coin Pool', 'Cold Office', 'Ghost of Christmas Past', 'Deck Box Vault', 'Candle Closet', 'Counting Desk'] },
    ],
    foes: { imp: { art: 'zombie' }, slime: { art: 'ghost' }, bat: { art: 'hbat' }, skel: { art: 'zombiegirl' }, brute: { art: 'bigzombie' }, whelp: { art: 'wisp' }, whelp_frost: { art: 'squid' }, whelp_gold: { art: 'giftbox' } },
    bosses: { scorch: { name: 'BIG SCROOGE · BAH, HUMBUG', short: 'BIG SCROOGE', art: 'scrooge' },
      frost: { name: 'THE EVIL SEA OCTOPUS QUEEN', short: 'OCTOPUS QUEEN', art: 'octoqueen' },
      aurum: { name: 'THE GRINCH · HEART TWO SIZES TOO SMALL', short: 'THE GRINCH', art: 'grinch' } },
    orbit: '🐿️', friend: '🙋',
    weapons: ['books', 'scissors', 'basketball', 'redpen', 'gemstaff', 'dice'], trees: ['amber', 'amethyst', 'emerald', 'ruby', 'sapphire', 'steel'],
    moves: { burst: { name: 'Shush!', icon: '📚', c: ['#c8ccd4', '#ffffff', '#7ad8ff'], fx: 'knock', desc: 'the library voice: knocks zombies twice as far' }, slam: { name: 'Plot Twist', icon: '📖' } },
    power: { kind: 'friends', name: 'FRIENDS', icon: '🙋', desc: 'Call your friends: five buddies circle you and bonk everything near. Double damage while they\'re here.' },
    perk: { name: 'Friends Along the Way', icon: '🤝', desc: 'Big zombies and elites you beat turn into friends and walk off happy: +1 friend (currency) and a small heal each.', apply: (G, p) => { p.friendly = true; } },
    story: {
      intro: [
        ['queen', 'Thrillhouse! The villains have taken over the Manor rides. Zombies everywhere, and they look SO sad.'],
        ['princess', 'Daddy, the big zombies are just lonely! Be nice to them after you beat them.'],
        ['casual', 'Gather round, class. Today\'s lesson: big scissors, flying books and basketballs. Six gem paths. Choose wisely.'],
        ['queen', 'Eat something, take a blessing and step into the HAUNTED MANOR portal. Bring books home for the castle library.'],
      ],
      interlude: {
        dragons: [[['princess', 'Scrooge is a friend now! The octopus queen is next!']], [['queen', 'The Grinch. Last one, Thrillhouse.']]],
      },
      lose: (r) => (['emerald', 'steel'].includes(r.tree) ? null : [['casual', '…Should have chose Emerald Steel.']]),
    },
    relics: {
      sets: { totems: { name: 'Totem Pole', icon: '🐿️', desc: '+20% damage every run.', apply: (G, p) => { p.dmgMul *= 1.2; } },
        gear: { name: 'Fully Sleeved', icon: '🎒', desc: '+1 card at every level-up, forever.', apply: (G, p) => { p.luck++; } } },
      list: [
        { id: 'squirrel', cat: 'totems', icon: '🐿️', name: 'Squirrel Totem', desc: '+8% damage', apply: (G, p) => { p.dmgMul *= 1.08; } },
        { id: 'rat', cat: 'totems', icon: '🐀', name: 'The Banned Rat', desc: '+15% damage. Banned for a reason.', apply: (G, p) => { p.dmgMul *= 1.15; } },
        { id: 'deckbox', cat: 'gear', icon: '🗃️', name: 'Deck Box', desc: '+1 armour', apply: (G, p) => { p.armor += 1; } },
        { id: 'backpack', cat: 'gear', icon: '🎒', name: 'Galactic Backpack', desc: '+40% pickup range', apply: (G, p) => { p.pickup *= 1.4; } },
        { id: 'novel', cat: 'gear', icon: '📕', name: 'Well-Loved Novel', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
      ],
    },
  },

  bbear: {
    blurb: 'Keytar, paint brush, butterflies. Bosses give up and become friends.', locked: 'Clear a Hell Run with any hero to unlock.',
    name: 'BBear', short: 'BBear', icon: '🦋', color: '#ff8a1a',
    tagline: 'Art teacher, classically trained pianist, caterpillar dad. Paint-splattered overalls, monarch wings and the biggest smile on the trail.',
    look: { a: '#3a6ab0', aHi: '#6a9ad8', aLo: '#22427a', t: '#ff8a1a', tHi: '#ffc06a', tLo: '#a04a0a', skin: '#f0c09a', skinLo: '#d0966a', hair: '#f4d35e', hairHi: '#fff0a0', hairStyle: 'short', beard: 'none', emblem: 'butterfly', wings: true, smile: true, paint: true, shirt: '#ff9a2a', shirt2: '#f8f4e8', boots: '#6a4a2a' },
    royals: { queen: { name: 'Queen <span class="scr">C</span>', title: 'Queen C', hair: '#6a3a1a', dress: '#3aa07a', glasses: true, book: true },
      princesses: [{ name: 'Princess <span class="scr">R</span>', hair: '#f4d35e', dress: '#ff9a2a', skin: '#fde2d0', eyes: '#3a7ac8' }] },
    words: { currency: { one: 'monarch butterfly', many: 'monarch butterflies', icon: '🦋' }, collect: { one: 'caterpillar', many: 'caterpillars', icon: '🐛' }, foe: { one: 'critter', many: 'critters' }, hub: 'trail', hell: 'the School', chaser: 'Golden Grizzly',
      extra: { dragons: 'yetis', dragon: 'yeti', 'Dragon': 'Yeti', 'Golden Duck Fountain': 'Butterfly Fountain', slay: 'befriend', slain: 'befriended', slew: 'befriended' } },
    modes: { hell: 'School Day', golden: 'Grizzly Chase', dragons: 'Summit Hike' },
    levelNames: { hell: ['The Art Room', 'The Music Room', 'The Library'], dragons: ['Summit I · Big Brown Bear', 'Summit II · The Abominable Snowman', 'Summit III · The Yeti King'] },
    hub: { style: 'trail', grass: ['#c8b860', '#d0c068', '#bcac56'], grassFx: ['#a89a48', '#e8d888'], path: ['#c89a6a', '#b0845a', '#dcb488'], hedge: ['#6a8a4a', '#8aa860', '#4e6a36', '#3a5228'], patio: ['#b07a4a', '#8a5a32'] },
    themes: [
      { name: 'The Art Room', ground: ['#e8dcc4', '#efe4cc', '#e0d4ba'], rock: ['#c8a880', '#8a6a48', '#3a2a1a'], lava: '#ff5ab0', lava2: '#ffd0f0', crust: '#a03a7a', bg: '#1a1012', brick: ['#d8c8b0', '#a08a70', '#4a3a2a'], floor: ['#c8b494', '#d0bc9c', '#bca888'], roof: ['#ff8a5a', '#ffb08a', '#8a3a1a'], stair: ['#f0e4cc', '#b8a488'], rooms: ['Pottery Wheel', 'Paint Closet', 'Kiln Room', 'Glitter Station', 'Easel Row', 'Clay Table', 'Crayon Vault', 'Gallery Wall'] },
      { name: 'The Music Room', ground: ['#3a3a5a', '#424262', '#343452'], rock: ['#7a6a9a', '#4a3e62', '#1c1628'], lava: '#5a8aff', lava2: '#c8dcff', crust: '#2a3a8a', bg: '#0a0a14', brick: ['#8a7aa8', '#544870', '#221c30'], floor: ['#6a4a2a', '#74522e', '#604224'], roof: ['#2a2a3a', '#f4f4f8', '#101018'], stair: ['#a89ac0', '#6a5e82'], rooms: ['Piano Corner', 'Drum Closet', 'Choir Risers', 'Recorder Storage', 'Practice Room', 'Sheet Music Shelf', 'Tuning Booth', 'Conductor\'s Podium'] },
      { name: 'The Library', ground: ['#5a3a2a', '#624230', '#523424'], rock: ['#8a6a4a', '#5a4430', '#241a10'], lava: '#ffcf3a', lava2: '#fff2a0', crust: '#8a6a1a', bg: '#120c06', brick: ['#9a7a5a', '#6a5038', '#2a1e14'], floor: ['#7a2a2a', '#843030', '#6e2424'], roof: ['#3a6a3a', '#5a8a4a', '#1a3a1a'], stair: ['#c0a078', '#806448'], rooms: ['Picture Book Nook', 'Reference Desk', 'Quiet Corner', 'Bean Bag Den', 'Atlas Aisle', 'Story Time Rug', 'Book Return', 'Caterpillar Terrarium'] },
    ],
    gauntlet: { name: 'Snowy Summit', ground: ['#e8eef8', '#f0f4fc', '#dce4f0'], rock: ['#a8b4c8', '#6a7890', '#2a3040'], lava: '#7ad0ff', lava2: '#e0f6ff', crust: '#3a7ab0', bg: '#0a0e16', lavaF: 0.06, brick: ['#c8d0e0', '#8a94aa', '#3a4254'], floor: ['#d0d8e8', '#d8e0ee', '#c4ccdc'], roof: ['#6a4a2a', '#8a6a3a', '#2a1a0a'], stair: ['#ffffff', '#b8c4d8'], rooms: ['Ranger Hut', 'Ice Cave', 'Cocoa Stand', 'Yeti Den', 'Lookout Point', 'Frozen Waterfall', 'Snowshoe Rack', 'Summit Cairn'] },
    foes: { imp: { art: 'bluejay' }, slime: { art: 'hive' }, bat: { art: 'bee' }, skel: { art: 'cub' }, brute: { art: 'bigbear' }, whelp: { art: 'crow' }, whelp_frost: { art: 'owl' }, whelp_gold: { art: 'hornet' } },
    bosses: { scorch: { name: 'BIG BROWN BEAR · JUST WANTS A HUG', short: 'BIG BROWN BEAR', art: 'grizzly' },
      frost: { name: 'THE ABOMINABLE SNOWMAN · COLD HANDS, WARM HEART', short: 'ABOMINABLE SNOWMAN', art: 'yeti' },
      aurum: { name: 'THE YETI KING · TOO COOL FOR SCHOOL', short: 'YETI KING', art: 'yetiking' } },
    orbit: '🐛', friend: '🦋',
    weapons: ['keytar', 'brush', 'butterflies', 'bugnet'], trees: ['wings', 'cocoon', 'kindness'],
    moves: { burst: { name: 'Paint Splash', icon: '🎨', c: ['#ff7ab0', '#7ad8ff', '#ffcf4a'], fx: 'daze', desc: 'a splash of paint that knocks back and dazes' }, slam: { name: 'Monarch Drop', icon: '🦋' } },
    power: { kind: 'friends', name: 'KINDNESS', icon: '💛', desc: 'Kill with kindness: five butterfly friends circle you and bonk everything near. Double damage while they\'re here.' },
    perk: { name: 'Too Nice to Beat', icon: '😊', desc: 'Big critters and elites you beat give up and become friends: +1 butterfly (currency) and a small heal each. +15% XP.', apply: (G, p) => { p.friendly = true; p.xpMul *= 1.15; } },
    story: {
      intro: [
        ['princess', 'BBear! Our caterpillars got out of the bug barn and crawled all the way into the School!'],
        ['queen', 'Birds and bees and bears have moved into the classrooms, and the birds look hungry. Bring every caterpillar home.'],
        ['casual', 'Nobody eats a caterpillar on my watch. Grab my keyboard, a brush, and the biggest smile I own.'],
        ['queen', 'Cook something, take a blessing, then the SCHOOL DAY portal. And wear sunscreen. It\'s a sunny one.'],
      ],
      interlude: {
        dragons: [[['princess', 'The bear just wanted a hug! The snowman is next!']], [['casual', 'The Yeti King. I bet he\'s just lonely up there.'], ['queen', 'Be your nice self. It works every time.']]],
      },
    },
    relics: {
      sets: { symphony: { name: 'Symphony', icon: '🎼', desc: '+15% attack speed and +15% damage, forever.', apply: (G, p) => { p.fireRate *= 1.15; p.dmgMul *= 1.15; } },
        nature: { name: 'Caterpillar Keeper', icon: '🐛', desc: '+1.5 HP/s regen and +25 max HP, forever.', apply: (G, p) => { p.regen += 1.5; p.maxHp += 25; p.hp += 25; } },
        heart: { name: 'Art Teacher', icon: '🎨', desc: 'Kindness charges 30% faster and lasts +2s, +20% XP.', apply: (G, p) => { p.rageGain *= 1.3; p.rageDur += 2; p.xpMul *= 1.2; } } },
      list: [
        { id: 'grandpiano', cat: 'symphony', icon: '🎹', name: 'Grand Piano', desc: '+10% damage', apply: (G, p) => { p.dmgMul *= 1.1; } },
        { id: 'baton', cat: 'symphony', icon: '🪄', name: 'Symphony Conductor\'s Baton', desc: '+12% attack speed', apply: (G, p) => { p.fireRate *= 1.12; } },
        { id: 'bugbarn', cat: 'nature', icon: '🐛', name: 'Bug Barn', desc: '+25 max HP', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
        { id: 'milkweed', cat: 'nature', icon: '🌱', name: 'Milkweed Sprout', desc: '+1 HP/s regen', apply: (G, p) => { p.regen += 1; } },
        { id: 'mystery', cat: 'heart', icon: '🖼️', name: 'A Drawing of… Something', desc: 'Not sure what it is, but it\'s art. +20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
        { id: 'smile', cat: 'heart', icon: '😁', name: 'Winning Smile', desc: '+1 armour. Hard to stay mad at.', apply: (G, p) => { p.armor += 1; } },
        { id: 'storybook', cat: 'heart', icon: '📖', name: 'Favourite Book', desc: '+10% move speed', apply: (G, p) => { p.speed *= 1.1; } },
      ],
    },
  },
};
export const ORDER = ['dacius', 'twobeard', 'kenny', 'barnold', 'thrillhouse', 'bbear'];

// A hero with `locked` opens once any hero (any profile) has cleared a Hell Run, or with their own code (HERO_CODES in save.js).
export const heroOpen = (id, peek) => !CHARACTERS[id].locked || !!(meta.heroes && meta.heroes[id]) || ORDER.some((h) => (peek(h).wins || 0) > 0);

export let CH = CHARACTERS.dacius;
export function selectCH(id) { CH = CHARACTERS[id] || CHARACTERS.dacius; return CH; }

// ── word reskin: every banner, toast, dialogue and panel passes through tr() ──
const caseForms = (k, v) => {
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), title = (s) => s.replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase());
  return [[k, v], [cap(k), cap(v)], [title(k), title(v)], [k.toUpperCase(), v.toUpperCase()]];
};
let trRe = null, trMap = null;
export function buildWords() {
  trRe = null; trMap = {};
  if (CH.id === 'dacius') return;
  const w = CH.words, pairs = [
    ['Dacius Rage', CH.name], ['Dacius', CH.short],
    ['golden ducks', w.collect.many], ['golden duck', w.collect.one], ['ducks', w.collect.many], ['duck', w.collect.one],
    ['demons', w.foe.many], ['demon', w.foe.one], ['dragon scales', w.currency.many], ['dragon scale', w.currency.one], ['scales', w.currency.many], ['scale', w.currency.one],
    ['Hell Run', CH.modes.hell], ['Golden Chase', CH.modes.golden], ['Dragon Gauntlet', CH.modes.dragons], ['Golden Demon', w.chaser],
    ['Hell', w.hell], ['garden', w.hub], ['the Queen', CH.royals.queen.title], ["Queen's", CH.royals.queen.title + "'s"],
  ];
  for (const [k, v] of Object.entries(w.extra || {})) pairs.unshift([k, v]);
  for (const [k, v] of pairs) for (const [a, b] of caseForms(k, v)) if (!(a in trMap)) trMap[a] = b;
  trMap['🐲'] = w.currency.icon; trMap['🐤'] = w.collect.icon;
  const keys = Object.keys(trMap).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  trRe = new RegExp(`(?<![A-Za-z])(${keys.join('|')})(?![A-Za-z])`, 'g');
}
export function tr(s) {
  if (!trRe || s == null) return s;
  return String(s).split(/(<[^>]*>)/).map((part) => (part.startsWith('<') ? part : part.replace(trRe, (m) => trMap[m]))).join('');
}
for (const id of ORDER) CHARACTERS[id].id = id;

// Fellowship: every OTHER hero who has slain a boss in their own save adds +4% damage for everyone.
export function fellowship(peek) {
  return ORDER.filter((id) => id !== CH.id && (peek(id).dragonKills || 0) > 0).length;
}
