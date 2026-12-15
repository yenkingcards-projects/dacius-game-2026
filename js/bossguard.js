// Infinite damage (∞ combos, BIGHACK) against things that should still feel like a fight.
// Normal foes still pop in one hit. Bosses, rival heroes, forts and their cores instead lose health at a fixed pace,
// and a boss stops at 75 / 50 / 25%: it raises a shield with three pips. Skills (burst, special, tree skill, slam, ultimate)
// each knock a pip off; left alone the shield runs out by itself.
// Without infinite damage one huge hit still can't skip a boss's 65% and 30% phases.
import { TAU, rand, clamp } from './util.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';

const GATES = [0.75, 0.5, 0.25], PHASES = [0.65, 0.3], GUARD_T = 9;
export const guarded = (e) => e.boss || e.champ || e.shadow || e.arena || (e.prop && (e.clash || e.ln));
// how much health one infinite hit may take right now: a share of max HP for the time since the last one
export function infBite(G, e) {
  const rate = e.boss || e.arena ? 0.055 : e.clash === 'core' || e.ln === 'core' ? 0.05 : 0.14;
  const dt = Math.min(0.5, G.time - (e.biteT ?? G.time - 0.15)); if (dt < 0.1) return 0;
  e.biteT = G.time; return e.maxHp * rate * dt;
}
const skillOn = (G) => G.skT > G.time || G.ultFx || G.burstT > G.time;
// dragons and swamp bosses, after every other multiplier. Returns the damage that lands.
export function bossTake(G, e, d) {
  const g = e.gd;
  if (g) {
    if (skillOn(G) && !(g.hitT > G.time)) popPip(G, e);
    else if (!(g.sayT > G.time)) { g.sayT = G.time + 0.7; G.text(e.x + rand(-8, 8), e.y - e.hy - 14, 0, '#7ac8ff', false, '🛡️ USE A SKILL'); }
    return 0;
  }
  if (e.state === 'enter' && G.infinite) return 0; // let it arrive
  const f = e.hp / e.maxHp, gates = G.infinite ? GATES : PHASES, gate = gates.find((q) => f > q + 1e-4);
  if (gate === undefined || e.hp - d > e.maxHp * gate) return d;
  const out = e.hp - e.maxHp * gate + e.maxHp * 1e-5;
  if (G.infinite) raise(G, e, gates.indexOf(gate));
  return out;
}
function raise(G, e, n) {
  e.gd = { pips: 3, t: GUARD_T }; sfx.roar(); G.shake = 8; G.summon(e, 3 + n * 2); G.ring(e.x, e.y, 70, '#7ac8ff');
  UI.banner(`🛡️ ${e.cfg.short} SHIELDS UP`, 'Skills break it: burst, special, ultimate', 2000, 'dragon');
  for (let k = 0; k < 10 + n * 4; k++) { const a = (k / (10 + n * 4)) * TAU; G.fireball(e.x, e.y - 20, a, 95, e.dmg * 0.5); }
}
function popPip(G, e) {
  const g = e.gd; g.pips--; g.hitT = G.time + 0.6; sfx.smash(); G.ring(e.x, e.y - 20, 50, '#ffffff'); G.burst(e.x, e.y - e.hy, 16, '#7ac8ff', 140, 0.6); G.shake = Math.max(G.shake, 5);
  if (g.pips <= 0) drop(G, e, 'SHIELD BROKEN!');
}
function drop(G, e, s) { e.gd = null; e.biteT = G.time; G.text(e.x, e.y - e.hy - 20, 0, '#ffe07a', true, s); sfx.level(); }
export function updateGuard(G, e, dt) {
  const g = e.gd; if (!g) return;
  g.t -= dt; if (g.t <= 0) return drop(G, e, 'shield fades');
  // skills whose own hits skip bosses still count when they go off next to one
  if (skillOn(G) && !(g.hitT > G.time) && Math.hypot(G.p.x - e.x, G.p.y - e.y) < 110) popPip(G, e);
}
export function drawGuard(G, ctx, e, t) {
  const g = e.gd; if (!g) return; const y = e.y - e.hy * 0.8, a = 0.35 + Math.sin(t * 6) * 0.12;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(90,170,255,${a * 0.35})`; ctx.strokeStyle = `rgba(140,210,255,${a + 0.3})`; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.x, y, 52, 48, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
  for (let k = 0; k < 3; k++) { const x = Math.round(e.x - 15 + k * 12), py = Math.round(y - 60); ctx.fillStyle = '#000'; ctx.fillRect(x - 1, py - 1, 9, 9); ctx.fillStyle = k < g.pips ? '#7ac8ff' : '#2a3444'; ctx.fillRect(x, py, 7, 7); if (k < g.pips) { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x, py, 7, 2); } }
  ctx.fillStyle = '#000'; ctx.fillRect(e.x - 18, y - 49, 36, 4); ctx.fillStyle = '#7ac8ff'; ctx.fillRect(e.x - 17, y - 48, 34 * clamp(g.t / GUARD_T, 0, 1), 2);
}
