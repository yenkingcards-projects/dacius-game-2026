// DOM overlay: HUD, card picks, dialogs, banners. Crisp text on top of the pixel canvas.
import { portrait, S } from './sprites.js';
import { CARDS, COMBOS, TREE_BONUS, TREE_SKILLS, treeCount, tierNeed, treeInfo, heroTrees } from './cards.js';
import { CH, tr } from './characters.js';
import { isTouch, fmtTime } from './util.js';
import { EVENTS } from './events.js';
import { HOLIDAYS } from './holidays.js';
import { relicById } from './relics.js';
import { sfx } from './audio.js';
import { liveCards } from './foil.js';

const $ = (s) => document.querySelector(s);
let panelOpen = false, panelSeq = 0;
export const isPanelOpen = () => panelOpen;

// raw: skip the hero word-swap (the hero picker lists every hero by their real name).
export function openPanel(html, cls = '', raw = false) {
  const pn = $('#panel'); panelSeq++;
  pn.className = cls; pn.innerHTML = raw ? html : tr(html);
  // Any menu with a close button also gets a corner ✕ (and Esc).
  const cb = pn.querySelector('#pClose');
  if (cb) { const x = document.createElement('button'); x.className = 'px'; x.setAttribute('aria-label', 'Close'); x.textContent = '✕'; x.onclick = () => cb.click(); pn.prepend(x); }
  // Keyboard players get a footer hint, and focus starts on the safe choice (Back / Resume), never on a Buy button.
  const ft = pn.querySelector(':scope > .btns');
  if (ft && !isTouch && /menu|pause/.test(cls)) ft.insertAdjacentHTML('afterbegin', `<span class="keyhint"><kbd>Esc</kbd> back <kbd>↑↓←→</kbd> move <kbd>Enter</kbd> select</span>`);
  $('#overlay').classList.remove('hidden'); panelOpen = true;
  const first = !isTouch && !/choose|dialog/.test(cls) && (pn.querySelector('#pClose, #pRes') || pn.querySelector('.btns .btn'));
  if (first) first.focus({ preventScroll: true });
  return pn;
}
// Arrow keys move focus to the nearest button in that direction, like a console menu.
const NAV = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', (e) => {
  const d = NAV[e.key]; if (!d || !panelOpen) return;
  const els = [...$('#panel').querySelectorAll('button:not([disabled]), input')].filter((el) => el.offsetParent);
  if (!els.length) return;
  e.preventDefault(); e.stopPropagation();
  const cur = document.activeElement;
  if (!els.includes(cur)) { els[0].focus(); return; }
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  let best = null, bs = Infinity;
  for (const el of els) {
    if (el === cur) continue;
    const q = el.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
    const along = dx * d[0] + dy * d[1], across = Math.abs(dx * d[1] + dy * d[0]);
    if (along <= 4) continue;
    const sc = along + across * 2.5; if (sc < bs) { bs = sc; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); sfx.tick(); }
}, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && panelOpen) { const x = $('#panel .px'); if (x) { e.stopPropagation(); x.click(); } } }, true);
// Shared building blocks so every screen looks the same.
export const head = (title, right = '') => `<div class="phead"><h2 class="ptitle">${title}</h2>${right}</div>`;
export const chip = (body, cls = '') => `<span class="chip ${cls}">${body}</span>`;
export function closePanel() { $('#overlay').classList.add('hidden'); $('#panel').innerHTML = ''; panelOpen = false; }

const RL = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', combo: '∞ Combo Piece', royal: 'Royal Boon', mod: 'Hell Modifier', deal: '🃏 Trade-off', road: '🛤️ Crossroads', shrine: '🕯️ Shrine Blessing', meal: 'Garden Kitchen', tree: 'Skill Tree', weapon: 'Weapon' };
// the colour of the sky behind a card's picture when no skill tree sets it
const RC = { common: '#b08060', rare: '#3a8ae0', epic: '#a050e8', legendary: '#e8a030', combo: '#6a5aff', royal: '#ff70b0', mod: '#e03a1a', deal: '#18a088', road: '#3a9a5a', shrine: '#3ab0d8', meal: '#7ab040' };
// Card text read at a glance: one effect per line, the numbers bold, "bigger per level" as a small ▲ tag at the bottom.
const LVL = /\s*(?:(?:Bigger|More|Each level)[^.]*per level|Each level [^.]*)\.?\s*$/i;
export function cardText(d) {
  if (!d || /<[a-z]/i.test(d)) return d || '';
  let up = ''; const m = d.match(LVL);
  if (m) { up = m[0].trim().replace(/\.$/, '').replace(/^Each level /i, '').replace(/ per level$/i, '').replace(/^(Bigger|More)\b/, (w) => w.toLowerCase()); d = d.slice(0, m.index); }
  const lines = d.split(/\.\s+|,\s+(?=[+−\-\d])|:\s+(?=[a-z+−\d])/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
  const bold = (x) => x.replace(/([+−\-]?\d[\d.,]*(?:%|×|s\b| HP\b)?)/g, '<b>$1</b>');
  return lines.map((x) => `<span class="cl">${bold(x)}</span>`).join('') + (up ? `<span class="cup">▲ ${up} each level</span>` : '');
}
export function cardHTML(c, i, lv = 0) {
  const tree = c.tree ? treeInfo(c.tree) : null, pick = c.rar === 'tree' || c.rar === 'weapon';
  const kind = pick ? (c.rar === 'tree' ? 'Skill tree' : 'Weapon') : tree ? `${tree.name} · tier ${c.tier}` : RL[c.rar] || '';
  return `<button class="card r-${c.rar}" data-i="${i}" style="--d:${i * 80}ms;${cardCol(c) ? `--tc:${cardCol(c)}` : ''}"><canvas class="cfoil" aria-hidden="true"></canvas>
    <div class="cart">${isTouch ? '' : `<kbd>${i + 1}</kbd>`}${c.max > 1 && c.max < 99 ? `<div class="clv">${lv ? `Lv ${lv + 1} / ${c.max}` : `New · 1 / ${c.max}`}</div>` : ''}</div>
    <div class="cname">${c.name}</div>
    <div class="cdesc">${cardText(c.desc)}</div>
    ${c.flavor ? `<div class="cflav">${c.flavor}</div>` : ''}
    <div class="crar"><span>${kind}</span>${pick || !tree ? '' : `<b>${RL[c.rar] || ''}</b>`}</div>
  </button>`;
}
const cardCol = (c) => c.color || (c.tree ? treeInfo(c.tree).color : '');
// reroll (optional): { left: () => n, roll: () => ({ cards, levels }) }
export function chooseCard({ title, sub = '', cards, levels = [], reroll = null, skip = '' }) {
  return new Promise((res) => {
    let armed = false, pn;
    const render = () => {
      pn = openPanel(`<h2 class="ptitle">${title}</h2>${sub ? `<p class="psub">${sub}</p>` : ''}
        <div class="cards">${cards.map((c, i) => cardHTML(c, i, levels[i] || 0)).join('')}</div>
        ${(reroll && reroll.left() > 0) || skip ? `<div class="btns">${reroll && reroll.left() > 0 ? `<button class="btn alt" id="reroll">🎲 Reroll ×${reroll.left()}</button>` : ''}${skip ? `<button class="btn alt" id="cskip">${skip}</button>` : ''}</div>` : ''}`, 'choose');
      pn.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => done(+b.dataset.i)));
      liveCards(pn, cards.map((c) => ({ id: c.id, name: c.name, rar: c.rar, icon: tr(c.icon), col: cardCol(c) || RC[c.rar] })));
      const rb = pn.querySelector('#reroll'); if (rb) rb.addEventListener('click', doReroll);
      const sk = pn.querySelector('#cskip'); if (sk) sk.addEventListener('click', () => done(-1));
    };
    const doReroll = () => { if (!armed || !reroll || reroll.left() <= 0) return; const r = reroll.roll(); cards = r.cards; levels = r.levels; sfx.card(); render(); };
    setTimeout(() => (armed = true), 450);
    const kh = (e) => { if (skip && e.key === 'Escape') return done(-1); const n = parseInt(e.key, 10); if (n >= 1 && n <= cards.length) done(n - 1); if (e.key === 'r' || e.key === 'R') doReroll(); };
    const done = (i) => { if (!armed) return; removeEventListener('keydown', kh); sfx.card(); closePanel(); res(i < 0 ? null : cards[i]); };
    render();
    addEventListener('keydown', kh);
  });
}
// Weapon picker: a grid of small tiles (every weapon always on screen, the grid scrolls if it must) and one detail pane.
// Arrows / A D cycle, 1–9 jump, Enter or Space picks. Tap a tile to look, tap it again (or the button) to pick.
// ult (optional): { alts: [{ id, icon, name, open, lock }], pick } hero ultimates the hero can swap in for the weapon's own;
// tapping one (or P) sets ult.pick ('' = the weapon's own), which the caller saves.
export function chooseWeapon(list, last, ult) {
  return new Promise((res) => {
    let i = Math.max(0, list.findIndex((w) => w.id === last)), armed = false;
    const tile = (w, k) => `<button class="wtile" data-i="${k}" style="--tc:${w.color}">${k < 9 && !isTouch ? `<kbd>${k + 1}</kbd>` : ''}<span class="wti">${w.icon}</span><span class="wtn">${w.name}</span></button>`;
    const own = list.filter((w) => !w.shop && !w.borrow), lent = list.filter((w) => w.borrow), shop = list.filter((w) => w.shop);
    const pn = openPanel(`<h2 class="ptitle">Choose Your Weapon</h2><div class="wpick"><div class="wgrid">
      <div class="wgl">${CH.short}'s weapons</div>${own.map((w) => tile(w, list.indexOf(w))).join('')}
      ${lent.length ? `<div class="wgl">Borrowed (armour colours)</div>${lent.map((w) => tile(w, list.indexOf(w))).join('')}` : ''}
      ${shop.length ? `<div class="wgl">Trading Post</div>${shop.map((w) => tile(w, list.indexOf(w))).join('')}` : ''}</div>
      <div class="wdet"></div></div><div class="btns"><button class="btn big" id="wGo">PICK</button></div>`, 'choose wpanel');
    const tiles = [...pn.querySelectorAll('.wtile')], det = pn.querySelector('.wdet'), go = pn.querySelector('#wGo');
    const show = (k) => {
      i = (k + list.length) % list.length; const w = list[i];
      tiles.forEach((t) => t.classList.toggle('on', +t.dataset.i === i));
      det.style.setProperty('--tc', w.color);
      det.innerHTML = tr(`<div class="wdi">${w.icon}</div><div class="wdn">${w.name}</div>${w.tags ? `<div class="tags wtags">${w.tags.map(([ic, l]) => `<span class="tg">${ic} ${l}</span>`).join('')}</div>` : ''}<p>${w.desc}</p>
        <div class="wdm"><span>${w.spec.icon} <b>I</b> ${w.spec.name}</span>${ultRow(w)}</div>`);
      det.querySelectorAll('.uopt:not(.off)').forEach((b) => b.addEventListener('click', () => { if (ult.pick !== b.dataset.u) { ult.pick = b.dataset.u; sfx.card(); show(i); } }));
      go.textContent = `PICK ${w.name}`.toUpperCase();
      tiles.find((t) => +t.dataset.i === i).scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    const alts = ult && ult.alts.length ? ult.alts : null;
    // the P line: the weapon's own ultimate, or a row to swap in a hero ultimate (a locked one says what opens it)
    const ultRow = (w) => !alts ? `<span>${w.ult.icon} <b>P</b> ${w.ult.name}</span>`
      : `<div class="wult"><b>P</b><button class="uopt${!ult.pick ? ' on' : ''}" data-u="">${w.ult.icon} ${w.ult.name}</button>${alts.map((a) => a.open
        ? `<button class="uopt${ult.pick === a.id ? ' on' : ''}" data-u="${a.id}">${a.icon} ${a.name}</button>`
        : `<button class="uopt off" disabled>🔒 ${a.name}<small>${a.lock}</small></button>`).join('')}</div>`;
    const cycleUlt = () => { const ids = ['', ...alts.filter((a) => a.open).map((a) => a.id)]; if (ids.length < 2) return; ult.pick = ids[(ids.indexOf(ult.pick) + 1) % ids.length]; sfx.card(); show(i); };
    const done = () => { if (!armed) return; removeEventListener('keydown', kh); sfx.card(); closePanel(); res(list[i].id); };
    const kh = (e) => {
      const k = e.key, n = parseInt(k, 10);
      if (alts && (k === 'p' || k === 'P')) cycleUlt();
      else if (n >= 1 && n <= Math.min(9, list.length)) { show(n - 1); sfx.card(); }
      else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'd' || k === 's') { show(i + 1); sfx.card(); }
      else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'a' || k === 'w') { show(i - 1); sfx.card(); }
      else if (k === 'Enter' || k === ' ') done();
      else return;
      e.preventDefault();
    };
    tiles.forEach((t) => t.addEventListener('click', () => { const k = +t.dataset.i; if (k === i) done(); else { show(k); sfx.card(); } }));
    go.addEventListener('click', done);
    setTimeout(() => (armed = true), 350);
    addEventListener('keydown', kh);
    show(i);
  });
}
export let QUEEN = 'Queen <span class="scr">L</span>', PRINCESS = 'Princess <span class="scr">A</span>';
let NAMES = {};
// Point names, HUD labels and icons at the current hero.
export function applyHeroUI() {
  const r = CH.royals, ps = r.princesses;
  QUEEN = r.queen.name; PRINCESS = ps.length ? ps.map((x) => x.name).join(' & ') : r.queen.name;
  NAMES = { ...Object.fromEntries(Object.entries(HOLIDAYS).map(([id, h]) => ['vendor_' + id, h.merchant.toUpperCase()])), queen: QUEEN, princess: ps[0] ? ps[0].name : QUEEN, princess2: ps[1] ? ps[1].name : '', casual: CH.short, dacius: CH.name.toUpperCase() };
  $('#hud .name').textContent = CH.name.toUpperCase();
  promptText = null; // the same label reads differently for the new hero
  $('.rage-title').textContent = CH.power.name;
  const face = CH.id === 'dacius' ? '' : `#222 url(${portrait('dacius', 4).toDataURL()}) 50% 18% / ${150 * S.dacius.w / 32}% auto no-repeat`; // winged sprites are wider
  document.querySelectorAll('.face').forEach((el) => { el.style.background = face; });
  document.querySelectorAll('#hud .duck-ico')[0].textContent = CH.words.collect.icon;
  document.querySelectorAll('#hud .duck-ico')[1].textContent = CH.words.currency.icon;
  document.documentElement.style.setProperty('--hero', CH.color);
}
const XBTN = '<button class="dx" aria-label="Close">✕</button>';
const SKIPBTN = '<button class="dskip">Skip ▶▶</button>';
// x: show a close button ('skip': a Skip button instead); pressing it (or Esc) resolves 'x' so a dialogue tree can stop at once
export function say(who, text, x) {
  if (who === 'princess' && !CH.royals.princesses.length) who = 'queen';
  return new Promise((res) => {
    const pn = openPanel(`<div class="dlg"><div class="dport"></div><div class="dbody">${x === 'skip' ? SKIPBTN : x ? XBTN : ''}<div class="dname">${NAMES[who] || who}</div>
      <div class="dtext">${text}</div><div class="dnext">▶</div></div></div>`, 'dialog');
    pn.querySelector('.dport').appendChild(portrait(who, 6));
    let armed = false; setTimeout(() => (armed = true), 300);
    const ov = $('#overlay'), mine = panelSeq;
    const done = (e) => {
      const gone = mine !== panelSeq; // another menu (pause, a card pick) opened over this line: let go quietly
      const quit = x && !gone && e && (e.key === 'Escape' || (e.target && e.target.closest && e.target.closest('.dx, .dskip')));
      if (!armed && !gone && !quit) return; removeEventListener('keydown', done); ov.removeEventListener('click', done);
      if (e && e.key && !gone) e.preventDefault(); // or the same Enter also presses Back on a menu that opens right after
      if (!gone) { closePanel(); res(quit ? 'x' : undefined); return; }
      const wait = setInterval(() => { if (!panelOpen) { clearInterval(wait); res(); } }, 200); // carry on once that menu is shut
    };
    addEventListener('keydown', done); ov.addEventListener('click', done);
  });
}
// A dialogue line with answers to pick from (the Queen's questions). opts: [[label, value]]. ✕ or Esc resolves 'x'.
export function ask(who, text, opts) {
  if (who === 'princess' && !CH.royals.princesses.length) who = 'queen';
  return new Promise((res) => {
    const pn = openPanel(`<div class="dlg"><div class="dport"></div><div class="dbody"><div class="dname">${NAMES[who] || who}</div>
      <div class="dtext">${text}</div><div class="dopts">${opts.map(([l, v], i) => `<button class="dopt" data-v="${v}"><kbd>${i + 1}</kbd>${l}</button>`).join('')}</div></div></div>`, 'dialog');
    pn.querySelector('.dbody').insertAdjacentHTML('afterbegin', XBTN);
    pn.querySelector('.dport').appendChild(portrait(who, 6));
    let armed = false; setTimeout(() => (armed = true), 250);
    const done = (v, now) => { if (!armed && !now) return; removeEventListener('keydown', key); closePanel(); res(v); };
    const key = (e) => { const n = +e.key; if (n >= 1 && n <= opts.length) done(opts[n - 1][1]); else if (e.key === 'Escape') done('x', true); };
    addEventListener('keydown', key);
    pn.querySelector('.dx').addEventListener('click', (e) => { e.stopPropagation(); done('x', true); });
    pn.querySelectorAll('.dopt').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); done(b.dataset.v); }));
  });
}
// a whole scene of lines; Skip (or Esc) jumps past the rest
export async function sayAll(lines) { for (const [w, t] of lines) if (await say(w, t, lines.length > 1 && 'skip') === 'x') return; }

export function message(html, buttons = [['OK', 'ok']], cls = 'msg') {
  return new Promise((res) => {
    const pn = openPanel(`${html}<div class="btns">${buttons.map(([l, v], i) => `<button class="btn ${i ? 'alt' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`, cls);
    pn.querySelectorAll('.btn').forEach((b) => b.addEventListener('click', () => { closePanel(); res(b.dataset.v); }));
  });
}
export function codeEntry() {
  return new Promise((res) => {
    const pn = openPanel(`${head('Secret code')}
      <input id="codeIn" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ENTER CODE">
      <div class="btns"><button class="btn" id="codeOk">Try it</button><button class="btn alt" id="pClose">Back</button></div>`, 'msg');
    const inp = pn.querySelector('#codeIn'); setTimeout(() => inp.focus(), 50);
    const fin = (v) => { closePanel(); res(v); };
    pn.querySelector('#codeOk').onclick = () => fin(inp.value);
    pn.querySelector('#pClose').onclick = () => fin(null);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fin(inp.value); if (e.key === 'Escape') fin(null); });
  });
}
const fmtN = (v) => (v === Infinity ? '∞' : v < 1e6 ? Math.round(v).toLocaleString() : v.toExponential(2).replace('e+', 'e'));
export function infinite(combo) {
  return new Promise((res) => {
    sfx.infinite();
    const pn = openPanel(`<div class="inf"><div class="inft">∞ COMBO DETECTED ∞</div><div class="infname">${combo.name}</div><div class="calc"></div>
      <div class="infbig hidden">∞</div><div class="infsub hidden">Infinite damage. Bosses too.</div></div>`, 'infpanel');
    const calc = pn.querySelector('.calc');
    let v = 6, i = 0;
    const add = (h) => { const d = document.createElement('div'); d.innerHTML = h; calc.appendChild(d); calc.scrollTop = 1e6; };
    const iv = setInterval(() => {
      if (i < combo.lines.length) { const a = v; v *= 2; add(`${combo.lines[i]} <b>${fmtN(a)} → ${fmtN(v)}</b>`); }
      else if (v !== Infinity) { const a = v; v = v * v * v; add(`…and again <b>${fmtN(a)} → ${fmtN(v)}</b>`); }
      else {
        clearInterval(iv);
        pn.querySelector('.infbig').classList.remove('hidden'); pn.querySelector('.infsub').classList.remove('hidden');
        setTimeout(() => { closePanel(); res(); }, 1900);
      }
      i++;
    }, 300);
  });
}

let bannerT = 0;
export function banner(t1, t2 = '', ms = 2400, cls = '') {
  const b = $('#banner');
  b.className = cls; b.querySelector('.b1').textContent = tr(t1); b.querySelector('.b2').textContent = tr(t2);
  void b.offsetWidth; b.classList.add('show');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms);
}
// A toast that repeats the last one (same text before any number, like "🐤 +1 (5)") refreshes it instead of stacking up.
const toastKey = (t) => String(t).replace(/[\d.,+×%()]+/g, '#').trim();
export function toast(t) {
  const box = $('#toasts'), key = toastKey(t), last = box.lastElementChild;
  if (last && last.dataset.k === key) {
    last.textContent = tr(t); last.style.animation = 'none'; void last.offsetWidth; last.style.animation = ''; last.classList.add('bump');
    clearTimeout(last._t); last._t = setTimeout(() => last.remove(), 2200); return;
  }
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = tr(t); el.dataset.k = key;
  box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  el._t = setTimeout(() => el.remove(), 2200);
}
let promptText = null;
export function setPrompt(t) {
  if (t === promptText) return; promptText = t;
  const el = $('#prompt'); if (!t) el.classList.add('hidden'); else { el.classList.remove('hidden'); el.innerHTML = tr(t); }
}
export function hudShow(on, mode = 'run') {
  $('#hud').classList.toggle('hidden', !on);
  document.body.classList.toggle('in-run', on && mode === 'run');
  document.body.classList.toggle('in-hub', mode === 'hub');
}
export function dropBuff(title) { for (const el of $('#hBuffs').children) if (el.title === title) { el.remove(); return; } }
// big words that scroll right to left across the screen once (kept even with reduced motion: it isn't a shake)
export function scroller(t) {
  const el = document.createElement('div'); el.className = 'scroller'; el.textContent = t;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}
export function addBuff(name, title) {
  const el = document.createElement('div'); el.className = 'buff'; el.title = title;
  if (/\p{Extended_Pictographic}/u.test(name)) { el.classList.add('ebuff'); el.textContent = name; } else el.appendChild(portrait(name, 2)); // an emoji key becomes a pixel icon
  $('#hBuffs').appendChild(el);
}
export function clearBuffs() { $('#hBuffs').innerHTML = ''; }
export function bossBar(on, name = '') { $('#bossbar').classList.toggle('hidden', !on); if (name) $('#bossname').textContent = name; }
export function setAbilities(W) {
  $('#abSpecI').textContent = W.spec.icon; $('#abUltI').textContent = W.ult.icon;
  $('#btnSpec').textContent = W.spec.icon; $('#btnUlt').textContent = W.ult.icon;
  $('#abSpec').title = `${W.spec.name}: ${W.spec.desc}`; $('#abUlt').title = `${W.ult.name}: ${W.ult.desc}`;
  const M = CH.moves || {}, B = M.burst || { name: 'Burst', icon: '💫', desc: 'knock everything back' };
  $('#abBurst span').textContent = B.icon; $('#btnBurst').textContent = B.icon; $('#abBurst').title = `${B.name} (U): ${B.desc}`;
  $('#abBurst').parentElement.querySelector('small').innerHTML = `<kbd>U</kbd>${B.name}`;
  $('#abJump').parentElement.querySelector('small').innerHTML = `<kbd>K</kbd>${(M.slam || { name: 'Slam' }).name}`;
  hc.jl = undefined; // re-draw the slam dial with this hero's icon
}
// Tree skill button (mobile arc) and HUD dial (O). S = TREE_SKILLS entry or null (locked), T = treeInfo.
export function setTreeSkill(S, T) {
  const b = $('#btnTree'), ab = $('#abTree');
  b.textContent = S ? S.icon : '🔒'; b.classList.toggle('locked', !S); $('#abTreeI').textContent = S ? S.icon : '🔒'; ab.classList.toggle('locked', !S);
  b.style.setProperty('--tc', S ? T.color : '#555'); b.style.setProperty('--dc', S ? T.color : '#555'); ab.style.setProperty('--dc', S ? T.color : '#555');
  const tip = S ? `${S.name}: ${S.desc}` : 'Tree skill: take 2 cards from one skill tree to unlock it';
  b.setAttribute('aria-label', tip); ab.title = tip;
}
// +12 ♥ floating off the health bar
export function healPop(n) {
  if (n < 1) return; const b = $('#healPop'); b.textContent = `+${n} ♥`; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
}
export function infBadge(on) { $('#infBadge').classList.toggle('hidden', !on); }

const hc = {};
// The event card under the rage bar: icon, name, what to do now, a progress bar and a draining timer ring.
function eventCard(ev) {
  set('hEvent', 'v', !!ev); if (!ev) { hc.evType = null; return; }
  const D = EVENTS[ev.type], el = hc.evEl || (hc.evEl = $('#hEvent'));
  if (hc.evType !== ev.type) { hc.evType = ev.type; set('evI', 't', D.icon); set('evN', 't', tr(D.name)); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  set('evG', 't', tr(D.goal ? D.goal(ev) : D.label(ev)));
  set('evP', 'w', ((D.prog ? D.prog(ev) : 0) * 100).toFixed(1) + '%');
  const s = Math.max(0, Math.ceil(ev.t)), left = Math.max(0, ev.t / (ev.T0 || ev.t || 1));
  set('evS', 't', String(s));
  const k = left.toFixed(3); if (hc.evK !== k) { hc.evK = k; el.style.setProperty('--left', k); }
  const st = ev.t <= 10 ? 'urgent' : ev.type === 'hill' && ev.on ? (ev.foes ? 'cont' : 'hot') : '';
  if (hc.evSt !== st) { hc.evSt = st; el.classList.toggle('urgent', st === 'urgent'); el.classList.toggle('cont', st === 'cont'); el.classList.toggle('hot', st === 'hot'); }
  const m = left >= 0.5 ? 'g' : left >= 0.25 ? 's' : 'b'; if (hc.evM !== m) { hc.evM = m; el.dataset.medal = m; }
}

// ── loading screens ──
// The boot screen is in index.html (it shows before any script). loading() puts the same screen up for a portal or a
// new stage, waits until it has been painted, then the caller does the heavy work and calls loaded().
const TIPS = [
  'Dash through a foe as it lunges for a perfect dodge.',
  'Events pay a chest and dragon scales. Finish fast for a gold medal.',
  'King of the Hill: clear demons off the point or it captures slowly.',
  'Bounties call guards at half health. Hit them hard and fast.',
  'Cracked walls hide secrets. A Burst or a Jump Slam opens them.',
  'Take golden ducks to the princess to grow new flowers.',
  'Two cards from one skill tree unlock that tree\'s skill.',
  'Landing a skill shot gives back up to half its cooldown.',
  'Shrine rooms pause the fight. Solve them for a full heal and a blessing.',
  'Big foes shrug off knockback. Keep moving around them.',
  'The Jump Slam card shows up from level 10. It hops onto high ground.',
  'Hell Rifts surge at two thirds and one third health. Be ready.',
];
let tipI = Math.floor(Math.random() * TIPS.length), ldT = 0, ldTip = 0;
const nextTip = () => TIPS[tipI++ % TIPS.length];
const paint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
export function loading({ title = 'Loading', sub = '', icon = '' } = {}) {
  const el = $('#loader'); clearTimeout(ldT); clearInterval(ldTip);
  el.classList.remove('hidden', 'out', 'boot'); el.classList.add('run');
  $('#ldName').textContent = tr(title); $('#ldSub').textContent = tr(sub); $('#ldIcon').textContent = icon; $('#ldTip').textContent = nextTip();
  return paint();
}
export function loaded() {
  const el = $('#loader'); if (el.classList.contains('hidden')) return;
  clearInterval(ldTip); el.classList.add('out'); clearTimeout(ldT); ldT = setTimeout(() => el.classList.add('hidden'), 450);
}
// first launch: the boot screen fades once the title is ready (kept up at least a moment so it never just flickers)
export function bootDone() {
  const el = $('#loader'); if (!el) return;
  $('#ldBar').style.transform = 'scaleX(1)';
  if (window.__ldTips) clearInterval(window.__ldTips);
  setTimeout(loaded, Math.max(0, 650 - performance.now()));
}
// a quick fade in from black, for coming home to the garden
export function veil() { const v = $('#veil'); v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); }
function set(id, prop, val) {
  if (hc[id + prop] === val) return; hc[id + prop] = val;
  const el = document.getElementById(id);
  if (prop === 'w') el.style.width = val; else if (prop === 'h') el.style.height = val; else if (prop === 'c') el.classList.toggle('full', val); else if (prop === 'v') el.classList.toggle('hidden', !val); else el.textContent = val;
}
export function hud(G) {
  const p = G.p;
  set('hHp', 'w', (Math.max(0, p.hp) / p.maxHp * 100).toFixed(1) + '%');
  set('hHpLag', 'w', (Math.max(0, p.hp) / p.maxHp * 100).toFixed(1) + '%'); // the white trail behind it shows the hit you just took
  set('hHpT', 't', `${Math.ceil(Math.max(0, p.hp))} / ${Math.round(p.maxHp)}`);
  set('hXp', 'w', Math.min(100, G.xp / G.xpNeed * 100).toFixed(1) + '%');
  set('hLv', 't', 'Lv. ' + G.lvl); set('hCards', 't', G.cap ? (G.cardsDone >= G.cap ? `🃏 MAX ${G.cap}/${G.cap}` : `🃏 ${G.cardsDone}/${G.cap}`) : `🃏 ${G.picks}`);
  const rv = G.rageOn ? G.rageT / p.rageDur * 100 : G.rage;
  set('hRage', 'w', rv.toFixed(1) + '%');
  set('rageBar', 'c', G.rage >= 100 || G.rageOn);
  set('btnAtk', 'c', G.rage >= 100 && !G.rageOn); // the attack button is the rage button too: its ring fills, then it lights up
  { const a = rv.toFixed(0); if (hc.rr !== a || hc.ro !== G.rageOn) { hc.rr = a; hc.ro = G.rageOn; const b = $('#btnAtk'); b.style.setProperty('--rage', a / 100); b.classList.toggle('raging', G.rageOn); } }
  set('hTime', 't', G.L.lair && G.lair ? G.lair.status : G.lanes ? G.lanes.status : G.clash ? G.clash.status : G.L.golden ? `${G.kills} · ⏱ ${fmtTime(G.t)}` : G.L.quota ? `${Math.min(G.levelKills, G.L.quota)} / ${G.L.quota}` : tr(`${G.levelKills} · SLAY THE BOSS`));
  set('hLevel', 't', G.L.golden ? CH.modes.golden : `${G.levelIdx + 1}/${G.levels.length} · ${G.L.name}`);
  set('hDucks', 't', `${G.ducksRun}`);
  set('hScales', 't', `${G.scales}`);
  eventCard(G.ev);
  const jl = !G.p.canJump; // Jump Slam is locked until its card (level 10)
  if (hc.jl !== jl) {
    hc.jl = jl; $('#abJump').classList.toggle('locked', jl); $('#btnJump').classList.toggle('locked', jl);
    const S = (CH.moves && CH.moves.slam) || { name: 'Jump Slam', icon: '🦘' };
    $('#btnJump').textContent = jl ? '🔒' : S.icon; $('#abJump span').textContent = jl ? '🔒' : S.icon;
    $('#abJump').title = jl ? `${S.name}: a card for it shows up at level 10` : `${S.name} (K): leap over cliffs and crash down. 30s cooldown`;
  }
  const dd = Math.max(0, G.p.dashCdT / G.p.dashCd), bd = Math.max(0, G.p.burstCdT / G.burstCdMax()), jd = jl ? 0 : Math.max(0, G.p.jumpCdT / G.p.jumpCd);
  const sp = G.p.specCdT > 0 ? G.p.specCdT / (G.wpn.spec.cd * G.p.specMul) : 0, td = G.tskill ? Math.max(0, G.p.treeCdT / (TREE_SKILLS[G.tskill].cd * G.p.treeMul)) : 0;
  for (const [id, f, t] of [['abDash', dd, G.p.dashCdT], ['abBurst', bd, G.p.burstCdT], ['abJump', jd, G.p.jumpCdT], ['abTree', td, G.p.treeCdT], ['btnDash', dd], ['btnBurst', bd], ['btnJump', jd], ['btnTree', td], ['btnSpec', sp]]) {
    const cd = Math.min(1, f).toFixed(2); if (hc[id + 'cd'] === cd) { if (t !== undefined) set(id + 'T', 't', f > 0 ? t.toFixed(1) : ''); continue; } // unchanged: skip the style work
    const el = hc[id + 'el'] || (hc[id + 'el'] = document.getElementById(id)); if (!el) continue;
    hc[id + 'cd'] = cd; el.style.setProperty('--cd', cd); el.classList.toggle('cool', f > 0);
    if (t !== undefined) set(id + 'T', 't', f > 0 ? t.toFixed(1) : '');
  }
  set('abSpecCd', 'h', (sp * 100).toFixed(0) + '%'); set('abSpec', 'c', sp <= 0); set('btnSpec', 'c', sp <= 0);
  set('abUltFill', 'h', G.ult.toFixed(0) + '%'); set('abUlt', 'c', G.ult >= 100); set('btnUlt', 'c', G.ult >= 100);
  if (G.boss) { const bp = Math.max(0, G.boss.hp / G.boss.maxHp * 100); set('hBoss', 'w', bp.toFixed(2) + '%'); set('hBossLag', 'w', bp.toFixed(1) + '%'); set('hBossT', 't', bp > 0 && bp < 1 ? '1%' : Math.ceil(bp) + '%'); }
}

export function pausePanel(G, { onResume, onQuit, onMute, muted, autoPick, onAuto }) {
  const owned = Object.keys(G.owned).filter((k) => G.owned[k] > 0);
  const card = (id) => { const c = CARDS.find((x) => x.id === id); return `<span class="mini r-${c.rar}" title="${c.desc}">${c.icon} ${c.name}${G.owned[id] > 1 ? ' ×' + G.owned[id] : ''}</span>`; };
  const trees = heroTrees().map((k) => { const t = treeInfo(k);
    const n = treeCount(G, k);
    const tiers = [1, 2, 3, 4].filter((tier) => CARDS.some((c) => c.tree === k && c.tier === tier)).map((tier) => {
      const cs = CARDS.filter((c) => c.tree === k && c.tier === tier);
      const need = tierNeed(tier, G, k), open = n >= need;
      return `<div class="tier ${open ? 'open' : ''}"><b>T${tier}</b>${cs.map((c) => `<span class="node ${G.owned[c.id] ? 'got' : ''}" title="${c.name}: ${c.desc}">${c.icon}</span>`).join('')}${open ? '' : `<i>🔒${need}</i>`}</div>`;
    }).join('');
    const bon = TREE_BONUS[k].map((b) => `<div class="tbon ${G.bonus(k, b.at) ? 'on' : ''}" title="${b.desc}"><b>${b.at}</b> ${b.icon} ${b.name}</div>`).join('');
    return `<div class="tree ${G.tree === k ? 'mine' : ''}" style="--tc:${t.color}"><div class="tname">${t.icon} ${t.name} <small>${n}</small></div>${tiers}${bon}</div>`;
  }).join('');
  const combos = COMBOS.filter((c) => G.owned[c.a] || G.owned[c.b]).map((c) => `<span class="mini r-combo ${G.owned[c.a] && G.owned[c.b] ? 'got' : ''}">∞ ${c.name} ${G.owned[c.a] && G.owned[c.b] ? '✔' : '½'}</span>`).join('');
  const L = G.L || {}, cur = CH.words.currency;
  const info = [L.name ? `${G.levelIdx + 1}/${G.levels.length} · ${L.name}` : '', `⏱️ ${fmtTime(G.t || 0)}`, `☠️ ${G.kills}`, `${cur.icon} ${G.scales}`, `🗺️ ${Math.round(G.world.explored * 100)}%`].filter(Boolean);
  const cardsHTML = `<div class="owned">${owned.filter((id) => !['mod'].includes(CARDS.find((c) => c.id === id).rar)).map(card).join('') || '<i class="pz-none">No cards yet. Level up to pick some!</i>'}</div>
    <div class="owned">${owned.filter((id) => CARDS.find((c) => c.id === id).rar === 'mod').map(card).join('')}</div>
    ${combos ? `<div class="owned">${combos}</div>` : ''}
    ${G.relicsRun.length ? `<div class="owned">${G.relicsRun.map((id) => `<span class="mini r-legendary" title="${relicById[id].desc}">${relicById[id].icon} ${relicById[id].name}</span>`).join('')}</div>` : ''}`;
  const pn = openPanel(`<div class="pz-head"><h2>PAUSED</h2><div class="pz-info">${info.map((t) => `<span>${t}</span>`).join('')}</div></div>
    <div class="pz-wrap">
      <div class="pz-side">
        <button class="pz-b go" id="pRes">▶ RESUME</button>
        <button class="pz-row" id="pMute" aria-label="Sound"><span>${muted ? '🔇' : '🔊'}</span>Sound<i class="sw ${muted ? '' : 'on'}"></i></button>
        <button class="pz-row" id="pAuto"><span>🃏</span>Auto cards<i class="sw ${autoPick ? 'on' : ''}"></i></button>
        <button class="pz-b quit" id="pQuit">🏠 Quit run</button>
      </div>
      <div class="pz-main">
        <div class="pz-tabs"><button class="on" data-t="build">🌳 Build</button><button data-t="cards">🃏 Cards <small>${owned.length + G.relicsRun.length}</small></button></div>
        <div class="pz-tab" data-t="build"><div class="trees">${trees}</div></div>
        <div class="pz-tab hidden" data-t="cards">${cardsHTML}</div>
      </div>
    </div>`, 'pause pz');
  pn.querySelector('#pRes').onclick = onResume;
  let armed = 0; const qb = pn.querySelector('#pQuit');
  qb.onclick = () => { // two taps so a stray thumb can't throw a run away
    if (performance.now() - armed < 3000) { onQuit(); return; }
    armed = performance.now(); qb.classList.add('armed'); qb.textContent = '⚠️ Tap again to quit'; sfx.tick();
    setTimeout(() => { if (qb.isConnected) { qb.classList.remove('armed'); qb.textContent = '🏠 Quit run'; } }, 3000);
  };
  pn.querySelector('#pMute').onclick = (e) => { const m = onMute(), b = e.currentTarget; b.querySelector('span').textContent = m ? '🔇' : '🔊'; b.querySelector('.sw').classList.toggle('on', !m); };
  pn.querySelector('#pAuto').onclick = (e) => { e.currentTarget.querySelector('.sw').classList.toggle('on', onAuto()); };
  pn.querySelectorAll('.pz-tabs button').forEach((b) => b.onclick = () => {
    pn.querySelectorAll('.pz-tabs button').forEach((x) => x.classList.toggle('on', x === b));
    pn.querySelectorAll('.pz-tab').forEach((x) => x.classList.toggle('hidden', x.dataset.t !== b.dataset.t)); sfx.tick();
  });
}
// What a typed code did (title screen and the hub recipe book share this). Returns false for a wrong code.
const CODES = {
  brother: ['🤜🤛 BROTHER MODE', '∞ combos everywhere'], hacking: ['💻 HACKING', '9999 of everything'],
  bighack: ['💻 BIGHACK', 'Max prestige, everything unlocked and maxed, ∞ damage every dungeon'],
  thrillhouse: ['💎 THRILLHOUSE UNLOCKED', 'Now on the hero screen'], bbear: ['🦋 BBEAR UNLOCKED', 'Now on the hero screen'],
};
const OFF = { off: 'BROTHER mode off', 'hacking-off': 'HACKING off: your old amounts are back', 'bighack-off': 'BIGHACK off: progress put back', scales: '+100 🐲 (debug)', 'scales-off': '−100 🐲 (debug)', 'thrillhouse-again': 'Thrillhouse is already unlocked', 'bbear-again': 'BBear is already unlocked' };
export function codeResult(r) {
  if (CODES[r]) { sfx.infinite(); banner(CODES[r][0], CODES[r][1], 3000, 'inf'); return true; }
  if (OFF[r]) { toast(OFF[r]); return true; }
  return false;
}

// ───────── end-of-run results: a ribbon, stars, stat tiles that count up, then rewards pop in one by one ─────────
// o: { tone: 'win'|'lose'|'quit', title, sub, stars (0-3), hero (canvas), stats: [[icon, value, label]],
//      main: [[icon, n, cls]] (big counted rewards), why (where it came from), xp: { icon, name, gain, from, to, lv, up }, loot: [html chips],
//      unlocks: [text], next: [goal lines], starHint, again }
// Resolves 'home' or 'again'.
const countUp = (el, to, ms = 700) => new Promise((res) => {
  const t0 = performance.now(), pre = el.dataset.pre || '';
  const step = (t) => { const k = Math.min(1, (t - t0) / ms), v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = pre + v.toLocaleString(); if (k < 1) requestAnimationFrame(step); else res(); };
  requestAnimationFrame(step);
});
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function results(o) {
  return new Promise((res) => {
    const ribbon = o.tone === 'win' ? 'VICTORY' : o.tone === 'quit' ? 'RETREATED' : 'DEFEATED';
    const pn = openPanel(`<div class="rs rs-${o.tone}">
      <div class="rs-top"><div class="rs-ribbon"><span>${ribbon}</span></div></div><div class="rs-in"><div class="rs-cols"><div class="rs-l">
      <div class="rs-sub">${o.title}<small>${o.sub}</small></div>
      <div class="rs-stars">${[0, 1, 2].map((i) => `<i class="${i < o.stars ? 'on' : ''}" style="--d:${i}">★</i>`).join('')}</div>
      ${o.starHint ? `<div class="rs-sh">${o.starHint}</div>` : ''}
      <div class="rs-body">
        <div class="rs-hero"></div>
        <div class="rs-stats">${o.stats.map(([ic, v, l]) => `<div><span>${ic}</span><b data-v="${typeof v === 'number' ? v : ''}">${typeof v === 'number' ? 0 : v}</b><small>${l}</small></div>`).join('')}</div>
      </div></div><div class="rs-r">
      <div class="rs-lbl">You earned</div>
      <div class="rs-main">${o.main.map(([ic, n, c]) => `<div class="rs-cur ${c || ''}"><span>${ic}</span><b data-v="${n}" data-pre="+">+0</b></div>`).join('')}</div>
      ${o.why ? `<div class="rs-why">${o.why}</div>` : ''}
      ${o.xp ? `<div class="rs-xp"><span class="rs-xpi">${o.xp.icon}</span><div class="rs-xpw"><small>${o.xp.name || 'Mastery'} <em>+${o.xp.gain || 0} XP</em></small><div class="rs-bar"><i style="width:${o.xp.from * 100}%"></i></div></div><b>${o.xp.up ? `🎓 Level ${o.xp.lv}!` : `Lv ${o.xp.lv}`}</b></div>` : ''}
      <div class="rs-loot">${o.loot.map((h) => `<div class="rs-tile">${h}</div>`).join('')}</div>
      ${o.unlocks.map((u) => `<div class="rs-unlock">🔓 ${u}</div>`).join('')}
      ${(o.next || []).length ? `<div class="rs-tip rs-next"><div class="rs-lbl">Next up</div>${o.next.map((l) => `<div>${l}</div>`).join('')}</div>` : ''}</div></div></div>
      <div class="rs-btns"><button class="rs-b home" id="rsHome">🏠 Home</button>${o.again ? '<button class="rs-b go" id="rsAgain">▶ Play Again</button>' : ''}</div>
    </div>`, 'res2');
    if (o.hero) pn.querySelector('.rs-hero').appendChild(o.hero);
    let done = false;
    const end = (v) => { if (done) return; done = true; closePanel(); res(v); };
    pn.querySelector('#rsHome').onclick = () => { sfx.card(); end('home'); };
    if (o.again) pn.querySelector('#rsAgain').onclick = () => { sfx.portal(); end('again'); };
    // the reveal: stars, stats count up, currencies, XP bar, then each reward tile; a tap skips straight to the end
    let skip = false; pn.addEventListener('pointerdown', () => { skip = true; }, { once: true });
    const show = () => pn.querySelectorAll('.rs-tile, .rs-unlock, .rs-tip').forEach((el) => el.classList.add('in'));
    (async () => {
      await wait(250); pn.querySelector('.rs-btns')?.classList.add('in'); // the buttons never wait for the reveal
      for (const s of pn.querySelectorAll('.rs-stars i.on')) { if (skip) break; s.classList.add('pop'); sfx.tick(); await wait(220); }
      pn.querySelectorAll('.rs-stars i.on').forEach((s) => s.classList.add('pop'));
      await Promise.all([...pn.querySelectorAll('[data-v]')].filter((el) => el.dataset.v !== '').map((el) => countUp(el, +el.dataset.v, skip ? 1 : 700)));
      if (!pn.isConnected) return; // closed early (a fast tap on Home)
      if (o.xp) { const bar = pn.querySelector('.rs-bar i'); if (bar) bar.style.width = (o.xp.up ? 100 : o.xp.to * 100) + '%'; if (o.xp.up) { await wait(skip ? 0 : 500); pn.querySelector('.rs-xp')?.classList.add('up'); sfx.level(); } }
      for (const el of pn.querySelectorAll('.rs-tile, .rs-unlock')) { if (skip) break; await wait(160); el.classList.add('in'); sfx.tick(); }
      show();
      if (!isTouch) (pn.querySelector('#rsAgain') || pn.querySelector('#rsHome')).focus({ preventScroll: true });
    })();
  });
}
