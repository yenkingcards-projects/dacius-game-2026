// Event weather: every version of every event (calendar.js `fx`) has its own particles in the air, and its own puff when a foe goes down.
// drawEventFx() has no state: each particle's place is worked out from its number and the time, so it costs nothing to keep.
// It fills a W × H view; camX/camY make it drift past as the camera moves. FX[kind] = (c, W, H, t, at) where
//   at(i, vx, vy, pad) → [x, y] of particle i drifting at vx, vy px/s and wrapping round the view.
// Add one: a FX entry, a POP entry, and name it in an event's `fx`.
import { TAU, rand, pick } from './util.js';
import { drawIcon } from './icons.js';
import { HOLIDAYS, activeHoliday } from './holidays.js';

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const PARTY = ['#ff5a4a', '#ffd24c', '#5cc44c', '#5ab4ff', '#ff90c4', '#ac66f2'], BOW = ['#ff5a4a', '#ff9a3a', '#ffe04a', '#5cc44c', '#5ab4ff', '#ac66f2'];
const clover = (c, x, y, s, a, col, hi) => { for (let k = 0; k < 4; k++) { const q = a + k * TAU / 4, X = x + Math.cos(q) * s, Y = y + Math.sin(q) * s; R(c, X - s, Y - s, s * 2, s * 2, col); R(c, X - s, Y - s, s, 1, hi); } R(c, x, y, 1, s * 3, '#2c7d3e'); };
const pxHeart = (c, x, y, s, col, hi) => { R(c, x - 2 * s, y - s, 2 * s, 2 * s, col); R(c, x + s, y - s, 2 * s, 2 * s, col); R(c, x - 2 * s, y, 5 * s, s, col); R(c, x - s, y + s, 3 * s, s, col); R(c, x, y + 2 * s, s, s, col); R(c, x - 2 * s, y - s, s, s, hi); };

const FX = {
  // Twobeard, odd years: tumbling paper, and balloons that got away
  confetti(c, W, H, t, at) {
    for (let i = 0; i < 64; i++) { const [x, y] = at(i, 6, 26 + (i % 5) * 7), f = Math.sin(t * (4 + i % 3) + i); R(c, x + Math.sin(t * 2 + i) * 7, y, Math.max(1, Math.abs(f) * 4), i % 3 ? 2 : 3, PARTY[i % 6]); }
    for (let i = 0; i < 4; i++) { const [x, y] = at(i + 70, 5, -15, 30), X = x + Math.sin(t + i) * 8; R(c, X, y + 2, 1, 12, '#ffffff66'); drawIcon(c, '🎈', X, y + 6, 14); }
  },
  // Twobeard, even years: the northern lights hang over everything, and sparks climb into them
  aurora(c, W, H, t, at) {
    c.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) for (let x = 0; x < W; x += 6) { const s = Math.sin(x * 0.012 + t * 0.35 + b * 2) * 18 + Math.sin(x * 0.03 - t * 0.5 + b) * 9, h = 34 + Math.sin(x * 0.05 + t + b) * 14; c.globalAlpha = 0.07 + 0.05 * Math.sin(x * 0.02 + t * 0.8 + b); c.fillStyle = ['#5affc8', '#8a6aff', '#3ac0ff'][b]; c.fillRect(x, 14 + b * 16 + s, 6, h); c.fillRect(x, 14 + b * 16 + s, 6, h * 0.4); }
    for (let i = 0; i < 40; i++) { const [x, y] = at(i, 4, -18 - (i % 4) * 8); c.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 3 + i)); R(c, x + Math.sin(t + i) * 9, y, i % 4 ? 1 : 2, i % 4 ? 2 : 3, ['#5affc8', '#c0a0ff', '#ffb04a'][i % 3]); }
  },
  // Love, odd years: rose petals rocking down on the wind
  petals(c, W, H, t, at) {
    for (let i = 0; i < 52; i++) { const [x, y] = at(i, -14, 17 + (i % 4) * 6), s = Math.sin(t * 1.7 + i * 1.3), X = x + s * 14, w = i % 3 ? 4 : 5; R(c, X, y + s * 3, w, 2, ['#e0305a', '#ff6a8a', '#ffb0c8', '#c42048'][i % 4]); R(c, X + (s > 0 ? 1 : 0), y + s * 3 - 1, w - 2, 1, '#ffd0dc'); if (i % 3 === 0) R(c, X + 1, y + s * 3 + 2, w - 2, 1, '#93202c'); }
  },
  // Love, even years: hearts float up. Some of them crack and fall back down
  hearts(c, W, H, t, at) {
    for (let i = 0; i < 30; i++) {
      const broke = i % 5 === 0, [x, y] = at(i, 3, broke ? 26 : -15 - (i % 4) * 5), X = x + Math.sin(t * 1.4 + i) * 7; c.globalAlpha = broke ? 0.8 : 0.85;
      if (broke) { c.save(); c.beginPath(); c.rect(X - 8, y - 8, 8, 18); c.clip(); pxHeart(c, X - 1, y, 2, '#8a3a6a', '#c87aa0'); c.restore(); c.save(); c.beginPath(); c.rect(X + 1, y - 8, 10, 20); c.clip(); pxHeart(c, X + 1, y + 2, 2, '#8a3a6a', '#c87aa0'); c.restore(); }
      else pxHeart(c, X, y, i % 4 ? 1 : 2, ['#ff5a9a', '#ff90c4', '#ff4a6a'][i % 3], '#ffffff');
    }
  },
  // Irish, odd years: four-leaf clovers spinning down, and glints of gold
  clovers(c, W, H, t, at) {
    for (let i = 0; i < 26; i++) { const [x, y] = at(i, 8, 15 + (i % 4) * 6); clover(c, x + Math.sin(t * 1.2 + i) * 12, y, i % 4 ? 2 : 3, t * (i % 2 ? 1.4 : -1) + i, i % 3 ? '#5cc44c' : '#2ca84a', '#c4ee6c'); }
    for (let i = 0; i < 22; i++) { const [x, y] = at(i + 40, 0, 4), k = Math.sin(t * 3 + i * 2); if (k > 0.5) { R(c, x - 2, y, 5, 1, '#ffd24c'); R(c, x, y - 2, 1, 5, '#ffd24c'); R(c, x, y, 1, 1, '#ffffff'); } }
  },
  // Irish, even years: a rainbow across the sky and marshmallow weather
  rainbow(c, W, H, t, at) {
    c.globalAlpha = 0.13; for (let i = 0; i < 6; i++) { c.strokeStyle = BOW[i]; c.lineWidth = 7; c.beginPath(); c.arc(W / 2, H * 0.95, W * 0.46 - i * 7, Math.PI * 1.04, Math.PI * 1.96); c.stroke(); } c.globalAlpha = 1;
    for (let i = 0; i < 40; i++) { const [x, y] = at(i, 10, 24 + (i % 4) * 7), X = x + Math.sin(t * 2 + i) * 4, k = i % 6, col = ['#ffb0d0', '#ffe08a', '#a8e8a0', '#a0d0ff', '#d8b8ff', '#ffc890'][k]; if (k === 0) pxHeart(c, X, y, 1, col, '#ffffff'); else if (k === 1) { R(c, X - 2, y, 5, 1, col); R(c, X, y - 2, 1, 5, col); R(c, X - 1, y - 1, 3, 3, '#fff6d0'); } else if (k === 2) clover(c, X, y, 1, 0, col, '#e0ffd8'); else { R(c, X - 2, y - 1, 5, 3, col); R(c, X - 1, y - 2, 3, 5, col); R(c, X - 1, y - 1, 2, 1, '#ffffff'); } }
  },
  // Queen, odd years: fairy dust that loops about and leaves a trail
  fairydust(c, W, H, t, at) {
    for (let i = 0; i < 14; i++) { const [x, y] = at(i, 9, -5, 30), col = ['#ffd0f0', '#fff0a0', '#b8ffd0', '#e0c0ff'][i % 4]; for (let k = 0; k < 9; k++) { const q = t * 1.6 - k * 0.09 + i * 1.7, X = x + Math.cos(q) * 26 + Math.sin(q * 2.3) * 9, Y = y + Math.sin(q * 1.3) * 18; c.globalAlpha = 0.95 - k * 0.1; R(c, X, Y, k ? 1 : 3, k ? 1 : 3, k ? col : '#ffffff'); if (!k) { R(c, X - 2, Y + 1, 7, 1, col); R(c, X + 1, Y - 2, 1, 7, col); } } }
    c.globalAlpha = 1; for (let i = 0; i < 28; i++) { const [x, y] = at(i + 30, -3, 9), k = Math.sin(t * 2.4 + i * 3); if (k > 0) R(c, x + Math.sin(t + i) * 6, y, k > 0.7 ? 2 : 1, k > 0.7 ? 2 : 1, i % 2 ? '#ff9ad0' : '#fff6c0'); }
  },
  // Queen, even years: pages torn out of the storybook, loose letters and ink stars
  storybook(c, W, H, t, at) {
    for (let i = 0; i < 12; i++) { const [x, y] = at(i, 13, 14 + (i % 3) * 5, 30), f = Math.sin(t * 1.8 + i), w = 3 + Math.abs(f) * 6; R(c, x + f * 12 - 1, y - 1, w + 2, 12, '#5a3a5a'); R(c, x + f * 12, y, w, 10, '#fff4d8'); for (let k = 0; k < 3; k++) R(c, x + f * 12 + 1, y + 2 + k * 2, Math.max(1, w - 3), 1, '#b09a9a'); }
    c.font = 'bold 8px Georgia, serif'; c.textAlign = 'center'; for (let i = 0; i < 24; i++) { const [x, y] = at(i + 20, -5, -10 - (i % 3) * 4); c.globalAlpha = 0.75; c.fillStyle = ['#ffcf7a', '#e0b0ff', '#ffffff'][i % 3]; c.fillText('onceuponatimeduckqueen'[i % 22], Math.round(x + Math.sin(t + i) * 8), Math.round(y)); }
  },
  // Dacius, odd years: embers racing up out of the pit, with flakes of ash
  embers(c, W, H, t, at) {
    for (let i = 0; i < 64; i++) { const [x, y] = at(i, 7, -34 - (i % 5) * 14), k = Math.sin(t * 6 + i * 2); c.globalAlpha = 0.55 + k * 0.4; const s = i % 5 ? 1 : 2; R(c, x + Math.sin(t * 3 + i) * 5, y, s, s + 1, ['#ffcf4a', '#ff7a1a', '#ff3a1a'][i % 3]); }
    c.globalAlpha = 0.5; for (let i = 0; i < 18; i++) { const [x, y] = at(i + 80, -8, 11); R(c, x + Math.sin(t + i) * 9, y, 2, 1, '#8a7a7a'); } c.globalAlpha = 0.16 + Math.sin(t * 2) * 0.04; const g = c.createLinearGradient(0, H, 0, H * 0.6); g.addColorStop(0, '#ff4a1a'); g.addColorStop(1, 'rgba(255,74,26,0)'); c.fillStyle = g; c.fillRect(0, H * 0.6, W, H * 0.4);
  },
  // Dacius, even years: hell froze over. Black and white feathers, blue sparks, frost round the edges
  ashfeathers(c, W, H, t, at) {
    for (let i = 0; i < 20; i++) { const [x, y] = at(i, -6, 12 + (i % 3) * 5, 20), s = Math.sin(t * 1.3 + i * 2), X = x + s * 20, Y = y + Math.abs(s) * 5, col = i % 2 ? '#f0f4ff' : '#2a2436', hi = i % 2 ? '#a8c0e0' : '#5a5070', d = s > 0 ? 1 : -1; for (let k = 0; k < 8; k++) R(c, X + k * d, Y - k * 0.5, 1, k > 1 && k < 7 ? 4 : 2, k % 2 ? col : hi); R(c, X - d, Y + 1, 2, 1, '#8a8aa0'); }
    for (let i = 0; i < 34; i++) { const [x, y] = at(i + 30, 5, -22 - (i % 4) * 9); c.globalAlpha = 0.5 + Math.sin(t * 5 + i) * 0.4; R(c, x, y, i % 4 ? 1 : 2, 2, i % 3 ? '#86e4ff' : '#5ab4ff'); }
    c.globalAlpha = 0.14; const g = c.createLinearGradient(0, 0, 0, H * 0.35); g.addColorStop(0, '#c8f0ff'); g.addColorStop(1, 'rgba(200,240,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * 0.35);
  },
  // Grill-Off, odd years: smoke drifting off the grill, flecks of hot coal, a warm glow from below
  sizzle(c, W, H, t, at) {
    for (let i = 0; i < 16; i++) { const [x, y] = at(i, 10, -12, 30), s = 6 + (i % 4) * 3; c.globalAlpha = 0.09; c.fillStyle = '#e8e8f0'; c.beginPath(); c.arc(x + Math.sin(t + i) * 10, y, s, 0, TAU); c.fill(); }
    for (let i = 0; i < 40; i++) { const [x, y] = at(i + 20, 5, -26 - (i % 4) * 10); c.globalAlpha = 0.5 + Math.sin(t * 7 + i) * 0.45; R(c, x + Math.sin(t * 3 + i) * 4, y, i % 4 ? 1 : 2, 2, ['#ffcf4a', '#ff7a1a', '#ffe8a0'][i % 3]); }
    c.globalAlpha = 0.1; const g = c.createLinearGradient(0, H, 0, H * 0.7); g.addColorStop(0, '#ff7a1a'); g.addColorStop(1, 'rgba(255,122,26,0)'); c.fillStyle = g; c.fillRect(0, H * 0.7, W, H * 0.3);
  },
  // Grill-Off, even years: a summer evening. Fireflies blink, and dandelion seeds float by
  fireflies(c, W, H, t, at) {
    for (let i = 0; i < 34; i++) { const [x, y] = at(i, 3, -4, 20), X = x + Math.sin(t * 0.9 + i) * 16, Y = y + Math.cos(t * 1.1 + i * 2) * 10, k = Math.sin(t * 2.2 + i * 1.7); if (k > 0.1) { c.globalAlpha = k * 0.35; c.fillStyle = '#d8ff6a'; c.beginPath(); c.arc(X, Y, 4, 0, TAU); c.fill(); c.globalAlpha = k; R(c, X - 1, Y - 1, 2, 2, '#f4ffb0'); } }
    c.globalAlpha = 0.7; for (let i = 0; i < 12; i++) { const [x, y] = at(i + 40, 14, 6), X = x + Math.sin(t + i) * 8; R(c, X, y, 1, 3, '#e8e8e0'); R(c, X - 2, y - 1, 5, 1, '#ffffff'); R(c, X - 1, y - 2, 3, 1, '#ffffff'); }
  },
  // Starfire, odd years: fireworks bursting high up, and the sparks falling from them
  fireworks(c, W, H, t, at) {
    for (let b = 0; b < 4; b++) { const P = 2.6 + b * 0.37, k = ((t + b * 1.1) % P) / P, s = Math.floor((t + b * 1.1) / P) + b * 7, x = ((s * 97.3) % 1) * 0 + ((s * 131) % (W - 80)) + 40, y = 24 + ((s * 53) % 60), col = PARTY[(s + b) % 6]; if (k < 0.15) { R(c, x, y + (1 - k / 0.15) * 70, 1, 4, '#fff3a0'); continue; } const r = (k - 0.15) * 60, f = 1 - k; c.globalAlpha = f; for (let j = 0; j < 14; j++) { const q = (j / 14) * TAU; R(c, x + Math.cos(q) * r, y + Math.sin(q) * r + r * r * 0.01, 2, 2, j % 2 ? col : '#ffffff'); } }
    c.globalAlpha = 1; for (let i = 0; i < 26; i++) { const [x, y] = at(i, 0, 20 + (i % 3) * 8), k = Math.sin(t * 6 + i * 3); if (k > 0) R(c, x, y, 1, 2, PARTY[i % 6]); }
  },
  // Starfire, even years: a clear night with twinkling stars and the odd shooting star
  meteors(c, W, H, t, at) {
    for (let i = 0; i < 46; i++) { const [x, y] = at(i, 0, 0), k = Math.sin(t * 2 + i * 2.3); c.globalAlpha = 0.35 + k * 0.35; R(c, x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2, i % 5 ? '#ffffff' : '#ffe8a0'); if (i % 11 === 0 && k > 0.8) { R(c, x - 2, y, 5, 1, '#ffffff'); R(c, x, y - 2, 1, 5, '#ffffff'); } }
    for (let m = 0; m < 2; m++) { const P = 4.5 + m * 1.7, k = ((t + m * 2) % P) / P; if (k > 0.25) continue; const s = Math.floor((t + m * 2) / P) + m * 5, x0 = (s * 173) % W, y0 = 10 + ((s * 61) % 50), x = x0 + k * 4 * 160, y = y0 + k * 4 * 60; c.globalAlpha = 1 - k * 4; for (let j = 0; j < 14; j++) R(c, x - j * 3, y - j * 1.1, j ? 1 : 2, j ? 1 : 2, j < 3 ? '#ffffff' : '#9ae0ff'); }
  },
  // County Fair, odd years: a string of fair lights twinkling, and confetti tickets
  midway(c, W, H, t, at) {
    for (let x = 0; x < W + 20; x += 18) { const s = Math.sin((x / W) * Math.PI * 3) * 6, on = Math.sin(t * 4 + x * 0.3) > -0.3; c.globalAlpha = on ? 0.25 : 0; c.fillStyle = PARTY[(x / 18 | 0) % 6]; c.beginPath(); c.arc(x, 8 + s, 5, 0, TAU); c.fill(); c.globalAlpha = 1; R(c, x - 1, 7 + s, 3, 3, on ? PARTY[(x / 18 | 0) % 6] : '#3a3446'); }
    for (let i = 0; i < 18; i++) { const [x, y] = at(i, 6, 20 + (i % 3) * 6), f = Math.sin(t * 3 + i); R(c, x + Math.sin(t + i) * 8, y, Math.max(1, Math.abs(f) * 6), 3, i % 2 ? '#e0302a' : '#ffd24c'); }
  },
  // County Fair, even years: soap bubbles drifting up, catching the light
  bubbles(c, W, H, t, at) {
    for (let i = 0; i < 24; i++) { const [x, y] = at(i, 4, -14 - (i % 4) * 4, 20), X = x + Math.sin(t * 1.3 + i) * 10, r = 3 + (i % 4) * 1.5; c.globalAlpha = 0.5; c.strokeStyle = ['#ffb0e0', '#b0e8ff', '#fff0a0', '#c0ffd0'][i % 4]; c.lineWidth = 1; c.beginPath(); c.arc(X, y, r, 0, TAU); c.stroke(); c.globalAlpha = 0.8; R(c, X - r * 0.5, y - r * 0.5, 1, 1, '#ffffff'); }
  },
  // Back to School, odd years: notebook paper and paper airplanes drifting about, with chalk dust
  paper(c, W, H, t, at) {
    for (let i = 0; i < 8; i++) { const [x, y] = at(i, 26, 6 + (i % 3) * 3, 30), s = Math.sin(t * 2 + i) * 2; c.save(); c.translate(Math.round(x), Math.round(y + s)); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(6, 0); c.lineTo(-6, -3); c.lineTo(-3, 0); c.lineTo(-6, 3); c.closePath(); c.fill(); R(c, -3, 0, 9, 1, '#c8d0e0'); c.restore(); }
    for (let i = 0; i < 10; i++) { const [x, y] = at(i + 12, -6, 12, 20), f = Math.sin(t * 1.6 + i), w = 3 + Math.abs(f) * 5; R(c, x + f * 10, y, w, 8, '#fbf6ea'); for (let k = 0; k < 3; k++) R(c, x + f * 10, y + 2 + k * 2, w, 1, '#9ac8f0'); R(c, x + f * 10 + 1, y, 1, 8, '#ff9a9a'); }
    c.globalAlpha = 0.4; for (let i = 0; i < 24; i++) { const [x, y] = at(i + 30, 2, 5); R(c, x + Math.sin(t + i) * 6, y, 1, 1, '#ffffff'); }
  },
  // Back to School, even years: science bubbles rising, and little atoms spinning
  science(c, W, H, t, at) {
    for (let i = 0; i < 28; i++) { const [x, y] = at(i, 2, -18 - (i % 3) * 6), r = 1 + (i % 3); c.globalAlpha = 0.6; c.strokeStyle = i % 2 ? '#a8f48a' : '#7ae0ff'; c.lineWidth = 1; c.beginPath(); c.arc(x + Math.sin(t * 2 + i) * 4, y, r, 0, TAU); c.stroke(); }
    c.globalAlpha = 0.55; for (let i = 0; i < 5; i++) { const [x, y] = at(i + 40, 7, 3, 30); c.strokeStyle = '#b8f0ff'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x, y, 9, 3, t + (k * TAU) / 3, 0, TAU); c.stroke(); } R(c, x - 1, y - 1, 3, 3, '#ff8ad8'); }
  },
  // Spooky Season, odd years: bats flapping past a big orange moon, and falling leaves
  bats(c, W, H, t, at) {
    c.globalAlpha = 0.18; c.fillStyle = '#ffb04a'; c.beginPath(); c.arc(W * 0.8, 40, 26, 0, TAU); c.fill(); c.globalAlpha = 0.08; c.beginPath(); c.arc(W * 0.8, 40, 40, 0, TAU); c.fill();
    c.globalAlpha = 0.85; for (let i = 0; i < 12; i++) { const [x, y] = at(i, 34 + (i % 3) * 8, Math.sin(i) * 6, 30), Y = y + Math.sin(t * 3 + i) * 6, w = Math.sin(t * 16 + i * 2) > 0 ? 2 : -1; R(c, x - 1, Y, 3, 2, '#1d1420'); R(c, x - 5, Y - w, 4, 1, '#1d1420'); R(c, x + 2, Y - w, 4, 1, '#1d1420'); R(c, x - 6, Y - w * 1.5, 1, 1, '#1d1420'); R(c, x + 6, Y - w * 1.5, 1, 1, '#1d1420'); }
    c.globalAlpha = 1; for (let i = 0; i < 18; i++) { const [x, y] = at(i + 20, -8, 14 + (i % 3) * 4), s = Math.sin(t * 1.5 + i); R(c, x + s * 10, y, 3, 2, ['#c85a1a', '#e08a2a', '#8a3a1a'][i % 3]); }
  },
  // Spooky Season, even years: fog rolling along the ground, and pale ghost lights
  fog(c, W, H, t, at) {
    for (let b = 0; b < 3; b++) for (let x = -40; x < W + 40; x += 30) { const y = H - 30 - b * 26 + Math.sin(x * 0.02 + t * 0.4 + b) * 8, X = x + ((t * (8 + b * 4)) % 30); c.globalAlpha = 0.07; c.fillStyle = '#d8e0f0'; c.beginPath(); c.ellipse(X, y, 34, 14, 0, 0, TAU); c.fill(); }
    for (let i = 0; i < 10; i++) { const [x, y] = at(i, 3, -6, 20), k = Math.sin(t * 1.4 + i * 2); if (k > 0) { c.globalAlpha = k * 0.3; c.fillStyle = '#a8ffe0'; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); c.globalAlpha = k * 0.8; R(c, x - 1, y - 1, 2, 2, '#e8fff4'); } }
  },
  // Harvest, odd years: autumn leaves tumbling down on the wind
  leaves(c, W, H, t, at) {
    for (let i = 0; i < 40; i++) { const [x, y] = at(i, -16, 15 + (i % 4) * 6), s = Math.sin(t * 1.6 + i * 1.2), X = x + s * 16, col = ['#c8402a', '#e08a2a', '#e0b850', '#8a3a1a'][i % 4]; R(c, X, y + s * 3, 4, 2, col); R(c, X + 1, y + s * 3 - 1, 2, 4, col); R(c, X + (s > 0 ? 3 : 0), y + s * 3 + 1, 1, 2, '#5a2a10'); }
  },
  // Harvest, even years: first frost. Snowflakes, sparkle, frost at the top of the screen
  frost(c, W, H, t, at) {
    for (let i = 0; i < 46; i++) { const [x, y] = at(i, 4, 14 + (i % 4) * 5), X = x + Math.sin(t + i) * 6; c.globalAlpha = 0.8; if (i % 6) R(c, X, y, i % 3 ? 1 : 2, i % 3 ? 1 : 2, '#ffffff'); else { R(c, X - 2, y, 5, 1, '#e8f4ff'); R(c, X, y - 2, 1, 5, '#e8f4ff'); } }
    c.globalAlpha = 0.12; const g = c.createLinearGradient(0, 0, 0, H * 0.3); g.addColorStop(0, '#e0f4ff'); g.addColorStop(1, 'rgba(224,244,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H * 0.3);
  },
};
export function drawEventFx(c, kind, W, H, t, camX = 0, camY = 0) {
  if (!FX[kind]) return;
  const at = (i, vx, vy, pad = 14) => { const w = W + pad * 2, h = H + pad * 2, z = 0.7 + ((i * 7) % 10) * 0.06, m = (v, n) => ((v % n) + n) % n; return [m(i * 97.31 + (i * i * 13.7) % 211 + vx * t - camX * z, w) - pad, m(i * 53.17 + (i * i * 7.3) % 157 + vy * t - camY * z, h) - pad]; };
  c.save(); FX[kind](c, W, H, t, at); c.restore();
}

// What bursts out of a foe: [colours, size, gravity, glow]
const POP = { sizzle: [['#ffcf4a', '#ff7a1a', '#c8c8d8'], 3, 60, 1], fireflies: [['#d8ff6a', '#f4ffb0', '#3ac07a'], 2, -30, 1], fireworks: [PARTY, 2, 80, 1], meteors: [['#ffffff', '#9ae0ff', '#ffe8a0'], 2, 40, 1], midway: [['#e0302a', '#ffd24c', '#5ab4ff', '#ffffff'], 3, 120], bubbles: [['#ffb0e0', '#b0e8ff', '#fff0a0'], 3, -50], paper: [['#fbf6ea', '#9ac8f0', '#ff9a9a'], 3, 60], science: [['#a8f48a', '#7ae0ff', '#ff8ad8'], 2, -40, 1], bats: [['#e07018', '#ffb04a', '#1d1420'], 3, 70], fog: [['#d8e0f0', '#a8ffe0', '#ffffff'], 3, -20, 1], leaves: [['#c8402a', '#e08a2a', '#e0b850'], 3, 50], frost: [['#ffffff', '#c8e8ff', '#a8c8e0'], 2, 30, 1], confetti: [PARTY, 3, 130], aurora: [['#5affc8', '#8a6aff', '#ffffff'], 2, -50, 1], petals: [['#e0305a', '#ff9ac0', '#ffd0dc'], 3, 40], hearts: [['#ff5a9a', '#ff90c4'], 3, -60], clovers: [['#5cc44c', '#c4ee6c', '#ffd24c'], 3, 70], rainbow: [BOW, 3, 90], fairydust: [['#ffd0f0', '#fff0a0', '#b8ffd0'], 2, -20, 1], storybook: [['#fff4d8', '#e0b0ff', '#5a3a5a'], 3, 50], embers: [['#ffcf4a', '#ff7a1a', '#ff3a1a'], 3, -90, 1], ashfeathers: [['#f0f4ff', '#2a2436', '#86e4ff'], 3, 25] };
const ICON = { sizzle: '🍔', fireflies: '🍉', fireworks: '🎆', meteors: '🌟', midway: '🎟️', bubbles: '🎈', paper: '✏️', science: '💡', bats: '🦇', fog: '👻', leaves: '🍂', frost: '🦃', petals: '🌹', hearts: '💗', clovers: '🍀', rainbow: '🌈', confetti: '🎉', fairydust: '✨' };
let cur; // today's event, looked up once per run
// TWIST[event id](G, foe): what that event adds to every kill, in every mode (partyfx.js fills it in)
export const TWIST = {};
let ev;
export const startFx = (G) => { const id = activeHoliday(); ev = id; cur = id && POP[HOLIDAYS[id].fx] ? HOLIDAYS[id].fx : null; if (G) G.tw = {}; };
export function killFx(G, e) { // every foe, in every mode, while the event is on
  if (ev && TWIST[ev]) TWIST[ev](G, e);
  if (!cur) return; const [cols, size, grav, glow] = POP[cur], n = e.boss ? 60 : e.elite ? 18 : 5;
  for (let i = 0; i < n; i++) G.spark(e.x, e.y - e.hy, 1, pick(cols), e.boss ? 190 : 85, rand(0.4, 0.9), size, !!glow, grav);
  if (e.elite && ICON[cur]) G.text(e.x, e.y - e.hy - 10, 0, '#ffffff', true, ICON[cur]);
}
// The weather inside an event's own lair
export const lairFx = (G, c, W, H, t) => { if (G.L.fx) drawEventFx(c, G.L.fx(), W, H, t, G.cam.x, G.cam.y); };
