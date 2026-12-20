// Hero ultimates (weapons.js ALT_ULTS): ultimates a hero swaps in for any weapon's own at the weapon picker.
// Each is a ULT entry like the holiday ones: { t, start(G), tick(G, f, dt), draw(G, ctx, f, t) }.
// The shield (G.shieldHp until G.shieldT, soaked in game.js damagePlayer) and the speed boost (G.zoomT, game.js zoom())
// outlast the ultimate itself; drawShield draws both.
import { TAU, rand, pick } from './util.js';
import { E } from './sprites.js';
import { drawIcon } from './icons.js';
import { sfx } from './audio.js';
import { ULT } from './holidayfx.js';

const SHIELD = 0.4, SHIELD_T = 8, ZOOM_T = 6; // shield = 40% max HP for 8s, +40% move speed for 6s
const FALL = 0.45; // seconds a hand takes to drop

// the nearest foes within r, the boss too
function close(G, at, r) {
  const L = []; G.near(at.x, at.y, r, (e) => { if (!e.golden && !e.prop && Math.hypot(e.x - at.x, e.y - at.y) < r) L.push(e); });
  const B = G.boss; if (B && !B.dead && Math.hypot(B.x - at.x, B.y - at.y) < r + 20) L.push(B);
  return L;
}

Object.assign(ULT, {
  // Western Pat Down (Dacius, Twobeard): giant hands rain down and pat every foe nearby; you get a shield and fast feet
  patdown: { t: 3.2,
    start(G) {
      const p = G.p, f = G.ultFx;
      f.hands = []; f.n = 0;
      G.shieldHp = Math.round(p.maxHp * SHIELD); G.shieldT = G.time + SHIELD_T; G.zoomT = G.time + ZOOM_T;
      G.ring(p.x, p.y, 34, '#9ad8ff'); G.ring(p.x, p.y, 90, '#ffd24c');
      G.text(p.x, p.y - 46, 0, '#ffd24c', true, 'HANDS UP!');
      sfx.whoosh();
    },
    tick(G, f, dt) {
      const p = G.p;
      for (let i = f.hands.length - 1; i >= 0; i--) { // hands that reach the ground pat whatever is under them
        const h = f.hands[i]; h.t -= dt; if (h.t > 0) continue;
        f.hands.splice(i, 1);
        const r = 30 * p.area;
        G.meleeHit(h.x, h.y, r, p.baseDmg * 5, 110, { quiet: Math.random() < 0.6 });
        for (const e of close(G, h, r + 8)) if (!e.boss && !e.dead) e.frz = Math.max(e.frz || 0, G.time + 0.5); // frisked: frozen for a moment
        G.ring(h.x, h.y, r, '#ffd24c'); G.burst(h.x, h.y - 4, 8, pick(['#ffd7a0', '#ffe07a', '#ffffff']), 90, 0.4);
        if (++f.n % 6 === 0) G.text(h.x, h.y - 30, 0, '#ffe07a', true, pick(['PAT!', 'FRISKED!', 'PAT PAT!']));
        G.shake = Math.max(G.shake, 2); if (Math.random() < 0.5) sfx.smash(); else sfx.hit();
      }
      if (f.t < FALL + 0.05 || f.acc > 0) return; // stop dropping in time for the last hand to land
      f.acc = 0.08;
      for (let k = 0; k < 2; k++) {
        const L = close(G, p, 250), e = L.length ? pick(L) : null;
        f.hands.push({ x: e ? e.x + rand(-6, 6) : p.x + rand(-170, 170), y: e ? e.y + rand(-6, 6) : p.y + rand(-110, 110), t: FALL + k * 0.04, T: FALL, ic: pick(['🖐️', '✋']), fl: Math.random() < 0.5 });
      }
      if (Math.random() < 0.3) sfx.whoosh();
    },
    draw(G, c, f) {
      for (const h of f.hands) {
        const k = Math.max(0, h.t / h.T), gy = h.y - G.world.zAt(h.x, h.y), s = 1 - k * 0.6;
        E(c, h.x, gy, 13 * s, 5 * s, '#0005'); // its shadow grows as it falls
        c.save(); c.translate(Math.round(h.x), Math.round(gy - 10 - k * k * 220)); if (h.fl) c.scale(-1, 1);
        drawIcon(c, h.ic, 0, 0, 26); c.restore();
      }
    } },
});

// the shield bubble and the speed-boost streaks, drawn over the hero while they last
export function drawShield(G, c, t) {
  const p = G.p, y = p.y - p.zs;
  if (G.shieldHp > 0 && G.shieldT > G.time) {
    const left = G.shieldT - G.time, blink = left < 1.5 && Math.floor(t * 10) % 2 === 0;
    if (!blink) {
      c.globalAlpha = 0.18; E(c, p.x, y - 12, 19, 21, '#9ad8ff');
      c.globalAlpha = 0.85; c.strokeStyle = '#bfe8ff'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, y - 12, 19, 21, 0, 0, TAU); c.stroke();
      c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.fillRect(Math.round(p.x - 11), Math.round(y - 27), 4, 2); c.fillRect(Math.round(p.x - 13), Math.round(y - 24), 2, 3); // the shine, top left
      c.globalAlpha = 1;
    }
  }
  if (G.zoomT > G.time) { // speed lines at the feet
    c.globalAlpha = 0.7; c.fillStyle = '#ffe07a';
    for (let i = 0; i < 3; i++) { const q = (t * 9 + i * 0.33) % 1; c.fillRect(Math.round(p.x - 10 - q * 10), Math.round(y - 3 - i * 5), Math.round(6 * (1 - q)) + 1, 1); c.fillRect(Math.round(p.x + 4 + q * 10), Math.round(y - 3 - i * 5), Math.round(6 * (1 - q)) + 1, 1); }
    c.globalAlpha = 1;
  }
}
