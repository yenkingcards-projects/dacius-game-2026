// Hero treasures: two rare finds per hero, each built from something that hero loves (see eggs.js / relics).
// One may turn up in a big building on a Hell Run or Endless stage (about 1 stage in 3). Its power lasts for
// that stage; the first find of each is kept for good on the Records shelf.
// To add one: append { id, icon, name, desc, say, on(G, p) → undo, aura?, pet?, orbit?, soak?, vuln? } to a hero.
import { CH } from './characters.js';
import { save, persist } from './save.js';
import { TAU, rand } from './util.js';
import { drawIcon } from './icons.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';

const stat = (f) => (G, p) => f(p, 1) || (() => f(p, -1)); // f(p, +1) applies, f(p, -1) takes it back
export const TREASURES = {
  dacius: [
    { id: 'brisket', icon: '🍖', name: 'Golden Brisket', desc: '+3 HP/s and +20 max HP this stage', say: 'Twelve hours on the smoker. Worth every minute.', on: stat((p, s) => { p.regen += 3 * s; p.maxHp += 20 * s; if (s > 0) p.hp += 20; p.hp = Math.min(p.hp, p.maxHp); }) },
    { id: 'belt', icon: '🔫', name: "Gerald's Spare Belt", desc: '+40% fire rate and +1 pierce this stage', say: 'Fresh belt for Gerald. He looks happier already.', on: stat((p, s) => { p.fireRate *= s > 0 ? 1.4 : 1 / 1.4; p.pierce += s; }) },
  ],
  twobeard: [
    { id: 'ball', icon: '🏀', name: 'Championship Ball', desc: 'A slam dunk shockwave every 4s this stage', say: 'Both beards say it: this one goes in the trophy case.', aura: { every: 4, r: 75, f: 1.2, col: '#ff8a2a' } },
    { id: 'holo', icon: '🃏', name: 'Holo Rare Card', desc: 'Opens two treasure chests right now', say: 'IT IS SHINY. Nobody breathe on it.', on: (G) => { G.pendingChest += 2; } },
  ],
  kenny: [
    { id: 'cat', icon: '🐈', name: 'Stray Cat Buddy', desc: 'A cat follows you and pounces on foes this stage', say: 'You want to come with me, little guy? Okay. Okay!', pet: true },
    { id: 'gsponge', icon: '🧽', name: 'Golden Sponge', desc: 'Soaks up the next 6 hits this stage', say: 'Absorbent AND golden. What a time to be alive.', soak: 6 },
  ],
  barnold: [
    { id: 'sketch', icon: '🖼️', name: 'Masterpiece Sketch', desc: 'Foes take +30% damage this stage', say: 'I drew all their weak spots. And a mustache on each one.', vuln: 1.3 },
    { id: 'gbaguette', icon: '🥖', name: 'Bottomless Baguette', desc: 'Heal 4 per kill and +15% speed this stage', say: 'It never runs out. This is a miracle. Merci!', on: stat((p, s) => { p.killHeal += 4 * s; p.speed *= s > 0 ? 1.15 : 1 / 1.15; }) },
  ],
  thrillhouse: [
    { id: 'spellbook', icon: '📕', name: 'Overdue Spellbook', desc: 'A storm of pages blasts foes every 5s this stage', say: 'Forty years overdue. The fines are… magical.', aura: { every: 5, r: 95, f: 1.1, col: '#c06aff' } },
    { id: 'stash', icon: '🐿️', name: "Squirrel's Stash", desc: 'Triple pickup range and +50% XP this stage', say: 'The squirrel shared. That is the highest honour.', on: stat((p, s) => { p.pickup *= s > 0 ? 3 : 1 / 3; p.xpMul *= s > 0 ? 1.5 : 1 / 1.5; }) },
  ],
  bbear: [
    { id: 'pianokey', icon: '🎹', name: 'Grand Piano Key', desc: 'A chord every 5s: hits foes, heals you 6', say: 'Middle C! Everybody sing along!', aura: { every: 5, r: 85, f: 1, col: '#7ad0ff', heal: 6 } },
    { id: 'monarch', icon: '🦋', name: 'Monarch Swarm', desc: 'Five butterflies circle you and sting foes this stage', say: 'You all grew up so fast. Go get them, friends!', orbit: 5 },
  ],
};
const list = () => TREASURES[CH.id] || TREASURES.dacius;
export const treasureById = (id) => Object.values(TREASURES).flat().find((t) => t.id === id);

// pick one for this stage (ones you haven't found yet come first); null if none should spawn
export function rollTreasure(G) {
  if (G.mode !== 'hell' && G.mode !== 'endless') return null;
  if (Math.random() > 0.34) return null;
  const all = list(), fresh = all.filter((t) => !(save.treasures || {})[t.id]);
  const pool = fresh.length && Math.random() < 0.75 ? fresh : all;
  return pool[(Math.random() * pool.length) | 0];
}

export function takeTreasure(G, o) {
  const t = treasureById(o.id); if (!t) return;
  clearTreasure(G);
  const p = G.p, S = (G.treas = { t, undo: null, tick: 1.2, pet: null, soak: t.soak || 0, ang: 0, hit: 0 });
  if (t.on) S.undo = t.on(G, p) || null;
  if (t.pet) S.pet = { x: p.x - 16, y: p.y, cd: 0, jump: 0, tx: 0, ty: 0 };
  save.treasures = save.treasures || {};
  const first = !save.treasures[t.id]; save.treasures[t.id] = (save.treasures[t.id] || 0) + 1; persist();
  G.burst(o.x, o.y - 10, 50, '#ffe07a', 160, 1); G.ring(o.x, o.y, 80, '#ffe07a'); sfx.infinite(); G.shake = Math.max(G.shake, 4);
  UI.addBuff(t.icon, `${t.name}: ${t.desc}`);
  UI.banner(`${t.icon} ${t.name.toUpperCase()}`, first ? `New treasure! ${t.desc}` : t.desc, 3000, 'inf');
  UI.say('casual', t.say);
  if (first) { const n = list().filter((q) => save.treasures[q.id]).length; UI.toast(`🏆 Treasure shelf ${n}/${list().length}`); }
}
export function clearTreasure(G) {
  const S = G.treas; if (!S) return;
  if (S.undo) S.undo(G.p);
  UI.dropBuff(`${S.t.name}: ${S.t.desc}`);
  G.treas = null;
}
// hooks called from game.js
export const treasureVuln = (G) => (G.treas && G.treas.t.vuln) || 1;
export function treasureSoak(G) {
  const S = G.treas; if (!S || S.soak <= 0) return false;
  S.soak--; const p = G.p; p.inv = 0.5;
  G.spark(p.x, p.y - 12, 12, '#ffe07a', 80, 0.5, 2, true); G.text(p.x, p.y - 30, 0, '#ffe07a', false, S.soak ? `🧽 ${S.soak}` : '🧽 all soaked up');
  return true;
}
export function updateTreasure(G, dt) {
  const S = G.treas; if (!S) return;
  const t = S.t, p = G.p, dmg = 30 + G.lvl * 3;
  if (t.aura) {
    S.tick -= dt;
    if (S.tick <= 0 && G.enemies.length) {
      S.tick = t.aura.every; const R = t.aura.r * p.area;
      G.aoe(p.x, p.y, R, dmg * t.aura.f, 170); G.ring(p.x, p.y, R, t.aura.col); G.ring(p.x, p.y, R * 0.6, '#ffffff');
      G.burst(p.x, p.y - 14, 14, t.aura.col, 100, 0.6); sfx.chord(); G.shake = Math.max(G.shake, 2);
      if (t.aura.heal) G.heal(t.aura.heal);
    }
  }
  if (t.pet) { // the cat trots after you and pounces on whatever is closest
    const c = S.pet; c.cd -= dt;
    if (c.jump > 0) { c.jump -= dt; c.x += (c.tx - c.x) * Math.min(1, dt * 12); c.y += (c.ty - c.y) * Math.min(1, dt * 12); }
    else {
      const gx = p.x - (p.face || 1) * 18, gy = p.y + 4, d = Math.hypot(gx - c.x, gy - c.y);
      if (d > 4) { const v = Math.max(80, d * 4); c.x += ((gx - c.x) / d) * Math.min(d, v * dt); c.y += ((gy - c.y) / d) * Math.min(d, v * dt); }
      if (c.cd <= 0) {
        let best = null, bd = 110 * 110;
        G.near(c.x, c.y, 110, (e) => { if (e.dead || e.prop || e.golden) return; const d2 = (e.x - c.x) ** 2 + (e.y - c.y) ** 2; if (d2 < bd) { bd = d2; best = e; } });
        if (best) { c.cd = 0.7; c.jump = 0.18; c.tx = best.x; c.ty = best.y; G.hurt(best, dmg * 0.45, { kb: 90, kbA: Math.atan2(best.y - c.y, best.x - c.x) }); G.spark(best.x, best.y - 8, 5, '#ffcf8a', 60, 0.3, 2, true); }
      }
    }
  }
  if (t.orbit) {
    S.ang += dt * 2.6; S.hit -= dt;
    if (S.hit <= 0) {
      S.hit = 0.3;
      for (let k = 0; k < t.orbit; k++) {
        const a = S.ang + (k / t.orbit) * TAU, bx = p.x + Math.cos(a) * 42, by = p.y - 8 + Math.sin(a) * 30;
        G.near(bx, by, 16, (e) => { if (!e.dead && !e.prop && Math.hypot(e.x - bx, e.y - by) < 14 + e.r) G.hurt(e, dmg * 0.22, { noText: true }); });
      }
    }
  }
}
export function drawTreasureFx(G, ctx, t) {
  const S = G.treas; if (!S) return;
  const p = G.p;
  if (S.t.pet) { const c = S.pet; drawIcon(ctx, '🐈', c.x, c.y - (c.jump > 0 ? 6 : 0) + Math.abs(Math.sin(t * 10)) * -1.5, 12); }
  if (S.t.orbit) for (let k = 0; k < S.t.orbit; k++) { const a = S.ang + (k / S.t.orbit) * TAU; drawIcon(ctx, '🦋', p.x + Math.cos(a) * 42, p.y - 2 + Math.sin(a) * 30 + Math.sin(t * 12 + k) * 2, 10); }
  if (S.soak > 0) { ctx.globalAlpha = 0.25 + Math.sin(t * 4) * 0.08; ctx.strokeStyle = '#ffe07a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.x, p.y - 12, 16, 20, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
}
// the treasure on its pedestal, waiting in a building
export function drawTreasureProp(ctx, o, y, t) {
  const tr = treasureById(o.id); if (!tr) return;
  ctx.fillStyle = '#5a4a3a'; ctx.fillRect(o.x - 9, y - 6, 18, 6); ctx.fillStyle = '#8a7a5a'; ctx.fillRect(o.x - 10, y - 8, 20, 3);
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,210,80,${0.22 + Math.sin(t * 4) * 0.08})`;
  ctx.beginPath(); ctx.arc(o.x, y - 18, 14, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  drawIcon(ctx, tr.icon, o.x, y - 9 + Math.sin(t * 3) * 1.5, 16);
  if (Math.random() < 0.05) ctx.fillStyle = '#fff', ctx.fillRect(o.x + rand(-10, 10), y - 18 + rand(-10, 10), 1, 1);
}
// Records shelf: this hero's treasures, found or not
export const treasureShelf = () => list().map((t) => ({ t, got: !!(save.treasures || {})[t.id] }));
