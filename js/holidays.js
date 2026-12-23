// Holiday events: when they run, the season pass, the holiday merchant's stock and your progress. Data + rules, no drawing.
// Nothing has to be switched on or off: an event opens and closes by the date on the player's device, every year.
// Test any date with ?debug&holiday=christmas (forces it on) or ?debug&holiday=off, plus &variant=0|1 for an event's two versions.
// Christmas is below; the other five (Twobeard, Love, Irish, Queen, Dacius) are in calendar.js, each with two versions (`vars`) that alternate years.
//
// HOLIDAYS[id]: name, icon, from/to [month, day] (both days included; may run over New Year), theme col,
//   xp / cash { name, icon } (pass XP and the merchant's money), mode (the event portal's MODES key), modeName,
//   pass: one reward per tier, shop: what the merchant sells, lines: what he mutters. lair: the event mode's name in a sentence.
// Rewards: { cash: n } { scales: n } { ducks: n } { ing: [id, n] } { weapon: id } { skin: id }
// Progress is shared by every hero (save.js `meta.hol`). What you unlock is yours for good (`meta.holOwn`), event or not.
// The rest of an event is tagged with its id: cards (holidaycards.js `holiday`), weapons (weapons.js), skins (shop.js).
import { save, persist, meta, persistMeta } from './save.js';
import { EVENTS } from './calendar.js';

export const HOLIDAYS = {
  christmas: {
    name: 'Merry Duckmas', icon: '🎄', from: [12, 10], to: [12, 31], col: '#e03c32', col2: '#2c9a4a',
    xp: { name: 'Cheer', icon: '🌟' }, cash: { name: 'Candy Canes', icon: '🍬' },
    mode: 'yule', modeName: 'CHRISTMAS LAIR', lair: 'Christmas Lair', won: 'Christmas Is Saved!', fx: 'snow', sub: 'Five rooms, five bosses',
    merchant: 'Mr Tentacle Face, Agent of the North', label: 'HOLIDAY CART', mini: '#0a2a1a',
    hi: 'I am Mr Tentacle Face. I bring gifts from the far, far North. Play any mode for 🌟 Cheer and 🍬 Candy Canes. My portal pays double.',
    pass: [
      { cash: 25 }, { ducks: 5 }, { weapon: 'snowcannon' }, { scales: 15 }, { skin: 'santa' },
      { cash: 40 }, { ing: ['steak', 3] }, { weapon: 'ornaments' }, { scales: 25 }, { cash: 60 },
      { ducks: 10 }, { weapon: 'gingerfists' }, { scales: 35 }, { cash: 60 }, { skin: 'elf' },
      { ing: ['phoenix', 2] }, { weapon: 'jinglebell' }, { scales: 50 }, { cash: 100 }, { weapon: 'candycane' },
    ],
    shop: [
      { id: 'w_snowcannon', weapon: 'snowcannon', cost: 90 }, { id: 'w_ornaments', weapon: 'ornaments', cost: 100 }, { id: 'w_gingerfists', weapon: 'gingerfists', cost: 110 },
      { id: 'w_jinglebell', weapon: 'jinglebell', cost: 120 }, { id: 'w_candycane', weapon: 'candycane', cost: 140 },
      { id: 's_santa', skin: 'santa', cost: 120 }, { id: 's_elf', skin: 'elf', cost: 90 },
      { id: 'g_scales', scales: 10, cost: 20 }, { id: 'g_ducks', ducks: 3, cost: 20 }, { id: 'g_steak', ing: ['steak', 2], cost: 25 },
    ],
    lines: [
      'I come from the North. Or the North comes from me. It is… unclear.',
      'My will is not my own. It belongs to the one who checks the list. Twice.',
      'Do not be alarmed by the tentacles. They are only cold.',
      'Your candy canes are… acceptable. I do not eat them. I do not know why I said that.',
      'He sees you when you are sleeping. I have asked him to stop.',
      'These gifts were not stolen from elves. Please do not ask the elves.',
      'I may leave at any moment. On the thirty-first, precisely.',
      'So much cheer. It burns. Would you like to buy a hat?',
      'There is a duck within every snowflake. Look closer. Closer. No.',
    ],
  },
  ...EVENTS,
};

// ── holiday gear: the event's weapons (weapons.js `holiday`) and its outfits (shop.js `gear`) ──
// While their event is on, each 'hit' piece (event weapons, the Santa Suit) adds GEAR_BONUS damage to every foe in the event's lair
// and to bosses in any mode (+50% for suit + weapon). A 'hustle' outfit (the Elf Uniform) instead gives HUSTLE: quicker feet,
// dash and special. Worked out once per run in game.js (`G.gear`, `G.gearLair`, `G.hustle`).
export const GEAR_BONUS = 0.25;
export const HUSTLE = { speed: 0.15, cd: 0.2 };
export const gearLine = (id, kind = 'hit') => kind === 'hustle'
  ? `Event bonus: +${Math.round(HUSTLE.speed * 100)}% move speed, and dash and special recharge ${Math.round(HUSTLE.cd * 100)}% faster while ${HOLIDAYS[id].name} is on.`
  : `Event bonus: +${Math.round(GEAR_BONUS * 100)}% damage in the ${HOLIDAYS[id].lair} and to every boss while ${HOLIDAYS[id].name} is on.`;

// ── the calendar ──
const DAY = 864e5, q = new URLSearchParams(location.search), force = q.has('debug') ? q.get('holiday') : null, forceV = q.has('debug') && q.has('variant') ? +q.get('variant') : null;
// The season a date falls in: { on, y (the year it starts in), end } for one holiday.
export function season(id, now = new Date()) {
  const h = HOLIDAYS[id], at = (y, [m, d], plus = 0) => new Date(y, m - 1, d + plus).getTime(), t = now.getTime();
  const wrap = h.to[0] * 100 + h.to[1] < h.from[0] * 100 + h.from[1];
  for (const y of [now.getFullYear(), now.getFullYear() - 1]) {
    const a = at(y, h.from), b = at(y + (wrap ? 1 : 0), h.to, 1); // ends at midnight after the last day
    if (t >= a && t < b) return { on: !force || force === id, y, end: b };
  }
  return force === id ? { on: true, y: now.getFullYear(), end: t + 10 * DAY } : { on: false, y: now.getFullYear(), end: 0 };
}
// Which of an event's two versions this year gets: 0 in odd years, 1 in even ones.
export const variantOf = (id, y = season(id).y) => (HOLIDAYS[id].vars ? forceV ?? (y + 1) % 2 : 0);
export function dress(id) { const h = HOLIDAYS[id], v = variantOf(id); if (h.vars && h.v !== v) Object.assign(h, h.vars[v], { v }); return h; } // lays this year's version over the event
for (const id in HOLIDAYS) dress(id);
export const holidayOn = (id) => !!HOLIDAYS[id] && season(id).on;
export const activeHoliday = () => { const id = Object.keys(HOLIDAYS).find(holidayOn) || null; if (id) dress(id); return id; };
// Is this card / weapon / skin (anything with `holiday`, and maybe `v`) in play today?
export const inSeason = (c) => !c.holiday || (holidayOn(c.holiday) && (c.v === undefined || c.v === dress(c.holiday).v));
export const daysLeft = (id) => Math.max(1, Math.ceil((season(id).end - Date.now()) / DAY));

// ── progress (shared by all heroes) ──
export const TIER_XP = (i) => 100 + 5 * i; // XP to finish tier i (0-based)
export function progress(id) {
  const all = meta.hol || (meta.hol = {}), s = season(id);
  let p = all[id] || (all[id] = { y: s.y, xp: 0, cash: 0, got: 0, best: 0, wins: 0, day: '' });
  if (s.on && p.y !== s.y) { p.y = s.y; p.xp = 0; p.got = 0; p.day = ''; persistMeta(); } // a new year, a new pass (you keep your money and unlocks)
  return p;
}
// Tiers finished, and how far into the next one
export function passLevel(id) {
  const n = HOLIDAYS[id].pass.length; let x = progress(id).xp, t = 0;
  while (t < n && x >= TIER_XP(t)) { x -= TIER_XP(t); t++; }
  return { tier: t, into: x, need: t < n ? TIER_XP(t) : 0, max: n };
}

// ── owning things ──
const ownBag = () => { const b = meta.holOwn || (meta.holOwn = { weapons: {}, skins: {} }); b.titles ||= {}; return b; };
export const ownsHoliday = (kind, id) => !!ownBag()[kind][id] || !!((save[kind] || {})[id]);
export const owned = (r) => (r.weapon ? ownsHoliday('weapons', r.weapon) : r.skin ? ownsHoliday('skins', r.skin) : r.title ? !!ownBag().titles[r.title] : false);
const SPARE = 60; // a pass reward you already bought pays this instead
// Hand over a reward. Saves, and returns the reward really given.
export function give(id, r) {
  if (owned(r)) r = { cash: SPARE, spare: true };
  if (r.weapon) ownBag().weapons[r.weapon] = true;
  if (r.skin) ownBag().skins[r.skin] = true;
  if (r.title) { ownBag().titles[r.title] = true; meta.title = r.title; }
  if (r.cash) progress(id).cash += r.cash;
  if (r.scales) save.scales += r.scales;
  if (r.ducks) save.ducksHeld += r.ducks;
  if (r.ing) save.pantry[r.ing[0]] = (save.pantry[r.ing[0]] || 0) + r.ing[1];
  persist(); persistMeta(); return r;
}
export const unclaimed = (id) => Math.max(0, passLevel(id).tier - progress(id).got);
export function claimAll(id) {
  const p = progress(id), out = [], t = passLevel(id).tier;
  while (p.got < t) out.push(give(id, HOLIDAYS[id].pass[p.got++]));
  persistMeta(); return out;
}
// Rewards nobody picked up before an event closed: handed over the next time you are in the garden.
export function lateClaims() {
  const out = [];
  for (const id of Object.keys(HOLIDAYS)) if (meta.hol && meta.hol[id] && !holidayOn(id) && unclaimed(id)) out.push(...claimAll(id));
  return out;
}

// ── the merchant ──
// One thing a day is half price. Same for everybody on the same date.
export function dealOfDay(id, now = new Date()) {
  const L = HOLIDAYS[id].shop; return L[(now.getFullYear() * 372 + now.getMonth() * 31 + now.getDate()) % L.length].id;
}
export const price = (id, it) => (dealOfDay(id) === it.id ? Math.ceil(it.cost / 2) : it.cost);
export function buy(id, it) {
  const p = progress(id), c = price(id, it);
  if (p.cash < c || owned(it)) return false;
  p.cash -= c; give(id, it); return true;
}

// A finished run pays pass XP and candy (meta.js settleRun). Any mode counts; the event's own mode pays double.
export function settleHoliday(r, out) {
  const id = activeHoliday(); if (!id) return;
  const h = HOLIDAYS[id], p = progress(id), own = r.mode === h.mode, day = new Date().toDateString(), win = r.result === 'win';
  if (r.result === 'quit' && r.kills < 30) return;
  const first = p.day !== day, before = passLevel(id).tier, k = Math.min(1500, r.kills), bosses = r.dragons || 0;
  const xp = Math.round((20 + k / 8 + Math.min(r.level, 12) * 12 + bosses * 20 + (win ? 60 : 0)) * (own ? 2 : 1) * (h.pace || 1)) + (first ? 60 : 0);
  const cash = Math.round((5 + k / 60 + bosses * 3 + (win ? 12 : 0)) * (own ? 2 : 1) * (h.pace || 1)) + (first ? 10 : 0);
  p.day = day; p.xp += xp; p.cash += cash;
  if (own) { p.best = Math.max(p.best, r.level - (win ? 0 : 1)); if (win) p.wins++; }
  persistMeta();
  const up = passLevel(id).tier - before;
  out.unlocks.push(`${h.icon} +${xp} ${h.xp.icon} ${h.xp.name} · +${cash} ${h.cash.icon}${first ? ' · first run today' : ''}`);
  if (up > 0) out.unlocks.push(`🎁 ${up} new pass reward${up > 1 ? 's' : ''}! See the merchant in the garden`);
}
