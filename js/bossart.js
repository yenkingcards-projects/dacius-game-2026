// The four arena bosses as rigged puppets (rig.js). Each function poses and draws one boss facing e.face.
// p = Puppet, g = its canvas (origin between the feet, y up is negative), t = seconds, e = the boss, f = 1 right / −1 left.
// Poses are springs, so every move has a wind-up, an overshoot and a settle. Each phase breaks something off.
import { TAU, clamp } from './util.js';
import { R, E, P } from './sprites.js';
import { limb, bone, rope, ribbon } from './rig.js';

export const TOP = { knight: 80, grill: 78, amp: 82, wraith: 84 }; // how tall each one stands (labels sit above this)
export const line = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
export const crack = (g, t, pts, hot = '#ff8a2a') => { line(g, pts, 2, '#2a0e10'); line(g, pts, 1, Math.sin(t * 9 + pts[0]) > -0.4 ? hot : '#b03a14'); };
export const at = (x, y, a, hx, hy) => [hx + x * Math.cos(a) - y * Math.sin(a), hy + x * Math.sin(a) + y * Math.cos(a)];

// ───── SIR CLANKS-A-LOT: a bean-tin body, bucket helm, cape, plume, tower shield and a very long sword ─────
export function knight(p, g, t, e, f) {
  const S = e.state, wind = S === 'charge' && !!e.tele, run = S === 'charge' && e.lt, air = S === 'slam' && e.z > 2, stuck = S === 'slam' && e.done, spin = S === 'spin' && e.st > 0.75, wspin = S === 'spin' && !spin, diz = S === 'dizzy';
  const lean = p.spring('lean', run ? 0.46 : wind ? -0.24 : diz ? 0.28 + Math.sin(t * 3.2) * 0.1 : air ? -0.2 : stuck ? 0.5 : clamp(p.vx * f * 0.003, -0.15, 0.2), 110, 10);
  const hip = p.spring('hip', diz ? -17 : wind ? -18 : stuck ? -16 : -23, 150, 12) + Math.sin(t * 2.2) * 0.7;
  const feet = air ? [[-7 * f, -5, 0], [8 * f, -9, 0]] : p.feet([[-9 * f, 0], [8 * f, 0]], run ? 18 : 12, 7, run ? 15 : 8);
  const sway = p.spring('sway', -p.vx * 0.02, 60, 5);
  const [nx, ny] = at(-7, -24, lean, 0, hip), cape = p.chain('cape', nx * f, ny, 7, 5, { wind: -f * 10 });
  g.save(); g.scale(f, 1);
  const L = (pts) => pts.map((q) => ({ x: q.x * f, y: q.y }));
  // cape, ragged once he has taken a beating
  const cp = L(cape); ribbon(g, cp, 6, 11, '#8e1c2c'); ribbon(g, cp.map((q) => ({ x: q.x - 2, y: q.y })), 3, 5, '#c43040'); for (let i = 0; i < 3; i++) line(g, [cp[2].x + i * 4 - 4, cp[2].y, cp[6].x + i * 6 - 6, cp[6].y], 1, '#6a1020');
  if (e.phase > 1) { const q = cp[6]; P(g, [q.x - 5, q.y + 1, q.x - 2, q.y - 9, q.x + 1, q.y + 1], 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; P(g, [q.x - 6, q.y + 2, q.x - 3, q.y - 9, q.x, q.y + 2], '#000'); P(g, [q.x + 4, q.y + 2, q.x + 6, q.y - 6, q.x + 9, q.y + 2], '#000'); g.globalCompositeOperation = 'source-over'; }
  const leg = (i, hx, c1, c2) => { const [fx, fy, l] = feet[i], X = fx * f, Y = fy - l; limb(g, hx, hip, X, Y - 4, 12, 12, -0.9, 6.5, c1, c2, '#c9d0e0'); R(g, X - 4, Y - 4, 9, 4, '#5a6072'); R(g, X + 2, Y - 3, 5, 3, '#8a92a6'); R(g, X - 4, Y - 1, 11, 1, '#2c3040'); };
  leg(0, -5, '#555c70', '#6a7288');
  // far arm: the tower shield leads every charge
  const [sx, sy] = at(8, -22, lean, 0, hip), shx = p.spring('shx', run ? 25 : wind ? 20 : diz ? 10 : 17, 90, 9), shy = p.spring('shy', run ? -26 : wind ? -27 : diz ? -10 : -25 + Math.sin(t * 2.2 + 1), 90, 9);
  limb(g, sx, sy, shx, shy, 10, 10, 0.8, 5, '#5a6278', '#6f7890');
  g.save(); g.translate(shx, shy); g.rotate(diz ? 0.5 : run ? -0.12 : 0.04);
  P(g, [-6, -13, 7, -15, 8, 6, 1, 15, -6, 7], '#c9d0e0'); P(g, [-4, -11, 5, -13, 6, 5, 1, 12, -4, 6], '#2f56b4'); P(g, [1, -12, 5, -13, 6, 5, 1, 12], '#264492'); R(g, 0, -10, 2, 19, '#ffd24c'); R(g, -4, -4, 10, 2, '#ffd24c'); E(g, 1, -3, 3, 3, '#ffeeb0'); E(g, 1, -3, 1.4, 1.4, '#e03c32');
  if (e.phase > 1) crack(g, t, [-4, -8, 0, -4, -2, 2, 2, 7], '#ffcf4a'); g.restore();
  // the tin
  g.save(); g.translate(0, hip); g.rotate(lean);
  R(g, -11, -26, 22, 26, '#a4adc2'); R(g, -11, -26, 5, 26, '#c9d0e0'); R(g, 6, -26, 5, 26, '#7b849c');
  R(g, -12, -28, 24, 3, '#dfe5f0'); R(g, -12, -2, 24, 3, '#7b849c');
  P(g, [-11, -21, 11, -21, 11, -8, e.phase > 1 ? 3 : 11, -8, e.phase > 1 ? 5 : 0, -11, e.phase > 1 ? -2 : 0, -8, -11, -8], '#d0443a'); R(g, -11, -21, 22, 2, '#f6f0e0'); if (e.phase < 2) R(g, -11, -10, 22, 2, '#f6f0e0');
  for (const [bx, by] of [[-5, -15], [0, -14], [5, -16]]) { E(g, bx, by, 2.6, 1.8, '#7a2c18'); R(g, bx - 1, by - 1, 1, 1, '#e08a5a'); } // beans
  for (let y = -6; y < -2; y += 2) R(g, -11, y, 22, 1, '#8690a8');
  R(g, -12, -4, 24, 4, '#6a4426'); R(g, -3, -5, 6, 6, '#ffd24c'); R(g, -1, -3, 2, 2, '#8a5a14'); // belt
  P(g, [-10, 0, 10, 0, 7, 8, 0, 5, -7, 8], '#8690a8'); line(g, [0, 0, 0, 5], 1, '#5a6072'); // tassets
  if (e.phase > 2) { crack(g, t, [-8, -25, -4, -18, -7, -12, -2, -5]); crack(g, t, [8, -24, 5, -17, 8, -9]); }
  g.restore();
  leg(1, 5, '#7b849c', '#949db4');
  // bucket helm: its own spring, so it rattles after every stop
  const [hx, hy] = at(1, -28, lean, 0, hip), ht = p.spring('head', -lean * 0.55 + (diz ? Math.sin(t * 5) * 0.28 : 0) + sway * 0.02, 70, 4);
  const pl = L(p.chain('plume', at(-3, -17, ht, hx, hy)[0] * f, at(-3, -17, ht, hx, hy)[1], 6, 3.6, { grav: 150, wind: -f * 8, flut: 4 }));
  g.save(); g.translate(hx, hy); g.rotate(ht);
  R(g, -8, -17, 17, 18, '#b4bccf'); R(g, -8, -17, 4, 18, '#d7ddea'); R(g, 6, -17, 3, 18, '#858ea6'); P(g, [-8, -17, 0, -21, 9, -17], '#dfe5f0'); R(g, -9, -3, 19, 3, '#8690a8');
  if (e.phase > 2) { R(g, -1, -13, 10, 11, '#1a0e1c'); P(g, [-1, -13, 2, -10, 0, -7, 3, -4, -1, -2], '#b4bccf'); } else { R(g, -2, -12, 12, 3, '#120a14'); R(g, 3, -17, 2, 17, '#dfe5f0'); for (let i = 0; i < 3; i++) R(g, 6, -7 + i * 2, 3, 1, '#2c3040'); }
  const ec = diz ? '#ffe07a' : wind || run ? '#ffffff' : '#ff4a2a', eh = e.phase > 2 ? 3 : 2; R(g, 1, -12, 2, eh, ec); R(g, 6, -12, 2, eh, ec); if (e.phase > 2 && !diz) { P(g, [0, -14, 4, -12, 0, -12], '#1a0e1c'); }
  if (e.phase > 1) { P(g, [-6, -12, -3, -9, -6, -6], '#5a6072'); }
  for (const x of [-7, 7]) for (const y of [-15, -2]) R(g, x, y, 1, 1, '#5a6072');
  g.restore();
  ribbon(g, pl, 4, 7, '#c42a38'); ribbon(g, pl.map((q) => ({ x: q.x + 1, y: q.y - 1 })), 1.6, 3, '#ff6a60');
  // near arm and sword
  const [ax, ay] = at(-9, -23, lean, 0, hip);
  const want = spin ? [Math.cos(t * 20) * 15, -24 + Math.sin(t * 20) * 4, 0] : wspin ? [-18, -30, -2.7] : run ? [12, -24, 0.02] : wind ? [-14, -26, -0.25] : air ? [-2, -56, -1.9] : stuck ? [14, -14, 1.15] : diz ? [-10, -8, 0.9 + Math.sin(t * 4) * 0.1] : [4, -18 + Math.sin(t * 2.2) * 1.4, -0.85 + Math.sin(t * 1.6) * 0.06];
  const X = spin ? want[0] : p.spring('swx', want[0], 170, 13), Y = spin ? want[1] : p.spring('swy', want[1], 170, 13), A = p.spring('swa', want[2], 150, 11);
  const [gx, gy] = limb(g, ax, ay, X, Y, 12, 12, 1, 6, '#8690a8', '#a4adc2', '#dfe5f0');
  g.save(); g.translate(gx, gy); g.rotate(A); if (spin) g.scale(Math.cos(t * 20) || 0.05, 1);
  R(g, -8, -1.5, 9, 3, '#6a4426'); E(g, -8, 0, 2.4, 2.4, '#ffd24c'); R(g, 1, -6, 3, 12, '#ffd24c'); R(g, 1, -6, 1, 12, '#ffeeb0');
  P(g, [4, -3.5, 40, -3, 47, 0, 40, 3, 4, 3.5], '#c9d0e0'); P(g, [4, -3.5, 40, -3, 47, 0, 4, 0], '#f2f6ff'); R(g, 6, -0.5, 30, 1, '#7b849c');
  if (e.phase > 2) for (const q of [14, 23, 31]) P(g, [q, -4, q + 2, -1, q + 4, -4], '#3a3446');
  g.restore(); E(g, gx, gy, 3, 3, '#5a6072');
  if (e.phase < 2) { E(g, ax + 1, ay, 7, 6, '#c9d0e0'); E(g, ax, ay - 2, 4.5, 2.6, '#eef2fa'); R(g, ax - 5, ay + 3, 12, 2, '#ffd24c'); } else { E(g, ax + 1, ay, 4, 4, '#6f7890'); line(g, [ax - 3, ay + 3, ax - 6, ay + 7], 1, '#c9a14a'); }
  g.restore();
  return { sx: stuck ? 1 + Math.max(0, 0.16 - (e.st - 1.1) * 0.5) : 1, sy: air ? 1.06 : 1 };
}

// ───── GRILLGORE: a kettle grill on three crab legs. The lid is his jaw; the vents on his back are the weak spot ─────
export function grill(p, g, t, e) {
  const S = e.state, fx = Math.cos(e.face), fy = Math.sin(e.face), back = fy < -0.35, flame = S === 'flame', hot = flame && e.st > 0.8, diz = S === 'dizzy', rage = e.phase > 2;
  const body = p.spring('body', diz ? -22 : flame && !hot ? -27 : -31, 120, 8) + Math.sin(t * 2.4) * 0.9, tilt = p.spring('tilt', (hot ? -0.1 : 0) * Math.sign(fx || 1) + p.vx * 0.004 + (diz ? Math.sin(t * 4) * 0.12 : 0), 60, 5);
  const lid = p.spring('lid', hot ? 13 : S === 'flip' ? 5 + Math.abs(Math.sin(t * 11)) * 5 : S === 'grill' ? 7 : diz ? 3 + Math.sin(t * 6) * 2 : 1.5 + Math.max(0, Math.sin(t * 2.4)) * 1.2, 220, 9);
  const feet = p.feet([[-20, 1], [20, 1], [0, 6]], 11, 8, 7), fo = fx * 8;
  const steel = '#7a7484', leg = (i, hx) => { const [X, Y, l] = feet[i]; limb(g, hx, body + 12, X, Y - l - 3, 13, 17, X < 0 ? 0.95 : -0.95, 4, '#4a4452', steel, '#b8b2c2'); E(g, X, Y - l - 2, 3.6, 3, '#2a2430'); E(g, X, Y - l - 2, 1.4, 1.2, '#b8b2c2'); };
  leg(0, -9); leg(1, 9);
  // gas bottle and its hose ride on the side away from his face
  const bx = -fx * 13; const bottle = () => { R(g, bx - 5, body - 12, 10, 17, '#d8443a'); R(g, bx - 5, body - 12, 3, 17, '#f07a68'); E(g, bx, body - 12, 5, 2.6, '#e85a4a'); R(g, bx - 2, body - 17, 4, 4, '#b8b2c2'); rope(g, p.chain('hose', bx, body - 16, 6, 4.5), 2, '#2a2430'); };
  if (!back) bottle();
  const arm = (sd) => { // −1 tongs, 1 spatula
    const sx = sd * 17, smack = S === 'spatula' && sd > 0, flip = S === 'flip';
    const want = smack ? (e.st < 0.6 ? [26, body - 34] : [-fx * 34, body + 6 - fy * 10]) : flip && sd > 0 ? [27, body - 18 - Math.abs(Math.sin(t * 9)) * 18] : S === 'grill' ? [sd * 25, body - 32] : diz ? [sd * 23, body + 16] : [sd * 28 + p.vx * -0.04, body + 1 + Math.sin(t * 2.4 + sd) * 2.5];
    const X = p.spring('ax' + sd, want[0], 150, 10), Y = p.spring('ay' + sd, want[1], 150, 10), [hx, hy] = limb(g, sx, body - 3, X, Y, 12, 13, sd * 0.9, 4.5, '#4a4452', steel, '#b8b2c2');
    const a = p.spring('aa' + sd, smack ? (e.st < 0.6 ? -1.9 : Math.atan2(-fy, -fx)) : flip && sd > 0 ? -0.9 - Math.sin(t * 9) * 0.8 : sd > 0 ? -1.1 : -2.05, 170, 10);
    g.save(); g.translate(hx, hy); g.rotate(a);
    if (sd > 0) { R(g, -4, -1.5, 8, 3, '#8a4a24'); R(g, 4, -1, 11, 2, '#a9a4b4'); P(g, [14, -6, 28, -7, 30, 0, 28, 7, 14, 6], '#d5d0dc'); P(g, [14, -6, 28, -7, 30, 0, 14, 0], '#f0ecf4'); for (let i = 0; i < 3; i++) R(g, 17 + i * 4, -3, 1.6, 6, '#5a5464'); }
    else { const o = 0.14 + Math.abs(Math.sin(t * 5)) * 0.14; for (const s of [-1, 1]) { g.save(); g.rotate(s * o); R(g, 0, -1, 22, 2, '#c8c2d0'); P(g, [19, -1, 25, -s * 1 - 2, 25, 3, 19, 1], '#8a8494'); g.restore(); } E(g, 0, 0, 2.4, 2.4, '#8a4a24'); }
    g.restore(); E(g, hx, hy, 3, 3, '#f0e4d0');
  };
  if (back) { arm(1); arm(-1); }
  g.save(); g.translate(0, body); g.rotate(tilt);
  // bowl
  E(g, 0, -1, 22, 16, '#2c2834'); E(g, -3, -3, 17, 12, '#3c3746'); P(g, [-22, -2, 22, -2, 22, -7, -22, -7], '#4a4452');
  g.globalCompositeOperation = 'source-atop'; E(g, 8, 7, 15, 9, '#221e2a'); g.globalCompositeOperation = 'source-over';
  // coals glow in the gap under the lid
  const gl = Math.max(1.5, lid); E(g, 0, -7, 20, 3 + gl * 0.3, '#5a1408'); R(g, -19, -7 - gl, 38, gl + 1, hot ? '#ffd24c' : '#f5852a');
  for (let i = 0; i < 9; i++) E(g, -16 + i * 4, -7 - ((i * 7 + t * 9) % 3), 2.2, 1.8, Math.sin(t * 7 + i * 2) > 0 ? '#ffd24c' : '#e03c32');
  if (!back) { // grate teeth, lower jaw
    for (let i = -3; i <= 3; i++) { const x = fo + i * 4.6; P(g, [x - 2, -5, x + 2, -5, x, -9 - gl * 0.3], '#f0ecf4'); }
    P(g, [fo - 13, 1, fo + 13, 1, fo + 9, 12, fo - 9, 12], '#f6f0e4'); P(g, [fo + 2, 1, fo + 13, 1, fo + 9, 12, fo + 2, 12], '#ddd2c4'); R(g, fo - 5, 3, 10, 3, '#d8443a'); E(g, fo, 8, 2, 1.6, '#f5852a'); // apron
  } else { // vents
    const k = e.guard === 'armor' ? 0.5 + 0.5 * Math.sin(t * 6) : 0.2; E(g, -fo * 0.4, 1, 11, 9, '#5a1a0a'); E(g, -fo * 0.4, 1, 9, 7, k > 0.5 ? '#ffb03a' : '#f5702a'); E(g, -fo * 0.4, 1, 5, 4, '#ffeeb0'); for (let i = -1; i <= 1; i++) R(g, -fo * 0.4 - 10, i * 4, 20, 1.6, '#2c2834');
  }
  // lid, hinged at the back of the turn
  g.save(); g.translate(-fx * 18, -8 - gl * 0.4); g.rotate(-Math.sign(fx || 1) * lid * 0.022); g.translate(fx * 18, -gl * 0.6);
  g.beginPath(); g.rect(-30, -40, 60, 40); g.clip();
  E(g, 0, 0, 22, 18, '#37323f'); E(g, -5, -5, 14, 10, '#4e4858'); E(g, -8, -9, 6, 3.4, '#7a7488'); R(g, -22, -3, 44, 3, '#1f1b26');
  if (e.phase > 1) { crack(g, t, [12, -15, 8, -10, 13, -6, 9, -1]); crack(g, t, [-17, -8, -12, -6, -14, -1]); }
  if (!back) { // brow, eyes
    const sq = diz ? 1 : hot ? 5 : 4, lk = fx * 1.5;
    for (const s of [-1, 1]) { E(g, fo + s * 7, -8, 4.4, sq, '#1a1018'); E(g, fo + s * 7, -8, 3.2, Math.max(0.8, sq - 1), diz ? '#ffeeb0' : rage ? '#ff5a2a' : '#ffcf4a'); if (!diz) E(g, fo + s * 7 + lk, -7.4, 1.3, 1.7, '#1a0a0a'); P(g, [fo + s * 2, -10, fo + s * 13, -15, fo + s * 13, -12, fo + s * 2, -7.6], '#17131c'); }
  }
  g.restore();
  // handle and chef hat, loose on a spring
  const hs = p.spring('hat', -tilt * 1.6 - p.vx * 0.004, 55, 3.4), ly = -25 - lid;
  if (!rage) { g.save(); g.translate(fx * lid * 0.3, ly); g.rotate(hs); R(g, -7, -7, 15, 8, '#efe9e0'); R(g, -7, -2, 15, 3, '#d8443a'); E(g, -5, -11, 6, 5, '#fffaf0'); E(g, 5, -12, 7, 6, '#fffaf0'); E(g, 0, -15, 6, 5, '#ffffff'); E(g, 6, -9, 4, 3, '#d9cfc4'); g.restore(); }
  else for (let i = 0; i < 7; i++) { const h = 9 + Math.sin(t * 13 + i * 2.1) * 5 + (3 - Math.abs(i - 3)) * 3, x = -12 + i * 4; P(g, [x - 4, ly + 3, x + Math.sin(t * 8 + i) * 3, ly - h, x + 4, ly + 3], i % 2 ? '#f5852a' : '#e03c32'); P(g, [x - 2, ly + 3, x + Math.sin(t * 8 + i) * 2, ly - h * 0.5, x + 2, ly + 3], '#ffd24c'); }
  g.restore();
  if (back) bottle();
  leg(2, 0);
  if (!back) { arm(-1); arm(1); }
  return { sx: 1 + (hot ? Math.sin(t * 40) * 0.015 : 0), sy: 1 };
}

// ───── AMPZILLA: a half-stack kaiju. Speaker eyes, a grille mouth, guitar-neck arms, plectrum spines, a jack-plug tail ─────
export function amp(p, g, t, e) {
  const S = e.state, loud = S === 'waves' || S === 'notes', beam = S === 'beam', aim = beam && !e.done, fire = beam && e.done, over = S === 'dizzy', f = Math.cos(e.face) < 0 ? -1 : 1, beat = Math.abs(Math.sin(t * 8));
  const hip = p.spring('hip', over ? -10 : aim ? -14 : -17, 140, 8) + Math.sin(t * 2) * 0.6, tilt = p.spring('tilt', over ? 0.14 * f + Math.sin(t * 3) * 0.05 : fire ? -0.12 * f : p.vx * 0.006, 70, 6);
  const puff = p.spring('puff', loud ? beat * 4 : aim ? 5 : 0, 260, 10), jaw = p.spring('jaw', fire ? 13 : aim ? 4 : over ? 9 : loud ? beat * 7 : 1.5 + Math.sin(t * 2), 200, 11);
  const feet = p.feet([[-12, 0], [12, 0]], 9, 6, 6), W = 25 + puff * 0.6, H = 50 + puff, hotc = over ? '#7a2418' : '#2a2632';
  const tail = p.chain('tail', -f * 18, hip - 2, 10, 5, { grav: 200, wind: f * -20 + Math.sin(t * 2.5) * 30 }); rope(g, tail, 6, '#3a3446', 0.4); rope(g, tail, 2, '#5f586e', 0.1);
  { const a = tail[8], b = tail[9], q = Math.atan2(b.y - a.y, b.x - a.x); g.save(); g.translate(b.x, b.y); g.rotate(q); R(g, -2, -3, 6, 6, '#c9a14a'); R(g, 4, -1.5, 6, 3, '#e8e2d0'); E(g, 11, 0, 2, 1.5, '#fff'); g.restore(); }
  feet.forEach(([X, Y, l], i) => { const s = i ? 1 : -1; limb(g, s * 11, hip, X, Y - l - 4, 9, 10, s * -0.8, 8, '#3a3446', '#4d465c', '#6f6884'); P(g, [X - 8, Y - l, X - 6, Y - l - 6, X + 6, Y - l - 6, X + 8, Y - l], '#4d465c'); for (const k of [-5, 0, 5]) P(g, [X + k - 2, Y - l - 1, X + k + 2, Y - l - 1, X + k, Y - l + 3], '#f6f0e0'); });
  const arm = (s) => {
    const want = loud ? [s * 36, hip - 34 - Math.sin(t * 16 + s) * 8] : aim ? [s * 22, hip - 6] : fire ? [s * 38, hip - 8] : over ? [s * 30, hip + 7] : [s * 34, hip - 14 + Math.sin(t * 2 + s) * 3];
    const X = p.spring('hx' + s, want[0], 120, 9), Y = p.spring('hy' + s, want[1], 120, 9), [ex, ey] = [s * (W - 1), hip - 30];
    const [hx, hy] = limb(g, ex, ey, X, Y, 14, 15, s * 0.9, 6, '#8a5630', '#a56a3c', '#ffd24c');
    for (let i = 1; i < 4; i++) E(g, ex + (hx - ex) * i * 0.25, ey + (hy - ey) * i * 0.25 + 1, 1, 1, '#ffeeb0');
    g.save(); g.translate(hx, hy); g.rotate(Math.atan2(hy - ey, hx - ex)); R(g, -2, -5, 8, 10, '#5a3420'); for (const k of [-5, 0, 5]) { R(g, 5, k - 1.5, 6, 3, '#e8e2d0'); P(g, [10, k - 2, 15, k, 10, k + 2], '#fff'); } g.restore();
  };
  arm(-f);
  g.save(); g.translate(0, hip); g.rotate(tilt);
  for (let i = 0; i < 5; i++) { const x = -f * (W - 2 + Math.sin(i) * 1), y = -H + 8 + i * 9, s = 7 - Math.abs(i - 1.5); P(g, [x, y - 5, x - f * (s + 4), y - 3 + Math.sin(t * 3 + i) * 1.2, x, y + 5], i % 2 ? '#e03c32' : '#ff7a4a'); } // plectrum spines
  // valves on top glow with the noise
  for (const x of [-12, -4, 4, 12]) { const on = loud || beam || over; E(g, x, -H - 5, 3.4, 5.5, '#b8a0d8'); E(g, x, -H - 4, 1.8, 3.4 + (on ? beat : 0), on ? '#ffd24c' : '#f5852a'); R(g, x - 3, -H - 2, 7, 3, '#c9a14a'); }
  // cabinet: side, tolex front, gold panel
  P(g, [-W, -H, W, -H, W, 2, -W, 2], hotc); R(g, -W, -H, 3, H + 2, over ? '#a83a24' : '#443e50'); R(g, W - 4, -H, 4, H + 2, '#1a1620');
  for (const x of [-W, W - 5]) for (const y of [-H, -3]) { R(g, x, y, 5, 5, '#c9a14a'); R(g, x + 1, y + 1, 2, 2, '#ffeeb0'); }
  R(g, -W + 4, -H + 3, W * 2 - 8, 8, '#c9a14a'); R(g, -W + 4, -H + 3, W * 2 - 8, 2, '#ffe08a');
  for (let i = 0; i < 6; i++) { const x = -W + 9 + i * ((W * 2 - 18) / 5), a = t * (loud ? 9 : 1) + i * 1.3; E(g, x, -H + 7, 2.4, 2.4, '#1d1420'); R(g, x + Math.cos(a) * 1.4 - 0.5, -H + 7 + Math.sin(a) * 1.4 - 0.5, 1, 1, '#fff'); }
  R(g, -W + 4, -H + 13, W * 2 - 8, H - 16, '#4a3c34'); for (let y = -H + 13; y < -4; y += 3) R(g, -W + 4, y, W * 2 - 8, 1, '#37291f'); for (let x = -W + 5; x < W - 5; x += 4) R(g, x, -H + 13, 1, H - 16, '#5c4b40');
  // speaker eyes: each cone is a spring that the beat kicks
  for (const s of [-1, 1]) {
    const gone = e.phase > 2 && s === -f, ex = s * 11, ey = -H + 23, r = 8.5 + p.spring('eye' + s, loud ? beat * 2.4 : 0, 300, 9);
    E(g, ex, ey, r + 1.6, r + 1.6, '#17121c'); E(g, ex, ey, r, r, '#57505f');
    if (gone) { E(g, ex, ey, r - 1, r - 1, '#120a14'); const c = p.chain('cone', at(ex, ey + 3, tilt, 0, hip)[0], at(ex, ey + 3, tilt, 0, hip)[1], 5, 4), q = c[4]; g.save(); g.rotate(-tilt); g.translate(0, -hip); rope(g, c, 1.5, '#e8b04a'); E(g, q.x, q.y, 6, 5.4, '#57505f'); E(g, q.x, q.y, 3, 3, '#e03c32'); g.restore(); continue; }
    E(g, ex, ey, r - 2.4, r - 2.4, '#2a2430'); const c = fire || over ? '#ff5a3a' : aim ? '#ffffff' : '#c890ff', lx = Math.cos(e.face) * 2.2, ly = Math.sin(e.face) * 2;
    if (over) { line(g, [ex - 3, ey - 3, ex + 3, ey + 3], 1.6, c); line(g, [ex + 3, ey - 3, ex - 3, ey + 3], 1.6, c); } else { E(g, ex + lx, ey + ly, 3.6, 3.6, c); E(g, ex + lx, ey + ly, 1.4, 1.8, '#1a0a1e'); R(g, ex + lx - 2, ey + ly - 2, 1, 1, '#fff'); }
    P(g, [ex - s * 8, ey - 5, ex + s * 9, ey - 12, ex + s * 9, ey - 8, ex - s * 8, ey - 1.5], '#17121c'); // brow
  }
  // grille mouth
  const my = -15, mh = 3 + jaw; R(g, -15, my - 1, 30, mh + 2, '#17121c'); R(g, -14, my, 28, mh, fire ? '#f4e0ff' : over ? '#b0341c' : '#5a1a3a'); if (fire) E(g, 0, my + mh / 2, 9, mh / 2, '#ffffff');
  for (let i = 0; i < 6; i++) { const x = -14 + i * 4.8; P(g, [x, my, x + 4.4, my, x + 2.2, my + 4], '#f6f0e0'); P(g, [x, my + mh, x + 4.4, my + mh, x + 2.2, my + mh - 3.4], '#ddd2c4'); }
  if (e.phase > 1) { P(g, [W - 13, -H + 34, W - 5, -H + 30, W - 6, -H + 42, W - 10, -H + 38], '#17121c'); crack(g, t, [-W + 5, -H + 15, -W + 10, -H + 21, -W + 6, -H + 28], '#c890ff'); }
  if (e.phase > 2) crack(g, t, [W - 6, -H + 2, W - 12, -H + 10, W - 7, -H + 18, W - 13, -H + 26], '#c890ff');
  g.restore();
  arm(f);
  return { sx: 1 + puff * 0.006, sy: 1 };
}

// ───── ESPRESSO WRAITH: an angry cup in a coffee-dark shroud, steam claws and a spoon scythe ─────
export function wraith(p, g, t, e, f) {
  const S = e.state, wind = S === 'rush' && !!e.tele, go = S === 'rush' && e.lt && !e.tele, cast = S === 'beans' || S === 'steam', diz = S === 'dizzy', hot = e.phase > 2;
  const cy = p.spring('cy', diz ? -34 : wind ? -42 : -50, 70, 7) + Math.sin(t * 2.6) * 2, tilt = p.spring('tilt', go ? 0.55 : wind ? -0.35 : diz ? Math.sin(t * 4) * 0.35 : clamp(p.vx * f * 0.004, -0.25, 0.3), 90, 7);
  const slosh = p.spring('slosh', clamp(-p.vx * f * 0.02, -4, 4) - tilt * 5, 60, 2.6);
  const spine = p.chain('spine', 0, cy + 12, 8, 5.4, { grav: 190, wind: Math.sin(t * 2) * 4, flut: 5 });
  g.save(); g.scale(f, 1);
  const L = (a) => a.map((q) => ({ x: q.x * f, y: q.y })), sp = L(spine);
  // shroud: overlapping rags down the chain, each edge flickers
  for (let k = 0; k < 2; k++) { ribbon(g, sp.map((q, i) => ({ x: q.x + (k ? -1.5 : 0) + Math.sin(t * 5 + i) * i * 0.3, y: q.y })), k ? 8 : 13, k ? 2 : 5, k ? '#5a3a4e' : '#33202e'); }
  for (let i = 2; i < 8; i++) { const q = sp[i], w = 13 - i; for (const s of [-1, 1]) P(g, [q.x + s * w * 0.5, q.y - 4, q.x + s * (w + 4 + Math.sin(t * 6 + i * 2 + s) * 2), q.y + 5, q.x + s * w * 0.4, q.y + 4], i % 2 ? '#33202e' : '#46303e'); }
  const arm = (s) => { // −1 far claw, 1 scythe hand
    const want = go ? [s > 0 ? 18 : 24, cy + (s > 0 ? -6 : 14)] : wind ? [-16, cy - 8 + s * 4] : cast ? [s * 24, cy - 12 + Math.sin(t * 9 + s) * 5] : diz ? [s * 15, cy + 24] : [s * 21 + 2, cy + 13 + Math.sin(t * 2.6 + s * 1.3) * 3];
    const X = p.spring('hx' + s, want[0], 110, 8), Y = p.spring('hy' + s, want[1], 110, 8), [hx, hy] = limb(g, s * 8, cy + 10, X, Y, 12, 13, s * 0.9, 6, '#46303e', '#5a3a4e');
    if (s > 0) { const a = p.spring('sc', go ? 0.5 : wind ? -2.5 : cast ? -1.5 + Math.sin(t * 9) * 0.3 : diz ? 1.2 : -1.25, 100, 8); g.save(); g.translate(hx, hy); g.rotate(a); R(g, -14, -1, 36, 2, '#c8c2d0'); R(g, -14, -1, 36, 1, '#f6f2fa'); E(g, 28, 0, 8, 5.4, '#a9a4b4'); E(g, 28, -1, 6, 3.6, '#e8e4ee'); P(g, [24, -5, 34, -12, 36, -2, 31, -4], '#d5d0dc'); g.restore(); }
    for (const k of [-0.7, 0, 0.7]) { const a = (s > 0 ? -0.2 : 0.5) + k; bone(g, hx, hy, hx + Math.cos(a) * 7, hy + Math.sin(a) * 7, 2, '#e8ddd4'); } E(g, hx, hy, 3.4, 3.2, '#f6eee4');
  };
  arm(-1);
  g.save(); g.translate(0, cy); g.rotate(tilt);
  // saucer collar
  E(g, 0, 15, 20, 5, '#cfc4b8'); E(g, 0, 14, 20, 4.4, '#f6f0e6'); E(g, 0, 14, 12, 2.4, '#cfc4b8'); for (let i = 0; i < 6; i++) { const a = t * 1.5 + (i * TAU) / 6; E(g, Math.cos(a) * 16, 14 + Math.sin(a) * 3.2, 1.6, 1, '#4390f2'); }
  // handle (snaps off in the last phase), cup
  if (!hot) { g.strokeStyle = '#dcd2c6'; g.lineWidth = 5; g.beginPath(); g.arc(-17, -1, 7, 1.2, 5.1); g.stroke(); g.strokeStyle = '#fff8ee'; g.lineWidth = 2; g.stroke(); } else { R(g, -20, -7, 5, 4, '#dcd2c6'); R(g, -19, 4, 4, 4, '#dcd2c6'); }
  P(g, [-17, -13, 17, -13, 14, 6, 8, 13, -8, 13, -14, 6], '#f6f0e6'); P(g, [6, -13, 17, -13, 14, 6, 8, 13, 2, 13], '#dcd2c6'); P(g, [-16, -8, 16, -8, 15.4, -5, -15.4, -5], '#4390f2'); R(g, -15, 5, 29, 1.4, '#4390f2');
  // coffee: the surface tips the other way and spills at the rim
  E(g, 0, -13, 17, 5, '#dcd2c6'); E(g, 0, -13, 15, 4, '#3c1f12'); g.save(); g.translate(0, -13); g.rotate(slosh * 0.05); E(g, 0, 0, 14, 3.2, hot ? '#e0501c' : '#6f3d20'); E(g, 2 + slosh, 0, 7, 1.6, hot ? '#ffcf4a' : '#c8905a'); E(g, 2 + slosh, 0, 3, 0.8, '#f3dcb8'); g.restore();
  if (Math.abs(slosh) > 2.4) { const s = Math.sign(slosh); P(g, [s * 12, -14, s * 19, -15 - Math.abs(slosh), s * 17, -8], '#6f3d20'); E(g, s * 20, -9, 1.6, 2.2, '#6f3d20'); }
  // face
  const sq = diz ? 1 : wind ? 2 : 4.4; for (const x of [-4, 8]) { E(g, x, -0.5, 4, sq + 0.6, '#2a1020'); E(g, x + 0.6, -0.5, 2, Math.max(0.7, sq - 1.6), diz ? '#ffeeb0' : hot ? '#ff7a2a' : '#ff6af0'); if (!diz) R(g, x + 1, -2, 1, 1, '#fff'); }
  P(g, [-9, -7, 0, -3, 0, -1, -9, -4], '#2a1020'); P(g, [13, -7, 4, -3, 4, -1, 13, -4], '#2a1020');
  const mo = p.spring('mouth', cast || go ? 5 : diz ? 3 : 1.4, 160, 10); P(g, [-4, 5, 10, 5, 7, 6 + mo, -1, 6 + mo], '#2a1020'); for (let i = 0; i < 3; i++) P(g, [-2.5 + i * 4, 5, 0.5 + i * 4, 5, -1 + i * 4, 7.6], '#fff8ee');
  if (e.phase > 1) { P(g, [9, -14, 13, -8, 16, -14], '#3c1f12'); crack(g, t, [12, -8, 9, -3, 12, 2], '#ff9a4a'); } if (hot) crack(g, t, [-14, -10, -10, -5, -13, 1, -8, 7]);
  g.restore();
  // steam curls off the top
  for (let i = 0; i < 5; i++) { const k = (t * 0.7 + i / 5) % 1, x = -8 + i * 4 + Math.sin(t * 3 + i * 2) * 4 * k - tilt * -20, y = cy - 18 - k * 18; E(g, x, y, 3.4 * (1 - k), 4 * (1 - k), hot ? (i % 2 ? '#f5852a' : '#ffd24c') : i % 2 ? '#e8ddd4' : '#cbbcc4'); }
  arm(1);
  g.restore();
  return { sx: go ? 1.16 : wind ? 0.94 : 1, sy: go ? 0.92 : wind ? 1.06 : 1 };
}

// a tin jousting pony for the knight's lanes (drawn straight to the screen)
export function pony(ctx, x, y, f, t) {
  const R2 = (a, b, w, h, c) => R(ctx, Math.round(x + (f > 0 ? a : -a - w)), Math.round(y + b), w, h, c), k = Math.sin(t * 26) * 4;
  for (const [a, s, c] of [[-9, 1, '#3c4458'], [6, -1, '#3c4458'], [-6, -1, '#7b849c'], [9, 1, '#7b849c']]) { R2(a + k * s * 0.6, -9, 3, 8, c); R2(a + k * s, -2, 4, 2, '#1d1420'); }
  R2(-13, -20, 28, 13, '#1d1420'); R2(-12, -19, 26, 11, '#a4adc2'); R2(-12, -19, 26, 3, '#dfe5f0'); R2(-6, -21, 10, 13, '#e03c32'); R2(-6, -21, 10, 2, '#ff8a7a'); R2(-3, -16, 4, 4, '#ffd24c');
  R2(10, -31, 8, 15, '#1d1420'); R2(11, -30, 6, 14, '#a4adc2'); R2(14, -31, 12, 9, '#1d1420'); R2(14, -30, 11, 7, '#c9d0e0'); R2(18, -28, 2, 2, '#ff4a2a'); R2(10, -35, 3, 6, '#e03c32'); R2(7, -33, 3, 10, '#e03c32'); R2(-17, -20 + k * 0.4, 4, 10, '#e03c32');
  R2(4, -18, 40, 3, '#1d1420'); R2(4, -17, 39, 1, '#ffeeb0'); R2(26, -17, 6, 1, '#e03c32'); R2(42, -18, 3, 3, '#dfe5f0');
}
