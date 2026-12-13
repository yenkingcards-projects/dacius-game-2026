// Garden Kitchen: ingredients drop in Hell (demons, pots, chests, dragons) and are kept in the pantry.
// A meal needs its ingredients, so you can't cook the fancy stuff right away.
// INGREDIENTS: { id: { name, icon, rar } }. rar is common | rare | epic | legendary | mythic.
// Pantry Exchange (TRADE): trade a pile of a lower tier up for one ingredient you pick.
// RECIPES: { meal (a card id with rar 'meal' in cards.js), needs: { ingredientId: count } }.
import { weighted } from './util.js';
import { save, persist, setIngredientIds } from './save.js';

export const RARITY = {
  common: { name: 'Common', color: '#d8d8d8', w: 70 },
  rare: { name: 'Rare', color: '#4ab0ff', w: 24 },
  epic: { name: 'Epic', color: '#c05aff', w: 6 },
  legendary: { name: 'Legendary', color: '#ffb02e', w: 0 }, // bosses, chests and lucky pots only
  mythic: { name: 'Mythic', color: '#ff5a9a', w: 0 }, // the Pantry Exchange, and now and then a boss
};
export const INGREDIENTS = {
  lettuce: { name: 'Garden Lettuce', icon: '🥬', rar: 'common' },
  egg: { name: 'Duck Egg', icon: '🥚', rar: 'common' },
  flour: { name: 'Brimstone Flour', icon: '🌾', rar: 'common' },
  pepper: { name: 'Hell Pepper', icon: '🌶️', rar: 'common' },
  berries: { name: 'Bog Berries', icon: '🫐', rar: 'common' },
  cheese: { name: 'Smoky Cheese', icon: '🧀', rar: 'rare' },
  butter: { name: 'Churned Butter', icon: '🧈', rar: 'rare' },
  brisket: { name: 'Pitmaster Brisket', icon: '🥩', rar: 'rare' },
  coffee: { name: 'Lava Roast Beans', icon: '☕', rar: 'rare' },
  honey: { name: 'Golden Honey', icon: '🍯', rar: 'epic' },
  steak: { name: 'Dragon Steak', icon: '🍖', rar: 'epic' },
  truffle: { name: 'Glow Truffle', icon: '🍄', rar: 'epic' },
  phoenix: { name: 'Phoenix Spice', icon: '🪶', rar: 'legendary' },
  stardust: { name: 'Starlight Sugar', icon: '🌟', rar: 'mythic' },
  royaljelly: { name: 'Royal Jelly', icon: '👑', rar: 'mythic' },
};
setIngredientIds(Object.keys(INGREDIENTS));
export const RECIPES = [
  { meal: 'salad', needs: { lettuce: 2, egg: 1 } },
  { meal: 'pancakes', needs: { flour: 2, egg: 2 } },
  { meal: 'pizza', needs: { flour: 2, cheese: 1, pepper: 1 } },
  { meal: 'chili', needs: { pepper: 3, brisket: 1 } },
  { meal: 'espresso', needs: { coffee: 2, egg: 1 } },
  { meal: 'platter', needs: { brisket: 2, pepper: 1, coffee: 1 } },
  { meal: 'honeycake', needs: { honey: 1, flour: 2, egg: 1 } },
  { meal: 'dragondinner', needs: { steak: 1, cheese: 1, pepper: 2 } },
  { meal: 'phoenixfeast', needs: { phoenix: 1, steak: 1, honey: 1 } },
  { meal: 'berrytart', needs: { berries: 3, flour: 1, butter: 1 } },
  { meal: 'trufflepasta', needs: { truffle: 1, flour: 2, cheese: 1, butter: 1 } },
  { meal: 'starsundae', needs: { stardust: 1, honey: 1, berries: 2, butter: 1 } },
  { meal: 'royalbanquet', needs: { royaljelly: 1, steak: 1, truffle: 1, phoenix: 1 } },
];
// rarity of a meal = rarity of its rarest ingredient
const ORDER = ['common', 'rare', 'epic', 'legendary', 'mythic'];
export const recipeRar = (r) => ORDER[Math.max(...Object.keys(r.needs).map((id) => ORDER.indexOf(INGREDIENTS[id].rar)))];
export const canCook = (r) => Object.entries(r.needs).every(([id, n]) => (save.pantry[id] || 0) >= n);
export function cook(r) {
  if (!canCook(r)) return false;
  for (const [id, n] of Object.entries(r.needs)) save.pantry[id] -= n;
  persist(); return true;
}
// Roll a random ingredient. boost shifts odds toward rarer tiers (elites 1, chests 2, bosses 4).
// Dragon Steak only drops on dragon levels.
export function rollIngredient(G, boost = 0) {
  const pool = Object.entries(INGREDIENTS).filter(([id, g]) => (id !== 'steak' || (G.L && G.L.boss)) && (g.rar !== 'legendary' || boost >= 2) && (g.rar !== 'mythic' || boost >= 4));
  const [id] = weighted(pool, ([, g]) => (g.rar === 'mythic' ? 0.4 : RARITY[g.rar].w || 1.5) * (g.rar === 'common' ? 1 : 1 + boost));
  return id;
}

// ── Pantry Exchange: [tier you pay with, how many] for one ingredient of each tier ──
export const TRADE = { rare: ['common', 5], epic: ['rare', 4], legendary: ['epic', 3], mythic: ['legendary', 3] };
const ofTier = (rar, not) => Object.keys(INGREDIENTS).filter((id) => INGREDIENTS[id].rar === rar && id !== not && (save.pantry[id] || 0) > 0);
export function canTrade(id) {
  const t = TRADE[INGREDIENTS[id].rar]; if (!t) return false;
  return ofTier(t[0], id).reduce((a, k) => a + save.pantry[k], 0) >= t[1];
}
// pays with whatever you have the most of, so the rare stuff you're saving stays put
export function trade(id) {
  if (!canTrade(id)) return false;
  const [rar, n] = TRADE[INGREDIENTS[id].rar];
  for (let k = 0; k < n; k++) { const pay = ofTier(rar, id).sort((a, b) => save.pantry[b] - save.pantry[a])[0]; save.pantry[pay]--; }
  save.pantry[id] = (save.pantry[id] || 0) + 1;
  persist(); return true;
}

// ── Pantry Market at the Trading Post: [sell for, buy for] in the hero's currency (0 = not for sale) ──
export const PRICE = { common: [3, 12], rare: [10, 40], epic: [30, 0], legendary: [90, 0], mythic: [250, 0] };
export function sellIng(id) { if (!(save.pantry[id] > 0)) return false; save.pantry[id]--; save.scales += PRICE[INGREDIENTS[id].rar][0]; persist(); return true; }
export function buyIng(id) { const c = PRICE[INGREDIENTS[id].rar][1]; if (!c || save.scales < c) return false; save.scales -= c; save.pantry[id] = (save.pantry[id] || 0) + 1; persist(); return true; }
