// Garden menus: Princess A's flower book, Royal Armoury shop, Garage trophy shelf, Hall of Records.
import { openPanel, closePanel, PRINCESS, head, chip, toast } from './ui.js';
import { save, persist } from './save.js';
import { FLOWERS, gardenDone } from './flowers.js';
import { treasureShelf } from './treasures.js';
import { heroUpgrades, up, buyUpgrade, buyWeapon, MASTERY, MASTERY_XP, masteryLevel, DECREES, completion, canPrestige, prestige, PRESTIGE_DESC, MAX_PRESTIGE, MAX_HOARD, hoardCost, canHoard, meltHoard, scaleMul, GOLD_COST, buyGold } from './meta.js';
import { WEAPONS, weaponOpen, heroWeapons, SHOP_WEAPONS, traits } from './weapons.js';
import { SKINS } from './shop.js';
import { ownsHoliday } from './holidays.js';
import { CH, CHARACTERS, tr } from './characters.js';
import { INGREDIENTS, RECIPES, RARITY, recipeRar, canCook, cook, TRADE, canTrade, trade, PRICE, sellIng, buyIng } from './kitchen.js';
import { byId } from './cards.js';
import { RELICS, RELIC_SETS, setDone, drawRelic } from './relics.js';
import { treeInfo, heroTrees } from './cards.js';
import { sfx } from './audio.js';
import { cv } from './util.js';
import { STORY, STORY_LEN, storyOf, storyCount } from './story.js';
import { sayAll } from './ui.js';

// Shop rows read at a glance: a name, two or three icon chips, a price. The full text waits behind a tap (and a hover title).
export const tags = (list) => `<span class="tags">${list.map(([i, l]) => `<span class="tg">${i} ${l}</span>`).join('')}</span>`;
const more = (d) => d ? `<small class="more">${d}</small>` : '';
// "+30 max HP this run, +10% speed. Start with a full ultimate." -> chips, one effect each
export const effects = (d) => d.replace(/ this run/g, '').split(/,\s+|\.\s+/).map((x) => x.replace(/\.$/, '').trim()).filter(Boolean);
const tapMore = (pn) => pn.querySelectorAll('.shopi .more, .recipe .more').forEach((m) => { const row = m.closest('.shopi, .recipe'); row.classList.add('hasmore'); row.addEventListener('click', (e) => { if (!e.target.closest('button')) row.classList.toggle('open'); }); });
const closeBtn = (pn, res, label = 'Close') => {
  const b = pn.querySelector('#pClose'); if (b) b.onclick = () => { closePanel(); res(); };
};

// 16×16 pixel flower for the Flower Book, painted once per open. Locked flowers are a closed grey bud.
const shade = (hex, k) => `#${hex.slice(1).match(/../g).map((h) => Math.round(parseInt(h, 16) * k).toString(16).padStart(2, '0')).join('')}`;
function flowerArt(f, i, got) {
  const c = cv(16, 16), g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R(7, 8, 2, 8, got ? '#2f7a24' : '#3a3a3a'); R(4, 11, 3, 2, got ? '#3a9a2a' : '#444'); R(9, 13, 3, 2, got ? '#3a9a2a' : '#444');
  if (!got) { R(6, 4, 4, 5, '#555'); R(7, 3, 2, 1, '#666'); R(6, 8, 4, 1, '#333'); return c; }
  if (f.tall) { for (let k = 0; k < 7; k++) R(k % 2 ? 8 : 6, 1 + k, 2, 1, k % 2 ? f.m : f.c); R(7, 0, 2, 1, f.c); return c; }
  const n = [5, 4, 6, 8, 5, 6][i % 6], big = f.big ? 1.2 : 1, petal = new Set();
  for (let y = 0; y < 11; y++) for (let x = 0; x < 16; x++) {
    const dx = x + 0.5 - 8, dy = y + 0.5 - 5.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (r < 5.2 * big * (0.55 + 0.45 * Math.abs(Math.cos((a * n) / 2)))) petal.add(y * 16 + x);
  }
  for (const q of petal) { const x = q % 16, y = (q / 16) | 0, edge = !petal.has(q - 1) || !petal.has(q + 1) || !petal.has(q - 16) || !petal.has(q + 16); R(x, y, 1, 1, edge ? shade(f.c, 0.7) : f.c); }
  R(6, 4, 4, 3, f.m); R(7, 3, 2, 5, f.m); R(7, 4, 1, 1, '#ffffff66');
  return c;
}

// resolves 'replant' if the player prestiged the garden
export function flowerBook() {
  return new Promise((res) => {
    const n = save.ducksDelivered, next = FLOWERS.find((f) => f.at > n), stars = save.gardenStars || 0;
    const tiles = FLOWERS.map((f) => {
      const got = n >= f.at, k = f.at ? Math.min(1, n / f.at) : 1, w = save.wishes[f.n], seg = Math.round(k * 10);
      return `<div class="ftile ${got ? 'got' : ''} ${w ? 'wish' : ''} ${f === next ? 'next' : ''}" style="--c:${f.c}">
        <span class="fart"></span><b>${got ? f.n : '???'}</b><em>${got ? (w ? '🌟' : '') : `${f.at - n} 🐤`}</em>
        <span class="fseg">${'<i class="on"></i>'.repeat(seg)}${'<i></i>'.repeat(10 - seg)}</span>
        <small class="fwish">${got ? `${w ? 'Wish granted' : `💭 ${f.wish.desc}`}${w ? '' : ` <span>🐲 ${f.wish.reward}</span>`}` : ''}</small></div>`;
    }).join('');
    const done = gardenDone(n), wishes = FLOWERS.filter((f) => save.wishes[f.n]).length;
    const pn = openPanel(`${head('Flower Book')}
      <div class="chips">${chip(`🐤 ${n}`, 'gold')}${chip(`🌟 ${wishes}/${FLOWERS.length}`, 'mint')}${next ? chip(`Next: ${next.n} · ${next.at - n} 🐤`) : chip('All blooming', 'hot')}${stars ? chip(`⭐ ${stars} · +${stars * 10}% 🐤 +${stars * 5}% dmg`, 'gold') : ''}</div>
      <div class="fgrid">${tiles}</div>
      ${done ? `<p class="psub">Replant to restart the flowers for a ⭐: +10% 🐤 and +5% damage, forever.</p>` : ''}
      <div class="btns">${done ? '<button class="btn" id="pReplant">Replant</button>' : ''}<button class="btn ${done ? 'alt' : ''}" id="pClose">Back</button></div>`, 'menu');
    pn.querySelectorAll('.fart').forEach((el, i) => el.append(flowerArt(FLOWERS[i], i, n >= FLOWERS[i].at)));
    closeBtn(pn, res);
    const rp = pn.querySelector('#pReplant');
    if (rp) rp.onclick = () => { save.gardenStars = stars + 1; save.ducksDelivered = 0; save.wishes = {}; persist(); sfx.infinite(); closePanel(); res('replant'); };
  });
}

// The shared shop screen: tabs of picture tiles; the picked one opens beside them with one gold button. Layout rules: DESIGN.md.
// tabs: { key: { label, list: () => items } }. An item: { id, icon, name, col, foot (tile's one fact), pips, own, dim, gold, body, full, state,
//   btns: [{ label, go() -> truthy if it worked, off: 'why not', alt, big (louder sound) }] }. chipText() is the counter in the header.
const need = (cost) => (save.scales >= cost ? '' : `Need 🐲 ${cost - save.scales} more`);
// go (optional): the screen's one gold button, { label(), off(), fn } in the header.
export function shelf({ title, chipText, tabs, back = 'Back', onClose, go = null }) {
  const pick = {}, keys = Object.keys(tabs); let tab = keys[0];
  const pn = openPanel(`${head(title, `<span class="chip gold" id="aCash"></span>${go ? '<button class="btn ago" id="aGo"></button>' : ''}`)}
    ${keys.length > 1 ? `<div class="atabs" role="tablist">${keys.map((k) => `<button data-tab="${k}" role="tab">${tabs[k].label}</button>`).join('')}</div>` : ''}
    <div class="atop"></div><div class="awrap"><div class="agrid"></div><div class="adet" aria-live="polite"></div></div>
    <div class="btns"><button class="btn" id="pClose">${back}</button></div>`, 'menu arm');
  const $p = (q) => pn.querySelector(q), grid = $p('.agrid'), det = $p('.adet');
  const can = (it) => (it.btns || []).some((b) => !b.off && !b.alt);
  const detail = (bought) => {
    const it = tabs[tab].list().find((x) => x.id === pick[tab]), btns = it.btns || [];
    grid.querySelectorAll('.atile').forEach((b) => { const on = b.dataset.id === it.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    det.style.setProperty('--tc', it.col); det.scrollTop = 0;
    det.innerHTML = tr(`<div class="aico ${bought ? 'pop' : ''}">${it.icon}</div><h3>${it.name}</h3>${it.body || ''}
      ${it.full ? `<button class="ainfo" aria-label="More about this">ⓘ</button><p class="afull hidden">${it.full}</p>` : ''}
      ${btns.length ? `<div class="abtns">${btns.map((b, i) => `<button class="btn abuy ${b.alt ? 'alt' : ''}" data-b="${i}" ${b.off ? 'disabled' : ''}>${b.off || b.label}</button>`).join('')}</div>` : it.state ? `<div class="adone ${it.dim ? 'wait' : ''}">${it.dim ? '' : '✔ '}${it.state}</div>` : ''}`);
    const info = det.querySelector('.ainfo'); if (info) info.onclick = () => det.querySelector('.afull').classList.toggle('hidden');
    det.querySelectorAll('.abuy').forEach((el) => { const b = btns[+el.dataset.b]; el.onclick = () => {
      const r = b.go(); if (!r) return;
      (b.big ? sfx.infinite : b.alt ? sfx.card : sfx.level)(); if (r === 'close') return;
      draw(true); const f = det.querySelector(`.abuy[data-b="${el.dataset.b}"]:not([disabled])`) || grid.querySelector('.on'); if (f) f.focus({ preventScroll: true });
    }; });
  };
  const draw = (bought) => {
    const list = tabs[tab].list(); $p('.atop').innerHTML = tabs[tab].top ? tabs[tab].top() : ''; // a strip above the tiles (the season pass bar)
    if (!list.some((x) => x.id === pick[tab])) pick[tab] = (list.find(can) || list.find((x) => !x.own) || list[0]).id;
    $p('#aCash').innerHTML = tr(chipText()); if (go) { $p('#aGo').textContent = go.label(); $p('#aGo').disabled = go.off(); }
    pn.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
    grid.classList.toggle('many', list.length > 10);
    grid.innerHTML = tr(list.map((it) => `<button class="atile ${it.own ? 'own' : it.dim || !can(it) ? 'poor' : 'can'} ${it.gold ? 'gold' : ''}" data-id="${it.id}" style="--tc:${it.col}" aria-label="${it.name}" title="${it.name}">
      <span class="ati">${it.icon}</span>${it.pips || ''}<span class="atc">${it.own ? '✔' : it.foot || ''}</span></button>`).join(''));
    detail(bought);
  };
  const choose = (b) => { if (pick[tab] === b.dataset.id) return; pick[tab] = b.dataset.id; sfx.tick(); detail(); };
  grid.addEventListener('click', (e) => { const b = e.target.closest('.atile'); if (b) choose(b); });
  grid.addEventListener('focusin', (e) => { const b = e.target.closest('.atile'); if (b) choose(b); }); // arrow keys preview as they move
  pn.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; sfx.tick(); draw(); }; });
  $p('#pClose').onclick = () => { closePanel(); onClose(); };
  if (go) $p('#aGo').onclick = () => { sfx.level(); closePanel(); go.fn(); };
  draw();
}

// Garden Kitchen: cook one meal per run, or swap spare ingredients up a tier. Resolves the meal card or null.
export function kitchen() {
  return new Promise((res) => {
    const have = (id) => save.pantry[id] || 0;
    const cookTab = () => RECIPES.map((r) => {
      const c = byId[r.meal], needs = Object.entries(r.needs), ok = canCook(r);
      const got = needs.reduce((a, [id, n]) => a + Math.min(n, have(id)), 0), all = needs.reduce((a, [, n]) => a + n, 0);
      return { id: r.meal, icon: c.icon, name: c.name, col: RARITY[recipeRar(r)].color, foot: ok ? 'Ready' : `${got}/${all}`,
        body: `${tags(effects(c.desc).map((x) => ['', x]))}<div class="aneed">${needs.map(([id, n]) => `<span class="${have(id) >= n ? 'ok' : ''}" title="${INGREDIENTS[id].name}">${INGREDIENTS[id].icon} ${have(id)}/${n}</span>`).join('')}</div>`,
        btns: [{ label: 'Cook', off: ok ? '' : `${all - got} more to find`, go: () => { if (!cook(r)) return false; closePanel(); res(c); return 'close'; } }] };
    });
    const swapTab = () => Object.entries(INGREDIENTS).map(([id, g]) => {
      const t = TRADE[g.rar], spare = t ? Object.keys(INGREDIENTS).filter((k) => INGREDIENTS[k].rar === t[0]).reduce((a, k) => a + have(k), 0) : 0;
      const it = { id, icon: g.icon, name: g.name, col: RARITY[g.rar].color, foot: `×${have(id)}`, body: `<p class="abig">×${have(id)}</p><p class="asub">${RARITY[g.rar].name}</p>` };
      if (!t) return { ...it, dim: true, state: 'Drops in Hell' };
      return { ...it, btns: [{ label: `Swap ${t[1]} ${RARITY[t[0]].name} → 1`, off: canTrade(id) ? '' : `Need ${t[1] - spare} more ${RARITY[t[0]].name}`, go: () => trade(id) }] };
    });
    shelf({ title: 'Kitchen', back: 'Skip', chipText: () => `🍽️ ${RECIPES.filter(canCook).length} ready`, onClose: () => res(null),
      tabs: { cook: { label: '🍳 Cook', list: cookTab }, swap: { label: '💫 Swap', list: swapTab } } });
  });
}

// Armoury (the armour stand): upgrades, main weapons and looks (armour skins, costumes). Resolves true if the skin changed.
const ONCE = { luck: '4 cards on level-up', revive: 'Get back up once per run', blessing: '4 blessings to pick from' };
// "+12 max HP per rank" at rank 2 of 5 -> "+24 → +36", "max HP"
function rankUp(u, r) {
  const m = u.desc.match(/([+−])(\d+)(%?)\s+(.*)$/);
  if (u.max === 1 || !m) return { big: ONCE[u.id] || u.desc, sub: '' };
  const at = (n) => `${n ? m[1] : ''}${+m[2] * n}${m[3]}`, sub = u.id === 'rage' ? `${m[4]} at level start` : m[4];
  return { big: r >= u.max ? at(r) : `${at(r)} <i>→</i> <em>${at(r + 1)}</em>`, sub: sub.replace(/ per (rank|level)/g, '') };
}
export function armoury() {
  return new Promise((res) => {
    let changed = false;
    const weapons = () => heroWeapons().filter((id) => !WEAPONS[id].shop || weaponOpen(save, id)).map((id) => {
      const w = WEAPONS[id], own = weaponOpen(save, id), gold = !!save.gold[id], pr = save.prestige > 0;
      const it = { id, icon: w.icon, name: (gold ? 'Golden ' : '') + w.name, col: gold ? '#ffcf4a' : w.color, gold, full: w.desc, body: tags(traits(w)), own: own && (gold || !pr) };
      if (!own) return { ...it, foot: `🐲 ${w.unlock.cost}`, body: `${it.body}<p class="afree">🔑 Free: ${w.unlock.desc}</p>`, btns: [{ label: `Buy 🐲 ${w.unlock.cost}`, off: need(w.unlock.cost), big: true, go: () => buyWeapon(id) }] };
      if (gold) return { ...it, state: 'Golden', body: tags([...traits(w), ['⚔️', '+40% dmg'], ['💨', '+10% speed']]) };
      if (!pr) return { ...it, state: 'Owned', body: `${it.body}<p class="alock">🔒 Golden at ⭐1</p>` };
      return { ...it, foot: `🐲 ${GOLD_COST}`, body: tags([['⚔️', '+40% dmg'], ['💨', '+10% speed']]), btns: [{ label: `Go gold 🐲 ${GOLD_COST}`, off: need(GOLD_COST), big: true, go: () => buyGold(id) }] };
    });
    const upgrades = () => heroUpgrades().map((u) => {
      const r = up(u.id), max = r >= u.max, t = rankUp(u, r), cost = max ? 0 : u.cost(r);
      const pips = u.max > 1 ? `<span class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span>` : '';
      return { id: u.id, icon: u.icon, name: u.name, col: '#e8a030', pips, own: max, state: u.max > 1 ? 'Maxed' : 'Owned', full: u.max === 1 ? u.desc : '', foot: `🐲 ${cost}`,
        body: `<p class="abig ${u.max === 1 ? 'once' : ''}">${t.big}</p>${t.sub ? `<p class="asub">${t.sub}</p>` : ''}${pips}`,
        btns: max ? [] : [{ label: `${u.max > 1 ? 'Upgrade' : 'Buy'} 🐲 ${cost}`, off: need(cost), go: () => buyUpgrade(u.id) }] };
    });
    const looks = () => Object.entries(SKINS).filter(([id, k]) => (k.holiday ? ownsHoliday('skins', id) : k.from ? k.from !== CH.id : !k.hero || k.hero === CH.id)).map(([id, k]) => {
      const own = id === 'default' || !!k.holiday || !!save.skins[id], on = (save.skin || 'default') === id, L = k.look || CH.look, lend = k.from && WEAPONS[CHARACTERS[k.from].weapons[0]];
      const wear = () => { save.skin = id; changed = true; persist(); return true; };
      const it = { id, icon: `<i class="aswatch" style="--a:${L.a};--t:${L.t}">${k.icon}</i>`, name: k.name, col: L.a, own: on, full: k.desc, body: lend ? tags([[lend.icon, `Lends ${lend.name}`]]) : '', foot: own ? 'Wear' : k.story ? '🔒' : `🐲 ${k.cost}` };
      if (on) return { ...it, state: 'Wearing' };
      if (own) return { ...it, btns: [{ label: 'Wear', go: wear }] };
      if (k.story) return { ...it, dim: true, state: 'Finish the story' };
      return { ...it, btns: [{ label: `Buy 🐲 ${k.cost}`, off: need(k.cost), big: true, go: () => { if (save.scales < k.cost) return false; save.scales -= k.cost; save.skins[id] = true; return wear(); } }] };
    });
    shelf({ title: 'Armoury', chipText: () => `🐲 ${save.scales}`, onClose: () => res(changed), tabs: { up: { label: '🛡️ Upgrades', list: upgrades }, wp: { label: '⚔️ Weapons', list: weapons }, looks: { label: '🎨 Looks', list: looks } } });
  });
}

// Trading Post: swap your currency (dragon scales, sealed boxes…) for weapons and ingredients.
export function tradingPost() {
  return new Promise((res) => {
    const weapons = () => SHOP_WEAPONS.map((id) => {
      const w = WEAPONS[id], own = !!save.weapons[id], cost = w.shop.cost;
      return { id, icon: w.icon, name: w.name, col: w.color, own, foot: `🐲 ${cost}`, state: 'Owned', full: w.desc, body: tags(traits(w)),
        btns: own ? [] : [{ label: `Buy 🐲 ${cost}`, off: need(cost), big: true, go: () => { if (save.scales < cost) return false; save.scales -= cost; save.weapons[id] = true; persist(); return true; } }] };
    });
    const market = () => Object.entries(INGREDIENTS).map(([id, g]) => {
      const [sp, bp] = PRICE[g.rar], have = save.pantry[id] || 0;
      return { id, icon: g.icon, name: g.name, col: RARITY[g.rar].color, foot: `×${have}`, body: `<p class="abig">×${have}</p><p class="asub">${RARITY[g.rar].name}</p>`,
        btns: [...(bp ? [{ label: `Buy 🐲 ${bp}`, off: need(bp), go: () => buyIng(id) }] : []), { label: `Sell +${sp}`, off: have ? '' : 'None to sell', alt: !!bp, go: () => sellIng(id) }] };
    });
    shelf({ title: 'Trading Post', chipText: () => `🐲 ${save.scales}`, onClose: res,
      tabs: { wp: { label: '⚔️ Weapons', list: weapons }, food: { label: '🧺 Food', list: market } } });
  });
}

export function garage() {
  return new Promise((res) => {
    const pic = (id) => { // Dacius's relics have hand-drawn art; every other hero's use their icon
      const c = cv(36, 24), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      drawRelic(g, id, 18, 22, id === 'sedan' ? 1 : 1.3); return `<img class="arelic" alt="" src="${c.toDataURL()}">`;
    };
    const list = () => RELICS.map((r) => {
      const n = save.relics[r.id] || 0, st = RELIC_SETS[r.cat], mates = RELICS.filter((x) => x.cat === r.cat), done = setDone(r.cat);
      const set = `<div class="aset ${done ? 'done' : ''}"><b>${st.icon} ${st.name} ${mates.filter((x) => save.relics[x.id]).length}/${mates.length}</b><span>${done ? '✔' : '🔒'} ${st.desc}</span></div>`;
      return { id: r.id, icon: n ? (CH.relics ? r.icon : pic(r.id)) : '<b class="aq">?</b>', name: n ? r.name : '???', col: r.color || '#e8a030', own: n > 0, dim: !n, body: `<p class="asub">${n ? r.desc : 'High ground and quiet rooms'}</p>${set}` };
    });
    shelf({ title: 'Garage', chipText: () => `🏆 ${RELICS.filter((r) => save.relics[r.id]).length}/${RELICS.length}`, onClose: res, tabs: { all: { label: '', list } } });
  });
}

// resolves 'prestige' if the player prestiged the hero
export function records(tab = 'all') {
  return new Promise((res) => {
    const stats = [['Runs', save.runs], ['Bosses', save.dragonKills], ['Wins', save.wins], ['Ducks', save.ducksDelivered], ['Kills', save.totalKills], ['Chase', `${save.bestGolden}s`], ['Gauntlets', save.gauntletWins], ['Tier', save.maxHeat]];
    const mast = heroTrees().map((k) => { const t = treeInfo(k);
      const l = masteryLevel(k), xp = save.mastery[k] || 0, nx = MASTERY_XP[Math.min(5, l + 1)], pv = MASTERY_XP[l];
      const pct = l >= 5 ? 100 : ((xp - pv) / (nx - pv)) * 100;
      return `<div class="mtree" style="--tc:${t.color}"><b>${t.icon} ${t.name} · ${l}/5</b><span class="fbar"><i style="width:${pct.toFixed(0)}%"></i></span>
        <ol>${MASTERY[k].map((m, i) => `<li class="${i < l ? 'on' : ''}">${m}</li>`).join('')}</ol></div>`;
    }).join('');
    const dec = DECREES.map((d) => `<div class="dec ${save.decrees[d.id] ? 'on' : ''}"><span>${d.icon}</span><b>${d.name}</b><small>${d.desc}</small><em>${save.decrees[d.id] ? '✔' : `🐲 ${d.reward}`}</em></div>`).join('');
    const S = STORY[CH.id], sv = storyOf(save);
    const chs = S.chapters.map((c, i) => [i + 1, c.title, i < sv.ch, [...(c.open || []), ...(c.done || (i === 5 ? S.finale : []))]]).concat([['★', 'Epilogue', sv.epi, S.epilogue]]);
    const book = chs.map(([n, t, on], i) => `<button class="dec ${on ? 'on' : ''}" data-ch="${i}" ${on ? '' : 'disabled'}><span>${on ? '📖' : '🔒'}</span><b>${n}. ${on ? t : '???'}</b><small>${on ? '▶ Replay' : i < 6 ? `🔒 Clear stage ${n}` : `🔒 Win the ${CH.modes.dragons}`}</small></button>`).join('');
    const cp = completion(), pr = save.prestige || 0, hd = save.hoard || 0, cur = CH.words.currency;
    const PL = { story: '📖 Story', tiers: '🌡️ Tiers', relics: '🎸 Relics', decrees: '📜 Decrees', armoury: '🛡️ Armoury', mastery: '🎓 Mastery', garden: '🌸 Garden' };
    const comp = Object.entries(cp.parts).map(([k, v]) => `<div><b>${Math.floor(Math.min(1, v) * 100)}%</b><span>${PL[k]}</span></div>`).join('');
    const pn = openPanel(`${head('Records', chip(`✅ ${cp.pct}%`, 'mint') + (pr ? chip(`⭐ ${pr}`, 'gold') : '') + (hd ? chip(`🐲 ×${scaleMul().toFixed(1)}`, 'gold') : ''))}
      <div class="atabs five" role="tablist">${[['all', '🏆 Totals'], ['story', '📖 Story'], ['skill', '🎓 Skill'], ['goals', '📜 Goals'], ['star', '⭐ Prestige']].map(([k, l]) => `<button data-tab="${k}" role="tab">${l}</button>`).join('')}</div>
      <div class="rpane" data-pane="all"><div class="stats">${comp}</div>
      <div class="stats">${stats.map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div></div>
      <div class="rpane" data-pane="story"><h3 class="ph3">Story <small>${storyCount(save)}/${STORY_LEN}</small></h3><div class="decs">${book}</div></div>
      <div class="rpane" data-pane="goals"><h3 class="ph3">Treasures <small>${treasureShelf().filter((q) => q.got).length}/${treasureShelf().length}</small></h3><div class="decs">${treasureShelf().map(({ t, got }) => `<div class="dec ${got ? 'on' : ''}"><span>${got ? t.icon : '🔒'}</span><b>${got ? t.name : '???'}</b><small>${got ? t.desc : 'Hidden in a big building'}</small></div>`).join('')}</div>
      <h3 class="ph3">Decrees <small>${DECREES.filter((d) => save.decrees[d.id]).length}/${DECREES.length}</small></h3><div class="decs">${dec}</div></div>
      <div class="rpane" data-pane="skill"><div class="mast">${mast}</div></div>
      <div class="rpane" data-pane="star"><h3 class="ph3">Prestige <small>⭐ ${pr}/${MAX_PRESTIGE}</small></h3><div class="pgrid"><div><b>🌀 Resets</b><span>Armoury · mastery · tiers · ${cur.icon}</span></div><div><b>🛡️ Keeps</b><span>Story · relics · skins · hoard</span></div>
        <div><b>👹 Foes</b><span>+40% HP · +20% dmg · +12% speed</span></div><div><b>⭐ You</b><span>+10% dmg · +10 HP · +30% ${cur.icon} · free blue card · golden weapons</span></div></div>
      <p><button class="btn alt" id="pPrestige" ${canPrestige() ? '' : 'disabled'}>${pr >= MAX_PRESTIGE ? 'Max prestige!' : canPrestige() ? 'Prestige' : `Win a ${CH.modes.hell} first`}</button></p>
      <h3 class="ph3">Dragon Hoard <small>🐲 ${hd}/${MAX_HOARD}</small></h3><div class="pgrid"><div><b>🔥 Melt all ${cur.icon}</b><span>→ 1 hoard star</span></div><div><b>⭐ Each star</b><span>+50% ${cur.icon} forever · +5% dmg</span></div><div><b>🌟 Now</b><span>×${scaleMul().toFixed(1)} ${cur.icon}</span></div></div>
      <p><button class="btn alt" id="pHoard" ${canHoard() ? '' : 'disabled'}>${hd >= MAX_HOARD ? 'Hoard full!' : `Melt ${hoardCost()}+ ${cur.icon}`}</button></p></div>
      <div class="btns"><button class="btn" id="pClose">Back</button></div>`, 'menu recs');
    const show = (k) => { pn.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === k); b.setAttribute('aria-selected', b.dataset.tab === k); }); pn.querySelectorAll('.rpane').forEach((d) => d.classList.toggle('hidden', d.dataset.pane !== k)); };
    pn.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { sfx.tick(); show(b.dataset.tab); }; }); show(tab);
    pn.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', async () => { const c = chs[+b.dataset.ch]; closePanel(); await sayAll(c[3]); records('story').then(res); }));
    const pb = pn.querySelector('#pPrestige');
    if (pb) pb.onclick = () => {
      if (!pb.dataset.sure) { pb.dataset.sure = 1; pb.textContent = 'Press again to start over'; sfx.card(); return; }
      prestige(); sfx.infinite(); closePanel(); res('prestige');
    };
    const hb = pn.querySelector('#pHoard');
    if (hb) hb.onclick = () => {
      if (!hb.dataset.sure) { hb.dataset.sure = 1; hb.textContent = `Press again to melt all ${save.scales}`; sfx.card(); return; }
      if (meltHoard()) { sfx.infinite(); closePanel(); records('star').then(res); }
    };
    closeBtn(pn, res);
  });
}
