// The campaign bosses as rigged puppets (rig.js): the gauntlet dragons and the six swamp bosses of the Hell Run.
// Same rules as bossart.js: p = Puppet, g = its canvas (origin between the feet, up is negative), t = seconds, e = the boss,
// f = 1 right / −1 left. Everything inside g.scale(f, 1) faces right. Each phase breaks something off, and 'dizzy' is the
// pose while its stage trick has it stunned. Each one sets e.muz = [x, y], where its shots come from (relative to its feet).
// BEASTS[key] = { draw, top (height, for labels), shed (colours of the bits knocked off at a new phase) }.
import { TAU, clamp, lerp } from './util.js';
import { R, E, P } from './sprites.js';
import { limb, bone, rope, ribbon } from './rig.js';
import { line, crack, at } from './bossart.js';

const { sin, cos, abs, max, min, PI } = Math;
const K = '#140a12';
const curve = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, q = 1 - k; return { x: q * q * q * a[0] + 3 * q * q * k * b[0] + 3 * q * k * k * c[0] + k * k * k * d[0], y: q * q * q * a[1] + 3 * q * q * k * b[1] + 3 * q * k * k * c[1] + k * k * k * d[1] }; });
const tube = (g, pts, w0, w1, c, ox = 0, oy = 0) => pts.forEach((q, i) => { const w = w0 + (w1 - w0) * (i / (pts.length - 1)); E(g, q.x + ox, q.y + oy, w, w, c); });
const cross = (g, x, y, r, c) => { line(g, [x - r, y - r, x + r, y + r], 1.6, c); line(g, [x + r, y - r, x - r, y + r], 1.6, c); };
const aimIn = (e, f) => clamp(f > 0 ? e.ang : Math.atan2(sin(e.ang), -cos(e.ang)), -1.1, 1.4); // e.ang in the flipped frame
const pose = (e) => { const S = e.state, wind = S === 'swoop' && e.st < 0.9; return { S, wind, go: S === 'swoop' && !wind && e.st < 1.7, pre: S === 'breath' && e.st < 0.9, fire: S === 'breath' && e.st >= 0.9, diz: S === 'dizzy', spit: S === 'spit' || S === 'volley', call: S === 'summon' || S === 'meteor', roots: S === 'roots' }; };
const eyeAt = (g, x, y, r, c, diz, slit = true) => { E(g, x, y, r + 1, r + 1, K); if (diz) return cross(g, x, y, r * 0.8, c); E(g, x, y, r, r, c); if (slit) R(g, x, y - r + 0.5, 1.2, r * 2 - 1, K); R(g, x - r * 0.6, y - r * 0.6, 1, 1, '#fff'); };
const crown = (g, x, y, a, w = 8, chip = false) => { g.save(); g.translate(x, y); g.rotate(a); R(g, -w, -4, w * 2, 5, '#e0a020'); R(g, -w, -4, w * 2, 2, '#ffe07a'); for (let i = -1; i <= 1; i++) { if (chip && i > 0) continue; P(g, [i * w * 0.7 - 3, -3, i * w * 0.7, -11, i * w * 0.7 + 3, -3], '#ffcf3a'); E(g, i * w * 0.7, -11, 1.3, 1.3, '#ffeeb0'); } E(g, -w * 0.45, -1.4, 1.4, 1.2, '#ff3a5a'); E(g, w * 0.45, -1.4, 1.4, 1.2, '#3a8aff'); g.restore(); };

// ───── DRAGONS ─────
// wc/wd wing, wb wing bones, bc/bd body, hd head, kind = what makes each one different
export const DRAKES = {
  dragon: { wc: '#7a1620', wd: '#560c18', wb: '#2a0508', bc: '#b02a30', bd: '#741820', belly: '#f0a040', stripe: '#c07020', hd: '#c83a38', horn: '#e8e2d0', eye: '#ffe23a', glow: '#ff8a2a', kind: 'ember' },
  dragon_frost: { wc: '#2f6f9e', wd: '#1f4e7a', wb: '#12304e', bc: '#4a9ac8', bd: '#2c6690', belly: '#dff4ff', stripe: '#9accea', hd: '#62b4dc', horn: '#f4fcff', eye: '#ffffff', glow: '#9ae8ff', kind: 'ice' },
  dragon_gold: { wc: '#b87a18', wd: '#8a5610', wb: '#4a2c08', bc: '#e0a82a', bd: '#a87014', belly: '#fff0b0', stripe: '#e0b850', hd: '#f0c040', horn: '#fff6d8', eye: '#ff4a3a', glow: '#ffe07a', kind: 'gold' },
  bogmaw: { wc: '#2f7a36', wd: '#1f5a2a', wb: '#0e3016', bc: '#3a9a3a', bd: '#1f5a24', belly: '#c8d870', stripe: '#8aa04a', hd: '#5ab84a', horn: '#d8d0a0', eye: '#ffe23a', glow: '#c8ff5a', kind: 'fish' },
  mudjaw: { wc: '#6a4624', wd: '#4a3018', wb: '#2a1a08', bc: '#8a6034', bd: '#5a3a1a', belly: '#d8b878', stripe: '#a07a40', hd: '#a87a48', horn: '#e8e2d0', eye: '#ff8a2a', glow: '#ffb05a', kind: 'mud' },
  emeraldwyrm: { wc: '#12806a', wd: '#0e5a4a', wb: '#063028', bc: '#1aa880', bd: '#0e6a54', belly: '#a8f0d0', stripe: '#5ad0a8', hd: '#3ac8a0', horn: '#ffe08a', eye: '#ff5a8a', glow: '#c0fff0', kind: 'gem' },
};
function dragon(p, g, t, e, f, C) {
  const { wind, go, pre, fire, diz, spit, call } = pose(e), loud = spit || call, hurt = e.phase > 1, rage = e.phase > 2, kd = C.kind;
  p.beat = (p.beat || 0) + p.dt * (diz ? 2 : loud ? 11 : fire ? 8 : 5.5);
  const b = sin(p.beat), by = p.spring('by', diz ? -19 : wind ? -50 : go ? -32 : -40, 80, 8) - (diz ? 0 : b * 2.5);
  const pit = p.spring('lean', go ? 0.4 : wind ? -0.32 : fire ? 0.14 : pre ? -0.24 : diz ? 0.1 + sin(t * 3) * 0.04 : clamp(p.vx * f * 0.003, -0.2, 0.25), 70, 7);
  const k = p.spring('flap', diz ? 1.7 : go ? -0.45 + sin(t * 30) * 0.06 : wind ? -1.15 : b, 220, 15), fold = p.spring('fold', go ? 0.55 : diz ? 0.35 : 0, 90, 10);
  const tail = p.chain('tail', -f * 9, by + 9, 10, 6.5, { grav: diz ? 260 : 120, wind: -f * 7 + sin(t * 2.6) * 6, flut: 7 });
  g.save(); g.scale(f, 1);
  const L = (a) => a.map((q) => ({ x: q.x * f, y: q.y })), tl = L(tail);
  // wings: shoulder, elbow, wrist and four fingers with skin between them
  const wing = (s) => {
    const [rx, ry] = at(s * 7, -9, pit, 0, by), a1 = -0.78 + k * 0.5 + fold * 0.3, a2 = a1 + 0.35 + k * 0.28, ex = rx + s * cos(a1) * 20, ey = ry + sin(a1) * 20, wx = ex + s * cos(a2) * 19, wy = ey + sin(a2) * 19;
    const tip = [34, 33, 28, 22].map((l, j) => { const a = a2 + (0.12 + j * 0.5) * (1 - fold * 0.35) + sin(p.beat - 0.6 - j * 0.3) * 0.12; return [wx + s * cos(a) * l, min(wy + sin(a) * l, 2)]; }), hip = at(s * 7, 12, pit, 0, by);
    const skin = [...tip, hip];
    for (let j = 0; j < 4; j++) { const A = skin[j], B = skin[j + 1], mx = (A[0] + B[0]) / 2 + (wx - (A[0] + B[0]) / 2) * 0.26, my = (A[1] + B[1]) / 2 + (wy - (A[1] + B[1]) / 2) * 0.26; P(g, [wx, wy, A[0], A[1], mx, my, B[0], B[1]], j % 2 ? C.wd : C.wc); if (j === 3) P(g, [wx, wy, B[0], B[1], rx, ry, ex, ey], C.wc); }
    if (hurt) { g.globalCompositeOperation = 'destination-out'; const tr = (A, q, w) => { const x = lerp(wx, A[0], q), y = lerp(wy, A[1], q); P(g, [x - 1, y, x + s * w, y + w * 1.6, x - s * w * 0.6, y + w * 1.9], '#000'); }; tr(tip[1], 0.62, 4); tr(tip[2], 0.5, 3); if (rage) { tr(tip[0], 0.7, 5); tr(tip[3], 0.55, 5); } g.globalCompositeOperation = 'source-over'; }
    for (const q of tip) bone(g, wx, wy, q[0], q[1], 1.6, C.wb);
    bone(g, rx, ry, ex, ey, 4.5, C.bd); bone(g, ex, ey, wx, wy, 3.5, C.bd); P(g, [wx - s * 2, wy, wx + s * 2, wy - 8, wx + s * 3, wy], C.horn);
    if (kd === 'ice') for (const q of [tip[0], tip[1]]) P(g, [q[0] - 2, q[1] - 1, q[0] + s * 5, q[1] + 3, q[0], q[1] + 5], '#f4fcff');
  };
  wing(-1); wing(1);
  // tail
  tube(g, tl, 7, 2, C.bd); tube(g, tl, 4.5, 1, C.bc, 0, -1); for (let i = 1; i < 8; i += 2) P(g, [tl[i].x - 3, tl[i].y - 4, tl[i].x, tl[i].y - 10 + i * 0.5, tl[i].x + 3, tl[i].y - 4], kd === 'ice' ? '#f4fcff' : C.horn);
  { const a = tl[7], q = tl[9], r = Math.atan2(q.y - a.y, q.x - a.x); g.save(); g.translate(q.x, q.y); g.rotate(r); P(g, [-3, 0, 2, -7, 13, 0, 2, 7], kd === 'ice' ? '#dff4ff' : C.belly); g.restore(); }
  // legs: hang and trail in the air, brace on the ground
  const leg = (s, c1, c2) => { const [hx, hy] = at(s * 7 - 2, 10, pit, 0, by), X = p.spring('lx' + s, diz ? s * 17 : s * 8 - p.vx * f * 0.06 - (go ? 16 : 0), 90, 7), Y = p.spring('ly' + s, diz ? -3 : min(-3, by + (go ? 18 : wind ? 22 : 29)), 90, 7); const [x, y] = limb(g, hx, hy, X, Y, 12, 12, -0.9, 7, c1, c2, c2); for (const q of [-3, 1, 5]) P(g, [x + q - 2, y, x + q + 2, y, x + q + 2, y + 5], C.horn); };
  leg(-1, C.bd, C.bd);
  // body
  g.save(); g.translate(0, by); g.rotate(pit);
  E(g, 0, 0, 15, 18, C.bd); E(g, 1, -1, 14, 17, C.bc); E(g, 5, 2, 9, 14, C.belly); for (let i = 0; i < 6; i++) R(g, -2, -9 + i * 4, 15, 1, C.stripe);
  E(g, -6, -8, 5, 4, C.hd);
  if (kd === 'ember' && rage) { crack(g, t, [-9, -10, -5, -4, -9, 2, -4, 8]); crack(g, t, [9, -11, 5, -5, 10, 1]); }
  if (kd === 'gold') { E(g, 6, -4, 4, 4, '#a87014'); E(g, 6, -4, 3, 3, hurt ? '#5a2a3a' : '#ff3a5a'); R(g, 5, -6, 1, 1, '#fff'); if (rage) crack(g, t, [-10, -8, -6, -2, -10, 4, -6, 9], '#fff6c0'); }
  if (kd === 'ice' && rage) crack(g, t, [-9, -10, -5, -4, -9, 2, -4, 8], '#ffffff');
  if (kd === 'fish') for (const [x, y] of [[-9, -10], [-4, 6], [-11, 2]]) { R(g, x, y, 6, 2, '#2a7a2a'); R(g, x + 1, y + 2, 1, 4, '#2a7a2a'); R(g, x + 4, y + 2, 1, 3, '#2a7a2a'); }
  if (kd === 'mud') for (const [x, y, h] of [[-10, 4, 6], [-3, 10, 8], [6, 12, 5]]) { R(g, x, y, 3, h + sin(t * 2 + x) * 2, '#4a2a10'); E(g, x + 1.5, y + h + sin(t * 2 + x) * 2, 2, 2, '#4a2a10'); }
  if (kd === 'gem') for (const [x, y] of [[-9, -6], [-5, 5], [-10, 8]]) { P(g, [x, y + 3, x + 3, y, x + 6, y + 3, x + 3, y + 7], '#5ad0c8'); P(g, [x, y + 3, x + 3, y, x + 3, y + 7], '#c0fff0'); }
  g.restore(); leg(1, C.bd, C.bc);
  if (kd === 'gem' && !hurt) { const [bx, yy] = at(8, 22, pit, 0, by); R(g, bx - 9, yy, 18, 13, '#b02030'); R(g, bx - 9, yy, 18, 3, '#ff6a6a'); R(g, bx - 6, yy + 5, 12, 5, '#3a6ad0'); R(g, bx - 3, yy + 6, 6, 3, '#ffcf3a'); } // his sealed box, until you knock it loose
  // neck and head: the head is thrown by springs and the neck follows
  const A = aimIn(e, f), want = fire ? [12 + cos(A) * 24, by - 20 + sin(A) * 20] : pre ? [6, by - 38] : wind ? [8, by - 34] : go ? [40, by - 12] : call ? [14, by - 45] : spit ? [18 + sin(t * 13) * 5, by - 36] : diz ? [31, -9] : [23, by - 31 + sin(t * 2.2) * 2];
  const hx = p.spring('hx', want[0], 95, 9), hy = p.spring('hy', want[1], 95, 9), ha = p.spring('head', fire ? A : call ? -0.75 : pre ? -0.35 : go ? 0.12 : wind ? 0.3 : diz ? 0.45 + sin(t * 3) * 0.1 : 0.12 + sin(t * 1.7) * 0.07, 100, 8), jaw = p.spring('jaw', fire ? 0.85 : call ? 0.7 : spit ? 0.45 + sin(t * 20) * 0.15 : go ? 0.55 : wind ? 0.25 : diz ? 0.5 : 0.1 + max(0, sin(t * 2.2)) * 0.08, 200, 12);
  const [n0, n1] = at(5, -13, pit, 0, by), nk = curve([n0, n1], [n0 + 6, n1 - 14], [hx - 16, hy + 5], [hx - 5, hy + 1], 10);
  tube(g, nk, 9, 6, C.bd); tube(g, nk, 7.5, 5, C.bc, 0, -1); tube(g, nk, 4, 2.6, C.belly, 3, 3); for (let i = 1; i < 10; i += 2) { const q = nk[i]; P(g, [q.x - 6, q.y - 2, q.x - 11, q.y - 8, q.x - 2, q.y - 7], kd === 'ice' ? '#f4fcff' : C.horn); }
  g.save(); g.translate(hx, hy); g.rotate(ha);
  P(g, [-5, -6, -22, -17, -10, -2], C.bd); // far horn
  for (const i of [0, 1, 2]) P(g, [-6, -1 + i * 3, -15 - i, 1 + i * 5 + sin(t * 9 + i) * 1.4, -4, 4 + i * 2], C.wc); // frill
  g.save(); g.translate(-3, 2); g.rotate(jaw); P(g, [-2, -1, 17, 0, 15, 4, 2, 6], C.bd); R(g, 0, 0, 14, 1, '#8a1a2a'); for (const x of [6, 10, 14]) P(g, [x - 1.5, 0, x + 1.5, 0, x, -3], '#fff'); if (kd === 'mud') for (const x of [3, 8, 12]) R(g, x, 3, 2, 5 + sin(t * 3 + x) * 1.5, '#4a2a10'); if (kd === 'ice' && !hurt) for (const x of [3, 7, 11]) P(g, [x - 1.5, 4, x + 1.5, 4, x, 11], '#f4fcff'); g.restore();
  if (fire || pre || spit || go) { const r = fire ? 5 + sin(t * 40) : 3; E(g, 7, 4, r + 2, r * 0.8, C.glow); E(g, 6, 4, r, r * 0.5, '#fff'); }
  if (kd === 'fish' && !fire && !spit && !hurt) { g.save(); g.translate(11, 4); g.rotate(1.3 + sin(t * 16) * 0.14); E(g, 4, 0, 8, 4, '#5ab0e0'); E(g, 4, -1, 6, 2, '#c8e8ff'); P(g, [11, 0, 17, -4, 17, 4], '#3a8ac0'); R(g, -1, -1, 1, 1, K); g.restore(); }
  P(g, [-10, -6, 1, -10, 8, -7, 18, -4, 20, 0, 18, 2, 6, 3, -9, 4], C.hd); P(g, [-9, -1, 6, 0, 18, 0, 18, 2, 6, 3, -9, 4], C.bc); R(g, 15, -4, 2, 1, K); for (const x of [8, 12, 16]) P(g, [x - 1.5, 2, x + 1.5, 2, x, 5], '#fff');
  if (!hurt) P(g, [-2, -8, -17, -21, -20, -19, -8, -4], C.horn); else P(g, [-2, -8, -8, -14, -11, -11, -8, -4], C.horn); // near horn snaps in phase 2
  eyeAt(g, 3, -5, 2.4, rage ? '#ff5a2a' : C.eye, diz); if (!diz) P(g, [-3, -10, 8, -7, 8, -5.6, -3, -7.4], K);
  if (kd === 'ice') for (const [x, h] of [[-7, 8], [-2, 11], [3, 7]]) if (!rage || x !== -2) P(g, [x - 2.5, -8, x, -8 - h, x + 2.5, -8], '#dff4ff');
  if (kd === 'gold' && !rage) crown(g, -2, -9, -0.15 + p.spring('hat', -pit * 0.5, 60, 4), 6, hurt);
  if (kd === 'mud') for (let i = 0; i < 4; i++) P(g, [-9 + i * 4, -8, -13 + i * 4, -21 + abs(i - 1.5) * 2 + sin(t * 4 + i), -6 + i * 4, -9], i % 2 ? '#ffcf3a' : '#4aa04a');
  g.restore(); g.restore();
  e.muz = [f * (hx + cos(ha + 0.2) * 17), hy + sin(ha + 0.2) * 17];
  return { sx: go ? 1.06 : 1, sy: go ? 0.95 : 1 };
}

// ───── MOSSBACK: a snapping turtle under a boulder of a garden. He tucks in to spin, and flips onto his back ─────
function mossback(p, g, t, e, f) {
  const { wind, go, pre, fire, diz, spit, call, roots } = pose(e), tuck = wind || go, rage = e.phase > 2;
  p.turn = go ? (p.turn || 0) + p.dt * 17 : wind ? (p.turn || 0) + p.dt * 17 * min(1, e.st) : (p.turn || 0) * (1 - min(1, p.dt * 6)); if (!tuck && p.turn > TAU) p.turn %= TAU;
  const flip = p.spring('flip', diz ? PI : 0, 60, 7), by = p.spring('by', diz ? -22 : tuck ? -15 : call ? -30 : -24, 120, 9) + sin(t * 2) * 0.8 - sin(clamp(flip / PI, 0, 1) * PI) * 22, tilt = p.spring('lean', go ? sin(t * 30) * 0.05 : roots ? (e.st < 0.3 ? -0.3 : 0.1) : spit ? -0.1 : clamp(p.vx * f * 0.002, -0.1, 0.1), 110, 9);
  const homes = [[-27, 0], [20, 0], [-14, 4], [30, 4]].map(([x, y]) => [x * f, y]), feet = p.feet(homes, 13, 6, 7), up = flip > 1;
  g.save(); g.scale(f, 1);
  const leg = (i, c1, c2) => { if (tuck || up) return; const [x, y, l] = feet[i], X = x * f, Y = y - l; limb(g, homes[i][0] * f * 0.8, by + 6, X, Y - 3, 10, 12, -0.8, 10, c1, c2); R(g, X - 6, Y - 5, 13, 5, c2); for (const q of [-5, -1, 3]) P(g, [X + q, Y - 1, X + q + 3, Y - 1, X + q + 2, Y + 2], '#e8e2c0'); };
  leg(0, '#3e4a1e', '#4a5a22'); leg(1, '#3e4a1e', '#4a5a22');
  // head on a long wrinkly neck
  const ext = p.spring('ext', tuck ? 0 : diz ? 0.9 : fire || spit ? 1.35 : pre ? 0.6 : 1, 130, 11), hy0 = p.spring('hy', diz ? 12 : call ? -26 : pre ? -18 : spit ? -10 : -6 + sin(t * 2) * 1.5, 100, 9), jaw = p.spring('jaw', fire || spit ? 0.7 : call ? 0.8 : diz ? 0.6 : roots ? 0.5 : 0.05 + max(0, sin(t * 1.4)) * 0.15, 220, 12);
  const hx = 28 + ext * 25, hy = by + (diz ? 8 : hy0 + 4);
  if (ext > 0.15) {
    const nk = curve([24, by + 5], [36, by + 8], [hx - 14, hy + 6], [hx - 4, hy + 1], 8); tube(g, nk, 9, 7, '#4a5a22'); tube(g, nk, 7, 5, '#6a7a32', 0, -1); for (let i = 1; i < 8; i += 2) line(g, [nk[i].x - 1, nk[i].y - 6, nk[i].x + 1, nk[i].y + 5], 1, '#4a5a22');
    g.save(); g.translate(hx, hy); g.rotate(p.spring('head', diz ? 0.5 + sin(t * 4) * 0.15 : call ? -0.6 : 0.05, 90, 8)); g.scale(1, diz ? -1 : 1);
    g.save(); g.translate(-4, 3); g.rotate(jaw); P(g, [0, -1, 17, 0, 14, 5, 2, 5], '#b8a870'); R(g, 1, -1, 13, 1.4, '#7a1a2a'); g.restore();
    E(g, 0, -2, 11, 8, '#6a7a32'); E(g, -1, -5, 8, 4, '#8a9a42'); P(g, [6, -8, 16, -4, 20, 3, 17, 6, 15, 2, 5, 3], '#d8c890'); P(g, [15, 2, 19, 3, 17, 8], '#f0e4b8'); R(g, 13, -3, 1, 1, K);
    for (const x of [-8, -5, -2]) R(g, x, 4, 2, 4 + sin(t * 3 + x), '#7aaa3a'); // mossy beard
    eyeAt(g, 4, -5, 2.6, rage ? '#ff4a2a' : '#ff8a2a', diz); if (!diz) P(g, [-1, -10, 9, -7, 9, -5.4, -1, -8], K); g.restore();
  }
  P(g, [-32, by + 4, -46, by + 8 + sin(t * 3) * 2, -30, by + 11], '#5a6a2a');
  // the shell is a turntable: scutes slide round it when it spins
  g.save(); g.translate(0, by); g.rotate(tilt + flip);
  if (up) for (let i = 0; i < 4; i++) { const x = [-24, -10, 10, 24][i], a = sin(t * 13 + i * 2) * 6; limb(g, x, 4, x + a, 21 + cos(t * 13 + i * 2) * 3, 9, 10, i % 2 ? 0.8 : -0.8, 9, '#4a5a22', '#6a7a32'); E(g, x + a, 21, 5, 4, '#6a7a32'); }
  E(g, 0, 6, 35, 8, '#c8b870'); E(g, 0, 8, 30, 5, '#a89850');
  g.save(); g.beginPath(); g.rect(-50, -60, 100, 64); g.clip();
  E(g, 0, 4, 38, 31, '#4a5a22'); E(g, -2, 2, 34, 27, '#5e6e2c');
  const sc = [-1.25, -0.62, 0, 0.62, 1.25]; const ring = (n, y, w, h, o) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + o + p.turn, c = cos(a); if (c < 0.05) continue; const x = sin(a) * (33 + y * 0.62); E(g, x, y, w * c, h, '#46561e'); E(g, x - c, y - 1, w * c * 0.78, h * 0.72, c > 0.6 ? '#8a9a42' : '#74843a'); E(g, x - c * 2, y - 2, w * c * 0.4, h * 0.3, '#a4b456'); } };
  ring(9, -2, 10, 7, 0); ring(7, -13, 8, 5.6, 0.35); ring(5, -21, 6, 3.6, 0);
  if (e.phase > 1) { const a = sin(p.turn + 0.5) * 18; if (cos(p.turn + 0.5) > 0) { P(g, [a - 8, -20, a, -14, a + 9, -19, a + 6, -8, a - 2, -5, a - 7, -10], '#2c1a1e'); P(g, [a - 5, -16, a, -12, a + 5, -16, a + 3, -9, a - 2, -8], '#c86a6a'); } }
  if (rage) { crack(g, t, [-20, -14, -14, -8, -19, -2, -12, 3], '#c8ff5a'); crack(g, t, [24, -10, 18, -5, 23, 1], '#c8ff5a'); }
  g.restore();
  for (let i = 0; i < 14; i++) { const x = -33 + i * 5; R(g, x, 2, 3, 5 + ((i * 7) % 5) + sin(t * 3 + i) * 1.2, i % 2 ? '#5a8a2a' : '#7aaa3a'); }
  // the garden on top rides its own spring
  if (!up) { const sw = p.spring('sway', -p.vx * f * 0.003 + sin(t * 1.5) * 0.06, 45, 3); for (const [x, y, r] of [[-17, -19, 8], [12, -21, 9], [-3, -25, 8]]) { E(g, x, y, r, r * 0.62, '#2f6a22'); E(g, x - 2, y - 2, r * 0.6, r * 0.35, '#5aaa3a'); }
    g.save(); g.translate(1, -27); g.rotate(sw); if (e.phase < 3) { bone(g, 0, 2, 1, -15, 2.5, '#6a4426'); E(g, -4, -16, 7, 5, '#3a8a2e'); E(g, 6, -19, 7, 5, '#4aa038'); E(g, 1, -23, 6, 4, '#6ac04a'); E(g, 8, -20, 1.6, 1.6, '#ff8ac0'); E(g, -5, -17, 1.6, 1.6, '#ff8ac0'); } else { bone(g, 0, 2, 0, -6, 3, '#6a4426'); P(g, [-2, -5, 0, -11, 2, -5], '#8a5a36'); } g.restore();
    g.save(); g.translate(-21, -18); g.rotate(sw * 1.6 - 0.2); R(g, -1.5, -8, 3, 8, '#f0e4d0'); E(g, 0, -9, 6, 4, rage ? '#8aff5a' : '#e0402a'); E(g, -2, -10, 1.4, 1, '#fff'); E(g, 2, -9, 1.2, 1, '#fff'); g.restore(); }
  g.restore();
  leg(2, '#5a6a2a', '#6a7a32'); leg(3, '#5a6a2a', '#6a7a32');
  g.restore();
  e.muz = [f * (hx + 14), hy];
  return { sx: go ? 1.05 : 1, sy: 1 };
}

// ───── GRANNY GNARLROOT: a walking cypress. Roots for feet, boughs for arms, every leaf clump on its own spring ─────
function gnarlroot(p, g, t, e, f) {
  const { diz, spit, call, roots, fire, pre } = pose(e), rage = e.phase > 2, hurt = e.phase > 1, slam = roots && e.st > 0.25 && e.st < 1.1;
  const lean = p.spring('lean', diz ? 0.34 + sin(t * 2.4) * 0.06 : slam ? 0.24 : roots ? -0.2 : call ? -0.12 : spit ? sin(t * 16) * 0.04 : sin(t * 1.1) * 0.05 + clamp(p.vx * f * 0.002, -0.1, 0.1), 60, 6), by = p.spring('by', diz ? -14 : slam ? -15 : -19, 120, 9);
  const homes = [-30, -17, 0, 16, 29].map((x, i) => [x, i % 2 ? 3 : 0]), feet = p.feet(homes, 10, 5, 5);
  g.save(); g.scale(f, 1);
  const bark = '#5a3a1e', hi = '#7a5430', lo = '#3a2410';
  const root = (i) => { const [x, y, l] = feet[i], X = x * f, hx = (homes[i][0] * f) * 0.3, q = curve([hx, by - 2], [hx + (X - hx) * 0.3, by - 4], [X * 0.9, y - l - 12], [X, y - l - 2], 7); tube(g, q, 8, 3, i % 2 ? bark : lo); tube(g, q, 5, 1.5, i % 2 ? hi : bark, -1, -1); for (const s of [-1, 1]) P(g, [X, y - l - 4, X + s * 8, y - l + 1, X, y - l], i % 2 ? bark : lo); };
  root(0); root(4); root(2);
  const q = (x, y) => at(x, y, lean * clamp(-y / 40, 0, 1.4), 0, by); // the trunk bends more the higher you go
  const leaf = rage ? ['#8a2a14', '#d8582a', '#ffa03a'] : hurt ? ['#4a5a1a', '#7a8a2a', '#b0b040'] : ['#1f4a26', '#33752f', '#5aa844'];
  const clump = (k, x, y, r) => { const [cx, cy] = q(x, y), ox = p.spring('c' + k, -p.vx * f * 0.05 + sin(t * 1.4 + k) * 2, 40, 3), X = cx + ox, Y = cy + sin(t * 1.9 + k * 2) * 1.2; E(g, X, Y + 2, r, r * 0.66, leaf[0]); E(g, X - 1, Y - 1, r * 0.86, r * 0.5, leaf[1]); for (let i = 0; i < 4; i++) E(g, X - r * 0.5 + i * r * 0.32, Y - r * 0.26 + (i % 2) * 2, r * 0.22, r * 0.14, leaf[2]); return [X, Y]; };
  clump(0, -20, -66, 15); clump(1, 22, -68, 15); if (!rage) clump(2, 0, -78, 16);
  const arm = (s, far) => { const [ax, ay] = q(s * 10, -44), w = slam ? [s * 30 + 12, -8] : roots ? [s * 20, by - 72] : call ? [s * 34, by - 70 + sin(t * 12 + s) * 4] : spit ? [s * 38, by - 46 + sin(t * 10 + s * 2) * 8] : diz ? [s * 28, by - 6] : [s * 34, by - 34 + sin(t * 1.5 + s) * 4], X = p.spring('ax' + s, w[0], 80, 7), Y = p.spring('ay' + s, w[1], 80, 7), [hx, hy] = limb(g, ax, ay, X, Y, 22, 24, s * 0.8, 7, far ? lo : bark, far ? bark : hi, bark), a = Math.atan2(hy - ay, hx - ax);
    for (const d of [-0.7, -0.15, 0.4, 0.9]) bone(g, hx, hy, hx + cos(a + d) * 11, hy + sin(a + d) * 11, 2.4, far ? bark : hi); const m = L(p.chain('m' + s, lerp(ax, hx, 0.6) * f, lerp(ay, hy, 0.6) + 2, 5, 4, { grav: 150, flut: 5 })); ribbon(g, m, 2.6, 1, '#8aa85a');
    if (s > 0) { const ln = L(p.chain('lamp', hx * f, hy, 4, 4, { grav: 220, flut: 4 })), z = ln[3]; rope(g, ln, 1, '#2a1a10'); R(g, z.x - 4, z.y, 8, 9, '#2a2420'); R(g, z.x - 3, z.y + 2, 6, 6, sin(t * 11) > -0.6 ? '#ffd24c' : '#ffa03a'); R(g, z.x - 1, z.y + 3, 2, 3, '#fff6d0'); R(g, z.x - 5, z.y - 1, 10, 2, '#4a4038'); } }; // her porch lantern
  const L = (a) => a.map((z) => ({ x: z.x * f, y: z.y }));
  arm(-1, true);
  // trunk
  const prof = [[17, 4], [13, -14], [12, -30], [14, -46], [10, -60]], left = prof.map(([w, y]) => q(-w, y)), right = prof.map(([w, y]) => q(w, y)).reverse();
  P(g, [...left, ...right].flat(), bark); P(g, [...left, ...prof.map(([w, y]) => q(-w * 0.35, y)).reverse()].flat(), hi); P(g, [...right, ...prof.map(([w, y]) => q(w * 0.55, y))].flat(), lo);
  for (let i = 0; i < 7; i++) { const a = q(-8 + (i * 5) % 15, -4 - i * 7), b = q(-9 + (i * 5) % 15, -9 - i * 7); line(g, [...a, ...b], 1.2, lo); }
  // face in the bark
  const [fx, fy] = q(3, -34); g.save(); g.translate(fx, fy); g.rotate(lean * 0.9);
  for (const s of [-1, 1]) { E(g, s * 6.5, -3, 4.6, diz ? 2.4 : 4, '#1a0e04'); if (diz) cross(g, s * 6.5, -3, 2.4, '#c8ff5a'); else { E(g, s * 6.5 + 1, -2.6, 2.6, 2.4, rage ? '#ff6a2a' : '#c8ff5a'); R(g, s * 6.5 + 1, -3.4, 1.4, 1.8, '#1a0e04'); } P(g, [s * 1.5, -6, s * 13, -12, s * 13, -8.6, s * 1.5, -3.6], lo); }
  P(g, [-2, -1, 3, -1, 6, 6, -3, 6], hi); P(g, [2, -1, 3, -1, 6, 6, 2, 6], lo); // a proper granny nose
  const mo = p.spring('jaw', spit || fire ? 8 : call || slam ? 10 : pre ? 5 : diz ? 5 : 2 + max(0, sin(t * 1.3)) * 1.5, 160, 10); E(g, 1, 11 + mo * 0.3, 9, mo * 0.6 + 1.4, '#1a0e04'); for (const x of [-5, -1, 4]) P(g, [x, 10 - mo * 0.2, x + 3, 10 - mo * 0.2, x + 1.5, 13 - mo * 0.1], '#d8d0a0');
  g.restore();
  if (hurt) { const [cx, cy] = q(-2, -12); E(g, cx, cy, 6, 7, '#1a0e04'); E(g, cx, cy, 4 + sin(t * 5), 5 + sin(t * 5), rage ? '#ff5a2a' : '#c8ff5a'); E(g, cx, cy, 2, 2.4, '#fff6d0'); } // her heart shows through
  if (rage) crack(g, t, [...q(8, -50), ...q(4, -42), ...q(9, -22)], '#ff8a2a');
  clump(3, -11, -66, 13); clump(4, 12, -62, 12); if (!hurt) { clump(5, 1, -70, 13); const [bx, by2] = q(2, -86); E(g, bx, by2, 5, 3, '#6a4426'); for (const s of [-1, 1]) { E(g, bx + s * 2, by2 - 3, 1.8, 2, '#8ad0ff'); } } // a nest with two eggs
  if (hurt) for (let i = 0; i < 3; i++) { const z = (t * 0.35 + i / 3) % 1; R(g, -22 + i * 18 + sin(t * 2 + i) * 7, by - 60 + z * 56, 3, 2, leaf[2]); }
  arm(1, false); root(1); root(3);
  g.restore();
  e.muz = [f * fx, fy + 11];
  return {};
}

// ───── QUEEN HISS: a cobra on her own coils. Hood, crown, flickering tongue, and a strike you can see coming ─────
function hiss(p, g, t, e, f) {
  const { wind, go, pre, fire, diz, spit, call } = pose(e), gaze = e.state === 'gaze', rage = e.phase > 2, hurt = e.phase > 1;
  const A = aimIn(e, f), want = go ? [52, -22] : wind ? [-12, -62] : fire ? [22, -66 + sin(A) * 8] : pre ? [-4, -78] : gaze ? [10, -78 + sin(t * 2) * 2] : call ? [8, -84] : diz ? [34, -14] : spit ? [20 + sin(t * 9) * 7, -68] : [12 + sin(t * 1.5) * 9, -72 + sin(t * 3) * 2];
  const hx = p.spring('hx', want[0], go ? 220 : 80, 10), hy = p.spring('hy', want[1], go ? 220 : 80, 10), ha = p.spring('head', go ? 0.1 : fire ? A * 0.8 : call ? -0.6 : diz ? 0.5 : pre ? -0.3 : 0.1 + sin(t * 1.5) * 0.08, 90, 8), hood = p.spring('hood', diz ? 0.35 : go ? 0.5 : pre || gaze || call || wind ? 1.25 : 0.95 + sin(t * 2.4) * 0.06, 110, 9), jaw = p.spring('jaw', fire || go ? 0.9 : spit || call ? 0.6 : diz ? 0.4 : 0.06, 200, 12);
  g.save(); g.scale(f, 1);
  const c1 = '#3f7a2c', c2 = '#5a9a3a', c3 = '#8ac84a';
  // coils breathe against each other
  const coil = (x, y, rx, ry, k) => { E(g, x, y, rx, ry, '#2f5f24'); E(g, x - 1, y - 2, rx - 1, ry - 1.5, c1); E(g, x - 3, y - 4, rx * 0.8, ry * 0.45, c2); for (let i = 0; i < 9; i++) { const a = ((i / 9) * TAU + k + p.slide) % TAU, s = sin(a); if (s < -0.1) continue; const X = x + cos(a) * rx * 0.86, Y = y + s * ry * 0.55 - 1; P(g, [X - 4, Y, X, Y - 3, X + 4, Y, X, Y + 3], i % 2 ? '#d8e070' : '#2a4a1a'); } };
  p.slide = (p.slide || 0) + p.dt * (wind ? 3 : 0.35) + abs(p.vx) * p.dt * 0.02;
  const br = sin(t * 2) * 0.8; const rat = curve([-26, -8], [-46, -8], [-48, -24], [-42 + sin(t * 3) * 3, -34], 8); tube(g, rat, 7, 2.5, c1); tube(g, rat, 4, 1, c2, -1, -1); { const z = rat[8], a = sin(t * (wind || pre ? 40 : 14)) * 0.3; g.save(); g.translate(z.x, z.y); g.rotate(a); for (let i = 0; i < 4; i++) E(g, 0, -i * 4 - 2, 4 - i * 0.6, 2.6, i % 2 ? '#e8d890' : '#b89a50'); g.restore(); }
  coil(0, -8, 39 + br, 11, 0); coil(2, -18, 30 - br, 10, 1); coil(3, -27, 21 + br, 8, 2);
  const nk = curve([6, -30], [-8, -48], [hx - 16, hy + 30], [hx - 2, hy + 6], 12);
  tube(g, nk, 10, 8, '#2f5f24'); tube(g, nk, 8.5, 7, c2, -1, 0); tube(g, nk, 5, 4, '#d8e070', 3, 1); for (let i = 1; i < 12; i++) line(g, [nk[i].x - 1, nk[i].y + 1, nk[i].x + 7, nk[i].y + 2], 1, '#a8b048');
  // hood, drawn behind the head and flared by its spring
  g.save(); g.translate(hx, hy); g.rotate(ha * 0.5);
  const W = 25 * hood; P(g, [0, 34, -W * 0.5, 22, -W, 4, -W * 0.85, -10, 0, -14, W * 0.85, -10, W, 4, W * 0.5, 22], '#2f5f24'); P(g, [0, 31, -W * 0.45, 20, -W * 0.9, 4, -W * 0.76, -8, 0, -12, W * 0.76, -8, W * 0.9, 4, W * 0.45, 20], c1); P(g, [0, 28, -W * 0.3, 18, -W * 0.5, 4, -W * 0.4, -6, 0, -10, W * 0.4, -6, W * 0.5, 4, W * 0.3, 18], c3);
  for (let i = 0; i < 4; i++) R(g, -W * 0.36 + i, 2 + i * 6, W * 0.72 - i * 2, 1.4, '#6aa83a');
  for (const s of [-1, 1]) { const ex = s * W * 0.66; E(g, ex, 2, 4.4 * hood, 5, '#2a1a30'); E(g, ex, 2, 3 * hood, 3.6, gaze ? (sin(t * 12) > 0 ? '#ff6af0' : '#ffe07a') : rage ? '#ff5a2a' : '#ffcf3a'); E(g, ex, 2, 1.2, 1.8, '#2a1a30'); }
  if (hurt) { g.globalCompositeOperation = 'destination-out'; P(g, [-W - 1, 2, -W * 0.72, 5, -W - 1, 10], '#000'); if (rage) P(g, [W + 1, -6, W * 0.7, -2, W + 1, 4], '#000'); g.globalCompositeOperation = 'source-over'; }
  g.restore();
  g.save(); g.translate(hx, hy); g.rotate(ha);
  const tg = p.spring('tg', diz ? 12 : sin(t * 5) > 0.4 || wind ? 15 : 2, 300, 14); if (tg > 3) { const y = 4 + sin(t * 24) * 1.5; line(g, [8, 4, 10 + tg, y], 1.6, '#ff3a6a'); line(g, [10 + tg, y, 14 + tg, y - 3], 1.2, '#ff3a6a'); line(g, [10 + tg, y, 14 + tg, y + 3], 1.2, '#ff3a6a'); }
  g.save(); g.translate(-4, 2); g.rotate(jaw); P(g, [0, 0, 18, 0, 15, 5, 2, 5], '#b8c858'); R(g, 1, 0, 15, 1.4, '#a01a3a'); g.restore();
  if (jaw > 0.3) { E(g, 6, 5, 7, 3, '#a01a3a'); for (const x of [9, 13]) P(g, [x - 1.4, 2, x + 1.4, 2, x + 0.6, 10], '#fff'); }
  P(g, [-12, -4, -5, -11, 6, -10, 17, -3, 18, 1, 14, 3, -10, 5], c2); P(g, [-12, -4, -5, -11, 6, -10, 8, -7, -8, -3], c3); R(g, 14, -3, 1.6, 1, K);
  eyeAt(g, 5, -5, 2.6, gaze ? '#ff6af0' : rage ? '#ffb02a' : '#ff3a3a', diz); P(g, [-1, -10, 11, -6.6, 11, -5, -1, -7.6], K); for (const x of [0, 2.5]) line(g, [3 + x, -2, 2 + x, 0], 1, K);
  if (!rage) crown(g, -3, -10, p.spring('hat', -ha * 0.5 + (hurt ? -0.35 : 0), 60, 4), 7, hurt);
  g.restore(); g.restore();
  e.muz = [f * (hx + cos(ha) * 17), hy + sin(ha) * 17 + 2];
  return {};
}

// ───── KING CHOMP: a fat crowned gator in a cape. The jaw is longer than his legs ─────
function chomp(p, g, t, e, f) {
  const { wind, go, pre, fire, diz, spit, call, roots } = pose(e), hot = diz && e.spicy, rage = e.phase > 2, hurt = e.phase > 1;
  const by = p.spring('by', diz ? -13 : wind ? -15 : go ? -17 : call ? -27 : -21, 130, 10) + sin(t * 2.2), pit = p.spring('lean', go ? 0.06 : wind ? 0.16 : call ? -0.4 : roots ? (e.st < 0.3 ? -0.3 : 0.12) : spit ? -0.12 : 0, 90, 8);
  const homes = [[-24, 0], [15, 0], [-15, 4], [24, 4]].map(([x, y]) => [x * f, y]), feet = p.feet(homes, go ? 20 : 13, 7, go ? 15 : 8);
  const tail = p.chain('tail', -f * 26, by + 2, 9, 6.5, { grav: 150, wind: -f * 12 + sin(t * (wind ? 9 : 3)) * 16, flut: 4 }), cape = p.chain('cape', -f * 2, by - 14, 6, 5.5, { grav: 160, wind: -f * (go ? 26 : 8), flut: 6 });
  g.save(); g.scale(f, 1);
  const L = (a) => a.map((z) => ({ x: z.x * f, y: z.y })), tl = L(tail), cp = L(cape), g1 = '#2a6a2a', g2 = '#3a8a3a', g3 = '#5cae4c';
  tube(g, tl, 11, 2.5, g1); tube(g, tl, 8, 1.5, g2, 0, -1.5); for (let i = 0; i < 8; i++) P(g, [tl[i].x - 3, tl[i].y - 7 + i * 0.7, tl[i].x - 1, tl[i].y - 14 + i, tl[i].x + 3, tl[i].y - 7 + i * 0.7], g1);
  const leg = (i, c1, c2) => { const [x, y, l] = feet[i], X = x * f, Y = y - l; limb(g, homes[i][0] * f * 0.85, by + 5, X, Y - 3, 9, 10, i % 2 ? 0.9 : -0.9, 9, c1, c2); R(g, X - 4, Y - 4, 12, 4, c2); for (const q of [-2, 2, 6]) P(g, [X + q, Y - 1, X + q + 3, Y - 1, X + q + 3, Y + 2], '#e8e2c0'); };
  leg(0, '#1f5220', g1); leg(1, '#1f5220', g1);
  g.save(); g.translate(0, by); g.rotate(pit);
  E(g, -3, 0, 30, 15, g1); E(g, -3, -2, 28, 13, g2); E(g, 0, 7, 24, 7.5, '#c8d888'); for (let i = 0; i < 8; i++) R(g, -18 + i * 5, 5, 1, 8, '#a4b468'); E(g, -8, -8, 15, 4, g3);
  for (let i = 0; i < 6; i++) P(g, [-24 + i * 7, -11 - sin(i * 0.7) * 3, -21 + i * 7, -19 - sin(i * 0.7) * 3, -18 + i * 7, -11 - sin(i * 0.7) * 3], g1);
  if (hurt) { line(g, [-14, -6, -6, 1], 1.6, '#ffb0a0'); line(g, [-9, -7, -1, 0], 1.6, '#ffb0a0'); } if (rage) crack(g, t, [8, -9, 4, -3, 10, 2], '#ffcf4a');
  g.restore();
  // royal cape with an ermine collar
  ribbon(g, cp.map((z, i) => ({ x: z.x - i * 2, y: z.y })), 9, hurt ? 11 : 15, '#8a1a3a'); ribbon(g, cp.map((z, i) => ({ x: z.x - 3 - i * 2, y: z.y })), 4, 6, '#c8305a'); if (hurt) { const z = cp[5]; g.globalCompositeOperation = 'destination-out'; P(g, [z.x - 18, z.y + 3, z.x - 12, z.y - 10, z.x - 8, z.y + 3], '#000'); g.globalCompositeOperation = 'source-over'; }
  const [kx, ky] = at(13, -9, pit, 0, by); E(g, kx - 5, ky + 2, 10, 8, '#f6f0e6'); for (const [x, y] of [[-10, 0], [-4, 6], [-6, -3]]) R(g, kx + x, ky + y, 2, 3, K);
  leg(2, g1, g2); leg(3, g1, g2);
  // head: hinge at the back, long snout, the jaw on a stiff spring so it SNAPS
  const A = aimIn(e, f), ha = p.spring('head', fire ? A * 0.6 : call ? -0.5 : wind ? 0.12 : go ? -0.05 : pre ? -0.3 : diz ? 0.22 : -0.03 + sin(t * 1.8) * 0.05, 100, 8), jaw = p.spring('jaw', go ? (sin(t * 22) > 0 ? 0.9 : 0.15) : wind ? 0.65 : fire || spit ? 0.6 : call ? 0.85 : hot ? 0.8 : diz ? 0.3 : sin(t * 1.4) > 0.9 ? 0.4 : 0.06, 320, 16);
  const hx = p.spring('hx', kx + (go ? 8 : wind ? -3 : 3), 120, 10), hy = p.spring('hy', ky + (diz ? 8 : 1), 120, 10);
  g.save(); g.translate(hx, hy); g.rotate(ha);
  g.save(); g.translate(2, 5); g.rotate(jaw); P(g, [-4, -2, 42, -1, 44, 3, 38, 7, 0, 9], g1); P(g, [0, 3, 40, 2, 38, 6, 0, 8], '#c8d888'); R(g, 2, -2, 38, 2, '#8a1a2a'); for (let i = 0; i < 7; i++) P(g, [8 + i * 5, -1, 11 + i * 5, -1, 9.5 + i * 5, -5], '#fff'); if (diz || jaw > 0.4) { E(g, 20, -2, 12, 3, '#e0506a'); if (diz && !hot) E(g, 34, 2, 6, 4, '#e0506a'); } g.restore();
  P(g, [-10, -10, 8, -13, 20, -7, 40, -6, 46, -2, 45, 3, 4, 5, -10, 6], g2); P(g, [-8, -10, 8, -13, 20, -7, 40, -6, 40, -4, 18, -4, 6, -9, -8, -6], g3); P(g, [4, 3, 45, 1, 45, 3, 4, 5], g1);
  for (let i = 0; i < 8; i++) { if (hurt && i === 5) continue; P(g, [7 + i * 5, 3, 10 + i * 5, 3, 8.5 + i * 5, 8], i === 2 && rage ? '#ffcf3a' : '#fff'); } E(g, 42, -6, 3, 2.4, g3); R(g, 42, -7, 2, 1, K); R(g, 20, -1, 1, 1, g1); R(g, 26, 0, 1, 1, g1); R(g, 32, -1, 1, 1, g1);
  E(g, 5, -13, 7, 6, g2); eyeAt(g, 6, -14, 3.4, hot ? '#ff3a2a' : '#ffe23a', diz && !hot); if (!diz) P(g, [0, -20, 12, -16, 12, -14, 0, -17], g1);
  if (hot) E(g, 10, -1, 8, 4, '#ff5a3a');
  if (!rage) crown(g, -3, -18, p.spring('hat', -ha * 0.6 - pit * 0.5, 55, 3.4) - 0.1, 9, hurt);
  g.restore(); g.restore();
  e.muz = [f * (hx + cos(ha) * 40), hy + sin(ha) * 40 + 3];
  return { sx: go ? 1.06 : 1, sy: 1 };
}

// ───── CROAKZILLA: a toad with a garden shed stuck on his back. Squash, stretch, and a very long tongue ─────
function croak(p, g, t, e, f) {
  const { diz, spit, call, roots, fire, pre } = pose(e), lash = e.state === 'lash', stuck = diz && e.tongue, rage = e.phase > 2, hurt = e.phase > 1, big = pre || fire || call;
  const sq = p.spring('lean', diz ? -0.2 : call ? 0.16 + sin(t * 14) * 0.05 : lash ? (e.st2 < 0.5 ? -0.16 : 0.12) : roots ? (e.st < 0.3 ? 0.2 : -0.2) : sin(t * 2.2) * 0.035, 150, 7), sac = p.spring('sac', spit ? 0.6 + abs(sin(t * 9)) * 0.9 : big ? 1.3 : lash ? 0.1 : diz ? 0.2 : max(0, sin(t * 2.2)) * 0.75, 90, 7);
  const H = 1 + sq, W = 1 - sq * 0.6, feet = p.feet([[-33, 0], [33, 0], [-15, 4], [15, 4]], 14, 10, 6), by = -25 * H;
  g.save(); g.scale(f, 1);
  const g1 = '#2f661f', g2 = '#4a8a2a', g3 = '#6aaa3a', g4 = '#8ac85a';
  const shed = p.spring('shed', -sq * 1.2 - p.vx * f * 0.003 + sin(t * 1.1) * 0.02, 60, 4);
  // the shed he ate (well, sat on): roof goes in phase 2, then the whole thing
  if (!rage) { g.save(); g.translate(-7, by - 20 * H); g.rotate(shed - 0.08); R(g, -15, -20, 30, 24, '#8a5a34'); for (let i = 0; i < 6; i++) R(g, -15 + i * 5, -20, 1, 24, '#5a3820'); R(g, -15, -20, 4, 24, '#a87444'); R(g, -5, -15, 11, 19, '#4a2c18'); R(g, 3, -7, 1.6, 1.6, '#ffcf3a'); if (!hurt) { P(g, [-20, -19, 0, -33, 20, -19, 18, -16, -18, -16], '#a03a2a'); P(g, [-20, -19, 0, -33, 0, -30, -17, -18], '#d0584a'); R(g, 8, -35, 5, 11, '#7a6a64'); for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; E(g, 10 + sin(t * 2 + i) * 4 * k, -36 - k * 15, 3 * (1 - k) + 1, 3 * (1 - k), '#c8c0bc'); } } else { P(g, [-15, -19, -10, -27, -7, -19], '#5a3820'); P(g, [4, -19, 8, -25, 12, -19], '#5a3820'); crack(g, t, [-9, -18, -5, -12, -10, -5], '#ffcf4a'); } g.restore(); }
  else { const a = sin(t * 2) * 0.1; g.save(); g.translate(-9, by - 20 * H); g.rotate(a - 0.5); R(g, -2, -14, 4, 16, '#8a5a34'); g.rotate(1.1); R(g, 2, -11, 4, 13, '#6a4426'); g.restore(); }
  // folded back legs
  for (const i of [0, 1]) { const [x, y, l] = feet[i], X = x * f, s = i ? 1 : -1; E(g, X - s * 5, y - l - 11 * H, 14, 11 * H, g1); E(g, X - s * 6, y - l - 12 * H, 11, 8 * H, g2); for (const q of [-8, 0, 8]) { bone(g, X, y - l - 3, X + q + s * 3, y - l, 3, g3); E(g, X + q + s * 3, y - l, 2.6, 2, g4); } }
  // body
  E(g, 0, by, 37 * W, 24 * H, g1); E(g, 0, by - 2, 35 * W, 22 * H, g2); E(g, -2, by - 9 * H, 28 * W, 13 * H, g3);
  for (const [x, y, r] of [[-22, -8, 4], [-12, -16, 3], [15, -15, 4], [25, -5, 3], [-27, 3, 3]]) { E(g, x * W, by + y * H, r, r * 0.8, g1); E(g, x * W - 1, by + y * H - 1, r * 0.55, r * 0.45, g4); }
  if (rage) { crack(g, t, [-24, by - 2, -18, by + 4, -23, by + 9], '#c8ff5a'); crack(g, t, [26, by - 9, 20, by - 3, 25, by + 3], '#c8ff5a'); }
  // throat
  E(g, 2, by + 11 * H, 18 + sac * 8, 9 + sac * 8, '#c8b868'); E(g, 2, by + 10 * H, 16 + sac * 8, 7 + sac * 7.4, '#f0e4a0'); E(g, -3, by + 8 * H, 7 + sac * 4, 2.4 + sac * 3, '#fffbe0');
  for (const i of [2, 3]) { const [x, y, l] = feet[i], X = x * f, s = i === 3 ? 1 : -1; limb(g, s * 20 * W, by + 8 * H, X + s * 5, y - l - 3, 10, 12, s * 0.9, 8, g2, g3); for (const q of [-6, 0, 6]) { bone(g, X + s * 5, y - l - 3, X + s * 5 + q, y - l, 2.6, g3); E(g, X + s * 5 + q, y - l, 2.4, 2, g4); } }
  // mouth: a line that becomes a cave
  const mo = p.spring('jaw', stuck || (lash && e.st2 > 0.5) ? 11 : fire || spit ? 9 : call ? 12 : diz ? 6 : 1.4, 220, 12), my = by - 3 * H; P(g, [-27 * W, my - 2, 2, my + 3, 31 * W, my - 2, 29 * W, my + 1, 2, my + 5 + mo, -25 * W, my + 1], '#1a3a0a'); if (mo > 4) { E(g, 2, my + 3 + mo * 0.35, 18, mo * 0.5, '#7a1a3a'); E(g, 3, my + 4 + mo * 0.5, 11, mo * 0.28, '#e0506a'); }
  // eyes on stalks, each with its own wobble
  for (const s of [-1, 1]) { const ex = s * 16 * W + p.spring('ex' + s, -p.vx * f * 0.03 + (lash ? 4 : 0), 80, 4), ey = by - 22 * H + p.spring('ey' + s, diz ? 3 : 0, 80, 4) + sin(t * 2.2 + s) * 0.8, bl = sin(t * 0.9 + s * 0.1) > 0.985; E(g, ex, ey + 2, 10, 10, g2); E(g, ex, ey, 8, 8, g3); if (diz) { E(g, ex, ey, 6, 6, '#ffe07a'); cross(g, ex, ey, 3.6, K); } else if (!bl) { E(g, ex + 1, ey, 6.4, 6.4, rage ? '#ff8a2a' : '#ffcf3a'); E(g, ex + 3, ey + 0.5, 4, 2.2, K); R(g, ex - 1, ey - 4, 2, 2, '#fff'); } P(g, [ex - 9, ey - 5 - s * 2.6, ex + 9, ey - 5 + s * 2.6, ex + 9, ey - 2 + s * 2.6, ex - 9, ey - 2 - s * 2.6], g2); }
  g.restore();
  e.muz = [f * 4, my + 5];
  return {};
}

// ───── MUCKMAW: three necks, three tempers. e.bite[i] = [dx, dy] sends a head down to a spot on the ground ─────
function muckmaw(p, g, t, e, f) {
  const { wind, go, pre, fire, diz, spit, call, roots } = pose(e), rage = e.phase > 2, hurt = e.phase > 1, knot = diz && e.knot;
  const puff = p.spring('lean', call ? 3 : wind ? -4 : go ? 2 : roots ? (e.st < 0.3 ? 3 : -3) : sin(t * 1.8), 90, 7);
  g.save(); g.scale(f, 1);
  const A = aimIn(e, f);
  // rear spines, tail, mud-heap body
  const tail = L(p.chain('tail', -f * 34, -12, 8, 6.5, { grav: 160, wind: -f * 10 + sin(t * 2) * 14, flut: 4 })); function L(a) { return a.map((z) => ({ x: z.x * f, y: z.y })); }
  tube(g, tail, 10, 2.5, '#2f3a1c'); tube(g, tail, 7, 1.5, '#4a5a28', 0, -1); for (let i = 1; i < 7; i += 2) P(g, [tail[i].x - 3, tail[i].y - 6, tail[i].x - 2, tail[i].y - 13, tail[i].x + 3, tail[i].y - 6], '#8a9a42');
  const bump = [0, 1, 2, 3, 4].map((i) => sin(t * 1.7 + i * 1.4) * 1.2);
  E(g, 0, -9, 47 + puff, 12, '#2c2a14'); E(g, 0, -17, 40, 17 + puff, '#3f4420'); E(g, -2, -21, 34, 15 + puff, '#55602a'); E(g, -8, -27 - puff * 0.5, 18, 7, '#728038');
  for (let i = 0; i < 5; i++) { const x = -30 + i * 14; E(g, x, -11 + bump[i], 6, 4, '#3a3a1a'); E(g, x - 1, -12.5 + bump[i], 4, 2, '#7a7a3a'); } for (let i = 0; i < 4; i++) { const k = (t * 0.5 + i / 4) % 1; E(g, -28 + i * 18, -5, 3 * k + 1, 3 * k, k > 0.9 ? '#b8b060' : '#6a6a32'); }
  P(g, [-30, -30, -26, -42, -20, -33], '#8a9a42'); P(g, [-18, -34, -12, -46, -7, -36], '#8a9a42'); for (const x of [-40, 38, 43]) { R(g, x, -20, 2, 20, '#6a8a3a'); E(g, x + 1, -21 + sin(t * 2 + x), 2, 5, '#8a5a2a'); }
  if (hurt) { E(g, 14, -22, 8, 6, '#1a1408'); E(g, 14, -22, 5.5 + sin(t * 6), 4, rage ? '#ff5a2a' : '#c8ff3a'); } if (rage) { crack(g, t, [-20, -26, -14, -20, -20, -12], '#c8ff3a'); crack(g, t, [28, -24, 23, -17, 29, -10], '#c8ff3a'); }
  const neck = (i) => { // 0 far left, 1 right, 2 the crowned one in the middle
    const bx = [-14, 18, 2][i], s = [-1, 1, 1][i], ph = t * [1.9, 1.5, 1.2][i] + i * 2, b = e.bite && e.bite[i];
    let w = [[-42, -72], [48, -66], [8, -92]][i]; w = [w[0] + sin(ph) * 6, w[1] + cos(ph * 1.3) * 4];
    if (b) w = [b[0] * f, b[1]]; else if (knot) w = [[26, -44], [-24, -40], [4, -58]][i]; else if (diz) w = [[-44, -12], [48, -10], [26, -16]][i]; else if (go) w = [30 + i * 14, -44 - i * 10]; else if (wind) w = [w[0] - 14, w[1] + 8]; else if (fire && i === 2) w = [14 + cos(A) * 30, -72 + sin(A) * 22]; else if (spit) w = [w[0] + sin(t * 14 + i * 2) * 6, w[1] + 6]; else if (call) w = [w[0], w[1] - 10]; else if (pre) w = [w[0] * 0.7, w[1] - 6];
    const X = p.spring('nx' + i, w[0], b ? 260 : 60, b ? 18 : 6), Y = p.spring('ny' + i, w[1], b ? 260 : 60, b ? 18 : 6), side = b ? Math.sign(X - bx) || 1 : knot ? -s : s;
    const c = knot ? curve([bx, -28], [bx + s * 44, -50], [X - s * 40, -78], [X, Y], 13) : curve([bx, -28], [bx - side * 12, -56], [X - side * 24, Y - (b ? 46 : 6)], [X, Y], 13), top = i === 2, c1 = top ? '#1f5230' : '#2a5a2a', c2 = top ? '#2f7a44' : '#3f8040', c3 = top ? '#5ab86a' : '#6aa850';
    tube(g, c, 9.5, 6, c1); tube(g, c, 7.6, 4.8, c2, -1, -1); for (let k = 1; k < 13; k += 2) { E(g, c[k].x + side * 2, c[k].y + 2, 3.2, 2.4, '#c8c870'); P(g, [c[k].x - side * 5, c[k].y - 3, c[k].x - side * 12, c[k].y - 6, c[k].x - side * 5, c[k].y + 2], c1); }
    const jaw = p.spring('jaw' + i, b ? (b[2] ? 0.1 : 0.9) : fire ? (top ? 0.9 : 0.3) : spit ? 0.4 + sin(t * 16 + i * 2) * 0.35 : call || go ? 0.8 : wind ? 0.5 : diz ? 0.5 : 0.1 + max(0, sin(t * 1.3 + i * 2)) * 0.25, 200, 11), ha = p.spring('ha' + i, b ? 1.1 : fire && top ? A * 0.8 : call ? -0.7 : diz ? 0.5 : 0.08 + sin(ph) * 0.12, 90, 8);
    g.save(); g.translate(X, Y); g.scale(side, 1); g.rotate(ha);
    g.save(); g.translate(-3, 3); g.rotate(jaw); P(g, [0, -1, 20, 0, 17, 5, 1, 6], c1); R(g, 1, -1, 17, 1.6, '#8a1a2a'); for (const x of [8, 12, 16]) P(g, [x - 1.5, 0, x + 1.5, 0, x, -3.4], '#fff'); g.restore();
    if (jaw > 0.4) E(g, 7, 4, 6, 2.6, fire && top ? '#c8ff3a' : '#8a1a2a');
    for (const z of [0, 1, 2]) P(g, [-6, -5 + z * 4, -17, -10 + z * 7 + sin(t * 7 + z) * 1.5, -5, 0 + z * 3], top ? '#ffcf3a' : c3);
    P(g, [-10, -5, -2, -10, 8, -8, 20, -3, 22, 1, 19, 3, -9, 5], c2); P(g, [-9, -5, -2, -10, 8, -8, 18, -3, 4, -4, -8, -2], c3); R(g, 18, -2, 1.6, 1, K); for (const x of [9, 13, 17]) P(g, [x - 1.5, 2, x + 1.5, 2, x, 6], '#fff');
    eyeAt(g, 4, -5, 2.5, rage ? '#ff5a2a' : '#c8ff3a', diz); if (!diz) P(g, [-2, -10, 9, -7, 9, -5.4, -2, -8], K);
    if (i === 0 && hurt) { R(g, -5, -10, 5, 15, '#f0e8d8'); R(g, -5, -4, 5, 1, '#c8b8a0'); R(g, -5, 1, 5, 1, '#c8b8a0'); } // bandage
    if (top && !rage) crown(g, -2, -9, p.spring('hat', -ha * 0.5, 60, 4), 6, hurt);
    g.restore();
    if (i === 2) e.muz = [f * (X + side * cos(ha) * 18), Y + sin(ha) * 18];
  };
  neck(0); neck(2); neck(1);
  g.restore();
  return {};
}

const dr = (k) => ({ draw: (p, g, t, e, f) => dragon(p, g, t, e, f, DRAKES[k]), top: 104, shed: [DRAKES[k].bc, DRAKES[k].horn, DRAKES[k].wc] });
export const BEASTS = {
  ...Object.fromEntries(Object.keys(DRAKES).map((k) => [k, dr(k)])),
  boss_mossback: { draw: mossback, top: 62, shed: ['#6a7a32', '#8a9a42', '#5aaa3a'] },
  boss_gnarlroot: { draw: gnarlroot, top: 106, shed: ['#5a3a1e', '#7a5430', '#5aa844'] },
  boss_hiss: { draw: hiss, top: 100, shed: ['#5a9a3a', '#d8e070', '#ffcf3a'] },
  boss_chomp: { draw: chomp, top: 66, shed: ['#3a8a3a', '#fff', '#c8305a'] },
  boss_croak: { draw: croak, top: 84, shed: ['#a03a2a', '#8a5a34', '#5a3820'] },
  boss_muckmaw: { draw: muckmaw, top: 118, shed: ['#55602a', '#3f8040', '#ffcf3a'] },
};
// which puppet a boss uses: heroes whose gauntlet bosses have their own art (not dragons) keep that art
export const beastOf = (cfg) => (cfg.art ? BEASTS[cfg.art] : cfg.emoji || cfg.tint ? null : BEASTS[cfg.spr]) || null; // a hero's own art (Barnold's Wonders bosses) wins over the swamp puppet
