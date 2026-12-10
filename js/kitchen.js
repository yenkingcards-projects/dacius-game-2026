// Garden Kitchen: ingredients drop in Hell (demons, pots, chests, dragons) and are kept in the pantry.
// A meal needs its ingredients, so you can't cook the fancy stuff right away.
// INGREDIENTS: { id: { name, icon, rar } }. rar is common | rare | epic | legendary.
// RECIPES: { meal (a card id with rar 'meal' in cards.js), needs: { ingredientId: count } }.
import { weighted } from './util.js';
import { save, persist, setIngredientIds } from './save.js';

export const RARITY = {
  common: { name: 'Common', color: '#d8d8d8', w: 70 },
  rare: { name: 'Rare', color: '#4ab0ff', w: 24 },
  epic: { name: 'Epic', color: '#c05aff', w: 6 },
  legendary: { name: 'Legendary', color: '#ffb02e', w: 0 }, // bosses, chests and lucky pots only
};
export const INGREDIENTS = {
  lettuce: { name: 'Garden Lettuce', icon: '🥬', rar: 'common' },
  egg: { name: 'Duck Egg', icon: '🥚', rar: 'common' },
  flour: { name: 'Brimstone Flour', icon: '🌾', rar: 'common' },
  pepper: { name: 'Hell Pepper', icon: '🌶️', rar: 'common' },
  cheese: { name: 'Smoky Cheese', icon: '🧀', rar: 'rare' },
  brisket: { name: 'Pitmaster Brisket', icon: '🥩', rar: 'rare' },
  coffee: { name: 'Lava Roast Beans', icon: '☕', rar: 'rare' },
  honey: { name: 'Golden Honey', icon: '🍯', rar: 'epic' },
  steak: { name: 'Dragon Steak', icon: '🍖', rar: 'epic' },
  phoenix: { name: 'Phoenix Spice', icon: '🪶', rar: 'legendary' },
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
];
// rarity of a meal = rarity of its rarest ingredient
const ORDER = ['common', 'rare', 'epic', 'legendary'];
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
  const pool = Object.entries(INGREDIENTS).filter(([id, g]) => (id !== 'steak' || (G.L && G.L.boss)) && (g.rar !== 'legendary' || boost >= 2));
  const [id] = weighted(pool, ([, g]) => (RARITY[g.rar].w || 1.5) * (g.rar === 'common' ? 1 : 1 + boost));
  return id;
}
