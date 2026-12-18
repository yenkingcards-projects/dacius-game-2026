// The holiday merchant in the garden: his cart, the event portal beside it, and his menu (season pass + wares).
// Shown only while an event is on (holidays.js). CARTS[holiday id] draws the cart; he stands beside it at VENDOR; his sprite is `vendor_<holiday id>` in sprites.js.
import { HOLIDAYS, progress, passLevel, unclaimed, claimAll, daysLeft, dealOfDay, price, buy, owned, TIER_XP } from './holidays.js';
import { WEAPONS, traits } from './weapons.js';
import { SKINS } from './shop.js';
import { INGREDIENTS } from './kitchen.js';
import { CH } from './characters.js';
import { save, persist } from './save.js';
import { shelf, tags } from './panels.js';
import { spr } from './sprites.js';
import { text as itext, drawIcon } from './icons.js';
import { CARTS as PARTY_CARTS } from './partyart.js';
import { TAU } from './util.js';

export const CART = { x: 632, y: 224 }, VENDOR = { x: 597, y: 233 }, GATE = { x: 695, y: 224 };

// What a reward looks like in the menu
function face(id, r) {
  const h = HOLIDAYS[id];
  if (r.weapon) { const w = WEAPONS[r.weapon]; return { icon: w.icon, name: w.name, col: w.color, body: tags(traits(w)), full: w.desc, gold: true }; }
  if (r.skin) { const k = SKINS[r.skin]; return { icon: `<i class="aswatch" style="--a:${k.look.a};--t:${k.look.t}">${k.icon}</i>`, name: k.name, col: k.look.a, body: tags([['🎨', 'Costume for every hero']]), full: k.desc, gold: true }; }
  if (r.ing) { const g = INGREDIENTS[r.ing[0]]; return { icon: g.icon, name: `${r.ing[1]} ${g.name}`, col: '#c89a5a', body: tags([['🍳', 'For the kitchen']]) }; }
  const [icon, n, name, col] = r.cash ? [h.cash.icon, r.cash, h.cash.name, h.col] : r.scales ? ['🐲', r.scales, CH.words.currency.many, '#3affc0'] : ['🐤', r.ducks, 'golden ducks', '#ffcf4a'];
  return { icon, name: `${n} ${name}`, col, body: `<p class="abig">+${n}</p>` };
}

// Resolves true if the costume changed
export function merchantMenu(id, toast) {
  return new Promise((res) => {
    const h = HOLIDAYS[id], p = progress(id); let changed = false;
    const wear = (s) => () => { save.skin = save.skin === s ? 'default' : s; changed = true; persist(); return true; };
    const extra = (r) => { // an owned reward: put the costume on, or say where the weapon is
      if (r.skin) return { btns: [{ label: save.skin === r.skin ? 'Take off' : 'Wear', alt: save.skin === r.skin, go: wear(r.skin) }] };
      return { state: r.weapon ? 'Yours · pick it at any portal' : 'Claimed' };
    };
    const pass = () => { const L = passLevel(id); return h.pass.map((r, i) => {
      const f = face(id, r), got = i < p.got, ready = !got && i < L.tier, it = { id: 't' + i, ...f, own: got, dim: !got && !ready, foot: ready ? '🎁' : String(i + 1) };
      if (got) return { ...it, ...extra(r) };
      if (ready) { const n = unclaimed(id); return { ...it, btns: [{ label: n > 1 ? `Claim all ${n}` : 'Claim', big: true, go: () => { const out = claimAll(id); for (const q of out) toast(q.spare ? `${h.cash.icon} Already yours: +${q.cash} ${h.cash.name}` : `${h.icon} ${face(id, q).name}`); return true; } }] }; }
      let left = TIER_XP(i) - (i === L.tier ? L.into : 0); for (let k = L.tier; k < i; k++) left += TIER_XP(k) - (k === L.tier ? L.into : 0);
      return { ...it, state: `${left} more ${h.xp.icon} to go` };
    }); };
    const shop = () => { const day = dealOfDay(id); return h.shop.map((s) => {
      const f = face(id, s), c = price(id, s), own = owned(s), deal = day === s.id, it = { id: s.id, ...f, gold: deal, own, foot: `${h.cash.icon} ${c}` };
      if (deal && !own) it.body = `${tags([['⭐', 'Half price today']])}${f.body}`;
      if (own) return { ...it, ...extra(s) };
      return { ...it, btns: [{ label: `Buy ${h.cash.icon} ${c}`, off: p.cash >= c ? '' : `Need ${c - p.cash} more ${h.cash.icon}`, big: !!(s.weapon || s.skin), go: () => buy(id, s) }] };
    }); };
    const bar = () => { const L = passLevel(id), d = daysLeft(id); return `<div class="xpass" style="--c:${h.col};--d:${h.col2}"><b>${L.tier}/${L.max}</b><i><u style="width:${L.need ? Math.round(L.into / L.need * 100) : 100}%"></u></i><span>${L.need ? `${L.into}/${L.need} ${h.xp.icon}` : 'Complete!'}</span><em>⏳ ${d} day${d > 1 ? 's' : ''}</em></div>`; };
    shelf({ title: h.name, chipText: () => `${h.cash.icon} ${p.cash}`, onClose: () => res(changed),
      tabs: { pass: { label: `${h.icon} Pass`, list: pass, top: bar }, shop: { label: '🛒 Wares', list: shop, top: bar } } });
  });
}

const CARTS = { ...PARTY_CARTS,
  christmas(ctx, x, y, t) {
    const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
    r(-30, 2, 60, 5, '#0003');
    for (const s of [-27, 24]) for (let k = 0; k < 10; k++) r(s, -38 + k * 4, 3, 4, k % 2 ? '#e03c32' : '#fbf6ea'); // candy-cane posts
    r(-24, -38, 48, 24, '#3a2014'); for (let k = 1; k < 6; k++) r(-24 + k * 8, -38, 1, 24, '#2a1610'); r(-24, -26, 48, 2, '#8a5a32'); // back wall and shelf
    for (let k = 0; k < 6; k++) { const c = ['#e03c32', '#2c9a4a', '#ffd24c', '#5ab4ff'][k % 4]; r(-21 + k * 8, -31, 5, 5, c); r(-19 + k * 8, -31, 1, 5, '#fbf6ea'); }
    r(-29, -15, 58, 14, '#6a3a20'); r(-29, -15, 58, 3, '#a8703c'); r(-29, -12, 58, 1, '#4a2614'); for (let k = 0; k < 5; k++) r(-22 + k * 11, -11, 1, 9, '#4a2614');
    for (let k = 0; k < 7; k++) { r(-29 + k * 9, -17, 5, 2, '#ffffff'); r(-27 + k * 9, -15, 2, 1 + (k % 3), '#ffffff'); } // snow on the counter
    for (const s of [-19, 17]) { ctx.fillStyle = '#2a1810'; ctx.beginPath(); ctx.arc(x + s, y + 1, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8901e'; ctx.beginPath(); ctx.arc(x + s, y + 1, 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1810'; ctx.fillRect(x + s - 4, y, 8, 2); ctx.fillRect(x + s - 1, y - 3, 2, 8); }
    for (let k = 0; k < 8; k++) { const c = k % 2 ? '#fbf6ea' : '#d02a2a'; r(-32 + k * 8, -48, 8, 8, c); r(-32 + k * 8, -40, 8, 3, k % 2 ? '#d5cdc4' : '#8a1418'); r(-31 + k * 8, -37, 6, 1, k % 2 ? '#d5cdc4' : '#8a1418'); }
    r(-32, -51, 64, 3, '#ffffff'); r(-28, -53, 22, 2, '#ffffff'); r(4, -53, 20, 2, '#ffffff'); r(-32, -49, 64, 1, '#c8dcf0');
    for (let k = 0; k < 9; k++) { const on = Math.sin(t * 4 + k * 1.7) > -0.2, c = ['#ff5a4a', '#ffd24c', '#6ad86a', '#5ab4ff'][k % 4]; r(-28 + k * 7, -35 + (k % 2) * 2, 2, 3, on ? c : '#4a3a3a'); if (on) { ctx.globalAlpha = 0.25; r(-29 + k * 7, -36 + (k % 2) * 2, 4, 5, c); ctx.globalAlpha = 1; } }
    drawIcon(ctx, '🎁', x - 20, y - 14, 13); drawIcon(ctx, '🔔', x + 21, y - 14, 12); drawIcon(ctx, '🎄', x, y - 16, 18);
  },
};
export function drawCart(ctx, id, t) {
  const { x, y } = CART, b = Math.sin(t * 3), h = HOLIDAYS[id], up = id === 'christmas' ? 57 : 70; CARTS[id](ctx, x, y, t, h.v || 0);
  ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.fillStyle = '#ffe07a'; ctx.strokeText(h.label, x, y - up + b); itext(ctx, h.label, x, y - up + b);
}
export function drawVendor(ctx, id, t) {
  const { x, y } = VENDOR; ctx.fillStyle = '#0003'; ctx.beginPath(); ctx.ellipse(x, y, 13, 4, 0, 0, TAU); ctx.fill();
  spr(ctx, 'vendor_' + id, x, y + Math.sin(t * 1.6) * 0.8, Math.floor(t * 3) % 4);
}
// The event portal: an arch in the holiday's colours
export function drawGate(ctx, id, t) {
  const h = HOLIDAYS[id], { x, y } = GATE, cy = y - 28;
  ctx.fillStyle = '#0003'; ctx.fillRect(x - 28, y + 1, 56, 5);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = h.col + '38'; ctx.beginPath(); ctx.ellipse(x, cy, 32 + Math.sin(t * 3) * 2, 36, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, cy, 17, 27, 0, 0, TAU); ctx.clip(); ctx.fillStyle = h.mini; ctx.fillRect(x - 20, cy - 30, 40, 60);
  for (let i = 0; i < 6; i++) { const a = t * (2.2 + i * 0.4) + i; ctx.strokeStyle = [h.col, '#fbf6ea', h.col2, '#ffd24c', h.col, '#fbf6ea'][i]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, cy, 3 + i * 4.5, a, a + 3.6); ctx.stroke(); }
  ctx.restore();
  const N = 22; for (let i = 0; i <= N; i++) { const a = Math.PI * (0.86 + 1.28 * i / N), px = Math.round(x + Math.cos(a) * 21), py = Math.round(cy + Math.sin(a) * 31); ctx.fillStyle = '#1d1420'; ctx.fillRect(px - 4, py - 4, 8, 8); }
  for (let i = 0; i <= N; i++) { const a = Math.PI * (0.86 + 1.28 * i / N), px = Math.round(x + Math.cos(a) * 21), py = Math.round(cy + Math.sin(a) * 31); ctx.fillStyle = i % 2 ? '#fbf6ea' : h.col; ctx.fillRect(px - 3, py - 3, 6, 6); ctx.fillStyle = '#ffffff55'; ctx.fillRect(px - 3, py - 3, 6, 1); }
  for (const s of [-1, 1]) { ctx.fillStyle = '#1d1420'; ctx.fillRect(x + s * 19 - 6, y - 8, 12, 10); ctx.fillStyle = '#8aa0b8'; ctx.fillRect(x + s * 19 - 5, y - 7, 10, 8); ctx.fillStyle = id === 'christmas' ? '#ffffff' : h.col2; ctx.fillRect(x + s * 19 - 6, y - 9, 12, 3); }
  drawIcon(ctx, h.icon, x, cy - 25, 18);
  ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; itext(ctx, h.modeName, x + 1 - 4, y + 16); ctx.fillStyle = '#ffd9d0'; itext(ctx, h.modeName, x - 4, y + 15);
}
