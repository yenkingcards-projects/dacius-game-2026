// Easter-egg relics: things Dacius loves, hidden around each level (mostly on top of plateaus).
// Finding one gives a buff for the rest of the run and adds it to the Garage trophy shelf forever.
// Completing a whole category unlocks a permanent SET bonus.
//
// To add a relic: append to RELICS with { id, cat, name, desc, apply(G, p) } and add a draw case in drawRelic.
import { text as itext } from './icons.js';
import { save } from './save.js';
import { TS } from './world.js';

const BASE_SETS = {
  pedal: { name: 'Pedalboard', icon: '🎛️', desc: 'Start every run holding the Black Telecaster. Power chords hit 50% harder.' },
  bbq: { name: 'Pitmaster', icon: '🍖', desc: 'Your pre-run meal counts twice.' },
  coffee: { name: 'Caffeinated', icon: '☕', desc: '+10% move speed and −15% dash cooldown, forever.' },
  car: { name: 'Road Warrior', icon: '🚗', desc: 'The Silver Sedan is parked in every level.' },
};

const BASE_RELICS = [
  { id: 'od_pedal', cat: 'pedal', icon: '🟢', color: '#3ab84a', name: 'Overdrive Pedal', desc: '+10% damage this run', apply: (G, p) => { p.dmgMul *= 1.1; } },
  { id: 'fuzz_pedal', cat: 'pedal', icon: '🔴', color: '#d0402a', name: 'Fuzz Pedal', desc: '+12% fire rate this run', apply: (G, p) => { p.fireRate *= 1.12; } },
  { id: 'delay_pedal', cat: 'pedal', icon: '🔵', color: '#3a7ad8', name: 'Delay Pedal', desc: 'Bullets pierce +1 demon', apply: (G, p) => { p.pierce++; } },
  { id: 'wah_pedal', cat: 'pedal', icon: '⚪', color: '#c8c8d0', name: 'Wah Pedal', desc: '+12% move speed', apply: (G, p) => { p.speed *= 1.12; } },
  { id: 'chorus_pedal', cat: 'pedal', icon: '🩵', color: '#5ad8c8', name: 'Chorus Pedal', desc: '+1 bullet per shot', apply: (G, p) => { p.projectiles++; } },
  { id: 'looper_pedal', cat: 'pedal', icon: '🟡', color: '#ffcf3a', name: 'Looper Pedal', desc: 'Dash cooldown −25%', apply: (G, p) => { p.dashCd *= 0.75; } },
  { id: 'tongs', cat: 'bbq', icon: '🥢', name: 'Brisket Tongs', desc: '+25 max HP', apply: (G, p) => { p.maxHp += 25; G.heal(25, true); } },
  { id: 'spatula', cat: 'bbq', icon: '🍳', name: 'Grill Spatula', desc: '+1 armor', apply: (G, p) => { p.armor += 1; } },
  { id: 'thermo', cat: 'bbq', icon: '🌡️', name: 'Smoker Thermometer', desc: 'Bullets burn demons (+5 burn/s)', apply: (G, p) => { p.burn += 5; } },
  { id: 'rub', cat: 'bbq', icon: '🧂', name: 'Secret Rib Rub', desc: 'Heal 0.25 HP per kill', apply: (G, p) => { p.killHeal += 0.25; } },
  { id: 'espresso', cat: 'coffee', icon: '☕', name: 'Espresso Shot', desc: '+15% move speed', apply: (G, p) => { p.speed *= 1.15; } },
  { id: 'coldbrew', cat: 'coffee', icon: '🧊', name: 'Cold Brew', desc: '+40% rage gain', apply: (G, p) => { p.rageGain *= 1.4; } },
  { id: 'frenchpress', cat: 'coffee', icon: '🫖', name: 'French Press', desc: '+20% XP', apply: (G, p) => { p.xpMul *= 1.2; } },
  { id: 'sedan', cat: 'car', icon: '🚗', name: 'Silver Sedan', desc: 'Hop in and ram demons for 10 seconds', apply: () => {} },
];
// Each hero can bring their own relics (characters.js `relics`). Dacius uses the lists above.
export let RELICS = BASE_RELICS, RELIC_SETS = BASE_SETS, relicById = {};
const BASE_IDS = new Set(BASE_RELICS.map((r) => r.id));
export function setRelicSkin(ch) {
  RELICS = ch.relics ? ch.relics.list : BASE_RELICS; RELIC_SETS = ch.relics ? ch.relics.sets : BASE_SETS;
  relicById = Object.fromEntries(RELICS.map((r) => [r.id, r]));
}
setRelicSkin({});
export const setDone = (cat) => { const l = RELICS.filter((r) => r.cat === cat); return l.length > 0 && l.every((r) => save.relics[r.id]); };
export const relicList = (ch) => (ch.relics ? ch.relics.list : BASE_RELICS);
export const relicsFound = () => RELICS.filter((r) => save.relics[r.id]).length;

// Hide relics: summits (height 2) first, then plateaus, then room corners. Unfound relics are favoured.
export function placeRelics(G) {
  const W = G.world, n = 2 + (G.levelIdx >= 1 ? 1 : 0), used = [];
  const spots = { 2: [], 1: [] };
  for (let i = 0; i < W.w * W.h; i++) {
    const h = W.hgt[i]; if (!h || W.g[i] !== 0 || W.st[i]) continue;
    if ([i - 1, i + 1, i - W.w, i + W.w].every((j) => W.hgt[j] === h && W.g[j] !== 2 && !W.st[j])) spots[h].push(i);
  }
  const far = (x, y) => Math.hypot(x - W.spawnX, y - W.spawnY) > 220 && used.every(([ux, uy]) => Math.hypot(ux - x, uy - y) > 260);
  const take = (arr) => {
    for (let k = 0; k < 60 && arr.length; k++) {
      const i = arr[(Math.random() * arr.length) | 0], x = (i % W.w) * TS + 8, y = ((i / W.w) | 0) * TS + 10;
      if (far(x, y)) return [x, y];
    }
    return null;
  };
  const pool = RELICS.filter((r) => r.cat !== 'car');
  for (let k = 0; k < n; k++) {
    let pos = take(spots[2]) || take(spots[1]);
    if (!pos && W.rooms.length) { const r = W.rooms[(Math.random() * W.rooms.length) | 0]; pos = [(r.x + 2) * TS, (r.y + 2) * TS + 4]; }
    if (!pos) break;
    const cand = pool.filter((r) => !G.props.some((o) => o.id === r.id));
    let tot = 0; for (const r of cand) tot += save.relics[r.id] ? 1 : 6;
    let x = Math.random() * tot, pick = cand[0];
    for (const r of cand) { x -= save.relics[r.id] ? 1 : 6; if (x <= 0) { pick = r; break; } }
    used.push(pos); G.props.push({ k: 'relic', id: pick.id, x: pos[0], y: pos[1] });
  }
  // the Silver Sedan: parked somewhere open on the ground floor
  if (G.mode !== 'golden' && Math.random() < (setDone('car') ? 1 : 0.4)) {
    for (let k = 0; k < 200; k++) {
      const tx = 4 + ((Math.random() * (W.w - 8)) | 0), ty = 4 + ((Math.random() * (W.h - 8)) | 0);
      let ok = true;
      for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -2; ox <= 2; ox++) { const i = (ty + oy) * W.w + tx + ox; if (W.g[i] !== 0 || W.hgt[i] || W.st[i]) { ok = false; break; } }
      const x = tx * TS + 8, y = ty * TS + 10;
      if (ok && Math.hypot(x - W.spawnX, y - W.spawnY) > 280) { G.props.push({ k: 'sedan', x, y }); break; }
    }
  }
}

const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
// small procedural pixel art, anchored bottom-centre at (x, y)
export function drawRelic(c, id, x, y, scale = 1) {
  const r = relicById[id];
  c.save(); c.translate(Math.round(x), Math.round(y)); if (scale !== 1) c.scale(scale, scale);
  if (!BASE_IDS.has(id)) { c.font = '13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; itext(c, r.icon, 0, -1); }
  else if (r.cat === 'pedal') {
    R(c, -6, -13, 12, 13, '#111'); R(c, -5, -12, 10, 11, r.color); R(c, -5, -12, 10, 2, '#ffffff55');
    R(c, -4, -10, 2, 2, '#ddd'); R(c, 2, -10, 2, 2, '#ddd'); R(c, -1, -10, 2, 2, '#ddd');
    R(c, -1, -7, 2, 1, '#ff2a2a'); R(c, -2, -5, 4, 3, '#999'); R(c, -1, -4, 2, 1, '#eee');
  } else if (id === 'espresso') {
    R(c, -5, -6, 10, 6, '#111'); R(c, -4, -5, 8, 5, '#f4f0e8'); R(c, 4, -4, 2, 3, '#f4f0e8'); R(c, -4, -5, 8, 1, '#5a3010'); R(c, -6, 0, 12, 1, '#ddd');
    R(c, -1, -10, 1, 3, '#ffffff88'); R(c, 1, -11, 1, 3, '#ffffff66');
  } else if (id === 'coldbrew') {
    R(c, -4, -14, 8, 14, '#111'); R(c, -3, -13, 6, 12, '#3a1a08'); R(c, -3, -13, 6, 2, '#c8eaff'); R(c, -2, -10, 2, 2, '#c8eaff'); R(c, 0, -7, 2, 2, '#c8eaff'); R(c, 1, -17, 1, 5, '#ff4a6a');
  } else if (id === 'frenchpress') {
    R(c, -4, -14, 9, 14, '#111'); R(c, -3, -12, 7, 11, '#5a3010'); R(c, -3, -12, 7, 3, '#c89a6a'); R(c, -4, -14, 9, 2, '#bbb'); R(c, 0, -17, 1, 3, '#bbb'); R(c, 4, -10, 3, 6, '#111');
  } else if (id === 'tongs') {
    R(c, -6, -2, 12, 2, '#111'); R(c, -6, -2, 4, 2, '#5a3a20');
    c.strokeStyle = '#ccc'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-2, -1); c.lineTo(7, -8); c.moveTo(-2, -1); c.lineTo(8, -4); c.stroke();
  } else if (id === 'spatula') {
    R(c, -1, -8, 2, 8, '#5a3a20'); R(c, -4, -14, 8, 6, '#111'); R(c, -3, -13, 6, 4, '#ccc'); R(c, -2, -12, 1, 2, '#888'); R(c, 1, -12, 1, 2, '#888');
  } else if (id === 'thermo') {
    c.fillStyle = '#111'; c.beginPath(); c.arc(0, -9, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#eee'; c.beginPath(); c.arc(0, -9, 4, 0, Math.PI * 2); c.fill();
    R(c, 0, -11, 1, 3, '#d02a2a'); R(c, 0, -4, 1, 4, '#aaa');
  } else if (id === 'rub') {
    R(c, -4, -12, 8, 12, '#111'); R(c, -3, -11, 6, 10, '#c0402a'); R(c, -3, -8, 6, 3, '#ffe0a0'); R(c, -3, -13, 6, 2, '#ddd');
  } else if (id === 'sedan') {
    drawSedan(c, 0, 0, 1);
  }
  c.restore();
}
// 32x14 silver four-door, facing right (dir = -1 faces left)
export function drawSedan(c, x, y, dir = 1, driver = false) {
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(dir, 1);
  R(c, -16, -9, 32, 7, '#111'); R(c, -15, -8, 30, 5, '#c8ccd4'); R(c, -15, -8, 30, 1, '#f0f2f6');
  R(c, -9, -14, 17, 6, '#111'); R(c, -8, -13, 15, 5, '#b0b4bc'); R(c, -7, -12, 6, 3, '#5a7a9a'); R(c, 0, -12, 6, 3, '#5a7a9a');
  if (driver) { R(c, 1, -14, 4, 4, '#eba57c'); R(c, 1, -15, 4, 1, '#2a1610'); }
  R(c, 14, -7, 2, 2, '#ffe07a'); R(c, -16, -7, 2, 2, '#d02020'); R(c, -15, -4, 30, 1, '#8a8e96');
  c.fillStyle = '#111'; c.beginPath(); c.arc(-9, -2, 3, 0, Math.PI * 2); c.arc(9, -2, 3, 0, Math.PI * 2); c.fill();
  R(c, -10, -3, 2, 2, '#888'); R(c, 8, -3, 2, 2, '#888');
  c.restore();
}
