// Hero enemies and bosses, hand-drawn in the same chunky pixel style as the demons in sprites.js.
// FOES[name] = [w, h, draw(g, frame)]. Two frames each (walk / flap / squash). Sprites face right; the game flips them.
// characters.js points at these with foes: { imp: { art: 'bogling' } } and bosses: { scorch: { art: 'bogmaw' } }.
import { TAU } from './util.js';
import { PARTY_FOES } from './partyart.js';

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const E = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
const P = (g, pts, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
const L = (g, x0, y0, x1, y1, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const K = '#140404';
const wings = (g, f, c, c2, l = 8, r = 12, w = 20) => { // little flapping wings for fliers
  if (!f) { P(g, [l, 7, 2, 0, 4, 9], c); P(g, [r, 7, w - 2, 0, w - 4, 9], c); }
  else { P(g, [l, 8, 1, 13, 5, 6], c2); P(g, [r, 8, w - 1, 13, w - 5, 6], c2); }
};

// ───────── Twobeard: swamp ─────────
function bogling(g, f) { // 14x16 little swamp goblin with a lily-pad hat and reed spear
  const a = f ? 1 : 0;
  R(g, 4, 13, 2, 3 - a, '#2a5a1a'); R(g, 8, 13, 2, 2 + a, '#2a5a1a');
  E(g, 7, 10.5, 4, 3.5, '#4a9a2a'); E(g, 7, 11.5, 2.5, 2, '#8ac85a');
  P(g, [3, 6, 0, 3, 4, 5], '#4a9a2a'); P(g, [11, 6, 14, 3, 10, 5], '#4a9a2a');
  E(g, 7, 6.5, 4.5, 3.5, '#5ab03a'); R(g, 4, 5, 6, 1, '#7ad04a');
  E(g, 7, 3, 4.5, 1.5, '#2a8a3a'); R(g, 6, 3, 1, 1, '#1a5a1a'); R(g, 8, 1, 1, 1, '#ff8ac0');
  R(g, 4, 6, 2, 2, '#ffe23a'); R(g, 8, 6, 2, 2, '#ffe23a'); R(g, 5, 7, 1, 1, K); R(g, 9, 7, 1, 1, K);
  R(g, 5, 9, 4, 1, '#1a3a0a'); R(g, 5, 9, 1, 1, '#fff'); R(g, 8, 9, 1, 1, '#fff');
  R(g, 12, 4 + a, 1, 11, '#8a6a3a'); P(g, [11, 5 + a, 14, 5 + a, 12.5, 1 + a], '#c8d0c0');
}
function gator(g, f) { // 22x12 swamp gator, jaw snaps open on frame 1
  const o = f ? 2 : 0;
  P(g, [0, 7, 7, 5, 7, 10], '#2a6a2a');
  E(g, 10, 8, 6, 3, '#3a8a3a'); E(g, 10, 9.5, 5, 1.2, '#b8d080');
  for (let i = 0; i < 4; i++) R(g, 5 + i * 3, 4, 2, 1, '#2a5a2a');
  R(g, 5, 10, 2, 2, '#2a5a2a'); R(g, 12, 10, 2, 2, '#2a5a2a');
  P(g, [13, 5, 22, 6 - o, 22, 8 - o, 13, 8], '#3a8a3a'); P(g, [13, 8, 22, 8 + o * 0.5, 22, 10, 13, 10], '#2a7a2a');
  for (let x = 15; x < 22; x += 2) { R(g, x, 8 - o, 1, 1, '#fff'); if (o) R(g, x + 1, 9, 1, 1, '#fff'); }
  if (o) R(g, 14, 8 - o + 1, 8, o, '#8a1a2a');
  E(g, 15, 4.5, 2, 1.8, '#3a8a3a'); R(g, 15, 4, 2, 1, '#ffe23a'); R(g, 16, 4, 1, 1, K); R(g, 21, 6 - o, 1, 1, K);
}
function skeeter(g, f) { // 16x12 swamp mosquito with a long needle nose
  if (!f) { E(g, 5, 2.5, 4, 2, '#c8e8ff'); E(g, 9, 2, 3.5, 2, '#e0f4ff'); } else { E(g, 4, 9.5, 4, 1.5, '#a8d0f0'); E(g, 8, 10, 3.5, 1.5, '#c8e8ff'); }
  for (const x of [5, 7, 9]) R(g, x, 7, 1, 4, '#3a3a44');
  E(g, 3.5, 6, 3.5, 2, '#8a4a2a'); R(g, 2, 5, 1, 2, '#f0c060'); R(g, 4, 5, 1, 2, '#f0c060');
  E(g, 8, 5.5, 2.5, 2.2, '#5a5a6a'); E(g, 11, 5, 2, 2, '#4a4a5a');
  R(g, 11, 4, 1, 1, '#ff3a3a'); R(g, 12, 6, 3, 1, '#2a2a30'); R(g, 15, 7, 1, 1, '#2a2a30');
}
function ogre(g, f) { // 16x20 swamp ogre with a club
  const a = f ? 1 : 0;
  R(g, 4, 15, 3, 5 - a, '#3a6a2a'); R(g, 9, 15, 3, 4 + a, '#3a6a2a'); R(g, 3, 19 - a, 4, 1, '#3a2a1a'); R(g, 9, 18 + a, 4, 2, '#3a2a1a');
  E(g, 8, 12, 5.5, 4.5, '#6aa04a'); R(g, 3, 14, 11, 2, '#7a5030'); R(g, 3, 14, 11, 1, '#9a6a40'); R(g, 7, 9, 2, 5, '#7a5030');
  E(g, 2.5, 11, 2, 3, '#5a9040');
  E(g, 8, 6, 5, 4.5, '#7ab05a'); E(g, 8, 8.5, 3.5, 1.5, '#5a9040');
  R(g, 4, 4, 8, 1, '#3a6a2a'); R(g, 5, 5, 2, 2, '#ffe23a'); R(g, 9, 5, 2, 2, '#ffe23a'); R(g, 6, 6, 1, 1, K); R(g, 10, 6, 1, 1, K);
  R(g, 6, 8, 1, 2, '#f0e8c0'); R(g, 10, 8, 1, 2, '#f0e8c0'); R(g, 7, 9, 3, 1, '#2a3a1a'); R(g, 7, 1, 2, 2, '#3a2a1a');
  R(g, 13, 7 + a, 2, 9, '#6a4a2a'); E(g, 14, 5 + a, 2.5, 3, '#8a6a3a'); R(g, 13, 4 + a, 1, 1, '#5a3a1a'); R(g, 15, 6 + a, 1, 1, '#5a3a1a');
}
function bigogre(g, f) { // 32x32 big ogre with a log club and moss on his head
  const a = f ? 1 : 0;
  R(g, 9, 26, 6, 6 - a, '#3a6a2a'); R(g, 18, 26, 6, 5 + a, '#3a6a2a'); R(g, 8, 30 - a, 8, 2, '#3a2a1a'); R(g, 17, 30 + a, 8, 2, '#3a2a1a');
  E(g, 5, 18, 4, 6, '#5a9040'); E(g, 27, 17, 4, 6, '#5a9040'); E(g, 5, 23, 3, 2.5, '#6aa04a');
  E(g, 16, 19, 11, 9, '#6aa04a'); E(g, 16, 22, 7, 5, '#b8d080'); R(g, 13, 20, 1, 1, '#8aa060');
  R(g, 6, 25, 20, 3, '#7a5030'); R(g, 6, 25, 20, 1, '#9a6a40'); R(g, 14, 25, 4, 3, '#c9a14a');
  E(g, 6, 8, 2.5, 2, '#7ab05a'); E(g, 26, 8, 2.5, 2, '#7ab05a');
  E(g, 16, 9, 7, 6.5, '#7ab05a'); E(g, 16, 13, 5.5, 2.5, '#5a9040');
  R(g, 11, 6, 10, 2, '#3a6a2a'); R(g, 12, 8, 3, 2, '#ffe23a'); R(g, 17, 8, 3, 2, '#ffe23a'); R(g, 13, 9, 1, 1, K); R(g, 18, 9, 1, 1, K);
  R(g, 13, 11, 1, 3, '#f0e8c0'); R(g, 18, 11, 1, 3, '#f0e8c0'); R(g, 14, 13, 4, 1, '#2a3a1a'); R(g, 15, 10, 2, 1, '#4a8a3a');
  E(g, 13, 3, 4, 1.5, '#2a8a2a'); R(g, 11, 3, 1, 3, '#2a8a2a'); R(g, 17, 2, 1, 1, '#ff8ac0');
  R(g, 27, 9 + a, 3, 17, '#6a4a2a'); E(g, 28.5, 6 + a, 3.5, 5, '#8a6a3a'); E(g, 28.5, 5 + a, 1.5, 2, '#b8945a'); R(g, 26, 4 + a, 2, 2, '#2a8a2a');
}
function bogdrake(g, f) { // 22x17 frog-faced swamp whelp
  if (!f) { P(g, [9, 8, 2, 0, 5, 9], '#3a9a5a'); P(g, [13, 8, 20, 0, 17, 9], '#3a9a5a'); L(g, 9, 8, 3, 2, '#1a5a2a'); L(g, 13, 8, 19, 2, '#1a5a2a'); }
  else { P(g, [9, 9, 1, 14, 6, 7], '#2a7a4a'); P(g, [13, 9, 21, 14, 16, 7], '#2a7a4a'); }
  P(g, [8, 11, 1, 16, 7, 13], '#2a6a3a');
  E(g, 11, 11, 5, 4, '#3a8a3a'); E(g, 11, 12, 3, 2, '#c8d870');
  E(g, 11, 6.5, 4, 3, '#4aa04a'); E(g, 8.5, 4, 1.8, 1.8, '#4aa04a'); E(g, 13.5, 4, 1.8, 1.8, '#4aa04a');
  R(g, 8, 3, 2, 2, '#ffe23a'); R(g, 13, 3, 2, 2, '#ffe23a'); R(g, 9, 4, 1, 1, K); R(g, 14, 4, 1, 1, K);
  R(g, 8, 8, 6, 1, '#1a3a1a'); R(g, 10, 9, 2, 1, '#ff6a8a');
}
// Scorchmaw's shape with a new palette and per-boss props drawn over it (Twobeard's bosses stay dragons).
const dragonPal = (pal, extra) => (g, f) => {
  const tipY = f === 0 ? 2 : 22, midY = f === 0 ? 20 : 34, { wc, wb, bc, bd, belly, stripe, head, head2, horn, eye } = pal;
  P(g, [50, 34, 26, tipY + 6, 3, tipY, 10, midY + 14, 20, midY + 10, 26, midY + 22, 36, midY + 18, 44, 50], wc);
  P(g, [62, 34, 86, tipY + 6, 109, tipY, 102, midY + 14, 92, midY + 10, 86, midY + 22, 76, midY + 18, 68, 50], wc);
  L(g, 50, 34, 3, tipY, wb, 2); L(g, 50, 34, 20, midY + 10, wb, 2); L(g, 50, 34, 36, midY + 18, wb, 2);
  L(g, 62, 34, 109, tipY, wb, 2); L(g, 62, 34, 92, midY + 10, wb, 2); L(g, 62, 34, 76, midY + 18, wb, 2);
  P(g, [50, 60, 62, 60, 72, 72, 86, 78, 76, 82, 60, 72], bd); P(g, [82, 74, 94, 72, 88, 84], belly);
  E(g, 44, 66, 5, 6, bd); E(g, 68, 66, 5, 6, bd); R(g, 40, 71, 8, 2, '#e8e2d0'); R(g, 64, 71, 8, 2, '#e8e2d0');
  E(g, 56, 50, 15, 18, bc); E(g, 56, 54, 8, 13, belly);
  for (let i = 0; i < 5; i++) R(g, 50, 46 + i * 4, 12, 1, stripe);
  E(g, 56, 32, 7, 9, bc);
  P(g, [47, 15, 39, 1, 51, 11], horn); P(g, [65, 15, 73, 1, 61, 11], horn);
  E(g, 56, 21, 11, 9, head); E(g, 56, 27, 7, 5, head2);
  R(g, 48, 15, 5, 1, bd); R(g, 59, 15, 5, 1, bd);
  R(g, 49, 17, 4, 2, eye); R(g, 59, 17, 4, 2, eye); R(g, 51, 17, 1, 2, '#000'); R(g, 61, 17, 1, 2, '#000');
  R(g, 53, 27, 1, 1, '#0a1a0a'); R(g, 58, 27, 1, 1, '#0a1a0a');
  R(g, 51, 30, 10, 2, '#1a0a0a'); R(g, 51, 29, 1, 2, '#fff'); R(g, 60, 29, 1, 2, '#fff');
  extra(g, f);
};
const bogmaw = dragonPal({ wc: '#1f5a2a', wb: '#0e3016', bc: '#3a9a3a', bd: '#1f5a24', belly: '#c8d870', stripe: '#8aa04a', head: '#46a840', head2: '#5ab84a', horn: '#d8d0a0', eye: '#ffe23a' }, (g) => {
  P(g, [56, 31, 68, 27, 72, 31, 68, 35], '#5ab0e0'); P(g, [70, 31, 76, 27, 76, 35], '#3a8ac0'); R(g, 66, 30, 1, 1, K); R(g, 60, 30, 6, 1, '#c8e8ff');
  for (const [x, y] of [[44, 40], [66, 44], [50, 62], [58, 18]]) { R(g, x, y, 4, 1, '#2a7a2a'); R(g, x + 1, y + 1, 1, 3, '#2a7a2a'); }
});
const mudjaw = dragonPal({ wc: '#4a3018', wb: '#2a1a08', bc: '#8a6034', bd: '#5a3a1a', belly: '#d8b878', stripe: '#a07a40', head: '#9a6a3a', head2: '#a87a48', horn: '#e8e2d0', eye: '#ff8a2a' }, (g) => {
  for (let i = 0; i < 5; i++) P(g, [46 + i * 5, 7, 48 + i * 5, 1, 50 + i * 5, 7], i % 2 ? '#ffcf3a' : '#4aa04a');
  R(g, 46, 7, 22, 2, '#ffcf3a');
  for (const [x, y, h] of [[46, 58, 6], [62, 60, 8], [54, 66, 5], [70, 40, 6]]) { R(g, x, y, 2, h, '#4a2a10'); E(g, x + 1, y + h, 1.5, 1.5, '#4a2a10'); }
});
const emeraldWyrm = dragonPal({ wc: '#0e5a4a', wb: '#063028', bc: '#1aa880', bd: '#0e6a54', belly: '#a8f0d0', stripe: '#5ad0a8', head: '#22b890', head2: '#3ac8a0', horn: '#ffe08a', eye: '#ff5a8a' }, (g) => {
  R(g, 48, 68, 16, 12, '#e8303a'); R(g, 48, 68, 16, 3, '#ff6a6a'); R(g, 50, 72, 12, 5, '#3a6ad0'); R(g, 53, 73, 6, 3, '#ffcf3a'); R(g, 49, 69, 1, 10, '#ffffff');
  for (const [x, y] of [[44, 44], [66, 50], [56, 40]]) { P(g, [x, y + 2, x + 2, y, x + 4, y + 2, x + 2, y + 4], '#c0fff0'); }
});

// ───────── Wheresscuba: warzone ─────────
function bot(g, f) { // 14x16 little AI bot with a scanning visor
  const a = f ? 1 : 0;
  R(g, 3, 13, 3, 3 - a, '#3a3a44'); R(g, 8, 13, 3, 2 + a, '#3a3a44');
  R(g, 2, 7, 10, 6, '#8a909c'); R(g, 2, 7, 10, 1, '#c0c6d0'); R(g, 2, 12, 10, 1, '#5a606c');
  R(g, 4, 9, 5, 2, '#2a2a34'); R(g, 5, 9, 1, 1, '#3ae07a'); R(g, 7, 10, 1, 1, '#ff3a3a');
  R(g, 3, 1, 8, 6, '#a0a6b2'); R(g, 3, 1, 8, 1, '#d8dee8'); R(g, 4, 3, 6, 2, '#141418'); R(g, 4 + a * 4, 3, 2, 2, '#ff3a3a');
  R(g, 7, 0, 1, 1, '#ff3a3a');
  R(g, 0, 8, 2, 4, '#6a707c'); R(g, 12, 8, 2, 2, '#5a606c'); R(g, 12, 10, 2, 1, '#ffcf3a');
}
function laundry(g, f) { // 18x13 a walking laundry pile, eyes peeking out
  const s = f ? 1 : 0;
  E(g, 9, 9.5 + s * 0.5, 8 + s, 3.5 - s * 0.5, '#4a6ac0'); R(g, 3, 10, 4, 1, '#2a4a9a');
  E(g, 5.5, 7.5 + s, 4, 3, '#e84a5a'); E(g, 12.5, 7 + s, 4, 3, '#f0e8d0'); E(g, 9, 4.5 + s, 4, 2.5, '#3ab08a');
  R(g, 6, 4 + s, 6, 1, '#f0f0f0');
  R(g, 14, 9, 3, 3, '#f0e8d0'); R(g, 14, 9, 3, 1, '#e84a5a'); R(g, 16, 11, 2, 2, '#f0e8d0');
  R(g, 5, 6 + s, 3, 3, '#fff'); R(g, 10, 6 + s, 3, 3, '#fff'); R(g, 6 + s, 7 + s, 1, 1, K); R(g, 11 + s, 7 + s, 1, 1, K);
  R(g, 2, 1, 1, 2, '#9ad04a'); R(g, 3, 0, 1, 1, '#9ad04a'); R(g, 15, 1, 1, 2, '#9ad04a');
}
function drone(g, f) { // 18x10 quadcopter with a red camera eye
  R(g, 2, 3, 14, 1, '#3a3a44');
  for (const x of [1, 13]) { R(g, x, 2, 4, 2, '#5a606c'); if (f) R(g, x - 1, 0, 6, 1, '#d8dee8'); else R(g, x + 1, 0, 2, 1, '#d8dee8'); R(g, x + 1, 1, 2, 1, '#2a2a30'); }
  E(g, 9, 5.5, 4, 2.5, '#2a2a30'); R(g, 6, 4, 6, 1, '#5a5a66');
  E(g, 9, 7, 1.6, 1.6, '#141418'); R(g, 9, 7, 1, 1, '#ff3a3a');
  R(g, 5, 8, 1, 2, '#3a3a44'); R(g, 12, 8, 1, 2, '#3a3a44'); R(g, 14, 5, 1, 1, f ? '#ff3a3a' : '#3ae07a');
}
function owner(g, f) { // 14x20 the team owner: suit, shades, a fan of cash
  const a = f ? 1 : 0;
  R(g, 4, 15, 2, 5 - a, '#1a1a24'); R(g, 8, 15, 2, 4 + a, '#1a1a24'); R(g, 3, 19 - a, 3, 1, '#5a3a20'); R(g, 8, 19 + a, 3, 1, '#5a3a20');
  R(g, 3, 8, 8, 7, '#2a3a7a'); R(g, 3, 8, 1, 7, '#1a2a5a'); R(g, 6, 8, 2, 4, '#f0f0f0'); R(g, 6, 9, 1, 4, '#1a6ad0');
  R(g, 1, 9, 2, 5, '#2a3a7a'); R(g, 1, 14, 2, 1, '#e8b88a');
  R(g, 11, 9, 2, 3, '#2a3a7a'); R(g, 12, 12, 1, 1, '#e8b88a');
  P(g, [11, 12, 14, 8, 14, 13], '#5ab05a'); R(g, 13, 10, 1, 1, '#2a7a2a');
  E(g, 7, 4.5, 3.5, 3.5, '#e8b88a'); R(g, 4, 1, 6, 2, '#c8c8d0'); R(g, 3, 2, 2, 2, '#c8c8d0');
  R(g, 4, 4, 3, 2, '#141418'); R(g, 8, 4, 3, 2, '#141418'); R(g, 7, 4, 1, 1, '#141418'); R(g, 5, 4, 1, 1, '#6a6a76'); R(g, 9, 4, 1, 1, '#6a6a76');
  R(g, 6, 7, 3, 1, '#a05a4a');
}
function mech(g, f) { // 32x32 battle mech with a shoulder cannon
  const a = f ? 1 : 0;
  R(g, 8, 22, 6, 7 - a, '#5a606c'); R(g, 18, 22, 6, 6 + a, '#5a606c'); R(g, 6, 29 - a, 9, 3, '#3a3a44'); R(g, 17, 28 + a, 9, 3, '#3a3a44');
  R(g, 9, 24, 4, 1, '#ffcf3a'); R(g, 19, 24, 4, 1, '#ffcf3a');
  R(g, 6, 10, 20, 13, '#8a909c'); R(g, 6, 10, 20, 2, '#c0c6d0'); R(g, 6, 21, 20, 2, '#5a606c');
  R(g, 12, 13, 8, 6, '#3a3a44'); E(g, 16, 16, 2.5, 2, '#3ae0ff'); R(g, 15, 15, 1, 1, '#fff');
  for (let i = 0; i < 4; i++) R(g, 7 + i * 5, 19, 2, 2, '#ffcf3a');
  R(g, 11, 3, 10, 7, '#a0a6b2'); R(g, 11, 3, 10, 1, '#d8dee8'); R(g, 12, 5, 8, 3, '#141418'); R(g, 13 + a * 3, 6, 3, 1, '#ff3a3a');
  R(g, 1, 11, 5, 9, '#6a707c'); R(g, 1, 11, 5, 1, '#9aa0ac'); R(g, 0, 20, 2, 3, '#3a3a44'); R(g, 4, 20, 2, 3, '#3a3a44');
  R(g, 26, 8, 6, 5, '#5a606c'); R(g, 26, 8, 6, 1, '#8a909c'); R(g, 26, 13, 4, 8, '#6a707c'); R(g, 30, 9, 2, 3, '#ff6a1a');
}
function sock(g, f) { // 20x16 a stinky flying sock
  wings(g, f, '#e8e8f0', '#c8c8d0');
  R(g, 7, 3, 6, 8, '#f0f0f0'); R(g, 7, 3, 6, 2, '#e84a5a'); R(g, 7, 6, 6, 1, '#3a7ad0');
  R(g, 7, 11, 8, 4, '#f0f0f0'); E(g, 15, 13, 2, 2, '#f0f0f0'); R(g, 13, 13, 3, 2, '#d8c890');
  R(g, 8, 8, 1, 1, K); R(g, 11, 8, 1, 1, K); R(g, 9, 9, 2, 1, '#a03a3a');
  R(g, 3, 10, 1, 2, '#9ad04a'); R(g, 4, 9, 1, 1, '#9ad04a'); R(g, 17, 11, 1, 2, '#9ad04a');
}
function heel(g, f) { // 20x16 a flying red high heel
  wings(g, f, '#ffd0d8', '#e8a8b8');
  P(g, [4, 6, 8, 6, 11, 10, 17, 10, 18, 13, 7, 13, 4, 10], '#e8303a');
  R(g, 4, 10, 2, 6, '#8a141a'); R(g, 7, 13, 11, 1, '#8a141a');
  R(g, 5, 7, 2, 1, '#ffb0b8'); R(g, 11, 11, 6, 1, '#ff7a8a');
  R(g, 9, 9, 1, 1, K); R(g, 12, 10, 1, 1, K); P(g, [8, 8, 10, 9, 8, 9], K);
}
function note(g, f) { // 18x16 a golden music note with wings
  wings(g, f, '#fff3c0', '#e8d890', 7, 11, 18);
  E(g, 7, 12.5, 3.5, 2.5, '#ffcf3a'); R(g, 9, 2, 2, 10, '#ffcf3a'); P(g, [11, 2, 15, 4, 15, 8, 11, 5], '#ffcf3a');
  R(g, 5, 11, 2, 1, '#fff3a0'); R(g, 9, 2, 1, 9, '#fff3a0');
  R(g, 6, 12, 1, 1, K); R(g, 8, 12, 1, 1, K);
}
function banecat(g, f) { // 26x22 Bane, the black cat who let everyone out
  const a = f ? 1 : 0;
  P(g, [2, 14, 0, 4 - a, 3, 2 - a, 5, 12], '#1a1a22');
  E(g, 12, 15, 9, 5, '#22222c'); E(g, 12, 13, 6, 2, '#3a3a48');
  R(g, 5, 18, 3, 4 - a, '#1a1a22'); R(g, 10, 18, 3, 3 + a, '#1a1a22'); R(g, 15, 18, 3, 4 - a, '#1a1a22'); R(g, 19, 18, 3, 3 + a, '#1a1a22');
  E(g, 20, 9, 6, 5.5, '#22222c'); P(g, [15, 6, 15, 0, 19, 4], '#22222c'); P(g, [25, 6, 25, 0, 21, 4], '#22222c'); R(g, 16, 2, 1, 2, '#ff8ab0'); R(g, 23, 2, 1, 2, '#ff8ab0');
  R(g, 17, 8, 3, 2, '#ffe23a'); R(g, 22, 8, 3, 2, '#ffe23a'); R(g, 18, 8, 1, 2, K); R(g, 23, 8, 1, 2, K);
  R(g, 20, 11, 1, 1, '#ff8ab0'); R(g, 19, 12, 3, 1, '#3a3a48');
  for (const y of [11, 13]) { R(g, 13, y, 3, 1, '#c8c8d0'); R(g, 25, y, 1, 1, '#c8c8d0'); }
}
function laundryMonster(g, f) { // 112x84 a mountain of laundry in a basket, sleeves for arms
  const u = f ? 7 : 0;
  P(g, [34, 40, 10, 24 - u, 4, 32 - u, 28, 52], '#e84a5a'); R(g, 2, 22 - u, 10, 12, '#f0e8d0'); R(g, 2, 22 - u, 10, 2, '#e84a5a');
  P(g, [78, 40, 102, 24 - u, 108, 32 - u, 84, 52], '#3a7ad0'); R(g, 100, 22 - u, 10, 12, '#f0e8d0'); R(g, 100, 22 - u, 10, 2, '#3a7ad0');
  P(g, [24, 58, 88, 58, 82, 84, 30, 84], '#c08a4a');
  for (let i = 0; i < 6; i++) R(g, 25 + i, 61 + i * 4, 62 - i * 2, 1, '#8a5a2a');
  for (let x = 30; x < 84; x += 6) R(g, x, 60, 2, 24, '#a87a3e');
  R(g, 22, 55, 68, 5, '#a0703a'); R(g, 22, 55, 68, 1, '#d8a868');
  E(g, 56, 44, 30, 16, '#4a6ac0'); R(g, 62, 48, 7, 6, '#3a5ab0'); R(g, 62, 48, 7, 1, '#ffcf3a');
  E(g, 38, 40, 14, 12, '#e84a5a'); R(g, 30, 34, 10, 2, '#ff8a8a');
  E(g, 74, 38, 14, 12, '#f0e8d0'); E(g, 76, 40, 5, 5, '#d8c890');
  E(g, 56, 26, 17, 12, '#3ab08a'); R(g, 42, 24, 28, 2, '#f0f0f0'); R(g, 42, 30, 28, 2, '#f0f0f0');
  E(g, 46, 16, 8, 6, '#ffcf3a'); E(g, 66, 15, 7, 6, '#c05ad0');
  R(g, 56, 2, 5, 12, '#f0f0f0'); R(g, 56, 2, 5, 2, '#e84a5a'); R(g, 56, 5, 5, 1, '#3a7ad0'); R(g, 56, 12, 9, 4, '#f0f0f0');
  E(g, 46, 34, 6, 6, '#fff'); E(g, 66, 34, 6, 6, '#fff'); E(g, 48, 35, 2.5, 2.5, K); E(g, 68, 35, 2.5, 2.5, K); R(g, 47, 33, 1, 1, '#fff'); R(g, 67, 33, 1, 1, '#fff');
  P(g, [39, 26, 52, 30, 52, 32, 39, 29], '#1a2a4a'); P(g, [73, 26, 60, 30, 60, 32, 73, 29], '#1a2a4a');
  E(g, 56, 47, 10, 3 + (f ? 3 : 0), '#3a0a14'); R(g, 49, 44, 3, 2, '#fff'); R(g, 60, 44, 3, 2, '#fff'); E(g, 56, 49 + (f ? 2 : 0), 4, 1.5, '#e8506a');
  for (const [x, y] of [[20, 10], [90, 8], [30, 4], [84, 16]]) { R(g, x, y, 2, 4, '#9ad04a'); R(g, x + 2, y - 2, 2, 3, '#9ad04a'); }
}
function tallLady(g, f) { // 80x124 the giant tall beautiful lady: gown, gloves, a fan
  const s = f ? 1 : 0;
  P(g, [31, 56, 49, 56, 62, 121, 18, 121], '#c8202f'); P(g, [34, 56, 40, 56, 34, 121, 25, 121], '#f04a5a'); P(g, [45, 60, 49, 56, 62, 121, 56, 121], '#9a1424');
  R(g, 18, 119, 44, 4, '#7a0e1a');
  for (const [x, y] of [[30, 70], [40, 84], [48, 100], [28, 104], [36, 112], [44, 74]]) { R(g, x, y, 1, 3, '#ffd0d8'); R(g, x - 1, y + 1, 3, 1, '#ffd0d8'); }
  R(g, 30, 55, 20, 4, '#ffcf3a'); R(g, 38, 55, 4, 4, '#fff3a0');
  P(g, [32, 36, 48, 36, 50, 56, 30, 56], '#c8202f'); P(g, [32, 36, 37, 36, 35, 56, 30, 56], '#f04a5a');
  P(g, [32, 38, 26, 50, 22, 64, 26, 65, 30, 52, 34, 42], '#f0e8f0'); E(g, 24, 66, 3, 3, '#f0c8a0');
  P(g, [48, 38, 58, 30 - s, 61, 33 - s, 51, 43], '#f0e8f0');
  P(g, [60, 31 - s, 52, 16 - s * 2, 62, 12 - s * 2, 72, 18 - s * 2], '#ff8ab0'); for (let i = 0; i < 4; i++) L(g, 60, 31 - s, 54 + i * 5, 15 - s * 2, '#c8406a');
  R(g, 37, 28, 6, 9, '#f0c8a0'); for (let x = 34; x < 46; x += 2) R(g, x, 36, 1, 1, '#f0f4ff');
  P(g, [29, 14, 25, 46 + s, 33, 50 + s, 33, 20], '#e8b040'); P(g, [51, 14, 55, 46 - s, 47, 50 - s, 47, 20], '#e8b040');
  E(g, 40, 20, 8, 10, '#f0c8a0');
  E(g, 40, 12, 11, 6, '#e8b040'); R(g, 30, 10, 20, 2, '#ffe08a'); E(g, 33, 15, 3, 4, '#e8b040'); E(g, 47, 15, 3, 4, '#e8b040');
  for (const y of [24, 32, 40]) { R(g, 27, y, 3, 1, '#ffe08a'); R(g, 51, y, 3, 1, '#ffe08a'); }
  P(g, [35, 6, 38, 2, 40, 5, 42, 2, 45, 6], '#e0f0ff'); R(g, 39, 4, 2, 2, '#ff5a8a');
  R(g, 35, 19, 3, 2, '#fff'); R(g, 42, 19, 3, 2, '#fff'); R(g, 36, 19, 2, 2, '#2a5aaa'); R(g, 43, 19, 2, 2, '#2a5aaa');
  R(g, 35, 18, 3, 1, K); R(g, 42, 18, 3, 1, K); R(g, 34, 23, 2, 1, '#ff9aa8'); R(g, 44, 23, 2, 1, '#ff9aa8'); R(g, 38, 26, 4, 1, '#c8202f'); R(g, 39, 25, 2, 1, '#e84a5a');
}

// ───────── Big people bosses (80x100 chibi giants) ─────────
// o: skin skinLo top topHi topLo pants shoes, hand, body(g,f), hair(g,f), face(g,f), ex(g,f)
const person = (o) => (g, f) => {
  const a = f ? 1 : 0;
  R(g, 28, 82, 10, 14 - a, o.pants); R(g, 42, 82, 10, 13 + a, o.pants);
  R(g, 25, 95 - a, 15, 4, o.shoes); R(g, 40, 95 + a, 15, 4, o.shoes); R(g, 26, 95 - a, 13, 1, '#ffffff33');
  if (o.back) o.back(g, f);
  E(g, 40, 68, 22, 17, o.top); E(g, 32, 60, 8, 5, o.topHi); R(g, 20, 79, 40, 4, o.topLo);
  if (o.body) o.body(g, f);
  E(g, 15, 66 + a, 6, 12, o.top); E(g, 65, 66 - a, 6, 12, o.top); E(g, 15, 79 + a, 5, 4.5, o.hand || o.skin); E(g, 65, 79 - a, 5, 4.5, o.hand || o.skin);
  E(g, 21, 36, 4, 5, o.ear || o.skin); E(g, 59, 36, 4, 5, o.ear || o.skin);
  E(g, 40, 34, 18, 17, o.skin); E(g, 40, 44, 13, 6, o.skinLo); E(g, 40, 41, 15, 8, o.skin);
  (o.face || angryFace)(g, f);
  if (o.hair) o.hair(g, f);
  if (o.ex) o.ex(g, f);
};
const angryFace = (g, f) => {
  P(g, [27, 28, 37, 32, 37, 35, 27, 31], '#2a1a10'); P(g, [53, 28, 43, 32, 43, 35, 53, 31], '#2a1a10');
  R(g, 30, 35, 6, 4, '#fff'); R(g, 44, 35, 6, 4, '#fff'); R(g, 33, 36, 2, 3, K); R(g, 45, 36, 2, 3, K);
  R(g, 34, 45, 12, f ? 5 : 3, '#5a0a14'); R(g, 35, 45, 10, 1, '#fff');
};
const steam = (g, f) => { if (!f) return; for (const x of [12, 64]) { E(g, x + 2, 22, 4, 3, '#e8e8f0'); E(g, x + 4, 16, 3, 3, '#f4f4fa'); } };
const goblinKing = person({
  skin: '#7ac04a', skinLo: '#5aa03a', ear: '#6ab03a', top: '#5a2a8a', topHi: '#8a4ac0', topLo: '#3a1a5a', pants: '#2a2a3a', shoes: '#1a1a1a', hand: '#7ac04a',
  back: (g, f) => { E(g, 8, 84 + (f ? 1 : 0), 8, 9, '#c8a060'); E(g, 72, 84 - (f ? 1 : 0), 8, 9, '#c8a060'); R(g, 5, 74, 6, 3, '#8a6a3a'); R(g, 69, 74, 6, 3, '#8a6a3a'); R(g, 7, 80, 2, 8, '#2a7a2a'); R(g, 71, 80, 2, 8, '#2a7a2a'); R(g, 5, 82, 6, 1, '#2a7a2a'); R(g, 69, 82, 6, 1, '#2a7a2a'); },
  body: (g) => { for (let i = 0; i < 3; i++) { for (let x = 26 + i * 2; x < 54 - i * 2; x += 3) E(g, x, 56 + i * 5 + Math.sin(x) * 1.5, 1.5, 1.5, '#ffcf3a'); } E(g, 40, 70, 5, 5, '#ffcf3a'); R(g, 39, 67, 2, 7, '#a0700a'); },
  face: (g, f) => { P(g, [27, 30, 37, 33, 37, 35, 27, 32], '#1a3a0a'); P(g, [53, 30, 43, 33, 43, 35, 53, 32], '#1a3a0a'); R(g, 30, 35, 6, 3, '#ffe23a'); R(g, 44, 35, 6, 3, '#ffe23a'); R(g, 32, 35, 2, 3, K); R(g, 46, 35, 2, 3, K); E(g, 42, 41, 4, 3, '#5aa03a'); R(g, 31, 46, 18, 2, '#1a3a0a'); for (let x = 32; x < 48; x += 3) R(g, x, 46, 2, f ? 3 : 2, '#fff'); },
  hair: (g) => { E(g, 40, 18, 19, 8, '#5a3a20'); R(g, 22, 14, 36, 8, '#5a3a20'); E(g, 40, 10, 15, 6, '#6a4a2a'); for (let x = 22; x < 58; x += 3) R(g, x, 12 + (x % 2), 2, 4, '#8a6034'); R(g, 22, 21, 36, 3, '#3a2410'); P(g, [21, 18, 13, 6, 19, 26], '#7ac04a'); P(g, [59, 18, 67, 6, 61, 26], '#7ac04a'); },
});
const mechanic = person({
  skin: '#e8b88a', skinLo: '#c88a5a', top: '#6a7078', topHi: '#8a929c', topLo: '#3a4048', pants: '#4a5058', shoes: '#3a2a1a',
  body: (g) => { R(g, 30, 52, 3, 18, '#3a4048'); R(g, 47, 52, 3, 18, '#3a4048'); R(g, 34, 62, 12, 8, '#e86a1a'); R(g, 36, 64, 8, 1, '#fff'); R(g, 36, 66, 6, 1, '#fff'); E(g, 52, 72, 4, 3, '#2a2a2a'); E(g, 28, 60, 3, 2, '#2a2a2a'); R(g, 31, 53, 1, 1, '#c0c6d0'); R(g, 48, 53, 1, 1, '#c0c6d0'); },
  face: (g, f) => { angryFace(g, f); E(g, 30, 42, 3, 2, '#ff8a7a'); E(g, 50, 42, 3, 2, '#ff8a7a'); E(g, 46, 30, 3, 2, '#3a3a3a'); },
  hair: (g) => { E(g, 40, 20, 18, 8, '#3a3a44'); R(g, 22, 20, 36, 4, '#3a3a44'); R(g, 18, 22, 24, 3, '#22222a'); R(g, 34, 13, 12, 4, '#e86a1a'); R(g, 37, 14, 6, 2, '#3a3a44'); E(g, 40, 50, 11, 3, '#5a3a20'); },
  ex: (g, f) => { // giant wrench, raised on frame 1
    g.save(); g.translate(65, 78); g.rotate(f ? -2.2 : -1.3);
    R(g, -2, -3, 34, 6, '#8a909c'); R(g, -2, -3, 34, 2, '#c8ced8'); E(g, 34, 0, 8, 8, '#8a909c');
    g.clearRect(34, -3, 9, 6); R(g, 6, -1, 18, 1, '#5a606c'); g.restore();
    steam(g, f);
  },
});
const chief = person({
  skin: '#e8a07a', skinLo: '#c87858', top: '#1a2a5a', topHi: '#2a4a8a', topLo: '#0e1a3a', pants: '#1a2a5a', shoes: '#0a0a0a',
  body: (g) => { R(g, 18, 74, 44, 4, '#1a1a1a'); R(g, 37, 74, 6, 4, '#ffcf3a'); P(g, [30, 56, 32, 60, 36, 60, 33, 63, 34, 67, 30, 64, 26, 67, 27, 63, 24, 60, 28, 60], '#ffcf3a'); R(g, 46, 56, 8, 2, '#d8303a'); R(g, 46, 59, 8, 2, '#3a7ad0'); R(g, 39, 52, 2, 22, '#0e1a3a'); },
  face: (g, f) => { angryFace(g, f); E(g, 34, 44, 7, 3, '#4a2a14'); E(g, 46, 44, 7, 3, '#4a2a14'); R(g, 29, 43, 22, 2, '#4a2a14'); E(g, 40, 38, 3, 3, '#d87858'); E(g, 30, 41, 3, 2, '#ff6a5a'); E(g, 50, 41, 3, 2, '#ff6a5a'); },
  hair: (g) => { R(g, 22, 12, 36, 12, '#1a2a5a'); E(g, 40, 12, 20, 6, '#1a2a5a'); R(g, 20, 22, 40, 4, '#0a0a0a'); R(g, 22, 22, 36, 1, '#3a3a3a'); P(g, [40, 10, 44, 14, 40, 20, 36, 14], '#ffcf3a'); R(g, 39, 13, 2, 3, '#fff3a0'); },
  ex: (g, f) => { R(g, 66, 66 - (f ? 8 : 0), 3, 26, '#1a1a1a'); R(g, 66, 66 - (f ? 8 : 0), 3, 2, '#5a5a5a'); steam(g, f); },
});
const popstar = person({
  skin: '#f0c8a0', skinLo: '#d8a880', top: '#c8c8e8', topHi: '#ffffff', topLo: '#8a8ab0', pants: '#3a5ab0', shoes: '#e8e8f0',
  back: (g) => { E(g, 40, 50, 24, 20, '#6a3a1a'); },
  body: (g) => { for (const [x, y] of [[30, 64], [44, 58], [50, 70], [36, 74], [26, 70], [46, 66]]) { R(g, x, y, 2, 2, '#fff'); R(g, x + 1, y - 1, 1, 1, '#ffd0f0'); } },
  face: (g, f) => { R(g, 30, 35, 6, 3, '#fff'); R(g, 44, 35, 6, 3, '#fff'); R(g, 32, 35, 3, 3, '#5a3a1a'); R(g, 46, 35, 3, 3, '#5a3a1a'); R(g, 30, 34, 6, 1, K); R(g, 44, 34, 6, 1, K); E(g, 29, 42, 3, 2, '#ff9ab0'); E(g, 51, 42, 3, 2, '#ff9ab0'); E(g, 40, 46, 4, f ? 4 : 2, '#a02040'); },
  hair: (g) => { E(g, 40, 22, 20, 12, '#6a3a1a'); R(g, 20, 22, 6, 30, '#6a3a1a'); R(g, 54, 22, 6, 30, '#6a3a1a'); E(g, 34, 20, 10, 5, '#8a5a2a'); R(g, 28, 18, 14, 2, '#a87a42'); },
  ex: (g, f) => { // microphone up to the mouth and floating notes
    R(g, 58, 50, 3, 26, '#2a2a30'); E(g, 59.5, 48, 4, 4, '#5a5a66'); R(g, 57, 46, 5, 1, '#9a9aa6'); E(g, 64, 76, 5, 4.5, '#f0c8a0');
    const n = (x, y, c) => { E(g, x, y + 6, 2.5, 2, c); R(g, x + 1, y, 1, 6, c); R(g, x + 1, y, 4, 1, c); };
    if (f) { n(66, 18, '#ff5ab0'); n(10, 26, '#5ab0ff'); n(70, 36, '#ffcf3a'); } else { n(68, 24, '#ffcf3a'); n(8, 18, '#ff5ab0'); }
  },
});

// ───────── Barnold: money goblins ─────────
function goblin(g, f) { // 14x16 a money goblin with a sack of cash
  const a = f ? 1 : 0;
  R(g, 4, 13, 2, 3 - a, '#2a5a2a'); R(g, 8, 13, 2, 2 + a, '#2a5a2a');
  E(g, 7, 10.5, 4, 3.5, '#5a2a8a'); R(g, 7, 8, 1, 6, '#ffcf3a');
  P(g, [3, 5, 0, 1, 5, 4], '#7ac04a'); P(g, [11, 5, 14, 1, 9, 4], '#7ac04a');
  E(g, 7, 5.5, 4, 3.5, '#7ac04a'); E(g, 10, 6.5, 1.8, 1.4, '#5aa03a');
  R(g, 4, 4, 2, 2, '#ffe23a'); R(g, 7, 4, 2, 2, '#ffe23a'); R(g, 5, 5, 1, 1, K); R(g, 8, 5, 1, 1, K);
  R(g, 4, 8, 4, 1, '#1a3a0a'); R(g, 5, 8, 1, 1, '#fff');
  E(g, 12, 11 + a, 2.5, 2.5, '#c8a060'); R(g, 11, 8 + a, 2, 1, '#8a6a3a'); R(g, 12, 10 + a, 1, 3, '#2a7a2a'); R(g, 11, 11 + a, 3, 1, '#2a7a2a');
}
function coins(g, f) { // 16x12 a rolling pile of coins with eyes
  const s = f ? 1 : 0;
  E(g, 8, 9.5, 7 + s, 2.5, '#b8800a'); E(g, 8, 8, 6, 3, '#ffcf3a'); E(g, 8, 5 + s * 0.5, 4.5, 2.5, '#ffd84a'); E(g, 8, 3 + s, 2.5, 1.5, '#ffe88a');
  R(g, 2, 9, 3, 1, '#a0700a'); R(g, 11, 10, 3, 1, '#a0700a'); R(g, 4, 7, 2, 1, '#fff3a0'); R(g, 7, 2 + s, 1, 1, '#fff');
  R(g, 6, 5, 1, 2, K); R(g, 9, 5, 1, 2, K); R(g, 7, 8, 2, 1, '#a0700a');
}
function cashbat(g, f) { // 18x10 a dollar bill with bat wings
  if (!f) { P(g, [6, 4, 0, 0, 1, 6, 4, 6], '#2a5a2a'); P(g, [12, 4, 18, 0, 17, 6, 14, 6], '#2a5a2a'); }
  else { P(g, [6, 5, 0, 9, 2, 3], '#1f4a1f'); P(g, [12, 5, 18, 9, 16, 3], '#1f4a1f'); }
  R(g, 5, 2, 8, 6, '#9ad88a'); R(g, 5, 2, 8, 1, '#c8f0b8'); R(g, 6, 3, 6, 4, '#5aa04a'); E(g, 9, 5, 1.5, 1.5, '#c8f0b8');
  R(g, 6, 3, 1, 1, '#ffe23a'); R(g, 11, 3, 1, 1, '#ffe23a'); R(g, 5, 7, 8, 1, '#3a7a3a');
}
function banker(g, f) { // 14x20 a goblin banker in a fur hat and monocle
  const a = f ? 1 : 0;
  R(g, 4, 15, 2, 5 - a, '#1a1a24'); R(g, 8, 15, 2, 4 + a, '#1a1a24'); R(g, 3, 19 - a, 3, 1, K); R(g, 8, 19 + a, 3, 1, K);
  R(g, 3, 9, 8, 6, '#2a2a34'); R(g, 6, 9, 2, 4, '#f0f0f0'); R(g, 6, 10, 2, 1, '#c0283a');
  R(g, 1, 10, 2, 4, '#2a2a34'); R(g, 11, 10, 2, 3, '#2a2a34'); E(g, 12.5, 13, 1.8, 1.8, '#ffcf3a');
  P(g, [3, 7, 0, 4, 4, 6], '#7ac04a'); P(g, [11, 7, 14, 4, 10, 6], '#7ac04a');
  E(g, 7, 6.5, 3.5, 3, '#7ac04a'); E(g, 9.5, 7.5, 1.5, 1.2, '#5aa03a');
  R(g, 4, 6, 2, 1, '#ffe23a'); R(g, 7, 5, 2, 2, '#e0f0ff'); R(g, 8, 6, 1, 1, K); R(g, 9, 7, 1, 3, '#ffcf3a');
  R(g, 4, 0, 7, 4, '#6a4a2a'); for (let x = 4; x < 11; x += 2) R(g, x, 0, 1, 1, '#8a6034'); R(g, 3, 3, 9, 1, '#4a2a14');
}
function biggoblin(g, f) { // 32x32 a big goblin boss-in-training: fur hat, gold chain, two sacks
  const a = f ? 1 : 0;
  R(g, 10, 26, 5, 6 - a, '#2a5a2a'); R(g, 18, 26, 5, 5 + a, '#2a5a2a'); R(g, 9, 30 - a, 7, 2, K); R(g, 17, 30 + a, 7, 2, K);
  E(g, 4, 22 + a, 4, 4, '#c8a060'); E(g, 28, 22 - a, 4, 4, '#c8a060'); R(g, 3, 21 + a, 2, 3, '#2a7a2a'); R(g, 27, 21 - a, 2, 3, '#2a7a2a');
  E(g, 16, 19, 10, 8.5, '#5a2a8a'); E(g, 13, 16, 4, 2.5, '#8a4ac0');
  for (let x = 9; x < 24; x += 2) R(g, x, 13 + Math.abs(x - 16) * 0.4, 2, 2, '#ffcf3a'); E(g, 16, 19, 2.5, 2.5, '#ffcf3a'); R(g, 15, 18, 2, 3, '#a0700a');
  P(g, [9, 9, 2, 2, 10, 6], '#7ac04a'); P(g, [23, 9, 30, 2, 22, 6], '#7ac04a');
  E(g, 16, 9, 7, 5.5, '#7ac04a'); E(g, 20, 10.5, 2.5, 2, '#5aa03a');
  R(g, 11, 7, 3, 2, '#ffe23a'); R(g, 16, 7, 3, 2, '#ffe23a'); R(g, 12, 8, 1, 1, K); R(g, 17, 8, 1, 1, K);
  R(g, 11, 12, 8, 1, '#1a3a0a'); R(g, 12, 12, 1, 1, '#fff'); R(g, 16, 12, 1, 1, '#fff');
  R(g, 9, 0, 14, 5, '#5a3a20'); for (let x = 9; x < 23; x += 2) R(g, x, 0, 1, 2, '#8a6034'); R(g, 8, 4, 16, 2, '#3a2410');
}
function cashwing(g, f) { // 22x17 a winged money bag
  wings(g, f, '#e8e0c0', '#c8c0a0', 9, 13, 22);
  E(g, 11, 11, 6, 5.5, '#c8a060'); E(g, 9, 9, 2.5, 2, '#e0c080'); R(g, 9, 4, 4, 2, '#8a6a3a'); P(g, [8, 3, 14, 3, 11, 6], '#c8a060');
  R(g, 11, 8, 1, 7, '#2a7a2a'); R(g, 9, 9, 4, 1, '#2a7a2a'); R(g, 9, 11, 4, 1, '#2a7a2a'); R(g, 9, 13, 4, 1, '#2a7a2a');
  R(g, 7, 12, 1, 1, K); R(g, 15, 12, 1, 1, K);
}
function wrench(g, f) { // 20x16 an angry flying wrench (the mechanic's)
  g.save(); g.translate(10, 8); g.rotate(f ? 0.5 : -0.5);
  R(g, -7, -1.5, 12, 3, '#8a909c'); R(g, -7, -1.5, 12, 1, '#c8ced8'); E(g, 6, 0, 4, 4, '#8a909c'); g.clearRect(6, -1.5, 5, 3); E(g, -8, 0, 2.5, 2.5, '#8a909c');
  R(g, -3, -1, 1, 1, '#ff3a3a'); R(g, 0, -1, 1, 1, '#ff3a3a'); g.restore();
  R(g, 2, 13, 2, 2, '#e8e8f0'); R(g, 15, 1, 2, 2, '#e8e8f0');
}
function cruiser(g, f) { // 22x16 a tiny flying police car, lights flashing
  R(g, 2, 8, 18, 5, '#f0f0f4'); R(g, 2, 11, 18, 2, '#1a2a5a'); R(g, 6, 4, 10, 4, '#f0f0f4'); R(g, 7, 5, 3, 3, '#5ab0e0'); R(g, 12, 5, 3, 3, '#5ab0e0');
  R(g, 8, 2, 3, 2, f ? '#ff3a3a' : '#5a1a1a'); R(g, 11, 2, 3, 2, f ? '#1a2a5a' : '#3a7aff');
  E(g, 6, 13, 2, 2, '#1a1a1a'); E(g, 16, 13, 2, 2, '#1a1a1a'); R(g, 19, 9, 1, 2, '#ffe23a'); R(g, 2, 9, 1, 2, '#ff3a3a');
  R(g, 9, 9, 4, 2, '#ffcf3a');
}

// ───────── Thrillhouse: haunted mansion ─────────
function zombie(g, f) { // 14x16 a shuffling zombie, arms out
  const a = f ? 1 : 0;
  R(g, 4, 12, 2, 4 - a, '#3a3a5a'); R(g, 8, 12, 2, 3 + a, '#3a3a5a'); R(g, 3, 15 - a, 3, 1, '#2a1a10'); R(g, 8, 15 + a - 1, 3, 1, '#2a1a10');
  R(g, 3, 7, 7, 6, '#7a5a8a'); R(g, 3, 12, 7, 1, '#5a3a6a'); R(g, 5, 9, 1, 2, '#8ac05a'); P(g, [3, 13, 4, 11, 5, 13], '#8ac05a');
  R(g, 8, 7 + a, 6, 2, '#7a5a8a'); R(g, 12, 7 + a, 2, 2, '#8ac05a'); R(g, 8, 10 - a, 5, 2, '#6a4a7a'); R(g, 12, 10 - a, 2, 2, '#8ac05a');
  E(g, 7, 4, 3.5, 3.2, '#8ac05a'); R(g, 4, 1, 6, 2, '#3a2a1a'); R(g, 9, 3, 1, 2, '#5a8a3a');
  R(g, 5, 3, 2, 2, '#fff'); R(g, 8, 3, 1, 2, '#fff'); R(g, 6, 4, 1, 1, '#c0283a'); R(g, 5, 6, 3, 1, '#2a3a1a'); R(g, 6, 6, 1, 1, '#fff');
}
function ghost(g, f) { // 14x14 a little sheet ghost
  const s = f ? 1 : 0;
  E(g, 7, 6 + s, 6, 5.5 - s * 0.5, '#e8f0ff'); R(g, 1, 6 + s, 12, 5 - s, '#e8f0ff');
  for (let i = 0; i < 4; i++) P(g, [1 + i * 3, 11, 4 + i * 3, 11, 2.5 + i * 3, 14 - s], '#e8f0ff');
  E(g, 9, 8 + s, 3, 3, '#c8d8f8'); R(g, 3, 3 + s, 2, 1, '#fff');
  R(g, 4, 5 + s, 2, 3, '#2a2a4a'); R(g, 8, 5 + s, 2, 3, '#2a2a4a'); R(g, 6, 9 + s, 2, 2, '#2a2a4a'); R(g, 4, 5 + s, 1, 1, '#8ab0ff');
}
function hbat(g, f) { // 16x10 a haunted purple bat
  if (f === 0) { P(g, [6, 4, 0, 0, 1, 6, 4, 6], '#6a4a8a'); P(g, [10, 4, 16, 0, 15, 6, 12, 6], '#6a4a8a'); R(g, 2, 2, 1, 3, '#4a2a6a'); R(g, 13, 2, 1, 3, '#4a2a6a'); }
  else { P(g, [6, 5, 0, 9, 2, 3], '#5a3a7a'); P(g, [10, 5, 16, 9, 14, 3], '#5a3a7a'); }
  E(g, 8, 5, 3, 3, '#2a1a3a'); R(g, 6, 1, 1, 2, '#2a1a3a'); R(g, 9, 1, 1, 2, '#2a1a3a');
  R(g, 7, 4, 1, 1, '#7aff6a'); R(g, 9, 4, 1, 1, '#7aff6a'); R(g, 7, 7, 1, 1, '#fff'); R(g, 9, 7, 1, 1, '#fff');
}
function zombiegirl(g, f) { // 14x20 a zombie in a party dress with a bow
  const a = f ? 1 : 0;
  R(g, 5, 16, 1, 4 - a, '#8ac05a'); R(g, 8, 16, 1, 3 + a, '#8ac05a'); R(g, 4, 19 - a, 3, 1, '#2a1a3a'); R(g, 8, 19 + a - 1, 3, 1, '#2a1a3a');
  P(g, [4, 9, 10, 9, 12, 16, 2, 16], '#4a7ac8'); R(g, 3, 15, 9, 1, '#2a5aa0'); P(g, [9, 16, 10, 14, 11, 16], '#8ac05a');
  R(g, 9, 9 + a, 5, 2, '#8ac05a'); R(g, 0, 10, 3, 2, '#8ac05a');
  E(g, 7, 5, 3.5, 3.5, '#8ac05a'); R(g, 3, 2, 8, 2, '#6a3a20'); R(g, 2, 3, 2, 6, '#6a3a20'); R(g, 10, 3, 2, 6, '#6a3a20');
  P(g, [7, 2, 4, 0, 4, 3], '#ff5a9a'); P(g, [7, 2, 10, 0, 10, 3], '#ff5a9a'); R(g, 6, 1, 2, 2, '#ff8abf');
  R(g, 5, 5, 1, 1, '#fff'); R(g, 8, 5, 2, 2, '#fff'); R(g, 9, 6, 1, 1, '#c0283a'); R(g, 6, 7, 2, 1, '#2a3a1a');
}
function bigzombie(g, f) { // 32x32 a hulking zombie in torn flannel
  const a = f ? 1 : 0;
  R(g, 9, 25, 6, 7 - a, '#3a3a5a'); R(g, 18, 25, 6, 6 + a, '#3a3a5a'); R(g, 8, 30 - a, 8, 2, '#2a1a10'); R(g, 17, 30 + a, 8, 2, '#2a1a10');
  E(g, 16, 18, 11, 9, '#b83a3a'); for (let x = 7; x < 26; x += 4) R(g, x, 10, 1, 16, '#7a1a1a'); for (let y = 12; y < 26; y += 4) R(g, 6, y, 21, 1, '#7a1a1a');
  P(g, [12, 22, 16, 18, 20, 23, 16, 26], '#8ac05a'); R(g, 15, 21, 2, 1, '#5a8a3a');
  R(g, 22, 12 + a, 9, 4, '#b83a3a'); E(g, 30, 14 + a, 2.5, 2.5, '#8ac05a'); R(g, 20, 18 - a, 10, 4, '#a03030'); E(g, 30, 20 - a, 2.5, 2.5, '#8ac05a');
  E(g, 3, 18, 3, 5, '#a03030');
  E(g, 15, 7, 7, 6, '#8ac05a'); E(g, 15, 10.5, 5, 2, '#6aa04a');
  R(g, 9, 1, 12, 3, '#3a2a1a'); R(g, 18, 5, 1, 4, '#3a5a2a'); R(g, 17, 6, 3, 1, '#3a5a2a'); R(g, 17, 8, 3, 1, '#3a5a2a');
  R(g, 10, 6, 3, 3, '#fff'); R(g, 15, 6, 2, 2, '#fff'); R(g, 11, 7, 1, 1, '#c0283a'); R(g, 15, 6, 1, 1, '#c0283a');
  R(g, 11, 11, 6, 2, '#2a3a1a'); R(g, 12, 11, 1, 1, '#fff'); R(g, 15, 11, 1, 1, '#fff');
}
function wisp(g, f) { // 16x16 a flying ghost with a curly tail
  const s = f ? 1 : 0;
  P(g, [4, 10, 12, 10, 3 + s * 3, 16, 1, 13], '#d8e4ff');
  E(g, 8, 7, 6, 6, '#e8f0ff'); E(g, 10, 9, 3, 3, '#c8d8f8'); R(g, 4, 3, 2, 1, '#fff');
  R(g, 5, 6, 2, 2, '#2a2a4a'); R(g, 9, 6, 2, 2, '#2a2a4a'); R(g, 6, 10, 4, 1, '#2a2a4a');
  R(g, 1, 7 - s, 2, 2, '#e8f0ff'); R(g, 13, 7 + s, 2, 2, '#e8f0ff');
}
function squid(g, f) { // 18x16 a baby octopus minion
  const s = f ? 1 : 0;
  for (let i = 0; i < 5; i++) { const x = 3 + i * 3; R(g, x, 9, 2, 4, '#a04ac0'); R(g, x + (i % 2 ? s : -s), 13, 2, 2, '#a04ac0'); }
  E(g, 9, 6, 6, 5, '#c05ad0'); E(g, 7, 4, 2.5, 2, '#e08af0');
  R(g, 6, 6, 2, 2, '#fff'); R(g, 10, 6, 2, 2, '#fff'); R(g, 7, 7, 1, 1, K); R(g, 11, 7, 1, 1, K); R(g, 8, 9, 2, 1, '#5a1a6a');
  for (const x of [5, 9, 13]) R(g, x, 11, 1, 1, '#ffd0ff');
}
function giftbox(g, f) { // 16x16 an evil present with teeth
  const o = f ? 3 : 0;
  R(g, 2, 8, 12, 8, '#d8303a'); R(g, 7, 8, 2, 8, '#ffcf3a'); R(g, 2, 8, 12, 1, '#ff6a6a');
  if (o) { R(g, 3, 6, 10, 3, '#3a0a14'); for (let x = 3; x < 13; x += 2) { R(g, x, 6, 1, 1, '#fff'); R(g, x + 1, 8, 1, 1, '#fff'); } R(g, 6, 7, 4, 1, '#e8506a'); }
  R(g, 1, 4 - o, 14, 3, '#e8404a'); R(g, 7, 4 - o, 2, 3, '#ffcf3a'); P(g, [8, 4 - o, 4, 0 - o, 4, 4 - o], '#ffcf3a'); P(g, [8, 4 - o, 12, 0 - o, 12, 4 - o], '#ffcf3a');
  R(g, 4, 10, 2, 2, '#ffe23a'); R(g, 10, 10, 2, 2, '#ffe23a'); R(g, 5, 11, 1, 1, K); R(g, 10, 11, 1, 1, K);
}
const scrooge = person({
  skin: '#f0d0b0', skinLo: '#d8b090', top: '#3a2a4a', topHi: '#5a4a6a', topLo: '#221830', pants: '#2a2a34', shoes: '#0a0a0a',
  back: (g, f) => { E(g, 10, 86, 9, 9, '#c8a060'); R(g, 6, 76, 8, 3, '#8a6a3a'); for (const [x, y] of [[4, 80], [12, 79], [8, 77]]) E(g, x, y, 2.5, 1.5, '#ffcf3a'); },
  body: (g) => { for (let y = 56; y < 80; y += 6) { E(g, 36, y, 1.5, 1.5, '#ffcf3a'); E(g, 44, y, 1.5, 1.5, '#ffcf3a'); } R(g, 38, 52, 4, 6, '#f0f0f0'); R(g, 50, 60, 4, 1, '#ffcf3a'); R(g, 53, 60, 1, 4, '#ffcf3a'); },
  face: (g, f) => { P(g, [27, 29, 37, 32, 37, 34, 27, 31], '#e8e8f0'); P(g, [53, 29, 43, 32, 43, 34, 53, 31], '#e8e8f0'); R(g, 31, 35, 5, 3, '#fff'); R(g, 44, 35, 5, 3, '#fff'); R(g, 33, 35, 2, 3, K); R(g, 45, 35, 2, 3, K); g.strokeStyle = '#ffcf3a'; g.lineWidth = 1; g.beginPath(); g.arc(33.5, 36.5, 4.5, 0, TAU); g.arc(46.5, 36.5, 4.5, 0, TAU); g.stroke(); E(g, 40, 41, 3, 4, '#e8b090'); R(g, 34, 47, 12, f ? 3 : 1, '#5a0a14'); },
  hair: (g) => { E(g, 22, 40, 5, 9, '#e8e8f0'); E(g, 58, 40, 5, 9, '#e8e8f0'); R(g, 26, 0, 28, 20, '#141418'); R(g, 26, 12, 28, 4, '#8a1a2a'); R(g, 18, 18, 44, 5, '#141418'); R(g, 28, 1, 3, 10, '#3a3a44'); },
  ex: (g, f) => { R(g, 69, 58 - (f ? 2 : 0), 3, 40, '#6a4a2a'); E(g, 70.5, 57 - (f ? 2 : 0), 4, 3, '#ffcf3a'); },
});
const grinch = person({
  skin: '#7ac03a', skinLo: '#5a9a2a', ear: '#6ab03a', top: '#d0283a', topHi: '#ff5a5a', topLo: '#f0f0f0', pants: '#d0283a', shoes: '#1a1a1a', hand: '#6ab03a',
  back: (g, f) => { E(g, 66, 60 - (f ? 1 : 0), 14, 16, '#8a6a4a'); E(g, 62, 54, 5, 5, '#a8865a'); R(g, 60, 44, 8, 4, '#5a3a20'); for (const [x, y, c] of [[62, 40, '#3a7ad0'], [68, 42, '#ffcf3a']]) R(g, x, y, 5, 5, c); },
  body: (g) => { R(g, 18, 74, 44, 4, '#1a1a1a'); R(g, 36, 74, 8, 4, '#ffcf3a'); R(g, 39, 52, 3, 22, '#f0f0f0'); },
  face: (g, f) => { P(g, [27, 26, 37, 31, 37, 33, 27, 29], '#4a7a1a'); P(g, [53, 26, 43, 31, 43, 33, 53, 29], '#4a7a1a'); R(g, 30, 34, 7, 4, '#ffe23a'); R(g, 43, 34, 7, 4, '#ffe23a'); R(g, 33, 35, 2, 3, '#c0283a'); R(g, 45, 35, 2, 3, '#c0283a'); P(g, [26, 42, 40, 47, 54, 42, 54, 44, 40, f ? 51 : 49, 26, 44], '#2a4a0a'); R(g, 30, 43, 20, 1, '#5a8a2a'); },
  hair: (g) => { for (let x = 24; x < 58; x += 4) P(g, [x, 26, x + 2, 18, x + 4, 26], '#6ab03a'); P(g, [22, 22, 58, 22, 50, 6, 30, 10], '#d0283a'); P(g, [50, 6, 66, 8, 64, 16], '#d0283a'); E(g, 66, 17, 4, 4, '#f0f0f0'); R(g, 20, 20, 40, 5, '#f0f0f0'); },
});
function octoQueen(g, f) { // 112x84 the evil sea octopus queen: tentacles, crown, pearls
  const s = f ? 4 : 0;
  for (let i = 0; i < 8; i++) {
    const bx = 22 + i * 10, wob = (i % 2 ? s : -s), ex = bx + (i - 3.5) * 5 + wob;
    P(g, [bx - 4, 50, bx + 4, 50, ex + 3, 80, ex - 3, 82], i % 2 ? '#8a2aa0' : '#a03ac0');
    for (let k = 0; k < 4; k++) E(g, bx + (ex - bx) * (k + 1) / 5 + 1, 56 + k * 6, 1.5, 1.5, '#f0b0f8');
    E(g, ex, 81, 3, 2, i % 2 ? '#8a2aa0' : '#a03ac0');
  }
  E(g, 56, 34, 30, 24, '#b04ad0'); E(g, 46, 24, 12, 9, '#d07af0'); E(g, 56, 50, 26, 6, '#8a2aa0');
  for (const [x, y] of [[36, 40], [74, 38], [66, 22], [42, 48], [70, 48]]) E(g, x, y, 2.5, 2.5, '#7a1a90');
  R(g, 38, 30, 14, 9, '#fff'); R(g, 60, 30, 14, 9, '#fff'); R(g, 43, 31, 6, 7, '#ffcf3a'); R(g, 65, 31, 6, 7, '#ffcf3a'); R(g, 45, 31, 2, 7, K); R(g, 67, 31, 2, 7, K);
  P(g, [36, 26, 52, 30, 52, 32, 36, 29], '#3a0a4a'); P(g, [76, 26, 60, 30, 60, 32, 76, 29], '#3a0a4a');
  R(g, 46, 44, 20, 3 + (f ? 2 : 0), '#3a0a4a'); R(g, 48, 44, 2, 2, '#fff'); R(g, 62, 44, 2, 2, '#fff');
  R(g, 40, 10, 32, 6, '#ffcf3a'); for (let i = 0; i < 5; i++) P(g, [40 + i * 8, 10, 44 + i * 8, 0, 48 + i * 8, 10], '#ffcf3a');
  for (let i = 0; i < 5; i++) E(g, 44 + i * 8, 4, 1.5, 1.5, ['#ff5a8a', '#5ad0ff', '#7aff6a', '#5ad0ff', '#ff5a8a'][i]); R(g, 40, 14, 32, 1, '#a07a10');
  for (let x = 38; x < 76; x += 4) E(g, x, 56, 2, 2, '#f8f4ff');
}

// ───────── The six swamp bosses of the Hell Run (one per level, every hero) ─────────
const eye = (g, x, y, r, c = '#ffe23a') => { E(g, x, y, r, r, c); R(g, x - 0.5, y - r + 1, 1, r * 2 - 2, K); };
const moss = (g, x, y, n, len) => { for (let i = 0; i < n; i++) R(g, x + i * 3, y, 2, len - (i * 7) % 5, i % 2 ? '#5a8a2a' : '#7aaa3a'); };
function mossback(g, f) { // 96x64 snapping turtle with a mossy boulder of a shell
  const s = f ? 2 : 0;
  for (const [x, o] of [[22, s], [40, -s], [58, s], [72, -s]]) { R(g, x, 50 + o * 0.5, 9, 13 - o * 0.5, '#5a6a2a'); R(g, x - 1, 60, 11, 3, '#3a4a1a'); for (let k = 0; k < 3; k++) R(g, x + k * 3, 62, 2, 2, '#e8e2c0'); }
  E(g, 46, 36, 36, 22, '#4a5a22'); E(g, 46, 32, 33, 20, '#6a7a32'); E(g, 40, 24, 20, 10, '#8a9a42');
  for (const [x, y] of [[30, 30], [46, 22], [62, 30], [38, 42], [56, 42]]) { E(g, x, y, 7, 5, '#5a6a2a'); E(g, x - 1, y - 1, 5, 3, '#7a8a3a'); }
  for (const [x, y, r] of [[26, 18, 7], [50, 14, 9], [66, 20, 6], [36, 12, 5]]) { E(g, x, y, r, r * 0.7, '#3a7a2a'); E(g, x - 1, y - 2, r * 0.6, r * 0.4, '#5aaa3a'); }
  R(g, 49, 4, 2, 6, '#3a6a1a'); E(g, 50, 4, 3, 2, '#ff8ac0'); moss(g, 14, 48, 10, 8); moss(g, 50, 50, 9, 7);
  E(g, 46, 54, 34, 4, '#c8b870');
  E(g, 84, 40 - s, 11, 8, '#6a7a32'); P(g, [90, 38 - s, 96, 42 - s, 92, 47 - s, 86, 46 - s], '#d8c890'); R(g, 86, 44 - s, 9, f ? 3 : 1, '#3a0a0a');
  eye(g, 84, 36 - s, 2.5, '#ff8a2a'); R(g, 80, 33 - s, 6, 1, K);
}
function gnarlroot(g, f) { // 80x100 grumpy old swamp cypress with a face in the bark
  const w = f ? 2 : 0;
  for (const [x, a] of [[20, -1], [32, -0.4], [48, 0.4], [60, 1]]) P(g, [x, 82, x + 6, 82, x + 3 + a * 16, 100, x - 2 + a * 16, 100], '#4a3018');
  P(g, [24, 88, 56, 88, 50, 30, 30, 30], '#5a3a1e'); P(g, [30, 88, 40, 88, 38, 30, 34, 30], '#6a4826');
  for (let y = 36; y < 86; y += 7) R(g, 30 + (y % 3), y, 4, 1, '#3a2410');
  P(g, [32, 40, 6, 22 - w, 4, 28 - w, 30, 46], '#5a3a1e'); P(g, [48, 40, 74, 18 + w, 76, 24 + w, 50, 46], '#5a3a1e');
  for (const [x, y, r] of [[40, 22, 22], [16, 18, 12], [66, 14, 12], [28, 10, 12], [54, 8, 13]]) { E(g, x, y + w * 0.3, r, r * 0.6, '#2a5a2a'); E(g, x - 2, y - 2, r * 0.6, r * 0.35, '#3a7a32'); }
  for (const x of [8, 14, 22, 58, 66, 72]) R(g, x, 22 + (x % 4), 2, 14 + (x % 7) - w, '#7a9a5a');
  E(g, 34, 52, 5, 4, '#1a0e04'); E(g, 47, 52, 5, 4, '#1a0e04'); E(g, 34, 52, 2, 2, '#c8ff5a'); E(g, 47, 52, 2, 2, '#c8ff5a');
  P(g, [28, 46, 39, 49, 39, 50, 28, 48], '#2a1a08'); P(g, [53, 46, 42, 49, 42, 50, 53, 48], '#2a1a08');
  E(g, 40, 68, 9, f ? 6 : 3, '#1a0e04'); for (let x = 33; x < 48; x += 4) R(g, x, 65, 2, 2, '#d8d0a0');
  E(g, 64, 70, 4, 3, '#ff8a3a'); R(g, 63, 72, 1, 4, '#3a6a1a');
}
function hiss(g, f) { // 96x80 queen cobra coiled in the reeds, hood flared
  const s = f ? 3 : 0;
  E(g, 48, 70, 40, 9, '#3a6a2a'); E(g, 48, 66, 34, 8, '#5a9a3a'); E(g, 50, 58, 26, 7, '#4a8a32'); E(g, 50, 55, 22, 5, '#6aaa42');
  for (let x = 16; x < 82; x += 6) R(g, x, 66 + (x % 4), 3, 2, '#2a4a1a');
  P(g, [52, 54, 62, 54, 66 + s, 26, 58 + s, 26], '#5a9a3a'); P(g, [55, 54, 60, 54, 63 + s, 30, 60 + s, 30], '#d8e070');
  P(g, [62 + s, 34, 44 + s, 20, 50 + s, 4, 62 + s, 0, 74 + s, 4, 80 + s, 20], '#4a8a32');
  P(g, [62 + s, 30, 52 + s, 20, 56 + s, 8, 68 + s, 8, 72 + s, 20], '#8ac84a');
  for (const [x, y] of [[54, 16], [70, 16], [62, 24]]) E(g, x + s, y, 2.5, 2, '#2a4a1a');
  E(g, 62 + s, 6, 7, 5, '#5a9a3a'); eye(g, 59 + s, 5, 1.8, '#ff3a3a'); eye(g, 65 + s, 5, 1.8, '#ff3a3a');
  R(g, 62 + s, 10, 1, 4 + s, '#ff3a6a'); R(g, 61 + s, 13 + s, 1, 2, '#ff3a6a'); R(g, 63 + s, 13 + s, 1, 2, '#ff3a6a');
  P(g, [56 + s, 0, 62 + s, -1, 68 + s, 0, 66 + s, 3, 58 + s, 3], '#ffcf3a'); for (let i = 0; i < 3; i++) R(g, 58 + i * 4 + s, 1, 1, 1, '#ff5a8a');
  for (const x of [4, 10, 86, 92]) { R(g, x, 46, 2, 30, '#6a8a3a'); E(g, x + 1, 46, 2, 5, '#8a5a2a'); }
}
function chomp(g, f) { // 112x56 King Chomp, a fat crowned gator; the jaw snaps on frame 1
  const o = f ? 7 : 0;
  P(g, [0, 34, 26, 26, 30, 44, 0, 38], '#2a6a2a');
  E(g, 46, 36, 26, 14, '#3a8a3a'); E(g, 46, 44, 22, 5, '#c8d888');
  for (let i = 0; i < 6; i++) P(g, [24 + i * 7, 24, 27 + i * 7, 18, 30 + i * 7, 24], '#2a5a2a');
  for (const [x, k] of [[28, 1], [40, -1], [56, 1], [66, -1]]) { R(g, x, 46 + (f ? k : 0), 6, 9, '#2a6a2a'); for (let n = 0; n < 3; n++) R(g, x + n * 2, 54, 1, 2, '#e8e2c0'); }
  P(g, [68, 26, 110, 30 - o, 112, 36 - o, 68, 38], '#3a8a3a'); P(g, [68, 38, 112, 38 + o * 0.4, 110, 44, 68, 46], '#2a7a2a');
  if (o) P(g, [72, 37 - o * 0.6, 110, 36 - o, 110, 39 + o * 0.4, 72, 41], '#8a1a2a');
  for (let x = 74; x < 110; x += 4) { R(g, x, 36 - o * ((x - 68) / 44), 2, 2, '#fff'); R(g, x + 2, 38 + o * 0.3, 2, 2, '#fff'); }
  E(g, 76, 24, 6, 5, '#3a8a3a'); eye(g, 77, 23, 2.5); R(g, 106, 31 - o, 2, 1, K);
  R(g, 68, 12, 16, 6, '#ffcf3a'); for (let i = 0; i < 4; i++) P(g, [68 + i * 4, 12, 70 + i * 4, 5, 72 + i * 4, 12], '#ffcf3a');
  E(g, 72, 15, 1.5, 1.5, '#ff3a5a'); E(g, 78, 15, 1.5, 1.5, '#3a8aff'); R(g, 68, 17, 16, 1, '#a07a10');
}
function croak(g, f) { // 96x72 Croakzilla, a toad the size of a shed. Throat balloons on frame 1
  const b = f ? 6 : 0;
  E(g, 22, 64, 14, 6, '#3a7a2a'); E(g, 74, 64, 14, 6, '#3a7a2a'); for (const x of [10, 16, 22, 70, 76, 82]) E(g, x, 69, 3, 2, '#5a9a3a');
  E(g, 48, 46, 38, 24, '#4a8a2a'); E(g, 48, 40, 34, 20, '#6aaa3a');
  for (const [x, y, r] of [[24, 38, 4], [36, 30, 3], [64, 30, 4], [72, 42, 3], [52, 26, 3], [30, 48, 3], [66, 52, 3]]) { E(g, x, y, r, r * 0.8, '#3a6a1a'); E(g, x - 1, y - 1, r * 0.5, r * 0.4, '#8ac85a'); }
  E(g, 48, 56 + b * 0.4, 20 + b, 10 + b, '#e8d890'); E(g, 48, 54 + b * 0.4, 14 + b * 0.6, 6 + b * 0.5, '#f8ecb0');
  E(g, 32, 22, 11, 10, '#6aaa3a'); E(g, 64, 22, 11, 10, '#6aaa3a'); E(g, 32, 21, 7, 7, '#ffcf3a'); E(g, 64, 21, 7, 7, '#ffcf3a'); R(g, 28, 20, 8, 3, K); R(g, 60, 20, 8, 3, K);
  P(g, [16, 40, 48, 46, 80, 40, 80, 42, 48, 49, 16, 42], '#1a3a0a');
  E(g, 48, 6, 10, 5, '#2a8a3a'); R(g, 47, 2, 2, 3, '#1a5a1a'); E(g, 54, 3, 2.5, 2, '#ff8ac0');
}
function muckmaw(g, f) { // 112x96 Muckmaw, the three-headed bog hydra. Final boss.
  const s = f ? 3 : 0;
  E(g, 56, 82, 46, 13, '#3a3a1a'); E(g, 56, 74, 40, 16, '#4a4a22'); E(g, 56, 70, 34, 13, '#5a5a2a');
  for (const [x, y] of [[26, 78], [40, 70], [70, 72], [86, 80], [56, 84]]) { E(g, x, y, 4, 3, '#6a6a32'); E(g, x, y - 1, 2, 1.5, '#8a8a42'); }
  const neck = (bx, tx, ty, c, c2) => { for (let k = 0; k <= 10; k++) { const t = k / 10; E(g, bx + (tx - bx) * t + Math.sin(t * 3) * 4, 64 + (ty - 64) * t, 7 - t * 2, 6 - t * 2, k % 2 ? c : c2); } };
  const head = (x, y, c, c2, fl) => {
    E(g, x, y, 10, 7, c); P(g, [x + fl * 6, y - 2, x + fl * 18, y + 1, x + fl * 6, y + 6], c);
    P(g, [x + fl * 6, y + 2, x + fl * 18, y + 1 + (f ? 3 : 0), x + fl * 6, y + 6], '#8a1a2a');
    for (let n = 0; n < 3; n++) R(g, x + fl * (8 + n * 3), y + 2, 1, 2, '#fff');
    eye(g, x + fl * 3, y - 3, 2, '#c8ff3a'); P(g, [x - fl * 4, y - 5, x - fl * 10, y - 12, x - fl * 2, y - 6], c2);
  };
  neck(42, 20, 22 + s, '#3a7a3a', '#4a8a42'); neck(70, 92, 22 - s, '#3a7a3a', '#4a8a42'); neck(56, 56, 12 + s, '#2a6a3a', '#3a7a42');
  head(20, 22 + s, '#4a8a42', '#2a5a2a', -1); head(92, 22 - s, '#4a8a42', '#2a5a2a', 1); head(56, 10 + s, '#3a9a4a', '#ffcf3a', 1);
  for (const x of [24, 34, 46, 64, 78, 88]) R(g, x, 80, 2, 10 - (x % 5), '#6a8a3a');
  E(g, 84, 66, 3, 3, '#ff8ac0'); E(g, 30, 64, 3, 3, '#fff');
}

// ───────── BBear: classroom critters (birds that want butterflies, bees, bears) ─────────
function bluejay(g, f) { // 14x16 a hopping blue jay with a crest
  const a = f ? 1 : 0;
  R(g, 5, 13, 1, 3 - a, '#c8902a'); R(g, 8, 13, 1, 2 + a, '#c8902a'); R(g, 4, 15 - a, 3, 1, '#c8902a'); R(g, 7, 14 + a, 3, 1, '#c8902a');
  P(g, [1, 9, 4, 8, 3, 12], '#2a4a9a'); E(g, 7, 10, 5, 4, '#3a6ad0'); E(g, 8, 11.5, 3.5, 2.2, '#f0f4ff');
  P(g, [4, 9 + a, 8, 8, 9, 12 + a, 4, 12], '#2a4aa0'); for (let x = 5; x < 9; x += 2) R(g, x, 10 + a, 1, 1, '#141a3a');
  E(g, 9, 5.5, 3.5, 3.2, '#3a6ad0'); P(g, [7, 3, 6, -1, 10, 3], '#3a6ad0'); R(g, 7, 7, 5, 1, '#141a3a');
  P(g, [12, 5, 14, 6, 12, 7], '#e8a02a'); R(g, 10, 4, 2, 2, '#fff'); R(g, 11, 4, 1, 2, K);
}
function hive(g, f) { // 16x12 a grumpy hopping beehive
  const k = f ? 1 : 0;
  E(g, 8, 7 + k, 7, 5 - k, '#e8b03a'); for (let y = 4; y < 12; y += 2) R(g, 2 + Math.abs(7 - y) * 0.4, y + k, 12 - Math.abs(7 - y) * 0.8, 1, '#b07a1a');
  R(g, 6, 9 + k, 4, 2, '#4a2a0a'); R(g, 4, 5 + k, 2, 2, '#fff'); R(g, 10, 5 + k, 2, 2, '#fff'); R(g, 5, 6 + k, 1, 1, K); R(g, 10, 6 + k, 1, 1, K);
  E(g, 8, 2 + k, 2, 1.5, '#e8b03a'); R(g, 13, 1, 2, 1, '#ffe23a'); R(g, 14, 0, 1, 1, K);
}
function bee(g, f) { // 16x10 a buzzing bumblebee
  if (!f) { E(g, 6, 2, 3, 2, '#e0f4ff'); E(g, 10, 2, 3, 2, '#c8e8ff'); } else { E(g, 5, 3.5, 3, 1.5, '#c8e8ff'); E(g, 9, 3.5, 3, 1.5, '#e0f4ff'); }
  E(g, 7, 6, 5, 3.5, '#ffd23a'); R(g, 5, 3, 2, 7, K); R(g, 9, 3, 2, 7, K); P(g, [2, 6, 0, 7, 2, 8], K);
  E(g, 13, 5.5, 2.6, 2.6, '#2a2a2a'); R(g, 13, 4, 2, 2, '#fff'); R(g, 14, 5, 1, 1, K); R(g, 14, 1, 1, 2, K); R(g, 15, 0, 1, 1, K);
}
function cub(g, f) { // 14x20 a bear cub on its hind legs, paws up
  const a = f ? 1 : 0;
  R(g, 3, 16, 3, 4 - a, '#6a4220'); R(g, 8, 16, 3, 3 + a, '#6a4220');
  E(g, 7, 13, 5, 5, '#8a5a32'); E(g, 7, 14, 3, 3, '#c8a070');
  E(g, 2, 10 + a, 2, 2.5, '#6a4220'); E(g, 12, 10 - a, 2, 2.5, '#6a4220');
  E(g, 3, 3, 2, 2, '#8a5a32'); E(g, 11, 3, 2, 2, '#8a5a32'); E(g, 3, 3, 1, 1, '#c8a070'); E(g, 11, 3, 1, 1, '#c8a070');
  E(g, 7, 6.5, 5, 4.5, '#8a5a32'); E(g, 7, 8.5, 2.5, 2, '#c8a070'); R(g, 6, 7, 2, 1, K);
  R(g, 4, 5, 2, 2, '#fff'); R(g, 8, 5, 2, 2, '#fff'); R(g, 5, 5, 1, 2, K); R(g, 8, 5, 1, 2, K); R(g, 6, 9, 2, 1, '#4a1a0a');
}
function bigbear(g, f) { // 32x32 a big grizzly, arms up, roaring
  const a = f ? 1 : 0;
  R(g, 8, 25, 7, 7 - a, '#5a3818'); R(g, 18, 25, 7, 6 + a, '#5a3818'); R(g, 7, 30 - a, 9, 2, '#3a2410'); R(g, 17, 30 + a, 9, 2, '#3a2410');
  E(g, 16, 19, 11, 9, '#7a4e28'); E(g, 16, 21, 7, 6, '#c8a070'); for (let x = 7; x < 26; x += 3) R(g, x, 12 + (x % 2), 1, 2, '#9a6a3a');
  E(g, 4, 12 - a, 3.5, 6, '#7a4e28'); E(g, 28, 12 + a, 3.5, 6, '#7a4e28');
  for (const x of [2, 4, 6]) R(g, x, 6 - a, 1, 2, '#f0e8d8'); for (const x of [26, 28, 30]) R(g, x, 6 + a, 1, 2, '#f0e8d8');
  E(g, 9, 3, 3, 3, '#7a4e28'); E(g, 23, 3, 3, 3, '#7a4e28'); E(g, 9, 3, 1.5, 1.5, '#c8a070'); E(g, 23, 3, 1.5, 1.5, '#c8a070');
  E(g, 16, 8, 8, 6.5, '#7a4e28'); E(g, 16, 11, 4.5, 3.5, '#c8a070'); E(g, 16, 9.5, 1.8, 1.2, K);
  P(g, [9, 5, 14, 7, 14, 8, 9, 6.5], '#3a2410'); P(g, [23, 5, 18, 7, 18, 8, 23, 6.5], '#3a2410');
  R(g, 11, 7, 3, 2, '#fff'); R(g, 18, 7, 3, 2, '#fff'); R(g, 12, 7, 1, 2, K); R(g, 19, 7, 1, 2, K);
  R(g, 13, 12, 6, f ? 3 : 2, '#5a0a14'); R(g, 13, 12, 1, 1, '#fff'); R(g, 18, 12, 1, 1, '#fff');
}
function crow(g, f) { // 22x17 a big crow swooping for butterflies
  wings(g, f, '#2a2a3a', '#1a1a26', 8, 13, 22);
  E(g, 11, 10, 6, 4, '#2a2a3a'); P(g, [5, 9, 0, 7, 1, 12, 5, 11], '#1a1a26'); E(g, 16, 8, 3.5, 3.2, '#2a2a3a');
  P(g, [19, 7, 22, 8.5, 19, 10], '#e8a02a'); R(g, 16, 7, 2, 2, '#ffe23a'); R(g, 17, 7, 1, 2, K);
  R(g, 9, 14, 1, 3, '#e8a02a'); R(g, 13, 14, 1, 3, '#e8a02a'); R(g, 10, 9, 4, 1, '#4a4a66');
}
function owl(g, f) { // 20x16 a snowy owl
  wings(g, f, '#f0f4ff', '#c8d4e8', 6, 14, 20);
  E(g, 10, 9.5, 6, 6, '#f0f4ff'); for (const [x, y] of [[7, 11], [10, 13], [13, 10], [8, 8]]) R(g, x, y, 2, 1, '#8a9ab0');
  P(g, [5, 4, 6, 1, 8, 4], '#f0f4ff'); P(g, [15, 4, 14, 1, 12, 4], '#f0f4ff');
  E(g, 7.5, 6.5, 2.5, 2.5, '#ffe23a'); E(g, 12.5, 6.5, 2.5, 2.5, '#ffe23a'); R(g, 7, 6, 2, 2, K); R(g, 12, 6, 2, 2, K);
  P(g, [9, 8, 11, 8, 10, 10.5], '#3a3a3a'); R(g, 7, 15, 2, 1, '#3a3a3a'); R(g, 11, 15, 2, 1, '#3a3a3a');
}
function hornet(g, f) { // 20x16 a golden queen hornet with a little crown
  if (!f) { E(g, 7, 3, 4, 2.5, '#e0f4ff'); E(g, 12, 3, 4, 2.5, '#c8e8ff'); } else { E(g, 6, 5, 4, 1.8, '#c8e8ff'); E(g, 11, 5, 4, 1.8, '#e0f4ff'); }
  E(g, 8, 10, 6.5, 4.5, '#ffcf3a'); for (const x of [5, 9]) R(g, x, 6, 2, 9, '#4a2a0a'); P(g, [2, 9, 0, 11, 2, 12], '#4a2a0a');
  E(g, 15.5, 9, 3.5, 3.5, '#e8a02a'); R(g, 15, 8, 2, 2, '#fff'); R(g, 16, 8, 1, 2, K); R(g, 14, 11, 3, 1, '#4a2a0a');
  R(g, 14, 4, 4, 2, '#ffe23a'); R(g, 14, 3, 1, 1, '#ffe23a'); R(g, 17, 3, 1, 1, '#ffe23a'); R(g, 15.5, 4, 1, 1, '#ff5ab0');
}
const bearFace = (g, f) => {
  P(g, [27, 29, 37, 32, 37, 34, 27, 31], '#3a2410'); P(g, [53, 29, 43, 32, 43, 34, 53, 31], '#3a2410');
  R(g, 30, 34, 6, 4, '#fff'); R(g, 44, 34, 6, 4, '#fff'); R(g, 32, 35, 2, 3, K); R(g, 45, 35, 2, 3, K);
  E(g, 40, 41, 4.5, 3, K); R(g, 38, 40, 2, 1, '#6a6a6a'); R(g, 39, 44, 2, 3, K);
  R(g, 33, 47, 14, f ? 4 : 2, '#5a0a14'); R(g, 34, 47, 2, 1, '#fff'); R(g, 44, 47, 2, 1, '#fff');
};
const grizzly = person({
  skin: '#8a5a32', skinLo: '#c8a070', ear: '#8a5a32', top: '#7a4e28', topHi: '#a0703e', topLo: '#5a3818', pants: '#6a4220', shoes: '#3a2410', hand: '#5a3818',
  body: (g) => { E(g, 40, 70, 13, 9, '#c8a070'); for (let x = 24; x < 58; x += 5) R(g, x, 56 + (x % 3), 2, 3, '#9a6a3a'); },
  face: bearFace,
  hair: (g) => { for (const x of [24, 56]) { E(g, x, 19, 7, 7, '#7a4e28'); E(g, x, 19, 4, 4, '#c8a070'); } for (let x = 28; x < 54; x += 4) R(g, x, 17 + (x % 3), 2, 3, '#a0703e'); },
  ex: (g, f) => { if (!f) return; for (const x of [10, 70]) for (let k = 0; k < 3; k++) R(g, x - 4 + k * 3, 73, 1, 3, '#f0e8d8'); },
});
const yetiFace = (g, f) => {
  E(g, 40, 38, 14, 11, '#8aa4d0'); E(g, 40, 44, 10, 5, '#a8bce0');
  P(g, [27, 28, 38, 32, 38, 34, 27, 31], '#e8f0ff'); P(g, [53, 28, 42, 32, 42, 34, 53, 31], '#e8f0ff');
  R(g, 31, 34, 5, 4, '#fff'); R(g, 44, 34, 5, 4, '#fff'); R(g, 33, 35, 2, 3, '#1a3a8a'); R(g, 45, 35, 2, 3, '#1a3a8a');
  R(g, 38, 40, 4, 2, '#4a5a8a'); R(g, 32, 45, 16, f ? 5 : 3, '#2a1a3a'); P(g, [33, 45, 35, 45, 34, 49], '#fff'); P(g, [45, 45, 47, 45, 46, 49], '#fff');
};
const yetiFur = (g) => { for (let x = 22; x < 60; x += 4) P(g, [x, 24, x + 2, 12 + (x % 3) * 2, x + 4, 24], '#f4f8ff'); E(g, 40, 20, 17, 6, '#eef4ff'); };
const yeti = person({
  skin: '#eef4ff', skinLo: '#c8d8f0', ear: '#d8e4f8', top: '#e8f0ff', topHi: '#ffffff', topLo: '#b8c8e0', pants: '#d8e4f4', shoes: '#8aa0c0', hand: '#8aa4d0',
  body: (g) => { for (let k = 0; k < 14; k++) R(g, 22 + (k * 7) % 36, 56 + (k * 5) % 22, 2, 3, '#c8d8f0'); },
  face: yetiFace, hair: yetiFur,
  ex: (g, f) => { for (const [x, y] of [[8, 20], [72, 30], [4, 60], [76, 70]]) { R(g, x, y + (f ? 2 : 0), 2, 2, '#fff'); R(g, x - 1, y + 1 + (f ? 2 : 0), 4, 1, '#d8ecff'); } },
});
const yetiking = person({
  skin: '#eef4ff', skinLo: '#c8d8f0', ear: '#d8e4f8', top: '#e8f0ff', topHi: '#ffffff', topLo: '#b8c8e0', pants: '#d8e4f4', shoes: '#4a6aa0', hand: '#8aa4d0',
  back: (g, f) => { P(g, [16, 50, 64, 50, 72, 96 - (f ? 2 : 0), 8, 96 + (f ? 2 : 0)], '#2a5ab0'); P(g, [18, 52, 62, 52, 66, 90, 14, 90], '#3a7ad8'); },
  body: (g) => { R(g, 22, 50, 36, 5, '#ffffff'); for (let x = 24; x < 58; x += 6) R(g, x, 51, 2, 2, '#1a1a1a'); E(g, 40, 66, 5, 5, '#7ae0ff'); R(g, 39, 62, 2, 8, '#c0f4ff'); },
  face: yetiFace,
  hair: (g) => { yetiFur(g); R(g, 26, 10, 28, 6, '#7ae0ff'); for (const x of [26, 33, 40, 47]) P(g, [x, 10, x + 3.5, x === 40 ? -2 : 2, x + 7, 10], '#a8f0ff'); R(g, 38, 11, 4, 3, '#ff5ab0'); R(g, 26, 15, 28, 1, '#3aa8d8'); },
});

// ───────── Barnold: Wonders Run bosses (his own six, the last is the Emperor who came back) ─────────
const mummyBags = person({ // Pyramids of Giza
  skin: '#e8dcc0', skinLo: '#c8b898', ear: '#d8ccb0', top: '#d8ccb0', topHi: '#f0e8d0', topLo: '#a89878', pants: '#c8bca0', shoes: '#8a7a5a', hand: '#e8dcc0',
  back: (g, f) => { P(g, [12, 68, 3, 74 + f * 4, 6, 77 + f * 4, 13, 72], '#e8dcc0'); P(g, [68, 64, 78, 70 - f * 3, 76, 73 - f * 3, 67, 69], '#e8dcc0'); },
  body: (g) => {
    for (let y = 54; y < 80; y += 5) R(g, 19, y, 42, 1, '#b0a080');
    for (let y = 56; y < 80; y += 7) R(g, 24, y, 10, 1, '#f8f0dc');
    R(g, 47, 59, 7, 15, '#ffffff'); for (let y = 61; y < 72; y += 2) R(g, 48, y, 5, 1, '#9a9a9a'); R(g, 47, 73, 7, 1, '#d8d8d8');
    E(g, 34, 57, 4, 3, '#ffcf3a'); E(g, 34, 57, 2, 1.5, '#3a8ad8');
  },
  face: (g, f) => {
    R(g, 23, 27, 34, 2, '#c8b898'); R(g, 23, 43, 34, 2, '#c8b898'); R(g, 25, 31, 6, 1, '#f8f0dc'); R(g, 48, 40, 7, 1, '#f8f0dc');
    R(g, 29, 34, 8, 5, '#1a1a10'); R(g, 43, 34, 8, 5, '#1a1a10'); R(g, 32, 36, 2, 2, '#7aff5a'); R(g, 46, 36, 2, 2, '#7aff5a');
    R(g, 35, 47, 10, f ? 4 : 2, '#2a1a10'); R(g, 36, 47, 2, 1, '#e8dcc0'); R(g, 42, 47, 2, 1, '#e8dcc0');
  },
  hair: (g) => {
    P(g, [19, 26, 18, 56, 27, 56, 27, 26], '#ffcf3a'); P(g, [61, 26, 62, 56, 53, 56, 53, 26], '#ffcf3a');
    for (let y = 29; y < 56; y += 4) { R(g, 18, y, 9, 2, '#2a5ab0'); R(g, 53, y, 9, 2, '#2a5ab0'); }
    E(g, 40, 18, 20, 9, '#ffcf3a'); R(g, 20, 18, 40, 8, '#ffcf3a');
    for (let x = 21; x < 60; x += 4) R(g, x, 12, 2, 14, '#2a5ab0');
    R(g, 20, 25, 40, 2, '#c8960a'); R(g, 38, 8, 4, 7, '#2a5ab0'); E(g, 40, 8, 3, 2, '#2a5ab0'); R(g, 39, 7, 1, 1, '#ff3a3a');
  },
  ex: (g, f) => { E(g, 67, 84 + f, 7, 7, '#c8a060'); R(g, 64, 76 + f, 6, 2, '#8a6a3a'); R(g, 66, 80 + f, 2, 8, '#2a7a2a'); R(g, 64, 82 + f, 6, 1, '#2a7a2a'); R(g, 64, 85 + f, 6, 1, '#2a7a2a'); },
});
const tollTroll = person({ // The Great Wall
  skin: '#6a8aa0', skinLo: '#4a6a80', ear: '#5a7a90', top: '#e8b02a', topHi: '#ffd86a', topLo: '#a07010', pants: '#3a3a4a', shoes: '#2a2a2a', hand: '#6a8aa0',
  body: (g) => {
    R(g, 19, 60, 42, 3, '#e8e8f0'); R(g, 30, 52, 3, 26, '#e8e8f0'); R(g, 47, 52, 3, 26, '#e8e8f0');
    R(g, 33, 65, 14, 11, '#5a5a66'); R(g, 33, 65, 14, 1, '#8a8a96'); R(g, 36, 67, 8, 1, K); E(g, 40, 72, 2.5, 2.5, '#ffcf3a'); R(g, 39, 71, 1, 2, '#a0700a');
  },
  face: (g, f) => {
    angryFace(g, f); E(g, 40, 40, 6, 4.5, '#4a6a80'); R(g, 37, 41, 2, 1, '#2a3a4a'); R(g, 42, 41, 2, 1, '#2a3a4a');
    P(g, [32, 49, 34, 40, 36, 49], '#f0e8d0'); P(g, [44, 49, 46, 40, 48, 49], '#f0e8d0'); R(g, 27, 39, 2, 2, '#4a6a80'); R(g, 51, 30, 2, 2, '#4a6a80');
  },
  hair: (g) => {
    R(g, 19, 22, 5, 12, '#5a4a30'); R(g, 56, 22, 5, 12, '#5a4a30');
    E(g, 40, 17, 17, 7, '#2a3a6a'); R(g, 23, 15, 34, 8, '#2a3a6a'); R(g, 22, 21, 36, 3, '#1a2a4a'); R(g, 40, 22, 22, 3, '#1a2a4a');
    R(g, 31, 15, 18, 5, '#e8e8f0'); R(g, 32, 16, 2, 3, '#2a3a6a'); R(g, 35, 16, 3, 3, '#2a3a6a'); R(g, 36, 17, 1, 1, '#e8e8f0'); R(g, 39, 16, 1, 3, '#2a3a6a'); R(g, 39, 18, 2, 1, '#2a3a6a'); R(g, 43, 16, 1, 3, '#2a3a6a'); R(g, 43, 18, 2, 1, '#2a3a6a');
  },
  ex: (g, f) => { // the toll gate arm, swung up on frame 1
    g.save(); g.translate(65, 78); g.rotate(f ? -2.0 : -1.25);
    R(g, -3, -3, 6, 6, '#3a3a44'); for (let i = 0; i < 6; i++) R(g, 2 + i * 6, -2, 6, 4, i % 2 ? '#e8e8f0' : '#d8303a'); E(g, 39, 0, 2.5, 2.5, '#ffcf3a');
    g.restore(); steam(g, f);
  },
});
const goldtooth = person({ // Colosseum of Coins
  skin: '#7ac04a', skinLo: '#5aa03a', ear: '#6ab03a', top: '#8a5a2a', topHi: '#b07a3a', topLo: '#5a3818', pants: '#5a3818', shoes: '#3a2410', hand: '#7ac04a',
  body: (g) => {
    P(g, [26, 54, 54, 54, 50, 70, 30, 70], '#d8b048'); P(g, [28, 55, 40, 55, 38, 68, 31, 68], '#ffe08a'); R(g, 39, 55, 2, 14, '#a07010');
    R(g, 20, 75, 40, 3, '#3a2410'); E(g, 40, 76, 3, 2, '#ffcf3a'); for (let x = 22; x < 58; x += 5) R(g, x, 78, 3, 7, '#8a5a2a');
  },
  face: (g, f) => {
    P(g, [27, 30, 37, 33, 37, 35, 27, 32], '#1a3a0a'); P(g, [53, 30, 43, 33, 43, 35, 53, 32], '#1a3a0a');
    R(g, 30, 35, 6, 3, '#ffe23a'); R(g, 44, 35, 6, 3, '#ffe23a'); R(g, 32, 35, 2, 3, K); R(g, 46, 35, 2, 3, K); E(g, 42, 41, 4, 3, '#5aa03a');
    R(g, 30, 45, 20, f ? 6 : 4, '#1a3a0a'); for (let x = 31; x < 49; x += 3) R(g, x, 45, 2, f ? 3 : 2, '#ffcf3a'); R(g, 34, 45, 1, 1, '#fff8c0');
  },
  hair: (g) => {
    for (let x = 27; x < 54; x += 3) R(g, x, 1 + Math.abs(x - 40) * 0.25, 3, 11, x % 2 ? '#d8303a' : '#ff5a4a');
    E(g, 40, 20, 19, 9, '#d8b048'); R(g, 21, 19, 38, 6, '#d8b048'); E(g, 34, 15, 6, 3, '#ffe08a');
    R(g, 21, 24, 38, 2, '#a07010'); R(g, 20, 24, 6, 18, '#d8b048'); R(g, 54, 24, 6, 18, '#d8b048'); R(g, 21, 26, 2, 14, '#ffe08a');
    P(g, [21, 18, 13, 8, 19, 26], '#7ac04a'); P(g, [59, 18, 67, 8, 61, 26], '#7ac04a');
  },
  ex: (g, f) => {
    E(g, 13, 72 + f, 11, 13, '#a07010'); E(g, 13, 72 + f, 9, 11, '#d8b048'); E(g, 11, 68 + f, 3, 3, '#ffe08a'); E(g, 13, 72 + f, 3.5, 3.5, '#ffcf3a'); R(g, 12, 70 + f, 2, 4, '#a07010');
    g.save(); g.translate(65, 78); g.rotate(f ? -2.3 : -1.4); R(g, -2, -2, 7, 4, '#5a3818'); R(g, 5, -3, 2, 6, '#d8b048'); P(g, [7, -2, 26, -2, 30, 0, 26, 2, 7, 2], '#c8ced8'); R(g, 8, -2, 18, 1, '#ffffff'); g.restore();
  },
});
const loanShark = person({ // Gator Gulch
  skin: '#7a96b0', skinLo: '#e8eef4', ear: '#6a86a0', top: '#2a2a34', topHi: '#44444e', topLo: '#16161e', pants: '#2a2a34', shoes: '#0a0a0a', hand: '#7a96b0',
  body: (g) => {
    P(g, [34, 52, 46, 52, 40, 70], '#f0f0f0'); R(g, 39, 53, 2, 3, '#a01a2a'); P(g, [39, 56, 41, 56, 42, 68, 40, 70, 38, 68], '#d8303a');
    P(g, [32, 52, 36, 52, 40, 70, 30, 62], '#16161e'); P(g, [48, 52, 44, 52, 40, 70, 50, 62], '#16161e'); R(g, 49, 58, 6, 2, '#ffcf3a');
  },
  face: (g, f) => {
    R(g, 29, 33, 5, 5, K); R(g, 46, 33, 5, 5, K); R(g, 30, 34, 1, 1, '#fff'); R(g, 47, 34, 1, 1, '#fff'); P(g, [27, 30, 35, 32, 35, 33, 27, 32], '#4a6680'); P(g, [53, 30, 45, 32, 45, 33, 53, 32], '#4a6680');
    for (const x of [24, 27, 53, 56]) R(g, x, 38, 1, 6, '#5a7690');
    R(g, 26, 43, 28, f ? 8 : 5, '#3a0a14'); for (let x = 26; x < 53; x += 3) P(g, [x, 43, x + 3, 43, x + 1.5, 46.5], '#fff'); if (f) for (let x = 27; x < 53; x += 3) P(g, [x, 51, x + 3, 51, x + 1.5, 48], '#fff');
  },
  hair: (g) => { E(g, 40, 19, 16, 5, '#6a86a0'); P(g, [30, 20, 40, 7, 52, 0, 49, 9, 50, 20], '#7a96b0'); P(g, [34, 19, 42, 9, 50, 3, 46, 19], '#9ab4cc'); R(g, 25, 20, 30, 1, '#9ab4cc'); },
  ex: (g, f) => {
    R(g, 59, 80 - f, 15, 11, '#6a3a1a'); R(g, 59, 80 - f, 15, 2, '#8a5a2a'); R(g, 63, 77 - f, 7, 3, '#3a2410'); R(g, 65, 78 - f, 3, 1, '#6a3a1a'); R(g, 65, 84 - f, 3, 3, '#ffcf3a');
    R(g, 6, 74 + f, 9, 11, '#f4f0e0'); for (let y = 76; y < 84; y += 2) R(g, 7, y + f, 7, 1, '#8a8a8a'); R(g, 8, 83 + f, 5, 1, '#3a5ad8');
  },
});
function piggyBank(g, f) { // 96x72 Toadstool Bog: a giant angry piggy bank that spits coins
  const a = f ? 1 : 0;
  for (const [x, y, d] of [[18, 56, -a], [34, 58, a], [56, 58, -a], [70, 56, a]]) { R(g, x, y, 10, 12 + d, '#e87a9a'); R(g, x, y + 10 + d, 10, 3, '#8a3a4a'); R(g, x + 4, y + 10 + d, 1, 3, '#5a1a2a'); }
  g.strokeStyle = '#e87a9a'; g.lineWidth = 3; g.beginPath(); g.arc(9, 36, 5, 0.3, 5.2); g.stroke(); g.beginPath(); g.moveTo(13, 38); g.lineTo(16, 40); g.stroke();
  E(g, 48, 41, 38, 24, '#ff9ab8'); E(g, 50, 56, 30, 8, '#e87a9a'); E(g, 40, 30, 24, 9, '#ffc0d4'); E(g, 34, 27, 8, 3, '#ffe0ea');
  for (const [x, y] of [[26, 48], [60, 32], [46, 52]]) { E(g, x, y, 3, 2, '#ffcf3a'); R(g, x - 1, y - 1, 1, 1, '#fff3a0'); }
  R(g, 38, 17, 22, 4, '#c86a8a'); R(g, 39, 18, 20, 2, K); if (f) { E(g, 49, 12, 4, 2.5, '#ffcf3a'); E(g, 44, 7, 3, 2, '#ffd84a'); E(g, 54, 5, 3, 2, '#ffd84a'); } else E(g, 49, 15, 4, 2, '#ffcf3a');
  P(g, [66, 22, 71, 9, 77, 24], '#ff9ab8'); P(g, [68, 21, 71, 13, 74, 22], '#e87a9a');
  E(g, 86, 44, 9, 10, '#ff8aaa'); E(g, 88, 43, 5, 6, '#ffb0c8'); R(g, 84, 40, 2, 5, '#a03a5a'); R(g, 89, 40, 2, 5, '#a03a5a');
  R(g, 72, 33, 5, 5, '#fff'); R(g, 74, 34, 2, 4, K); P(g, [69, 30, 80, 33, 80, 31, 69, 27], '#8a3a4a');
  R(g, 74, 54, 12, f ? 5 : 3, '#5a0a14'); R(g, 75, 54, 2, 1, '#fff'); R(g, 82, 54, 2, 1, '#fff');
}
const emperorFace = (g, f) => {
  E(g, 33, 37, 6, 4, '#8a7a84'); E(g, 47, 37, 6, 4, '#8a7a84');
  R(g, 30, 35, 6, 3, '#ffd23a'); R(g, 44, 35, 6, 3, '#ffd23a'); R(g, 32, 35, 2, 3, '#d8301a'); R(g, 46, 35, 2, 3, '#d8301a');
  P(g, [27, 30, 37, 33, 37, 34, 27, 32], '#7a6a6a'); P(g, [53, 30, 43, 33, 43, 34, 53, 32], '#7a6a6a');
  R(g, 33, 26, 14, 1, '#a89888'); R(g, 35, 28, 10, 1, '#a89888'); L(g, 27, 41, 31, 47, '#a89888'); L(g, 53, 41, 49, 47, '#a89888'); L(g, 29, 40, 32, 43, '#a89888'); L(g, 51, 40, 48, 43, '#a89888');
  P(g, [38, 38, 42, 38, 43, 43, 37, 43], '#c8bcb0');
  if (f) { E(g, 40, 47.5, 7, 3.5, '#2a0a1a'); R(g, 35, 45, 2, 2, '#e8dcae'); R(g, 43, 45, 2, 2, '#e8dcae'); R(g, 39, 49, 2, 1, '#e8dcae'); }
  else { P(g, [33, 46, 47, 45, 46, 48, 34, 48], '#2a0a1a'); R(g, 36, 46, 2, 1, '#e8dcae'); R(g, 42, 46, 2, 1, '#e8dcae'); }
};
const zap = (g, x, y, dx, n, c) => { let px = x, py = y; for (let i = 0; i < n; i++) { const nx = px + dx * (3 + (i % 3)), ny = py + ((i * 7) % 7) - 3; L(g, px, py, nx, ny, c, 1.5); px = nx; py = ny; } };
const emperor = person({ // The Dark Throne: Emperor Palpatax, back from somewhere
  skin: '#d8cec2', skinLo: '#b8aa9c', ear: '#1e1a28', top: '#1e1a28', topHi: '#2e2a3a', topLo: '#0e0a14', pants: '#0e0a14', shoes: '#0a0a0a', hand: '#c8beb4',
  back: (g, f) => { P(g, [16, 48, 64, 48, 75, 99, 5, 99], '#16121e'); P(g, [22, 60, 26, 99, 18, 99], '#221c2c'); P(g, [58, 60, 62, 99, 54, 99], '#221c2c'); R(g, 5, 97 + (f ? 0 : 1), 70, 2, '#0a0812'); },
  body: (g) => { R(g, 39, 52, 2, 30, '#0a0812'); P(g, [30, 52, 40, 64, 50, 52], '#0a0812'); E(g, 40, 53, 4, 2.5, '#ffcf3a'); R(g, 39, 52, 2, 2, '#a0700a'); },
  face: emperorFace,
  hair: (g) => {
    P(g, [19, 44, 17, 24, 24, 10, 40, 5, 56, 10, 63, 24, 61, 44, 57, 32, 54, 22, 40, 17, 26, 22, 23, 32], '#1e1a28');
    P(g, [24, 32, 26, 22, 40, 17, 54, 22, 56, 32, 52, 25, 40, 21, 28, 25], '#0a0812');
    P(g, [17, 24, 19, 44, 25, 56, 14, 56], '#1e1a28'); P(g, [63, 24, 61, 44, 55, 56, 66, 56], '#1e1a28');
    R(g, 26, 9, 10, 1, '#3a3448'); P(g, [24, 12, 30, 8, 26, 16], '#2e2a3a');
  },
  ex: (g, f) => {
    const c = f ? '#e0d8ff' : '#a898ff', n = f ? 6 : 3;
    zap(g, 11, 79, -1, n, c); zap(g, 11, 82, -1, n - 1, '#ffffff'); zap(g, 69, 79, 1, n, c); zap(g, 69, 82, 1, n - 1, '#ffffff');
    E(g, 15, 79, 6, 5.5, f ? '#b8a8ff55' : '#8a7aff33'); E(g, 65, 79, 6, 5.5, f ? '#b8a8ff55' : '#8a7aff33');
    if (f) for (const [x, y] of [[8, 70], [72, 72], [4, 86], [76, 88]]) { R(g, x, y, 2, 2, '#ffffff'); R(g, x - 1, y + 1, 4, 1, '#b8a8ff'); }
  },
});

// ───────── holidays: the Christmas Lair ─────────
function xelf(g, f) { // 14x18 naughty elf with a candy cane club
  const a = f ? 1 : 0;
  R(g, 4, 15, 2, 3 - a, '#e03c32'); R(g, 8, 15, 2, 2 + a, '#e03c32'); R(g, 3, 17, 3, 1, '#ffd24c'); R(g, 8, 17, 3, 1, '#ffd24c');
  P(g, [3, 15, 5, 9, 9, 9, 11, 15], '#2c9a4a'); R(g, 4, 12, 6, 1, K); R(g, 6, 12, 2, 1, '#ffd24c');
  P(g, [3, 7, 0, 5, 3, 9], '#f3c596'); P(g, [11, 7, 14, 5, 11, 9], '#f3c596'); E(g, 7, 7.5, 4, 3, '#f3c596');
  P(g, [3, 6, 6, 1, 11, 0, 9, 3, 11, 6], '#2c9a4a'); R(g, 3, 5, 8, 1, '#e03c32'); R(g, 10, 0, 2, 2, '#ffd24c');
  R(g, 5, 7, 1, 2, K); R(g, 8, 7, 1, 2, K); R(g, 4, 6, 2, 1, '#5a3420'); R(g, 8, 6, 2, 1, '#5a3420'); R(g, 6, 9, 3, 1, '#93202c');
  for (let i = 0; i < 4; i++) R(g, 12, 6 + a + i * 2, 1.6, 2, i % 2 ? '#e03c32' : '#fbf6ea'); R(g, 11, 5 + a, 2, 1, '#e03c32');
}
function xginger(g, f) { // 16x18 gingerbread man, one bite missing
  const a = f ? 1 : 0, c = '#c8783a', d = '#8a4a20';
  R(g, 4, 13, 3, 5 - a, c); R(g, 9, 13, 3, 4 + a, c); E(g, 8, 11, 4, 4, c); L(g, 4, 10, 1, 8 + a * 3, c, 3); L(g, 12, 10, 15, 11 - a * 3, c, 3); E(g, 8, 5, 5, 4.6, c);
  E(g, 12.6, 1.6, 2, 2, K); R(g, 4, 2, 4, 1, '#e8a060'); R(g, 4, 16 - a, 3, 1, '#fff'); R(g, 9, 16, 3, 1, '#fff');
  R(g, 5, 4, 2, 2, '#fff'); R(g, 9, 4, 2, 2, '#fff'); R(g, 6, 5, 1, 1, K); R(g, 9, 5, 1, 1, K); R(g, 5, 7, 6, 1, '#fff'); R(g, 6, 8, 4, 1, d);
  R(g, 7, 10, 2, 1.4, '#e03c32'); R(g, 7, 13, 2, 1.4, '#5cc44c');
}
function xsnow(g, f) { // 18x22 grumpy snowman
  const a = f ? 1 : 0;
  E(g, 9, 17 + a * 0.4, 7, 5 - a * 0.4, '#e4eef8'); E(g, 9, 18.6, 6, 3, '#b8cce0'); E(g, 9, 10 + a, 5, 4.4, '#fbf6ea');
  L(g, 4, 15, 0, 11 - a, '#5a3420', 1.4); L(g, 14, 15, 18, 10 + a, '#5a3420', 1.4);
  R(g, 5, 4 + a, 8, 2, K); R(g, 6, 0 + a, 6, 5, '#3c3446'); R(g, 6, 3 + a, 6, 1, '#e03c32');
  R(g, 6, 8 + a, 2, 2, K); R(g, 10, 8 + a, 2, 2, K); R(g, 5, 7 + a, 3, 1, K); R(g, 10, 7 + a, 3, 1, K); P(g, [9, 10 + a, 14, 11 + a, 9, 12 + a], '#f5852a');
  R(g, 5, 13 + a, 8, 2, '#e03c32'); R(g, 11, 14 + a, 2, 4, '#93202c'); R(g, 8, 16, 1, 1, K); R(g, 8, 19, 1, 1, K);
}
function xbear(g, f) { // 28x28 giant toy bear, stitched up and cross
  const a = f ? 1 : 0, c = '#a8703c', d = '#6a4020', h = '#d09a5a';
  E(g, 9, 25, 4, 3 - a * 0.5, d); E(g, 19, 25, 4, 2.5 + a * 0.5, d); E(g, 14, 18, 9, 8, c); E(g, 14, 19, 5.6, 5.6, h);
  E(g, 4, 17 - a * 2, 3.4, 4.6, c); E(g, 24, 15 + a * 2, 3.4, 4.6, c);
  E(g, 7, 3, 3, 3, c); E(g, 21, 3, 3, 3, c); E(g, 7, 3, 1.5, 1.5, h); E(g, 21, 3, 1.5, 1.5, h); E(g, 14, 8, 8.4, 7, c); E(g, 14, 10.6, 4, 3, h);
  R(g, 12.6, 8.6, 3, 2, K); R(g, 9, 6, 3, 3, K); R(g, 10, 6, 1, 1, '#fff'); L(g, 16, 5, 19, 9, K, 1.2); L(g, 19, 5, 16, 9, K, 1.2); L(g, 11, 12.6, 17, 12, K, 1);
  R(g, 7, 14, 14, 2.4, '#e03c32'); P(g, [14, 15, 9, 12.6, 9, 18], '#e03c32'); P(g, [14, 15, 19, 12.6, 19, 18], '#e03c32'); R(g, 13, 14, 2, 2, '#ffd24c');
  for (let i = 0; i < 4; i++) R(g, 18 + (i % 2), 18 + i * 2, 2, 1, K);
}

export const FOES = { ...PARTY_FOES, // the events' lairs
  xelf: [14, 18, xelf], xginger: [16, 18, xginger], xsnow: [18, 22, xsnow], xbear: [28, 28, xbear],
  bogling: [14, 16, bogling], gator: [22, 12, gator], skeeter: [16, 12, skeeter], ogre: [16, 20, ogre], bigogre: [32, 32, bigogre], bogdrake: [22, 17, bogdrake],
  bogmaw: [112, 84, bogmaw], mudjaw: [112, 84, mudjaw], emeraldwyrm: [112, 84, emeraldWyrm],
  bot: [14, 16, bot], laundry: [18, 13, laundry], drone: [18, 10, drone], owner: [14, 20, owner], mech: [32, 32, mech], sock: [20, 16, sock], heel: [20, 16, heel], note: [18, 16, note], banecat: [26, 22, banecat],
  laundrymonster: [112, 84, laundryMonster], tallady: [80, 124, tallLady], popstar: [80, 100, popstar],
  goblin: [14, 16, goblin], coins: [16, 12, coins], cashbat: [18, 10, cashbat], banker: [14, 20, banker], biggoblin: [32, 32, biggoblin], cashwing: [22, 17, cashwing], wrench: [20, 16, wrench], cruiser: [22, 16, cruiser],
  goblinking: [80, 100, goblinKing], mechanic: [80, 100, mechanic], chief: [80, 100, chief],
  mummybags: [80, 100, mummyBags], tolltroll: [80, 100, tollTroll], goldtooth: [80, 100, goldtooth], loanshark: [80, 100, loanShark], piggybank: [96, 72, piggyBank], emperor: [80, 100, emperor],
  zombie: [14, 16, zombie], ghost: [14, 14, ghost], hbat: [16, 10, hbat], zombiegirl: [14, 20, zombiegirl], bigzombie: [32, 32, bigzombie], wisp: [16, 16, wisp], squid: [18, 16, squid], giftbox: [16, 16, giftbox],
  scrooge: [80, 100, scrooge], octoqueen: [112, 84, octoQueen], grinch: [80, 100, grinch],
  bluejay: [14, 16, bluejay], hive: [16, 12, hive], bee: [16, 10, bee], cub: [14, 20, cub], bigbear: [32, 32, bigbear], crow: [22, 17, crow], owl: [20, 16, owl], hornet: [20, 16, hornet],
  grizzly: [80, 100, grizzly], yeti: [80, 100, yeti], yetiking: [80, 100, yetiking],
  mossback: [96, 64, mossback], gnarlroot: [80, 100, gnarlroot], hiss: [96, 80, hiss], chomp: [112, 56, chomp], croak: [96, 72, croak], muckmaw: [112, 96, muckmaw],
};
