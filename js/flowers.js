// Garden flowers. `at` = golden ducks delivered to Princess A before this species blooms.
// Once a flower blooms, Princess A makes a WISH for it: a challenge that pays 🐲 scales.
// When every flower blooms you can REPLANT the garden for a ⭐ Garden Star (prestige): ducks and wishes
// reset, every star gives +10% golden ducks and +5% damage forever.
// Add a flower: append { n: name, at, c: petal colour, m: centre colour, big?, tall?, wish: { desc, reward, check(run, save) } }.
// `run` is the result object from Game.finish() (mode, result, level, kills, ducks, explore, relics, dragons, weapon, ults, mealRar, heat, time).
import { CH } from './characters.js';
import { WEAPONS } from './weapons.js';
// two wishes ask for the hero's own 2nd and 3rd weapons (Dacius: Gatling Gauntlets, Hellhammer)
export const FLOWERS = [
  { n: 'Daisy', at: 0, c: '#ffffff', m: '#ffe14a', wish: { desc: 'Finish any run', reward: 1, check: () => true } },
  { n: 'Tulip', at: 5, c: '#ff4a6a', m: '#ff9ab0', wish: { desc: 'Rescue 5 golden ducks in one run', reward: 2, check: (r) => r.ducks >= 5 } },
  { n: 'Bluebell', at: 15, c: '#6a8aff', m: '#c8d4ff', wish: { desc: 'Explore 60% of a level', reward: 2, check: (r) => r.explore >= 0.6 } },
  { n: 'Rose', at: 30, c: '#e0203a', m: '#900a1a', wish: { desc: 'Slay 400 demons in one run', reward: 3, check: (r) => r.kills >= 400 } },
  { n: 'Sunflower', at: 50, c: '#ffcc22', m: '#6a3a10', big: true, wish: { desc: 'Use 3 ultimates in one run', reward: 3, check: (r) => r.ults >= 3 } },
  { n: 'Lavender', at: 75, c: '#b080ff', m: '#8050d0', tall: true, wish: { desc: 'Eat a rare (blue) or better meal, then clear a level', reward: 3, check: (r) => r.mealRar && r.mealRar !== 'common' && r.level >= 2 } },
  { n: 'Hellbloom', at: 110, c: '#ff6a1a', m: '#ffe040', wish: { desc: 'Find a relic', reward: 4, check: (r) => r.relics.length >= 1 } },
  { n: 'Duck Lily', at: 150, c: '#ffd23a', m: '#ff8a1a', big: true, wish: { desc: 'Rescue 25 golden ducks in one run', reward: 5, check: (r) => r.ducks >= 25 } },
  { n: 'Dragon Snap', at: 220, c: '#d040ff', m: '#40ffb0', tall: true, wish: { desc: 'Slay a dragon', reward: 6, check: (r) => r.dragons >= 1 } },
  { n: 'Moon Orchid', at: 300, c: '#e8e0ff', m: '#7a5aff', wish: { get desc() { return `Clear a level with the ${WEAPONS[CH.weapons[1]].name}`; }, reward: 6, check: (r) => r.weapon === CH.weapons[1] && (r.level >= 2 || r.result === 'win') } },
  { n: 'Ember Poppy', at: 400, c: '#ff3a1a', m: '#2a0a0a', big: true, wish: { desc: 'Survive 2:00 in the Golden Chase', reward: 7, check: (r) => r.mode === 'golden' && r.time >= 120 } },
  { n: 'Crown Peony', at: 520, c: '#ff9ad0', m: '#ffe14a', big: true, wish: { get desc() { return `Slay a dragon with the ${WEAPONS[CH.weapons[2]].name}`; }, reward: 8, check: (r) => r.weapon === CH.weapons[2] && r.dragons >= 1 } },
  { n: 'Rainbow Rose', at: 700, c: '#ff5aa0', m: '#5affe0', tall: true, wish: { desc: 'Win a Hell Run on Tier 1 or hotter', reward: 10, check: (r) => r.mode === 'hell' && r.result === 'win' && r.heat >= 1 } },
];
export const gardenDone = (n) => n >= FLOWERS[FLOWERS.length - 1].at;
