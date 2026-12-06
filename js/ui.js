// DOM overlay: HUD, card picks, dialogs, banners. Crisp text on top of the pixel canvas.
import { portrait } from './sprites.js';
import { TREES, CARDS, COMBOS, treeCount, tierNeed } from './cards.js';
import { isTouch } from './util.js';
import { sfx } from './audio.js';

const $ = (s) => document.querySelector(s);
let panelOpen = false;
export const isPanelOpen = () => panelOpen;

export function openPanel(html, cls = '') {
  const pn = $('#panel');
  pn.className = cls; pn.innerHTML = html;
  $('#overlay').classList.remove('hidden'); panelOpen = true;
  return pn;
}
export function closePanel() { $('#overlay').classList.add('hidden'); $('#panel').innerHTML = ''; panelOpen = false; }

const RL = { common: 'Common', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', combo: '∞ Combo Piece', royal: 'Royal Boon', mod: 'Hell Modifier', meal: 'Garden Kitchen', tree: 'Skill Tree' };
export function cardHTML(c, i, lv = 0) {
  const tree = c.tree ? TREES[c.tree] : null;
  const tag = c.rar === 'tree' ? `<span class="tag" style="--tc:${c.color}">SKILL TREE</span>`
    : tree ? `<span class="tag" style="--tc:${tree.color}">${tree.icon} ${tree.name} · T${c.tier}</span>` : `<span class="tag">${RL[c.rar]}</span>`;
  return `<button class="card r-${c.rar}" data-i="${i}" style="--d:${i * 80}ms;${c.color ? `--tc:${c.color}` : ''}">
    <div class="ctop">${tag}</div>
    <div class="cicon">${c.icon}</div>
    <div class="cname">${c.name}</div>
    ${c.max > 1 && c.max < 99 ? `<div class="clv">${lv ? `Lv ${lv} → ${lv + 1}` : 'NEW'}</div>` : ''}
    <div class="cdesc">${c.desc}</div>
    ${c.flavor ? `<div class="cflav">${c.flavor}</div>` : ''}
    <div class="crar">${RL[c.rar] || ''}</div>
  </button>`;
}
export function chooseCard({ title, sub = '', cards, levels = [] }) {
  return new Promise((res) => {
    const pn = openPanel(`<h2 class="ptitle">${title}</h2>${sub ? `<p class="psub">${sub}</p>` : ''}
      <div class="cards">${cards.map((c, i) => cardHTML(c, i, levels[i] || 0)).join('')}</div>
      <p class="phint">${isTouch ? 'Tap a card' : 'Click a card or press 1–' + cards.length}</p>`, 'choose');
    let armed = false; setTimeout(() => (armed = true), 450);
    const kh = (e) => { const n = parseInt(e.key, 10); if (n >= 1 && n <= cards.length) done(n - 1); };
    const done = (i) => { if (!armed) return; removeEventListener('keydown', kh); sfx.card(); closePanel(); res(cards[i]); };
    pn.querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => done(+b.dataset.i)));
    addEventListener('keydown', kh);
  });
}
export const QUEEN = 'Queen <span class="scr">L</span>', PRINCESS = 'Princess <span class="scr">A</span>';
const NAMES = { queen: QUEEN, princess: PRINCESS, casual: 'Dacius', dacius: 'DACIUS RAGE' };
export function say(who, text) {
  return new Promise((res) => {
    const pn = openPanel(`<div class="dlg"><div class="dport"></div><div class="dbody"><div class="dname">${NAMES[who] || who}</div>
      <div class="dtext">${text}</div><div class="dnext">▶ ${isTouch ? 'tap' : 'click / any key'}</div></div></div>`, 'dialog');
    pn.querySelector('.dport').appendChild(portrait(who, 6));
    let armed = false; setTimeout(() => (armed = true), 300);
    const ov = $('#overlay');
    const done = () => { if (!armed) return; removeEventListener('keydown', done); ov.removeEventListener('click', done); closePanel(); res(); };
    addEventListener('keydown', done); ov.addEventListener('click', done);
  });
}
export async function sayAll(lines) { for (const [w, t] of lines) await say(w, t); }

export function message(html, buttons = [['OK', 'ok']], cls = 'msg') {
  return new Promise((res) => {
    const pn = openPanel(`${html}<div class="btns">${buttons.map(([l, v], i) => `<button class="btn ${i ? 'alt' : ''}" data-v="${v}">${l}</button>`).join('')}</div>`, cls);
    pn.querySelectorAll('.btn').forEach((b) => b.addEventListener('click', () => { closePanel(); res(b.dataset.v); }));
  });
}
export function codeEntry() {
  return new Promise((res) => {
    const pn = openPanel(`<h2 class="ptitle">Secret Recipe Box</h2><p class="psub">Grandma's recipe cards… and one that just says a word.</p>
      <input id="codeIn" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ENTER CODE">
      <div class="btns"><button class="btn" id="codeOk">Try it</button><button class="btn alt" id="codeX">Close</button></div>`, 'msg');
    const inp = pn.querySelector('#codeIn'); setTimeout(() => inp.focus(), 50);
    const fin = (v) => { closePanel(); res(v); };
    pn.querySelector('#codeOk').onclick = () => fin(inp.value);
    pn.querySelector('#codeX').onclick = () => fin(null);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') fin(inp.value); if (e.key === 'Escape') fin(null); });
  });
}
const fmtN = (v) => (v === Infinity ? '∞' : v < 1e6 ? Math.round(v).toLocaleString() : v.toExponential(2).replace('e+', 'e'));
export function infinite(combo) {
  return new Promise((res) => {
    sfx.infinite();
    const pn = openPanel(`<div class="inf"><div class="inft">∞ COMBO DETECTED ∞</div><div class="infname">${combo.name}</div><div class="calc"></div>
      <div class="infbig hidden">∞</div><div class="infsub hidden">Every hit now deals INFINITE damage. Bosses included.</div></div>`, 'infpanel');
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
  b.className = cls; b.querySelector('.b1').textContent = t1; b.querySelector('.b2').textContent = t2;
  void b.offsetWidth; b.classList.add('show');
  clearTimeout(bannerT); bannerT = setTimeout(() => b.classList.remove('show'), ms);
}
export function toast(t) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = t;
  const box = $('#toasts'); box.appendChild(el);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => el.remove(), 2200);
}
let promptText = null;
export function setPrompt(t) {
  if (t === promptText) return; promptText = t;
  const el = $('#prompt'); if (!t) el.classList.add('hidden'); else { el.classList.remove('hidden'); el.innerHTML = t; }
}
export function hudShow(on, mode = 'run') {
  $('#hud').classList.toggle('hidden', !on);
  document.body.classList.toggle('in-run', on && mode === 'run');
  document.body.classList.toggle('in-hub', mode === 'hub');
}
export function addBuff(name, title) {
  const el = document.createElement('div'); el.className = 'buff'; el.title = title;
  el.appendChild(portrait(name, 2)); $('#hBuffs').appendChild(el);
}
export function clearBuffs() { $('#hBuffs').innerHTML = ''; }
export function bossBar(on, name = '') { $('#bossbar').classList.toggle('hidden', !on); if (name) $('#bossname').textContent = name; }
export function infBadge(on) { $('#infBadge').classList.toggle('hidden', !on); }

const hc = {};
function set(id, prop, val) {
  if (hc[id + prop] === val) return; hc[id + prop] = val;
  const el = document.getElementById(id);
  if (prop === 'w') el.style.width = val; else if (prop === 'c') el.classList.toggle('full', val); else el.textContent = val;
}
export function hud(G) {
  const p = G.p;
  set('hHp', 'w', (Math.max(0, p.hp) / p.maxHp * 100).toFixed(1) + '%');
  set('hHpT', 't', `${Math.ceil(Math.max(0, p.hp))} / ${Math.round(p.maxHp)}`);
  set('hXp', 'w', Math.min(100, G.xp / G.xpNeed * 100).toFixed(1) + '%');
  set('hLv', 't', 'Lv. ' + G.lvl);
  const rv = G.rageOn ? G.rageT / p.rageDur * 100 : G.rage;
  set('hRage', 'w', rv.toFixed(1) + '%');
  set('rageBar', 'c', G.rage >= 100 || G.rageOn);
  set('btnRage', 'c', G.rage >= 100 && !G.rageOn);
  set('hTime', 't', G.L.quota ? `${Math.min(G.levelKills, G.L.quota)} / ${G.L.quota}` : `${G.levelKills} · SLAY SCORCHMAW`);
  set('hLevel', 't', `${G.levelIdx + 1}/3 · ${G.L.name}`);
  set('hDucks', 't', `${G.levelDucks} / 20`);
  if (G.boss) set('hBoss', 'w', Math.max(0, G.boss.hp / G.boss.maxHp * 100).toFixed(2) + '%');
}

export function pausePanel(G, { onResume, onQuit, onMute, muted }) {
  const owned = Object.keys(G.owned).filter((k) => G.owned[k] > 0);
  const card = (id) => { const c = CARDS.find((x) => x.id === id); return `<span class="mini r-${c.rar}" title="${c.desc}">${c.icon} ${c.name}${G.owned[id] > 1 ? ' ×' + G.owned[id] : ''}</span>`; };
  const trees = Object.entries(TREES).map(([k, t]) => {
    const n = treeCount(G, k);
    const tiers = [1, 2, 3, 4].map((tier) => {
      const cs = CARDS.filter((c) => c.tree === k && c.tier === tier);
      const open = n >= tierNeed(tier);
      return `<div class="tier ${open ? 'open' : ''}"><b>T${tier}</b>${cs.map((c) => `<span class="node ${G.owned[c.id] ? 'got' : ''}" title="${c.name}: ${c.desc}">${c.icon}</span>`).join('')}${open ? '' : `<i>${tierNeed(tier)} picks</i>`}</div>`;
    }).join('');
    return `<div class="tree ${G.tree === k ? 'mine' : ''}" style="--tc:${t.color}"><div class="tname">${t.icon} ${t.name} <small>${n} picks</small></div>${tiers}</div>`;
  }).join('');
  const combos = COMBOS.map((c) => `<span class="mini r-combo ${G.owned[c.a] && G.owned[c.b] ? 'got' : ''}">${G.owned[c.a] ? '✔' : '?'} + ${G.owned[c.b] ? '✔' : '?'} = ${G.owned[c.a] || G.owned[c.b] ? c.name : '???'}</span>`).join('');
  const pn = openPanel(`<h2 class="ptitle">Paused</h2>
    <div class="trees">${trees}</div>
    <div class="owned">${owned.filter((id) => !['mod'].includes(CARDS.find((c) => c.id === id).rar)).map(card).join('') || '<i>No cards yet</i>'}</div>
    <div class="owned">${owned.filter((id) => CARDS.find((c) => c.id === id).rar === 'mod').map(card).join('')}</div>
    <div class="owned">${combos}</div>
    <div class="btns"><button class="btn" id="pRes">Resume</button><button class="btn alt" id="pMute">${muted ? 'Unmute' : 'Mute'}</button><button class="btn alt" id="pQuit">Retreat to Garden</button></div>`, 'pause');
  pn.querySelector('#pRes').onclick = onResume;
  pn.querySelector('#pQuit').onclick = onQuit;
  pn.querySelector('#pMute').onclick = (e) => { e.target.textContent = onMute() ? 'Unmute' : 'Mute'; };
}
