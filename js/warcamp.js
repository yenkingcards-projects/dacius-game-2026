// The War Camp: Base Clash's own economy. Gold 🪙 comes only from clashes and is spent only here.
// You own cards, buy new ones, collect copies from War Chests, level them up and choose the 8 that go to battle.
// TROOPS is the data: cls (class), rar, cost (⚡), tip, and either `unit` (what drops, n of them) or `spell` (cast in clash.js).
//   unit fields: n count, spd, dmg (share of your own damage per second), rate (s between hits), range (px, none = melee),
//   taken (share of its health lost per hit), bld (only buildings), fly (over walls), taunt (draws fire), sneak (towers can't see it
//   until it hits), splash (px), boom (dies in a blast on its first hit), heal, drum, hatch (a building that makes ducklings), fixed + life.
// To add a card: an entry here, a case in drawTroop (clash.js), and for a new spell a function in SPELLS (clash.js).
import { save, persist } from './save.js';
import { shelf } from './panels.js';
import { shuffle } from './util.js';

export const CLASSES = {
  fighter: ['⚔️', 'Fighter', '#e0503c'], tank: ['🛡️', 'Tank', '#6f8fb0'], ranger: ['🏹', 'Ranger', '#5cc44c'], swarm: ['🐥', 'Swarm', '#ffd24c'],
  siege: ['🧨', 'Siege', '#f5852a'], support: ['💚', 'Support', '#ff90c4'], building: ['🏠', 'Building', '#b07a4a'], spell: ['✨', 'Spell', '#ac66f2'],
};
export const TROOPS = {
  knights: { icon: '🦆', name: 'Duck Knights', cls: 'fighter', rar: 'common', cost: 3, tip: '3 sword ducks that fight anything', unit: { n: 3, spd: 46, dmg: 0.2, rate: 0.9, taken: 0.2 } },
  archers: { icon: '🏹', name: 'Archer Ducks', cls: 'ranger', rar: 'common', cost: 3, tip: '2 ducks that shoot from far back', unit: { n: 2, spd: 42, dmg: 0.16, rate: 1, range: 115, taken: 0.3 } },
  goose: { icon: '🪿', name: 'Iron Goose', cls: 'tank', rar: 'common', cost: 5, tip: 'Walks straight at towers and soaks up their shots', unit: { n: 1, spd: 32, dmg: 0.7, rate: 1.2, taken: 0.05, bld: true, r: 9 } },
  rush: { icon: '🐥', name: 'Duckling Rush', cls: 'swarm', rar: 'common', cost: 2, tip: '6 fast ducklings', unit: { n: 6, spd: 82, dmg: 0.09, rate: 0.6, taken: 0.6, r: 3 } },
  cannon: { icon: '💣', name: 'Cannon Duck', cls: 'building', rar: 'common', cost: 4, tip: 'A cannon where you stand, for 25 seconds', unit: { n: 1, spd: 0, dmg: 0.45, rate: 0.5, range: 155, taken: 0.07, fixed: true, life: 25, r: 8 } },
  firework: { icon: '🎆', name: 'Firework', cls: 'spell', rar: 'common', cost: 4, tip: 'A big blast on the biggest crowd', spell: 'firework' },
  bell: { icon: '🔔', name: 'Freeze Bell', cls: 'spell', rar: 'common', cost: 3, tip: 'Freezes foes near you and stops towers for 3 seconds', spell: 'bell' },
  repair: { icon: '🔧', name: 'Repair Crew', cls: 'spell', rar: 'common', cost: 2, tip: 'Base +20% health, you +15%', spell: 'repair' },
  dynamite: { icon: '🧨', name: 'Dynamite Duck', cls: 'siege', rar: 'common', cost: 2, tip: 'Runs at a tower. Goes boom.', unit: { n: 1, spd: 74, dmg: 3.2, rate: 0.2, taken: 0.35, bld: true, boom: 46 } },
  turtle: { icon: '🐢', name: 'Turtle Wall', cls: 'tank', rar: 'rare', cost: 4, tip: 'Towers and raiders must hit it first', unit: { n: 1, spd: 24, dmg: 0.15, rate: 1.2, taken: 0.03, taunt: true, r: 9 } },
  ninja: { icon: '🥷', name: 'Ninja Ducks', cls: 'fighter', rar: 'rare', cost: 3, tip: '2 ducks that towers can\'t see until they strike', unit: { n: 2, spd: 70, dmg: 0.34, rate: 0.7, taken: 0.3, bld: true, sneak: true } },
  bees: { icon: '🐝', name: 'Angry Bees', cls: 'swarm', rar: 'rare', cost: 3, tip: '5 bees that fly over walls', unit: { n: 5, spd: 76, dmg: 0.12, rate: 0.5, taken: 0.5, fly: true, r: 3 } },
  medic: { icon: '⛑️', name: 'Medic Duck', cls: 'support', rar: 'rare', cost: 3, tip: 'Follows the troops and patches them up. You too.', unit: { n: 1, spd: 44, dmg: 0, rate: 1, range: 70, taken: 0.2, heal: 0.08 } },
  ram: { icon: '🐏', name: 'Battering Ram', cls: 'siege', rar: 'rare', cost: 4, tip: 'Quick, and hits buildings very hard', unit: { n: 1, spd: 62, dmg: 1.5, rate: 1.3, taken: 0.1, bld: true, r: 8 } },
  sniper: { icon: '🎯', name: 'Sharpshooter', cls: 'ranger', rar: 'rare', cost: 4, tip: 'Picks off the toughest raider in sight', unit: { n: 1, spd: 34, dmg: 0.9, rate: 2, range: 200, taken: 0.35, elite: true } },
  hut: { icon: '🛖', name: 'Duckling Hut', cls: 'building', rar: 'rare', cost: 5, tip: 'Sends out a duckling every 3 seconds, for 30 seconds', unit: { n: 1, spd: 0, dmg: 0, rate: 3, taken: 0.07, fixed: true, life: 30, r: 9, hatch: true } },
  storm: { icon: '⛈️', name: 'Storm Cloud', cls: 'spell', rar: 'rare', cost: 5, tip: 'Lightning on the 3 closest towers or toughest raiders', spell: 'storm' },
  wizard: { icon: '🧙', name: 'Wizard Duck', cls: 'ranger', rar: 'epic', cost: 5, tip: 'Splashes whole groups at once', unit: { n: 1, spd: 38, dmg: 0.5, rate: 1.2, range: 120, taken: 0.25, splash: 42 } },
  drummer: { icon: '🥁', name: 'Drum Major', cls: 'support', rar: 'epic', cost: 3, tip: 'Troops close by hit 40% harder and march faster', unit: { n: 1, spd: 46, dmg: 0, rate: 1, range: 60, taken: 0.2, drum: 80 } },
  balloon: { icon: '🎈', name: 'Balloon Bomber', cls: 'siege', rar: 'epic', cost: 5, tip: 'Floats over walls and drops bombs on towers', unit: { n: 1, spd: 34, dmg: 1.7, rate: 1.6, taken: 0.09, bld: true, fly: true, splash: 36, r: 8 } },
  horn: { icon: '📯', name: 'War Horn', cls: 'spell', rar: 'epic', cost: 3, tip: 'Every troop: +60% damage and speed for 7 seconds', spell: 'horn' },
  mirror: { icon: '🪞', name: 'Magic Mirror', cls: 'spell', rar: 'epic', cost: 3, tip: 'Plays your last troop card again', spell: 'mirror' },
  mammoth: { icon: '🦣', name: 'Mother Mammoth', cls: 'tank', rar: 'legendary', cost: 7, tip: 'Draws all fire, flattens crowds, shakes the ground', unit: { n: 1, spd: 26, dmg: 1.6, rate: 1.3, taken: 0.025, taunt: true, splash: 44, r: 13 } },
};
export const IDS = Object.keys(TROOPS), START = IDS.slice(0, 8), DECK = 8, MAXLV = 10;
const PRICE = { common: 120, rare: 260, epic: 520, legendary: 950 }, RCOL = { common: '#b8b0a4', rare: '#4390f2', epic: '#ac66f2', legendary: '#ffb02a' };
const COPIES = [2, 4, 7, 11, 16, 22, 30, 40, 52], GOLD = [25, 50, 90, 150, 240, 360, 520, 720, 1000];
// base upgrades, also bought with gold
export const BASE = {
  guns: { icon: '🗼', name: 'Tower Guns', desc: 'Your towers hit 25% harder per level', max: 8 },
  walls: { icon: '🧱', name: 'Thick Walls', desc: 'Your base has 15% more health per level', max: 8 },
  power: { icon: '🔋', name: 'Power Plant', desc: 'Energy fills 5% faster per level', max: 8 },
  extra: { icon: '🏰', name: 'More Towers', desc: 'One more tower at home per level', max: 2 },
};
const basePrice = (k, l) => (k === 'extra' ? [300, 800][l] : Math.round(60 * 1.6 ** l));
const C = () => { const c = save.clash; for (const id of START) if (!c.own[id]) c.own[id] = { lv: 1, n: 0 }; c.deck = c.deck.filter((id) => TROOPS[id] && c.own[id]); if (!c.seen) { c.seen = true; c.deck = START.slice(); } return c; };
export const campDeck = () => { const c = C(); return c.deck.length === DECK ? c.deck.slice() : [...c.deck, ...Object.keys(c.own).filter((id) => TROOPS[id] && !c.deck.includes(id))].slice(0, DECK); };
export const cardLv = (id) => (C().own[id] || { lv: 1 }).lv;
export const lvMul = (id) => 1 + 0.12 * (cardLv(id) - 1);
export const baseLv = (k) => C().base[k] || 0;
export const rivalLv = () => Math.min(25, 1 + (save.clashWins || 0));
const canUp = (id) => { const o = C().own[id]; return o && o.lv < MAXLV && o.n >= COPIES[o.lv - 1] && save.clash.gold >= GOLD[o.lv - 1]; };
export const campReady = () => IDS.some(canUp);

// After a clash: gold earned on the field plus a War Chest of card copies. Returns lines for the results screen.
export function settleClash(r, out) {
  const c = C(), win = r.result === 'win', gold = Math.round((r.gold || 0) + (win ? 100 + 10 * rivalLv() : 20));
  c.gold += gold; const own = IDS.filter((id) => c.own[id]), lines = [];
  for (const id of shuffle(own.filter((x) => c.own[x].lv < MAXLV)).slice(0, win ? 4 : 2)) { const n = (win ? 3 : 1) + (Math.random() * 3 | 0) + (c.deck.includes(id) ? 1 : 0); c.own[id].n += n; lines.push(`${TROOPS[id].icon} ×${n}`); }
  if (win && Math.random() < 0.3) { const id = shuffle(IDS.filter((x) => !c.own[x] && TROOPS[x].rar !== 'legendary'))[0]; if (id) { c.own[id] = { lv: 1, n: 0 }; out.unlocks.push(`${TROOPS[id].icon} New troop card: ${TROOPS[id].name}!`); } }
  out.unlocks.push(`🎁 War Chest: 🪙 +${gold} · ${lines.join(' · ')}`);
  if (campReady()) out.unlocks.push('⬆️ A troop card is ready to level up at the War Camp');
}

const pips = (n, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
// Resolves true for "to battle", false for back to the garden.
export function warCamp() {
  return new Promise((res) => {
    const c = C();
    const tile = (id) => {
      const t = TROOPS[id], o = c.own[id], [ci, cn, col] = CLASSES[t.cls], inD = c.deck.includes(id), u = t.unit || {};
      const facts = [`⚡ ${t.cost}`, `${ci} ${cn}`, u.n > 1 ? `×${u.n}` : '', u.range && !u.heal && !u.drum ? '🏹 ranged' : '', u.fly ? '🪶 flies' : '', u.bld ? '🗼 towers only' : ''].filter(Boolean);
      const body = `<span class="tags">${facts.map((f) => `<span class="tg">${f}</span>`).join('')}</span><p class="asub">${t.tip}</p>`, btns = [];
      if (!o) { const p = PRICE[t.rar]; btns.push({ label: `Buy · 🪙 ${p}`, off: c.gold < p ? `Need 🪙 ${p - c.gold} more` : '', big: true, go: () => { c.gold -= p; c.own[id] = { lv: 1, n: 0 }; persist(); return true; } }); }
      else {
        const need = COPIES[o.lv - 1], g = GOLD[o.lv - 1];
        if (o.lv < MAXLV) {
          if (o.n >= need) btns.push({ label: `Level ${o.lv + 1} · 🪙 ${g}`, off: c.gold < g ? `Need 🪙 ${g - c.gold} more` : '', big: true, go: () => { o.n -= need; c.gold -= g; o.lv++; persist(); return true; } });
          else { const k = Math.min(3, need - o.n), p = k * (12 + o.lv * 6) * (1 + ['common', 'rare', 'epic', 'legendary'].indexOf(t.rar)); btns.push({ label: `+${k} 🃏 · 🪙 ${p}`, alt: true, off: c.gold < p ? `Copies ${o.n}/${need}` : '', go: () => { o.n += k; c.gold -= p; persist(); return true; } }); }
        }
        btns.push(inD ? { label: 'Take out', alt: true, go: () => { c.deck.splice(c.deck.indexOf(id), 1); persist(); return true; } }
          : { label: 'Add to deck', alt: true, off: c.deck.length >= DECK ? 'Deck is full (8)' : '', go: () => { c.deck.push(id); persist(); return true; } });
      }
      return { id, icon: t.icon, name: t.name, col: o ? RCOL[t.rar] : '#4a4450', dim: !o, gold: canUp(id), foot: !o ? `🪙 ${PRICE[t.rar]}` : `${inD ? '✔ ' : ''}Lv ${o.lv}`, state: '',
        body: `${body}${o ? `<p class="asub"><b>Level ${o.lv}${o.lv < MAXLV ? ` · copies ${o.n}/${COPIES[o.lv - 1]}` : ' · MAX'}</b>${t.unit && o.lv < MAXLV ? '<br>Next level: +12% damage and toughness' : ''}</p>` : ''}`, btns };
    };
    const deck = () => (c.deck.length ? c.deck : START).map(tile);
    const units = () => IDS.filter((id) => TROOPS[id].unit && !TROOPS[id].unit.fixed).map(tile);
    const others = () => IDS.filter((id) => !TROOPS[id].unit || TROOPS[id].unit.fixed).map(tile);
    const base = () => Object.entries(BASE).map(([k, b]) => { const l = baseLv(k), p = basePrice(k, l); return { id: k, icon: b.icon, name: b.name, col: '#b07a4a', own: l >= b.max, pips: pips(l, b.max), foot: `🪙 ${p}`, state: 'Maxed', body: `<p class="asub">${b.desc}</p><p class="asub"><b>Level ${l}/${b.max}</b></p>`,
      btns: l >= b.max ? [] : [{ label: `Build · 🪙 ${p}`, off: c.gold < p ? `Need 🪙 ${p - c.gold} more` : '', go: () => { c.gold -= p; c.base[k] = l + 1; persist(); return true; } }] }; });
    shelf({ title: 'War Camp', back: 'Garden', chipText: () => `🪙 ${c.gold}`, onClose: () => res(false),
      go: { label: () => (c.deck.length === DECK ? '⚔️ Battle' : `${c.deck.length}/${DECK} cards`), off: () => c.deck.length !== DECK, fn: () => res(true) },
      tabs: { deck: { label: '🃏 Deck', list: deck }, units: { label: '🦆 Troops', list: units }, more: { label: '✨ Spells', list: others }, base: { label: '🏰 Base', list: base } } });
  });
}
