// Pre-built decks: choose the cards you want to be offered, and Hell modifiers to start a run with.
// Rules: 6 to 14 cards, and their costs must fit the budget (better cards cost more). In a run every card slot but the last
// comes from your deck; the last one is a wild card from the full pool. A deck card's tier opens with ANY picks, so mixed decks work.
// A smaller deck repeats sooner, so its cards level up faster. Saved per hero in save.decks; save.deckOn is the one in use (-1 = none).
import { inSeason } from './holidays.js';
import { save, persist } from './save.js';
import { CARDS, byId, heroTrees, treeInfo, isMelee, GUN_ONLY } from './cards.js';
import { CH, tr } from './characters.js';
import { WEAPONS } from './weapons.js';
import { openPanel, closePanel, head, cardText, toast } from './ui.js';
import { sfx } from './audio.js';

export const MIN = 6, MAX = 14, MODS = 3, SLOTS = 3;
export const COST = { common: 1, rare: 2, deal: 2, epic: 3, legendary: 4 };
const COL = { common: '#b8b0a4', rare: '#4390f2', epic: '#ac66f2', legendary: '#ffb02a', deal: '#5cc4a0', mod: '#e0503c' };
export const budget = () => 26 + 2 * Math.min(5, save.prestige || 0);
// cards this hero can put in a deck (a melee-only or gun-only card that doesn't suit the weapon is simply never offered)
export const pool = () => CARDS.filter((c) => COST[c.rar] && inSeason(c) && !c.gift && !c.filler && !c.boss && c.id !== 'snack' && (!c.char || c.char === CH.id) && (!c.tree || CH.trees.includes(c.tree)));
export const mods = () => CARDS.filter((c) => c.rar === 'mod' && inSeason(c));
const blank = () => ({ cards: [], mods: [] });
export function deckAt(i) { while (save.decks.length < SLOTS) save.decks.push(blank()); return save.decks[i]; }
export const costOf = (d) => d.cards.reduce((n, id) => n + COST[byId[id].rar], 0);
const clean = (d) => { const ok = new Set(pool().map((c) => c.id)); d.cards = d.cards.filter((id) => ok.has(id)); d.mods = d.mods.filter((id) => byId[id] && byId[id].rar === 'mod' && inSeason(byId[id])); return d; };
export const ready = (d) => d.cards.length >= MIN && costOf(d) <= budget();
// what a run starts with, or null
export function activeDeck() {
  if (save.deckOn < 0) return null; const d = clean(deckAt(save.deckOn));
  return ready(d) || d.mods.length ? { cards: ready(d) ? d.cards.slice() : [], mods: d.mods.slice() } : null;
}
export const deckName = (i = save.deckOn) => `Deck ${'ABC'[i]}`;
// a sensible deck around one tree, up to the budget
function autoFill(d) {
  const t = heroTrees().reduce((a, k) => (d.cards.filter((id) => byId[id].tree === k).length > d.cards.filter((id) => byId[id].tree === a).length ? k : a), heroTrees()[(Math.random() * heroTrees().length) | 0]);
  const melee = isMelee({ wpn: WEAPONS[save.lastWeapon] || WEAPONS[CH.weapons[0]] });
  const list = pool().filter((c) => !d.cards.includes(c.id) && !(melee && (c.gun || GUN_ONLY.has(c.id))) && !(c.melee && !melee)).map((c) => [c, (c.tree === t ? 3 : c.tree ? 0.6 : 1.4) * Math.random() * (c.rar === 'deal' ? 0.3 : 1)]).sort((a, b) => b[1] - a[1]);
  for (const [c] of list) if (d.cards.length < MAX && costOf(d) + COST[c.rar] <= budget()) d.cards.push(c.id);
}

export function deckBuilder() {
  return new Promise((res) => {
    let slot = Math.max(0, save.deckOn), tab = heroTrees()[0], sel = null, page = 0;
    const T = heroTrees(), PER = innerHeight < 460 ? 10 : 15;
    const tabs = [...T.map((k) => [k, `${treeInfo(k).icon}`, treeInfo(k).name]), ['any', '🃏', 'Any'], ['deal', '⚖️', 'Deals'], ['mod', '☠️', 'Mods']];
    const listOf = () => (tab === 'mod' ? mods() : pool().filter((c) => (tab === 'deal' ? c.rar === 'deal' : tab === 'any' ? !c.tree && c.rar !== 'deal' : c.tree === tab)));
    const pn = openPanel(`${head('Deck Builder', '<span class="chip gold" id="dkChip"></span>')}
      <div class="dkbar"><div class="dkslots" role="tablist"></div><div class="dktabs" role="tablist"></div></div>
      <div class="awrap"><div><div class="agrid many"></div><div class="dkpage"></div></div><div class="adet" aria-live="polite"></div></div>
      <div class="dkrow" aria-label="Your deck"></div>
      <div class="btns"><button class="btn alt" id="dkAuto">🎲 Fill it</button><button class="btn alt" id="dkClear">Empty</button><button class="btn" id="dkUse"></button></div>`, 'menu arm deckb');
    const $p = (q) => pn.querySelector(q), D = () => clean(deckAt(slot));
    const has = (c) => (c.rar === 'mod' ? D().mods : D().cards).includes(c.id);
    const why = (c) => { const d = D(); return has(c) ? '' : c.rar === 'mod' ? (d.mods.length >= MODS ? `${MODS} modifiers at most` : '') : d.cards.length >= MAX ? 'Deck is full' : costOf(d) + COST[c.rar] > budget() ? `Costs ${COST[c.rar]}, ${budget() - costOf(d)} left` : ''; };
    const toggle = (c) => {
      const no = why(c), L = c.rar === 'mod' ? D().mods : D().cards, i = L.indexOf(c.id); // why() first: it makes a new list
      if (i >= 0) L.splice(i, 1); else if (no) { toast(no); return; } else L.push(c.id);
      sfx.card(); persist(); draw();
    };
    const draw = () => {
      const d = D(), list = listOf(), pages = Math.max(1, Math.ceil(list.length / PER)); page = Math.min(page, pages - 1);
      const shown = list.slice(page * PER, page * PER + PER); if (!sel || !list.includes(sel)) sel = shown[0];
      const pay = d.mods.reduce((n, id) => n + (byId[id].pay || 0), 0);
      $p('#dkChip').innerHTML = tr(`🃏 ${d.cards.length}/${MAX} &nbsp;·&nbsp; ⚡ ${costOf(d)}/${budget()}${pay ? ` · ${CH.words.currency.icon} +${pay}%` : ''}`);
      $p('.dkslots').innerHTML = Array.from({ length: SLOTS }, (_, i) => `<button data-s="${i}" class="${i === slot ? 'on' : ''}" aria-selected="${i === slot}" aria-label="${deckName(i)}">${'ABC'[i]}${save.deckOn === i ? ' ✔' : ''}</button>`).join('');
      $p('.dktabs').innerHTML = tr(tabs.map(([k, ic, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}" aria-label="${n}" title="${n}">${ic}<small>${n}</small></button>`).join(''));
      $p('.agrid').innerHTML = tr(shown.map((c) => `<button class="atile ${has(c) ? 'own' : why(c) ? 'poor' : 'can'} ${c === sel ? 'on' : ''}" data-id="${c.id}" style="--tc:${COL[c.rar]}" aria-label="${c.name}" title="${c.name}"><span class="ati">${c.icon}</span><span class="atc">${has(c) ? '✔' : c.rar === 'mod' ? (c.pay ? `+${c.pay}%` : 'free') : `⚡${COST[c.rar]}`}</span></button>`).join(''));
      $p('.dkpage').innerHTML = pages > 1 ? `<button data-p="-1" ${page ? '' : 'disabled'} aria-label="Previous page">◀</button><span>${page + 1}/${pages}</span><button data-p="1" ${page < pages - 1 ? '' : 'disabled'} aria-label="Next page">▶</button>` : '';
      const c = sel, w = why(c), det = $p('.adet'); det.style.setProperty('--tc', COL[c.rar]);
      det.innerHTML = tr(`<div class="aico">${c.icon}</div><h3>${c.name}</h3><div class="dkdesc">${cardText(c.desc)}</div><p class="asub">${c.rar === 'mod' ? (c.pay ? `${CH.words.currency.icon} +${c.pay}% from the run` : 'No bonus') : `${c.tier ? `Tier ${c.tier} · ` : ''}${c.max > 1 ? `${c.max} levels` : 'One level'}${c.melee ? ' · melee only' : c.gun || GUN_ONLY.has(c.id) ? ' · guns only' : ''}`}</p>
        <div class="abtns"><button class="btn abuy alt" ${w ? 'disabled' : ''}>${has(c) ? 'Take out' : w || 'Add to deck'}</button></div>`);
      det.querySelector('.abuy').onclick = () => toggle(sel);
      $p('.dkrow').innerHTML = tr([...d.cards, ...d.mods].map((id) => `<button data-id="${id}" style="--tc:${COL[byId[id].rar]}" title="${byId[id].name}" aria-label="Show ${byId[id].name}">${byId[id].icon}</button>`).join('') || `<span>Pick ${MIN} to ${MAX} cards. Runs will offer these first, plus one wild card each time.</span>`);
      const b = $p('#dkUse'), on = save.deckOn === slot, ok = ready(d) || (!d.cards.length && d.mods.length);
      b.disabled = !ok && (d.cards.length > 0); b.textContent = !d.cards.length && !d.mods.length ? 'Play without a deck' : !ok ? `${MIN - d.cards.length} more card${MIN - d.cards.length === 1 ? '' : 's'}` : on ? `Keep ${deckName(slot)}` : `Use ${deckName(slot)}`;
    };
    const chip = $p('#dkChip'), tap = (e) => {
      if (!chip.isConnected) { pn.removeEventListener('click', tap); return; } // every menu shares this panel, so stop listening once the builder is gone
      const q = (s) => e.target.closest(s); let b;
      if ((b = q('.dkslots button'))) { slot = +b.dataset.s; sfx.tick(); draw(); }
      else if ((b = q('.dktabs button'))) { tab = b.dataset.t; page = 0; sel = null; sfx.tick(); draw(); }
      else if ((b = q('.dkpage button'))) { page += +b.dataset.p; sel = null; sfx.tick(); draw(); }
      else if ((b = q('.atile'))) { const c = byId[b.dataset.id]; if (c === sel) toggle(c); else { sel = c; sfx.tick(); draw(); } }
      else if ((b = q('.dkrow button'))) { const c = byId[b.dataset.id]; tab = c.rar === 'mod' || c.rar === 'deal' ? c.rar : c.tree || 'any'; page = Math.floor(listOf().indexOf(c) / PER); sel = c; sfx.tick(); draw(); }
    };
    pn.addEventListener('click', tap);
    $p('#dkAuto').onclick = () => { autoFill(D()); sfx.level(); persist(); draw(); };
    $p('#dkClear').onclick = () => { const d = D(); d.cards = []; d.mods = []; sfx.tick(); persist(); draw(); };
    $p('#dkUse').onclick = () => { const d = D(); save.deckOn = d.cards.length || d.mods.length ? slot : -1; persist(); sfx.level(); closePanel(); res(); };
    draw();
  });
}
