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
  // the other events (calendar.js). look.hat is drawn by HATS in partyart.js
  viking: { name: 'Birthday Viking', icon: '🪓', desc: 'Horned helmet, sea-blue plate and no indoor voice.', holiday: 'twobeard', gear: 'hit', look: { a: '#3a6ac0', aHi: '#7aa8f0', aLo: '#1c3a78', t: '#ffd24c', tHi: '#fff3b0', tLo: '#a8741a', core: '#9af0ff', boots: '#4a2a1a', shirt: '#8a5a32', shirt2: '#e8dcc0', hat: 'viking' } },
  partyking: { name: 'Party Animal', icon: '🥳', desc: 'Pointy hat, purple plate, northern-lights trim. The party does not start without you.', holiday: 'twobeard', gear: 'hustle', look: { a: '#7a3ad0', aHi: '#b48aff', aLo: '#43187a', t: '#5affc8', tHi: '#d0fff0', tLo: '#1c9a78', core: '#ffd24c', boots: '#2a1040', shirt: '#ff5a7a', shirt2: '#ffd24c', hat: 'party' } },
  cupid: { name: 'Cupid Costume', icon: '🪽', desc: 'Halo, laurels and two very small wings. They are not for flying.', holiday: 'love', gear: 'hustle', look: { a: '#fff0f4', aHi: '#ffffff', aLo: '#d8a8bc', t: '#ff5a7a', tHi: '#ffb0c4', tLo: '#a82048', core: '#ff5a7a', boots: '#c8901e', shirt: '#ffffff', shirt2: '#ffc0d0', hat: 'laurel' } },
  heartthrob: { name: 'Heartthrob', icon: '😍', desc: 'Pink shades, pink plate, hearts on springs. Ducks swoon. Demons blush.', holiday: 'love', gear: 'hit', look: { a: '#d83a8a', aHi: '#ff8ac8', aLo: '#7a1650', t: '#ffffff', tHi: '#ffffff', tLo: '#c8a0b8', core: '#ffe0f0', boots: '#4a1238', shirt: '#2a1428', shirt2: '#ff8ac8', hat: 'hearts' } },
  leprechaun: { name: 'Leprechaun', icon: '🎩', desc: 'Green coat, gold buckles, big hat, ginger beard. You will not say where the gold is.', holiday: 'irish', gear: 'hustle', look: { a: '#2c9a4a', aHi: '#6ad86a', aLo: '#175a2a', t: '#ffd24c', tHi: '#fff3b0', tLo: '#a8741a', core: '#c4ee6c', boots: '#1d1420', shirt: '#1f5e30', shirt2: '#fbf6ea', hat: 'leprechaun' } },
  potofgold: { name: 'Walking Pot o’ Gold', icon: '💰', desc: 'A cauldron for a hat and gold from head to toe. Leprechauns stare.', holiday: 'irish', gear: 'hit', look: { a: '#e0a820', aHi: '#ffe98a', aLo: '#8a5a08', t: '#3e3e50', tHi: '#8a8aa4', tLo: '#1d1d28', core: '#5cc44c', boots: '#2a2a36', shirt: '#2a2a36', shirt2: '#ffd24c', hat: 'pot' } },
  rainbowsuit: { name: 'Somewhere Over', icon: '🌈', desc: 'You are wearing a whole rainbow. It suits you.', holiday: 'irish', gear: 'hustle', look: { a: '#5ab4ff', aHi: '#c0e8ff', aLo: '#2a62b0', t: '#ff90c4', tHi: '#ffe04a', tLo: '#ac66f2', core: '#ffffff', boots: '#5cc44c', shirt: '#ff5a4a', shirt2: '#ffe04a', hat: 'rainbow' } },
  fairy: { name: 'Garden Fairy', icon: '🧚', desc: 'Flower crown, gossamer wings, pink plate. Grants wishes. Some of them are explosions.', holiday: 'queen', gear: 'hustle', look: { a: '#ff9ad0', aHi: '#ffd8ec', aLo: '#b84a88', t: '#8ae07a', tHi: '#d8ffc8', tLo: '#3f8a4a', core: '#fff6c0', boots: '#c8608a', shirt: '#b8f0c0', shirt2: '#ffffff', hat: 'fairy' } },
  wizard: { name: 'Storybook Wizard', icon: '🧙', desc: 'Star-covered hat, midnight robes and no idea what half the spells do.', holiday: 'queen', gear: 'hit', look: { a: '#4a2aa0', aHi: '#8a6af0', aLo: '#24125a', t: '#ffd24c', tHi: '#fff3b0', tLo: '#a8741a', core: '#c8a0ff', boots: '#2a1a4a', shirt: '#5a3ac0', shirt2: '#ffcf7a', hat: 'wizard' } },
  devilsuit: { name: 'Handsome Devil', icon: '😈', desc: 'Horns, black plate, molten trim. It is only a costume. Mostly.', holiday: 'ragefest', gear: 'hit', look: { a: '#2a1a24', aHi: '#5a3a48', aLo: '#120810', t: '#ff4a1a', tHi: '#ffb04a', tLo: '#8a1c0a', core: '#ffcf4a', boots: '#120810', shirt: '#a82020', shirt2: '#ff7a3a', hat: 'devil' } },
  lionheart: { name: 'Lionheart', icon: '🦁', desc: 'A golden mane and golden plate. He is not a tame duck-rescuer, but he is good.', holiday: 'ragefest', gear: 'hustle', look: { a: '#d89a2a', aHi: '#ffd87a', aLo: '#8a5410', t: '#c42a38', tHi: '#ff7a6a', tLo: '#7a1420', core: '#ffffff', boots: '#6a3a18', shirt: '#8a1c2a', shirt2: '#ffd24c', hat: 'lion' } },
};
// Hero Colours: every hero's own armour colours (from: hero id). Wearing them lends that hero's signature weapon (weapons.js borrowed).
for (const [id, c] of Object.entries(CHARACTERS)) {
  const L = c.look, look = {}; for (const k of ['a', 'aHi', 'aLo', 't', 'tHi', 'tLo', 'core']) if (L[k]) look[k] = L[k];
  SKINS['hc_' + id] = { name: `${c.short} Colours`, icon: c.icon, desc: `${c.short}'s armour colours. Wear them to carry ${WEAPONS[c.weapons[0]].name}.`, look, from: id, cost: 250 };
}
for (const s of Object.values(SKINS)) if (s.gear) s.desc += ' ' + gearLine(s.holiday, s.gear);
for (const [hero, st] of Object.entries(STORY)) SKINS[st.skin.id] = { ...st.skin, cost: 0, hero, story: true };
