// Main weapons. Picked at the portal after the skill tree. Each has an auto attack, a special (F)
// and an ultimate (R) that charges from kills. The behaviour lives in game.js (search "weapon").
// Fields: name, icon, desc, base(p) stat changes, spec { name, icon, cd }, ult { name, icon },
// unlock: { desc, cost (🐲 scales to buy early), auto(save) true when earned for free }.
export const WEAPONS = {
  minigun: {
    name: 'Gerald the Minigun', icon: '🔫', color: '#ffb02e',
    desc: 'Long range. Aims itself. Every bullet card makes it scarier.',
    base: () => {},
    spec: { name: 'Buckshot Blast', icon: '💥', cd: 5, desc: 'A wide shotgun cone of heavy pellets' },
    ult: { name: 'Duck Airstrike', icon: '🦆', desc: 'Explosive rubber ducks rain on every demon nearby' },
  },
  fists: {
    name: 'Gatling Gauntlets', icon: '🥊', color: '#ff4a4a',
    desc: 'Melee. Rapid-fire punches hit everything in front of you. Tougher armour. Bullet cards = more punch damage.',
    base: (p) => { p.maxHp += 25; p.hp += 25; p.armor += 1; p.speed *= 1.06; },
    spec: { name: 'Rocket Uppercut', icon: '🚀', cd: 5, desc: 'Rocket forward and uppercut a crowd into orbit' },
    ult: { name: 'Thousand Fist Fury', icon: '👊', desc: '3 seconds of untouchable punching frenzy' },
    unlock: { desc: 'Clear level 1 of a Hell Run', cost: 15, auto: (s) => s.bestLevel >= 1 },
  },
  hammer: {
    name: 'Hellhammer', icon: '🔨', color: '#c08aff',
    desc: 'Melee AoE. Slow, huge smashes that flatten whole crowds. Heaviest armour. Area cards make it bigger.',
    base: (p) => { p.maxHp += 40; p.hp += 40; p.armor += 2; p.speed *= 0.95; },
    spec: { name: 'Leap Slam', icon: '🌋', cd: 7, desc: 'Leap at the demons and crater the ground' },
    ult: { name: 'Earthquake', icon: '🌍', desc: 'Six rolling shockwaves knock everything flying' },
    unlock: { desc: 'Slay any dragon', cost: 30, auto: (s) => s.dragonKills >= 1 },
  },
};
export const weaponOpen = (save, id) => !WEAPONS[id].unlock || !!save.weapons[id] || WEAPONS[id].unlock.auto(save);
// cards for the portal picker
export function weaponCards(save) {
  return Object.entries(WEAPONS).filter(([id]) => weaponOpen(save, id)).map(([id, w]) => ({
    id, rar: 'weapon', icon: w.icon, name: w.name, color: w.color, max: 1,
    desc: `${w.desc}<br><small>${w.spec.icon} <b>F</b> ${w.spec.name} · ${w.ult.icon} <b>R</b> ${w.ult.name}</small>`,
  }));
}
