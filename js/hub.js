// The garden hub: flowers grow with every golden duck delivered to Princess A.
// Outdoor kitchen, armour stand (the only place Dacius takes his armour off), royals, hell portal.
import { grimoire, scanLore, unread } from './grimoire.js';
import { deckBuilder, activeDeck, deckName } from './deck.js';
import { warCamp } from './warcamp.js';
import { text as itext } from './icons.js';
import { TAU, rand, pick, clamp, lerp, mulberry32, cv, isTouch } from './util.js';
import { spr, drawGun, R, E, P, S, applyHeroSprites } from './sprites.js';
import { royalOffer, byId, treeInfo, heroTrees } from './cards.js';
import { CH, tr } from './characters.js';
import { WEAPONS } from './weapons.js';
import { flowerBook, armoury, garage, records, kitchen, tradingPost } from './panels.js';
import { RECIPES, recipeRar, canCook } from './kitchen.js';
import { weaponCards, ALT_ULTS, heroAltUlts, altUltOpen } from './weapons.js';
import { MASTERY, masteryLevel, HEAT, up, heroUpgrades, enterCode } from './meta.js';
import { STORY, storyOf, storyDone } from './story.js';
import { RELICS, drawRelic, drawSedan, setDone, carOf, carBrag } from './relics.js';
import { save, persist, persistMeta, tryCode } from './save.js';
import { HOLIDAYS, activeHoliday, progress, passLevel, unclaimed, daysLeft, lateClaims } from './holidays.js';
import { CART, VENDOR, GATE, drawCart, drawVendor, drawGate, merchantMenu, calendarMenu, drawBoard } from './merchant.js';
import { turf } from './terrain.js';
import { FX, light, drawGlow, castSprite } from './light.js';
import { drawEventFx } from './eventfx.js';
import { sfx } from './audio.js';
import { input, consume } from './input.js';
import * as UI from './ui.js';
import { queenTalk } from './queen.js';
import { titleAt } from './titles.js';

const PW = 736, PH = 448;
import { FLOWERS } from './flowers.js';
export { FLOWERS };
// Portal plaza: one arch per game mode. Add a mode portal here + a case in interact().
// Every portal starts crumbled and is rebuilt once per hero garden (cost: s = currency, d = golden ducks).
export const PORTALS = [
  { id: 'lanes', label: 'LANE SIEGE', cost: { s: 100, d: 4 }, sw: ['#1a0a2a', '#ffcf4a', '#fff2c0', '#3ac0ff', '#ff5a5a', '#6a3aa0'], stone: '#4a4038' },
  { id: 'clash', label: 'BASE CLASH', cost: { s: 80, d: 3 }, sw: ['#0a2a14', '#3aff7a', '#e0ffe8', '#ff3a3a', '#3ac0ff', '#1a6a2a'], stone: '#3a4a3a' },
  { id: 'endless', label: 'ENDLESS DEPTHS', cost: { s: 60, d: 3 }, rev: true, sw: ['#0a0418', '#7a3aff', '#d0b0ff', '#3a1a8a', '#ff5ad0', '#2a0a5a'], stone: '#3a3448' },
  { id: 'arena', label: 'BOSS ARENA', cost: { s: 50, d: 2 }, rev: true, sw: ['#061a3a', '#3ac0ff', '#e0f4ff', '#7a5aff', '#3affd0', '#1a4aa0'], stone: '#3a4a5a' },
  { id: 'dragons', label: 'DRAGON GAUNTLET', cost: { s: 40, d: 2 }, sw: ['#5a0a3a', '#ff3aa0', '#ffcf4a', '#c040ff', '#ff6a1a', '#7a0a5a'], stone: '#4a3a5a' },
  { id: 'golden', label: 'GOLDEN CHASE', cost: { s: 20, d: 1 }, sw: ['#5a3a04', '#ffcf4a', '#fff2a0', '#ffb02e', '#ffe14a', '#a06a08'], stone: '#6a5a3a' },
  { id: 'hell', label: 'HELL RUN', cost: { s: 0, d: 0 }, sw: ['#5a0a04', '#ff3a1a', '#ff8a2a', '#ffcf4a', '#ff5a1a', '#c02008'], stone: '#5a4a4a' },
].map((q, i) => ({ ...q, x: 88 + i * 91 }));
const PX = (id) => PORTALS.find((q) => q.id === id).x;
const PY = 350;
function drawTree(g, t) { // four snowy tiers, blinking lights and a golden duck on top
  const { x, y } = TREE; E(g, x, y, 22, 6, '#1a2a4a50'); R(g, x - 3, y - 9, 6, 9, '#5a3a24'); R(g, x - 3, y - 9, 2, 9, '#7a5234');
  for (let i = 0; i < 4; i++) { const by = y - 6 - i * 14, w = 25 - i * 5, h = 22; P(g, [x - w, by, x, by - h, x + w, by], '#163f28'); P(g, [x - w + 1, by - 1, x, by - h, x + 2, by - 1], '#24683c'); for (let k = -w + 2; k < w - 2; k += 5) R(g, x + k, by - 1, 4, 2 + ((k + 40) % 2), '#eaf4ff'); P(g, [x - 5, by - h + 6, x, by - h, x + 5, by - h + 6], '#eaf4ff');
    for (let k = 0; k < 6 - i; k++) { const lx = Math.round(x - w * 0.62 + (k / Math.max(1, 5 - i)) * w * 1.24), ly = by - 5 - ((k + i) % 2) * 3, on = Math.sin(t * 3 + k * 2 + i) > -0.35; R(g, lx, ly, 2, 2, on ? ['#ff5a4a', '#ffd24c', '#5ab4ff', '#ff90c4'][(k + i) % 4] : '#3a2a3a'); } }
  spr(g, 'duck', x, y - 66);
  for (const [bx, c, c2] of [[-17, '#c8302a', '#ffd24c'], [-6, '#3a7ae0', '#ffffff'], [9, '#8a4ad0', '#ffd24c']]) { R(g, x + bx, y - 5, 9, 7, c); R(g, x + bx + 4, y - 5, 2, 7, c2); R(g, x + bx, y - 5, 9, 1, '#ffffff50'); R(g, x + bx + 2, y - 7, 6, 2, c2); }
}
// Garden lamps beside the paths: [x, y of the foot]
const SNOWED = { grass: ['#dfe8f0', '#e8eff6', '#d2deea'], grassFx: ['#b8cfe0', '#ffffff'], hedge: ['#2f5a3a', '#e8f0f8', '#244a2e', '#1c3a24'] };
const TREE = { x: 466, y: 212 }; // the Duckmas tree
const lampCol = (xm, i) => (xm ? ['#ff9a70', '#a8ff9a', '#ffd070'][i % 3] : '#ffcf80');
const LAMPS = [[326, 170], [410, 170], [316, 262], [420, 262], [228, 272], [560, 280], [44, 272], [700, 280]];
function drawLamp(g, x, y) {
  E(g, x, y, 4, 1.6, '#00000050'); R(g, x - 1, y - 19, 2, 19, '#2e2438'); R(g, x - 1, y - 19, 1, 19, '#5a4a6a'); R(g, x - 2, y - 2, 4, 2, '#2e2438');
  R(g, x - 3, y - 28, 6, 8, '#1e1628'); R(g, x - 2, y - 27, 4, 6, '#ffcf6a'); R(g, x - 1, y - 26, 2, 4, '#fff6d0'); R(g, x - 4, y - 29, 8, 1, '#4a3a5a'); R(g, x - 1, y - 31, 2, 2, '#4a3a5a');
}
// Thrillhouse's castle: two pairs of slim towers and one big keep in the middle that breaks the top of the frame.
const CASTLE_UP = 46; // how far above the garden the view may look for it
function drawCastle(g, t) {
  const wall = '#eef0f8', hi = '#ffffff', sh = '#c8cce0', dk = '#9aa0c0', roof = '#4a7ad8', rhi = '#7aa4f4', rsh = '#2f56a8', gold = '#ffcf3a';
  const tower = (x, w, top, rh) => {
    R(g, x, top, w, 94 - top, wall); R(g, x, top, 2, 94 - top, hi); R(g, x + w - 4, top, 4, 94 - top, sh); R(g, x + w - 1, top, 1, 94 - top, dk);
    for (let y = top + 10; y < 88; y += 9) { R(g, x + 3 + (y % 2) * 3, y, 4, 1, sh); }
    R(g, x - 2, top, w + 4, 4, sh); R(g, x - 2, top, w + 4, 1, hi); // collar under the roof
    const m = x + w / 2; P(g, [x - 3, top, m, top - rh, x + w + 3, top], roof); P(g, [x - 3, top, m, top - rh, m - w * 0.18, top], rhi); P(g, [x + w + 3, top, m, top - rh, m + w * 0.22, top], rsh);
    R(g, m - 1, top - rh - 6, 2, 8, gold); return m;
  };
  const win = (x, y, w = 4, h = 7) => { R(g, x - 1, y - 1, w + 2, h + 2, dk); R(g, x, y, w, h, '#ffcf7a'); R(g, x, y, w, 2, '#4a2a6a'); };
  const flag = (m, y, c) => { const f = Math.round(Math.sin(t * 4 + m) * 1.5); P(g, [m + 1, y, m + 11, y + 3 + f, m + 1, y + 7], c); };
  for (const [x, top] of [[302, 40], [424, 40]]) { const m = tower(x, 14, top, 20); win(x + 5, top + 12); flag(m, top - 26, '#e0503c'); }
  for (const [x, top] of [[328, 26], [398, 26]]) { const m = tower(x, 14, top, 22); win(x + 5, top + 10); win(x + 5, top + 28); flag(m, top - 28, '#ffcf3a'); }
  const m = tower(348, 44, 8, 30); // the keep: wider than its own door
  for (let x = 347; x < 394; x += 8) R(g, x, 12, 5, 4, wall); R(g, 346, 16, 48, 1, dk);
  E(g, m, 34, 10, 10, dk); E(g, m, 34, 8.5, 8.5, '#ffcf7a'); for (const [a, b, w, h] of [[-0.5, -8, 1, 17], [-8, -0.5, 17, 1]]) R(g, m + a, 34 + b, w, h, dk); E(g, m, 34, 3, 3, '#ff7a9a'); // rose window
  win(353, 52); win(383, 52); flag(m, -28, '#7a4ac8');
  door(g, 361, 70, 18, 23, '#7a5232', { arch: true, dbl: true, studs: true, frame: '#a8acc4', lamp: 0 });
  for (const x of [354, 384]) { E(g, x + 1, 78, 6 + Math.sin(t * 8 + x), 6, 'rgba(255,200,120,0.25)'); R(g, x, 74, 3, 7, '#3a3a4a'); R(g, x + 1, 75, 1, 4, '#ffcf6a'); }
}
const TP = { x: 180, y: 250 }; // Trading Post stall (weapons + food for currency)
function drawStall(ctx, x, y, t) {
  const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  r(-24, 2, 48, 4, '#0003');
  r(-22, -26, 3, 28, '#5a3a20'); r(19, -26, 3, 28, '#5a3a20');
  r(-24, -14, 48, 14, '#8a5a32'); r(-24, -14, 48, 3, '#b07a4a'); r(-24, -2, 48, 2, '#5a3a20');
  for (let k = 0; k < 6; k++) r(-26 + k * 9, -34, 9, 9, k % 2 ? '#f0f0e8' : '#3a9ad8');
  for (let k = 0; k < 6; k++) r(-26 + k * 9, -25, 9, 2, k % 2 ? '#d8d8d0' : '#2a7ab0');
  r(-18, -22, 9, 8, '#a0703a'); r(-18, -22, 9, 2, '#c9a14a'); r(-14, -22, 1, 8, '#6a4a20'); // sealed box
  r(-6, -21, 10, 7, '#c8a060'); r(-6, -21, 10, 1, '#e8c890'); // crate
  r(7, -24, 2, 10, '#7ae0ff'); r(5, -26, 6, 3, '#24304a'); // zapper on display
  const b = Math.sin(t * 3) * 1;
  ctx.fillStyle = '#ffe07a'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeText('TRADING POST', x, y - 37 + b); itext(ctx, 'TRADING POST', x, y - 37 + b);
}
// the card table: build a deck before a run (deck.js)
const DK = { x: 500, y: 252 }; // keep a hero-wide gap (over 12px) to the merchant, sedan and fountain
function drawCardTable(ctx, x, y, t) {
  const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  r(-24, 2, 48, 4, '#0003'); r(-19, -8, 4, 11, '#5a3a20'); r(15, -8, 4, 11, '#5a3a20');
  r(-24, -16, 48, 10, '#1e6a3e'); r(-24, -16, 48, 2, '#3a9a5e'); r(-24, -7, 48, 3, '#7a4a26'); r(-24, -7, 48, 1, '#b07a4a');
  [['#e0503c', -18], ['#4390f2', -8], ['#ac66f2', 2]].forEach(([c, a]) => { r(a, -15, 8, 8, '#f4ead0'); r(a + 1, -14, 6, 6, c); r(a + 3, -12, 2, 2, '#fff6c0'); });
  r(13, -19, 8, 10, '#3a2444'); r(13, -19, 8, 1, '#ffcf4a'); r(13, -10, 8, 1, '#ffcf4a'); r(16, -15, 2, 2, '#ffcf4a');
  ctx.fillStyle = '#ffe07a'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; const b = Math.sin(t * 3); ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeText('CARD TABLE', x, y - 25 + b); itext(ctx, 'CARD TABLE', x, y - 25 + b);
}
// the Grimoire's reading stand (grimoire.js): the pages glow while there is one you have not read
const GR = { x: 270, y: 216 };
function drawLectern(ctx, x, y, t, n) {
  const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a), Math.round(y + b), w, h); };
  r(-11, 1, 22, 3, '#0003');
  if (n) { const a = 0.16 + 0.08 * Math.sin(t * 2.4); for (const [w, h] of [[34, 22], [26, 28], [20, 16]]) { ctx.fillStyle = `rgba(255,214,110,${a})`; ctx.fillRect(x - w / 2, y - 18 - h / 2, w, h); } }
  r(-8, -2, 16, 4, '#5a3a20'); r(-8, -2, 16, 1, '#b07a4a'); r(-3, -12, 6, 10, '#7a4a26'); r(-3, -12, 2, 10, '#b07a4a'); r(2, -12, 1, 10, '#4a2c16'); // foot and post
  r(-12, -15, 24, 4, '#6a4022'); r(-12, -15, 24, 1, '#b07a4a'); r(-12, -11, 24, 1, '#3a2010'); // the slope
  const f = Math.round(Math.sin(t * 1.6) > 0.96 ? 1 : 0); // a page stirs now and then
  r(-11, -21, 22, 7, '#5f2f9e'); r(-10, -22 - f, 10, 7, '#f4ead0'); r(0, -22, 10, 7, '#e8d8b0'); r(-1, -22, 2, 7, '#c9a878');
  for (const q of [-20, -18]) { r(-8, q - f, 6, 1, '#a08050'); r(2, q, 6, 1, '#a08050'); }
  r(3, -17, 3, 1, '#ac66f2'); // a little purple crayon
  if (n) for (let k = 0; k < 4; k++) { const u = (t * 0.4 + k / 4) % 1; ctx.globalAlpha = 1 - u; r(-9 + k * 6 + Math.sin(t * 2 + k) * 2, -24 - u * 16, 1, 1, k % 2 ? '#fff0a0' : '#ffcf4a'); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#ffe07a'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; const b = Math.sin(t * 3); ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.strokeText('GRIMOIRE', x, y - 28 + b); ctx.fillText('GRIMOIRE', x, y - 28 + b);
}
const BLOCK = [
  { x: GR.x - 11, y: GR.y - 7, w: 22, h: 8 },
  { x: DK.x - 24, y: DK.y - 12, w: 48, h: 12 },
  { x: 0, y: 0, w: PW, h: 18 }, { x: 0, y: PH - 14, w: PW, h: 14 }, { x: 0, y: 0, w: 14, h: PH }, { x: PW - 14, y: 0, w: 14, h: PH },
  { x: 36, y: 50, w: 136, h: 22 }, { x: 176, y: 40, w: 34, h: 30 }, { x: 94, y: 104, w: 44, h: 14 }, { x: 160, y: 98, w: 46, h: 12 },
  { x: 244, y: 82, w: 18, h: 10 }, { x: 562, y: 82, w: 96, h: 14 }, { x: TP.x - 24, y: TP.y - 14, w: 48, h: 14 },
  ...PORTALS.flatMap((q) => [{ x: q.x - 32, y: 350, w: 12, h: 20 }, { x: q.x + 20, y: 350, w: 12, h: 20 }]),
];
const FOUNT = { x: 368, y: 222, r: 30 };
const PATHS = [[368, 222, 368, 420, 18], [140, 140, 600, 140, 16], [368, 140, 368, 222, 16], [PORTALS[0].x, 300, PORTALS[PORTALS.length - 1].x, 300, 16], ...PORTALS.map((q) => [q.x, 300, q.x, 384, 16]), [252, 100, 252, 140, 12], [183, 112, 183, 140, 10], [370, 96, 370, 140, 14]];
const onPath = (x, y) => PATHS.some(([x0, y0, x1, y1, w]) => x >= Math.min(x0, x1) - w / 2 && x <= Math.max(x0, x1) + w / 2 && y >= Math.min(y0, y1) - w / 2 && y <= Math.max(y0, y1) + w / 2);
// the Golden Duck Fountain: wider basin each prestige, a second bowl at 3, a third at 6, duck statues
// round the rim at 5, a gold path at 8, and all of it solid gold (gold water too) at prestige 10
const hx = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mixC = (a, b, k) => '#' + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * k).toString(16).padStart(2, '0')).join('');
function drawFountain(g, pr) {
  pr = Math.min(10, pr); const k = pr / 10, sc = 1 + pr * 0.04, gold = pr >= 10, X = FOUNT.x, Y = FOUNT.y;
  FOUNT.r = 30 + pr * 1.2;
  const st = mixC('#8a8a90', '#d8a020', k), hi = mixC('#a8a8b0', '#ffe07a', k), dk = mixC('#6a6a70', '#9a6a10', k);
  const w1 = gold ? '#ffcf3a' : '#4aa0e0', w2 = gold ? '#fff0a0' : '#6ac0f8';
  if (pr >= 8) { E(g, X, Y + 8, 48 * sc, 28 * sc, gold ? '#c89018' : '#b8a060'); E(g, X, Y + 8, 44 * sc, 25 * sc, gold ? '#e8b830' : '#a89060'); } // a paved ring
  E(g, X, Y + 8, 33 * sc, 19 * sc, dk); E(g, X, Y + 6, 32 * sc, 18 * sc, st); E(g, X, Y + 5, 31 * sc, 16 * sc, hi); E(g, X, Y + 4, 28 * sc, 15 * sc, w1); E(g, X, Y + 2, 24 * sc, 12 * sc, w2);
  if (pr >= 5) for (const [dx, dy] of [[-1, 0], [1, 0], [-0.55, 0.8], [0.55, 0.8]]) { const x = X + dx * 30 * sc, y = Y + 6 + dy * 16 * sc; E(g, x, y - 2, 4, 3, gold ? '#ffcf3a' : '#ffcc2a'); E(g, x + 2, y - 6, 3, 3, gold ? '#ffcf3a' : '#ffcc2a'); R(g, x + 4, y - 7, 2, 1, '#ff7a1a'); }
  let top = Y - 12;
  R(g, X - 4, top, 8, 14, st); R(g, X - 4, top, 2, 14, hi);
  if (pr >= 3) { E(g, X, top, 16, 7, dk); E(g, X, top - 1, 15, 6, st); E(g, X, top - 2, 12, 4, w1); top -= 12; R(g, X - 3, top, 6, 12, st); R(g, X - 3, top, 2, 12, hi); }
  if (pr >= 6) { E(g, X, top, 11, 5, dk); E(g, X, top - 1, 10, 4, st); E(g, X, top - 2, 8, 3, w1); top -= 10; R(g, X - 2, top, 4, 10, st); }
  const ds = 1 + k * 0.5; // the duck on top grows too
  E(g, X, top - 2, 8 * ds, 6 * ds, '#ffcc2a'); E(g, X + 6 * ds, top - 9 * ds, 5 * ds, 5 * ds, '#ffcc2a'); R(g, X + 10 * ds, top - 10 * ds, 5 * ds, 3 * ds, '#ff7a1a'); R(g, X + 7 * ds, top - 11 * ds, 1, 1, '#111');
  if (gold) { R(g, X - 4, top - 6 * ds - 8, 8, 3, '#ffe07a'); for (const dx of [-4, 0, 4]) R(g, X + dx - 1, top - 6 * ds - 11, 2, 3, '#ffe07a'); } // a tiny crown
}
const blocked = (x, y, m = 6) => BLOCK.some((b) => x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) || Math.hypot(x - FOUNT.x, y - FOUNT.y) < FOUNT.r + 10 || (x < 260 && y < 150) || (x > 550 && x < 680 && y < 160) || PORTALS.some((q) => Math.abs(x - q.x) < 46 && y > 310 && y < 392) || (x > 440 && x < 500 && y > 176 && y < 206);

// A crumbled portal: two broken pillar stumps, the lintel fallen across the front, loose stones and moss.
function ruin(g, x, st, dk) {
  const lt = '#ffffff30', dd = '#00000040';
  R(g, x - 38, 368, 76, 6, '#0003');
  R(g, x - 34, 342, 16, 30, st); R(g, x - 34, 338, 6, 4, st); R(g, x - 27, 335, 5, 7, st); R(g, x - 22, 340, 4, 2, st); // left stump, jagged top
  R(g, x + 18, 352, 16, 20, st); R(g, x + 24, 348, 5, 4, st); R(g, x + 29, 350, 5, 2, st); // right stump, shorter
  for (let y = 346; y < 372; y += 6) R(g, x - 34, y, 16, 1, dk); for (let y = 356; y < 372; y += 6) R(g, x + 18, y, 16, 1, dk);
  R(g, x - 34, 342, 1, 30, lt); R(g, x + 18, 352, 1, 20, lt); R(g, x - 19, 342, 1, 30, dd); R(g, x + 33, 352, 1, 20, dd);
  R(g, x - 26, 350, 1, 5, dk); R(g, x - 25, 355, 1, 4, dk); R(g, x + 26, 358, 1, 5, dk); // cracks
  R(g, x - 16, 362, 30, 9, st); R(g, x - 16, 362, 30, 2, lt); R(g, x - 16, 370, 30, 1, dk); R(g, x - 3, 362, 1, 9, dk); // fallen lintel
  R(g, x - 12, 356, 10, 6, shade(st, -0.25)); R(g, x - 12, 356, 10, 1, lt); // half of the arch's peak, tipped over
  for (const [a, b, w, h] of [[-40, 366, 6, 4], [12, 364, 5, 4], [34, 368, 6, 3], [-8, 352, 4, 3], [2, 372, 7, 3], [-44, 372, 4, 2], [40, 360, 4, 3]]) { R(g, x + a, b, w, h, st); R(g, x + a, b, w, 1, lt); R(g, x + a, b + h - 1, w, 1, dk); }
  for (const [a, b] of [[-32, 345], [-24, 343], [20, 354], [30, 357], [-14, 365], [8, 364]]) R(g, x + a, b, 2, 1, '#4a8a3a');
  E(g, x, 366, 3, 2, shade(st, -0.5)); // the portal's sigil, dark
}

const TREE_CARD = (k, t) => {
  const m = masteryLevel(k), perks = MASTERY[k];
  return { id: k, rar: 'tree', icon: t.icon, name: t.name, color: t.color, max: 1,
    desc: `${t.desc}<br><b>${t.start}</b><br><small>🎓 Mastery ${m}/5${m ? ': ' + perks.slice(0, m).join(' · ') : ''}${m < 5 ? `<br>Next: ${perks[m]}` : ''}</small>` };
};
const HUBDEF = { grass: ['#5aa83a', '#62b240', '#56a036'], grassFx: ['#4a9030', '#78c450'], path: ['#cdb88c', '#b8a274', '#ddd0a8'], hedge: ['#2f6a24', '#3a7e2c', '#24561c', '#1c4416'], patio: ['#b0603a', '#8a4a2a'] };
// The main building in the top middle of each hero's hub (and its collision boxes). Its door, at DOOR,
// is how you go back to hero select. Dacius lives in a hobbit hole.
const LANDMARK = { garden: [{ x: 300, y: 36, w: 140, h: 58 }], hall: [{ x: 296, y: 20, w: 148, h: 74 }], castle: [{ x: 300, y: 24, w: 140, h: 70 }],
  beach: [{ x: 270, y: 16, w: 290, h: 40 }, { x: 342, y: 56, w: 56, h: 38 }], swamp: [{ x: 338, y: 50, w: 64, h: 44 }, { x: 434, y: 44, w: 84, h: 34 }],
  trail: [{ x: 336, y: 52, w: 68, h: 42 }] };
const DOOR = { x: 370, y: 104 };
const HOME = { garden: 'hobbit hole', hall: 'hall', castle: 'castle', beach: 'beach shack', swamp: 'swamp hut', trail: 'art cabin' };

// ── building parts, shared by every hub home so doors read as doors ──
const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = (v) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
// x,y = top left of the doorway. o: frame colour, arch (rounded top), dbl (double doors), studs, lamp side (1 right, -1 left, 0 none)
function door(g, x, y, w, h, c, o = {}) {
  const fr = o.frame || '#3a2614', dk = shade(c, -0.38), lt = shade(c, 0.22), bot = y + h;
  E(g, x + w / 2, bot + 3, w * 0.75, 3, 'rgba(0,0,0,0.25)'); // shadow on the ground
  R(g, x - 3, bot, w + 6, 3, '#9a948a'); R(g, x - 3, bot, w + 6, 1, '#c8c2b6'); R(g, x - 3, bot + 2, w + 6, 1, '#6a665e'); // stone step
  R(g, x + 1, bot + 3, w - 2, 2, '#a8402e'); R(g, x + 1, bot + 3, w - 2, 1, '#c85a42'); // doormat
  if (o.arch) { E(g, x + w / 2, y + 1, w / 2 + 3, w / 2.4 + 3, fr); E(g, x + w / 2, y + 1, w / 2, w / 2.4, c); }
  R(g, x - 3, y, w + 6, h, fr); R(g, x - 3, y, 1, h, shade(fr, 0.25)); R(g, x + w + 2, y, 1, h, shade(fr, -0.3)); // frame
  if (!o.arch) { R(g, x - 4, y - 3, w + 8, 3, fr); R(g, x - 4, y - 3, w + 8, 1, shade(fr, 0.3)); } // lintel
  R(g, x, y, w, h, c); R(g, x, y, w, 1, dk); R(g, x, y, 1, h, dk); // door, set back a little
  const leaves = o.dbl ? [[x, w / 2], [x + w / 2, w / 2]] : [[x, w]];
  for (const [lx, lw] of leaves) { // two raised panels per leaf
    const pw = Math.max(2, Math.round(lw - 5)), ph = Math.round((h - 8) / 2);
    for (const py of [y + 3, y + 5 + ph]) { R(g, lx + 2, py, pw, ph, dk); R(g, lx + 3, py + 1, pw - 2, ph - 2, c); R(g, lx + 3, py + 1, pw - 2, 1, lt); }
  }
  if (o.dbl) R(g, x + w / 2 - 0.5, y, 1, h, dk);
  if (o.studs) for (let sy = y + 2; sy < bot - 1; sy += 4) for (const sx of [x + 1, x + w - 2]) R(g, sx, sy, 1, 1, '#c8c0a8');
  const kx = o.dbl ? x + w / 2 + 1 : x + w - 4, ky = y + Math.round(h * 0.55); // handle with a shine
  R(g, kx, ky, 2, 2, '#c9a14a'); R(g, kx, ky, 1, 1, '#fff6c0'); if (o.dbl) { R(g, kx - 4, ky, 2, 2, '#c9a14a'); R(g, kx - 4, ky, 1, 1, '#fff6c0'); }
  if (o.lamp !== 0) { // little wall lantern beside the door
    const lx = o.lamp === -1 ? x - 9 : x + w + 5, ly = y + 2;
    E(g, lx + 1.5, ly + 3, 7, 7, 'rgba(255,220,120,0.18)'); R(g, lx, ly - 1, 3, 1, '#2a2a2a'); R(g, lx - 1, ly, 5, 6, '#2a2a2a'); R(g, lx, ly + 1, 3, 4, '#ffe08a'); R(g, lx, ly + 1, 1, 2, '#fff8d0');
  }
}
// framed window: cross bars, a sill and a glint on the glass
function win(g, x, y, w, h, fr, glass = '#8ad0f0') {
  R(g, x - 1, y - 1, w + 2, h + 2, fr); R(g, x, y, w, h, glass); R(g, x, y + h - 2, w, 2, shade(glass, -0.25));
  R(g, x + (w >> 1), y, 1, h, fr); R(g, x, y + (h >> 1), w, 1, fr);
  R(g, x + 1, y + 1, 2, 1, '#ffffff'); R(g, x + 1, y + 2, 1, 1, '#ffffff');
  R(g, x - 2, y + h + 1, w + 4, 2, shade(fr, -0.2)); R(g, x - 2, y + h + 1, w + 4, 1, shade(fr, 0.25));
}
const ground = (g, x, y, w) => E(g, x, y, w, 5, 'rgba(0,0,0,0.22)'); // soft shadow where a building meets the grass
function decor(g, rng, st) {
  if (st === 'swamp') {
    E(g, 476, 62, 46, 20, '#1e3a2a'); E(g, 476, 60, 42, 17, '#2a5a44'); for (let k = 0; k < 7; k++) { const x = 442 + rng() * 68, y = 52 + rng() * 16; E(g, x, y, 4, 2.4, '#5aa040'); R(g, x, y - 1, 1, 2, '#2a5a44'); }
    for (const [x, y] of [[300, 40], [560, 46], [470, 104]]) { R(g, x - 2, y, 4, 22, '#4a3a22'); E(g, x, y - 4, 16, 10, '#2a4a1a'); E(g, x - 6, y - 8, 9, 7, '#3a5e22'); for (let k = 0; k < 5; k++) R(g, x - 12 + k * 6, y + 2, 1, 6 + (k % 3) * 3, '#6a8a4a'); }
    for (let k = 0; k < 9; k++) { const x = 434 + rng() * 90, y = 74 + rng() * 6; R(g, x, y - 10, 1, 10, '#5a7a3a'); R(g, x - 1, y - 13, 3, 5, '#6a4020'); }
    // ramshackle swamp hut
    ground(g, 370, 95, 36); R(g, 342, 58, 56, 36, '#5a4428'); R(g, 342, 58, 56, 4, '#3a2a16'); for (let y = 60; y < 94; y += 5) R(g, 342, y, 56, 1, '#3e2e1a'); R(g, 350, 58, 2, 36, '#3e2e1a'); R(g, 388, 58, 2, 36, '#3e2e1a');
    P(g, [334, 62, 366, 34, 406, 60, 402, 64, 338, 66], '#3a5a2a'); P(g, [340, 60, 366, 38, 398, 58], '#4a7a34'); for (let k = 0; k < 10; k++) R(g, 340 + k * 6, 62 + (k % 3), 2, 4, '#2a4a1a');
    R(g, 388, 30, 6, 16, '#6a6a5a'); R(g, 386, 28, 10, 3, '#4a4a3a'); // crooked stovepipe
    door(g, 362, 74, 16, 20, '#6a4426', { arch: true, frame: '#2e2010', lamp: 0 });
    E(g, 354, 70, 4, 4, '#3e2e1a'); E(g, 354, 70, 3, 3, '#ffd86a'); E(g, 388, 72, 4, 4, '#3e2e1a'); E(g, 388, 72, 3, 3, '#ffd86a');
  } else if (st === 'garden') { // Dacius's hobbit hole: a round green door in a grassy hill
    g.save(); g.beginPath(); g.rect(280, 0, 180, 95); g.clip();
    E(g, 370, 100, 81, 67, '#1e4a16'); E(g, 370, 101, 78, 64, '#3a8a2a'); E(g, 370, 104, 74, 59, '#6cc04a'); E(g, 362, 96, 50, 34, '#7ccc56');
    for (let k = 0; k < 160; k++) { const a = Math.PI + rng() * Math.PI, r = Math.sqrt(rng()) * 0.95; R(g, 370 + Math.cos(a) * 72 * r, 104 + Math.sin(a) * 57 * r, 2, 1, rng() < 0.5 ? '#8ad866' : '#4a9a34'); }
    for (let k = 0; k < 14; k++) { const a = Math.PI * 1.08 + rng() * Math.PI * 0.84, x = 370 + Math.cos(a) * 66, y = 102 + Math.sin(a) * 53; R(g, x, y, 2, 2, ['#ff6a8a', '#ffd23a', '#ffffff', '#b08aff'][k % 4]); }
    E(g, 370, 80, 20, 20, '#8a8070'); E(g, 370, 80, 18, 18, '#a89e8a'); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; R(g, 370 + Math.cos(a) * 19 - 1, 80 + Math.sin(a) * 19 - 1, 2, 2, '#6a6050'); }
    E(g, 370, 80, 15, 15, '#2e8a3a'); for (let x = 358; x < 384; x += 5) R(g, x, 66, 1, 28, '#1e6a2a'); E(g, 370, 80, 2.5, 2.5, '#ffd23a'); E(g, 369.5, 79.5, 1, 1, '#fff6a0');
    for (const wx of [330, 410]) { E(g, wx, 72, 9, 9, '#6a4428'); E(g, wx, 72, 7, 7, '#ffe8a0'); R(g, wx - 7, 72, 14, 1, '#6a4428'); R(g, wx, 65, 1, 14, '#6a4428'); R(g, wx - 9, 82, 18, 4, '#7a4a28'); for (let k = 0; k < 5; k++) R(g, wx - 7 + k * 3.5, 80, 2, 2, k % 2 ? '#ff5a7a' : '#ffd23a'); }
    R(g, 352, 92, 36, 3, '#9a9080'); R(g, 352, 92, 36, 1, '#c8bea8'); R(g, 360, 94, 20, 1, '#a8402e');
    E(g, 393, 72, 6, 6, 'rgba(255,220,120,0.22)'); R(g, 391, 68, 4, 7, '#2a2a2a'); R(g, 392, 69, 2, 5, '#ffe08a'); R(g, 392, 69, 1, 2, '#fff8d0'); // lantern by the door
    g.restore();
    R(g, 402, 30, 9, 16, '#8a6a5a'); R(g, 400, 28, 13, 3, '#5a4a3a'); for (let y = 33; y < 46; y += 4) R(g, 402, y, 9, 1, '#6a4a3a'); // chimney
    R(g, 440, 78, 2, 16, '#5a3a20'); R(g, 435, 72, 12, 7, '#c83a2a'); R(g, 435, 72, 12, 2, '#e85a4a'); // mailbox
  } else if (st === 'beach') {
    for (let y = 16; y < 56; y += 4) R(g, 270, y, 290, 4, ['#1a5a8a', '#2a6a9a', '#3a7aaa', '#4a8aba', '#5a9aca', '#6aaad6', '#7abae0', '#8ac8e8', '#a0d8f0', '#c0e8f8'][((y - 16) / 4) | 0]);
    for (let x = 270; x < 560; x += 3) R(g, x, 54 + Math.round(Math.sin(x * 0.12) * 1.5), 3, 2, '#ffffff');
    for (const [x, y] of [[296, 100], [540, 104]]) { for (let k = 0; k < 7; k++) R(g, x + Math.round(Math.sin(k * 0.5) * 3), y - k * 4, 3, 4, '#8a5a2a'); for (const a of [-2.6, -2.0, -1.2, -0.5]) { for (let k = 0; k < 6; k++) R(g, x + 1 + Math.cos(a) * k * 2.4, y - 28 + Math.sin(a) * k * 1.2 + k * k * 0.25, 3, 2, '#2a8a3a'); } }
    ground(g, 370, 95, 34); R(g, 344, 60, 52, 34, '#c8955a'); for (let x = 344; x < 396; x += 4) R(g, x, 60, 1, 34, '#a0703a'); R(g, 344, 90, 52, 4, '#8a5a2a'); // beach shack
    P(g, [334, 64, 370, 34, 406, 64], '#d8b860'); P(g, [340, 62, 370, 38, 400, 62], '#e8cc78'); for (let x = 336; x < 406; x += 3) R(g, x, 63, 1, 4 + (x % 2), '#b8963e');
    R(g, 344, 64, 52, 2, 'rgba(0,0,0,0.2)'); door(g, 363, 72, 14, 20, '#3a8ab0', { frame: '#f4ead0', lamp: 1 }); win(g, 348, 70, 9, 8, '#f4ead0', '#5ac0e0'); win(g, 383, 70, 9, 8, '#f4ead0', '#5ac0e0');
    R(g, 354, 50, 32, 7, '#ff6a3a'); R(g, 356, 52, 28, 1, '#fff'); R(g, 356, 54, 18, 1, '#fff'); // surf sign
    E(g, 470, 96, 13, 5, '#ff5a5a'); R(g, 469, 96, 2, 14, '#ddd'); E(g, 470, 95, 13, 3, '#ffffff'); R(g, 420, 92, 4, 16, '#ff9a3a'); R(g, 420, 92, 4, 2, '#fff');
  } else if (st === 'hall') {
    R(g, 296, 34, 148, 60, '#a8442a'); for (let y = 36; y < 94; y += 3) R(g, 296, y, 148, 1, '#8a3420');
    for (let x = 304; x < 440; x += 14) if (x < 356 || x > 382) { R(g, x, 44, 7, 10, '#f4f0e8'); R(g, x + 1, 45, 5, 8, '#3a4a5a'); R(g, x, 66, 7, 10, '#f4f0e8'); R(g, x + 1, 67, 5, 8, '#3a4a5a'); }
    ground(g, 370, 95, 80); R(g, 296, 32, 148, 3, '#f4f0e8'); R(g, 296, 90, 148, 4, '#7a2e1a'); R(g, 296, 90, 148, 1, '#c8c0b0');
    R(g, 356, 58, 28, 4, '#f4f0e8'); P(g, [354, 58, 370, 50, 386, 58], '#f4f0e8'); R(g, 356, 62, 2, 32, '#f4f0e8'); R(g, 382, 62, 2, 32, '#f4f0e8'); // white portico
    door(g, 361, 72, 18, 20, '#5a3020', { dbl: true, frame: '#e8e2d4', lamp: 0 });
    R(g, 358, 10, 24, 26, '#a8442a'); R(g, 358, 10, 24, 2, '#f4f0e8'); R(g, 362, 0, 16, 11, '#f4f0e8'); E(g, 370, 17, 5, 5, '#f4f0e8'); E(g, 370, 17, 3.5, 3.5, '#fff'); R(g, 370, 15, 1, 3, '#222'); R(g, 370, 17, 2, 1, '#222');
    P(g, [362, 0, 370, -14, 378, 0], '#f4f0e8');
    E(g, 486, 104, 9, 10, '#7a5a2a'); E(g, 486, 100, 7, 7, '#9a7a3a'); R(g, 477, 110, 18, 3, '#5a3a1a'); R(g, 484, 98, 1, 10, '#2a1a0a'); R(g, 478, 92, 16, 2, '#5a3a1a');
  } else if (st === 'trail') { // BBear: a sunny San Diego nature hike, golden hills, ocean far off, an art cabin at the trailhead
    for (const [x, w, h, c] of [[270, 120, 40, '#b8a050'], [350, 160, 52, '#a89040'], [460, 110, 36, '#b8a050']]) P(g, [x, 60, x + w / 2, 60 - h, x + w, 60], c);
    for (let k = 0; k < 40; k++) R(g, 280 + rng() * 270, 30 + rng() * 28, 3, 2, rng() < 0.5 ? '#6a8a4a' : '#8aa860'); // sage scrub on the hills
    E(g, 520, 22, 12, 12, '#ffe86a'); E(g, 520, 22, 9, 9, '#fff6b0'); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; R(g, 520 + Math.cos(a) * 17 - 1, 22 + Math.sin(a) * 17 - 1, 3, 3, '#ffd23a'); } // sunshine
    for (const [x, y] of [[300, 96], [452, 100]]) { R(g, x - 2, y - 34, 4, 34, '#d8d0c0'); R(g, x - 1, y - 30, 1, 26, '#a89a8a'); for (const [dx, dy] of [[-10, -38], [8, -40], [0, -48], [-6, -30], [10, -30]]) E(g, x + dx, y + dy, 9, 6, dx % 4 ? '#7a9a6a' : '#5a7a4a'); } // eucalyptus
    ground(g, 370, 95, 34); R(g, 344, 60, 52, 34, '#a8784a'); for (let y = 62; y < 94; y += 4) R(g, 344, y, 52, 1, '#8a5e36'); R(g, 344, 90, 52, 4, '#6a4428'); // log cabin
    P(g, [336, 64, 370, 38, 404, 64], '#c84a2a'); P(g, [342, 62, 370, 42, 398, 62], '#e86a3a');
    R(g, 344, 64, 52, 2, 'rgba(0,0,0,0.2)'); door(g, 363, 72, 14, 20, '#2e7a4a', { frame: '#5a3a20', lamp: -1 }); win(g, 348, 70, 10, 9, '#5a3a20', '#8ad8ff'); win(g, 382, 70, 10, 9, '#5a3a20', '#8ad8ff');
    for (const [x, c] of [[350, '#ff5ab0'], [354, '#ffe23a'], [384, '#3ac8ff'], [388, '#5ae05a']]) R(g, x, 77, 2, 2, c); // paint pots in the windows
    R(g, 412, 70, 2, 24, '#7a5030'); R(g, 404, 66, 26, 9, '#7a5030'); R(g, 406, 68, 22, 5, '#e8d8a8'); R(g, 408, 70, 18, 1, '#6a4428'); // TRAILHEAD sign
    for (let k = 0; k < 26; k++) { const x = 280 + rng() * 260, y = 98 + rng() * 10; R(g, x, y, 2, 2, rng() < 0.6 ? '#ff8a1a' : '#ffd23a'); R(g, x, y + 2, 1, 2, '#5a7a3a'); } // poppies
    for (let k = 0; k < 6; k++) { const x = 300 + rng() * 220, y = 40 + rng() * 40; R(g, x, y, 2, 2, '#ff8a1a'); R(g, x + 3, y, 2, 2, '#ff8a1a'); R(g, x + 2, y, 1, 3, '#1a1a1a'); } // monarchs
  } else if (st === 'castle') {
    const wall = '#eef0f8', sh = '#c8cce0'; // only the curtain wall is baked; drawCastle paints the towers live, so they can rise past the top hedge
    R(g, 300, 50, 140, 44, wall); for (let x = 300; x < 440; x += 8) R(g, x, 46, 5, 5, wall); R(g, 300, 88, 140, 6, sh);
    ground(g, 370, 95, 74);
    for (let k = 0; k < 900; k++) { const x = rng() * PW, y = rng() * PH; R(g, x, y, 1, 1, '#ffffff'); }
  }
}
export function unlockedFlowers(n) { return FLOWERS.filter((f) => n >= f.at); }

export class Hub {
  constructor(o) {
    this.o = o; this.busy = false; this.time = 0;
    this.p = { x: 368, y: 300, r: 6, face: 1, walk: 0 };
    this.cam = { x: 368, y: 260 };
    const rng = mulberry32(2026);
    this.spots = [];
    for (let k = 0; k < 4000 && this.spots.length < 560; k++) {
      // flowers cluster into beds
      const bx = 30 + rng() * (PW - 60), by = 30 + rng() * (PH - 60);
      for (let j = 0; j < 6; j++) {
        const x = bx + (rng() - 0.5) * 26, y = by + (rng() - 0.5) * 16;
        if (x < 20 || y < 24 || x > PW - 20 || y > PH - 18 || onPath(x, y) || blocked(x, y)) continue;
        this.spots.push({ x, y, h: rng() });
      }
    }
    this.event = activeHoliday(); // a holiday event is on: its merchant and portal stand by the card table
    this.blocks = BLOCK.concat(this.event ? [{ x: CART.x - 30, y: CART.y - 12, w: 60, h: 14 }, { x: VENDOR.x - 11, y: VENDOR.y - 8, w: 22, h: 9 }, { x: GATE.x - 26, y: GATE.y - 8, w: 12, h: 9 }, { x: GATE.x + 14, y: GATE.y - 8, w: 12, h: 9 }] : [], save.relics.sedan ? [{ x: 456, y: 192, w: 30, h: 8 }] : [], LANDMARK[CH.hub.style] || []);
    if (this.event === 'christmas') this.blocks.push({ x: TREE.x - 18, y: TREE.y - 7, w: 36, h: 9 });
    this.snow = CH.hub.style === 'castle' || this.event === 'christmas';
    const late = lateClaims(); if (late.length) setTimeout(() => UI.toast(`🎁 ${late.length} event reward${late.length > 1 ? 's' : ''} you forgot: now yours`), 1200);
    this.flies = []; for (let i = 0; i < 9; i++) this.flies.push({ x: rand(40, PW - 40), y: rand(40, PH - 40), a: rand(TAU), c: pick(['#fff', '#ffd23a', '#9ad8ff', '#ff9ad0']), bee: i < 3 });
    this.fx = []; this.rise = null;
    this.migratePortals();
    this.bake();
    this.inter = [
      { id: 'princess', x: 626, y: 132, r: 26, label: () => (save.ducksHeld ? `Give ${save.ducksHeld} golden duck${save.ducksHeld > 1 ? 's' : ''} to ${UI.PRINCESS}` : `Talk to ${UI.PRINCESS}`) },
      { id: 'queen', x: 588, y: 128, r: 22, label: () => (o.run.blessing ? `Talk to ${UI.QUEEN} · ask her anything` : `Talk to ${UI.QUEEN} · blessing and advice`) },
      { id: 'kitchen', x: 96, y: 86, r: 26, label: () => (o.run.meal ? 'Kitchen (already ate)' : `Cook a pre-run meal (${RECIPES.filter(canCook).length} recipes ready)`) },
      { id: 'recipe', x: 44, y: 86, r: 16, label: () => 'Secret Recipe Box' },
      { id: 'armor', x: 253, y: 104, r: 18, label: () => `Royal Armoury · upgrades, weapons & looks (🐲 ${save.scales} scales)` },
      { id: 'garage', x: 183, y: 120, r: 16, label: () => `Garage trophy shelf (${RELICS.filter((r) => save.relics[r.id]).length}/${RELICS.length} relics)` },
      { id: 'fountain', x: 368, y: 262, r: 18, label: () => 'Hall of Records (Golden Duck Fountain)' },
      { id: 'hell', x: PX('hell'), y: 384, r: 24, label: () => { const n = Math.min(6, storyOf(save).ch + 1), st = STORY[CH.id]; return `🔥 ${CH.modes.hell.toUpperCase()} · ${storyDone(save) ? '📖 story complete' : `📖 next: Chapter ${n}, ${st.chapters[n - 1].title}`}${save.maxHeat ? ` · Tiers: ${save.maxHeat}` : ''}`; } },
      { id: 'golden', x: PX('golden'), y: 384, r: 24, label: () => `👹 GOLDEN CHASE · survive the Golden Demon${save.bestGolden ? ` (best ${save.bestGolden}s)` : ''}` },
      { id: 'arena', x: PX('arena'), y: 384, r: 24, label: () => `⚔️ BOSS ARENA · five 1v1 duels, new guests every run${save.arenaBest ? ` · best ${save.arenaBest}/5` : ''}${save.arenaWins ? ` · 🏆 ${save.arenaWins}` : ''}` },
      { id: 'endless', x: PX('endless'), y: 384, r: 24, label: () => `♾️ ENDLESS DEPTHS · floor after floor, every boss, no bottom${save.deepBest ? ` · deepest: floor ${save.deepBest}` : ''}` },
      { id: 'clash', x: PX('clash'), y: 384, r: 24, label: () => `🏰 BASE CLASH · smash their base, guard yours${save.clashWins ? ` · 🏆 ${save.clashWins}` : ''}` },
      { id: 'dragons', x: PX('dragons'), y: 384, r: 24, label: () => `🐉 ${CH.modes.dragons.toUpperCase()} · three bosses in a row` },
      { id: 'lanes', x: PX('lanes'), y: 384, r: 24, label: () => `🛡️ LANE SIEGE · three lanes, rival heroes, buy cards at base${save.lanesWins ? ` · 🏆 ${save.lanesWins}` : ''}` },
      { id: 'trade', x: TP.x, y: TP.y + 8, r: 22, label: () => `🛒 Trading Post · trade ${CH.words.currency.icon} ${save.scales} ${CH.words.currency.many} for weapons & food` },
      { id: 'hero', x: DOOR.x, y: DOOR.y, r: 18, label: () => `🚪 Go inside the ${HOME[CH.hub.style] || 'house'} · switch hero (playing ${CH.name})` },
    ];
    scanLore(); this.pages = unread();
    this.inter.push({ id: 'grimoire', x: GR.x, y: GR.y + 8, r: 20, label: () => `📖 The Grimoire · ${this.pages ? `${this.pages} new page${this.pages > 1 ? 's' : ''} to read` : 'the secret history of the golden ducks'}` });
    this.inter.push({ id: 'deck', x: DK.x, y: DK.y + 8, r: 22, label: () => `🃏 Card Table · ${activeDeck() ? `playing ${deckName()}` : 'build a deck for your runs'}` });
    if (this.event) {
      const id = this.event, h = HOLIDAYS[id], pr = progress(id);
      this.inter.push({ id: 'merchant', x: VENDOR.x + 13, y: VENDOR.y + 8, r: 26, label: () => { const n = unclaimed(id), L = passLevel(id); return `${h.icon} ${h.merchant} · ${n ? `🎁 ${n} reward${n > 1 ? 's' : ''} waiting` : `pass ${L.tier}/${L.max} · ${daysLeft(id)} days left`}`; } });
      this.inter.push({ id: h.mode, x: GATE.x, y: GATE.y + 6, r: 18, label: () => `${h.icon} ${h.modeName} · five rooms, five bosses${pr.wins ? ` · 🏆 ${pr.wins}` : pr.best ? ` · best ${pr.best}/5` : ''}` });
    }
    else this.inter.push({ id: 'calendar', x: CART.x, y: CART.y + 8, r: 22, label: () => '📅 Event Calendar · what is on, what is next, and what only that month gives' });
    if (save.relics.sedan) this.inter.push({ id: 'sedan', x: 470, y: 200, r: 18, label: () => carOf(CH.id).name });
  }
  built(id) { return save.bighack || !!save.built[id]; }
  drawRuinTag(ctx, q) {
    const lb = (CH.modes[q.id] || q.label).toUpperCase(), x = q.x;
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; itext(ctx, lb, x + 1, 329); ctx.fillStyle = '#b8b0a4'; itext(ctx, lb, x, 328);
    const ct = '🧱 ' + this.costText(q); ctx.font = 'bold 7px Rubik, sans-serif'; ctx.fillStyle = '#000'; itext(ctx, ct, x + 1, 339); ctx.fillStyle = '#ffe07a'; itext(ctx, ct, x, 338);
  }
  costText(q) { const w = CH.words; return q.cost.s || q.cost.d ? `${w.currency.icon} ${q.cost.s}${q.cost.d ? ` + ${w.collect.icon} ${q.cost.d}` : ''}` : 'free'; }
  ruinLabel(id) { const q = PORTALS.find((o) => o.id === id); return `🧱 Rebuild the ${(CH.modes[id] || q.label).toUpperCase()} portal · ${this.costText(q)}`; }
  // older saves: a portal you already played through counts as built
  migratePortals() {
    if (save.portalsV) return;
    const used = { hell: save.runs > 0, golden: save.bestGolden > 0, dragons: save.wins > 0 || save.unlocked.dragons || save.gauntletWins > 0, arena: save.arenaBest > 0 || save.arenaWins > 0, endless: save.deepBest > 0, clash: save.clashWins > 0, lanes: save.lanesWins > 0 };
    for (const k in used) if (used[k]) save.built[k] = true;
    save.portalsV = 1; persist();
  }
  async rebuild(id) {
    const q = PORTALS.find((o) => o.id === id), c = q.cost, w = CH.words, ct = this.costText(q), name = CH.modes[id] || q.label;
    const can = save.scales >= c.s && save.ducksHeld >= c.d;
    const v = await UI.message(`${UI.head(`Rebuild: ${name}`, UI.chip(`${w.currency.icon} ${save.scales}  ${w.collect.icon} ${save.ducksHeld}`, 'gold'))}<p class="psub">This portal crumbled into rubble. Stack the stones back up to open it for good.<br>Cost: <b>${ct}</b>${can ? '' : '<br>Not enough yet. Runs earn more.'}</p>`,
      can ? [[`🧱 Rebuild (${ct})`, 'go'], ['Not yet', 'no']] : [['OK', 'no']]);
    if (v !== 'go') return;
    save.scales -= c.s; save.ducksHeld -= c.d; save.built[id] = true; persist();
    this.rise = { q, t: 0 }; sfx.portal();
  }
  async replant() {
    this.bake();
    for (let i = 0; i < 60; i++) this.fx.push({ x: rand(40, PW - 40), y: rand(40, PH - 40), vx: rand(-10, 10), vy: rand(-40, -10), grav: 20, t: 0, max: 1.8, c: 'spark' });
    UI.banner(`⭐ GARDEN STAR ${save.gardenStars}`, `+${save.gardenStars * 10}% 🐤 · +${save.gardenStars * 5}% damage`, 3000, 'win');
    await UI.say('princess', 'A fresh garden! Now every flower will grow back with a little golden sparkle. And I have ALL new wishes!');
  }
  bake() {
    const n = save.ducksDelivered, fl = unlockedFlowers(n), count = Math.min(this.spots.length, 60 + n * 3);
    const c = (this.canvas = cv(PW, PH)), g = c.getContext('2d'), rng = mulberry32(7), H = { ...HUBDEF, ...CH.hub };
    this.white = H.style === 'castle'; if (this.event === 'christmas' && !this.white) { Object.assign(H, SNOWED); this.white = true; } // Merry Duckmas: every garden gets snow
    // grass
    { const tf = turf(H.grass, H.grassFx); for (let y = 0; y < PH; y += 128) for (let x = 0; x < PW; x += 128) g.drawImage(tf, x, y); }
    // patio
    R(g, 22, 30, 240, 120, H.patio[0]);
    for (let y = 30; y < 150; y += 6) { R(g, 22, y, 240, 1, H.patio[1]); for (let x = 22 + ((y / 6) % 2) * 6; x < 262; x += 12) R(g, x, y, 1, 6, H.patio[1]); }
    // paths
    for (const [x0, y0, x1, y1, w] of PATHS) {
      const x = Math.min(x0, x1) - w / 2, y = Math.min(y0, y1) - w / 2, ww = Math.abs(x1 - x0) + w, hh = Math.abs(y1 - y0) + w;
      R(g, x, y, ww, hh, H.path[0]);
      for (let k = 0; k < (ww * hh) / 60; k++) { const sx = x + rng() * ww, sy = y + rng() * hh; R(g, sx, sy, 4, 3, H.path[1]); R(g, sx, sy, 4, 1, H.path[2]); }
    }
    // flowers
    for (let i = 0; i < count; i++) {
      const s = this.spots[i], f = fl[Math.floor(s.h * fl.length)], x = Math.round(s.x), y = Math.round(s.y);
      if (this.event && x > VENDOR.x - 18 && y > CART.y - 20 && y < CART.y + 30) continue;
      R(g, x, y - 3, 1, 4, '#2f7a24');
      if (f.tall) { R(g, x, y - 8, 1, 6, '#2f7a24'); for (let k = 0; k < 4; k++) R(g, x - 1 + (k % 2) * 2, y - 9 + k, 1, 1, k % 2 ? f.m : f.c); }
      else if (f.big) { E(g, x, y - 5, 3, 3, f.c); E(g, x, y - 5, 1.3, 1.3, f.m); R(g, x - 2, y - 2, 2, 1, '#3a9a2a'); }
      else { R(g, x - 1, y - 5, 3, 1, f.c); R(g, x, y - 6, 1, 3, f.c); R(g, x, y - 5, 1, 1, f.m); }
      if (save.gardenStars && rng() < 0.3) R(g, x + 1, y - 8, 1, 1, '#fff6a0'); // prestige sparkle
    }
    // hedges
    decor(g, rng, H.style);
    const hedge = (x, y, w, h) => { R(g, x, y, w, h, H.hedge[0]); for (let k = 0; k < (w * h) / 30; k++) E(g, x + rng() * w, y + rng() * h, 3, 2, rng() < 0.5 ? H.hedge[1] : H.hedge[2]); R(g, x, y + h - 3, w, 3, H.hedge[3]); };
    hedge(0, 0, PW, 16); hedge(0, PH - 14, PW, 14); hedge(0, 0, 14, PH); hedge(PW - 14, 0, 14, PH);
    // kitchen
    R(g, 36, 50, 136, 22, '#8a5a3a'); R(g, 36, 50, 136, 6, '#d8d0c0'); R(g, 36, 70, 136, 2, '#5a3a20');
    for (let x = 44; x < 168; x += 22) R(g, x, 58, 16, 11, '#6a4228');
    R(g, 80, 46, 30, 10, '#3a3a40'); for (let x = 82; x < 108; x += 4) R(g, x, 47, 2, 6, '#1a1a1e'); // grill
    R(g, 40, 46, 14, 8, '#7a4a20'); R(g, 40, 46, 14, 2, '#c9a14a'); // recipe box
    R(g, 130, 44, 6, 8, '#d8d8e0'); R(g, 140, 46, 10, 4, '#a0522d'); // pot & board
    E(g, 193, 52, 17, 14, '#a85a3a'); E(g, 193, 52, 17, 3, '#c87a5a'); E(g, 193, 58, 8, 6, '#2a1008'); R(g, 186, 30, 6, 12, '#7a4a3a'); // pizza oven
    R(g, 94, 104, 44, 14, '#fff'); for (let x = 94; x < 138; x += 6) for (let y = 104; y < 118; y += 6) if (((x + y) / 6) % 2 < 1) R(g, x, y, 3, 3, '#e04040'); // table
    R(g, 96, 118, 2, 6, '#6a4228'); R(g, 134, 118, 2, 6, '#6a4228');
    E(g, 110, 108, 4, 2, '#f0e0a0'); E(g, 124, 110, 3, 2, '#7ad050');
    R(g, 28, 22, 3, 30, '#5a3a20'); R(g, 252, 22, 3, 30, '#5a3a20');
    // armour stand + minigun leaning
    const w0 = WEAPONS[CH.weapons[0]]; if (w0.draw === 'gun') drawGun(g, 268, 96, -1.2, false, w0.gun);
    // fountain
    drawFountain(g, save.prestige || 0); // grows with every prestige, solid gold at 10
    // rose trellis + bench
    R(g, 562, 70, 4, 26, '#f0f0f0'); R(g, 654, 70, 4, 26, '#f0f0f0'); R(g, 562, 66, 96, 6, '#f0f0f0');
    for (let k = 0; k < 40; k++) E(g, 562 + rng() * 96, 64 + rng() * 10, 2, 2, rng() < 0.4 ? '#e0203a' : '#3a8a2a');
    R(g, 570, 84, 80, 10, '#a06a40'); R(g, 570, 84, 80, 3, '#c08a5a');
    // duck basket
    E(g, 646, 140, 8, 5, '#a0703a'); E(g, 646, 137, 7, 3, '#ffcc2a'); E(g, 650, 133, 3, 3, '#ffcc2a');
    // portal plaza: flagstones + one big arch per mode
    R(g, 52, 306, 636, 84, '#8a8070'); for (let y = 306; y < 390; y += 8) { R(g, 52, y, 636, 1, '#6a6050'); for (let x = 52 + ((y / 8) % 2) * 8; x < 688; x += 16) R(g, x, y, 1, 8, '#6a6050'); }
    for (const q of PORTALS) {
      const x = q.x, dk = '#2a1a1a';
      if (!this.built(q.id)) { ruin(g, x, q.stone, dk); continue; }
      R(g, x - 34, 316, 16, 56, q.stone); R(g, x + 18, 316, 16, 56, q.stone); R(g, x - 34, 300, 68, 18, q.stone);
      P(g, [x - 34, 300, x, 284, x + 34, 300], q.stone);
      for (let y = 320; y < 372; y += 6) { R(g, x - 34, y, 16, 1, dk); R(g, x + 18, y, 16, 1, dk); }
      R(g, x - 34, 300, 68, 1, '#ffffff33'); R(g, x - 36, 370, 72, 5, dk);
      E(g, x, 294, 6, 5, q.sw[2]);
    }
    // gauntlet chains
    // trophy shelf (garage)
    R(g, 160, 92, 46, 18, '#5a3a22'); R(g, 160, 92, 46, 2, '#8a5a32'); R(g, 160, 100, 46, 1, '#3a2414'); R(g, 160, 108, 46, 2, '#3a2414');
  }

  update(dt) {
    this.time += dt;
    const p = this.p;
    if (!this.busy) {
      p.x += input.mx * 82 * dt; p.y += input.my * 82 * dt;
      if (input.mx || input.my) { p.walk += dt * 9; if (Math.abs(input.mx) > 0.1) p.face = input.mx > 0 ? 1 : -1; }
      for (const b of this.blocks) {
        const nx = clamp(p.x, b.x, b.x + b.w), ny = clamp(p.y, b.y, b.y + b.h), dx = p.x - nx, dy = p.y - ny, d2 = dx * dx + dy * dy;
        if (d2 < p.r * p.r) { const d = Math.sqrt(d2) || 0.01; p.x += (dx / d) * (p.r - d); p.y += (dy / d) * (p.r - d); if (!d2) p.y = b.y + b.h + p.r; }
      }
      const fd = Math.hypot(p.x - FOUNT.x, (p.y - FOUNT.y) * 1.6);
      if (fd < FOUNT.r) { const a = Math.atan2((p.y - FOUNT.y) * 1.6, p.x - FOUNT.x); p.x = FOUNT.x + Math.cos(a) * FOUNT.r; p.y = FOUNT.y + (Math.sin(a) * FOUNT.r) / 1.6; }
      // interactions
      let near = null, nd = 1e9;
      for (const it of this.inter) {
        const portal = PORTALS.find((q) => q.id === it.id), d = Math.hypot(it.x - p.x, it.y - p.y);
        // a portal answers anywhere inside its coloured glow (the ellipse drawn in draw()), not just at its front step
        const inGlow = portal && ((p.x - portal.x) / 42) ** 2 + ((p.y - PY) / 46) ** 2 <= 1;
        if ((d < it.r || inGlow) && (inGlow ? 0 : d) < nd) { nd = inGlow ? 0 : d; near = it; }
      }
      this.near = near;
      UI.setPrompt(near ? `<b>${isTouch ? '✋' : 'E'}</b> ${PORTALS.some((q) => q.id === near.id) && !this.built(near.id) ? this.ruinLabel(near.id) : near.label()}` : null);
      if (consume('act') && near) this.interact(near.id);
    }
    const k = 1 - Math.exp(-dt * 6);
    this.cam.x = lerp(this.cam.x, p.x, k); this.cam.y = lerp(this.cam.y, p.y - 10, k);
    for (const f of this.flies) {
      f.a += rand(-3, 3) * dt; f.x += Math.cos(f.a) * 18 * dt; f.y += Math.sin(f.a) * 12 * dt;
      if (f.x < 30 || f.x > PW - 30 || f.y < 30 || f.y > PH - 30) f.a += Math.PI;
    }
    if (Math.random() < dt * 8) this.fx.push({ x: 95 + rand(-8, 8), y: 44, vx: rand(-4, 4), vy: -16, t: 0, max: 1.6, c: 'smoke' });
    const chim = { garden: [406, 26], swamp: [391, 26] }[CH.hub.style];
    if (chim && Math.random() < dt * 5) this.fx.push({ x: chim[0] + rand(-2, 2), y: chim[1], vx: rand(-3, 5), vy: -14, t: 0, max: 1.8, c: 'smoke' });
    for (const q of PORTALS) if (Math.random() < dt * 6 && this.built(q.id) && !(this.rise && this.rise.q === q)) { const a = rand(TAU), d = rand(30, 46), tw = q.rev ? -0.6 : 0; this.fx.push({ x: q.x + Math.cos(a) * d, y: PY + Math.sin(a) * d, vx: -Math.cos(a + tw) * 40, vy: -Math.sin(a + tw) * 40, t: 0, max: 0.8, c: 'suck', col: q.sw[2] }); }
    if (this.rise) { // a portal being rebuilt: dust while the stones fly up, then it lights
      const r = this.rise; r.t += dt;
      if (Math.random() < dt * 30) this.fx.push({ x: r.q.x + rand(-36, 36), y: 368 + rand(-3, 3), vx: rand(-20, 20), vy: rand(-26, -8), t: 0, max: 0.9, c: 'smoke' });
      if (r.t >= 1.5) {
        this.rise = null; this.bake(); sfx.level();
        for (let k = 0; k < 40; k++) { const a = rand(TAU); this.fx.push({ x: r.q.x, y: PY, vx: Math.cos(a) * rand(30, 90), vy: Math.sin(a) * rand(30, 90), t: 0, max: 0.8, c: 'suck', col: r.q.sw[k % 6] }); }
        UI.banner('🧱 PORTAL REBUILT', `${CH.modes[r.q.id] || r.q.label} is open`, 2400, 'win');
      }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.grav) f.vy += f.grav * dt; if (f.t > f.max) this.fx.splice(i, 1); }
  }

  async interact(id) {
    this.busy = true; UI.setPrompt(null);
    const run = this.o.run;
    try {
      if (id === 'princess') {
        if (save.ducksHeld > 0) {
          const n = save.ducksHeld, before = unlockedFlowers(save.ducksDelivered).length;
          save.ducksDelivered += n; save.ducksHeld = 0; persist();
          this.bake(); sfx.quack(); setTimeout(() => sfx.grow(), 300);
          for (let i = 0; i < 40; i++) this.fx.push({ x: 626 + rand(-30, 30), y: 120 + rand(-10, 10), vx: rand(-30, 30), vy: rand(-60, -20), grav: 40, t: 0, max: 1.4, c: pick(['heart', 'spark']) });
          const fl = unlockedFlowers(save.ducksDelivered), nw = fl.slice(before);
          await UI.say('princess', `${n} golden duck${n > 1 ? 's' : ''}! Quack-tastic!` + (nw.length ? ` <br><b>New flower${nw.length > 1 ? 's' : ''}: ${nw.map((f) => f.n).join(', ')}!</b>` : '') + '');
          if (await flowerBook() === 'replant') await this.replant();
        } else {
          await UI.say('princess', pick([
            'Bring me golden ducks and I\'ll plant flowers!',
            'Mama says you only take your armor off here. I think the flowers make you less grumpy.',
            `We have ${unlockedFlowers(save.ducksDelivered).length} kinds of flowers now! I want ALL of them.`,
            'Did you know dragons hoard ducks? Neither did I. That is terrible news.',
            'Every flower gives me a WISH. Grant it for dragon scales!',
          ]));
          if (await flowerBook() === 'replant') await this.replant();
        }
      } else if (id === 'queen') {
        const blessing = async () => { const c = await UI.chooseCard({ title: "The Queen's Blessing", cards: royalOffer({ owned: {}, brother: save.brother }, up('blessing') ? 4 : 3) }); run.blessing = c.id; UI.toast(`👑 Blessing: ${c.name}`); };
        await queenTalk({ run, blessing, built: (m) => this.built(m), broken: PORTALS.filter((q) => !this.built(q.id)).map((q) => [CH.modes[q.id] || q.label.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()), this.costText(q)]) });
      } else if (id === 'kitchen') {
        if (!run.meal) {
          if (!save.seenKitchen) { await UI.say('casual', 'Ingredients drop in Hell. Rarer stuff, better meals.'); save.seenKitchen = true; persist(); }
          const c = await kitchen();
          if (c) { run.meal = c.id; run.mealRar = recipeRar(RECIPES.find((r) => r.meal === c.id)); sfx.grow(); UI.toast(`${c.icon} Ate ${c.name}`); }
        } else await UI.say('casual', 'Already ate. Any more and the armour won\'t close.');
      } else if (id === 'recipe') {
        const code = await UI.codeEntry();
        if (code !== null) {
          const r = enterCode(code);
          if (r && r !== 'brother' && r !== 'off') { this.bake(); applyHeroSprites(CH); }
          if (!UI.codeResult(r)) await UI.say('casual', 'Nothing. Just a recipe for duck-shaped pancakes. …Saving that.');
        }
      } else if (id === 'armor') {
        if (!save.seenArmoury) { await UI.say('casual', 'Bring back dragon scales. The smith upgrades my armour.'); save.seenArmoury = true; persist(); }
        if (await armoury()) applyHeroSprites(CH);
      } else if (id === 'garage') {
        await garage();
      } else if (id === 'grimoire') {
        await grimoire(); this.pages = unread();
      } else if (id === 'deck') {
        await deckBuilder();
      } else if (id === 'trade') {
        await tradingPost();
      } else if (id === 'calendar') {
        await calendarMenu();
      } else if (id === 'merchant') {
        const h = HOLIDAYS[this.event], pr = progress(this.event), who = 'vendor_' + this.event;
        if (!pr.met) { pr.met = 1; persistMeta(); await UI.say(who, h.hi); } else await UI.say(who, pick(h.lines));
        if (await merchantMenu(this.event, UI.toast)) applyHeroSprites(CH);
      } else if (id === 'fountain') {
        if (await records() === 'prestige') { this.bake(); UI.banner(`⭐ PRESTIGE ${save.prestige}`, 'Foes are faster and tougher now. Good luck!', 3200, 'win'); const T = titleAt(save.prestige); setTimeout(() => { UI.toast(save.prestige >= 10 ? '🦆 The fountain is solid gold!' : '🦆 The fountain grew!'); if (T) UI.toast(`🎨 New title screen: ${T.name}`); }, 3300); }
      } else if (id === 'sedan') {
        sfx.honk(); await UI.say('casual', pick(carBrag(CH.id)));
      } else if (id === 'hero') {
        this.busy = false; this.o.onSwitch(); return;
      } else if (PORTALS.some((q) => q.id === id) || (this.event && HOLIDAYS[this.event].mode === id)) {
        let heat = 0;
        if (PORTALS.some((q) => q.id === id) && !this.built(id)) { await this.rebuild(id); return; }
        if (id === 'hell' && save.maxHeat > 0) {
          const v = await UI.message(`${UI.head('Hell Tier')}<p class="psub">Hotter = tougher, more 🐲</p>`,
            HEAT.slice(0, save.maxHeat + 1).map((h, i) => [`${h.name}<br><small>${h.desc}</small>`, String(i)]).reverse(), 'msg heat');
          heat = +v;
        }
        if (id === 'clash' && !(await warCamp())) return;
        const trees = heroTrees().map((k) => TREE_CARD(k, treeInfo(k)));
        const modeSub = this.event && HOLIDAYS[this.event].mode === id ? `${HOLIDAYS[this.event].icon} ${HOLIDAYS[this.event].sub}` : id === 'lanes' ? '🛡️ Push lanes · topple their hero' : id === 'endless' ? '♾️ Endless floors · boss every 5th' : id === 'clash' ? '🏰 Smash their core · guard yours' : id === 'arena' ? '⚔️ 4 duels · read the tells' : id === 'golden' ? '👹 One touch and you\'re out' : id === 'dragons' ? '🐉 Three dragons' : `🔥 Hell Run${heat ? ` · Tier ${heat}` : ''}`;
        const c = await UI.chooseCard({ title: 'Choose Your Path', sub: [modeSub, activeDeck() && `🃏 ${deckName()}`, run.blessing && '👑', run.meal && '🍽️', save.brother && '🤜🤛'].filter(Boolean).join('  '), cards: trees });
        const wc = weaponCards(save), ult = { alts: heroAltUlts().map((u) => ({ id: u, icon: ALT_ULTS[u].icon, name: ALT_ULTS[u].name, open: altUltOpen(save, u), lock: ALT_ULTS[u].unlock.desc })), pick: altUltOpen(save, save.ultAlt) ? save.ultAlt : '' };
        const wpn = wc.length > 1 || ult.alts.some((u) => u.open) ? await UI.chooseWeapon(wc, save.lastWeapon, ult) : wc[0].id;
        save.lastWeapon = wpn; save.ultAlt = ult.pick; persist();
        this.busy = false; sfx.portal();
        this.o.onPortal(c.id, id, heat, wpn);
        return;
      }
    } finally { if (this.busy) this.busy = false; }
  }

  // Evening in the garden: a soft violet dusk, warmed by lamps, windows, the grill and every open portal
  lights(ctx, W, H, cx, cy) {
    if (!FX.q) return; const t = this.time, p = this.p, L = (x, y, r, c, a) => light.add(x, y, r, c, a);
    light.begin(this.white ? '#5d6a9e' : '#7d779f', W, H, cx, cy); const XM = this.event === 'christmas';
    L(p.x, p.y - 10, 130, '#ffe8c8', 0.34); L(95, 44, 74 + Math.sin(t * 9) * 3, '#ff9a4a', 0.75); L(142, 60, 130, '#ffd890', 0.5); L(370, 80, 110, '#ffd890', 0.6); L(607, 110, 100, '#ffd0e0', 0.5);
    L(FOUNT.x, FOUNT.y - 6, 100, '#a8e0ff', 0.6 + Math.sin(t * 2) * 0.06);
    LAMPS.forEach(([x, y], i) => L(x, y - 24, 88 + Math.sin(t * 7 + x) * 2, lampCol(XM, i), this.white ? 0.5 : 0.62)); if (XM) L(TREE.x, TREE.y - 34, 110, '#ffe0a0', 0.5);
    for (const [q, c] of [[TP, '#ffd890'], [GR, '#c8a0ff'], [DK, '#ffb0a0'], [CART, '#ffd890']]) L(q.x, q.y - 14, 66, c, 0.6);
    if (this.event) L(GATE.x, GATE.y - 26, 84, '#d8f0ff', 0.7);
    for (const q of PORTALS) if (this.built(q.id) && !(this.rise && this.rise.q === q)) { L(q.x, PY, 105 + Math.sin(t * 3 + q.x) * 6, q.sw[1], 0.6); L(q.x, PY + 26, 60, q.sw[2], 0.45); } else L(q.x, PY, 60, '#c8b8d8', 0.35);
    light.end(ctx);
    ctx.globalCompositeOperation = 'lighter';
    LAMPS.forEach(([x, y], i) => drawGlow(ctx, x - cx, y - 25 - cy, 18, lampCol(XM, i), 0.5));
    if (FX.q > 1) for (let i = 0; i < 24; i++) { const k = Math.sin(t * 1.8 + i * 1.7); if (k <= 0) continue; const x = ((i * 97) % PW) + Math.sin(t * 0.7 + i) * 18 - cx, y = ((i * 61) % PH) + Math.cos(t * 0.9 + i * 2) * 11 - cy; drawGlow(ctx, x, y, 7, '#e8ff8a', k * 0.5); ctx.globalAlpha = k; ctx.fillStyle = '#ffffd0'; ctx.fillRect(x | 0, y | 0, 1, 1); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  draw(ctx, W, H) {
    const cx = Math.round(clamp(this.cam.x - W / 2, 0, Math.max(0, PW - W))), castle = CH.hub.style === 'castle', cy = Math.round(clamp(this.cam.y - H / 2, castle ? -CASTLE_UP : 0, Math.max(0, PH - H)));
    ctx.fillStyle = castle ? '#22304e' : '#24561c'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(this.canvas, -cx, -cy);
    ctx.save(); ctx.translate(-cx, -cy);
    const t = this.time;
    if (castle) { for (let i = 0; i < 40; i++) R(ctx, (i * 97) % PW, -CASTLE_UP + ((i * 31) % 40), 1, 1, i % 3 ? '#8a9ac8' : '#ffffff'); for (let x = 0; x < PW; x += 46) E(ctx, x + 20, 2, 34, 9 + (x % 5) * 2, '#3a5a4a'); for (let x = 0; x < PW; x += 46) E(ctx, x + 18, -2 - (x % 5), 24, 5, '#e8eef8'); drawCastle(ctx, t); }
    // fountain sparkle
    { const pr = Math.min(10, save.prestige || 0), sc = 1 + pr * 0.04, gold = pr >= 10, top = FOUNT.y - 20 - (pr >= 3 ? 12 : 0) - (pr >= 6 ? 10 : 0);
      for (let i = 0; i < 6 + pr; i++) { const a = t * 1.5 + i; ctx.fillStyle = gold && i % 2 ? '#fff0a0' : '#fff'; ctx.fillRect(FOUNT.x + Math.cos(a) * 18 * sc, FOUNT.y + 2 + Math.sin(a * 1.3) * 7 * sc, 1, 1); }
      ctx.fillStyle = gold ? '#ffe07a' : '#bfe8ff'; for (const sd of pr >= 3 ? [1, -1] : [1]) for (let i = 0; i < 3; i++) { const k = (t * 1.2 + i / 3) % 1; ctx.fillRect(FOUNT.x + sd * (10 + k * 7 * sc), top + 2 + k * k * (24 + (FOUNT.y - 20 - top)), 1, 2); }
      if (gold) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,210,80,${0.1 + Math.sin(t * 2) * 0.04})`; ctx.beginPath(); ctx.ellipse(FOUNT.x, FOUNT.y, 58, 34, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; } }
    // grill flame
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffcf4a' : '#ff6a1a'; ctx.fillRect(84 + i * 6, 44 - Math.abs(Math.sin(t * 9 + i)) * 3, 2, 2); }
    // string lights
    for (let i = 0; i <= 14; i++) { const x = 30 + i * 15.6, y = 24 + Math.sin((i / 14) * Math.PI) * 10; ctx.fillStyle = ['#ff6a6a', '#ffd23a', '#7ad0ff', '#9aff7a'][i % 4]; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + i); ctx.fillRect(x, y, 2, 2); }
    ctx.globalAlpha = 1;
    // portal swirls (big, glowing, sucking in sparks)
    for (const q of PORTALS) {
      const open = this.built(q.id) && !(this.rise && this.rise.q === q), x = q.x;
      if (!open) { this.drawRuinTag(ctx, q); continue; }
      if (open) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q.sw[1] + '30'; ctx.beginPath(); ctx.ellipse(x, PY, 34 + Math.sin(t * 3) * 3, 40, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, PY - 2, 18, 30, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = open ? q.sw[0] : '#1a1a22'; ctx.fillRect(x - 20, PY - 34, 40, 66);
      const spin = q.rev ? -1 : 1; // the arena portal swirls the other way
      if (open) for (let i = 0; i < 6; i++) { const a = spin * t * (2.4 + i * 0.4) + i; ctx.strokeStyle = q.sw[i]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, PY - 2, 4 + i * 4.5, a, a + 3.8); ctx.stroke(); }
      ctx.restore();
      const lb = (CH.modes[q.id] || q.label).toUpperCase();
      ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; itext(ctx, lb, x + 1, 281); ctx.fillStyle = open ? q.sw[2] : '#9a9aa8'; itext(ctx, lb, x, 280);
    }
    if (this.rise) { // stones flying from the rubble back into the arch
      const r = this.rise, x = r.q.x;
      for (let k = 0; k < 18; k++) {
        const e = clamp((r.t - k * 0.05) / 0.7, 0, 1), ee = 1 - (1 - e) ** 3;
        const sx = x + Math.sin(k * 7.3) * 34, sy = 368, tx = k < 7 ? x - 26 : k < 14 ? x + 26 : x - 24 + (k - 14) * 16, ty = k < 7 ? 366 - k * 8 : k < 14 ? 366 - (k - 7) * 8 : 300;
        const px = sx + (tx - sx) * ee, py = sy + (ty - sy) * ee - Math.sin(ee * Math.PI) * 22;
        ctx.fillStyle = r.q.stone; ctx.fillRect(px - 5, py - 3, 10, 6); ctx.fillStyle = '#ffffff33'; ctx.fillRect(px - 5, py - 3, 10, 1);
      }
    }
    // trophy shelf contents + parked sedan
    let si = 0;
    for (const r of RELICS) { if (!save.relics[r.id] || r.id === 'sedan') continue; const col = si % 7, row = (si / 7) | 0; if (row < 2) drawRelic(ctx, r.id, 165 + col * 6.2, 99 + row * 8, 0.45); si++; }
    if (save.relics.sedan) drawSedan(ctx, 471, 200, -1);
    // hub currency readout (after the actors, so the evening light never dims it)
    // actors (y-sorted)
    const p = this.p;
    const actors = [
      { y: 96, d: () => spr(ctx, 'armorstand', 253, 96) },
      { y: TP.y, d: () => drawStall(ctx, TP.x, TP.y, t) },
      { y: GR.y, d: () => drawLectern(ctx, GR.x, GR.y, t, this.pages) },
      { y: DK.y, d: () => drawCardTable(ctx, DK.x, DK.y, t) },
      ...(this.event ? [{ y: CART.y, d: () => drawCart(ctx, this.event, t) }, { y: VENDOR.y, d: () => drawVendor(ctx, this.event, t) }, { y: GATE.y - 4, d: () => drawGate(ctx, this.event, t) }] : [{ y: CART.y, d: () => drawBoard(ctx, t) }]),
      { y: 124, d: () => spr(ctx, 'queen', 588, 124 + Math.sin(t * 2) * 0.5) },
      { y: 128, d: () => spr(ctx, 'princess', 626, 128 - Math.abs(Math.sin(t * 3)) * 1.5, 0, true) },
      ...(S.princess2 ? [{ y: 134, d: () => spr(ctx, 'princess2', 646, 134 - Math.abs(Math.sin(t * 3 + 1)) * 1.5, 0, true) }] : []),
      { y: p.y, d: () => { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7, 3, 0, 0, TAU); ctx.fill(); spr(ctx, 'casual', p.x, p.y + 1, input.mx || input.my ? Math.floor(p.walk) % 2 : 0, p.face < 0); } },
    ];
    for (const [x, y] of LAMPS) actors.push({ y, d: () => drawLamp(ctx, x, y) });
    if (FX.q) { ctx.globalAlpha = 0.28; const s = S.casual, fr = s.f[input.mx || input.my ? Math.floor(p.walk) % 2 % s.f.length : 0][p.face < 0 ? 1 : 0]; castSprite(ctx, fr, s.w, s.h, p.x - cx, p.y - cy); castSprite(ctx, S.queen.f[0][0], S.queen.w, S.queen.h, 588 - cx, 124 - cy); castSprite(ctx, S.princess.f[0][1], S.princess.w, S.princess.h, 626 - cx, 128 - cy); ctx.setTransform(1, 0, 0, 1, -cx, -cy); ctx.globalAlpha = 1; }
    if (this.event === 'christmas') actors.push({ y: TREE.y, d: () => drawTree(ctx, t) });
    actors.sort((a, b) => a.y - b.y).forEach((a) => a.d());
    ctx.restore(); this.lights(ctx, W, H, cx, cy); ctx.save(); ctx.translate(-cx, -cy);
    // names stay bright over the evening light
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center';
    for (const q of PORTALS) if (this.built(q.id) && !(this.rise && this.rise.q === q)) { const lb = (CH.modes[q.id] || q.label).toUpperCase(); ctx.fillStyle = '#000'; itext(ctx, lb, q.x + 1, 281); ctx.fillStyle = q.sw[2]; itext(ctx, lb, q.x, 280); }
    // bouncing "!" over royals with something to give
    const bang = (x, y, c) => { const by = y + Math.sin(t * 5) * 2; ctx.fillStyle = '#000'; ctx.fillRect(x - 2, by - 1, 5, 9); ctx.fillStyle = c; ctx.fillRect(x - 1, by, 3, 5); ctx.fillRect(x - 1, by + 6, 3, 1); };
    if (save.ducksHeld) bang(626, 92, '#ffcc2a');
    if (!this.o.run.blessing) bang(588, 84, '#ff9ad0');
    if (!this.o.run.meal) bang(96, 26, '#7aff5a');
    if (this.event && (unclaimed(this.event) || !progress(this.event).met)) bang(VENDOR.x, VENDOR.y - 58, '#ff5a4a');
    if (heroUpgrades().some((u) => up(u.id) < u.max && save.scales >= u.cost(up(u.id)))) bang(253, 62, '#3affc0');
    // butterflies & bees
    for (const f of this.flies) {
      const flap = Math.sin(t * 20 + f.x) > 0;
      if (f.bee) { ctx.fillStyle = '#ffd23a'; ctx.fillRect(f.x, f.y, 3, 2); ctx.fillStyle = '#222'; ctx.fillRect(f.x + 1, f.y, 1, 2); ctx.fillStyle = '#fff'; if (flap) ctx.fillRect(f.x + 1, f.y - 1, 1, 1); }
      else { ctx.fillStyle = f.c; ctx.fillRect(f.x - (flap ? 2 : 1), f.y, flap ? 2 : 1, 2); ctx.fillRect(f.x + 1, f.y, flap ? 2 : 1, 2); }
    }
    if (this.snow) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 80; i++) { const sx = (i * 97.3 + Math.sin(t + i) * 10) % PW, sy = (i * 53.1 + t * (12 + (i % 5) * 4)) % PH; ctx.fillRect(sx, sy, i % 3 ? 1 : 2, i % 3 ? 1 : 2); } }
    if (this.event && this.event !== 'christmas') drawEventFx(ctx, HOLIDAYS[this.event].fx, PW, PH, t); // the event's own weather
    for (const f of this.fx) {
      const k = f.t / f.max;
      if (f.c === 'smoke') { ctx.globalAlpha = 0.35 * (1 - k); ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.arc(f.x, f.y, 2 + k * 5, 0, TAU); ctx.fill(); }
      else if (f.c === 'ember') { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff8a2a'; ctx.fillRect(f.x, f.y, 1, 1); }
      else if (f.c === 'suck') { ctx.globalAlpha = 1 - k; ctx.fillStyle = f.col; ctx.fillRect(f.x, f.y, 2, 2); }
      else if (f.c === 'heart') { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ff5a8a'; ctx.fillRect(f.x - 1, f.y, 3, 2); ctx.fillRect(f.x, f.y + 2, 1, 1); }
      else { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffe14a'; ctx.fillRect(f.x, f.y, 2, 2); }
    }
    ctx.globalAlpha = 1;
    ctx.restore(); light.bloom(ctx, W, H, this.white ? 0.1 : 0.24);
    const wd = CH.words, ro = `${wd.currency.icon} ${save.scales}   ${wd.collect.icon} ${save.ducksHeld}`;
    ctx.font = 'bold 10px Rubik, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#000a'; ctx.fillRect(6, 6, ctx.measureText(ro).width + 10, 16);
    ctx.fillStyle = '#fff'; itext(ctx, ro, 10, 18);
  }
}
