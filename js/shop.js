// Armour skins traded for the hero's currency at the armour stand (panels.js armoury, Looks tab).
// Trading Post weapons are WEAPONS entries with a `shop: { cost }` field (weapons.js).
// Skin fields: name, icon, desc, cost, look: colours merged over the hero's look (characters.js look fields:
//   a aHi aLo = armour, t tHi tLo = trim, core = emblem glow). 'default' is the hero's own colours.
import { STORY } from './story.js';
import { CHARACTERS } from './characters.js';
import { WEAPONS } from './weapons.js';
import { gearLine } from './holidays.js';

// Story skins (hero, story: true) come from story.js: one per hero, granted for finishing that hero's story.
// `holiday: id`: an event costume, unlocked through that event's pass or merchant (holidays.js). look.hat / look.santaBeard are drawn in sprites.js head().
// `gear`: holiday gear, only while its event is on (holidays.js): 'hit' = extra damage (GEAR_BONUS), 'hustle' = faster feet and skills (HUSTLE).
export const SKINS = {
  default: { name: 'Classic', icon: '⭐', desc: 'Your hero\'s own colours.', cost: 0 },
  swamp: { name: 'Swamp Camo', icon: '🐊', desc: 'Mossy green plate with mud-brown trim. Gators think you are a log.', cost: 15, look: { a: '#3a6a2a', aHi: '#5a9a3a', aLo: '#1e3a14', t: '#8a6a3a', tHi: '#b8945a', tLo: '#4a3418', core: '#9aff5a' } },
  frost: { name: 'Frost Knight', icon: '❄️', desc: 'Ice-blue armour with silver trim. Very cool. Literally.', cost: 20, look: { a: '#5ab0e0', aHi: '#a0e0ff', aLo: '#2a6a9a', t: '#d8e0e8', tHi: '#ffffff', tLo: '#8a96a4', core: '#e0ffff' } },
  midnight: { name: 'Midnight', icon: '🌙', desc: 'Black plate, purple glow. Sneaky.', cost: 20, look: { a: '#24202e', aHi: '#4a4258', aLo: '#100c16', t: '#8a4ad0', tHi: '#c08aff', tLo: '#4a1a7a', core: '#c05aff' } },
  party: { name: 'Party Pink', icon: '🎀', desc: 'Bubblegum armour with sparkly gold trim. Princess approved.', cost: 25, look: { a: '#e85aa0', aHi: '#ff9ad0', aLo: '#a02a6a', t: '#ffcf3a', tHi: '#fff3a0', tLo: '#a07a10', core: '#ffffff' } },
  gold: { name: 'Solid Gold', icon: '👑', desc: 'Every piece polished gold. Blinding. Expensive.', cost: 60, look: { a: '#e0a820', aHi: '#ffe07a', aLo: '#8a5a08', t: '#fff3a0', tHi: '#ffffff', tLo: '#c08a10', core: '#ffffff' } },
  santa: { name: 'Santa Suit', icon: '🎅', desc: 'Red suit, fluffy trim, bobble hat and one very large beard.', holiday: 'christmas', gear: 'hit', look: { a: '#d02a2a', aHi: '#ff6a5a', aLo: '#8a1418', t: '#f4f0ea', tHi: '#ffffff', tLo: '#b8b4c0', core: '#ffd24c', boots: '#1d1420', shirt: '#d02a2a', shirt2: '#f4f0ea', hat: 'santa', santaBeard: true } },
  elf: { name: 'Elf Uniform', icon: '🧝', desc: 'Workshop green with gold buttons and a pointy hat that jingles.', holiday: 'christmas', gear: 'hustle', look: { a: '#2c9a4a', aHi: '#6ad86a', aLo: '#175a2a', t: '#ffd24c', tHi: '#fff3b0', tLo: '#a8741a', core: '#e03c32', boots: '#8a1418', shirt: '#2c9a4a', shirt2: '#e03c32', hat: 'elf' } },
};
// Hero Colours: every hero's own armour colours (from: hero id). Wearing them lends that hero's signature weapon (weapons.js borrowed).
for (const [id, c] of Object.entries(CHARACTERS)) {
  const L = c.look, look = {}; for (const k of ['a', 'aHi', 'aLo', 't', 'tHi', 'tLo', 'core']) if (L[k]) look[k] = L[k];
  SKINS['hc_' + id] = { name: `${c.short} Colours`, icon: c.icon, desc: `${c.short}'s armour colours. Wear them to carry ${WEAPONS[c.weapons[0]].name}.`, look, from: id, cost: 250 };
}
for (const s of Object.values(SKINS)) if (s.gear) s.desc += ' ' + gearLine(s.holiday, s.gear);
for (const [hero, st] of Object.entries(STORY)) SKINS[st.skin.id] = { ...st.skin, cost: 0, hero, story: true };
