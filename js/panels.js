// Garden menus: Princess A's flower book, Royal Armoury shop, Garage trophy shelf, Hall of Records.
import { openPanel, closePanel, PRINCESS, head, chip, toast } from './ui.js';
import { save, persist } from './save.js';
import { FLOWERS, gardenDone } from './flowers.js';
import { treasureShelf } from './treasures.js';
import { heroUpgrades, up, buyUpgrade, buyWeapon, MASTERY, MASTERY_XP, masteryLevel, DECREES, completion, canPrestige, prestige, PRESTIGE_DESC, MAX_PRESTIGE, MAX_HOARD, hoardCost, canHoard, meltHoard, scaleMul, GOLD_COST, buyGold } from './meta.js';
import { WEAPONS, weaponOpen, heroWeapons, SHOP_WEAPONS, traits } from './weapons.js';
import { SKINS } from './shop.js';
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
const tags = (list) => `<span class="tags">${list.map(([i, l]) => `<span class="tg">${i} ${l}</span>`).join('')}</span>`;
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

// Garden Kitchen: cook one meal per run from pantry ingredients. Resolves the meal card or null.
export function kitchen() {
  return new Promise((res) => {
    const render = () => {
      const ing = (id, n) => { const g = INGREDIENTS[id], have = save.pantry[id] || 0; return `<span class="ing r-${g.rar} ${have >= n ? 'ok' : ''}" title="${g.name} (${RARITY[g.rar].name})">${g.icon} ${have}/${n}</span>`; };
      const pantry = Object.entries(INGREDIENTS).map(([id, g]) => `<span class="ing r-${g.rar} ${save.pantry[id] ? 'ok' : 'none'}" title="${g.name} · ${RARITY[g.rar].name}">${g.icon} <b>${save.pantry[id] || 0}</b></span>`).join('');
      const rows = RECIPES.map((r, i) => {
        const c = byId[r.meal], rar = recipeRar(r), ok = canCook(r);
        return `<div class="recipe r-${rar} ${ok ? 'ok' : ''}"><div class="ri">${c.icon}</div><div class="rb"><b>${c.name}</b> <small class="rt">${RARITY[rar].name}</small><span class="fx">${effects(c.desc).join(' · ')}</span>
          <div class="rneed">${Object.entries(r.needs).map(([id, n]) => ing(id, n)).join('')}</div></div>
          <button class="btn price" data-i="${i}" ${ok ? '' : 'disabled'}>Cook</button></div>`;
      }).join('');
      const xs = Object.entries(INGREDIENTS).filter(([, g]) => TRADE[g.rar]).map(([id, g]) => { const [from, n] = TRADE[g.rar]; return `<button class="xchg r-${g.rar}" data-x="${id}" ${canTrade(id) ? '' : 'disabled'} title="${g.name}: costs ${n} ${RARITY[from].name.toLowerCase()} ingredients">${g.icon} <small>${n} ${RARITY[from].name}</small></button>`; }).join('');
      const pn = openPanel(`${head('Kitchen', chip('1 meal / run'))}
        <div class="pantry">${pantry}</div>
        <div class="recipes">${rows}</div>
        <h3 class="ph3">💫 Trade up</h3><div class="xchgs">${xs}</div>
        <div class="btns"><button class="btn alt" id="pClose">Skip</button></div>`, 'menu');
      pn.querySelectorAll('.recipe .btn[data-i]').forEach((b) => b.addEventListener('click', () => { const r = RECIPES[+b.dataset.i]; if (cook(r)) { closePanel(); res(byId[r.meal]); } }));
      pn.querySelectorAll('.xchg[data-x]').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.x; if (trade(id)) { sfx.card(); toast(`💫 +1 ${INGREDIENTS[id].icon} ${INGREDIENTS[id].name}`); render(); } }));
      pn.querySelector('#pClose').onclick = () => { closePanel(); res(null); };
    };
    render();
  });
}

// Armoury: two tabs of picture tiles; the picked one opens beside them with one button. Layout rules: DESIGN.md.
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
    const weapons = () => heroWeapons().filter((id) => !WEAPONS[id].shop || weaponOpen(save, id)).map((id) => {
      const w = WEAPONS[id], own = weaponOpen(save, id), gold = !!save.gold[id], pr = save.prestige > 0;
      const it = { id, icon: w.icon, name: (gold ? 'Golden ' : '') + w.name, col: gold ? '#ffcf4a' : w.color, gold, full: w.desc, body: tags(traits(w)), own: own && (gold || !pr) };
      if (!own) return { ...it, cost: w.unlock.cost, verb: 'Buy', buy: () => buyWeapon(id), body: `${it.body}<p class="afree">🔑 Free: ${w.unlock.desc}</p>` };
      if (gold) return { ...it, state: 'Golden', body: tags([...traits(w), ['⚔️', '+40% dmg'], ['💨', '+10% speed']]) };
      if (!pr) return { ...it, state: 'Owned', body: `${it.body}<p class="alock">🔒 Golden at ⭐1</p>` };
      return { ...it, cost: GOLD_COST, verb: 'Go gold', buy: () => buyGold(id), body: tags([['⚔️', '+40% dmg'], ['💨', '+10% speed']]) };
    });
    const upgrades = () => heroUpgrades().map((u) => {
      const r = up(u.id), max = r >= u.max, t = rankUp(u, r);
      const pips = u.max > 1 ? `<span class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('')}</span>` : '';
      return { id: u.id, icon: u.icon, name: u.name, col: '#e8a030', pips, own: max, state: u.max > 1 ? 'Maxed' : 'Owned', full: u.max === 1 ? u.desc : '',
        body: `<p class="abig ${u.max === 1 ? 'once' : ''}">${t.big}</p>${t.sub ? `<p class="asub">${t.sub}</p>` : ''}${pips}`,
        ...(max ? {} : { cost: u.cost(r), verb: u.max > 1 ? 'Upgrade' : 'Buy', buy: () => buyUpgrade(u.id) }) };
    });
    const TABS = { up: { label: '🛡️ Upgrades', list: upgrades }, wp: { label: '⚔️ Weapons', list: weapons } };
    const can = (it) => it.cost != null && save.scales >= it.cost;
    const pick = {}; let tab = 'up';
    const pn = openPanel(`${head('Armoury', '<span class="chip gold" id="aCash"></span>')}
      <div class="atabs" role="tablist">${Object.entries(TABS).map(([k, t]) => `<button data-tab="${k}" role="tab">${t.label}</button>`).join('')}</div>
      <div class="awrap"><div class="agrid"></div><div class="adet" aria-live="polite"></div></div>
      <div class="btns"><button class="btn" id="pClose">Back</button></div>`, 'menu arm');
    const $p = (q) => pn.querySelector(q), grid = $p('.agrid'), det = $p('.adet');
    const detail = (bought) => {
      const it = TABS[tab].list().find((x) => x.id === pick[tab]);
      grid.querySelectorAll('.atile').forEach((b) => { const on = b.dataset.id === it.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      det.style.setProperty('--tc', it.col); det.scrollTop = 0;
      det.innerHTML = tr(`<div class="aico ${bought ? 'pop' : ''}">${it.icon}</div><h3>${it.name}</h3>${it.body}
        ${it.full ? `<button class="ainfo" aria-label="More about this">ⓘ</button><p class="afull hidden">${it.full}</p>` : ''}
        ${it.cost == null ? `<div class="adone">✔ ${it.state}</div>` : `<button class="btn abuy" ${can(it) ? '' : 'disabled'}>${can(it) ? `${it.verb} 🐲 ${it.cost}` : `Need 🐲 ${it.cost - save.scales} more`}</button>`}`);
      const info = det.querySelector('.ainfo'); if (info) info.onclick = () => det.querySelector('.afull').classList.toggle('hidden');
      const buy = det.querySelector('.abuy');
      if (buy) buy.onclick = () => { if (!it.buy()) return; (tab === 'up' ? sfx.level : sfx.infinite)(); draw(true); const b = det.querySelector('.abuy:not([disabled])') || grid.querySelector('.on'); if (b) b.focus({ preventScroll: true }); };
    };
    const draw = (bought) => {
      const list = TABS[tab].list();
      if (!list.some((x) => x.id === pick[tab])) pick[tab] = (list.find(can) || list.find((x) => !x.own) || list[0]).id;
      $p('#aCash').innerHTML = tr(`🐲 ${save.scales}`);
      pn.querySelectorAll('[data-tab]').forEach((b) => { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-selected', b.dataset.tab === tab); });
      grid.innerHTML = tr(list.map((it) => `<button class="atile ${it.own ? 'own' : can(it) ? 'can' : 'poor'} ${it.gold ? 'gold' : ''}" data-id="${it.id}" style="--tc:${it.col}" aria-label="${it.name}" title="${it.name}">
        <span class="ati">${it.icon}</span>${it.pips || ''}<span class="atc">${it.cost == null || it.own ? '✔' : `🐲 ${it.cost}`}</span></button>`).join(''));
      detail(bought);
    };
    const choose = (b) => { if (pick[tab] === b.dataset.id) return; pick[tab] = b.dataset.id; sfx.tick(); detail(); };
    grid.addEventListener('click', (e) => { const b = e.target.closest('.atile'); if (b) choose(b); });
    grid.addEventListener('focusin', (e) => { const b = e.target.closest('.atile'); if (b) choose(b); }); // arrow keys preview as they move
    pn.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; sfx.tick(); draw(); }; });
    closeBtn(pn, res);
    draw();
  });
}

// Trading Post: swap your currency (dragon scales, sealed boxes…) for skins and weapons. Resolves true if the skin changed.
export function tradingPost() {
  return new Promise((res) => {
    const cur = CH.words.currency; let changed = false;
    const render = () => {
      const srow = ([id, k]) => {
        const own = id === 'default' || save.skins[id], on = (save.skin || 'default') === id, can = !own && !k.story && save.scales >= k.cost;
        const sw = k.look ? `<i class="skinsw" style="--a:${k.look.a};--t:${k.look.t}"></i>` : `<i class="skinsw" style="--a:${CH.look.a};--t:${CH.look.t}"></i>`;
        return `<div class="shopi ${on ? 'max' : ''}"><div class="si">${sw}</div><div class="sb"><b>${k.icon} ${k.name}</b>${k.from ? tags([[WEAPONS[CHARACTERS[k.from].weapons[0]].icon, WEAPONS[CHARACTERS[k.from].weapons[0]].name]]) : ''}${more(k.desc)}</div>
          ${on ? '<span class="state">Wearing</span>' : k.story && !own ? '<span class="state lock">Story reward</span>' : `<button class="btn price ${own ? 'alt' : ''}" data-s="${id}" ${!own && !can ? 'disabled' : ''}>${own ? 'Wear' : `${cur.icon} ${k.cost}`}</button>`}</div>`;
      };
      const skins = Object.entries(SKINS).filter(([, k]) => (!k.hero || k.hero === CH.id) && !k.from).map(srow).join('');
      const colours = Object.entries(SKINS).filter(([, k]) => k.from && k.from !== CH.id).map(srow).join('');
      const wrow = (id) => {
        const w = WEAPONS[id], own = !!save.weapons[id], can = !own && save.scales >= w.shop.cost;
        return `<div class="shopi ${own ? 'max' : ''}"><div class="si">${w.icon}</div><div class="sb"><b>${w.name}</b>${tags(traits(w))}${more(w.desc)}</div>
          ${own ? '<span class="state">Owned</span>' : `<button class="btn price" data-w="${id}" ${can ? '' : 'disabled'}>${cur.icon} ${w.shop.cost}</button>`}</div>`;
      };
      const wps = SHOP_WEAPONS.filter((id) => !WEAPONS[id].power).map(wrow).join(''), pows = SHOP_WEAPONS.filter((id) => WEAPONS[id].power).map(wrow).join('');
      const mkt = Object.entries(INGREDIENTS).map(([id, g]) => { const [sp, bp] = PRICE[g.rar], have = save.pantry[id] || 0;
        return `<div class="mkt r-${g.rar}"><span title="${g.name}">${g.icon} <b>${have}</b></span><button class="xchg r-${g.rar}" data-sell="${id}" ${have ? '' : 'disabled'} title="Sell 1 ${g.name}">Sell +${sp}</button>${bp ? `<button class="xchg buy r-${g.rar}" data-buy="${id}" ${save.scales >= bp ? '' : 'disabled'} title="Buy 1 ${g.name}">Buy ${bp}</button>` : ''}</div>`; }).join('');
      const pn = openPanel(`${head('Trading Post', chip(`${cur.icon} ${save.scales}`, 'gold'))}
        <h3 class="ph3">Pantry Market</h3><div class="mkts">${mkt}</div>
        <h3 class="ph3">Hero Powers</h3><div class="shop">${pows}</div>
        <h3 class="ph3">Weapons</h3><div class="shop">${wps}</div>
        <h3 class="ph3">Skins</h3><div class="shop">${skins}</div>
        <h3 class="ph3">Hero Colours <small>+ their weapon</small></h3><div class="shop">${colours}</div><div class="btns"><button class="btn" id="pClose">Back</button></div>`, 'menu');
      tapMore(pn);
      pn.querySelectorAll('.shopi .btn[data-g]').forEach((b) => b.addEventListener('click', () => { if (buyGold(b.dataset.g)) { sfx.infinite(); render(); } }));
      pn.querySelectorAll('[data-sell]').forEach((b) => b.addEventListener('click', () => { if (sellIng(b.dataset.sell)) { sfx.card(); render(); } }));
      pn.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => { if (buyIng(b.dataset.buy)) { sfx.card(); render(); } }));
      pn.querySelectorAll('.shopi .btn[data-w]').forEach((b) => b.addEventListener('click', () => { const w = WEAPONS[b.dataset.w]; if (save.scales < w.shop.cost) return; save.scales -= w.shop.cost; save.weapons[b.dataset.w] = true; persist(); sfx.infinite(); render(); }));
      pn.querySelectorAll('.shopi .btn[data-s]').forEach((b) => b.addEventListener('click', () => {
        const id = b.dataset.s, k = SKINS[id];
        if (id !== 'default' && !save.skins[id]) { if (k.story || save.scales < k.cost) return; save.scales -= k.cost; save.skins[id] = true; sfx.infinite(); } else sfx.level();
        save.skin = id; persist(); changed = true; render();
      }));
      pn.querySelector('#pClose').onclick = () => { closePanel(); res(changed); };
    };
    render();
  });
}

export function garage() {
  return new Promise((res) => {
    const found = RELICS.filter((r) => save.relics[r.id]).length;
    const sets = Object.entries(RELIC_SETS).map(([cat, st]) => {
      const rs = RELICS.filter((r) => r.cat === cat), done = setDone(cat);
      return `<div class="rset ${done ? 'done' : ''}"><div class="rsh">${st.icon} <b>${st.name}</b> <small>${rs.filter((r) => save.relics[r.id]).length}/${rs.length}</small></div>
        <div class="rsd">${done ? '✔ ' : '🔒 '}${st.desc}</div>
        <div class="rtiles">${rs.map((r) => `<div class="rtile ${save.relics[r.id] ? 'got' : ''}" data-id="${r.id}" title="${save.relics[r.id] ? r.desc : 'Not found yet'}"><span class="rc"></span><b>${save.relics[r.id] ? r.name : '???'}</b>${save.relics[r.id] > 1 ? `<small>×${save.relics[r.id]}</small>` : ''}</div>`).join('')}</div></div>`;
    }).join('');
    const pn = openPanel(`${head('Garage', chip(`${found}/${RELICS.length}`, 'gold'))}
      <p class="psub">Relics hide on plateaus and in rooms.</p>
      <div class="garage">${sets}</div><div class="btns"><button class="btn" id="pClose">Back</button></div>`, 'menu');
    pn.querySelectorAll('.rtile').forEach((el) => {
      const id = el.dataset.id, c = cv(36, 22), g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      if (save.relics[id]) drawRelic(g, id, 18, 20, id === 'sedan' ? 1 : 1.3);
      else { g.fillStyle = '#ffffff22'; g.font = 'bold 16px Rubik, sans-serif'; g.textAlign = 'center'; g.fillText('?', 18, 17); }
      el.querySelector('.rc').appendChild(c);
    });
    closeBtn(pn, res);
  });
}

// resolves 'prestige' if the player prestiged the hero
export function records() {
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
      <div class="stats">${comp}</div>
      <div class="stats">${stats.map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div>
      <h3 class="ph3">Story <small>${storyCount(save)}/${STORY_LEN}</small></h3><div class="decs">${book}</div>
      <h3 class="ph3">Treasures <small>${treasureShelf().filter((q) => q.got).length}/${treasureShelf().length}</small></h3><div class="decs">${treasureShelf().map(({ t, got }) => `<div class="dec ${got ? 'on' : ''}"><span>${got ? t.icon : '🔒'}</span><b>${got ? t.name : '???'}</b><small>${got ? t.desc : 'Hidden in a big building'}</small></div>`).join('')}</div>
      <h3 class="ph3">Mastery</h3><div class="mast">${mast}</div>
      <h3 class="ph3">Decrees <small>${DECREES.filter((d) => save.decrees[d.id]).length}/${DECREES.length}</small></h3><div class="decs">${dec}</div>
      <h3 class="ph3">Prestige <small>⭐ ${pr}/${MAX_PRESTIGE}</small></h3><div class="pgrid"><div><b>🌀 Resets</b><span>Armoury · mastery · tiers · ${cur.icon}</span></div><div><b>🛡️ Keeps</b><span>Story · relics · skins · hoard</span></div>
        <div><b>👹 Foes</b><span>+40% HP · +20% dmg · +12% speed</span></div><div><b>⭐ You</b><span>+10% dmg · +10 HP · +30% ${cur.icon} · free blue card · golden weapons</span></div></div>
      <p><button class="btn alt" id="pPrestige" ${canPrestige() ? '' : 'disabled'}>${pr >= MAX_PRESTIGE ? 'Max prestige!' : canPrestige() ? 'Prestige' : `Win a ${CH.modes.hell} first`}</button></p>
      <h3 class="ph3">Dragon Hoard <small>🐲 ${hd}/${MAX_HOARD}</small></h3><div class="pgrid"><div><b>🔥 Melt all ${cur.icon}</b><span>→ 1 hoard star</span></div><div><b>⭐ Each star</b><span>+50% ${cur.icon} forever · +5% dmg</span></div><div><b>🌟 Now</b><span>×${scaleMul().toFixed(1)} ${cur.icon}</span></div></div>
      <p><button class="btn alt" id="pHoard" ${canHoard() ? '' : 'disabled'}>${hd >= MAX_HOARD ? 'Hoard full!' : `Melt ${hoardCost()}+ ${cur.icon}`}</button></p>
      <div class="btns"><button class="btn" id="pClose">Back</button></div>`, 'menu');
    pn.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', async () => { const c = chs[+b.dataset.ch]; closePanel(); await sayAll(c[3]); records().then(res); }));
    const pb = pn.querySelector('#pPrestige');
    if (pb) pb.onclick = () => {
      if (!pb.dataset.sure) { pb.dataset.sure = 1; pb.textContent = 'Press again to start over'; sfx.card(); return; }
      prestige(); sfx.infinite(); closePanel(); res('prestige');
    };
    const hb = pn.querySelector('#pHoard');
    if (hb) hb.onclick = () => {
      if (!hb.dataset.sure) { hb.dataset.sure = 1; hb.textContent = `Press again to melt all ${save.scales}`; sfx.card(); return; }
      if (meltHoard()) { sfx.infinite(); closePanel(); records().then(res); }
    };
    closeBtn(pn, res);
  });
}
