// Title screens: a new one unlocks at prestige 1, 3, 5, 7 and 10 (the best prestige of any hero).
// The newest unlocked one shows by default; the 🎨 button on the title cycles through the unlocked ones.
import { save, meta, persistMeta, peekProfile } from './save.js';
import { ORDER } from './characters.js';
import { rand, TAU } from './util.js';

export const TITLES = [
  { at: 0, id: 'ember', name: 'Ember', bg: ['#1a0604', '#5a1404'], p: ['#ff6a1a', '#ffcf4a'], glow: '#ff4a00', logo: '#ffcf3a', shade: '#7a1a00', move: 'up' },
  { at: 1, id: 'star', name: 'Starfall', bg: ['#03061a', '#1a1a4a'], p: ['#ffffff', '#9ad0ff'], glow: '#5a8aff', logo: '#e8f0ff', shade: '#1a2a7a', move: 'fall' },
  { at: 3, id: 'aurora', name: 'Swamp Aurora', bg: ['#02120c', '#0a3a2a'], p: ['#5affb0', '#c08aff'], glow: '#3affa0', logo: '#a0ffd0', shade: '#0a4a3a', move: 'drift', bands: ['#3affa0', '#b05aff'] },
  { at: 5, id: 'royal', name: 'Royal Night', bg: ['#12041c', '#4a0a5a'], p: ['#ff9aff', '#ffd84a'], glow: '#c05aff', logo: '#ffb0ff', shade: '#4a0a5a', move: 'swirl' },
  { at: 7, id: 'diamond', name: 'Diamond', bg: ['#03121e', '#0a4a6a'], p: ['#e0ffff', '#7ad8ff'], glow: '#7ad8ff', logo: '#e0ffff', shade: '#0a3a5a', move: 'fall' },
  { at: 10, id: 'gold', name: 'Solid Gold', bg: ['#2a1800', '#8a5a00'], p: ['#fff0a0', '#ffcf3a'], glow: '#ffcf3a', logo: '#fff0a0', shade: '#7a4a00', move: 'up', rays: true },
  // month-only: earned on that month's event pass (calendar.js), never by prestige
  { ev: 'grill', id: 'tgrill', name: 'Backyard Sunset', bg: ['#2a0c14', '#c8501a'], p: ['#ffcf4a', '#ff7a1a'], glow: '#ff8a2a', logo: '#ffe08a', shade: '#7a2a0a', move: 'up' },
  { ev: 'starfire', id: 'tstar', name: 'Starfire Night', bg: ['#02041a', '#1a1a5a'], p: ['#ff5a4a', '#ffffff'], glow: '#5a7aff', logo: '#ffffff', shade: '#8a1418', move: 'fall', rays: true },
  { ev: 'midway', id: 'tfair', name: 'Midway Lights', bg: ['#1a0418', '#5a1a4a'], p: ['#ffd24c', '#ff90c4'], glow: '#ff5a9a', logo: '#fff0a0', shade: '#7a1430', move: 'swirl' },
  { ev: 'recess', id: 'tschool', name: 'Chalkboard', bg: ['#0a1a10', '#1e3a28'], p: ['#ffffff', '#ffe08a'], glow: '#a8f48a', logo: '#f4fff0', shade: '#0a2a18', move: 'drift', bands: ['#ffffff', '#7ae0ff'] },
  { ev: 'haunt', id: 'tspooky', name: 'Haunted Moon', bg: ['#08040e', '#2a1438'], p: ['#ffa02a', '#a8f04a'], glow: '#ff8a1a', logo: '#ffcf7a', shade: '#3a0a4a', move: 'drift', bands: ['#a8f04a', '#ff8a1a'] },
  { ev: 'gobble', id: 'tharvest', name: 'Harvest Gold', bg: ['#1a0c04', '#6a3410'], p: ['#e0b850', '#c8402a'], glow: '#e08a2a', logo: '#ffe8a0', shade: '#5a2008', move: 'fall' },
];
const evOwned = (t) => !!(((meta.holOwn || {}).titles || {})[t.id]);

export const bestPrestige = () => Math.max(save.prestige || 0, ...ORDER.map((id) => (peekProfile(id) || {}).prestige || 0));
export const unlockedTitles = () => { const pr = bestPrestige(); return TITLES.filter((t) => (t.ev ? evOwned(t) : t.at <= pr)); };
export const titleAt = (pr) => TITLES.find((t) => t.at === pr); // the one a prestige just unlocked, if any
export function currentTitle() {
  const un = unlockedTitles();
  return un.find((t) => t.id === meta.title) || un[un.length - 1];
}
export function cycleTitle() {
  const un = unlockedTitles(), i = un.indexOf(currentTitle());
  meta.title = un[(i + 1) % un.length].id; persistMeta();
  return currentTitle();
}
// colours for the DOM half of the title (logo, picture glow)
export function styleTitle(el) {
  const T = currentTitle();
  el.style.setProperty('--tglow', T.glow); el.style.setProperty('--tlogo', T.logo); el.style.setProperty('--tshade', T.shade);
  el.dataset.theme = T.id;
  const tag = el.querySelector('.tag1'); if (tag) { tag.dataset.base = tag.dataset.base || tag.textContent; tag.textContent = T.ev ? `📅 ${T.name}` : T.at ? `⭐ Prestige ${bestPrestige()} · ${T.name}` : tag.dataset.base; }
  const b = document.getElementById('tTheme');
  if (b) b.classList.toggle('hidden', unlockedTitles().length < 2);
}

// canvas half: the backdrop and its particles
export class TitleFx {
  constructor(W, H) { this.W = W; this.H = H; this.t = 0; this.T = currentTitle(); this.e = []; for (let i = 0; i < 80; i++) this.e.push(this.mk(true)); }
  mk(any) {
    const { W, H } = this, m = this.T.move;
    return { x: rand(W), y: any ? rand(H) : m === 'fall' ? -4 : H + 4, v: m === 'fall' ? rand(8, 30) : rand(10, 40), s: rand(1, 3), w: rand(TAU), r: rand(30, Math.max(W, H) * 0.6) };
  }
  update(dt, W, H) {
    this.W = W; this.H = H; this.t += dt;
    const T = currentTitle(); if (T !== this.T) { this.T = T; this.e = this.e.map(() => this.mk(true)); }
    const m = T.move, t = this.t;
    for (const e of this.e) {
      if (m === 'up') { e.y -= e.v * dt; e.x += Math.sin(t * 2 + e.w) * 8 * dt; if (e.y < -4) Object.assign(e, this.mk(false)); }
      else if (m === 'fall') { e.y += e.v * dt; e.x += e.v * 0.3 * dt; if (e.y > H + 4) Object.assign(e, this.mk(false)); }
      else if (m === 'drift') { e.x += e.v * 0.5 * dt; e.y += Math.sin(t + e.w) * 6 * dt; if (e.x > W + 4) { e.x = -4; e.y = rand(H); } }
      else { e.w += dt * (12 / e.r); e.x = W / 2 + Math.cos(e.w) * e.r; e.y = H / 2 + Math.sin(e.w) * e.r * 0.6; }
    }
  }
  draw(c) {
    const { W, H } = this, T = this.T, t = this.t;
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (T.bands) { // aurora ribbons
      c.globalCompositeOperation = 'lighter';
      T.bands.forEach((col, k) => { c.globalAlpha = 0.12; c.fillStyle = col; for (let x = 0; x < W; x += 4) { const y = H * (0.22 + k * 0.12) + Math.sin(x * 0.012 + t * 0.6 + k * 2) * 22; c.fillRect(x, y, 4, 40 + Math.sin(x * 0.03 + t) * 14); } });
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (T.rays) { // gold: slow sun rays from the top
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.08; c.fillStyle = '#ffdf6a';
      for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + (k - 3) * 0.3 + Math.sin(t * 0.3) * 0.05, L = H * 2; c.beginPath(); c.moveTo(W / 2, -20); c.lineTo(W / 2 + Math.cos(a - 0.05) * L, -20 + Math.sin(a - 0.05) * L); c.lineTo(W / 2 + Math.cos(a + 0.05) * L, -20 + Math.sin(a + 0.05) * L); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    const tw = T.move === 'fall' || T.move === 'swirl';
    for (const e of this.e) {
      c.fillStyle = e.s > 2 ? T.p[1] : T.p[0];
      if (tw) c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + e.w * 5);
      c.fillRect(e.x, e.y, e.s, e.s);
    }
    c.globalAlpha = 1;
  }
}
