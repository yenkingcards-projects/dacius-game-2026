// The run: 3 levels (4:30 kill-quota, 4:30 kill-quota, 10 min boss), cards, rage, ducks, Scorchmaw.
import { drawFronts } from './houses.js';
import { findSagaDoor, updateSagaDoor, drawSagaDoor, clearSagaPrompt } from './saga-door.js';
import Glass, { over } from './glass.js';
import { text as itext } from './icons.js';
import { TAU, rand, pick, clamp, lerp, weighted, angDiff, isTouch, cv } from './util.js';
import { World, TS, LH } from './world.js';
import { CUT_AT, Cutscene } from './cutscene.js';
import { HellCut, BruteCut, CdCut, EmperorCut, GeraldCut, thiefOf } from './scenes.js';
import { spr, drawGun, S, tint, heroArm, heroHand, rotSprite, ARM_UP, ARM_FORE, SHOULDER_X, SHOULDER_Y } from './sprites.js';
import { byId, offer, royalOffer, modOffer, COMBOS, TREE_BONUS, treeCount, TREES, TREE_SKILLS, SKILL_AT, JUMP_AT, heroTrees, treeInfo } from './cards.js';
import { arenaRun, ET, BOSSES as BASE_BOSSES, MODES, VARIANTS, tierName } from './levels.js';
import { CH } from './characters.js';
import { STORY } from './story.js';
import { THEMES } from './world.js';
import * as Lt from './light.js';
import { readableTheme } from './readability.js';
import { placeEgg, drawEgg, hitEgg } from './eggs.js';
import { rollTreasure, takeTreasure, clearTreasure, treasureVuln, treasureSoak, updateTreasure, drawTreasureFx, drawTreasureProp } from './treasures.js';
import { relicById, placeRelics, drawRelic, drawSedan, setDone, RELIC_SETS } from './relics.js';
import { applyMeta } from './meta.js';
import { updateEvents, EVENTS, drawEventGround, drawEventTop, drawBountyMark } from './events.js';
import { sfx, playMusic } from './audio.js';
import * as UI from './ui.js';
import { save, persist } from './save.js';
import { bountyOn, todayBounty } from './trials.js';
import { input, consume, clearFlags, mouse } from './input.js';
import { updateLair, drawLair } from './lair.js';
import './partylairs.js';
import { SPEC as HSPEC, ULT as HULT, GAD as HGAD } from './holidayfx.js';
import './partyfx.js';
import { startFx, killFx } from './eventfx.js';
import { WEAPONS, heroWeapons, borrowed, weaponOpen, ultOf } from './weapons.js';
import { drawShield } from './heroults.js';
import { SKINS } from './shop.js';
import { HOLIDAYS, activeHoliday, GEAR_BONUS, HUSTLE } from './holidays.js';
import { rollIngredient, INGREDIENTS, RARITY } from './kitchen.js';
import { setupPuzzles, updatePuzzles, drawPuzzles, miniPuzzles, smash } from './puzzles.js';
import { setupLanes, updateLanes, laneGoal, laneHit, lanesTake, lanesShield, lanesProp, updateChamp, champDown, lanesRespawn, drawLanesGround, drawLaneProp, drawChamp, drawLanesHud } from './lanes.js';
import { updateJungler, jungleTake, jungleDown, drawJungler, jgIdle } from './jungle.js';
import { updateShadow, shadowDown, drawShadow, clashRespawn, setupClash, updateClash, clashGoal, clashHit, hideHand, clashTake, clashProp, clashBossDown, drawClashGround, drawClashProp, drawClashHud } from './clash.js';
import { ARENA, arenaTheme, spawnArenaBoss, updateArena, updateArenaFx, arenaTake, arenaProp, drawArenaGround, drawArenaBoss, drawPylon } from './arena.js';
import { guarded, infBite, bossTake, updateGuard, drawGuard } from './bossguard.js';
import { warpSprite } from './rig.js';
import { shrineOk, placeShrine, updateShrine, drawShrine, miniShrine, calmOn, drawCalm, openChest } from './shrines.js';
import { blessOffer } from './perks.js';
import { setupExplore, updateExplore, drawExplore, miniExplore } from './explore.js';
import { rollTrait, traitSteer, traitUpdate, traitHit, traitKill, drawTrait } from './mobs.js';
import { updateMech, mechTake, drawMechGround, drawMechOver } from './bossmech.js';
import { updateBossStage, endStage, shedBits, stageProp, muzzle, drawStageGround, drawStageOver, drawBeast, drawStun, drawRoot } from './bossstage.js';

const CAP = isTouch ? 150 : 230, PCAP = isTouch ? 260 : 520, CELL = 32;
// Auto-pick order at the end of a level: rarer is better; a snack only counts when you are hurt.
const RANK = { common: 1, rare: 2, epic: 3, legendary: 4, combo: 5 };
const rank = (c, p) => (c.id === 'snack' ? (p.hp < p.maxHp * 0.5 ? 1.5 : 0.1) : c.id === 'surge' ? 0.5 : RANK[c.rar] || 1);
// XP for level l. Meant to match what a level of the run pays out, so cards arrive at a steady beat (see Game.pace).
const need = (l) => Math.round(18 + 20 * l + 0.95 * l * l);
const dull = (cards) => cards.every((c) => c.filler || c.id === 'snack'); // nothing left worth a menu

// Gatling Gauntlet: a steel fist (finger rows, thumb, gold cuff, glowing core) as 1x pixel art pointing +x.
// rotSprite turns it to one of 16 angles and outlines it, so it stays crisp like the rest of the hero.
const fistSrc = {};
function gatlingFist(hot, skin) { // skin: [mid, light, dark, icing] for a baked pair
  const lk = CH.look, key = (skin ? skin[0] : lk.a + lk.t + (lk.core || '')) + hot;
  if (fistSrc[key]) return fistSrc[key];
  const c = cv(12, 10), g = c.getContext('2d'), R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (skin) {
    const [m, l, d, w] = skin; R(0, 2, 3, 6, '#e03c32'); R(1, 2, 1, 6, w); R(4, 0, 6, 10, m); R(3, 1, 8, 8, m); R(11, 2, 1, 6, m); R(4, 0, 6, 1, l); R(3, 1, 1, 4, l); R(4, 9, 6, 1, d);
    for (let i = 0; i < 4; i++) { R(8, 1 + i * 2, 3, 1, w); R(8, 2 + i * 2, 3, 1, d); } R(4, 3, 2, 2, hot ? '#ffffff' : '#5cc44c'); R(4, 6, 2, 2, '#ffd24c'); return (fistSrc[key] = c);
  }
  R(0, 2, 3, 6, lk.aLo); R(1, 2, 1, 6, lk.t); R(0, 2, 3, 1, lk.a); // cuff
  R(4, 0, 6, 10, '#6a6a7c'); R(3, 1, 8, 8, '#6a6a7c'); R(11, 2, 1, 6, '#6a6a7c'); R(4, 0, 6, 1, '#9a9aae'); // fist
  for (let i = 0; i < 4; i++) { R(7, 1 + i * 2, 4, 1, '#b8b8cc'); R(7, 2 + i * 2, 4, 1, '#56566a'); R(10, 1 + i * 2, 1, 1, '#e8e8f8'); }
  R(11, 3, 1, 1, lk.t); R(11, 6, 1, 1, lk.t); // knuckle studs
  R(3, 7, 5, 2, '#c8c8dc'); R(3, 8, 5, 1, '#8a8a9c'); // thumb
  R(4, 2, 2, 2, hot ? '#ffffff' : lk.core || '#ffb03a');
  return (fistSrc[key] = c);
}
// k = punch power 0..1 (adds speed lines and a hot core)
function drawFist(ctx, x, y, a, k, skin) {
  const hot = k > 0.3, lk = CH.look, img = rotSprite('fist' + (skin ? skin[0] : lk.a + lk.t) + hot, gatlingFist(hot, skin), a, Math.cos(a) < 0);
  if (hot) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(a); ctx.fillStyle = `rgba(255,240,200,${0.55 * k})`;
    for (const o of [-3, 0, 3]) ctx.fillRect(-14 - 6 * k, o, 8 + 6 * k, 1);
    ctx.restore();
  }
  ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
}
// Where a hand grips a weapon: on the line from (px,py) at angle a, between t0 and t1 along it and n px across.
// Takes the spot that leaves the arm comfortably bent, so both hands stay on the grip at every aim angle.
function grip(sh, px, py, a, t0, t1, n = 0) {
  const c = Math.cos(a), s = Math.sin(a), want = (ARM_UP + ARM_FORE) * 0.8;
  let best = null, bd = 1e9;
  for (let i = 0; i <= 8; i++) {
    const t = t0 + (t1 - t0) * i / 8, x = px + c * t - s * n, y = py + s * t + c * n, e = Math.abs(Math.hypot(x - sh[0], y - sh[1]) - want);
    if (e < bd - 0.01) { bd = e; best = [x, y]; }
  }
  return best;
}
// Laser sword: silver hilt with grip rings and emitter, a long glowing blade with a white core. len = blade length
function drawSaber(ctx, x, y, a, col, len, trail, steel, candy, kind) {
  const c = Math.cos(a), s = Math.sin(a), h0 = 4, h1 = 7, tx = x + c * (h1 + len), ty = y + s * (h1 + len);
  if (trail) { // swing arc
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; ctx.globalAlpha = 0.22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, h1 + len, trail[0], trail[1], trail[1] < trail[0]); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (candy) { // candy cane: striped stick with a crook at the far end
    const side = c < 0 ? 1 : -1, R0 = 6, mx = tx - s * R0 * side, my = ty + c * R0 * side, a0 = Math.atan2(ty - my, tx - mx), hook = (w, col2, f0, f1) => { ctx.strokeStyle = col2; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(mx, my, R0, a0 + f0 * 3.6 * side, a0 + f1 * 3.6 * side, side < 0); ctx.stroke(); };
    const bar = (w, col2, t0, t1) => { ctx.strokeStyle = col2; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + c * t0, y + s * t0); ctx.lineTo(x + c * t1, y + s * t1); ctx.stroke(); }, L = h1 + len;
    ctx.lineCap = 'round'; bar(6.5, '#140404', -h0, L); hook(6.5, '#140404', 0, 1); ctx.lineCap = 'butt'; bar(4.5, '#fbf6ea', -h0, L); hook(4.5, '#fbf6ea', 0, 1);
    for (let t = -h0; t < L; t += 7) bar(4.5, '#e03c32', t, Math.min(L, t + 3.5)); for (let k = 0; k < 3; k++) hook(4.5, '#e03c32', k / 3, k / 3 + 0.17);
    bar(1, '#ffffffaa', 0, L - 2); return;
  }
  if (kind) { // event blades (partyweapons.js): a thorny rose stem or a giant makeup brush
    const L = h1 + len, bar = (w, col2, t0, t1, n = 0) => { ctx.strokeStyle = col2; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + c * t0 - s * n, y + s * t0 + c * n); ctx.lineTo(x + c * t1 - s * n, y + s * t1 + c * n); ctx.stroke(); }, dot = (t, n, r, col2) => { ctx.fillStyle = col2; ctx.beginPath(); ctx.arc(x + c * t - s * n, y + s * t + c * n, r, 0, TAU); ctx.fill(); };
    if (kind === 'rose') {
      bar(5, '#140404', -h0, L); bar(3, '#3f8a4a', -h0, L); bar(1, '#8ae07a', 2, L - 4, -0.8); for (let t = 9; t < L - 8; t += 8) { const n = t % 16 < 8 ? 3 : -3; dot(t, n, 1.8, '#140404'); dot(t, n * 0.9, 1.1, '#8ae07a'); }
      for (const n of [-4, 4]) { dot(5, n, 3, '#140404'); dot(5, n, 2, '#2c6a3a'); } dot(L, 0, 6.5, '#140404'); dot(L, 0, 5.4, '#e0305a'); dot(L - 1, -1, 3.4, '#ff6a8a'); dot(L, 0, 1.6, '#93202c'); return;
    }
    bar(6, '#140404', -h0, L - 13); bar(4, '#2a2432', -h0, L - 20); bar(1, '#6a5a7a', 0, L - 21, -1); bar(8, '#140404', L - 21, L - 11); bar(6, '#ffd24c', L - 20, L - 12); bar(1.4, '#fff3b0', L - 20, L - 12, -2);
    dot(L - 6, 0, 8.4, '#140404'); dot(L + 1, 0, 5.6, '#140404'); dot(L - 6, 0, 7.2, '#f3c596'); dot(L - 1, 0, 6, col); dot(L + 1, 0, 4.4, '#ffc0e0'); return;
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#140404'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - c * h0, y - s * h0); ctx.lineTo(x + c * h1, y + s * h1); ctx.stroke();
  ctx.strokeStyle = '#c8ced8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 3; for (const k of [-2, 0, 2]) { ctx.beginPath(); ctx.moveTo(x + c * k, y + s * k); ctx.lineTo(x + c * (k + 0.8), y + s * (k + 0.8)); ctx.stroke(); }
  ctx.fillStyle = '#ff3a3a'; ctx.fillRect(x + c * 4 - s * 1.5 - 0.5, y + s * 4 + c * 1.5 - 0.5, 1.5, 1.5);
  if (steel) { // katana: plain steel, gold guard, no glow
    ctx.strokeStyle = '#140404'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(x + c * h1, y + s * h1); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = '#b8c0cc'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x + c * h1 - s, y + s * h1 + c); ctx.lineTo(tx - s, ty + c); ctx.stroke();
    ctx.fillStyle = '#140404'; ctx.fillRect(x + c * h1 - 3.5, y + s * h1 - 3.5, 7, 7); ctx.fillStyle = '#ffcf3a'; ctx.fillRect(x + c * h1 - 2.5, y + s * h1 - 2.5, 5, 5);
    ctx.lineCap = 'butt'; return;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, al] of [[9, 0.18], [6, 0.4]]) { ctx.strokeStyle = col; ctx.globalAlpha = al; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + c * h1, y + s * h1); ctx.lineTo(tx, ty); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#140404'; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(x + c * h1, y + s * h1); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x + c * (h1 + 1), y + s * (h1 + 1)); ctx.lineTo(tx - c * 1.5, ty - s * 1.5); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#140404'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + c * h1 - s * 3, y + s * h1 + c * 3); ctx.lineTo(x + c * h1 + s * 3, y + s * h1 - c * 3); ctx.stroke();
}
let hammerImg = null;
let bellImg = null;
function drawHammer(ctx, x, y, a, bell, stick) {
  if (stick) { // Grandpa's Shillelagh: a knobbly blackthorn club
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); const e = (ex, ey, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(ex, ey, rx, ry, 0, 0, TAU); ctx.fill(); };
    ctx.fillStyle = '#140404'; ctx.beginPath(); [[-4, -3], [16, -4], [18, 5], [-4, 3]].forEach(([u, v]) => ctx.lineTo(u, v)); ctx.fill(); e(22, 0, 9.5, 8.5, '#140404'); ctx.fillStyle = '#7a4a28'; ctx.fillRect(-3, -2, 21, 4); e(22, 0, 8.2, 7.2, '#8a5a32'); e(20, -2.5, 5, 3, '#c8905a'); e(26, 3, 2.4, 2, '#5a3420'); e(18, 4, 2, 1.6, '#5a3420'); e(9, -3, 2.2, 2, '#8a5a32'); e(4, 3, 1.8, 1.6, '#5a3420'); ctx.fillStyle = '#5cc44c'; ctx.fillRect(-2, -3, 4, 6); ctx.fillStyle = '#2c7d3e'; ctx.fillRect(1, -3, 1, 6); ctx.restore(); return;
  }
  if (bell) {
    if (!bellImg) { bellImg = cv(34, 26); const g = bellImg.getContext('2d'), r = (a1, b, w, h, c) => { g.fillStyle = c; g.fillRect(a1, b, w, h); }; r(0, 11, 18, 4, '#140404'); r(1, 12, 16, 2, '#a8703c'); for (let k = 2; k < 16; k += 5) r(k, 12, 2, 2, '#e03c32');
      const p = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([u, v]) => g.lineTo(u, v)); g.fill(); }; p([[13, 8], [19, 6], [28, 0], [31, 0], [31, 26], [28, 26], [19, 20], [13, 18]], '#140404'); p([[14, 9], [20, 7], [28, 2], [29, 2], [29, 24], [28, 24], [20, 19], [14, 17]], '#ffd24c'); p([[14, 9], [20, 7], [28, 2], [28, 6], [20, 11], [14, 12]], '#fff0a0'); p([[14, 15], [20, 16], [28, 21], [28, 24], [20, 19], [14, 17]], '#cf9022'); r(28, 1, 2, 24, '#cf9022'); r(30, 10, 3, 6, '#140404'); r(30, 11, 2, 4, '#e03c32'); r(17, 5, 3, 5, '#e03c32'); r(17, 16, 3, 5, '#e03c32'); }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(bellImg, -3, -13); ctx.restore(); return;
  }
  if (!hammerImg) { hammerImg = cv(32, 20); const c = hammerImg.getContext('2d'); c.translate(3, 10); paintHammer(c); }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(hammerImg, -3, -10); ctx.restore();
}
function paintHammer(ctx) {
  ctx.fillStyle = '#140404'; ctx.fillRect(-2, -2, 24, 4); ctx.fillRect(16, -9, 12, 18);
  ctx.fillStyle = '#6a4228'; ctx.fillRect(-1, -1, 22, 2);
  ctx.fillStyle = '#5a5a6a'; ctx.fillRect(17, -8, 10, 16); ctx.fillStyle = '#9a9ab0'; ctx.fillRect(17, -8, 10, 3); ctx.fillStyle = '#3a3a48'; ctx.fillRect(17, 5, 10, 3);
  ctx.fillStyle = '#c08aff'; ctx.fillRect(21, -3, 2, 6);
}


// boss names come from the hero (Wheresscuba fights a laundry monster, not Scorchmaw)
const BOSS_CUTS = { emperor: EmperorCut };
const BOSSES = new Proxy(BASE_BOSSES, { get: (o, k) => (o[k] ? { ...o[k], ...((CH.bosses || {})[k] || {}) } : o[k]) });

export class Game {
  constructor(o) {
    this.o = o; this.tree = o.tree; this.brother = save.brother; this.mode = o.mode || 'hell'; this.heat = o.heat || 0;
    this.levels = (this.mode === 'arena' ? arenaRun() : MODES[this.mode].levels).map((L, i) => ({ ...L, name: ((CH.levelNames || {})[this.mode] || [])[i] || L.name }));
    this.owned = {}; this.w = { ducks: 0, flamers: 0, pound: 0, rockets: 0, grenade: 0, aura: 0, lightning: 0, laugh: 0, noscope: 0, cards: 0 };
    this.mod = { dmgDealt: 1, dmgTaken: 1, spawnMul: 1, xpMul: 1, duckRate: 1, eliteMul: 1, haste: 1, hpMul: 1, meteor: false, chests: false };
    startFx(this); this.slow = 1; this.extraDucks = 0; this.duckBonus = 0; this.orbs = [];
    this.hitstop = 0; this.slowT = 0; this.lastStop = -9; this.mAim = null; this.vw = 0; this.vh = 0;
    this.p = {
      x: 0, y: 0, r: 6, hp: 100, maxHp: 100, speed: 74, dmgMul: 1, fireRate: 7, projectiles: 1, spread: 0.07, pierce: 0, crit: 0.05, critMul: 2,
      range: 190, pickup: 30, armor: 0, regen: 0, killHeal: 0, rageGain: 1, xpMul: 1, luck: 0, dashCd: 1.6, burstCd: 4, burstCdT: 0, jumpCd: 30, jumpCdT: 0, canJump: false, area: 1, burn: 0, explode: 0,
      lavaImmune: false, thorns: 0, rageDur: 7, baseDmg: 6, inv: 0, dashT: 0, dashCdT: 0, dvx: 0, dvy: 0, face: 1, aim: 0, fireT: 0, volleys: 0,
      walk: 0, muzzle: 0, lavaT: 0, psalm: false, unending: false, lv: 0, zs: 0, car: 0, burnBonus: 0, dragonDmg: 1, shots: 0,
      combo: 0, lastHit: -9, fin: false, punchT0: 0.07, swingT0: 0.18, windT: 0, pend: null, perfectT: 0, perfDash: 0,
      specMul: 1, treeMul: 1, specCdT: 0, ultGain: 1, punch: 0, punchSide: 1, swing: 0, hop: 0, mv: null, bounce: 0, chill: 0, kbMul: 1, heartDrop: 0, spin: 0,
      mArc: 1, mDmg: 1, mLeech: 0, mLunge: 0, mWave: 0, comboN: 3, // melee cards (cards.js MELEE)
    };
    this.weapon = WEAPONS[o.weapon] && heroWeapons(save).includes(o.weapon) && (weaponOpen(save, o.weapon) || o.weapon === borrowed(save)) ? o.weapon : CH.weapons[0]; this.wpn = WEAPONS[this.weapon]; this.wpn.base(this.p); this.ultDef = ultOf(save, this.weapon);
    { // 🎄 holiday gear (holidays.js): while its event is on, the Santa Suit and the event weapons each hit harder in its lair and against bosses; the Elf Uniform hustles
      const hol = activeHoliday(), sk = SKINS[save.skin], suit = hol && sk && sk.holiday === hol ? sk.gear : null;
      this.gear = hol ? GEAR_BONUS * ((suit === 'hit' ? 1 : 0) + (this.wpn.holiday === hol ? 1 : 0)) : 0;
      this.gearLair = !!hol && this.mode === HOLIDAYS[hol].mode;
      this.hustle = suit === 'hustle';
      if (this.hustle) { this.p.speed *= 1 + HUSTLE.speed; this.p.dashCd *= 1 - HUSTLE.cd; this.p.specMul *= 1 - HUSTLE.cd; }
    }
    this.ult = 0; this.ults = 0; this.ultFx = null; this.ings = {}; this.shieldHp = 0; this.shieldT = 0; this.zoomT = 0;
    this.lvl = 1; this.xp = 0; this.xpNeed = need(1); this.rage = 0; this.rageOn = false; this.rageT = 0;
    this.kills = 0; this.ducksRun = 0; this.levelDucks = 0; this.levelIdx = 0; this.infinite = false;
    this.particles = []; for (let i = 0; i < PCAP; i++) this.particles.push({ life: 0 }); this.pi = 0;
    this.texts = []; for (let i = 0; i < 40; i++) this.texts.push({ life: 0 }); this.ti = 0;
    this.pendingLv = 0; this.pendingChest = 0; this.pendingBless = 0; this.busy = true; this.paused = false; this.time = 0; this.eid = 1;
    this.cam = { x: 0, y: 0 }; this.shake = 0; this.hurtFlash = 0; this.viewR = 400; this.dl = [];
    // starting kit by skill tree
    if (this.tree === 'lead') this.p.fireRate *= 1.15;
    if (this.tree === 'wrath') { this.p.maxHp += 30; this.p.hp += 30; this.w.pound = 1; }
    if (this.tree === 'fire') this.w.flamers = 1;
    if (TREES[this.tree] && TREES[this.tree].kit) TREES[this.tree].kit(this, this.p);
    this.allies = []; this.walkers = []; this.power = CH.power.kind;
    this.queued = [o.blessing, o.meal].filter(Boolean);
    this.tierDisc = {}; this.scales = 0; this.eventsDone = 0; this.dragons = 0; this.bestExplore = 0; this.relicsRun = []; this.bonusOn = {};
    this.rerolls = 0; this.revives = 0; this.startRage = 0; this.heatDmg = 1; this.hideMap = false;
    applyMeta(this);
    CH.perk.apply(this, this.p); // after applyMeta, which resets revives
    this.hk = {}; this.pk = {}; this.coin = 1; this.picks = 0; this.maxed = 0; // hook cards (perks.js)
    this.deck = o.deck && o.deck.cards.length ? new Set(o.deck.cards) : null; // pre-built deck (deck.js)
    if (o.deck) for (const id of o.deck.mods) if (byId[id]) { this.queued.push(id); this.coin += (byId[id].pay || 0) / 100; }
    this.cap = MODES[this.mode].cap || 0; // cards you can earn by levelling; after that a level-up is a heal
    const hs = MODES[this.mode].headStart;
    if (hs) this.grantLv(hs);
    this.cutQ = []; UI.clearBuffs();
  }
  has(id) { return !!this.owned[id]; }
  grantLv(n) { for (; n > 0; n--) { if (this.cap && this.lvl > this.cap) { this.feast(); continue; } this.lvl++; this.pendingLv++; } this.xpNeed = need(this.lvl); }
  get cardsDone() { return this.lvl - 1 - this.pendingLv; } // level-up cards taken so far (HUD counter)
  // hook cards: run() calls one, fold() passes a number through them all
  run(ev, ...a) { const l = this.hk[ev]; if (l) for (const c of l) c.hooks[ev](this, ...a, this.owned[c.id]); }
  fold(ev, v, ...a) { const l = this.hk[ev]; if (l) for (const c of l) v = c.hooks[ev](this, v, ...a, this.owned[c.id]); return v; }
  // Maxed out: no menu, just a snack. The heal pops up next to the health bar.
  feast() {
    const p = this.p, h0 = p.hp; byId.surge.apply(this, p); this.heal(p.maxHp * 0.3, true);
    UI.healPop(Math.round(p.hp - h0)); sfx.heart(); this.ring(p.x, p.y, 26, '#7aff8a');
  }
  bonus(tree, at) { return !!this.bonusOn[tree + at]; }

  // ───────── flow ─────────
  async start() {
    UI.setAbilities({ spec: WEAPONS[this.weapon].spec, ult: this.ultDef }); this.tskill = null; this.p.treeCdT = 0; this.updateTreeSkill(true);
    for (const id of this.queued) { const c = byId[id]; if (c) await this.take(c, true); }
    if (bountyOn(CH.id, this.mode)) { // 🎯 today's Daily Bounty: its twist is on for this run (trials.js)
      const c = byId[todayBounty().twist]; this.bounty = true;
      if (c) { await this.take(c, true); UI.banner('🎯 DAILY BOUNTY', `Twist: ${c.icon} ${c.name} · finish for 2× currency`, 2600, 'inf'); }
    }
    if (this.has('bighack')) { UI.infBadge(true); UI.banner('💻 BIGHACK', '∞ INFINITE DAMAGE ∞', 2600, 'inf'); }
    for (let i = 0; i < (this.rarePicks || 0); i++) { // ⭐ prestige head start: blue-or-better cards
      const cards = offer(this, 3 + this.p.luck, 0, true);
      const c = save.autoPick ? this.best(cards) : await UI.chooseCard({ title: `⭐ Prestige pick ${i + 1}/${this.rarePicks}`, sub: 'Blue or better', cards, levels: cards.map((x) => this.owned[x.id] || 0) });
      if (c) { await this.take(c, save.autoPick); if (save.autoPick) UI.toast(`⭐ ${c.icon} ${c.name}`); }
    }
    clearFlags();
    const n = this.levels.length;
    let i0 = 0; { // ?debug&boss=<key>: start at that boss's level, and it comes out in 4s (bossmech.js)
      const q = new URLSearchParams(location.search), k = q.has('debug') && q.get('boss'), j = k ? this.levels.findIndex((L) => L.boss === k) : -1;
      if (j >= 0) { i0 = j; this.levels[j] = { ...this.levels[j], bossAt: 4, bossMul: 11000 / BOSSES[k].hp }; } // and as tough as the first boss, for a fresh hero
    }
    for (let i = i0; i < n; i++) {
      const L = this.levels[i], M = MODES[this.mode] || {}, heavy = !(L.arena || L.duel); // building a map takes a moment: show the loading screen while it does
      if (i === i0 || heavy) await UI.loading({ title: L.name || M.name || 'Loading', sub: n > 1 ? `${M.name || ''} · ${L.deep ? 'Floor' : 'Stage'} ${i + 1}${L.deep ? '' : ` of ${n}`}` : M.name && M.name !== L.name ? M.name : '', icon: M.icon || '' });
      this.setupLevel(i); UI.loaded();
      if (i === 0 && this.pedalboard) this.giveGuitar(true);
      await this.levelIntro(i);
      const r = await new Promise((res) => (this.levelResolve = res));
      if (r !== 'clear') return this.finish(r);
      if (i < n - 1) await this.interlude(i);
    }
    await this.maybeGerald();
    this.finish('win');
  }
  setupLevel(i) {
    this.levelIdx = i; this.L = this.levels[i]; this.t = 0; Lt.resetFx();
    if (this.boxcars) { this.boxcars = false; this.p.dmgMul /= 12; UI.dropBuff('Box Cars: 12× damage for this level'); }
    clearTreasure(this);
    const ti = this.L.theme ?? i, th = this.mode === 'dragons' && CH.gauntlet ? CH.gauntlet : (CH.themes || [])[ti];
    const arena = this.L.arena || this.L.clash || this.L.duel || this.L.lanes;
    const theme = arena ? arenaTheme(THEMES[ti], this.L) : { ...THEMES[ti], ...th };
    // Every hero and every mode uses baked, readable color instead of a moving lighting sheet.
    this.world = new World(readableTheme(theme), (Math.random() * 1e9) | 0, arena ? (this.L.clash ? 'clash' : this.L.lanes ? 'lanes' : this.L.lair ? 'lair' : true) : undefined);
    const p = this.p; p.x = this.world.spawnX; p.y = this.world.spawnY; this.cam.x = p.x; this.cam.y = p.y; p.lv = 0; p.zs = 0; p.car = 0;
    this.ev = null; this.evT = 45; this.lastEv = null; this.golden = null; this.countered = false; this.goldMs = 30; this.exploreMs = 0; this.phoenixUsed = false; this.bossDone = false; this.bossCut = 0;
    this.rerollLeft = this.rerolls;
    if (this.startRage) this.rage = Math.min(100, this.rage + this.startRage);
    for (const g of this.gad || []) if (HGAD[g.k] && HGAD[g.k].undo) HGAD[g.k].undo(this, g); // a short boost ends with its level
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.rockets = []; this.nades = []; this.rings = []; this.bolts = []; this.shots = []; this.meteors = []; this.duckBombs = []; this.gad = []; this.allies = []; this.walkers = [];
    this.ultFx = null; p.mv = null; p.jump = null; p.hop = 0; p.sx = undefined; p.ti = undefined;
    this.corners = null; this.levelKills = 0; this.spawnAcc = 0; this.eliteT = 40; this.duckT = 6; this.meteorT = 3; this.levelDucks = 0; this.brutesDone = 0; this.shadowDone = false;
    this.boss = null; this.endTimer = 0; this.nXp = 0; this.shake = 0; this.hurtFlash = 0; this.target = null; this.targetT = 0;
    this.wt = { flamers: 1, flameOn: 0, flameTick: 0, pound: 1.5, rockets: 1, grenade: 1.5, aura: 0, lightning: 1, laugh: 2, noscope: 3, cards: 1 };
    const gw = (this.gw = Math.ceil(this.world.pw / CELL)), gh = (this.gh = Math.ceil(this.world.ph / CELL));
    this.grid = []; for (let k = 0; k < gw * gh; k++) this.grid.push([]);
    clearSagaPrompt(); this.sagaDoor = null; this.sagaReading = false;
    this.props = []; this.shrine = null; this.roomNow = null; this.hz = null; this.arenaS = null; this.clash = null; this.lanes = null; { const rb = document.getElementById('btnRecall'); if (rb) rb.classList.add('hidden'); hideHand(); }
    if (this.L.arena || this.L.clash || this.L.duel || this.L.lanes) this.puz = null; // a bare duel ring or base clash: no rooms, relics or puzzles
    else { this.setupRooms(i); setupPuzzles(this);
      if (this.mode === 'hell') this.sagaDoor = findSagaDoor(this.world, [...this.props, ...this.pickups]);
    }
    setupExplore(this);
    if (this.L.clash) setupClash(this);
    if (this.L.lanes) setupLanes(this);
    this.world.reveal(p.x, p.y); this._rtx = -1; this.kinType = null; this.run('level');
    playMusic('run'); UI.bossBar(false);
  }
  setupRooms(i) {
    const W = this.world, rooms = W.rooms;
    const spot = (r, used) => {
      for (let k = 0; k < 40; k++) {
        const tx = r.x + 2 + ((Math.random() * (r.w - 4)) | 0), ty = r.y + 2 + ((Math.random() * (r.h - 4)) | 0);
        const key = tx + ',' + ty; if (used.has(key) || W.tile(tx, ty) !== 3) continue; // not inside the furniture
        used.add(key);
        return [tx * TS + 8, ty * TS + 12];
      }
      return [r.x * TS + r.w * 8, r.y * TS + r.h * 8];
    };
    const tre = rollTreasure(this), shr = shrineOk(this) && rooms.length >= 4 ? 3 : -1;
    rooms.forEach((r, n) => {
      if (n === shr) return placeShrine(this, r); // a puzzle shrine (shrines.js)
      const used = new Set(), cx = (r.x + r.w / 2) * TS, cy = (r.y + r.h / 2) * TS + 4;
      used.add(Math.floor(cx / TS) + ',' + Math.floor(cy / TS));
      const pots = 5 + ((Math.random() * 4) | 0);
      for (let k = 0; k < pots; k++) { const [x, y] = spot(r, used); this.props.push({ k: 'pot', x, y }); }
      if (i === 0 && n === 0 && !this.guitar && CH.id === 'dacius') { this.props.push({ k: 'guitar', x: cx, y: cy }); r.guitar = true; return; }
      if (i === 1 && n === 0 && this.mode === 'hell' && CH.id === 'dacius') { this.props.push({ k: 'cd', x: cx, y: cy }); return; }
      if (n === 2 && tre) { this.props.push({ k: 'treasure', id: tre.id, x: cx, y: cy }); return; } // a hero treasure (treasures.js)
      if (n === 1 && CH.id === 'thrillhouse' && !this.boxcars && Math.random() < 0.3) { this.props.push({ k: 'boxcars', x: cx, y: cy }); return; } // rare: Box Cars
      for (const ox of [-36, 36]) { // big buildings hold two prizes
        const roll = Math.random(), x = cx + ox;
        if (roll < 0.22) this.pickups.push({ k: 'chest', x, y: cy, v: 1, mag: false, t: 0 });
        else if (roll < 0.6) this.props.push({ k: 'altar', x, y: cy });
        else for (let k = 0; k < 3; k++) this.pickups.push({ k: 'duck', x: x + (k - 1) * 12, y: cy + (k % 2) * 6, v: 1, mag: false, t: 0 });
      }
    });
    placeRelics(this);
    if (!this.L.golden) placeEgg(this);
  }
  updateRooms(dt) {
    const p = this.p, r = this.world.roomAt(p.x, p.y);
    if (r && !r.found) {
      r.found = true; sfx.card();
      const n = this.world.rooms.filter((x) => x.found).length;
      UI.toast(`🗝️ ${n}/${this.world.rooms.length} buildings found`);
    }
    for (let i = this.props.length - 1; i >= 0; i--) {
      const o = this.props[i], d = Math.hypot(p.x - o.x, p.y - o.y);
      if (o.k === 'pot' && (d < 11 || p.dashT > 0 && d < 18)) {
        this.props.splice(i, 1); sfx.smash();
        this.burst(o.x, o.y - 5, 10, '#c87a4a', 70, 0.5);
        this.dropXp(o.x, o.y, 2 + this.levelIdx * 2);
        const q = Math.random();
        if (q < 0.12) this.pickups.push({ k: 'heart', x: o.x, y: o.y, v: 20, mag: false, t: 0 });
        else if (q < 0.2) this.pickups.push({ k: 'duck', x: o.x, y: o.y, v: 1, mag: false, t: 0 });
        else if (q < 0.42) this.dropIng(o.x, o.y, Math.random() < 0.03 ? 2 : 0);
      } else if (o.k === 'altar' && !o.used && d < 14) {
        o.used = true; this.rage = 100; sfx.rage(); this.shake = 4;
        this.ring(o.x, o.y, 60, '#ff5a1a'); this.burst(o.x, o.y - 12, 24, '#ff7a1a', 120, 0.7);
        UI.banner('RAGE ALTAR', isTouch ? 'Hit the big button!' : 'Press L!', 1800, 'rage');
      } else if (o.k === 'guitar' && d < 13) {
        this.props.splice(i, 1); this.burst(o.x, o.y - 12, 40, '#c08aff', 140, 0.9); this.ring(o.x, o.y, 70, '#c08aff');
        this.giveGuitar(false);
      } else if (o.k === 'relic' && d < 12 && this.world.hAt(o.x, o.y) === p.lv) {
        this.props.splice(i, 1); this.collectRelic(o.id, o.x, o.y);
      } else if (o.k === 'egg' && d < 14 && p.lv === 0) {
        this.props.splice(i, 1); hitEgg(this, o);
      } else if (o.k === 'sedan' && d < 18 && p.lv === 0) {
        this.props.splice(i, 1); this.collectRelic('sedan', o.x, o.y); p.car = 10; sfx.honk();
        UI.banner('SILVER SEDAN', 'Ram everything · 10s', 2400, 'win');
      } else if (o.k === 'boxcars' && d < 13) {
        this.props.splice(i, 1); this.rollBoxCars(o);
      } else if (o.k === 'treasure' && d < 13) {
        this.props.splice(i, 1); takeTreasure(this, o);
      } else if (o.k === 'cd' && d < 13) {
        this.props.splice(i, 1); sfx.card();
        this.burst(o.x, o.y - 10, 30, '#7ad8ff', 120, 0.8);
        this.queueCut(() => new CdCut(), () => this.cdDrop());
      }
    }
    // fog of war / exploration rewards
    const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
    if (tx !== this._rtx || ty !== this._rty) { this._rtx = tx; this._rty = ty; if (this.world.reveal(p.x, p.y)) this.checkExplore(); }
    // power chords
    if (this.guitar) {
      this.wt.chord = (this.wt.chord ?? 5) - dt * this.mod.haste;
      if (this.wt.chord <= 0 && this.enemies.length) {
        this.wt.chord = 5;
        const R = 80 * p.area;
        this.aoe(p.x, p.y, R, (30 + this.lvl * 3) * (this.pedalboard ? 1.5 : 1), 170); this.ring(p.x, p.y, R, '#c08aff'); this.ring(p.x, p.y, R * 0.6, '#ffffff');
        this.burst(p.x, p.y - 14, 14, '#c08aff', 100, 0.6); sfx.chord(); this.shake = Math.max(this.shake, 3);
        for (let k = 0; k < 3; k++) this.note(p.x + rand(-16, 16), p.y - 30 - k * 6);
      }
    }
  }
  // Thrillhouse's Box Cars: double sixes. 12x damage for the rest of this level (setupLevel takes it back off).
  rollBoxCars(o) {
    this.boxcars = true; this.p.dmgMul *= 12; sfx.infinite();
    this.burst(o.x, o.y - 10, 50, '#ffffff', 160, 1); this.ring(o.x, o.y, 80, '#ff3a4a'); this.ring(o.x, o.y, 50, '#ffffff');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.shake = Math.max(this.shake, 9); // short: it fades in under half a second
    UI.addBuff('boxcars', 'Box Cars: 12× damage for this level');
    UI.scroller('ba-ba-ba BOX CARS!');
    UI.banner('🎲🎲 BOX CARS', '12× damage for this level', 2800, 'inf');
  }
  giveGuitar(silent) {
    const p = this.p; if (this.guitar) return;
    this.guitar = true; this.wt.chord = 1.5; p.dmgMul *= 1.2;
    UI.addBuff('guitar', 'Black Telecaster: +20% damage, power chords blast nearby demons every 5s');
    if (silent) { UI.toast('🎸 Telecaster equipped'); return; }
    sfx.riff(); this.shake = 5;
    UI.banner('BLACK TELECASTER', '+20% damage · power chords', 3000, 'inf');
  }
  collectRelic(id, x, y) {
    const r = relicById[id], first = !save.relics[id];
    save.relics[id] = (save.relics[id] || 0) + 1; persist();
    r.apply(this, this.p); this.p.hp = Math.min(this.p.hp, this.p.maxHp); this.relicsRun.push(id);
    sfx.relic(); this.shake = 4; this.burst(x, y - 8, 30, '#ffe07a', 120, 0.8); this.ring(x, y, 60, '#ffe07a');
    UI.banner(`${first ? 'NEW RELIC! ' : ''}${r.icon} ${r.name.toUpperCase()}`, r.desc, 2600, 'win');
    if (first && setDone(r.cat)) setTimeout(() => UI.banner(`SET COMPLETE: ${RELIC_SETS[r.cat].name.toUpperCase()}`, RELIC_SETS[r.cat].desc, 3400, 'inf'), 2700);
  }
  checkExplore() {
    if (this.L.arena || this.L.duel || this.L.clash || this.L.lanes) return;
    const e = this.world.explored, p = this.p; this.bestExplore = Math.max(this.bestExplore, e);
    const ms = [0.35, 0.6, 0.8, 0.95]; // big maps: milestones a touch lower
    if (this.exploreMs >= ms.length || e < ms[this.exploreMs]) return;
    const k = this.exploreMs++;
    sfx.level(); this.ring(p.x, p.y, 60, '#9ae0ff');
    if (k === 0) { this.pickups.push({ k: 'chest', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); UI.banner('🗺️ 35%', 'Chest!', 1800, 'win'); }
    else if (k === 1) { for (let n = 0; n < 2; n++) this.pickups.push({ k: 'scale', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); UI.banner('🗺️ 60%', '+2 🐲', 1800, 'win'); }
    else if (k === 2) { for (let n = 0; n < 3; n++) this.pickups.push({ k: 'scale', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); this.heal(p.maxHp, true); UI.banner('🗺️ 80%', '+3 🐲 · full heal', 2200, 'win'); }
    else { for (let n = 0; n < 3; n++) this.pickups.push({ k: 'duck', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); this.pickups.push({ k: 'chest', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); this.dropIng(p.x, p.y, 2); UI.banner('🗺️ 95% · MAP MASTER', `3 ${CH.words.collect.icon} · chest · rare ingredient`, 2400, 'win'); }
  }
  note(x, y) { const T = this.texts[this.ti]; this.ti = (this.ti + 1) % this.texts.length; T.x = x; T.y = y; T.s = pick(['♪', '♫', '♬']); T.c = '#d8b0ff'; T.big = true; T.life = T.l0 = 0.9; T.vx = 0; T.z = this.p.zs; }
  async levelIntro(i) {
    this.busy = true;
    if (this.L.deep) return this.deepIntro(i);
    if (i === 0 && this.mode === 'hell' && CH.id === 'dacius') await this.playCut(new HellCut());
    const L = this.L;
    const sub = L.lanes ? 'Push a lane with your duck knights. Spend XP on cards at your base. Tap 🏠 RECALL (or B) to go home.' : L.clash ? 'Spend ⚡ energy on cards (tap, or keys 1-4) to send duck troops. Break their 4 turrets, then smash the core.' : L.lair ? `Beat ${L.waves.length} waves to open the gate. Then ${ARENA[L.arena].short}!` : L.arena ? `${ARENA[L.arena].short} · ${ARENA[L.arena].tip}` : L.golden ? (this.wpn.kind !== 'gun' ? 'The Golden Demon is 1.4× faster than you. When it reaches you, your melee shoves it back (every 3s). Dash through it, stomp to stun it.' : 'The Golden Demon is 1.4× faster than you. Shoot it to slow it, stomp/rage to stun it, dash through it.')
      : L.boss ? (this.mode === 'dragons' ? `${BOSSES[L.boss].short} arrives in seconds.${i === this.levels.length - 1 ? ' ∞ combo pieces can drop here.' : ''}` : `${BOSSES[L.boss].short} surfaces in ${L.bossAt}s. Slay it to move on.${i === this.levels.length - 1 ? ' ∞ combo pieces can drop here.' : ''}`)
      : `Slay ${L.quota} demons · Climb the stairs · Hunt for relics`;
    const chap = this.mode === 'hell' && (STORY[CH.id] || {}).chapters ? STORY[CH.id].chapters[i] : null;
    if (chap && chap.open && !save.seenCh[i]) {
      UI.banner(`📖 CHAPTER ${i + 1}`, chap.title, 2400, 'win');
      await new Promise((r) => setTimeout(r, 1400));
      await UI.sayAll(chap.open); save.seenCh[i] = true; persist();
    }
    UI.banner(L.golden ? 'GOLDEN CHASE' : L.lanes ? '🛡️ LANE SIEGE' : L.clash ? '🏰 BASE CLASH' : L.lair ? `${L.icon || '🎄'} ROOM ${i + 1}: ${L.name.toUpperCase()}` : L.arena || L.duel ? `DUEL ${i + 1}: ${L.name.toUpperCase()}` : `LEVEL ${i + 1}: ${L.name.toUpperCase()}`, chap ? `📖 Chapter ${i + 1}: ${chap.title} · ${sub}` : sub, 2800);
    if (i === 0 && !save.seenStairs) { setTimeout(() => UI.toast('⛰️ High ground: +25% damage'), 6500); save.seenStairs = true; }
    if (i === 0 && !save.seenRunTip) {
      await UI.say('dacius', isTouch ? `Left thumb moves. I aim myself. Full ${CH.power.name}? Hit the big button.` : `WASD moves. I aim myself. Full ${CH.power.name}? Press L.`);
      save.seenRunTip = true;
    }
    if (i === 0 && !save.seenAbil) { setTimeout(() => UI.toast(isTouch ? `${WEAPONS[this.weapon].spec.icon} Special · ${this.ultDef.icon} Ultimate` : `I ${WEAPONS[this.weapon].spec.name} · P ${this.ultDef.name}`), 4500); save.seenAbil = true; }
    if (i === 0 && !this.guitar && this.mode === 'hell' && CH.id === 'dacius') setTimeout(() => UI.toast('🎸 A guitar hides nearby…'), 3500);
    if (i === 1 && this.mode === 'hell' && CH.id === 'dacius') setTimeout(() => UI.toast('💿 A CD hides nearby…'), 3500);
    if (i === 0 && this.gear) setTimeout(() => UI.toast(`${HOLIDAYS[activeHoliday()].icon} Holiday gear: +${Math.round(this.gear * 100)}% damage ${this.gearLair ? 'here' : 'to bosses'}`), 5500);
    if (i === 0 && this.hustle) setTimeout(() => UI.toast(`${SKINS[save.skin].icon} ${SKINS[save.skin].name}: faster feet, dash and special`), this.gear ? 8000 : 5500);
    const mods = modOffer(this, 2), m = save.autoPick ? pick(mods) : await UI.chooseCard({ title: 'Pick Your Poison', cards: mods });
    if (m) { await this.take(m); if (save.autoPick) UI.toast(`🃏 ${m.icon} ${m.name}`); }
    this.busy = false;
  }
  // Endless Depths: short and snappy between floors. New tier = a big title and a mod pick; boss floors pay a Royal Boon.
  async deepIntro(i) {
    const { tier, f } = this.L.deep, L = this.L, nb = 4 - f;
    save.deepBest = Math.max(save.deepBest || 0, i + 1); persist();
    if (f === 0) {
      sfx.infinite(); UI.banner(`TIER ${tier + 1}: ${tierName(tier).toUpperCase()}`, tier ? 'Tougher foes from here down. Pick your poison.' : 'Five floors a tier. A boss guards every fifth.', 2600, 'inf');
      await new Promise((r) => setTimeout(r, 1600));
      const mods = modOffer(this, 2), m = save.autoPick ? pick(mods) : await UI.chooseCard({ title: `Tier ${tier + 1} · Pick Your Poison`, cards: mods });
      if (m) { await this.take(m); if (save.autoPick) UI.toast(`🃏 ${m.icon} ${m.name}`); }
    }
    UI.banner(`⬇️ FLOOR ${i + 1}`, L.boss ? `${BOSSES[L.boss].short} waits on this floor` : `Slay ${L.quota} · ${nb === 1 ? 'boss next floor' : `boss in ${nb} floors`}`, 2200, L.boss ? 'dragon' : '');
    this.busy = false;
  }
  // Between levels: pick a road. Each one gives something and costs something.
  async crossroads() {
    const p = this.p, cur = CH.words.currency, cost = 12, top = (n, rars) => {
      const out = [];
      for (let k = 0; k < 8 && out.length < n; k++) for (const c of offer(this, 8, 4, true)) if (rars.includes(c.rar) && !out.includes(c) && c.id !== 'surge') out.push(c);
      return out.slice(0, n);
    };
    const roads = [
      { id: 'road_hard', rar: 'road', icon: '🔥', name: 'The Hard Road', desc: 'Pick an Epic or Legendary card now. Demons get +12% HP for the rest of the run.' },
      { id: 'road_rest', rar: 'road', icon: '⛲', name: 'Healing Spring', desc: 'Heal to full and +20 max HP. No card.' },
      { id: 'road_coin', rar: 'road', icon: '🪙', name: 'Coin Flip', desc: 'Heads: a free Legendary card. Tails: a random Hell Modifier is added.' },
    ];
    if (this.scales >= cost) roads.push({ id: 'road_shop', rar: 'road', icon: '🛒', name: 'Wandering Trader', desc: `Pay ${cost} ${cur.many} ${cur.icon} to pick 1 of 4 Rare-or-better cards.` });
    const r = save.autoPick ? (p.hp < p.maxHp * 0.6 ? roads[1] : roads[0]) : await UI.chooseCard({ title: '🛤️ Crossroads', sub: 'Pick your road to the next level', cards: roads });
    if (!r) return;
    if (save.autoPick) UI.toast(`🛤️ ${r.icon} ${r.name}`);
    const grab = async (cards, title) => { if (!cards.length) return; const c = save.autoPick ? cards[0] : await UI.chooseCard({ title, cards, levels: cards.map((x) => this.owned[x.id] || 0) }); if (c) await this.take(c, save.autoPick); };
    if (r.id === 'road_hard') { this.mod.hpMul *= 1.12; await grab(top(3, ['epic', 'legendary']), '🔥 The Hard Road'); }
    else if (r.id === 'road_rest') { p.maxHp += 20; this.heal(p.maxHp, true); this.ring(p.x, p.y, 60, '#7affb0'); sfx.heart(); }
    else if (r.id === 'road_coin') {
      if (Math.random() < 0.5) { UI.banner('🪙 HEADS!', 'A free Legendary card', 1600, 'win'); await grab(top(1, ['legendary']).concat(top(1, ['epic'])).slice(0, 1), '🪙 Heads!'); }
      else { const m = modOffer(this, 1)[0]; UI.banner('🪙 TAILS…', m ? `${m.icon} ${m.name}` : 'Lucky, nothing bad left', 1800, 'rage'); if (m) await this.take(m, true); }
    } else if (r.id === 'road_shop') { this.scales -= cost; await grab(top(4, ['rare', 'epic', 'legendary']), '🛒 Wandering Trader'); }
  }
  async interlude(i) {
    this.busy = true;
    if (this.L.deep) { // no talking down here: a breather, and a boon after each boss
      if (this.L.boss) { const c = await UI.chooseCard({ title: '👑 Royal Boon', cards: royalOffer(this, 3) }); await this.take(c); this.heal(this.p.maxHp * 0.3, true); }
      else { this.heal(this.p.maxHp * 0.12, true); UI.toast('⬇️ Down the stairs…'); }
      this.busy = false; return;
    }
    const nL = this.levels[i + 1], nxA = this.mode === 'arena' && (nL.duel ? { short: BOSSES[nL.boss].short, tip: 'A guest from the campaign! Same moves you know, but in a tight ring.' } : ARENA[nL.arena]);
    const lines = nL.say ? [...nL.say] : nxA ? [['queen', `Well fought, champion! Next into the ring: ${nxA.short}.`], ['princess', `Psst! ${nxA.tip}`]] : this.mode === 'dragons'
      ? (i === 0 ? [['queen', 'One dragon down! Frostfang stirs in the Citadel crypts. Colder fire, meaner temper.']] : [['princess', 'AURUM! The golden one! It has SO many ducks in its hoard!'], ['queen', 'The last and the greatest. End this, champion.']])
      : i === 0
        ? [['princess', 'Dacius! The garden felt you rage from up here! Mama and I picked you a card.'], ['queen', 'The Citadel is next. Bones, banners and… something with wings. Choose wisely, champion.']]
        : [['queen', 'Champion. The scouts confirm it. There are dragons. Here are 3 dragon scales for your courage.'], ['princess', 'BIG dragons. And the Court Wizard hides down there, the ∞ combo pieces only show up in the dragon lair! Bring the ducks home!']];
    if (this.mode === 'hell' && i === 1) this.scales += 3;
    if (this.mode === 'hell' && i >= 2) { const nx = this.levels[i + 1], b = BOSSES[nx.boss]; lines.length = 0; lines.push(['queen', `${i + 2} of ${this.levels.length}: ${nx.name}. Our scouts say ${b.short} lurks there.`], ['princess', i === this.levels.length - 2 ? 'The LAST one! And the ∞ combo pieces only show up down there!' : 'Bring the ducks home! And maybe a frog. A nice one.']); }
    const chap = this.mode === 'hell' && STORY[CH.id] ? STORY[CH.id].chapters[i] : null;
    const own = (chap && chap.done) || (this.mode === 'dragons' && STORY[CH.id]?.gauntlet?.[i]) || ((CH.story.interlude || {})[this.mode] || [])[i];
    await UI.sayAll(own || lines);
    const c = await UI.chooseCard({ title: '👑 Royal Boon', cards: royalOffer(this, 3) });
    await this.take(c);
    if (!this.noInterludeHeal) this.heal(this.p.maxHp * 0.3, true);
    await this.crossroads();
    this.busy = false;
  }
  // Rare hidden lore: after a Dacius Hell Run win, sometimes a flashback to the day he got Gerald.
  // 30% a win until you've seen it (guaranteed by the 3rd win), then a 6% replay.
  async maybeGerald() {
    if (this.mode !== 'hell' || CH.id !== 'dacius') return;
    const first = !save.geraldSeen;
    if (Math.random() >= (first ? (save.wins >= 2 ? 1 : 0.3) : 0.06)) return;
    await new Promise((r) => setTimeout(r, 1200));
    await this.playCut(new GeraldCut());
    if (first) { save.geraldSeen = true; persist(); UI.toast('🧡 Hidden memory found: The Day Dacius Met Gerald'); }
  }
  finish(r) {
    clearSagaPrompt();
    this.busy = true;
    this.bestExplore = Math.max(this.bestExplore, this.world ? this.world.explored : 0);
    this.o.onEnd({ result: r, mode: this.mode, tree: this.tree, heat: this.heat, ducks: this.ducksRun, kills: this.kills, lvl: this.lvl, level: this.levelIdx + 1, levels: this.levels.length,
      infinite: this.infinite, scales: Math.round(this.scales * this.coin), events: this.eventsDone, explore: this.bestExplore, relics: this.relicsRun, dragons: this.dragons, time: this.L && this.L.golden ? this.t : 0,
      gold: this.clash ? this.clash.gold : 0, weapon: this.weapon, ults: this.ults, bounty: !!this.bounty, mealRar: this.o.mealRar, ings: Object.entries(this.ings) });
  }
  async take(c, silent) {
    const first = !this.owned[c.id];
    this.owned[c.id] = (this.owned[c.id] || 0) + 1;
    c.apply(this, this.p);
    if (first && c.hooks) for (const k in c.hooks) (this.hk[k] = this.hk[k] || []).push(c);
    const real = !c.filler && c.id !== 'snack' && ['common', 'rare', 'epic', 'legendary', 'deal'].includes(c.rar);
    if (real) {
      this.picks++; if (c.max > 1 && this.owned[c.id] === c.max) this.maxed++;
      const again = !this._copy && this.owned[c.id] < c.max && ((this.mod.hoard && c.rar === 'common') || (this.has('hk_copy') && this.picks % 3 === 0));
      if (again) { this._copy = true; await this.take(c, true); this._copy = false; UI.toast(`🖨️ Copied: ${c.name}`); }
    }
    this.p.hp = Math.min(this.p.hp, this.p.maxHp);
    if (c.tree) for (const b of TREE_BONUS[c.tree]) {
      const key = c.tree + b.at;
      if (this.bonusOn[key] || treeCount(this, c.tree) < b.at) continue;
      this.bonusOn[key] = true; if (b.apply) b.apply(this, this.p);
      if (silent) UI.toast(`${b.icon} Tree bonus: ${b.name}`); else { sfx.infinite(); UI.banner(`${b.icon} TREE BONUS: ${b.name.toUpperCase()}`, b.desc, 2800, 'inf'); }
    }
    if (c.tree) this.updateTreeSkill(silent);
    if (!this.infinite) for (const cb of COMBOS) if (this.has(cb.a) && this.has(cb.b)) {
      this.infinite = true; this.combo = cb; UI.infBadge(true);
      await UI.infinite(cb);
      UI.banner('∞ INFINITE DAMAGE ∞', cb.name, 2600, 'inf');
      break;
    }
  }
  async doLevelUp() {
    this.busy = true;
    const cards = offer(this, 3 + this.p.luck), lv = this.lvl - this.pendingLv + 1;
    if (lv >= JUMP_AT && !this.p.canJump && cards.length) cards[cards.length - 1] = byId.jump_slam; // Jump Slam is offered every level-up from 10 until taken
    if (dull(cards)) { this.pendingLv--; this.feast(); this.busy = false; return; }
    if (save.autoPick) return this.autoTake(cards, `Lv ${lv}`, () => this.pendingLv--);
    const c = await UI.chooseCard({ title: `Level ${lv}!`, sub: `🃏 Card ${this.cardsDone + 1}${this.cap ? ` of ${this.cap}` : ''}${this.brother ? ' · 🤜🤛' : ''}`, cards, levels: cards.map((x) => this.owned[x.id] || 0), reroll: this.rerollFn(0) });
    await this.take(c); clearFlags();
    this.pendingLv--; this.busy = false;
  }
  best(cards) { return cards.reduce((a, c) => (!a || rank(c, this.p) > rank(a, this.p) ? c : a), null); }
  // Auto-pick mode (pause menu): take the best card without a menu, show it as a toast
  async autoTake(cards, why, done) {
    const c = this.best(cards);
    if (c) { await this.take(c, true); UI.toast(`🃏 ${why}: ${c.icon} ${c.name}`); sfx.card(); }
    done(); clearFlags(); this.busy = false;
  }
  // End of a cleared level: every level-up and chest still owed is auto-picked (highest rarity wins),
  // then one summary shows the cards and how the hero's stats changed.
  async autoRewards() {
    const p = this.p, got = [];
    const STATS = [['⚔️', 'Damage', () => p.dmgMul, (v) => `×${v.toFixed(2)}`], ['❤️', 'Max HP', () => p.maxHp, (v) => Math.round(v)], ['🔫', 'Attack speed', () => p.fireRate, (v) => `${v.toFixed(1)}/s`],
      ['👟', 'Speed', () => p.speed, (v) => Math.round(v)], ['🛡️', 'Armour', () => p.armor, (v) => v], ['🎯', 'Crit', () => p.crit, (v) => `${Math.round(v * 100)}%`],
      ['➕', 'Projectiles', () => p.projectiles, (v) => v], ['💚', 'Regen', () => p.regen, (v) => `${+v.toFixed(1)}/s`], ['🧲', 'Pickup', () => p.pickup, (v) => Math.round(v)]];
    const before = STATS.map((s) => s[2]());
    const best = (cards) => this.best(cards);
    while (this.pendingLv > 0) {
      const lv = this.lvl - this.pendingLv + 1, cards = offer(this, 3 + p.luck);
      if (lv >= JUMP_AT && !p.canJump && cards.length) cards[cards.length - 1] = byId.jump_slam;
      const c = best(cards); this.pendingLv--;
      if (dull(cards)) { this.feast(); continue; }
      if (c) { await this.take(c, true); got.push([c, `Lv ${lv}`]); }
    }
    for (; this.pendingBless > 0; this.pendingBless--) { const c = blessOffer(this)[0]; await this.take(c, true); got.push([c, '🕯️']); }
    while (this.pendingChest > 0) {
      const cards = offer(this, 3 + p.luck, 2), c = best(cards); this.pendingChest--;
      if (dull(cards)) { this.feast(); continue; }
      if (c) { await this.take(c, true); got.push([c, '🎁']); }
    }
    clearFlags();
    if (!got.length) return;
    const mods = STATS.map((s, i) => [s, before[i], s[2]()]).filter(([, a, b]) => Math.abs(b - a) > 1e-6)
      .map(([s, a, b]) => `<div class="sumstat">${s[0]} ${s[1]} <b>${s[3](a)} → ${s[3](b)}</b></div>`).join('');
    const rows = got.map(([c, why]) => `<div class="sumrow r-${c.rar}"><span class="sumwhy">${why}</span><span class="sumicon">${c.icon}</span><span><b>${c.name}</b> <small>${c.desc}</small></span></div>`).join('');
    await UI.message(`<h2 class="ptitle">Level ${this.levelIdx + 1} rewards</h2><p class="psub">Best cards picked for you</p>
      <div class="sumlist">${rows}</div>${mods ? `<div class="rlabel">Modifiers</div><div class="sumstats">${mods}</div>` : ''}`, [['Next level ▶', 'ok']], 'msg lvsum');
    clearFlags();
  }
  // the shrine chest: pick one of three run-long blessings
  async doBless() {
    this.busy = true; const cards = blessOffer(this);
    if (!save.autoPick) await new Promise((r) => setTimeout(r, 650)); // let the chest burst open first
    const c = save.autoPick ? cards[0] : await UI.chooseCard({ title: '🕯️ Shrine Blessing', sub: 'Yours for the whole run', cards, levels: cards.map((x) => this.owned[x.id] || 0) });
    await this.take(c, save.autoPick); this.ring(this.p.x, this.p.y, 80, '#9af0ff'); sfx.chord();
    UI.banner(`${c.icon} ${c.name.toUpperCase()}`, 'Blessed for the rest of the run', 2000, 'inf');
    clearFlags(); this.pendingBless--; this.busy = false;
  }
  async doChest() {
    this.busy = true;
    const cards = offer(this, 3 + this.p.luck, 2);
    if (dull(cards)) { this.pendingChest--; this.feast(); this.busy = false; return; }
    if (save.autoPick) return this.autoTake(cards, '🎁', () => this.pendingChest--);
    const c = await UI.chooseCard({ title: '🎁 Treasure!', cards, levels: cards.map((x) => this.owned[x.id] || 0), reroll: this.rerollFn(2) });
    await this.take(c); clearFlags();
    this.pendingChest--; this.busy = false;
  }
  rerollFn(boost) {
    if (this.rerollLeft <= 0) return null;
    return { left: () => this.rerollLeft, roll: () => { this.rerollLeft--; const cards = offer(this, 3 + this.p.luck, boost); return { cards, levels: cards.map((x) => this.owned[x.id] || 0) }; } };
  }
  togglePause() {
    if (this.busy && !this.paused) return;
    if (this.paused) { this.paused = false; UI.closePanel(); return; }
    this.paused = true;
    UI.pausePanel(this, {
      muted: save.muted, autoPick: save.autoPick,
      onAuto: () => { save.autoPick = !save.autoPick; persist(); return save.autoPick; },
      onResume: () => this.togglePause(),
      onQuit: () => { this.paused = false; UI.closePanel(); if (this.levelResolve) this.levelResolve('quit'); },
      onMute: () => this.o.toggleMute(),
    });
  }
  endLevel(r) {
    if (this.endTimer > 0) return;
    clearSagaPrompt();
    this.endTimer = r === 'clear' ? (this.lanes || this.clash ? 1 : 2) : 2.4; this.endResult = r; // base wins jump straight to the results
    if (r === 'caught') { UI.banner('CAUGHT!', `${Math.floor(this.t)}s`, 2400, 'dead'); this.burst(this.p.x, this.p.y - 10, 60, '#ffd23a', 160, 1.2); sfx.roar(); }
    else if (r === 'dead') { UI.banner('DEFEATED', '', 2400, 'dead'); this.burst(this.p.x, this.p.y - 10, 60, '#ff4a1a', 160, 1.2); sfx.boom(); }
    else {
      this.hz = this.hz && []; this.arenaS && (this.arenaS.pedals = null);
      UI.banner(this.L.arena ? `${ARENA[this.L.arena].short} DEFEATED!` : this.L.boss ? `${BOSSES[this.L.boss].short} SLAIN!` : this.levelKills >= this.L.quota ? 'QUOTA SMASHED!' : 'LEVEL CLEAR!', this.L.boss ? '' : this.levelKills >= this.L.quota ? `${this.L.quota} ☠` : '', 2200, 'win');
      this.run('clear');
      if (this.shrine && this.shrine.done && !this.shrine.open) openChest(this, this.shrine); // solved but not claimed: it is still yours
      for (const e of this.enemies) { e.dead = true; this.burst(e.x, e.y - 6, 4, '#ffcf4a', 60, 0.5); }
      this.enemies.length = 0; this.ebullets.length = 0;
      const d0 = this.ducksRun;
      for (const k of this.pickups) this.collect(k, true); // everything left is yours at once (no swarm of flying loot)
      this.pickups.length = 0; this.nXp = 0;
      if (this.ducksRun > d0) { sfx.quack(); UI.toast(`🐤 +${this.ducksRun - d0} (${this.ducksRun})`); }
    }
  }

  // ───────── update ─────────
  update(dt) {
    if (this.sagaReading) return; // Reading a window never advances combat or buff clocks.
    this.time += dt;
    if (this.paused) return;
    if (this.cut) {
      if (this.cut.update(dt)) { const c = this.cut; this.cut = null; document.body.classList.remove('cut'); if (c.onDone) c.onDone(); }
      return;
    }
    if (this.busy) return;
    if (this.endTimer > 0) { // level over: no card menus now; a clear auto-picks the best cards after the countdown
      this.endTimer -= dt; this.shake = Math.max(0, this.shake - dt * 20);
      this.updatePickups(dt); this.updateParticles(dt);
      if (this.endTimer <= 0) {
        this.busy = true; this.shake = 0;
        const more = this.endResult === 'clear' && this.levelIdx < this.levels.length - 1;
        (more ? this.autoRewards() : Promise.resolve()).then(() => this.levelResolve(this.endResult));
      }
      return;
    }
    if (this.cutQ.length) { const q = this.cutQ.shift(); this.playCut(q.make()).then(q.done); return; }
    if (this.pendingLv > 0) { this.doLevelUp(); return; }
    if (this.pendingBless > 0) { this.doBless(); return; }
    if (this.pendingChest > 0) { this.doChest(); return; }
    const p = this.p;
    if (this.hitstop > 0) { this.hitstop -= dt; return; } // freeze frame on heavy hits
    if (this.slowT > 0) { this.slowT -= dt; dt *= 0.4; } // perfect-dodge slow motion
    if (updateSagaDoor(this)) return;
    const calm = calmOn(this); // inside a shrine: no foes, and the stage clock waits
    if (!calm) this.t += dt;
    this.updatePlayer(dt);
    this.run('tick', dt);
    this.world.flow(p.x, p.y);
    this.buildGrid();
    if (!calm) this.updateSpawns(dt);
    this.updateEnemies(dt);
    if (this.L.arena) updateArenaFx(this, dt);
    this.updateWeapons(dt);
    this.updateBullets(dt);
    if (this.gad.length) this.updateGadgets(dt);
    if (this.treas) updateTreasure(this, dt);
    this.updateShots(dt);
    this.updateEBullets(dt);
    this.updatePickups(dt);
    this.updateRooms(dt);
    updatePuzzles(this, dt); updateShrine(this, dt); updateExplore(this);
    if (!calm) updateEvents(this, dt);
    this.updateParticles(dt);
    this.world.updateFx(dt, this.cam.x - 320, this.cam.y - 200, 640, 400);
    if (!this.L.boss && !this.L.golden && (this.t >= this.L.dur || this.levelKills >= this.L.quota)) this.endLevel('clear');
    if (this.L.boss && this.boss && this.t >= this.L.dur && !this.boss.enraged) {
      this.boss.enraged = true; UI.banner(`${BOSSES[this.L.boss].short} ENRAGES`, 'Kill it NOW', 2600, 'dead'); sfx.roar(); this.shake = 8;
    }
    UI.hud(this);
  }
  updatePlayer(dt) {
    const p = this.p, hs = this.mod.haste * (this.rageOn ? 1.2 : 1) * (p.car > 0 ? 1.9 : 1) * this.zoom();
    const mx = input.mx, my = input.my;
    this.zHint = p.zs;
    this.mAim = this.mouseAim(); this.castA = input.castAim; input.castAim = null; // a released skill shot's angle, this frame only
    if (consume('map')) this.hideMap = !this.hideMap;
    if (consume('jump') && p.canJump && p.jumpCdT <= 0 && !p.mv && !p.jump && p.car <= 0) this.startJump();
    if (consume('dash') && p.dashCdT <= 0 && !p.mv && !p.jump) {
      const l = Math.hypot(mx, my);
      const dx = l ? mx / l : Math.cos(p.aim), dy = l ? my / l : Math.sin(p.aim);
      p.dashT = 0.18; p.dashCdT = p.dashCd; p.dvx = dx; p.dvy = dy; p.dashId = (p.dashId || 0) + 1; sfx.dash(); this.run('dash');
      if (p.dashClap) this.clap(44, 8 + this.lvl, 0.6);
    }
    if (consume('burst') && p.burstCdT <= 0 && !p.mv && !p.jump && p.car <= 0) this.burstAttack();
    if (p.jump) this.updateJump(dt);
    else if (p.mv) { // scripted movement: Rocket Uppercut, Leap Slam
      const m = p.mv; m.t -= dt;
      this.world.move(p, m.vx * dt, m.vy * dt);
      if (m.hop) p.hop = Math.sin(Math.PI * clamp(1 - m.t / m.T, 0, 1)) * 26;
      if (m.tick) m.tick();
      if (m.t <= 0) { p.mv = null; p.hop = 0; m.end(); }
    } else if (p.dashT > 0) {
      p.dashT -= dt; this.world.move(p, p.dvx * 300 * dt, p.dvy * 300 * dt);
      if (p.perfDash !== p.dashId) this.checkPerfect();
      this.spark(p.x, p.y - 10, 1, '#ff8a4a', 0, 0.25, 3, true);
      if (this.bonus('wrath', 3)) this.near(p.x, p.y, 20, (e) => {
        if (e.dashHit === p.dashId || e.golden || Math.hypot(e.x - p.x, e.y - p.y) > e.r + 10) return;
        e.dashHit = p.dashId; this.hurt(e, 30 + this.lvl * 4, { kb: 200, kbA: Math.atan2(p.dvy, p.dvx) }); this.burst(e.x, e.y - 6, 5, '#ffd7a0', 80, 0.4);
      });
    } else this.world.move(p, mx * p.speed * hs * dt, my * p.speed * hs * dt);
    p.dashCdT -= dt; p.burstCdT -= dt; p.jumpCdT -= dt; p.inv -= dt; p.muzzle -= dt; p.specCdT -= dt; p.punch -= dt; p.swing -= dt;
    if (p.windT > 0) { p.windT -= dt; if (p.windT <= 0) this.hammerSmash(); }
    if (consume('spec') && p.specCdT <= 0 && !p.mv && !p.jump && p.car <= 0) { this.special(); this.run('spec'); }
    if (consume('ult') && this.ult >= 100 && !this.ultFx) { this.ultimate(); this.run('ult'); }
    p.treeCdT -= dt;
    if (consume('tree') && this.tskill && p.treeCdT <= 0 && !p.mv && !p.jump && p.car <= 0) this.treeSkill();
    this.castA = null;
    this.updateUlt(dt);
    if (!p.jump) {
      this.world.collide(p);
      p.zs = lerp(p.zs, this.world.zAt(p.x, p.y, p.lv), 1 - Math.exp(-dt * 18));
    }
    if (p.lv > 0 && !this.hgTip) { this.hgTip = true; UI.toast('⛰️ High ground: +25% dmg, +20% range'); }
    if (mx || my) { p.walk += dt * 9; if (Math.abs(mx) > 0.1) p.face = mx > 0 ? 1 : -1; }
    // the Silver Sedan
    if (p.car > 0) {
      p.car -= dt;
      if (Math.random() < 0.5) this.spark(p.x - p.face * 14, p.y - 3, 1, '#aaa', 20, 0.5, 3, false, -10);
      this.near(p.x, p.y, 30, (e) => {
        if (e.golden || (e.carT || 0) > this.time || Math.hypot(e.x - p.x, e.y - p.y) > e.r + 15) return;
        e.carT = this.time + 0.35; this.hurt(e, 45 + this.lvl * 5, { kb: 240 }); sfx.smash();
      });
      if (p.car <= 0) { UI.toast('🚗 Out of gas'); this.burst(p.x, p.y - 6, 20, '#c8ccd4', 90, 0.6); }
    }
    if (this.bonus('wrath', 9) && p.hp < p.maxHp * 0.35) this.heal(4 * dt, true);
    // lava
    if (this.world.tileAt(p.x, p.y) === 1 && p.dashT <= 0 && !p.mv && !p.jump && p.car <= 0) {
      if (p.lavaImmune) this.heal(3 * dt, true);
      else { p.lavaT -= dt; if (p.lavaT <= 0) { p.lavaT = 0.5; this.damagePlayer(4 * (this.mod.hot || 1), true); } }
      if (Math.random() < 0.3) this.spark(p.x + rand(-5, 5), p.y, 1, '#ffb02e', 20, 0.4, 2, true, -40);
    }
    if (p.regen) this.heal(p.regen * dt, true);
    // rage
    if (consume('rage') && this.rage >= 100 && !this.rageOn) {
      this.rageOn = true; this.rageT = p.rageDur; this.rage = 0; sfx.rage(); this.shake = 6;
      if (this.golden && Math.hypot(this.golden.x - p.x, this.golden.y - p.y) < 140) this.golden.stun = 2.5;
      this.powerStart();
    }
    if (this.rageOn && this.power !== 'rage') { this.rageT -= dt; this.powerTick(dt); if (this.rageT <= 0) { this.rageOn = false; this.allies = []; } }
    else if (this.rageOn) {
      this.rageT -= dt;
      for (const sx of [-6, 6]) if (Math.random() < 0.8) this.spark(p.x + sx, p.y - 19, 1, Math.random() < 0.5 ? '#ffcf4a' : '#ff5a1a', 30, 0.45, 3, true, -90);
      this.wt.rageAura = (this.wt.rageAura || 0) - dt;
      if (this.wt.rageAura <= 0) { this.wt.rageAura = 0.3; this.aoe(p.x, p.y, 38 * p.area * (this.bonus('wrath', 6) ? 1.5 : 1), 10, 0); }
      if (this.rageT <= 0) { this.rageOn = false; if (p.unending) this.rage = 50; }
    }
    // camera
    const k = 1 - Math.exp(-dt * 8);
    const A = this.L.arena, B = this.boss && (A || Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 260) && this.boss, bk = B ? (A ? 0.35 : 0.2) : 0, by = B ? (A ? 0.55 : 0.38) : 0; // frame the boss too (more in y, so the HUD never hides its head)
    this.cam.x = lerp(this.cam.x, B ? lerp(p.x, B.x, bk) : p.x, k); this.cam.y = lerp(this.cam.y, (B ? lerp(p.y, B.y - (A ? 24 : 50), by) : p.y) - 8 - p.zs, k);
    this.zHint = null;
    this.shake = Math.max(0, this.shake - dt * 20); this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.5);
  }
  buildGrid() {
    for (const c of this.grid) c.length = 0;
    const gw = this.gw, gh = this.gh;
    for (const e of this.enemies) {
      const cx = clamp((e.x / CELL) | 0, 0, gw - 1), cy = clamp((e.y / CELL) | 0, 0, gh - 1);
      this.grid[cy * gw + cx].push(e);
    }
  }
  // Desktop: if the mouse moved in the last 2.5s, it steers your attacks (aim assist picks demons near the cursor's direction).
  mouseAim() {
    if (isTouch) return input.aim; // thumb dragging a skill or the attack button
    if (!this.vw || performance.now() - mouse.t > 2500) return null;
    const c = this.cvs || (this.cvs = document.getElementById('game')), b = c.getBoundingClientRect(), p = this.p;
    const wx = this.cam.x - this.vw / 2 + (mouse.x - b.left) / b.width * this.vw, wy = this.cam.y - this.vh / 2 + (mouse.y - b.top) / b.height * this.vh;
    return Math.atan2(wy - (p.y - 11 - p.zs), wx - p.x);
  }
  // freeze the game for a few frames so heavy hits land (rate-limited so fists don't stutter)
  stop(s) { if (this.time - this.lastStop < 0.35) return; this.lastStop = this.time; this.hitstop = Math.min(0.09, Math.max(this.hitstop, s)); }
  // Dashing through a lunging demon or a fireball: slow motion, +50% damage for 1.5s, dash refund.
  checkPerfect() {
    const p = this.p; let hit = false;
    this.near(p.x, p.y, 40, (e) => { if ((e.wind > 0 || e.lt > 0) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 16) { hit = true; return true; } });
    if (!hit) for (const b of this.ebullets) if (Math.abs(b.x - p.x) < 14 && Math.abs(b.y - (p.y - 8)) < 16) { hit = true; break; }
    if (!hit) return;
    p.perfDash = p.dashId; p.perfectT = this.time + 1.5; p.dashCdT *= 0.3; this.slowT = 0.35;
    this.text(p.x, p.y - 36, 0, '#7affe0', true, '✨ PERFECT!'); this.ring(p.x, p.y, 30, '#7affe0'); sfx.level();
  }
  near(x, y, r, fn) {
    const gw = this.gw, gh = this.gh;
    const x0 = clamp(((x - r) / CELL) | 0, 0, gw - 1), x1 = clamp(((x + r) / CELL) | 0, 0, gw - 1);
    const y0 = clamp(((y - r) / CELL) | 0, 0, gh - 1), y1 = clamp(((y + r) / CELL) | 0, 0, gh - 1);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const arr = this.grid[cy * gw + cx];
      for (let i = 0; i < arr.length; i++) if (!arr[i].dead && fn(arr[i]) === true) return;
    }
  }
  // ───────── spawning ─────────
  // Enemy HP climbs over the level (×3 at 6 min) and with your hero level (+5% per level), so a strong build still has to fight.
  hpMul() { return (this.L.hpm || 1) * (1 + Math.min(this.t, 360) / 180) * (1 + 0.05 * (this.lvl - 1)) * this.mod.hpMul; }
  ramp() { return Math.min(this.t, 300) / 300; } // 0 → 1 over the first 5 minutes of a level
  spawnPos(fly) {
    const p = this.p, W = this.world;
    for (let k = 0; k < 10; k++) {
      const a = rand(TAU), d = rand(this.viewR + 16, this.viewR + 80);
      const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (x < 40 || y < 40 || x > W.pw - 40 || y > W.ph - 40) continue;
      if (!fly && W.flowAt(x, y) < 0) continue;
      return [x, y];
    }
    return null;
  }
  rollVariant(type) {
    // big and huge foes are common now (more chunky targets); prestige (bigMul) adds even more
    const bm = this.bigMul || 1;
    if (Math.random() > (0.2 + 0.05 * this.levelIdx + 0.03 * this.heat) * Math.min(2, bm)) return null;
    const opts = Object.entries(VARIANTS).filter(([, v]) => !(v.no || []).includes(type));
    return opts.length ? weighted(opts, (o) => o[1].w * (o[0] === 'big' || o[0] === 'huge' ? 1.8 * bm : 1))[0] : null;
  }
  spawnEnemy(type, x, y, elite = false, v = null) {
    const d = ET[type], hm = this.hpMul() * (elite ? 8 : 1);
    const sc = elite ? 1.4 : 1;
    const e = {
      id: this.eid++, type, spr: d.spr, x, y, r: d.r * sc, hp: d.hp * hm, maxHp: d.hp * hm, spd: d.spd * (elite ? 0.9 : 1) * rand(0.88, 1.12) * (1 + 0.3 * this.ramp()) * (this.foeSpd || 1),
      dmg: d.dmg * (1 + Math.log2(this.L.hpm || 1) * 0.45) * (1 + 0.6 * this.ramp()) * (elite ? 1.5 : 1) * this.heatDmg * 1.25, xp: d.xp * (elite ? 14 : 1) * Math.sqrt(this.L.hpm || 1), fly: d.fly || 0, elite, scale: sc, scaleDrop: (d.scale || 0) + (elite ? 0.3 : 0),
      kx: 0, ky: 0, flash: 0, hitCd: 0, burnT: 0, burnDps: 0, burnTick: 0, dk: 0, shoot: d.shoot || 0, shootT: d.shoot ? rand(1, d.shoot) : 0, ducks: 0,
      lunge: d.lunge || (elite && !d.fly ? 1 : 0), lungeCd: rand(0.5, 2), wind: 0, lt: 0, la: 0, stag: 0,
    };
    if (v) {
      const V = VARIANTS[v], ts = d.spr + '@' + v;
      if (!S[ts]) tint(d.spr, ts, V.tint, V.a);
      Object.assign(e, { v, bar: V.bar, spr: ts, r: e.r * V.sc, scale: sc * V.sc, hp: e.hp * V.hp, maxHp: e.maxHp * V.hp, spd: e.spd * V.spd, dmg: e.dmg * V.dmg, xp: e.xp * V.xp, poise: V.poise });
    }
    e.hy = S[d.spr].h * e.scale * 0.45 + e.fly;
    e.lv = this.world.hAt(x, y); e.zs = this.world.zAt(x, y, e.lv);
    this.run('spawn', e);
    this.enemies.push(e);
    return e;
  }
  updateSpawns(dt) {
    const L = this.L, t = this.t;
    if (L.lair) return updateLair(this, dt); // waves in the hall, then the gate and its boss
    if (L.arena) { if (!this.boss && !this.bossDone && t >= 1.2) spawnArenaBoss(this); return; } // 1v1: nothing else spawns
    if (L.duel) { if (!this.boss && !this.bossDone && t >= 1.2) this.spawnBoss(); return; } // a guest boss in the ring (its own adds still come)
    if (L.lanes) return updateLanes(this, dt); // squads, towers and rivals
    if (L.clash) return updateClash(this, dt); // waves come from the rival base
    let rate = L.rate(t) * this.mod.spawnMul * (1 + 0.5 * this.ramp());
    if (this.boss) rate *= 0.45;
    this.spawnAcc += rate * dt;
    const table = L.spawns(t).filter((s) => s[1] > 0);
    while (this.spawnAcc >= 1) {
      this.spawnAcc--;
      if (this.enemies.length >= CAP) { this.spawnAcc = 0; break; }
      let type = weighted(table, (s) => s[1])[0];
      if (this.mod.kin) type = this.kinType || (this.kinType = type);
      if (!this.boss && t > 25 && Math.random() < 0.035 * (this.bigMul || 1)) type = 'brute'; // extra big bruisers in every level
      const pos = this.spawnPos(!!ET[type].fly);
      if (pos) { const v = this.rollVariant(type), e = this.spawnEnemy(type, pos[0], pos[1], false, v); if (!v) rollTrait(this, e); }
    }
    // elites
    this.eliteT -= dt * this.mod.eliteMul;
    if (this.eliteT <= 0) {
      this.eliteT = Math.max(12, 36 - t * 0.08 - this.levelIdx * 2 - this.heat * 2); // elites come faster as the level goes on
      const type = pick(table)[0], pos = this.spawnPos(!!ET[type].fly);
      if (pos) { const e = this.spawnEnemy(type, pos[0], pos[1], true); e.ducks = 1; rollTrait(this, e, 2); }
    }
    // duck-thief brutes
    if (L.brutes && this.brutesDone < L.brutes.length && t >= L.brutes[this.brutesDone]) {
      this.brutesDone++;
      const pos = this.spawnPos(false);
      if (pos) {
        const e = this.spawnEnemy('brute', pos[0], pos[1], true); e.ducks = 3; e.chest = true;
        if (!this.bruteCutDone) { this.bruteCutDone = true; this.queueCut(() => new BruteCut()); }
        else { UI.banner(`${thiefOf().title.split(' ')[0]} THIEF!`, `It has 3 ${CH.words.collect.icon}`, 2000); sfx.roar(); }
      }
    }
    // golden ducks
    this.duckT -= dt * this.mod.duckRate;
    if (this.duckT <= 0) { this.duckT = L.dur / 24; this.spawnDuck(); }
    // meteors
    if (this.mod.meteor) { this.meteorT -= dt; if (this.meteorT <= 0) { this.meteorT = 2.2; this.meteor(this.p.x + rand(-140, 140), this.p.y + rand(-100, 100), 15); } }
    // foreshadowing
    if (L.shadow && !this.shadowDone && t >= L.shadow) {
      this.shadowDone = true; this.shadow = { x: this.p.x - 400, y: this.p.y - 60, t: 0 };
      sfx.roar(); this.shake = 4;
      setTimeout(() => UI.banner('Wait…', 'there are dragons…', 3000, 'dragon'), 900);
    }
    if (this.mode === 'hell' && L.boss && !this.boss && !this.bossDone && !L.golden) this.cornerCheck();
    if (L.boss && !this.boss && !this.bossDone && t >= L.bossAt) this.spawnBoss();
    // golden chase
    if (L.golden) {
      if (!this.golden && t >= 4) this.spawnGolden();
      if (t >= this.goldMs) {
        const big = this.goldMs % 60 === 0; this.goldMs += 30; this.scales += 1;
        if (big) this.pickups.push({ k: 'chest', x: this.p.x, y: this.p.y, v: 1, mag: true, t: 0 });
        UI.banner(`⏱ ${Math.floor(t)}s SURVIVED`, big ? '+1 🐲 · chest' : '+1 🐲', 1500, 'win'); sfx.level();
      }
    }
  }
  // a reachable ground spot (not a stair) min..max px from the player
  goldenSpot(min, max) {
    const W = this.world, p = this.p;
    for (let k = 0; k < 80; k++) {
      const a = rand(TAU), d = rand(min, max), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, i = W.idx(x, y);
      if (i >= 0 && W.dist[i] !== 65535 && W.g[i] === 0 && !W.st[i]) return [x, (Math.floor(y / 16) + 0.5) * 16];
    }
    return null;
  }
  spawnGolden() {
    const pos = this.goldenSpot(240, 330) || this.spawnPos(false); if (!pos) return;
    const e = this.spawnEnemy('brute', pos[0], pos[1]);
    Object.assign(e, { golden: true, spr: 'golden', hp: 1e15, maxHp: 1e15, xp: 0, r: 9, dmg: 0, stun: 0, slowT: 0, wake: 1.6, ducks: 0, ax: e.x, ay: e.y, stuckT: 0 });
    this.golden = e; sfx.roar(); this.shake = 6;
    UI.banner('THE GOLDEN DEMON HUNTS YOU', 'Shoot to slow · dash through', 3200, 'dragon');
  }
  updateGolden(e, dt) {
    const p = this.p, W = this.world;
    e.stun -= dt; e.slowT -= dt; e.wake -= dt;
    e.zs = lerp(e.zs, W.zAt(e.x, e.y, e.lv), Math.min(1, dt * 18));
    if (e.stun > 0 || e.wake > 0) { if (Math.random() < 0.3) this.spark(e.x + rand(-8, 8), e.y - 22, 1, '#ffe07a', 20, 0.5, 2, true, -30); return; }
    // stuck for 10s (hasn't left a 24px circle)? it reappears further away
    if (Math.hypot(e.x - e.ax, e.y - e.ay) > 24) { e.ax = e.x; e.ay = e.y; e.stuckT = 0; }
    else if ((e.stuckT += dt) >= 10) { this.relocateGolden(e); return; }
    const ps = p.speed * this.mod.haste * (this.rageOn ? 1.2 : 1) * (p.car > 0 ? 1.9 : 1) * this.zoom();
    const s = ps * 1.4 * (e.slowT > 0 ? 0.5 : 1);
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, f = d > 18 && W.steer(e.x, e.y);
    const vx = f ? f[0] : dx / d, vy = f ? f[1] : dy / d;
    e.x += vx * s * dt; e.y += vy * s * dt; W.collide(e);
    if (Math.random() < 0.4) this.spark(e.x + rand(-6, 6), e.y - rand(4, 24), 1, '#ffd23a', 15, 0.5, 2, true, -20);
    if (this.wpn.kind !== 'gun' && d < e.r + p.r + 24 && (e.parryT || 0) <= this.time && !p.mv && this.endTimer <= 0) return this.goldenCounter(e, dx / d, dy / d);
    if (d < e.r + p.r + 1 && Math.abs(e.zs - p.zs) < 8 && p.dashT <= 0 && !p.mv && !p.jump && !this.o.god && this.endTimer <= 0) this.endLevel('caught');
  }
  // melee can't shoot it to slow it, so when the Golden Demon reaches you a melee hero shoves it back
  // and dazes it (once every 3s). Run!
  goldenCounter(e, ux, uy) {
    const p = this.p; e.parryT = this.time + 3; e.stun = Math.max(e.stun, 1); e.slowT = 1.8;
    for (let k = 0; k < 7; k++) { e.x -= ux * 16; e.y -= uy * 16; this.world.collide(e); }
    p.aim = Math.atan2(-uy, -ux); if (this.wpn.kind === 'fists') p.punch = p.punchT0 = 0.14; else p.swing = p.swingT0 = 0.26;
    this.ring(p.x - ux * 18, p.y - uy * 18, 26, '#ffe7a0'); this.burst(e.x, e.y - 10, 14, '#ffd23a', 120, 0.4);
    this.shake = Math.max(this.shake, 3); sfx.smash();
    if (!this.countered) { this.countered = true; UI.toast('🥊 COUNTER! Melee shoves it back every 3s. Run!'); }
  }
  relocateGolden(e) {
    const pos = this.goldenSpot(380, 520) || this.goldenSpot(260, 380); e.stuckT = 0;
    if (!pos) return;
    this.burst(e.x, e.y - 10, 30, '#ffd23a', 120, 0.8);
    e.x = e.ax = pos[0]; e.y = e.ay = pos[1]; e.ti = e.sx = undefined; e.lv = this.world.hAt(e.x, e.y); e.zs = this.world.zAt(e.x, e.y, e.lv); e.wake = 1.2;
    this.burst(e.x, e.y - 10, 30, '#ffd23a', 120, 0.8); sfx.roar();
    UI.toast('👹 It got lost…');
  }
  updateRift(e, dt) {
    e.spawnT -= dt;
    if (Math.random() < 0.5) this.spark(e.x + rand(-12, 12), e.y - rand(4, 26), 1, pick(['#c05aff', '#ff5aff', '#5a2aff']), 30, 0.6, 2, true, -40);
    if (e.spawnT <= 0 && this.enemies.length < CAP) {
      e.spawnT = 1.6;
      const table = this.L.spawns(this.t).filter((s) => s[1] > 0 && s[0] !== 'brute');
      const m = this.spawnEnemy(weighted(table, (s) => s[1])[0], e.x + rand(-10, 10), e.y + 8);
      this.burst(m.x, m.y - 8, 6, '#c05aff', 60, 0.5);
    }
  }
  spawnDuck() {
    const p = this.p, W = this.world;
    for (let k = 0; k < 30; k++) {
      const a = rand(TAU), d = rand(90, 300), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (W.tileAt(x, y) !== 0 || W.flowAt(x, y) < 0) continue;
      this.pickups.push({ k: 'duck', x, y, v: 1, mag: false, t: 0 });
      return;
    }
  }
  // Secret: touch the four far corners of a Hell Run stage and its boss comes early. Each corner gets a quiet sparkle, nothing else.
  cornerCheck() {
    const w = this.world, p = this.p;
    if (!this.corners) { // the floor tile nearest each map corner, found once per stage
      const seen = new Uint8Array(w.w * w.h), q = [((p.y / TS) | 0) * w.w + ((p.x / TS) | 0)]; seen[q[0]] = 1;
      for (let i = 0; i < q.length; i++) { // only floor you can actually walk to from here
        const c = q[i], x = c % w.w;
        for (const n of [x > 0 && c - 1, x < w.w - 1 && c + 1, c - w.w, c + w.w]) if (n !== false && n >= 0 && n < seen.length && !seen[n] && w.g[n] !== 2) { seen[n] = 1; q.push(n); }
      }
      this.corners = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([cx, cy]) => {
        let best = null, bd = 1e9;
        for (let ty = 0; ty < w.h; ty += 1) for (let tx = 0; tx < w.w; tx += 1) {
          if (!seen[ty * w.w + tx]) continue;
          const d = Math.abs(tx - cx * (w.w - 1)) + Math.abs(ty - cy * (w.h - 1)); if (d < bd) { bd = d; best = [tx * TS + TS / 2, ty * TS + TS / 2]; }
        }
        return { x: best[0], y: best[1], hit: false };
      });
    }
    for (const c of this.corners) {
      if (c.hit || Math.hypot(p.x - c.x, p.y - c.y) > 44) continue;
      c.hit = true; this.ring(p.x, p.y, 26, CH.color); this.burst(p.x, p.y - 10, 10, '#fff2a0', 80, 0.5); sfx.heart();
      const n = this.corners.filter((k) => k.hit).length;
      this.text(p.x, p.y - 30, 0, '#fff2a0', true, '✦'.repeat(n));
      if (n === 4) {
        this.shake = 12; sfx.roar(); this.stop(0.12);
        UI.banner('✦ SECRET FOUND ✦', `The four corners call out. ${BOSSES[this.L.boss].short} answers early!`, 2600, 'rage');
        setTimeout(() => { if (!this.boss && !this.bossDone && this.world === w) this.spawnBoss(); }, 1200);
      }
    }
  }
  spawnBoss() {
    const p = this.p;
    const cfg = BOSSES[this.L.boss], hp = cfg.hp * (1 + 0.3 * this.heat) * (this.L.bossMul || 1) * (this.mod.bossHp || 1);
    if (cfg.cut && BOSS_CUTS[cfg.cut] && this.bossCut !== 2) { // a talking intro plays first, then the boss appears
      if (!this.bossCut) { this.bossCut = 1; this.queueCut(() => new BOSS_CUTS[cfg.cut](), () => { this.bossCut = 2; this.spawnBoss(); }); }
      return;
    }
    const e = this.spawnEnemy('whelp', clamp(p.x, 120, this.world.pw - 120), Math.max(80, p.y - 230));
    Object.assign(e, { type: 'dragon', spr: cfg.spr, cfg, boss: true, r: 24, hp, maxHp: hp, dmg: cfg.dmg * this.heatDmg * 1.25, fly: cfg.fly ?? 24, hy: (cfg.mouth ?? 52) + 2, state: 'enter', st: 0, cool: 2, orb: 0, phase: 1, elite: false, scale: 1, shoot: 0, xp: 0, ang: 0, scaleDrop: 0 });
    this.boss = e;
    UI.bossBar(true, cfg.name);
    UI.banner(cfg.arrive || (this.mode === 'dragons' || this.mode === 'endless' && !cfg.mud ? cfg.short + ' DESCENDS' : cfg.mud ? cfg.short + ' RISES FROM THE MUD' : 'WAIT… THERE ARE DRAGONS…'), cfg.name, 3200, 'dragon');
    playMusic('boss'); sfx.roar(); this.shake = 10;
  }

  // ───────── enemies ─────────
  updateEnemies(dt) {
    const p = this.p, W = this.world, sl = this.slow * this.mod.haste * (this.discoMul || 1) * (this.slowFoes > this.time ? 0.35 : 1), kd = Math.exp(-dt * 9), now = this.time, dc = this.gad.find((g) => g.k === 'decoy');
    { const p0 = this.p, cs = p0.speed * this.mod.haste * (this.rageOn ? 1.2 : 1) / 74; this.chase = clamp(1 + (cs - 1) * 0.85, 1, 1.6); } // enemies speed up when you do
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash -= dt;
      if (e.arena) { updateArena(this, e, dt); continue; }
      if (e.prop) continue; // arena pylons stand still
      if (e.shadow) { updateShadow(this, e, dt); continue; }
      if (e.jg) { updateJungler(this, e, dt); continue; }
      if (e.champ) { updateChamp(this, e, dt); continue; }
      if (e.boss) { this.updateDragon(e, dt); continue; }
      if (e.golden) { this.updateGolden(e, dt); continue; }
      if (e.rift) { this.updateRift(e, dt); continue; }
      if (e.frz > now) { e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= kd; e.ky *= kd; if (!e.fly) W.collide(e); continue; }
      let dx = p.x - e.x, dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      let vx, vy;
      const H = e.raid && d > 90 && (this.lanes ? laneGoal(this, e) : clashGoal(this, e)); // raiders march on your core (or down their lane) unless you're close
      if (H) { const hx = H.x - e.x, hy = H.y - e.y, hd = Math.hypot(hx, hy) || 1; vx = hx / hd; vy = hy / hd; if (!H.wp && hd < e.r + (H.r || 16)) { vx = vy = 0; this.lanes ? laneHit(this, e, H) : clashHit(this, e, H); } }
      const f = !H && !e.fly && d > 20 && W.steer(e.x, e.y);
      if (!H) { if (f) { vx = f[0]; vy = f[1]; } else { vx = dx / d; vy = dy / d; } }
      if (e.trait && !H && traitSteer(e, d)) { vx = -vx; vy = -vy; } // menders hang back
      if (dc && !H && !e.boss) { const ddx = dc.x - e.x, ddy = dc.y - e.y, dd = Math.hypot(ddx, ddy) || 1; if (dd < 260) { vx = ddx / dd; vy = ddy / dd; } } // the decoy wins
      let s = e.spd * sl * (H ? 1 : this.chase * (d > this.viewR ? 1.35 : 1)) * (e.slowE > now ? 0.6 : 1); // fast builds get chased; stragglers off-screen catch up
      // lungers (skeletons, brutes, ground elites): stop, telegraph, then leap. Dash through them for a PERFECT.
      if (e.lunge) {
        e.lungeCd -= dt;
        if (e.lt > 0) { e.lt -= dt; vx = Math.cos(e.la); vy = Math.sin(e.la); s = 250 * sl; if (Math.random() < 0.5) this.spark(e.x, e.y - 4, 1, '#ff6a4a', 10, 0.25, 2, true); }
        else if (e.wind > 0) { e.wind -= dt; s = 0; if (e.wind <= 0) { e.lt = 0.2; e.hitCd = 0; } }
        else if (e.lungeCd <= 0 && d < 56 + e.r && Math.abs(e.zs - p.zs) < 8 && e.stag < now) { e.wind = e.type === 'brute' ? 0.6 : 0.42; e.la = Math.atan2(dy, dx); e.lungeCd = rand(2.4, 3.4); }
      }
      if (e.stag > now) { s = 0; e.hitCd = Math.max(e.hitCd, 0.1); } // staggered: no chasing, no biting
      e.x += (vx * s + e.kx) * dt; e.y += (vy * s + e.ky) * dt;
      e.kx *= kd; e.ky *= kd;
      // separation (cheap: only own cell)
      const cx = clamp((e.x / CELL) | 0, 0, this.gw - 1), cy = clamp((e.y / CELL) | 0, 0, this.gh - 1);
      const arr = this.grid[cy * this.gw + cx];
      for (let i = 0, n = Math.min(arr.length, 8); i < n; i++) {
        const o = arr[i]; if (o === e || o.boss) continue;
        const ox = e.x - o.x, oy = e.y - o.y, rr = e.r + o.r, d2 = ox * ox + oy * oy;
        if (d2 < rr * rr && d2 > 0.01) { const dd = Math.sqrt(d2), push = (rr - dd) * 0.5; e.x += ox / dd * push; e.y += oy / dd * push; }
      }
      if (!e.fly) W.collide(e);
      e.zs = lerp(e.zs, e.fly ? W.zAt(e.x, e.y) : W.zAt(e.x, e.y, e.lv), Math.min(1, dt * 15));
      // contact (ground demons can't bite you across a cliff)
      e.hitCd -= dt;
      if (d < e.r + p.r + 2 && (e.fly || Math.abs(e.zs - p.zs) < 8)) {
        if (e.hitCd <= 0) { this.damagePlayer(e.dmg * (e.lt > 0 ? 1.6 : 1)); e.hitCd = 0.6; }
        if (p.thorns) this.hurt(e, p.thorns * dt, { noText: true, raw: true });
      }
      if (e.trait) traitUpdate(this, e, dt, d);
      // burn
      if (e.burnT > 0) {
        e.burnT -= dt; e.burnTick -= dt;
        if (e.burnTick <= 0) { e.burnTick = 0.5; this.hurt(e, e.burnDps * 0.5, { color: '#ff9a3a' }); if (Math.random() < 0.6) this.spark(e.x, e.y - e.hy, 2, '#ff7a1a', 20, 0.4, 2, true, -50); }
      }
      // whelp fireballs
      if (e.shoot) { e.shootT -= dt; if (e.shootT <= 0) { e.shootT = e.shoot * rand(0.8, 1.2) * (this.wpn.kind !== 'gun' ? 1.25 : 1); if (d < 220) this.fireball(e.x, e.y - e.hy, Math.atan2(p.y - 8 - (e.y - e.hy), p.x - e.x), 105, e.dmg * 0.8, e.zs); } }
    }
    if (this.shadow) { this.shadow.t += dt; this.shadow.x += 260 * dt; if (this.shadow.t > 3.5) this.shadow = null; }
    // meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]; m.t -= dt;
      if (m.t <= 0) {
        this.meteors.splice(i, 1);
        if (m.bolt) { const pts = [[m.x + rand(-14, 14), m.y - 160]]; for (let k = 1; k <= 5; k++) pts.push([m.x + (k < 5 ? rand(-10, 10) : 0), m.y - 160 + k * 32]); this.bolts.push({ pts, t: 0.2, c: '#e0d8ff' }); this.bolts.push({ pts, t: 0.12, c: '#ffffff' }); }
        this.aoe(m.x, m.y, m.r, 40, 80); this.ring(m.x, m.y, m.r, m.c || '#ff8a2a'); this.burst(m.x, m.y, 14, m.c || '#ff6a1a', 110, 0.6); sfx.boom();
        if (Math.hypot(p.x - m.x, p.y - m.y) < m.r) this.damagePlayer(m.dmg);
      }
    }
    // remove dead
    let j = 0;
    for (let i = 0; i < this.enemies.length; i++) if (!this.enemies[i].dead) this.enemies[j++] = this.enemies[i];
    this.enemies.length = j;
  }
  updateDragon(e, dt) {
    const p = this.p, enr = e.enraged ? 1.5 : 1;
    e.st += dt; updateGuard(this, e, dt);
    const f = e.hp / e.maxHp, ph = f < 0.3 ? 3 : f < 0.65 ? 2 : 1;
    if (ph > e.phase) {
      e.phase = ph; shedBits(this, e); sfx.roar(); this.shake = 8; this.summon(e, 3 + ph * 2);
      const pl = (e.cfg.phases || [])[ph - 2];
      UI.banner(pl ? pl[0] : `${e.cfg.short} IS ${ph === 2 ? 'ANGRY' : 'FURIOUS'}`, pl ? pl[1] : ph === 3 ? 'New moves!' : '', 1800, 'dragon');
    }
    updateMech(this, e, dt); // the boss's own rule (bossmech.js)
    if (updateBossStage(this, e, dt)) { e.x = clamp(e.x, 40, this.world.pw - 40); e.y = clamp(e.y, 60, this.world.ph - 20); return; } // a stage trick has it (bossstage.js)
    const set = (s, cool) => { e.state = s; e.st = 0; if (cool) e.cool = cool; e.vn = 0; e.vt = 0; e.done = false; e.warn = 0; };
    const hover = (spd) => {
      e.orb += dt * 0.5;
      const tx = p.x + Math.cos(e.orb) * 120, ty = p.y - 60 + Math.sin(e.orb * 1.3) * 40;
      const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, spd * (this.chase || 1) * dt);
      e.x += dx / d * s; e.y += dy / d * s;
    };
    const [mouthX, mouthY] = muzzle(e), mud = e.cfg.mud;
    switch (e.state) {
      case 'enter': hover(90); if (e.st > 2.5) set('idle', 1.5); break;
      case 'idle': {
        hover(70 * enr);
        if (e.st > e.cool / enr) {
          const M = e.cfg.moves, opts = [...M[1]];
          if (ph >= 2) opts.push(...M[2]);
          if (ph >= 3) opts.push(...M[3]);
          set(e.force || pick(opts)); e.force = null;
        }
        break;
      }
      case 'breath': {
        hover(18);
        const ta = Math.atan2(p.y - 8 - mouthY, p.x - mouthX);
        if (e.st < 0.9) { e.ang = ta; e.warn = 1; }
        else {
          e.warn = 0;
          e.ang += angDiff(ta, e.ang) * Math.min(1, dt * 1.3);
          for (let k = 0; k < 3; k++) {
            const a = e.ang + rand(-0.32, 0.32), sp = rand(150, 230);
            this.spark(mouthX, mouthY, 1, pick(['#ffcf4a', '#ff7a1a', '#ff3a1a']), 0, rand(0.6, 0.85), rand(3, 5), true, 0, Math.cos(a) * sp, Math.sin(a) * sp);
          }
          const dx = p.x - mouthX, dy = p.y - 8 - mouthY, d = Math.hypot(dx, dy);
          if (d < 175 && Math.abs(angDiff(Math.atan2(dy, dx), e.ang)) < 0.36) this.damagePlayer(e.dmg * 0.55 * enr);
          if (e.st > 3.2) set('idle', 2.2);
        }
        break;
      }
      case 'volley': {
        hover(40);
        e.vt -= dt;
        if (e.vt <= 0) {
          e.vt = 0.55 / enr; e.vn++;
          const n = e.cfg.volley + ph * 4, off = e.vn * 0.21;
          for (let i = 0; i < n; i++) this.fireball(mouthX, mouthY + 10, off + (i / n) * TAU, 90 + ph * 15, e.dmg * 0.6 * enr);
          sfx.boom();
        }
        if (e.vn >= 2 + ph) set('idle', 2);
        break;
      }
      case 'swoop': {
        if (e.st < 0.9) { const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1; e.sdx = dx / d; e.sdy = dy / d; e.warn = 2; }
        else if (e.st < 1.7) {
          e.warn = 0; e.x += e.sdx * 360 * enr * dt; e.y += e.sdy * 360 * enr * dt;
          this.spark(e.x + rand(-20, 20), e.y - 30, 2, '#ff5a2a', 30, 0.5, 4, true);
        } else set('idle', 1.8);
        break;
      }
      case 'summon': if (e.st > 0.6 && !e.done) { e.done = true; this.summon(e, 3 + ph); sfx.roar(); } if (e.st > 1.4) set('idle', 1.6); break;
      case 'meteor': {
        hover(30);
        e.vt -= dt;
        if (e.vt <= 0 && e.vn < 7) { e.vt = 0.25; e.vn++; this.meteor(p.x + rand(-70, 70), p.y + rand(-50, 50), e.dmg * 0.8, 1.1, 30, mud); }
        if (e.st > 2.4) set('idle', 1.8);
        break;
      }
      case 'spit': { // three aimed fans of bog spit
        hover(30);
        e.vt -= dt;
        if (e.vt <= 0 && e.vn < 3) {
          e.vt = 0.5 / enr; e.vn++;
          const a0 = Math.atan2(p.y - 8 - mouthY, p.x - mouthX), n = 3 + ph;
          for (let i = 0; i < n; i++) this.fireball(mouthX, mouthY + 6, a0 + (i - (n - 1) / 2) * 0.16, 130 + ph * 15, e.dmg * 0.55 * enr);
          sfx.boom();
        }
        if (e.st > 2) set('idle', 1.8);
        break;
      }
      case 'roots': { // roots burst out of the ground in a line toward you (telegraphed circles)
        if (!e.done) {
          e.done = true;
          const a = Math.atan2(p.y - e.y, p.x - e.x), n = 6 + ph * 2;
          for (let k = 1; k <= n; k++) this.meteor(e.x + Math.cos(a) * k * 26, e.y + Math.sin(a) * k * 26, e.dmg * 0.7 * enr, 0.7 + k * 0.08, 18, mud || '#6a4a2a');
          if (ph >= 2) for (let k = 1; k <= n; k++) this.meteor(e.x + Math.cos(a + 0.5) * k * 26, e.y + Math.sin(a + 0.5) * k * 26, e.dmg * 0.7 * enr, 0.9 + k * 0.08, 18, mud || '#6a4a2a');
        }
        if (e.st > 1.8) set('idle', 1.6);
        break;
      }
      // ── Emperor moves (Barnold's last boss): lightning from the hands, a lightning storm, a cloaked blink ──
      case 'lightning': { // aim (thin purple line), then a crackling cone of lightning that slowly tracks you
        hover(14);
        const hx = e.x + (p.x < e.x ? -25 : 25), hy = e.y - e.fly - 22, ta = Math.atan2(p.y - 8 - hy, p.x - hx), reach = 190, cone = 0.3;
        if (e.st < 0.9) { e.ang = ta; e.warn = 3; e.hx = hx; e.hy2 = hy; if (!e.done) { e.done = true; sfx.skill(); } }
        else {
          e.warn = 0; e.hx = hx; e.hy2 = hy;
          e.ang += angDiff(ta, e.ang) * Math.min(1, dt * 0.9);
          e.zt = (e.zt || 0) - dt; // new bolts ~30 times a second, not every frame: same look, half the work
          if (e.zt <= 0 && (e.zt = 0.033)) for (let k = 0; k < 2; k++) {
            const a = e.ang + rand(-cone, cone) * 0.9, d = rand(reach * 0.55, reach), pts = [[hx, hy]];
            for (let s2 = 1; s2 <= 5; s2++) { const r = d * s2 / 5, j = s2 < 5 ? rand(-9, 9) : 0; pts.push([hx + Math.cos(a) * r - Math.sin(a) * j, hy + Math.sin(a) * r + Math.cos(a) * j]); }
            this.bolts.push({ pts, t: 0.08, c: pick(['#b8a8ff', '#e0d8ff', '#ffffff', '#8a7aff']) });
          }
          if (Math.random() < 0.5) this.spark(hx, hy, 1, '#d8ccff', 60, 0.3, 2, true);
          const dx = p.x - hx, dy = p.y - 8 - hy;
          if (Math.hypot(dx, dy) < reach && Math.abs(angDiff(Math.atan2(dy, dx), e.ang)) < cone) this.damagePlayer(e.dmg * 0.5 * enr);
          if (e.st > 2.6 + ph * 0.3) set('idle', 2);
        }
        break;
      }
      case 'storm': { // bolts from the sky on purple circles around you
        hover(30);
        e.vt -= dt;
        if (e.vt <= 0 && e.vn < 4 + ph * 2) { e.vt = 0.22 / enr; e.vn++; this.meteor(p.x + rand(-80, 80), p.y + rand(-55, 55), e.dmg * 0.75, 1.0, 24, '#9a8aff', true); }
        if (e.st > 2.8) set('idle', 1.8);
        break;
      }
      case 'blink': { // vanishes in a puff of black smoke and reappears beside you
        if (e.st < 0.45) { e.warn = 0; if (Math.random() < 0.6) this.spark(e.x + rand(-20, 20), e.y - rand(10, 60), 1, '#2a2238', 40, 0.6, 4, false, -30); }
        else if (!e.done) {
          e.done = true; this.burst(e.x, e.y - 40, 24, '#1e1a28', 120, 0.6);
          const a = rand(TAU); e.x = clamp(p.x + Math.cos(a) * 120, 40, this.world.pw - 40); e.y = clamp(p.y + Math.sin(a) * 80, 60, this.world.ph - 20);
          this.burst(e.x, e.y - 40, 24, '#8a7aff', 140, 0.6); this.ring(e.x, e.y, 50, '#b8a8ff'); sfx.whoosh();
        }
        if (e.st > 1.1) set(pick(['lightning', 'idle']), 1.4);
        break;
      }
    }
    e.x = clamp(e.x, 40, this.world.pw - 40); e.y = clamp(e.y, 60, this.world.ph - 20);
    if (Math.hypot(p.x - e.x, p.y - (e.y - 18)) < e.r + p.r) this.damagePlayer(e.dmg * enr);
  }
  summon(e, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), w = this.spawnEnemy(e.cfg ? e.cfg.minion : 'whelp', e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 30);
      this.burst(w.x, w.y - 10, 6, '#c05ad0', 60, 0.5);
    }
  }
  // enemy shots: quicker with heat/tier and your speed (capped), never linger (max 2.8s), fade before they vanish, and the screen never holds more than 140
  fireball(x, y, a, sp, dmg, z = 0, life = 2.8) {
    if (this.ebullets.length >= 140) return;
    sp *= Math.min(1.45, (1 + 0.04 * this.heat + 0.03 * this.levelIdx) * Math.sqrt(this.chase || 1));
    life = Math.min(life, 2.8);
    this.ebullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: dmg * (this.mod.hot || 1), life, life0: life, r: 4, z });
  }
  meteor(x, y, dmg, t = 1.1, r = 30, c, bolt) { this.meteors.push({ x, y, t, r, dmg, c, bolt }); }

  // ───────── damage ─────────
  hurt(e, dmg, o = {}) {
    if (e.dead) return;
    if (e.golden) { e.slowT = 0.3; e.flash = 0.05; if ((o.kb || 0) >= 140 && !o.melee) e.stun = Math.max(e.stun, 1); return; } // melee uses the counter shove instead
    let d = dmg;
    let crit = false;
    const p = this.p;
    if (!o.raw) {
      d *= p.dmgMul * (this.rageOn ? 2 : 1) * this.mod.dmgDealt;
      if (this.has('wizard')) d *= 1.5;
      if (!e.fly && !e.boss && p.lv > (e.lv || 0)) d *= 1.25; // high ground
      if (e.burnT > 0) d *= 1 + p.burnBonus + (this.bonus('fire', 3) ? 0.25 : 0);
      if (e.boss || e.type.startsWith('whelp')) d *= p.dragonDmg;
      if (this.gear && (e.boss || this.gearLair)) d *= 1 + this.gear; // holiday gear
      if (e.glam > this.time) d *= 1.3; // painted by the Royal Makeup Brush
      if (this.bonus('wrath', 9) && p.hp < p.maxHp * 0.35) d *= 1.6;
      if (p.perfectT > this.time) d *= 1.5;
      const hacked = e.hacked > this.time;
      if (hacked) d *= 1.5;
      if (this.treas) d *= treasureVuln(this);
      if (o.canCrit && (o.forceCrit || Math.random() < p.crit + (hacked ? 0.25 : 0))) { d *= p.critMul; crit = true; }
    }
    d = this.fold('dmg', d, e, o);
    if (this.infinite) { d = guarded(e) ? infBite(this, e) : Infinity; if (!d) return; }
    if (e.arena) { d = arenaTake(this, e, d); if (!d) return; }
    if (e.clash) { d = clashTake(this, e, d); if (!d) return; }
    if (this.lanes && (e.ln || e.champ)) { d = lanesTake(this, e, d); if (!d) return; }
    if (e.jg) { d = jungleTake(this, e, d); if (!d) return; }
    if (e.win) d *= e.win.mul; // stunned by its stage trick
    if (e.ward && traitHit(this, e, o)) return;
    if (e.boss && e.cfg && !e.arena) { d = mechTake(this, e, d, o); if (!d) return; d = bossTake(this, e, d); if (!d) return; }
    e.hp -= d; e.flash = 0.07; o.crit = crit;
    if (this.hk.hit && e.hp > 0) this.run('hit', e, d, o);
    if (p.chill && !e.boss && Math.random() < p.chill) e.frz = Math.max(e.frz || 0, this.time + 1);
    if (o.kb && !e.boss) {
      const a = o.kbA !== undefined ? o.kbA : Math.atan2(e.y - this.p.y, e.x - this.p.x), kb = o.kb * (e.elite ? 0.4 : e.poise || 1); // elites and armoured variants have poise
      e.kx += Math.cos(a) * kb; e.ky += Math.sin(a) * kb;
      if (o.kb >= 60 && (!e.elite || o.kb >= 150)) e.stag = Math.max(e.stag || 0, this.time + Math.min(0.4, 0.08 + o.kb / 800));
      if (o.kb >= 150 && e.wind > 0) { e.wind = 0; e.lungeCd = 1.5; this.text(e.x, e.y - e.hy - 14, 0, '#9ae0ff', false, 'INTERRUPT!'); }
    }
    if (!o.noText && (crit || this.infinite || Math.random() < 0.35 || e.boss)) this.text(e.x + rand(-4, 4), e.y - e.hy - 8, this.infinite ? Infinity : d, crit ? '#ffe23a' : o.color || '#fff', crit);
    if (!o.echo && this.has('mirror') && Math.random() < 0.15) this.hurt(e, dmg, { ...o, echo: true });
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    if (e.dead) return;
    e.dead = true; this.kills++; if (!e.boss) this.levelKills++;
    if (this.kills === CUT_AT && !this.cutDone) { this.cutDone = true; this.queueCut(() => new Cutscene(this), () => this.afterCut()); }
    const p = this.p;
    const bulletKill = this._bulletKill; this._bulletKill = false;
    if (!e.prop && this.hk.kill) this.run('kill', e);
    if (!this.rageOn) this.rage = Math.min(100, this.rage + (e.elite ? 8 : 1.1) * p.rageGain);
    else if (p.unending) this.rageT = Math.min(p.rageDur, this.rageT + 0.06);
    if (!this.ultFx && this.ult < 100) {
      this.ult = Math.min(100, this.ult + (e.boss ? 100 : e.elite ? 6 : 1.1) * p.ultGain);
      if (this.ult >= 100) { sfx.infinite(); UI.toast(`${this.ultDef.icon} ULTIMATE READY${isTouch ? '' : ' · P'}`); }
    }
    this.burst(e.x, e.y - e.hy, e.boss ? 80 : e.elite ? 18 : 6, e.type === 'whelp' ? '#c05ad0' : e.type === 'skel' ? '#e8e2d0' : '#ff5a2a', e.boss ? 200 : 80, 0.5);
    sfx.kill(); if (!e.prop) killFx(this, e);
    if (e.champ) { this.dropXp(e.x, e.y, e.xp); return champDown(this, e); }
    if (e.jg) return jungleDown(this, e);
    if (e.prop) return e.ln ? lanesProp(this, e) : e.clash ? clashProp(this, e) : e.root ? stageProp(this, e) : arenaProp(this, e);
    if (e.shadow) { this.dropXp(e.x, e.y, e.xp); return shadowDown(this, e); }
    if (e.boss && this.L.clash) { this.dragons++; return clashBossDown(this, e); }
    if (e.boss) {
      if (this.L.arena) this.grantLv(2); else { endStage(this, e); if (this.L.duel) this.grantLv(2); }
      this.boss = null; this.bossDone = true; this.dragons++; this.scales += e.cfg.scales;
      for (let k = 0; k < 2; k++) this.pickups.push({ k: 'ing', id: 'steak', x: e.x + rand(-20, 20), y: e.y + rand(-10, 10), v: 1, mag: false, t: 0 });
      this.dropIng(e.x, e.y, 4); if (Math.random() < 0.35) this.pickups.push({ k: 'ing', id: 'phoenix', x: e.x, y: e.y + 12, v: 1, mag: false, t: 0 });
      UI.bossBar(false); this.shake = 14; sfx.roar(); this.endLevel('clear');
      setTimeout(() => UI.toast(`🐲 +${e.cfg.scales}`), 2300);
      return;
    }
    if (Math.random() < e.scaleDrop || e.chest) this.pickups.push({ k: 'scale', x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), v: 1, mag: false, t: 0 });
    if (this.bonus('fire', 6) && e.burnT > 0) {
      this.near(e.x, e.y, 44, (o) => { if (Math.hypot(o.x - e.x, o.y - e.y) < 44) { o.burnT = 2.5; o.burnDps = Math.max(o.burnDps, e.burnDps); } });
      this.burst(e.x, e.y - 4, 8, '#ff7a1a', 70, 0.5);
    }
    if (bulletKill && this.bonus('lead', 6)) {
      let best = null, bd = 130 * 130;
      this.near(e.x, e.y, 130, (o) => { if (o === e || o.golden) return; const d2 = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
      if (best) this.bullet(e.x, e.y - e.hy, Math.atan2(best.y - best.hy - (e.y - e.hy), best.x - e.x), 1, e.zs);
    }
    if (e.trait) traitKill(this, e);
    this.dropXp(e.x, e.y, e.xp);
    if (Math.random() < (e.elite ? 0.3 : 0.022)) this.dropIng(e.x, e.y, e.elite ? 1 : 0);
    for (let i = 0; i < e.ducks; i++) this.pickups.push({ k: 'duck', x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), v: 1, mag: false, t: 0 });
    if (e.chest || (e.elite && (this.mod.chests || Math.random() < 0.18))) this.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: false, t: 0 });
    if (Math.random() < 0.012 + p.heartDrop) this.pickups.push({ k: 'heart', x: e.x, y: e.y, v: 25, mag: false, t: 0 });
    if (p.friendly && (e.elite || e.type === 'brute')) { // Thrillhouse: big zombies become friends and wander off
      const a = Math.atan2(e.y - p.y, e.x - p.x);
      this.walkers.push({ x: e.x, y: e.y, vx: Math.cos(a) * 26, vy: Math.sin(a) * 26, t: 3.5, spr: e.spr, sc: e.scale });
      this.scales++; this.heal(6, true); this.text(e.x, e.y - 24, 0, '#ff9ad0', true, '+1 🤝 friend!');
    }
    if (p.killHeal) this.heal(p.killHeal);
    if (this.has('kiss')) this.heal(1);
    if (p.explode && Math.random() < p.explode) { this.aoe(e.x, e.y, 32 * p.area, 14, 60); this.ring(e.x, e.y, 32 * p.area, '#ff8a2a'); }
  }
  dropXp(x, y, v) {
    if (this.nXp > 260) {
      for (let k = 0; k < 4; k++) { const g = this.pickups[(Math.random() * this.pickups.length) | 0]; if (g && g.k === 'xp') { g.v += v; return; } }
    }
    this.pickups.push({ k: 'xp', x: x + rand(-3, 3), y: y + rand(-3, 3), v, mag: false, t: 0 }); this.nXp++;
  }
  heal(a, silent) {
    if (a <= 0 || this.endTimer > 0) return;
    const p = this.p; if (this.hk.over && p.hp + a > p.maxHp) this.run('over', Math.min(a, p.hp + a - p.maxHp));
    p.hp = Math.min(p.maxHp, p.hp + a);
    if (!silent && this.has('decree') && !this._smite) {
      this._smite = true;
      let best = null, bd = 1e9;
      this.near(p.x, p.y, 160, (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } });
      if (best) { this.bolts.push({ pts: [[p.x, p.y - 20], [best.x, best.y - best.hy]], t: 0.15, c: '#ffd0f0' }); this.hurt(best, a * 10, { color: '#ff9ad0' }); }
      this._smite = false;
    }
  }
  zoom() { return this.zoomT > this.time ? 1.4 : 1; } // hero ultimate speed boost (heroults.js)
  damagePlayer(d, ignoreInv) {
    const p = this.p;
    if ((!ignoreInv && p.inv > 0) || p.dashT > 0 || p.mv || (this.ultFx && (this.ultFx.k === 'fury' || this.ultFx.k === 'dance' || this.ultFx.k === 'stall')) || this.endTimer > 0 || this.o.god) return;
    if (p.car > 0) d *= 0.3;
    d = Math.max(1, d * this.mod.dmgTaken - p.armor);
    if (this.treas && treasureSoak(this)) return;
    d = this.fold('hurt', d); if (d <= 0) return;
    if (this.shieldHp > 0 && this.shieldT > this.time) { // a hero ultimate's shield (heroults.js) soaks hits first
      const a = Math.min(d, this.shieldHp); this.shieldHp -= a; d -= a;
      if (this.shieldHp <= 0) { this.ring(p.x, p.y, 30, '#9ad8ff'); this.burst(p.x, p.y - 12, 12, '#bfe8ff', 110, 0.4); sfx.hit(); }
      if (d <= 0) { if (!ignoreInv) p.inv = 0.3; this.spark(p.x, p.y - 14, 3, '#bfe8ff', 60, 0.3, 2, true); return; }
    }
    p.hp -= d; if (!ignoreInv) p.inv = 0.5;
    this.rage = Math.min(100, this.rage + 3 * p.rageGain * (this.bonus('wrath', 6) ? 3 : 1));
    this.shake = Math.max(this.shake, 3); this.hurtFlash = 0.5; sfx.hurt();
    this.text(p.x, p.y - 30, d, '#ff5a5a', false);
    if (p.hp <= 0) {
      if (this.bonus('fire', 9) && !this.phoenixUsed) {
        this.phoenixUsed = true; p.hp = p.maxHp * 0.5; p.inv = 2; this.shake = 12; sfx.boom();
        this.aoe(p.x, p.y, 160 * p.area, 200 + this.lvl * 10, 300); this.ring(p.x, p.y, 160 * p.area, '#ff7a1a'); this.burst(p.x, p.y - 10, 60, '#ffcf4a', 200, 1);
        UI.banner('🐦‍🔥 PHOENIX', 'Revived', 2200, 'rage'); return;
      }
      if (this.revives > 0) {
        this.revives--; p.hp = p.maxHp * 0.5; p.inv = 2.5; this.shake = 8; sfx.heart();
        this.aoe(p.x, p.y, 110, 80, 260); this.ring(p.x, p.y, 110, '#ff9ad0');
        UI.banner('🪽 SECOND BREAKFAST', 'Revived', 2200, 'win'); return;
      }
      if (this.lanes && !this.lanes.lost) return lanesRespawn(this); // Lane Siege: back to your base
      if (this.clash && !this.clash.lost) return clashRespawn(this); // Base Clash: you come back at your base
      p.hp = 0; this.endLevel('dead');
    }
  }
  // what a hit counts as for puzzles.js: an aimed skill just cast (I/O), the ultimate, or a plain hit
  skillTag() { return this.skT > this.time ? 'skill' : this.ultFx ? 'ult' : 'hit'; }
  aoe(x, y, r, dmg, kb) { smash(this, x, y, r, this.skillTag()); this.near(x, y, r + 12, (e) => { if (!e.boss && Math.hypot(e.x - x, e.y - y) < r + e.r) this.hurt(e, dmg, { kb, kbA: Math.atan2(e.y - y, e.x - x) }); }); if (this.boss && Math.hypot(this.boss.x - x, this.boss.y - y) < r + 30) this.hurt(this.boss, dmg); }
  addXp(v) {
    if (this.lanes) { this.lanes.xp += v; return; } // Lane Siege: XP is spent at the base shop instead
    this.xp += v * this.pace();
    while (this.xp >= this.xpNeed) { this.xp -= this.xpNeed; this.grantLv(1); sfx.level(); }
  }
  // Keeps levels arriving at a steady beat: XP is worth more when you are behind where this point of the run
  // should be and less when you are ahead. XP cards move the target up, so they still pay off.
  pace() {
    if (!this.cap || this.lvl > this.cap) return 1;
    const L = this.L, n = Math.min(this.levels.length, 30), hs = MODES[this.mode].headStart || 0;
    const f = L.golden ? this.t / 300 : L.clash ? this.t / 420 : L.boss ? this.t / ((L.bossAt || 60) + 60) : Math.max(this.t / L.dur, this.levelKills / (L.quota || Infinity)); // duels and event rooms have no quota
    const want = 1.5 + hs + (this.cap - hs) * Math.min(1, (this.levelIdx + Math.min(1, f)) / n) ** 0.9 + 3 * (this.p.xpMul * this.mod.xpMul - 1);
    return clamp(1 + (want - this.lvl - this.xp / this.xpNeed) * 0.3, 0.35, 3);
  }

  // ───────── weapons ─────────
  findTarget() {
    const p = this.p, rr = p.range * (p.lv > 0 ? 1.2 : 1); let best = null, bd = rr * rr;
    const g = this.golden; if (g && !g.dead && Math.hypot(g.x - p.x, g.y - p.y) < 150) return g;
    const ma = this.mAim;
    const pyl = this.arenaS && this.arenaS.pylons.some((q) => !q.dead); // shielded boss: aim at its pylons instead
    for (const e of this.enemies) {
      if (e.dead || (pyl && e.arena) || (e.clash === 'core' && this.clash.turrets.some((q) => !q.dead)) || (e.ln && lanesShield(this, e)) || jgIdle(this, e)) continue;
      const dx = e.x - p.x, dy = e.y - e.hy - p.y + 11; let d2 = dx * dx + dy * dy;
      if (ma !== null) { const off = Math.abs(angDiff(Math.atan2(dy, dx), ma)); if (off > 0.75 && d2 > 1600) continue; d2 *= 1 + off * 2.5; } // stay near the cursor's direction
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  }
  updateWeapons(dt) {
    const p = this.p, w = this.w, wt = this.wt, hs = this.mod.haste;
    this.zHint = p.zs;
    // minigun
    this.targetT -= dt;
    const melee = this.wpn.kind !== 'gun';
    if (this.targetT <= 0 || (this.target && this.target.dead)) { this.target = melee ? this.meleeTarget() : this.findTarget(); this.targetT = 0.1; }
    const tg = isTouch && save.autoAtk === false && !input.atk ? null : this.target; // AUTO off: hold the attack button
    p.fireT -= dt;
    if (tg && this.wpn.kind === 'gun') {
      p.aim = Math.atan2(tg.y - tg.hy - (p.y - 11), tg.x - p.x);
      if (p.fireT <= 0) {
        p.fireT += 1 / (p.fireRate * (this.rageOn ? 1.5 : 1) * (this.ultFx && this.ultFx.k === 'stall' ? 3 : 1) * hs); if (p.fireT < 0) p.fireT = 0;
        this.volley();
      }
    } else if (tg) this.meleeAttack(tg, hs);
    else { p.fireT = Math.max(p.fireT, 0); if (p.windT <= 0) { if (this.mAim !== null) p.aim = this.mAim; else if (input.mx || input.my) p.aim = Math.atan2(input.my, input.mx); } }
    // orbiting buddy: at most ONE ever orbits. Every extra copy you pick makes that one hit harder instead
    // (the screen got too busy with a swarm).
    const own = w.ducks + this.extraDucks, nd = Math.min(1, own), orbs = this.orbs;
    while (orbs.length < nd) orbs.push({ off: null, x: p.x, y: p.y, f: false });
    orbs.length = nd;
    for (let i = 0; i < nd; i++) {
      const ring = (i / 6) | 0, inRing = Math.min(6, nd - ring * 6), dir = ring % 2 ? -1 : 1, o = orbs[i], slot = ((i % 6) / inRing) * TAU;
      o.off = o.off === null ? slot : o.off + angDiff(slot, o.off) * Math.min(1, dt * 5);
      const a = this.time * (2.6 / (1 + ring * 0.4)) * dir + o.off;
      o.x = p.x + Math.cos(a) * (34 + ring * 16); o.y = p.y + Math.sin(a) * (24 + ring * 11); o.f = Math.cos(a + 1.57 * dir) < 0;
    }
    if (nd > 0) {
      const dmg = (9 + own * 6) * (this.has('egg') ? 1 + 0.25 * own : 1);
      for (let i = 0; i < nd; i++) {
        const x = orbs[i].x, y = orbs[i].y - 6;
        this.near(x, y, 16, (e) => {
          if (e.dk > this.time || Math.hypot(e.x - x, e.y - y) > e.r + 7) return;
          e.dk = this.time + 0.4; this.hurt(e, dmg, { kb: 70 });
          if (this.has('mitosis') && this.extraDucks < 8 && Math.random() < 0.04) { this.extraDucks++; sfx.quack(); }
        });
      }
    }
    // shoulder flamers
    if (w.flamers) {
      if (wt.flameOn > 0) {
        wt.flameOn -= dt; wt.flameTick -= dt;
        const range = (55 + w.flamers * 7) * p.area, half = 0.45;
        for (const sx of [-6, 6]) for (let k = 0; k < 2; k++) {
          const a = p.aim + rand(-half, half), sp = range * rand(1.6, 2.2);
          this.spark(p.x + sx, p.y - 17, 1, pick(['#ffcf4a', '#ff7a1a', '#ff3a1a']), 0, 0.45, rand(2, 4), true, 0, Math.cos(a) * sp, Math.sin(a) * sp);
        }
        if (wt.flameTick <= 0) {
          wt.flameTick = 0.15;
          const dmg = 4 + w.flamers * 2.5;
          this.near(p.x, p.y, range + 10, (e) => {
            const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
            if (d < range + e.r && Math.abs(angDiff(Math.atan2(dy, dx), p.aim)) < half + 0.15) { this.hurt(e, dmg, { noText: Math.random() < 0.7 }); e.burnT = 2; e.burnDps = Math.max(e.burnDps, 4 + w.flamers * 2); }
          });
        }
      } else { wt.flamers -= dt * hs; if (wt.flamers <= 0 && tg) { wt.flamers = Math.max(1.1, 2.6 - w.flamers * 0.2); wt.flameOn = 1.1; } }
    }
    // ground pound
    if (w.pound) {
      wt.pound -= dt * hs;
      if (wt.pound <= 0) {
        wt.pound = Math.max(1.4, 3.6 - w.pound * 0.35);
        const r = (52 + w.pound * 8) * p.area;
        this.aoe(p.x, p.y, r, 16 + w.pound * 10, 150); this.ring(p.x, p.y, r, '#ffd7a0'); this.shake = Math.max(this.shake, 2);
        this.burst(p.x, p.y, 10, '#c9a07a', 90, 0.4);
      }
    }
    // rockets
    if (w.rockets) {
      wt.rockets -= dt * hs;
      if (wt.rockets <= 0 && tg) {
        wt.rockets = Math.max(0.7, 1.8 - w.rockets * 0.15);
        for (let i = 0; i < Math.ceil(w.rockets / 2) + 1; i++) {
          const a = -Math.PI / 2 + rand(-0.8, 0.8);
          this.rockets.push({ x: p.x, y: p.y - 22, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: pick(this.enemies) || tg, life: 2.5, dmg: 18 + w.rockets * 8 });
        }
      }
    }
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i]; r.life -= dt;
      if (r.t && !r.t.dead) {
        const a = Math.atan2(r.t.y - r.t.hy - r.y, r.t.x - r.x), ca = Math.atan2(r.vy, r.vx), na = ca + clamp(angDiff(a, ca), -5 * dt, 5 * dt), sp = Math.min(260, Math.hypot(r.vx, r.vy) + 300 * dt);
        r.vx = Math.cos(na) * sp; r.vy = Math.sin(na) * sp;
      } else r.t = this.target;
      r.x += r.vx * dt; r.y += r.vy * dt;
      if (Math.random() < 0.6) this.spark(r.x, r.y, 1, '#aaa', 10, 0.4, 2, false);
      const hit = r.t && !r.t.dead && Math.hypot(r.t.x - r.x, r.t.y - r.t.hy - r.y) < r.t.r + 6;
      if (hit || r.life <= 0) { const R = 28 * p.area; this.aoe(r.x, r.y + 8, R, r.dmg, 60); this.ring(r.x, r.y, R, '#ffaa5a'); this.burst(r.x, r.y, 8, '#ff8a3a', 80, 0.4); sfx.boom(); this.rockets.splice(i, 1); }
    }
    // grenades
    if (w.grenade) {
      wt.grenade -= dt * hs;
      if (wt.grenade <= 0 && this.enemies.length) {
        wt.grenade = Math.max(1, 2.6 - w.grenade * 0.22);
        for (let i = 0; i < 1 + (w.grenade >= 4 ? 1 : 0); i++) {
          const e = this.enemies[(Math.random() * this.enemies.length) | 0];
          if (Math.hypot(e.x - p.x, e.y - p.y) < 200) this.nades.push({ sx: p.x, sy: p.y - 14, tx: e.x, ty: e.y, t: 0, dur: 0.6 });
        }
      }
    }
    for (let i = this.nades.length - 1; i >= 0; i--) {
      const n = this.nades[i]; n.t += dt;
      if (n.t >= n.dur) {
        const R = (40 + w.grenade * 4) * p.area;
        this.aoe(n.tx, n.ty, R, n.dmg || 22 + w.grenade * 10, 80);
        this.near(n.tx, n.ty, R, (e) => { if (Math.hypot(e.x - n.tx, e.y - n.ty) < R) { e.burnT = 3; e.burnDps = Math.max(e.burnDps, 8 + w.grenade * 3); } });
        this.ring(n.tx, n.ty, R, '#ff6a1a'); this.burst(n.tx, n.ty, 14, '#ff6a1a', 110, 0.5); sfx.boom(); this.nades.splice(i, 1);
      }
    }
    // inferno aura
    if (w.aura) {
      wt.aura -= dt;
      if (wt.aura <= 0) { wt.aura = 0.3; this.aoe(p.x, p.y, 50 * p.area, 7, 0); }
      if (Math.random() < 0.7) { const a = rand(TAU), r = 50 * p.area * Math.sqrt(Math.random()); this.spark(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.7, 1, '#ff6a1a', 10, 0.5, 2, true, -40); }
    }
    // sweet laughs / slow clap / dance break: a stun pulse
    if (w.laugh) {
      wt.laugh -= dt * hs;
      if (wt.laugh <= 0) { wt.laugh = Math.max(2, 5 - w.laugh * 0.5); this.clap((60 + w.laugh * 10) * p.area, 8 + w.laugh * 5, 1 + w.laugh * 0.2); this.note(p.x, p.y - 30); }
    }
    // 360 no scope: a ring of guaranteed crits
    if (w.noscope) {
      wt.noscope -= dt * hs;
      if (wt.noscope <= 0 && tg) { wt.noscope = Math.max(2.2, 5 - w.noscope * 0.6); const n = 10 + w.noscope * 4; for (let k = 0; k < n; k++) this.bullet(p.x, p.y - 11, (k / n) * TAU, 1, p.zs, true); sfx.shoot(); }
    }
    // throwing cards
    if (w.cards) {
      wt.cards -= dt * hs;
      if (wt.cards <= 0 && tg) { wt.cards = Math.max(0.8, 1.8 - w.cards * 0.2); const n = 2 + w.cards; for (let k = 0; k < n; k++) this.bullet(p.x, p.y - 12, p.aim + (k - (n - 1) / 2) * 0.16, 1.2, p.zs, false, { look: 'card', pierce: 3 }); }
    }
    // thunder quack
    if (w.lightning) {
      wt.lightning -= dt * hs;
      if (wt.lightning <= 0 && tg) {
        wt.lightning = Math.max(0.6, 1.4 - w.lightning * 0.1);
        let cur = tg; const hit = new Set(); const pts = [[p.x, p.y - 20]];
        for (let k = 0; k < 2 + w.lightning && cur; k++) {
          hit.add(cur); pts.push([cur.x, cur.y - cur.hy]); this.hurt(cur, 14 + w.lightning * 6, { color: '#9ae0ff' });
          let nx = null, nd2 = 90 * 90;
          this.near(cur.x, cur.y, 90, (e) => { if (hit.has(e)) return; const d2 = (e.x - cur.x) ** 2 + (e.y - cur.y) ** 2; if (d2 < nd2) { nd2 = d2; nx = e; } });
          cur = nx;
        }
        this.bolts.push({ pts, t: 0.14, c: '#bfefff' });
      }
    }
    this.zHint = null;
    for (let i = this.bolts.length - 1; i >= 0; i--) { this.bolts[i].t -= dt; if (this.bolts[i].t <= 0) this.bolts.splice(i, 1); }
    for (let i = this.rings.length - 1; i >= 0; i--) { this.rings[i].t += dt; if (this.rings[i].t > 0.35) this.rings.splice(i, 1); }
  }
  // Melee is a 3-hit string: hit, hit, FINISHER (bigger, wider, knocks back, staggers, interrupts lunges, freeze-frame).
  // Stop attacking for 0.8s and the string resets. Finishers take a little longer to recover from: commit to them.
  // Gauntlets: two jabs then a two-fist haymaker. Sword: two slashes then a wide sweep. Hammer: wind-up, then smash; every 3rd cracks the ground.
  // Bullet cards still count: extra projectiles/pierce = more damage (and reach).
  meleeReach() {
    const p = this.p, W = this.wpn, k = W.kind;
    return (k === 'fists' ? 22 + 3 * (p.projectiles - 1) : k === 'saber' ? 36 * (W.reach || 1) * p.area * (1 + 0.08 * (p.projectiles - 1)) : 30 * p.area * (1 + 0.1 * (p.projectiles - 1))) * p.mArc;
  }
  meleeSlack() { const k = this.wpn.kind; return (k === 'fists' ? 8 : k === 'saber' ? 12 : 20) + 18 * this.p.mLunge; }
  // Melee auto-aim only looks close by, and while you run it favours what's ahead of you,
  // so a swing never drags your aim (or you) back toward something you're running from.
  meleeTarget() {
    const p = this.p, hit = this.meleeReach() + this.meleeSlack(), R = hit + 70;
    const mv = input.mx || input.my ? Math.atan2(input.my, input.mx) : this.mAim;
    const pyl = this.arenaS && this.arenaS.pylons.some((q) => !q.dead);
    let best = null, bs = Infinity;
    const score = (e) => {
      const d = Math.hypot(e.x - p.x, e.y - p.y) - (e.r || 6);
      if (d > R) return;
      let sc = d;
      if (mv !== null && d > hit) { const off = Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), mv)); if (off > 1.6) return; sc *= 1 + off; }
      if (sc < bs) { bs = sc; best = e; }
    };
    for (const e of this.enemies) {
      if (e.dead || e.golden || (pyl && e.arena) || (e.clash === 'core' && this.clash.turrets.some((q) => !q.dead)) || (e.ln && lanesShield(this, e)) || jgIdle(this, e)) continue;
      score(e);
    }
    const g = this.golden; // the Golden Demon only once it's in swinging range
    if (g && !g.dead && Math.hypot(g.x - p.x, g.y - p.y) - g.r < hit) return g;
    return best;
  }
  meleeAttack(tg, hs) {
    const p = this.p, W = this.wpn, fists = W.kind === 'fists', saber = W.kind === 'saber';
    if (p.windT > 0) return;
    const reach = this.meleeReach(), slack = this.meleeSlack();
    const d = Math.hypot(tg.x - p.x, tg.y - p.y) - (tg.r || 6);
    if (p.fireT > 0 || d > reach + slack) { // not in range yet: face it only if you're not running somewhere else
      p.fireT = Math.max(p.fireT, 0);
      if (!(input.mx || input.my)) p.aim = Math.atan2(tg.y - p.y, tg.x - p.x);
      else if (p.windT <= 0) p.aim = Math.atan2(input.my, input.mx);
      return;
    }
    p.aim = Math.atan2(tg.y - p.y, tg.x - p.x);
    if (this.time - p.lastHit > 0.8) p.combo = 0;
    const fin = p.combo === p.comboN - 1; p.combo = (p.combo + 1) % p.comboN; p.lastHit = this.time; p.fin = fin;
    p.fireT += (fin ? 1.4 : 1) / (p.fireRate * (fists ? W.rate : saber ? 0.55 : 0.16) * (this.rageOn ? 1.5 : 1) * hs);
    p.shots++; p.volleys++;
    const crit = this.bonus('lead', 3) && p.shots % 6 === 0, pm = (1 + 0.25 * (p.projectiles - 1) + 0.15 * p.pierce) * p.mDmg, cw = Math.sqrt(p.mArc);
    const ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    // every swing steps you into it (further with Step In cards, and on finishers)
    if (d > reach * 0.5 && !p.mv) { const st = Math.min(d - reach * 0.5, (6 + 14 * p.mLunge) * (fin ? 1.8 : 1)); this.world.move(p, ca * st, sa * st); }
    const kb = (v) => v * p.kbMul, stg = fin ? 0.45 : 0.12;
    let n = 0;
    if (saber) {
      if (W.red && !this.redSaber && this.lvl >= 12) { this.redSaber = true; p.dmgMul *= 1.35; UI.banner('🔴 RED LASER SWORD', '+35% damage', 2400, 'rage'); sfx.infinite(); }
      p.swing = p.swingT0 = fin ? 0.26 : 0.16; p.punchSide = -p.punchSide;
      n = this.meleeHit(p.x + ca * 4, p.y + sa * 4, reach * (fin ? 1.3 : 1), p.baseDmg * 2.3 * pm * (fin ? 2.2 : 1), kb(fin ? 160 : 70), { cone: (fin ? 2.3 : 1.3) * cw, a: p.aim, crit: crit || fin, quiet: !fin, stag: stg });
      this.deflect(p.x, p.y, reach * (fin ? 1.3 : 1) + 10, p.aim, 1.5 * cw, true); // blades send shots back
      if (n) { sfx.hit(); this.stop(fin ? 0.05 : 0.018); if (fin) this.shake = Math.max(this.shake, 3); }
    } else if (fists) {
      p.punch = p.punchT0 = fin ? 0.14 : 0.07; p.punchSide = -p.punchSide;
      const r2 = reach + (fin ? 7 : 0); this.deflect(p.x, p.y, r2 + 10, p.aim, (W.cone + 0.4) * cw); n = this.meleeHit(p.x + ca * 6, p.y + sa * 6, r2, p.baseDmg * W.dmg * pm * (fin ? 2.6 : 1), kb(fin ? 170 : 45), { cone: (W.cone + (fin ? 0.4 : 0)) * cw, a: p.aim, crit, quiet: !fin, stag: stg });
      this.spark(p.x + ca * (r2 - 4), p.y + sa * (r2 - 4) - 10, n ? (fin ? 8 : 3) : 1, n ? '#ffe7a0' : '#ffffff', fin ? 110 : 50, 0.18, 2, true, 0, ca * 60, sa * 60);
      if (n) { sfx.hit(); this.stop(fin ? 0.03 : 0.015); if (fin) { this.shake = Math.max(this.shake, 3); sfx.smash(); } }
    } else {
      p.windT = 0.14; p.pend = { fin, crit, pm, reach }; // the smash lands when the wind-up ends (hammerSmash)
    }
    if (n) this.meleeAfter(n, fin, reach, pm);
    if (p.psalm && p.volleys % 20 === 0) for (let k = 0; k < 16; k++) this.bullet(p.x, p.y - 11, (k / 16) * TAU, 1.5, p.zs);
  }
  // melee card effects after a swing lands: lifesteal (capped per swing) and the finisher shockwave
  meleeAfter(n, fin, reach, pm) {
    const p = this.p;
    if (p.mLeech) this.heal(Math.min(n, 4) * p.mLeech, true);
    if (fin && this.wpn.crumbs) { this.heal(3, true); this.spark(p.x, p.y - 8, 5, '#e0a050', 50, 0.4, 2, true); }
    if (fin && p.mWave) {
      const ca = Math.cos(p.aim), sa = Math.sin(p.aim), ids = new Set();
      for (let k = 1; k <= 3; k++) { const x = p.x + ca * (reach + k * 18), y = p.y + sa * (reach + k * 18); this.meleeHit(x, y, 14 + 3 * p.mWave, p.baseDmg * 1.6 * p.mWave * pm, 90, { ids, quiet: true }); this.ring(x, y, 12 + 3 * p.mWave, '#ffe7a0'); }
    }
  }
  hammerSmash() {
    const p = this.p, s = p.pend; p.pend = null; if (!s) return;
    p.swing = 0.25;
    const ca = Math.cos(p.aim), sa = Math.sin(p.aim), R = s.reach * (s.fin ? 1.45 : 1), cx = p.x + ca * 16, cy = p.y + sa * 16;
    const n = this.meleeHit(cx, cy, R, p.baseDmg * 6 * s.pm * (s.fin ? 1.8 : 1), (s.fin ? 240 : 170) * p.kbMul, { crit: s.crit, stag: s.fin ? 0.5 : 0.2 });
    this.deflect(cx, cy, R + 8); // the smash flattens shots around the impact
    if (n) this.meleeAfter(n, s.fin, s.reach, s.pm);
    this.ring(cx, cy, R, '#c08aff'); this.burst(cx, cy, s.fin ? 18 : 10, '#c9a07a', s.fin ? 130 : 90, 0.4);
    if (s.fin) { // ground crack: a short stun around the impact
      this.ring(cx, cy, R * 0.6, '#ffffff');
      this.near(cx, cy, R + 12, (e) => { if (!e.boss && !e.golden && Math.hypot(e.x - cx, e.y - cy) < R + e.r) e.frz = Math.max(e.frz || 0, this.time + 0.5); });
    }
    this.shake = Math.max(this.shake, s.fin ? 6 : 3); if (n) this.stop(s.fin ? 0.07 : 0.035); sfx.smash();
  }
  // melee swings swat enemy shots out of the air; blades (back = true) send them back as your own
  deflect(x, y, r, a, cone, back) {
    const eb = this.ebullets; let n = 0;
    for (let i = eb.length - 1; i >= 0; i--) {
      const b = eb[i], dx = b.x - x, dy = b.y - (y - 8), d = Math.hypot(dx, dy);
      if (d > r || (cone !== undefined && d > 8 && Math.abs(angDiff(Math.atan2(dy, dx), a)) > cone)) continue;
      eb[i] = eb[eb.length - 1]; eb.pop(); n++;
      this.spark(b.x, b.y, 3, '#ffffff', 60, 0.2, 2);
      if (back) this.bullet(b.x, b.y, Math.atan2(-b.vy, -b.vx), 1.5, this.p.zs);
    }
    if (n) sfx.hit();
    return n;
  }
  // hit every demon in a circle (optionally a cone). ids: a Set so a sweep hits each demon once. Returns hits.
  meleeHit(x, y, r, dmg, kb, o = {}) {
    const p = this.p, seen = o.ids || new Set(); let n = 0;
    const hit = (e) => {
      if (e.dead || seen.has(e)) return;
      const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
      if (d > r + e.r) return;
      if (o.cone !== undefined && d > 6 && Math.abs(angDiff(Math.atan2(dy, dx), o.a)) > o.cone) return;
      seen.add(e); n++;
      if (o.stag && !e.boss && !e.elite) e.stag = Math.max(e.stag || 0, this.time + o.stag); // melee: hit foes flinch
      this.hurt(e, dmg, { canCrit: true, forceCrit: o.crit, kb, kbA: Math.atan2(dy, dx), noText: o.quiet && Math.random() < 0.6, melee: true });
      if (this.wpn.zap && !e.boss && Math.random() < 0.4) this.zap(e, dmg * 0.5);
      if (p.burn && !e.dead) { e.burnT = 2; e.burnDps = Math.max(e.burnDps, p.burn); }
      if (this.wpn.slow && !e.boss) e.slowE = this.time + 1.5;
    };
    this.near(x, y, r + 30, hit);
    if (this.boss && !this.boss.dead) hit(this.boss);
    smash(this, x, y, r, this.skillTag());
    return n;
  }
  // electric weapons: a hit arcs to up to 2 more nearby foes
  zap(from, dmg, hops = 2) {
    let cur = from; const hit = new Set([from]);
    for (let h = 0; h < hops; h++) {
      let best = null, bd = 75 * 75;
      this.near(cur.x, cur.y, 75, (o) => { if (hit.has(o) || o.dead || o.golden) return; const d2 = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2; if (d2 < bd) { bd = d2; best = o; } });
      if (!best) break;
      hit.add(best); this.bolts.push({ pts: [[cur.x, cur.y - (cur.hy || 6)], [best.x, best.y - best.hy]], t: 0.12, c: '#9af0ff' });
      this.hurt(best, dmg, { color: '#9af0ff', noText: Math.random() < 0.6 }); cur = best;
    }
  }
  aimAngle() { const p = this.p, tg = this.target; if (this.castA != null) return this.castA; return tg && !tg.dead ? Math.atan2(tg.y - p.y, tg.x - p.x) : this.mAim !== null ? this.mAim : input.mx || input.my ? Math.atan2(input.my, input.mx) : p.face > 0 ? 0 : Math.PI; }
  bladeCol() { return this.redSaber ? '#ff3a3a' : this.wpn.blade || '#5aff6a'; }
  // stun pulse used by claps, laughs, dances and pop quizzes
  clap(r, dmg, frz, quiet) {
    const p = this.p;
    this.near(p.x, p.y, r + 12, (e) => { if (e.boss || Math.hypot(e.x - p.x, e.y - p.y) > r + e.r) return; if (dmg) this.hurt(e, dmg, { kb: 90, kbA: Math.atan2(e.y - p.y, e.x - p.x), noText: Math.random() < 0.6 }); if (!e.golden) e.frz = Math.max(e.frz || 0, this.time + frz); });
    if (this.golden && Math.hypot(this.golden.x - p.x, this.golden.y - p.y) < r) this.golden.stun = Math.max(this.golden.stun, frz * 0.6);
    smash(this, p.x, p.y, r, this.skillTag());
    if (!quiet) { this.ring(p.x, p.y, r, '#bfe8ff'); sfx.smash(); }
  }
  // Aim for skill shots: a drag on mobile, the mouse on desktop, otherwise the usual auto-aim.
  shotAngle() { return this.castA ?? this.mAim ?? this.aimAngle(); }
  // Skill shots: big aimed projectiles from hero-power specials (and the Headshot tree skill). They travel, so you
  // have to aim them. Landing one pays off: hitstop, a SKILL SHOT callout, ult + rage and part of the cooldown back.
  // o: { a, sp, range, r, dmg, col, fx: laser|frost|goo|shield|gravity|mallet|lance, bounce, cd: 'spec'|'tree' }
  skillShot(o) {
    const p = this.p;
    this.shots.push({ x: p.x + Math.cos(o.a) * 10, y: p.y + Math.sin(o.a) * 10, z: p.zs, vx: Math.cos(o.a) * o.sp, vy: Math.sin(o.a) * o.sp, d: 0, t: 0, n: 0, ids: new Set(), trail: [], ...o });
    p.aim = o.a; p.muzzle = 0.2; p.punch = p.punchT0 = 0.12; p.swing = 0.25; this.shake = Math.max(this.shake, 3); sfx.whoosh();
  }
  updateShots(dt) {
    const p = this.p, W = this.world;
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]; s.t += dt;
      if (s.fx === 'mallet' && !s.back && s.d >= s.range) { s.back = true; s.ids.clear(); sfx.whoosh(); } // boomerang: fly home, hitting everything again
      if (s.back) { const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1; s.vx = (dx / d) * s.sp * 1.15; s.vy = (dy / d) * s.sp * 1.15; if (d < 12 || s.t > 3) s.done = true; }
      s.x += s.vx * dt; s.y += s.vy * dt; s.d += Math.hypot(s.vx, s.vy) * dt; s.z += (W.hAt(s.x, s.y) * LH - s.z) * Math.min(1, dt * 5);
      s.trail.push([s.x, s.y - s.z]); if (s.trail.length > (s.fx === 'laser' || s.fx === 'lance' ? 12 : 7)) s.trail.shift();
      if (!s.back && (s.d >= s.range || W.tileAt(s.x, s.y) === 2)) { if (s.fx === 'mallet') { s.back = true; s.ids.clear(); } else s.done = true; }
      if (s.fx === 'gravity') this.near(s.x, s.y, 90, (e) => { if (e.boss || e.golden || e.dead) return; const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy); if (d < 90 && d > 4) { e.kx += (dx / d) * 900 * dt; e.ky += (dy / d) * 900 * dt; } });
      if (s.fx === 'gravity' && Math.random() < 0.6) { const a = rand(TAU); this.spark(s.x + Math.cos(a) * 30, s.y - s.z - 10 + Math.sin(a) * 18, 1, s.col, 0, 0.3, 2, true, 0, -Math.cos(a) * 90, -Math.sin(a) * 60); }
      const hit = (e) => {
        if (s.done || e.dead || s.ids.has(e) || Math.hypot(e.x - s.x, e.y - s.y) > s.r + e.r) return;
        s.ids.add(e); s.n++; this.shotHit(s, e);
      };
      if (!s.done) { this.near(s.x, s.y, s.r + 30, hit); if (this.boss && !this.boss.dead) hit(this.boss); }
      if (s.done) { this.shotEnd(s); this.shots.splice(i, 1); }
    }
  }
  shotHit(s, e) {
    const p = this.p, crit = s.fx === 'lance' || s.fx === 'laser';
    this.hurt(e, s.dmg, { canCrit: true, forceCrit: crit, kb: s.fx === 'gravity' ? 0 : 130, kbA: Math.atan2(s.vy, s.vx), color: s.col });
    if (!e.boss && !e.golden) {
      if (s.fx === 'frost') e.frz = Math.max(e.frz || 0, this.time + 2.5);
      if (s.fx === 'shield' || s.fx === 'mallet') e.frz = Math.max(e.frz || 0, this.time + 0.8);
    }
    if (s.fx === 'laser' && !e.dead) { e.burnT = 3; e.burnDps = Math.max(e.burnDps || 0, p.baseDmg * 2); }
    if (s.fx === 'mallet' && this.wpn.zap) this.zap(e, s.dmg * 0.5);
    this.burst(e.x, e.y - (e.hy || 6), 6, s.col, 90, 0.3); sfx.hit();
    if (s.fx === 'goo') s.done = true;
    if (s.fx === 'shield') { // ricochet to the nearest foe it hasn't hit yet
      let nx = null, nd = 150 * 150;
      if (s.bounce > 0) this.near(e.x, e.y, 150, (o) => { if (o.dead || o.golden || s.ids.has(o)) return; const d2 = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d2 < nd) { nd = d2; nx = o; } });
      if (nx) { s.bounce--; s.d = 0; s.x = e.x; s.y = e.y; const a = Math.atan2(nx.y - e.y, nx.x - e.x); s.vx = Math.cos(a) * s.sp; s.vy = Math.sin(a) * s.sp; this.ring(e.x, e.y, 12, s.col); }
      else s.done = true;
    }
  }
  shotEnd(s) {
    const p = this.p; this.zHint = s.z;
    if (s.fx === 'goo') { // a sticky net where it splats
      const R = 64 * p.area, ids = new Set(s.ids); s.n += this.meleeHit(s.x, s.y, R, s.dmg * 0.5, 0, { ids, quiet: true });
      this.near(s.x, s.y, R + 12, (e) => { if (!e.boss && !e.golden && Math.hypot(e.x - s.x, e.y - s.y) < R + e.r) e.frz = Math.max(e.frz || 0, this.time + 3); });
      this.ring(s.x, s.y, R, s.col); this.ring(s.x, s.y, R * 0.6, '#d8ffc8'); this.burst(s.x, s.y, 20, s.col, 120, 0.6); sfx.smash();
    } else if (s.fx === 'frost') {
      const R = 54 * p.area, ids = new Set(s.ids); s.n += this.meleeHit(s.x, s.y, R, s.dmg * 0.6, 60, { ids, quiet: true });
      this.near(s.x, s.y, R + 12, (e) => { if (!e.boss && !e.golden && Math.hypot(e.x - s.x, e.y - s.y) < R + e.r) e.frz = Math.max(e.frz || 0, this.time + 2); });
      this.ring(s.x, s.y, R, s.col); this.burst(s.x, s.y, 18, '#e8faff', 120, 0.6); sfx.smash();
    } else if (s.fx === 'gravity') { // implode
      const R = 76 * p.area, ids = new Set(); s.n += this.meleeHit(s.x, s.y, R, s.dmg * 3, 0, { ids, crit: true });
      this.ring(s.x, s.y, R, s.col); this.ring(s.x, s.y, R * 0.5, '#ffffff'); this.burst(s.x, s.y, 26, s.col, 160, 0.6); this.shake = Math.max(this.shake, 7); sfx.boom();
    }
    this.zHint = p.zs;
    if (s.n) this.skillReward(s.n, s.col, s.cd);
  }
  skillReward(n, col, cd) {
    const p = this.p, big = n >= 4, back = Math.min(0.5, 0.12 * n); // up to half the cooldown back
    this.stop(big ? 0.09 : 0.06); this.shake = Math.max(this.shake, big ? 8 : 5);
    this.text(p.x, p.y - 46, 0, big ? '#ffffff' : col, true, big ? `🎯 PERFECT SHOT ×${n}!` : `🎯 SKILL SHOT${n > 1 ? ' ×' + n : ''}!`);
    if (cd === 'spec') p.specCdT *= 1 - back; else if (cd === 'tree') p.treeCdT *= 1 - back;
    this.ult = Math.min(100, this.ult + 3 * n * p.ultGain); if (!this.rageOn) this.rage = Math.min(100, this.rage + 2 * n * p.rageGain);
    sfx.skill(); if (big) this.ring(p.x, p.y, 40, col);
  }
  // E: Burst, a shockwave around you on a short cooldown (always shorter than the dash)
  // Jump Slam (C, every hero): leap up to ~5 tiles, over cliffs and onto higher ground, and club everything
  // where you land. Landing right on a foe stomps it (double damage, frozen). Falling from higher up hits harder.
  // Walls stop the jump. You can't be touched in the air, so it also hops over the Golden demon.
  startJump() {
    const p = this.p, w = this.world, l = Math.hypot(input.mx, input.my);
    const a = this.castA ?? (l ? Math.atan2(input.my, input.mx) : this.mAim ?? p.aim), dist = 84;
    let tx = p.x, ty = p.y;
    for (let d = 4; d <= dist; d += 4) { const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; if (w.tileAt(x, y) === 2) break; tx = x; ty = y; }
    p.jump = { t: 0, T: 0.5, sx: p.x, sy: p.y, tx, ty, z0: p.zs, z1: w.zAt(tx, ty) };
    if (Math.abs(tx - p.x) > 1) p.face = tx > p.x ? 1 : -1;
    p.jumpCdT = p.jumpCd; p.inv = Math.max(p.inv, 0.55); sfx.whoosh();
    this.burst(p.x, p.y, 8, '#d8c8a0', 60, 0.35);
  }
  updateJump(dt) {
    const p = this.p, j = p.jump, w = this.world; j.t += dt;
    const k = Math.min(1, j.t / j.T), e = k * (2 - k) * 0.5 + k * 0.5; // a touch of hang time at the top
    p.x = lerp(j.sx, j.tx, e); p.y = lerp(j.sy, j.ty, e);
    p.zs = lerp(j.z0, j.z1, e); p.hop = Math.sin(Math.PI * k) * 34;
    if (Math.random() < 0.5) this.spark(p.x, p.y - p.hop, 1, '#ffffff', 10, 0.25, 2, true);
    if (k < 1) return;
    p.jump = null; p.hop = 0; p.ti = undefined; p.sx = undefined; // collide() re-seats us on the landing tile
    const i = w.idx(p.x, p.y);
    if (i >= 0) p.lv = w.st[i] ? (w.sk[i] ? w.hi[i] : w.lo[i]) : w.hgt[i];
    w.collide(p); p.zs = w.zAt(p.x, p.y, p.lv); this.zHint = p.zs;
    const drop = Math.max(0, j.z0 - j.z1) / LH, dmg = (70 + this.lvl * 12 + p.baseDmg * 10) * (1 + 0.4 * drop) * (p.lv > 0 ? 1.25 : 1), r = 64 * p.area;
    this.near(p.x, p.y, 20, (en) => { // stomp whoever we landed on
      if (en.boss || en.golden || Math.hypot(en.x - p.x, en.y - p.y) > en.r + 6) return;
      this.hurt(en, dmg, { kb: 60 }); en.frz = Math.max(en.frz || 0, this.time + 0.8); this.text(en.x, en.y - 18, 0, '#8aff6a', true, 'STOMP!');
    });
    smash(this, p.x, p.y, r, 'slam');
    this.aoe(p.x, p.y, r, dmg, 260);
    this.near(p.x, p.y, r * 1.5 + 12, (en) => { if (!en.boss && !en.golden && Math.hypot(en.x - p.x, en.y - p.y) < r * 1.5) en.frz = Math.max(en.frz || 0, this.time + 1.2); }); // the shockwave stuns a wider ring
    this.ring(p.x, p.y, r * 1.5, '#d8ffc8');
    if (this.golden && Math.hypot(this.golden.x - p.x, this.golden.y - p.y) < r) this.golden.stun = Math.max(this.golden.stun, 1);
    this.ring(p.x, p.y, r, '#8aff6a'); this.ring(p.x, p.y, r * 0.6, '#ffffff');
    this.burst(p.x, p.y, 18, '#c8b088', 120, 0.5);
    this.shake = 9 + drop * 2; this.stop(0.08); sfx.smash(); sfx.boom();
  }
  // E burst: a real hit on a real cooldown (it used to be a 1s tickle). Dash-cooldown cards shave it down to 2.5s.
  burstCdMax() { return Math.max(2.5, this.p.burstCd * this.p.dashCd / 1.6); }
  burstAttack() { // E: every hero's own flavour (CH.moves.burst): colours plus one small twist
    const p = this.p, B = (CH.moves && CH.moves.burst) || {}, fx = B.fx, c = B.c || ['#9af0ff', '#ffffff', '#5ac8ff'], r = 66 * p.area, dmg = 14 + this.lvl * 4 + p.baseDmg * 4;
    p.burstCdT = this.burstCdMax(); this.burstT = this.time + 0.4; this.run('burst');
    let n = 0;
    this.near(p.x, p.y, r + 12, (e) => {
      if (e.boss || Math.hypot(e.x - p.x, e.y - p.y) > r + e.r) return;
      this.hurt(e, dmg, { kb: fx === 'knock' ? 420 : 200, kbA: Math.atan2(e.y - p.y, e.x - p.x), canCrit: true, noText: Math.random() < 0.5 }); n++;
      if (!e.elite) e.stag = Math.max(e.stag || 0, this.time + 0.6);
      if (fx === 'daze' && !e.golden) e.frz = Math.max(e.frz || 0, this.time + 1.2);
      if (fx === 'hack' && !e.golden) e.hacked = Math.max(e.hacked || 0, this.time + 3);
    });
    if (fx === 'rage' && n && !this.rageOn) this.rage = Math.min(100, this.rage + Math.min(20, n * 3));
    if (fx === 'heal' && n) p.hp = Math.min(p.maxHp, p.hp + Math.min(10, n * 2));
    if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < r + 30) this.hurt(this.boss, dmg, { canCrit: true });
    if (this.golden && Math.hypot(this.golden.x - p.x, this.golden.y - p.y) < r) this.hurt(this.golden, 0, { kb: 160 });
    smash(this, p.x, p.y, r, 'burst');
    this.ring(p.x, p.y, r, c[0]); this.ring(p.x, p.y, r * 0.6, c[1]);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; this.spark(p.x, p.y - 6, 1, c[k % 3], 0, 0.35, 3, true, 0, Math.cos(a) * 160, Math.sin(a) * 110); }
    if (n) this.stop(0.04); this.shake = Math.max(this.shake, 4); sfx.smash();
  }
  // Rage power (L) by hero: rage | clap | hack | prayer | friends
  powerStart() {
    const p = this.p, k = this.power, P = CH.power;
    UI.banner(k === 'rage' ? 'RAAAAAGE!' : `${P.icon} ${P.name}!`, '', 1200, 'rage');
    if (k === 'rage') { this.ring(p.x, p.y, 90 * p.area, '#ff6a1a'); this.aoe(p.x, p.y, 90 * p.area, 30, 160); }
    else if (k === 'clap') { this.clap(120 * p.area, 30, 1.5); this.ring(p.x, p.y, 80 * p.area, '#ffffff'); this.wt.pw = 0.5; }
    else if (k === 'hack') {
      const pts = [];
      for (const e of this.enemies) { if (e.dead || e.boss || e.golden || Math.hypot(e.x - p.x, e.y - p.y) > 280) continue; e.frz = this.time + 3.5; e.hacked = this.time + p.rageDur; if (pts.length < 14) pts.push(e); }
      for (const e of pts) this.bolts.push({ pts: [[p.x, p.y - 20], [e.x, e.y - e.hy]], t: 0.3, c: '#5aff8a' });
      if (this.golden) this.golden.stun = 3;
    } else if (k === 'prayer') { p.inv = 2.5; this.ring(p.x, p.y, 100 * p.area, '#fff6c0'); this.wt.pw = 0.4; }
    else if (k === 'friends') { this.allies = [0, 1, 2, 3, 4].map((i) => ({ a: (i / 5) * TAU, cd: 0 })); this.burst(p.x, p.y - 10, 20, '#ff9ad0', 120, 0.6); }
  }
  powerTick(dt) {
    const p = this.p, k = this.power;
    this.wt.pw = (this.wt.pw || 0) - dt;
    if (k === 'clap' && this.wt.pw <= 0) { this.wt.pw = 0.5; this.clap(70 * p.area, 14 + this.lvl, 0.8); p.punch = p.punchT0 = 0.08; p.fin = true; }
    else if (k === 'hack' && Math.random() < 0.4) this.spark(p.x + rand(-8, 8), p.y - 22, 1, '#5aff8a', 30, 0.4, 2, true, -60);
    else if (k === 'prayer') {
      this.heal(p.maxHp * 0.07 * dt, true);
      if (this.wt.pw <= 0) { this.wt.pw = 0.5; const R2 = 80 * p.area; this.aoe(p.x, p.y, R2, 12 + this.lvl, 60); this.ring(p.x, p.y, R2, '#fff6c0'); }
      if (Math.random() < 0.5) this.spark(p.x + rand(-10, 10), p.y - 36, 1, '#fff6c0', 20, 0.6, 2, true, -40);
    } else if (k === 'friends') for (const al of this.allies) {
      al.cd -= dt; if (al.cd > 0) continue; al.cd = 0.3;
      const a = this.time * 1.8 + al.a, x = p.x + Math.cos(a) * 46, y = p.y + Math.sin(a) * 30;
      let best = null, bd = 60 * 60;
      this.near(x, y, 60, (e) => { const d2 = (e.x - x) ** 2 + (e.y - y) ** 2; if (d2 < bd) { bd = d2; best = e; } });
      if (best) { this.hurt(best, p.baseDmg * 2.5, { kb: 60, canCrit: true, noText: Math.random() < 0.5 }); this.spark(best.x, best.y - best.hy, 3, '#ff9ad0', 60, 0.3, 2, true); }
    }
  }
  // Tree skill: the run's leading tree (most picks; ties go to the starting tree) once it has SKILL_AT picks.
  updateTreeSkill(silent) {
    let best = null, bn = 0;
    for (const t of heroTrees()) { const n = treeCount(this, t) + (t === this.tree ? 0.5 : 0); if (TREE_SKILLS[t] && n > bn) { bn = n; best = t; } }
    const k = bn >= SKILL_AT ? best : null;
    if (k === this.tskill) return;
    this.tskill = k; UI.setTreeSkill(k ? TREE_SKILLS[k] : null, k ? treeInfo(k) : null);
    if (k && !silent) { const S = TREE_SKILLS[k]; sfx.relic(); UI.banner(`${S.icon} NEW SKILL: ${S.name.toUpperCase()}`, `${S.desc} (${isTouch ? 'tree button' : 'O'})`, 2600, 'inf'); }
  }
  treeSkill() {
    const p = this.p, k = this.tskill, S = TREE_SKILLS[k], col = treeInfo(k).color, pw = 1 + 0.15 * Math.max(0, treeCount(this, k) - SKILL_AT);
    const a = S.aim ? this.shotAngle() : this.aimAngle(), ca = Math.cos(a), sa = Math.sin(a), D = p.baseDmg * pw;
    p.treeCdT = S.cd * p.treeMul; if (S.aim) p.aim = a; this.skT = this.time + 0.8;
    this.text(p.x, p.y - 34, 0, col, true, S.icon + ' ' + S.name);
    const sk = S.kind;
    if (sk === 'volley') { for (let i = 0; i < 18; i++) this.bullet(p.x, p.y - 11, a + (i - 8.5) * 0.04, 2.2 * pw, p.zs, false, { pierce: p.pierce + 5 }); p.muzzle = 0.2; this.shake = 5; sfx.boom(); }
    else if (sk === 'ricochet') { for (let i = 0; i < 7; i++) this.bullet(p.x, p.y - 11, a + (i - 3) * 0.15, 2.6 * pw, p.zs, false, { bounce: 5 }); p.muzzle = 0.15; sfx.boom(); }
    else if (sk === 'quake') { const R = 80 * p.area; this.meleeHit(p.x, p.y, R, D * 8, 220); this.clap(R, 0, 1.5, true); this.ring(p.x, p.y, R, col); this.ring(p.x, p.y, R * 0.6, '#fff'); this.burst(p.x, p.y, 22, '#c9a07a', 140, 0.6); p.swing = 0.25; this.shake = 7; sfx.boom(); }
    else if (sk === 'flame') {
      const R = 110 * p.area, ids = new Set();
      this.meleeHit(p.x, p.y, R, D * 8, 90, { cone: 0.55, a, ids, quiet: true });
      for (const e of ids) if (!e.dead) { e.burnT = 3; e.burnDps = Math.max(e.burnDps || 0, (6 + p.burn) * pw); }
      if (ids.size) this.skillReward(ids.size, col, 'tree');
      for (let i = 0; i < 26; i++) { const aa = a + rand(-0.5, 0.5), v = rand(140, 320); this.spark(p.x + ca * 8, p.y - 10 + sa * 8, 1, pick(['#ffcf4a', '#ff7a1a', '#ff3a1a', col]), 0, 0.45, 3, true, -40, Math.cos(aa) * v, Math.sin(aa) * v); }
      this.shake = 3; sfx.boom();
    } else if (sk === 'snipe') { this.skillShot({ a, sp: 760, range: 360, r: 12, dmg: D * 18, col, fx: 'lance', cd: 'tree' }); sfx.boom(); }
    else if (sk === 'smite') {
      const tg = this.castA == null && this.target && !this.target.dead ? this.target : null, d = tg ? 0 : 110;
      const x = tg ? tg.x : p.x + ca * d, y = tg ? tg.y : p.y + sa * d, R = 42 * p.area;
      const n = this.meleeHit(x, y, R, D * 15, 80, { crit: true }); if (n) this.skillReward(n, col, 'tree');
      for (let i = 0; i < 3; i++) { const bx = x + rand(-R, R) * 0.6, by = y + rand(-R, R) * 0.4; this.bolts.push({ pts: [[bx + rand(-10, 10), by - 130], [bx + rand(-8, 8), by - 70], [bx + rand(-6, 6), by - 30], [bx, by]], t: 0.2, c: col }); }
      this.ring(x, y, R, col); this.burst(x, y, 14, col, 120, 0.5); this.shake = 5; sfx.smash();
    } else if (sk === 'wave') {
      const ids = new Set(); for (let i = 1; i <= 8; i++) { const x = p.x + ca * i * 16, y = p.y + sa * i * 16; this.meleeHit(x, y, 18 + i * 3, D * 8, 260, { ids, quiet: true }); if (i % 2 === 0) this.ring(x, y, 14 + i * 3, col); }
      if (ids.size) this.skillReward(ids.size, col, 'tree');
      this.burst(p.x + ca * 60, p.y + sa * 60, 20, '#bfe8ff', 160, 0.5); this.shake = 4; sfx.smash();
    } else if (sk === 'fort') { p.inv = Math.max(p.inv, 1.6); this.heal(p.maxHp * 0.15 * pw); this.aoe(p.x, p.y, 70 * p.area, D * 6 + this.lvl * 2, 240); this.ring(p.x, p.y, 70 * p.area, col); sfx.smash(); }
    else if (sk === 'heal') { this.heal(p.maxHp * 0.3 * pw); p.inv = Math.max(p.inv, 0.8); this.ring(p.x, p.y, 60, col); for (let i = 0; i < 16; i++) this.spark(p.x + rand(-14, 14), p.y - rand(0, 30), 1, pick([col, '#ffffff']), 20, 0.7, 2, true, -60); sfx.relic(); }
    else if (sk === 'helpers') { this.clap(110 * p.area, D * 7, 2.2); this.heal(p.maxHp * 0.12 * pw); this.ring(p.x, p.y, 110 * p.area, col); }
  }
  // F: weapon special
  special(roll) {
    const p = this.p, W = WEAPONS[this.weapon], a = this.aimAngle(), ca = Math.cos(a), sa = Math.sin(a);
    if (!roll) { p.specCdT = W.spec.cd * p.specMul; this.skT = this.time + 0.8; this.text(p.x, p.y - 34, 0, '#ffe07a', true, W.spec.icon + ' ' + W.spec.name); }
    const sk = roll || W.spec.kind;
    if (HSPEC[sk]) return HSPEC[sk](this, a, W); // event weapons (holidayfx.js)
    if (sk === 'gamble') { // Lucky Dice: roll for a random skill
      const r = pick([['turret', '🤖 Turret'], ['vortex', '🌪️ Tornado'], ['decoy', '🦆 Decoy'], ['nova', '✨ Nova'], ['stun', '💫 Stun'], ['grenade', '💣 Grenades']]);
      this.text(p.x, p.y - 46, 0, '#ffffff', true, '🎲 ' + r[1]); sfx.card(); return this.special(r[0]);
    }
    if (sk === 'decoy') { this.gad.push({ k: 'decoy', x: p.x, y: p.y, t: 4, col: '#ffe14a' }); sfx.quack(); return; }
    if (sk === 'turret') { this.gad.push({ k: 'turret', x: p.x, y: p.y, t: 6, ft: 0, col: '#9ad0ff' }); sfx.dash(); return; }
    if (sk === 'vortex') { this.gad.push({ k: 'vortex', x: p.x + ca * 80, y: p.y + sa * 80, t: 1.3, col: W.color }); sfx.dash(); return; }
    if (sk === 'shot') { const S = W.spec; this.skillShot({ a: this.shotAngle(), sp: S.sp, range: S.range, r: S.r, dmg: p.baseDmg * S.dmg, col: W.color, fx: S.fx, bounce: S.bounce || 0, cd: 'spec' }); }
    else if (sk === 'noscope') { for (let r = 0; r < 2; r++) for (let k = 0; k < 20; k++) this.bullet(p.x, p.y - 11, (k / 20) * TAU + r * 0.15, 1.6, p.zs, true); p.spin = 0.4; this.shake = 4; sfx.boom(); }
    else if (sk === 'trick') { for (let k = 0; k < 6; k++) this.bullet(p.x, p.y - 11, a + (k - 2.5) * 0.2, 2.2, p.zs, false, { bounce: 4 }); p.muzzle = 0.15; sfx.boom(); }
    else if (sk === 'nova') { for (let k = 0; k < 52; k++) this.bullet(p.x, p.y - 11, (k / 52) * TAU, 1.3, p.zs, false, { look: W.bullet && W.bullet.look, pierce: p.pierce + 3 }); this.shake = 4; sfx.boom(); }
    else if (sk === 'beam') {
      const ids = new Set(), L2 = 300; for (let k = 1; k <= 15; k++) this.meleeHit(p.x + ca * k * 20, p.y + sa * k * 20, 16, p.baseDmg * 14, 90, { ids, crit: true });
      this.bolts.push({ pts: [[p.x + ca * 10, p.y - 11 + sa * 10], [p.x + ca * L2, p.y - 11 + sa * L2]], t: 0.3, c: (W.bullet && W.bullet.col) || '#9aff9a' }); p.aim = a; p.muzzle = 0.2; this.shake = 6; sfx.boom();
    } else if (sk === 'grenade') { const ts = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 220); for (let k = 0; k < 3; k++) { const e = ts[(Math.random() * ts.length) | 0]; const tx = e ? e.x : p.x + ca * 90, ty = e ? e.y : p.y + sa * 90; this.nades.push({ sx: p.x, sy: p.y - 14, tx: tx + rand(-10, 10), ty: ty + rand(-10, 10), t: 0, dur: 0.55, dmg: p.baseDmg * 9 }); } sfx.dash(); }
    else if (sk === 'stun') { this.clap(140 * p.area, p.baseDmg * 6, 2.5); if (W.spec.shout) this.text(p.x, p.y - 44, 0, '#fff', true, W.spec.shout); }
    else if (sk === 'spin') { const R2 = 56 * p.area; this.meleeHit(p.x, p.y, R2, p.baseDmg * 7, 170, { crit: true }); this.ring(p.x, p.y, R2, this.bladeCol()); p.spin = 0.35; this.shake = 4; sfx.smash(); }
    else if (sk === 'stomp') { // Dacius's Tantrum Stomp: a rage-red shockwave that knocks back, dazes, and tops up rage
      const R2 = 92 * p.area; this.clap(R2, p.baseDmg * 5, 0.9, true); this.ring(p.x, p.y, R2, '#ff5a2a'); this.ring(p.x, p.y, R2 * 0.6, '#ffcf4a');
      this.near(p.x, p.y, R2, (e) => { if (e.boss) return; const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; if (d < R2 + e.r) { e.kx += (e.x - p.x) / d * 240; e.ky += (e.y - p.y) / d * 240; } });
      if (!this.rageOn) this.rage = Math.min(100, this.rage + 15);
      this.burst(p.x, p.y, 16, '#ff8a3a', 140, 0.5); this.shake = 7; sfx.smash();
    } else if (sk === 'uppercut') {
      const ids = new Set();
      p.mv = { vx: ca * 330, vy: sa * 330, t: 0.2, tick: () => { this.meleeHit(p.x, p.y, 14, p.baseDmg * 3, 120, { ids, quiet: true }); this.spark(p.x - ca * 8, p.y - 8, 2, '#ff8a3a', 30, 0.3, 3, true); },
        end: () => { const R = 46 * p.area; this.meleeHit(p.x + ca * 10, p.y + sa * 10, R, p.baseDmg * 9, 240); this.ring(p.x + ca * 10, p.y + sa * 10, R, '#ff6a3a'); this.burst(p.x, p.y - 10, 18, '#ffcf4a', 130, 0.5); this.shake = 6; sfx.smash(); } };
      sfx.dash();
    } else {
      const tg = this.target, dist = tg && !tg.dead ? clamp(Math.hypot(tg.x - p.x, tg.y - p.y), 30, 115) : 85, T = 0.45;
      p.mv = { vx: (ca * dist) / T, vy: (sa * dist) / T, t: T, T, hop: true,
        end: () => { const R = 72 * p.area; this.meleeHit(p.x, p.y, R, p.baseDmg * 11, 280); this.ring(p.x, p.y, R, '#c08aff'); this.ring(p.x, p.y, R * 0.6, '#ffffff'); this.burst(p.x, p.y, 26, '#c9a07a', 150, 0.6); this.shake = 9; sfx.boom(); } };
      sfx.dash();
    }
  }
  // R: weapon ultimate (charged by kills)
  ultimate() {
    const p = this.p, U = this.ultDef;
    this.ult = 0; this.ults++; sfx.rage(); this.shake = 8;
    smash(this, p.x, p.y, 140, 'ult');
    UI.banner(`${U.icon} ${U.name.toUpperCase()}!`, '', 1400, 'rage');
    const uk = U.kind;
    this.ultFx = uk === 'rain' ? { k: 'ducks', t: 2.4, acc: 0, spr: U.drop || 'bomb' } : uk === 'fury' ? { k: 'fury', t: 3, acc: 0 } : uk === 'quake' ? { k: 'quake', t: 1.9, acc: 0, n: 0 }
      : uk === 'missiles' ? { k: 'missiles', t: 2.6, acc: 0 } : uk === 'dance' ? { k: 'dance', t: 3, acc: 0 } : uk === 'stall' ? { k: 'stall', t: 3.5, acc: 0 } : uk === 'bounce' ? { k: 'bounce', t: 1.3, acc: 0, n: 0 } : uk === 'storm' ? { k: 'storm', t: 4, acc: 0 } : uk === 'sweep' ? { k: 'sweep', t: 3, acc: 0, a: p.aim } : HULT[uk] ? { k: uk, t: HULT[uk].t, acc: 0 } : { k: 'freeze', t: 4, acc: 0 };
    if (HULT[uk] && HULT[uk].start) HULT[uk].start(this);
    if (uk === 'freeze') { for (const e of this.enemies) if (!e.boss && !e.dead) e.frz = this.time + 4; if (this.golden) this.golden.stun = 3; this.heal(p.maxHp * 0.3, true); this.ring(p.x, p.y, 200, '#bfefff'); }
    this.ring(p.x, p.y, 70, '#ffe07a');
  }
  updateUlt(dt) {
    const p = this.p, f = this.ultFx;
    for (let i = this.walkers.length - 1; i >= 0; i--) { const w = this.walkers[i]; w.x += w.vx * dt; w.y += w.vy * dt; w.t -= dt; if (w.t <= 0) this.walkers.splice(i, 1); }
    p.spin = Math.max(0, p.spin - dt);
    if (f) {
      f.t -= dt; f.acc -= dt;
      if (HULT[f.k]) { if (HULT[f.k].tick) HULT[f.k].tick(this, f, dt); }
      else if (f.k === 'ducks' && f.acc <= 0) {
        f.acc = 0.07;
        let e = null; for (let k = 0; k < 6 && !e; k++) { const c = pick(this.enemies); if (c && !c.dead && Math.hypot(c.x - p.x, c.y - p.y) < 280) e = c; }
        this.duckBombs.push({ x: e ? e.x + rand(-6, 6) : p.x + rand(-170, 170), y: e ? e.y + rand(-6, 6) : p.y + rand(-110, 110), t: 0.5, spr: f.spr });
        if (Math.random() < 0.3) sfx.quack();
      } else if (f.k === 'fury' && f.acc <= 0) {
        f.acc = 0.05;
        const tg = []; this.near(p.x, p.y, 90, (e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 90) tg.push(e); });
        if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 110) tg.push(this.boss);
        tg.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        for (const e of tg.slice(0, 3)) { this.hurt(e, p.baseDmg * 3, { canCrit: true, kb: 60, noText: Math.random() < 0.7 }); this.spark(e.x + rand(-5, 5), e.y - e.hy, 3, pick(['#ffe07a', '#ff6a3a', '#fff']), 70, 0.2, 3, true); }
        p.punch = p.punchT0 = 0.05; p.fin = false; p.punchSide = -p.punchSide; if (tg.length) sfx.hit();
        if (tg[0]) p.aim = Math.atan2(tg[0].y - p.y, tg[0].x - p.x);
      } else if (f.k === 'missiles' && f.acc <= 0) {
        f.acc = 0.08; const e = pick(this.enemies.filter((x) => !x.dead)) || this.boss;
        if (e) { const a = -Math.PI / 2 + rand(-1, 1); this.rockets.push({ x: p.x, y: p.y - 22, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, t: e, life: 2.5, dmg: p.baseDmg * 7 }); }
      } else if (f.k === 'dance' && f.acc <= 0) {
        f.acc = 0.14; const R2 = 62 * p.area; this.meleeHit(p.x, p.y, R2, p.baseDmg * 3, 90, { quiet: true }); this.clap(R2, 0, 0.5, true);
        for (let k = 0; k < 4; k++) this.spark(p.x + rand(-R2, R2), p.y + rand(-R2, R2) * 0.6, 1, pick(['#ff5aff', '#5affff', '#ffff5a', '#5aff5a']), 30, 0.4, 3, true, -30);
        p.spin = 0.15; p.aim += 1.3; if (Math.random() < 0.4) this.note(p.x + rand(-20, 20), p.y - 30);
      } else if (f.k === 'stall' && f.acc <= 0) { f.acc = 0.2; this.spark(p.x, p.y - 30, 2, '#ffe07a', 30, 0.4, 2, true, -60); }
      else if (f.k === 'freeze' && f.acc <= 0) { f.acc = 0.1; const a = rand(TAU), r = rand(20, 160); this.spark(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.6, 1, '#dff6ff', 20, 0.8, 2, true, 20); }
      else if (f.k === 'storm' && f.acc <= 0) { // lightning strikes the nearest foes, three at a time
        f.acc = 0.18; const tg = [];
        this.near(p.x, p.y, 200, (e) => { if (!e.golden && Math.hypot(e.x - p.x, e.y - p.y) < 200) tg.push(e); });
        if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 220) tg.push(this.boss);
        for (let k = 0; k < 3 && tg.length; k++) {
          const e = tg.splice((Math.random() * tg.length) | 0, 1)[0], ty = e.y - e.hy;
          this.bolts.push({ pts: [[e.x + rand(-10, 10), ty - 120], [e.x + rand(-8, 8), ty - 60], [e.x + rand(-6, 6), ty - 25], [e.x, ty]], t: 0.15, c: '#bff4ff' });
          this.hurt(e, p.baseDmg * 6, { canCrit: true, kb: 50, color: '#9af0ff', noText: Math.random() < 0.5 }); this.zap(e, p.baseDmg * 2, 1);
          this.burst(e.x, e.y - 4, 6, '#9af0ff', 80, 0.35);
        }
        if (Math.random() < 0.5) sfx.smash(); this.shake = Math.max(this.shake, 2);
      }
      else if (f.k === 'sweep' && f.acc <= 0) { // a giant laser turning a full circle and a half
        f.acc = 0.05; f.a += 0.16; p.aim = f.a; const ca = Math.cos(f.a), sa = Math.sin(f.a), ids = new Set(), L2 = 230, c = this.wpn.color;
        for (let k = 1; k <= 13; k++) this.meleeHit(p.x + ca * k * 18, p.y + sa * k * 18, 14, p.baseDmg * 2.2, 40, { ids, quiet: true });
        for (const e of ids) if (!e.dead) { e.burnT = 2; e.burnDps = Math.max(e.burnDps || 0, p.baseDmg); }
        this.bolts.push({ pts: [[p.x + ca * 10, p.y - 11 + sa * 10], [p.x + ca * L2, p.y - 11 + sa * L2]], t: 0.07, c, w: 6 });
        this.spark(p.x + ca * rand(20, L2), p.y - 11 + sa * rand(20, L2), 1, pick([c, '#ffffff', '#ffcf4a']), 40, 0.3, 2, true);
        p.muzzle = 0.06; this.shake = Math.max(this.shake, 2);
      }
      else if (f.k === 'bounce' && f.acc <= 0 && f.n < 3) { f.acc = 0.4; f.n++; for (let k = 0; k < 14; k++) this.bullet(p.x, p.y - 11, (k / 14) * TAU + f.n * 0.2, 1.6, p.zs, false, { look: 'ball', bounce: 6 }); sfx.boom(); }
      else if (f.k === 'quake' && f.acc <= 0 && f.n < 6) {
        f.acc = 0.3; const R = (60 + f.n * 32) * p.area; f.n++;
        this.meleeHit(p.x, p.y, R, p.baseDmg * 5, 220); this.ring(p.x, p.y, R, f.n % 2 ? '#c08aff' : '#ffd7a0'); this.burst(p.x, p.y, 12, '#c9a07a', 120, 0.5);
        this.shake = 7; p.swing = 0.25; sfx.boom();
      }
      if (f.t <= 0) this.ultFx = null;
    }
    for (let i = this.duckBombs.length - 1; i >= 0; i--) {
      const d = this.duckBombs[i]; d.t -= dt;
      if (d.t > 0) continue;
      const R = 34 * p.area; this.meleeHit(d.x, d.y, R, p.baseDmg * 8, 120); this.ring(d.x, d.y, R, '#ffe14a'); this.burst(d.x, d.y - 4, 10, '#ffcc2a', 100, 0.5);
      if (i % 3 === 0) sfx.boom();
      this.duckBombs.splice(i, 1);
    }
  }
  dropIng(x, y, boost = 0) { this.pickups.push({ k: 'ing', id: rollIngredient(this, boost), x: x + rand(-5, 5), y: y + rand(-5, 5), v: 1, mag: false, t: 0 }); }
  gainIng(id) {
    const g = INGREDIENTS[id];
    save.pantry[id] = (save.pantry[id] || 0) + 1; this.ings[id] = (this.ings[id] || 0) + 1; persist();
    sfx.relic(); UI.toast(`${g.icon} ${g.name} ×${save.pantry[id]}`);
    this.text(this.p.x, this.p.y - 30, 0, RARITY[g.rar].color, true, '+' + g.icon);
  }
  volley() {
    const p = this.p, pel = this.wpn.pellets || 1, n = p.projectiles * pel, gx = p.x + Math.cos(p.aim) * 15, gy = p.y - 11 + Math.sin(p.aim) * 15;
    for (let k = 0; k < n; k++) {
      const a = p.aim + (k - (n - 1) / 2) * (pel > 1 ? 0.09 : 0.11) + rand(-p.spread, p.spread);
      p.shots++;
      this.bullet(gx, gy, a, 1, p.zs, this.bonus('lead', 3) && p.shots % 6 === 0);
    }
    p.volleys++; p.muzzle = 0.05; sfx.shoot();
    if (p.psalm && p.volleys % 20 === 0) for (let k = 0; k < 16; k++) this.bullet(p.x, p.y - 11, (k / 16) * TAU, 1.5, p.zs);
  }
  bullet(x, y, a, mul = 1, z = 0, crit = false, o = {}) {
    if (this.bullets.length > 400) return;
    const p = this.p, B = this.wpn.bullet || {};
    const look = o.look || B.look, sp = (!o.look && B.sp) || (look === 'book' || look === 'ball' || look === 'spark' ? 250 : look === 'card' ? 300 : 340);
    const life = p.range * (p.lv > 0 ? 1.2 : 1) / (sp * 0.88);
    this.bullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: p.baseDmg * mul, pierce: o.pierce ?? (B.rang ? 99 : p.pierce), life, life0: life, hits: null, z, crit,
      look, col: o.look ? null : B.col, bw: B.w, arrow: B.arrow && !o.look, home: B.home, bounce: (o.bounce ?? (B.bounce || 0)) + p.bounce, sk: this.skT > this.time,
      boom: B.boom, rang: B.rang, slow: B.slow, dice: B.dice, rt: 0 });
  }
  // gadgets from the newer specials: a decoy demons chase, a little turret, a tornado that pulls foes in
  updateGadgets(dt) {
    const p = this.p, G = this.gad;
    for (let i = G.length - 1; i >= 0; i--) {
      const g = G[i]; g.t -= dt; const H = HGAD[g.k];
      if (H) { if (H.tick) H.tick(this, g, dt); if (g.t <= 0) { G.splice(i, 1); if (H.end) H.end(this, g); } continue; }
      if (g.k === 'turret') {
        g.ft -= dt;
        if (g.ft <= 0) {
          g.ft = 0.28; let best = null, bd = 230 * 230;
          this.near(g.x, g.y, 230, (e) => { if (e.dead || e.golden) return; const d2 = (e.x - g.x) ** 2 + (e.y - g.y) ** 2; if (d2 < bd) { bd = d2; best = e; } });
          if (best) this.bullet(g.x, g.y - 14, Math.atan2(best.y - best.hy - (g.y - 14), best.x - g.x), 0.8, p.zs, false, { look: 'spark' });
        }
      } else if (g.k === 'vortex') {
        this.near(g.x, g.y, 120, (e) => { if (e.boss || e.golden || e.dead) return; const dx = g.x - e.x, dy = g.y - e.y, d = Math.hypot(dx, dy); if (d < 120 && d > 6) { e.kx += (dx / d) * 700 * dt; e.ky += (dy / d) * 700 * dt; } });
        if (Math.random() < 0.6) this.spark(g.x + rand(-40, 40), g.y + rand(-30, 30), 1, g.col, 0, 0.4, 2, true);
      }
      if (g.t > 0) continue;
      if (g.k !== 'turret') { // the decoy pops, the tornado blows apart
        const R = (g.k === 'vortex' ? 70 : 64) * p.area;
        this.meleeHit(g.x, g.y, R, p.baseDmg * (g.k === 'vortex' ? 9 : 8), 220, { crit: true });
        this.ring(g.x, g.y, R, g.col); this.burst(g.x, g.y - 8, 18, g.col, 140, 0.5); this.shake = Math.max(this.shake, 4); sfx.boom();
      }
      G.splice(i, 1);
    }
  }
  updateBullets(dt) {
    const p = this.p, W = this.world, boss = this.boss;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const tg = b.home && this.target;
      if (tg && !tg.dead) { // magic: turn toward what you are aiming at
        const want = Math.atan2(tg.y - (tg.hy || 0) - b.y, tg.x - b.x), a = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy), na = a + clamp(angDiff(want, a), -5 * dt, 5 * dt);
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      }
      if (b.rang) { // boomerang: halfway out it turns round, can hit everything again, and flies home
        b.rt += dt;
        if (!b.back && b.life < b.life0 * 0.5) { b.back = true; b.hits = null; }
        if (b.back) { const dx = p.x - b.x, dy = p.y - 11 - b.y, d = Math.hypot(dx, dy) || 1, sp = Math.hypot(b.vx, b.vy); b.vx = dx / d * sp; b.vy = dy / d * sp; b.life = d < 14 || b.rt > 3 ? 0 : Math.max(b.life, 0.1); }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      b.z += (W.hAt(b.x, b.y + 11) * LH - b.z) * Math.min(1, dt * 5);
      let dead = b.life <= 0;
      if (!dead && W.tileAt(b.x, b.y + 11) === 2) { dead = true; this.spark(b.x, b.y, 2, '#ffd25a', 40, 0.2, 1, true); }
      if (!dead) {
        const hitFn = (e) => {
          if (b.hits && b.hits.includes(e.id)) return;
          const dx = e.x - b.x, dy = e.y - e.hy - b.y;
          if (dx * dx + dy * dy > (e.r + 3) ** 2) return;
          let dm = b.dmg, fc = b.crit, six = false;
          if (b.dice) { const r = 1 + ((Math.random() * 6) | 0); dm *= r / 3.5; six = r === 6; if (six) { fc = true; this.text(e.x, e.y - e.hy - 14, 0, '#ffe07a', true, this.wpn.holiday === 'irish' ? '🍀 LUCKY!' : '🎲 6!'); } }
          this._bulletKill = true;
          this.hurt(e, dm, { canCrit: true, forceCrit: fc, kb: 25 * p.kbMul, kbA: Math.atan2(b.vy, b.vx) });
          this._bulletKill = false;
          if (b.slow && !e.boss) e.slowE = this.time + 1.2;
          if (b.boom || six) { const R = (b.boom || 26) * p.area; this.meleeHit(b.x, b.y + 11, R, dm * 0.7, 90, { quiet: true, ids: new Set([e]) }); this.ring(b.x, b.y + 11, R, b.boom ? '#ffe14a' : '#ffffff'); if (b.boom) { this.burst(b.x, b.y, 6, '#ffe14a', 80, 0.35); dead = true; return true; } }
          if (this.wpn.zap && Math.random() < 0.35) this.zap(e, b.dmg * 0.6);
          if (p.burn) { e.burnT = 2; e.burnDps = Math.max(e.burnDps, p.burn); }
          sfx.hit();
          if (b.bounce > 0) { // ricochet to the nearest enemy this bullet hasn't hit
            (b.hits || (b.hits = [])).push(e.id);
            let nx = null, nd = 120 * 120;
            this.near(e.x, e.y, 120, (o) => { if (o === e || o.dead || o.golden || b.hits.includes(o.id)) return; const d2 = (o.x - e.x) ** 2 + (o.y - e.y) ** 2; if (d2 < nd) { nd = d2; nx = o; } });
            if (nx) { b.bounce--; const a = Math.atan2(nx.y - nx.hy - b.y, nx.x - b.x), sp = Math.hypot(b.vx, b.vy); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.life = Math.max(b.life, 0.6); return true; }
          }
          if (b.pierce-- <= 0) { dead = true; return true; }
          (b.hits || (b.hits = [])).push(e.id);
        };
        this.near(b.x, b.y + 12, 26, hitFn);
        if (!dead && boss && !boss.dead) hitFn(boss);
      }
      if (dead) { this.bullets[i] = this.bullets[this.bullets.length - 1]; this.bullets.pop(); }
    }
  }
  updateEBullets(dt) {
    const p = this.p;
    for (let i = this.ebullets.length - 1; i >= 0; i--) {
      const b = this.ebullets[i]; if (!b) continue; // a respawn (Lane Siege) can empty the list mid-loop
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      b.z += (p.zs - b.z) * Math.min(1, dt * 3);
      if (Math.random() < 0.3) { this.zHint = b.z; this.spark(b.x, b.y, 1, '#ff7a1a', 10, 0.3, 2, true); this.zHint = null; }
      const hit = b.life > 0.15 && Math.hypot(p.x - b.x, p.y - 10 - b.y) < b.r + 5;
      if (hit) { this.damagePlayer(b.dmg); if (this.ebullets[i] !== b) continue; } // a respawn (Lane Siege) clears the list
      const wall = this.world.arena && this.world.g[this.world.idx(b.x, b.y)] === 2; // in walled rings, shots burst on walls and pillars
      if (wall && Math.random() < 0.5) this.spark(b.x, b.y, 2, '#ffb05a', 30, 0.25, 2, true);
      if (hit || wall || b.life <= 0) { this.ebullets[i] = this.ebullets[this.ebullets.length - 1]; this.ebullets.pop(); }
    }
  }
  updatePickups(dt) {
    const p = this.p;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i]; k.t += dt;
      const dx = p.x - k.x, dy = p.y - 6 - k.y, d = Math.hypot(dx, dy);
      if (k.run) { // stampede ducks run away
        k.life -= dt;
        if (k.life <= 0) { this.burst(k.x, k.y - 4, 6, '#ffe07a', 40, 0.4); this.pickups[i] = this.pickups[this.pickups.length - 1]; this.pickups.pop(); continue; }
        if (!k.mag && d < 130) { k.x -= dx / d * 70 * dt; k.y -= dy / d * 70 * dt; this.world.collide(k); }
      }
      const range = k.k === 'duck' || k.k === 'ing' ? p.pickup * 1.6 : k.k === 'chest' ? 14 : p.pickup;
      if (d < range) k.mag = true;
      let got = d < 9;
      if (k.mag && !got) {
        // speed ramps from when the magnet grabbed it (not from when it dropped), and a step never overshoots the hero,
        // so loot that sat in a room for minutes flies in smoothly instead of jittering across the screen
        k.mt = (k.mt || 0) + dt;
        const st = (150 + k.mt * 260) * dt;
        if (st >= d - 8) got = true; else { k.x += (dx / d) * st; k.y += (dy / d) * st; }
      }
      if (got) { this.collect(k); this.pickups[i] = this.pickups[this.pickups.length - 1]; this.pickups.pop(); }
    }
  }
  collect(k, quiet) {
    const p = this.p;
    if (this.hk.grab) this.run('grab', k);
    if (k.k === 'xp') { this.addXp(k.v * p.xpMul * this.mod.xpMul); this.nXp--; }
    else if (k.k === 'scale') { this.scales++; if (!quiet) sfx.relic(); this.text(k.x, k.y - 8, 0, '#7affd8', true, '+1 🐲'); }
    else if (k.k === 'duck') { if (k.run && this.ev && this.ev.type === 'stampede') this.ev.caught++; this.ducksRun++; this.levelDucks++; if (!quiet) { sfx.quack(); UI.toast(`🐤 +1 (${this.ducksRun})`); } this.burst(k.x, k.y, 10, '#ffcc2a', 70, 0.5); }
    else if (k.k === 'heart') { if (this.mod.noHeart) return; const h0 = p.hp; this.heal(k.v); if (p.hp - h0 >= 1) UI.healPop(Math.round(p.hp - h0)); sfx.heart(); }
    else if (k.k === 'chest') { this.pendingChest++; sfx.level(); if (Math.random() < 0.5) this.gainIng(rollIngredient(this, 2)); }
    else if (k.k === 'ing') this.gainIng(k.id);
  }

  // ───────── fx ─────────
  spark(x, y, n, color, spd, life, size, add, grav = 0, vx0, vy0) {
    const z = this.zHint ?? (this.world ? this.world.hAt(x, y + 10) * LH : 0);
    for (let i = 0; i < n; i++) {
      const P = this.particles[this.pi]; this.pi = (this.pi + 1) % PCAP;
      const a = rand(TAU), s = rand(spd * 0.3, spd);
      P.x = x; P.y = y; P.vx = vx0 !== undefined ? vx0 : Math.cos(a) * s; P.vy = vy0 !== undefined ? vy0 : Math.sin(a) * s;
      P.life = P.max = life; P.size = size; P.color = color; P.add = add; P.grav = grav; P.z = z;
    }
  }
  burst(x, y, n, color, spd, life) { this.spark(x, y, n, color, spd, life, 3, true, 60); }
  ring(x, y, r, c) { const z = this.zHint ?? this.world.hAt(x, y) * LH; this.rings.push({ x, y, r, c, t: 0, z }); Lt.boom(this, x, y, r, c, z); }
  // The objective compass: a ring round the hero with a fat arrow and the distance, so you never hunt the screen edges.
  // Close by, it lets go of the hero and bounces over the target instead.
  drawCompass(ctx, tx, ty, icon, t, marked) { // marked: the target wears its own tag, so no arrow over it up close
    const p = this.p, py = p.y - p.zs - 10, ty2 = ty - this.world.hAt(tx, ty) * LH, d = Math.hypot(tx - p.x, ty2 - py), col = '#ff7aff', pul = Math.sin(t * 6);
    ctx.textAlign = 'center';
    if (d < 96) {
      if (marked) return;
      const y = ty2 - 40 + pul * 3;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(tx - 10, y - 2); ctx.lineTo(tx + 10, y - 2); ctx.lineTo(tx, y + 11); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(tx - 7, y); ctx.lineTo(tx + 7, y); ctx.lineTo(tx, y + 8); ctx.fill(); return;
    }
    const a = Math.atan2(ty2 - py, tx - p.x), r = 46, ca = Math.cos(a), sa = Math.sin(a);
    ctx.globalAlpha = 0.28; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, py, r, a + 0.45, a - 0.45 + TAU); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(p.x + ca * (r + 2 + pul * 2), py + sa * (r + 2 + pul * 2)); ctx.rotate(a);
    const tri = (k) => { ctx.beginPath(); ctx.moveTo(15 + k, 0); ctx.lineTo(-3 - k, -11 - k); ctx.lineTo(1, 0); ctx.lineTo(-3 - k, 11 + k); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = '#1a0a1e'; tri(3); ctx.fillStyle = col; tri(0); ctx.fillStyle = '#ffd6ff'; ctx.beginPath(); ctx.moveTo(13, -1); ctx.lineTo(-1, -9); ctx.lineTo(2, -2); ctx.fill(); ctx.restore();
    const lx = p.x + ca * (r + 34), ly = py + sa * (r + 32); // icon and distance sit just past the arrow, clear of the hero
    ctx.font = 'bold 12px Rubik, sans-serif'; itext(ctx, icon, lx, ly + 2);
    const s = `${Math.round(d / TS)}m`; ctx.font = 'bold 8px Rubik, sans-serif'; ctx.fillStyle = '#000'; itext(ctx, s, lx + 1, ly + 12); ctx.fillStyle = '#fff'; itext(ctx, s, lx, ly + 11);
  }
  text(x, y, v, color, big, str) {
    const T = this.texts[this.ti]; this.ti = (this.ti + 1) % this.texts.length;
    T.x = x; T.y = y; T.s = str || (v === Infinity ? '∞' : String(Math.max(1, Math.round(v)))); T.c = v === Infinity ? '#ff9ad0' : color; T.big = big || v === Infinity; T.life = T.l0 = str ? 1.1 : 0.7; T.vx = str ? 0 : rand(-14, 14);
    T.z = this.world ? this.world.hAt(x, y + 20) * LH : 0;
  }
  updateParticles(dt) {
    const f = Math.exp(-dt * 1.83);
    for (const P of this.particles) { if (P.life <= 0) continue; P.life -= dt; P.x += P.vx * dt; P.y += P.vy * dt; P.vy += P.grav * dt; P.vx *= f; P.vy *= f; }
    for (const T of this.texts) if (T.life > 0) { const k = T.life / (T.l0 || 1); T.life -= dt; T.y -= (8 + 44 * k * k) * dt; T.x += (T.vx || 0) * k * dt; } // shoots up, then floats
  }

  // ───────── draw ─────────
  // Upside-down copies of whoever stands beside lava, bog, river or on polished slabs.
  flipOne(ctx, e, a) {
    const p = this.p, t = this.time; if (e === p) { if (!(p.car > 0)) Lt.flipSprite(ctx, 'hero', p.x, p.y - p.zs, input.mx || input.my ? Math.floor(p.walk) % 2 : 0, this.target || this.mAim !== null ? Math.cos(p.aim) < 0 : p.face < 0, 1, p.hop || 0, a); return; }
    if (e.pup && e.pup.out) return Lt.flipCanvas(ctx, e.pup.out, e.x, e.y + (e.fly || 0) + (e.z || 0), e.pup.ox, e.pup.oy, a);
    if (e.boss || e.prop || e.shadow || e.champ || e.jg || e.rift || !e.spr || !S[e.spr]) return;
    Lt.flipSprite(ctx, e.golden ? 'golden' : e.spr, e.x, e.y - (e.zs || 0), Math.floor(t * (e.fly ? 10 : 6) + e.id) % 2, p.x < e.x, e.golden ? 1 : e.scale, e.fly || 0, a);
  }
  drawMirror(ctx, Wd, t, a, vis) { // in the lava: the baked map laid over next leaves only what falls on it
    const near = (x, y) => { for (const [u, v] of [[0, 8], [0, 26], [-14, 16], [14, 16]]) { const i = Wd.idx(x + u, y + v); if (i >= 0 && Wd.g[i] === 1) return true; } return false; }; let n = 0;
    for (const e of this.enemies) if (n < 40 && vis(e.x, e.y, 30) && (e.boss || near(e.x, e.y))) { n++; this.flipOne(ctx, e, a); } if (near(this.p.x, this.p.y)) this.flipOne(ctx, this.p, a);
  }
  drawPolish(ctx, vis) { // on polished slabs, and in the river of Lane Siege
    if (Lt.pace.q < 1) return; const Wd = this.world, w = Wd.water, k = this.L.arena ? 0.2 : 0.15; let n = 0; if (this.L.clash) return;
    const on = (e) => { if (w) { const u = (e.x - w.x0) * w.ux + (e.y - w.y0) * w.uy; return u > 0 && u < w.len && Math.abs((e.x - w.x0) * w.nx + (e.y + 4 - w.y0) * w.ny) < w.half - 4 ? 0.4 : 0; } const i = Wd.idx(e.x, e.y + 7); return i >= 0 && Wd.g[i] === 3 && Wd.idx(e.x, e.y) >= 0 ? k : 0; };
    for (const e of this.enemies) { if (n > 40) break; if (!vis(e.x, e.y, 30)) continue; const a = on(e); if (a) { n++; this.flipOne(ctx, e, a); } } const a = on(this.p); if (a) this.flipOne(ctx, this.p, a);
  }
  // Everything with a world position is drawn at (x, y - z) where z is its terrain height in px.
  draw(ctx, W, H) {
    Glass.flat = !!this.cut;
    if (!this.world) { ctx.fillStyle = '#120604'; ctx.fillRect(0, 0, W, H); return; }
    const p = this.p, Wd = this.world, clear = !!Wd.th.clearLighting;
    this.viewR = Math.hypot(W, H) / 2; this.vw = W; this.vh = H;
    // Hits still have local animation and HUD feedback; never shake the whole map.
    const sx = 0, sy = 0;
    if (this.L.lair) { this.cam.x = clamp(this.cam.x, W / 2, this.world.pw - W / 2); if (H < this.world.ph) this.cam.y = clamp(this.cam.y, H / 2 - 64, this.world.ph - H / 2 + 24); } // no empty dark beyond the hall
    const cx = Math.round(this.cam.x - W / 2 + sx), cy = Math.round(this.cam.y - H / 2 + sy);
    const vis = (x, y, m = 40) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m + 40;
    const zt = (x, y) => Wd.hAt(x, y) * LH;
    Lt.mirrored((c, w, tt, a) => this.drawMirror(c, w, tt, a, vis)); Wd.draw(ctx, cx, cy, W, H);
    ctx.save(); ctx.translate(-cx, -cy); this.drawPolish(ctx, vis);
    Wd.drawFx(ctx, cx, cy, W, H);
    const t = this.time;
    // telegraphs
    ctx.globalAlpha = 0.25 + Math.sin(t * 20) * 0.1;
    for (const m of this.meteors) { const z = zt(m.x, m.y); ctx.fillStyle = m.c || '#ff2a1a'; ctx.beginPath(); ctx.ellipse(m.x, m.y - z, m.r * (1.2 - m.t * 0.2), m.r * 0.7 * (1.2 - m.t * 0.2), 0, 0, TAU); ctx.fill(); }
    const B = this.boss;
    if (B && B.warn === 1) { ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); const [mx, my] = muzzle(B); ctx.moveTo(mx, my); ctx.arc(mx, my, 175, B.ang - 0.36, B.ang + 0.36); ctx.closePath(); ctx.fill(); }
    if (B && B.warn === 3) { ctx.fillStyle = '#9a8aff'; ctx.beginPath(); ctx.moveTo(B.hx, B.hy2); ctx.arc(B.hx, B.hy2, 190, B.ang - 0.3, B.ang + 0.3); ctx.closePath(); ctx.fill(); }
    if (B && B.warn === 2) { ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(B.x + B.sdx * 300, B.y + B.sdy * 300); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (this.L.lair) drawLair(this, ctx, t);
    if (this.L.arena) drawArenaGround(this, ctx); else { drawMechGround(this, ctx, t); drawStageGround(this, ctx, t); }
    if (this.L.clash) drawClashGround(this, ctx, t);
    if (this.L.lanes) drawLanesGround(this, ctx, t);
    // event markers on the ground
    const ev = this.ev;
    drawEventGround(this, ctx, t);
    // pickups
    for (const k of this.pickups) {
      if (!vis(k.x, k.y)) continue;
      const z = zt(k.x, k.y), y = k.y - z;
      if (k.k === 'xp') spr(ctx, k.v >= 12 ? 'gem2' : k.v >= 3 ? 'gem1' : 'gem0', k.x, y + 3);
      else if (k.k === 'duck') {
        const bob = Math.sin(t * (k.run ? 14 : 4) + k.x) * 2;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,200,40,0.25)'; ctx.beginPath(); ctx.arc(k.x, y - 4, 10 + Math.sin(t * 6) * 2, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        spr(ctx, 'duck', k.x, y + bob, 0, k.run ? k.x < p.x : Math.sin(t + k.y) > 0);
      } else if (k.k === 'scale') {
        const b = Math.sin(t * 5 + k.x) * 1.5;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(80,255,200,0.25)'; ctx.beginPath(); ctx.arc(k.x, y - 4 + b, 7, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#0a2a22'; ctx.beginPath(); ctx.moveTo(k.x, y - 10 + b); ctx.lineTo(k.x + 5, y - 4 + b); ctx.lineTo(k.x, y + 1 + b); ctx.lineTo(k.x - 5, y - 4 + b); ctx.fill();
        ctx.fillStyle = '#3affc0'; ctx.beginPath(); ctx.moveTo(k.x, y - 9 + b); ctx.lineTo(k.x + 4, y - 4 + b); ctx.lineTo(k.x, y + b); ctx.lineTo(k.x - 4, y - 4 + b); ctx.fill();
        ctx.fillStyle = '#d0fff0'; ctx.fillRect(k.x - 1, y - 7 + b, 2, 2);
      } else if (k.k === 'ing') {
        const g = INGREDIENTS[k.id], b = Math.sin(t * 4 + k.x) * 1.5, c = RARITY[g.rar].color;
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = c + '50'; ctx.beginPath(); ctx.arc(k.x, y - 5 + b, g.rar === 'common' ? 6 : 8 + Math.sin(t * 6) * 1.5, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; itext(ctx, g.icon, k.x, y - 1 + b);
      } else spr(ctx, k.k, k.x, y + 3 + (k.k === 'heart' ? Math.sin(t * 5) : 0));
    }
    // duck airstrike: shadows grow, ducks fall
    for (const d of this.duckBombs) {
      const z = zt(d.x, d.y), k = d.t / 0.5, gy = d.y - z;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(d.x, gy, 10 * (1 - k * 0.6), 4 * (1 - k * 0.6), 0, 0, TAU); ctx.fill();
      spr(ctx, d.spr || 'bomb', d.x, gy - k * 110, 0, d.x & 1);
    }
    if (this.treas) drawTreasureFx(this, ctx, t);
    for (const g of this.gad) {
      const gy = g.y - zt(g.x, g.y);
      if (HGAD[g.k]) { HGAD[g.k].draw(this, ctx, g, gy, t); continue; }
      if (g.k === 'vortex') {
        ctx.strokeStyle = g.col; ctx.lineWidth = 2;
        for (let k = 0; k < 3; k++) { const r = 14 + ((t * 2 + k / 3) % 1) * 60; ctx.globalAlpha = 1 - r / 80; ctx.beginPath(); ctx.ellipse(g.x, gy, r, r * 0.55, t * 4 + k, 0.4, 4.6); ctx.stroke(); }
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(g.x, gy, 10, 4, 0, 0, TAU); ctx.fill();
        spr(ctx, g.k === 'decoy' ? 'gad_decoy' : 'gad_turret', g.x, gy + Math.sin(t * 6) * (g.k === 'decoy' ? 1 : 0), 0, false);
        if (g.t < 1 && g.k === 'decoy' && ((t * 10) | 0) % 2) { ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(g.x, gy - 12, 16, 0, TAU); ctx.stroke(); }
      }
    }
    // The odd door is concealed by its house's ordinary roof.
    if (this.sagaDoor && vis(this.sagaDoor.x, this.sagaDoor.y, 46)) drawSagaDoor(ctx, this.sagaDoor);
    // room props, relics, the sedan
    for (const o of this.props) {
      if (!vis(o.x, o.y, o.k === 'relic' ? 140 : 40)) continue;
      const z = zt(o.x, o.y), y = o.y - z;
      if (o.k === 'guitar') {
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,110,255,${0.22 + Math.sin(t * 4) * 0.08})`;
        ctx.beginPath(); ctx.ellipse(o.x, y, 18, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(o.x, y - 14, 16, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        spr(ctx, 'guitar', o.x, y + Math.sin(t * 3) * 1.5 - 2);
        if (Math.random() < 0.04) this.note(o.x + rand(-10, 10), o.y - 30);
      } else if (o.k === 'treasure') {
        drawTreasureProp(ctx, o, y, t);
      } else if (o.k === 'boxcars') {
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,70,90,${0.2 + Math.sin(t * 4) * 0.08})`;
        ctx.beginPath(); ctx.ellipse(o.x, y, 16, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(o.x, y - 8, 13, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        spr(ctx, 'boxcars', o.x, y + Math.sin(t * 3) * 1.5 - 2);
      } else if (o.k === 'cd') {
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(90,180,255,${0.22 + Math.sin(t * 4) * 0.08})`;
        ctx.beginPath(); ctx.ellipse(o.x, y, 16, 7, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(o.x, y - 8, 13, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        spr(ctx, 'cd', o.x, y + Math.sin(t * 3) * 1.5 - 2);
      } else if (o.k === 'relic') {
        // faint light beam so a relic on a far plateau lures you over
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createLinearGradient(0, y - 90, 0, y); g.addColorStop(0, 'rgba(255,230,120,0)'); g.addColorStop(1, `rgba(255,230,120,${0.22 + Math.sin(t * 3) * 0.06})`);
        ctx.fillStyle = g; ctx.fillRect(o.x - 5, y - 90, 10, 90);
        ctx.fillStyle = `rgba(255,220,100,${0.25 + Math.sin(t * 4) * 0.08})`; ctx.beginPath(); ctx.ellipse(o.x, y, 14, 6, 0, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        drawRelic(ctx, o.id, o.x, y - 2 + Math.sin(t * 3) * 1.5);
        if (Math.random() < 0.05) { this.zHint = z; this.spark(o.x + rand(-8, 8), o.y - 10, 1, '#fff2a0', 10, 0.6, 2, true, -30); this.zHint = null; }
      } else if (o.k === 'egg') { drawEgg(ctx, o, y, t);
      } else if (o.k === 'sedan') {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(o.x, y, 17, 4, 0, 0, TAU); ctx.fill();
        drawSedan(ctx, o.x, y, 1);
        ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; ctx.fillStyle = '#e0e4ec'; ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, '🔑', o.x, y - 18); ctx.globalAlpha = 1;
      } else spr(ctx, o.k, o.x, y + 2, o.used ? 1 : 0);
    }
    if (this.hk.draw) { ctx.save(); this.run('draw', ctx); ctx.restore(); }
    drawPuzzles(this, ctx, vis); drawShrine(this, ctx, vis); drawExplore(this, ctx, vis);
    // shadows
    const dl = this.dl; dl.length = 0; const py = p.y - p.zs, few = this.enemies.length < 90;
    for (const e of this.enemies) {
      if (!vis(e.x, e.y, e.boss ? 120 : 40)) continue;
      dl.push(e);
      const rx = e.arena ? e.r * 1.7 : e.boss ? 40 : e.r * 1.1, ey = e.boss ? e.y : e.y - (e.zs || 0); Lt.softBlob(ctx, e.x, ey, rx, rx * 0.42, e.boss ? 0.62 : 0.55);
      if (e.arena && e.pup) Lt.castCanvas(ctx, e.pup.out, e.x + (e.z + (e.fly || 0)) * 0.7, ey + (e.z + (e.fly || 0)) * 0.35, e.pup.ox, e.pup.oy);
      else if (few && !e.boss && !e.prop && !e.shadow && !e.champ && !e.jg && !e.rift && e.spr) Lt.castSprite(ctx, e.golden ? 'golden' : e.spr, e.x, ey, Math.floor(t * (e.fly ? 10 : 6) + e.id) % 2, p.x < e.x, e.golden ? 1 : e.scale, e.fly || 0);
    }
    Lt.softBlob(ctx, p.x, py, p.car > 0 ? 17 : 9, p.car > 0 ? 5 : 4, 0.6);
    if (!(p.car > 0) && !(p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0)) Lt.castSprite(ctx, 'hero', p.x, py, input.mx || input.my ? Math.floor(p.walk) % 2 : 0, this.target || this.mAim !== null ? Math.cos(p.aim) < 0 : p.face < 0, 1, p.hop || 0);
    if (this.shadow) { const s = this.shadow; Lt.softBlob(ctx, s.x, s.y, 70, 26, 0.6); }
    // player ring
    ctx.strokeStyle = this.rageOn ? 'rgba(255,90,30,0.9)' : p.lv > 0 ? 'rgba(255,220,90,0.85)' : 'rgba(110,255,90,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(p.x, py, 11, 5, 0, 0, TAU);
    if (clear) { const ring = ctx.strokeStyle; ctx.strokeStyle = '#18202c'; ctx.lineWidth = 3.5; ctx.stroke(); ctx.strokeStyle = ring; ctx.lineWidth = 1.5; }
    ctx.stroke();
    drawFronts(ctx, Wd, p.x, p.y, Math.min(0.05, t - (this._rt || t)), cx, cy, W, H);
    dl.push(p);
    dl.sort((a, b) => a.y - b.y);
    for (const o of dl) {
      if (o === p) this.drawPlayer(ctx);
      else this.drawEnemy(ctx, o, t);
    }
    Wd.drawRoofs(ctx, p.x, p.y, Math.min(0.05, t - (this._rt || t)), cx, cy, W, H); this._rt = t;
    // No screen-wide haze, moving shadows or additive light map over the terrain.
    for (const b of this.bullets) if (b.look) spr(ctx, 'b_' + b.look, b.x, b.y - b.z + 4, 0, b.vx < 0);
    ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center';
    for (const wk of this.walkers) { ctx.globalAlpha = Math.min(1, wk.t); spr(ctx, wk.spr, wk.x, wk.y - zt(wk.x, wk.y), Math.floor(t * 6) % 2, wk.vx < 0, false, wk.sc); ctx.fillStyle = '#ff9ad0'; itext(ctx, '♥', wk.x, wk.y - zt(wk.x, wk.y) - 26 + Math.sin(t * 5) * 2); }
    ctx.globalAlpha = 1;
    for (const al of this.allies) { const a = t * 1.8 + al.a; spr(ctx, 'friend', p.x + Math.cos(a) * 46, py + Math.sin(a) * 30, Math.floor(t * 8) % 2, Math.cos(a + 1.57) < 0); }
    // orbit ducks
    for (const o of this.orbs) spr(ctx, 'orbit', o.x, o.y - p.zs - 2, 0, o.f);
    Lt.drawBooms(ctx, t);
    // additive projectiles
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.infinite ? '#ff9ad0' : '#ffd25a'; ctx.lineWidth = 2; ctx.beginPath();
    for (const b of this.bullets) { if (b.look || b.col) continue; const y = b.y - b.z; ctx.moveTo(b.x, y); ctx.lineTo(b.x - b.vx * 0.018, y - b.vy * 0.018); }
    ctx.stroke();
    for (const b of this.bullets) { if (!b.col || b.look) continue; const y = b.y - b.z; ctx.strokeStyle = this.infinite ? '#ff9ad0' : b.col; ctx.lineWidth = b.bw || 2; ctx.beginPath(); ctx.moveTo(b.x, y); ctx.lineTo(b.x - b.vx * 0.024, y - b.vy * 0.024); ctx.stroke(); if (b.arrow) { ctx.fillStyle = '#ffffff'; ctx.fillRect(b.x - 1, y - 1, 2, 2); } }
    if (clear) ctx.globalCompositeOperation = 'source-over'; // dark outline needs normal blending
    for (const b of this.ebullets) { const y = b.y - (b.z || 0); ctx.globalAlpha = Math.min(1, b.life / 0.4); if (clear) { ctx.fillStyle = '#2e1428'; ctx.beginPath(); ctx.arc(b.x, y, 5.8, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ff5a1a'; ctx.beginPath(); ctx.arc(b.x, y, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(b.x, y, 2, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    for (const P of this.particles) { if (P.life <= 0 || !P.add) continue; ctx.globalAlpha = P.life / P.max; ctx.fillStyle = P.color; const s = P.size * (0.5 + 0.5 * P.life / P.max); ctx.fillRect(P.x - s / 2, P.y - P.z - s / 2, s, s); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const P of this.particles) { if (P.life <= 0 || P.add) continue; ctx.globalAlpha = P.life / P.max * 0.7; ctx.fillStyle = P.color; ctx.fillRect(P.x - P.size / 2, P.y - P.z - P.size / 2, P.size, P.size); }
    ctx.globalAlpha = 1;
    for (const r of this.rockets) { const y = r.y - p.zs; ctx.fillStyle = '#ddd'; ctx.fillRect(r.x - 2, y - 2, 4, 4); ctx.fillStyle = '#ff8a2a'; ctx.fillRect(r.x - 1, y - 1, 2, 2); }
    for (const n of this.nades) { const k = n.t / n.dur, x = lerp(n.sx, n.tx, k), y = lerp(n.sy - p.zs, n.ty - zt(n.tx, n.ty), k) - Math.sin(k * Math.PI) * 40; ctx.fillStyle = '#4a6a2a'; ctx.fillRect(x - 2, y - 2, 5, 5); }
    for (const s of this.shots) this.drawShot(ctx, s);
    for (const r of this.rings) { const k = r.t / 0.35; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(r.x, r.y - r.z, r.r * (0.3 + 0.7 * k), r.r * 0.6 * (0.3 + 0.7 * k), 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (const b of this.bolts) {
      ctx.strokeStyle = b.c; ctx.lineWidth = b.w || 2; ctx.beginPath(); ctx.moveTo(b.pts[0][0], b.pts[0][1] - p.zs);
      for (let i = 1; i < b.pts.length; i++) { const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i]; ctx.lineTo((x0 + x1) / 2 + rand(-6, 6), (y0 + y1) / 2 + rand(-6, 6) - p.zs); ctx.lineTo(x1, y1 - zt(x1, y1 + 10)); }
      ctx.stroke();
    }
    if (!this.L.arena) { drawMechOver(this, ctx, t); drawStageOver(this, ctx, t); }
    if (B && B.gd) drawGuard(this, ctx, B, t);
    // damage numbers
    ctx.textAlign = 'center'; ctx.font = 'bold 9px Rubik, sans-serif';
    if (this.ultFx && HULT[this.ultFx.k] && HULT[this.ultFx.k].draw) HULT[this.ultFx.k].draw(this, ctx, this.ultFx, t);
    if ((this.shieldHp > 0 && this.shieldT > this.time) || this.zoomT > this.time) drawShield(this, ctx, t);
    { const oc = this.cut ? ctx : over(ctx, W, H); this.drawTexts(oc, cx, cy, oc !== ctx); }
    if (ev) { drawEventTop(this, ctx, t); const tg = EVENTS[ev.type].target(this, ev); if (tg) this.drawCompass(ctx, tg[0], tg[1], EVENTS[ev.type].icon, t, ev.type === 'bounty'); }
    ctx.restore();
    // Weather stays in the set dressing and local enemy effects, not over the entire view.
    // Only the deliberately chosen Lights Out challenge shades the edge, gently and statically.
    if (this.mod.dark) { const g = ctx.createRadialGradient(W / 2, H / 2, clear ? Math.min(W, H) * .28 : 70, W / 2, H / 2, clear ? Math.hypot(W, H) * .5 : 190); g.addColorStop(0, 'rgba(4,2,12,0)'); g.addColorStop(1, clear ? 'rgba(4,2,12,0.28)' : 'rgba(4,2,12,0.93)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    // No pulsing vignette or full-screen rage/damage flash. Keep HP, hit feedback and the hero ring.
    const page = ctx; if (!this.cut) ctx = over(ctx, W, H); // the map, arrows and scores stay crisp above the lighting
    // off-screen arrows
    const arrow = (tx, ty, col, label) => {
      if (vis(tx, ty, -10)) return;
      const a = Math.atan2(ty - p.y, tx - p.x), ex = clamp(W / 2 + Math.cos(a) * W, 16, W - 16), ey = clamp(H / 2 + Math.sin(a) * H, 22, H - 16);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(1, -7); ctx.lineTo(1, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -5); ctx.lineTo(2, 5); ctx.fill(); ctx.restore();
      ctx.font = 'bold 11px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col; itext(ctx, label, ex - Math.cos(a) * 9, ey - Math.sin(a) * 9 + 5);
    };
    let best = null, bd = 1e9;
    for (const k of this.pickups) if (k.k === 'duck') { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = k; } }
    if (best) arrow(best.x, best.y, '#ffcc2a', '🐤');
    for (const gt of this.props) if (gt.k === 'guitar' || gt.k === 'cd') arrow(gt.x, gt.y, gt.k === 'cd' ? '#5ab8ff' : '#c08aff', gt.k === 'cd' ? '💿' : '♪');
    if (this.golden) arrow(this.golden.x, this.golden.y, '#ffd23a', '👹');
    const C = this.clash; if (C) { if (this.time - C.home.hitT < 1) arrow(C.home.x, C.home.y, '#5aff7a', '🏠'); else if (!C.core.dead) arrow(C.core.x, C.core.y, '#ff5a3a', '🏰'); drawClashHud(this, ctx, W, H); }
    const LS = this.lanes; if (LS) { if (this.time - LS.home.hitT < 1) arrow(LS.home.x, LS.home.y, '#5aff7a', '🏠'); drawLanesHud(this, ctx, W, H); }
    this.drawMinimap(ctx, W, H);
    if (this.cut) this.cut.draw(page, W, H);
  }
  drawTexts(ctx, cx, cy, own) { // damage numbers and call-outs
    if (own) { ctx.save(); ctx.translate(-cx, -cy); } ctx.textAlign = 'center'; ctx.font = 'bold 9px Rubik, sans-serif';
    for (const T of this.texts) {
      if (T.life <= 0) continue;
      ctx.globalAlpha = Math.min(1, T.life * 3);
      if (T.big) ctx.font = 'bold 13px Rubik, sans-serif';
      const y = T.y - (T.z || 0), age = (T.l0 || 1) - T.life, sc = age < 0.12 ? 1.6 - age * 5 : 1; // pops in big, then settles
      if (sc !== 1) { ctx.save(); ctx.translate(T.x, y); ctx.scale(sc, sc); ctx.fillStyle = '#000'; itext(ctx, T.s, 1, 1); ctx.fillStyle = T.c; itext(ctx, T.s, 0, 0); ctx.restore(); }
      else { ctx.fillStyle = '#000'; itext(ctx, T.s, T.x + 1, y + 1); ctx.fillStyle = T.c; itext(ctx, T.s, T.x, y); }
      if (T.big) ctx.font = 'bold 9px Rubik, sans-serif';
    }
    ctx.globalAlpha = 1;
    if (own) ctx.restore();
  }
  drawMinimap(ctx, W, H) {
    if (this.hideMap && !this.cut) drawCalm(this, ctx, W - 30, isTouch ? 64 : 54);
    if (this.hideMap || this.cut || this.L.arena || this.L.clash || this.L.duel || this.L.lanes) return;
    const Wd = this.world, m = Wd.mini, s = isTouch ? 0.45 : 0.65, mw = Math.round(m.width * s), mh = Math.round(m.height * s), x0 = W - mw - 8, y0 = isTouch ? 44 : 34;
    ctx.globalAlpha = 0.88; ctx.fillStyle = '#000'; ctx.fillRect(x0 - 2, y0 - 2, mw + 4, mh + 4);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(m, x0, y0, mw, mh); ctx.globalAlpha = 1;
    const f = s / TS, t = this.time;
    const dot = (x, y, c, r = 1.5) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x0 + x * f - r), Math.round(y0 + y * f - r), r * 2, r * 2); };
    const seen = (x, y) => { const i = Wd.idx(x, y); return i >= 0 && Wd.seen[i]; };
    for (const r of Wd.rooms) if (!r.found) dot((r.x + r.w / 2) * TS, (r.y + r.h / 2) * TS, Math.sin(t * 4) > 0 ? '#ffd84a' : '#a07a20', 1.5);
    for (const o of this.props) {
      if (o.k === 'relic' && seen(o.x, o.y)) dot(o.x, o.y, Math.sin(t * 6) > 0 ? '#fff6c0' : '#ffb02e', 1.5);
      else if (o.k === 'sedan' && seen(o.x, o.y)) dot(o.x, o.y, '#d0d4dc', 2);
      else if (o.k === 'guitar' || o.k === 'cd' || o.k === 'boxcars' || o.k === 'treasure') dot(o.x, o.y, '#c08aff', 1.5);
    }
    miniPuzzles(this, dot, seen); miniShrine(this, dot, seen); miniExplore(this, dot, seen);
    if (this.ev) { const tg = EVENTS[this.ev.type].target(this, this.ev); if (tg) dot(tg[0], tg[1], '#ff7aff', 2); }
    if (this.golden) dot(this.golden.x, this.golden.y, '#ffd23a', 2);
    if (this.boss) dot(this.boss.x, this.boss.y, '#ff3a1a', 2.5);
    dot(this.p.x, this.p.y, Math.sin(t * 8) > -0.3 ? '#fff' : '#6aff5a', 1.5);
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#000'; itext(ctx, `${Math.round(Wd.explored * 100)}% explored · M`, x0 + mw + 1, y0 + mh + 10);
    ctx.fillStyle = '#cfe8ff'; itext(ctx, `${Math.round(Wd.explored * 100)}% explored · M`, x0 + mw, y0 + mh + 9);
    drawCalm(this, ctx, x0 + mw / 2, y0 + mh + 30);
  }
  queueCut(make, done = () => {}) { this.cutQ.push({ make, done }); }
  playCut(c) { return new Promise((res) => { c.onDone = res; this.cut = c; input.flags.skip = input.flags.act = input.flags.dash = false; document.body.classList.add('cut'); }); }
  debugCut() { const k = (this.dbgCut = ((this.dbgCut ?? -1) + 1) % 4); this.queueCut(...[[() => new Cutscene(this), () => this.afterCut()], [() => new HellCut()], [() => new BruteCut()], [() => new CdCut(), () => this.cdDrop()]][k]); }
  cdDrop() {
    const p = this.p; this.shake = 14; sfx.boom();
    this.ring(p.x, p.y, 260, '#7ad8ff'); this.ring(p.x, p.y, 160, '#ffffff');
    for (const e of this.enemies.slice()) { if (e.dead || e.boss) continue; this.burst(e.x, e.y - 6, 5, pick(['#7ad8ff', '#c08aff', '#ffcf4a']), 90, 0.6); this.kill(e); }
    this.ebullets.length = 0;
    UI.banner('THE DROP', 'Screen cleared', 2400, 'inf');
  }
  afterCut() {
    const p = this.p;
    this.rage = 100; this.shake = 8; sfx.boom();
    this.aoe(p.x, p.y, 130 * p.area, 60 + this.lvl * 4, 260); this.ring(p.x, p.y, 130 * p.area, '#ffcf4a'); this.burst(p.x, p.y - 10, 40, '#ff7a1a', 180, 0.7);
    UI.banner(`${CUT_AT} DEMONS SLAIN`, isTouch ? 'Hit the big button!' : 'Press L!', 2200, 'rage');
  }
  drawShot(ctx, s) {
    const x = s.x, y = s.y - s.z - 10, a = Math.atan2(s.vy, s.vx), c = s.col, tr = s.trail;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let k = 1; k < tr.length; k++) { ctx.globalAlpha = (k / tr.length) * 0.6; ctx.strokeStyle = c; ctx.lineWidth = s.r * (s.fx === 'laser' || s.fx === 'lance' ? 0.7 : 1) * (k / tr.length); ctx.beginPath(); ctx.moveTo(tr[k - 1][0], tr[k - 1][1] - 10); ctx.lineTo(tr[k][0], tr[k][1] - 10); ctx.stroke(); }
    ctx.globalAlpha = 0.35; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, s.r * 1.4 + Math.sin(s.t * 30) * 1.5, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.translate(x, y);
    if (s.fx === 'shield') { ctx.rotate(s.t * 18); ctx.fillStyle = '#8a5a1a'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6c0'; ctx.fillRect(-1, -6, 2, 12); ctx.fillRect(-6, -1, 12, 2); ctx.fillStyle = '#c87a1a'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, TAU); ctx.fill(); }
    else if (s.fx === 'mallet') { ctx.rotate(s.t * 20); ctx.fillStyle = '#6a4428'; ctx.fillRect(-1.5, -2, 3, 14); ctx.fillStyle = '#8a9aaa'; ctx.fillRect(-7, -8, 14, 8); ctx.fillStyle = '#c8d8e8'; ctx.fillRect(-7, -8, 14, 2); ctx.fillStyle = c; ctx.fillRect(-2, -6, 4, 4); }
    else if (s.fx === 'frost') { ctx.rotate(a); ctx.fillStyle = '#e8faff'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -4); ctx.lineTo(-10, 0); ctx.lineTo(-6, 4); ctx.closePath(); ctx.fill(); ctx.fillStyle = c; ctx.fillRect(-6, -1, 14, 2); }
    else if (s.fx === 'gravity') { ctx.fillStyle = '#0a0414'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, s.t * 6, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 9, s.t * 9, s.t * 9 + 2); ctx.stroke(); }
    else if (s.fx === 'goo') { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 7 + Math.sin(s.t * 20), 6 - Math.sin(s.t * 20), a, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8ffd8'; ctx.fillRect(-3, -3, 2, 2); }
    else { ctx.rotate(a); ctx.fillStyle = '#ffffff'; ctx.fillRect(-10, -2, 20, 4); ctx.fillStyle = c; ctx.fillRect(-14, -1, 26, 2); } // laser + lance
    ctx.restore();
  }
  drawPlayer(ctx) {
    const p = this.p, y = p.y - p.zs;
    if (input.aiming) this.drawAim(ctx, p, y);
    if (p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0) return;
    const flip = this.target || this.mAim !== null ? Math.cos(p.aim) < 0 : p.face < 0;
    if (p.car > 0) { drawSedan(ctx, p.x, y + 1, p.face, true); drawGun(ctx, p.x + 2, y - 15, p.aim, p.muzzle > 0); return; }
    const moving = input.mx || input.my, hy = y - p.hop;
    if (this.power === 'prayer' && this.rageOn) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,170,0.25)'; ctx.beginPath(); ctx.arc(p.x, hy - 16, 26, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.strokeStyle = '#ffe680'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.x, hy - 40, 7, 2.5, 0, 0, TAU); ctx.stroke(); }
    const bf = p.spin > 0 ? Math.floor(p.spin * 30) % 2 === 0 : flip, fl = p.dashT > 0 || !!p.mv;
    const body = () => { spr(ctx, 'hero', p.x, hy + 1, moving ? Math.floor(p.walk) % 2 : 0, bf, fl); Lt.lit(ctx, 'hero', p.x, hy + 1, moving ? Math.floor(p.walk) % 2 : 0, bf, 1, fl ? 0 : 0.6, this.world.th.lava); };
    if (this.mAim !== null && this.wpn.kind !== 'gun') { // where your next swing will land
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, hy - 4, 30, p.aim - 0.6, p.aim + 0.6); ctx.stroke();
    }
    this.drawDials(ctx, p, y);
    if (p.perfectT > this.time) { ctx.strokeStyle = '#7affe0'; ctx.globalAlpha = 0.5 + Math.sin(this.time * 20) * 0.3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(p.x, y, 11, 4.5, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    const dw = this.wpn.draw, aimA = this.target || this.ultFx || this.mAim !== null ? p.aim : flip ? Math.PI : 0, behind = Math.sin(aimA) < -0.35 && p.spin <= 0;
    if (!behind && dw !== 'gun2') body(); // dual guns draw the body themselves, between the two guns
    const caps = () => spr(ctx, 'caps', p.x, hy + 1, 0, bf, fl); // pauldrons over the tops of the arms, under the weapon
    this.drawWeapon(ctx, p, hy, flip, moving, dw, fl, body, behind, caps);
    if (behind) { // weapon is behind the body: show the near arm raised to it and the off arm hanging
      body();
      const fs = flip ? -1 : 1, shY = hy - SHOULDER_Y, nx = p.x + SHOULDER_X * fs, ox = p.x - SHOULDER_X * fs, hx = nx + 4 * fs, hy2 = shY - 6, oy = shY + 11;
      heroArm(ctx, ox, shY, ox - 2 * fs, oy, -fs, fl); heroHand(ctx, ox - 2 * fs, oy, fl);
      heroArm(ctx, nx, shY, hx, hy2, fs, fl); caps(); heroHand(ctx, hx, hy2, fl);
    }
  }
  // skill-shot preview while a thumb drags a skill button: arrow for aimed skills, landing ring for the jump
  drawAim(ctx, p, y) {
    const f = input.aiming, a = input.aim, S = f === 'tree' && this.tskill ? TREE_SKILLS[this.tskill] : null;
    if ((f === 'jump' && !p.canJump) || (f === 'tree' && !S)) return;
    ctx.save(); ctx.globalAlpha = 0.55; ctx.strokeStyle = ctx.fillStyle = S ? treeInfo(this.tskill).color : f === 'jump' ? '#8aff6a' : '#ffe07a'; ctx.lineWidth = 2;
    const cy = y - 8;
    if (a === null || (f === 'tree' && S && !S.aim)) { ctx.beginPath(); ctx.arc(p.x, cy, (S && S.kind === 'quake' ? 80 : 56) * p.area, 0, TAU); ctx.stroke(); }
    else if (f === 'jump') { const d = 84, x = p.x + Math.cos(a) * d, yy = cy + Math.sin(a) * d; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(p.x, cy); ctx.lineTo(x, yy); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x, yy, 64 * p.area, 0, TAU); ctx.stroke(); }
    else if (S && S.kind === 'flame') { ctx.beginPath(); ctx.moveTo(p.x, cy); ctx.arc(p.x, cy, 110 * p.area, a - 0.55, a + 0.55); ctx.closePath(); ctx.globalAlpha = 0.22; ctx.fill(); }
    else if (S && S.kind === 'smite') { ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * 110, cy + Math.sin(a) * 110, 42 * p.area, 0, TAU); ctx.stroke(); }
    else { const L = 140, x = p.x + Math.cos(a) * L, yy = cy + Math.sin(a) * L; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(p.x, cy); ctx.lineTo(x, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 8, yy + Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a + 2.5) * 10, yy + Math.sin(a + 2.5) * 10); ctx.lineTo(x + Math.cos(a - 2.5) * 10, yy + Math.sin(a - 2.5) * 10); ctx.fill(); }
    ctx.restore();
  }
  // little cooldown dials under the hero: dash (orange, left) and burst (blue, right) fill clockwise as they recharge
  drawDials(ctx, p, y) {
    const d = [[p.dashCdT / p.dashCd, '#ffb04a', -11], [p.canJump ? p.jumpCdT / p.jumpCd : 0, '#8aff6a', 0], [p.burstCdT / this.burstCdMax(), '#7ae0ff', 11]];
    for (const [f, c, ox] of d) {
      if (f <= 0) continue;
      const x = p.x + ox, yy = y + 9;
      ctx.fillStyle = '#000a'; ctx.beginPath(); ctx.arc(x, yy, 4.5, 0, TAU); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, yy); ctx.arc(x, yy, 3.5, -Math.PI / 2, -Math.PI / 2 + (1 - Math.min(1, f)) * TAU); ctx.closePath(); ctx.fill();
    }
  }
  // Arms are rigged (sprites.js heroArm): each weapon picks hand targets, the IK bends the elbows,
  // then the weapon is drawn and the fists go on top of its grip. near = shoulder on the facing side.
  gunLook() { const g = this.wpn.gun; return this.gold ? { len: (g && g.len) || 1, body: '#b8860b', band: '#fff07a' } : g; }
  drawWeapon(ctx, p, hy, flip, moving, dw, fl, body, behind, caps) {
    if (this.gold && Math.random() < 0.25) this.spark(p.x + rand(-9, 9), hy + rand(-6, 10), 1, pick(['#ffe23a', '#fff6a0', '#ffb02e']), 12, 0.5, 2, true, -20); // golden weapon glint
    const fs = flip ? -1 : 1, sway = moving ? Math.sin(p.walk * Math.PI) * 1.5 : Math.sin(this.time * 3) * 0.6, shY = hy - SHOULDER_Y;
    const near = [p.x + SHOULDER_X * fs, shY], off = [p.x - SHOULDER_X * fs, shY];
    const arm = (sh, h, side) => heroArm(ctx, sh[0], sh[1], h[0], h[1], side, fl), hand = (h) => heroHand(ctx, h[0], h[1], fl);
    const hang = (sh, side) => [sh[0] + side * 2, sh[1] + 11 + sway * side * fs]; // relaxed hand by the hip
    const aimed = this.target || this.ultFx || this.mAim !== null;
    if (dw === 'saber') {
      const base = aimed ? p.aim : flip ? Math.PI : 0, k = clamp(p.swing / p.swingT0, 0, 1), arc = p.fin ? 1.9 : 1.1;
      const rest = flip ? Math.PI + 0.9 : -0.9, from = base - arc * p.punchSide, to = base + arc * p.punchSide;
      const a = p.spin > 0 ? this.time * 30 : k > 0 ? lerp(to, from, k) : lerp(rest, base, 0.35), r = k > 0 ? 1 : 0.6;
      const h = [near[0] + Math.cos(a) * 8 * r, near[1] + 7 + Math.sin(a) * 6 * r + sway], ho = hang(off, -fs);
      arm(off, ho, -fs); arm(near, h, fs); caps(); hand(ho);
      drawSaber(ctx, h[0], h[1], a, this.bladeCol(), (p.fin && k > 0 ? 36 : 30) * (this.wpn.len || 30) / 30, k > 0.15 && p.spin <= 0 ? [to, lerp(to, from, k)] : null, this.wpn.steel, this.wpn.candy, this.wpn.rose ? 'rose' : this.wpn.brush ? 'brush' : null);
      hand(h);
    } else if (dw === 'scissors') {
      const a = this.target || this.ultFx ? p.aim : flip ? Math.PI : 0, open = p.punch > 0 ? 0.08 : 0.45, ext = p.punch > 0 ? 9 : 5;
      const hx = p.x + Math.cos(a) * ext, hy2 = hy - 9 + Math.sin(a) * 3 + sway, ring = (s2) => [hx - Math.cos(a + s2 * open) * 4, hy2 - Math.sin(a + s2 * open) * 4];
      const h0 = ring(-fs), h1 = ring(fs);
      arm(off, h0, -fs); arm(near, h1, fs); caps();
      for (const s2 of [-1, 1]) { const b = a + s2 * open; ctx.strokeStyle = '#140404'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(hx, hy2); ctx.lineTo(hx + Math.cos(b) * 22, hy2 + Math.sin(b) * 22); ctx.stroke(); ctx.strokeStyle = '#d8e0ea'; ctx.lineWidth = 2; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(hx + Math.cos(b) * 4, hy2 + Math.sin(b) * 4); ctx.lineTo(hx + Math.cos(b) * 18, hy2 + Math.sin(b) * 18); ctx.stroke(); ctx.fillStyle = '#140404'; ctx.beginPath(); ctx.arc(hx - Math.cos(b) * 4, hy2 - Math.sin(b) * 4, 3.5, 0, TAU); ctx.fill(); ctx.fillStyle = s2 < 0 ? '#ff4a5a' : '#4a8aff'; ctx.beginPath(); ctx.arc(hx - Math.cos(b) * 4, hy2 - Math.sin(b) * 4, 2.5, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffcf3a'; ctx.fillRect(hx - 1, hy2 - 1, 2, 2);
      hand(h0); hand(h1);
    } else if (dw === 'toss') {
      const a = this.target ? p.aim : flip ? Math.PI : 0, k = clamp(p.muzzle / 0.06, 0, 1), ho = hang(off, -fs);
      const h = [near[0] + Math.cos(a) * (4 + 6 * k), near[1] + 5 + Math.sin(a) * 4 - 4 * (1 - k) + sway];
      arm(off, ho, -fs); arm(near, h, fs); caps(); hand(ho); hand(h);
      spr(ctx, 'b_' + this.wpn.bullet.look, h[0] + Math.cos(a) * 3, h[1] + 4, 0, flip, false, 1.3);
    } else if (dw === 'bow') { // bow held out toward the aim, the other hand draws the string back
      const a = aimed ? p.aim : flip ? Math.PI : 0, ca = Math.cos(a), sa = Math.sin(a), k = clamp(p.muzzle / 0.05, 0, 1), pull = 7 - k * 5;
      const h = [near[0] + ca * 9, near[1] + 6 + sa * 5 + sway], hb = [h[0] - ca * pull, h[1] - sa * pull];
      arm(off, hb, -fs); arm(near, h, fs); caps();
      const e1 = [h[0] + Math.cos(a - 1.25) * 10, h[1] + Math.sin(a - 1.25) * 10], e2 = [h[0] + Math.cos(a + 1.25) * 10, h[1] + Math.sin(a + 1.25) * 10];
      ctx.strokeStyle = '#5a3420'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h[0] - ca * 3, h[1] - sa * 3, 11, a - 1.1, a + 1.1); ctx.stroke();
      ctx.strokeStyle = '#c8955a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(h[0] - ca * 3, h[1] - sa * 3, 11, a - 1.1, a + 1.1); ctx.stroke();
      ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.lineTo(hb[0], hb[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke();
      if (k < 0.5) { ctx.strokeStyle = '#e8d0a0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hb[0], hb[1]); ctx.lineTo(h[0] + ca * 7, h[1] + sa * 7); ctx.stroke(); }
      hand(hb); hand(h);
    } else if (dw === 'staff') { // a tall staff (or a short wand) with a glowing gem on top
      const a = aimed ? p.aim : flip ? Math.PI : 0, ca = Math.cos(a), k = clamp(p.muzzle / 0.06, 0, 1), L = this.wpn.short ? 11 : 22, ho = hang(off, -fs);
      const h = [near[0] + ca * (6 + 3 * k), near[1] + 6 + Math.sin(a) * 3 + sway], top = [h[0] + ca * (4 + 3 * k), h[1] - L * 0.75], bot = [h[0] - ca * 2, h[1] + L * 0.3];
      arm(off, ho, -fs); arm(near, h, fs); caps(); hand(ho);
      ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bot[0], bot[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
      ctx.strokeStyle = '#94603a'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(bot[0], bot[1]); ctx.lineTo(top[0], top[1]); ctx.stroke();
      const c = this.wpn.color;
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = c + '66'; ctx.beginPath(); ctx.arc(top[0], top[1] - 2, 4 + k * 3 + Math.sin(this.time * 6) * 0.8, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = c; ctx.fillRect(top[0] - 2, top[1] - 4, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(top[0] - 1, top[1] - 4, 1.5, 1.5);
      hand(h);
    } else if (dw === 'palm') { // energy powers: both palms push toward the aim, a glowing ball between them
      const a = this.target || this.ultFx || this.mAim !== null ? p.aim : flip ? Math.PI : 0, k = clamp(p.muzzle / 0.06, 0, 1), ca = Math.cos(a), sa = Math.sin(a), ext = 8 + 4 * k;
      const cx = p.x + ca * ext, cy = shY + 7 + sa * ext * 0.6 + sway * 0.5, h1 = [cx - sa * 3 - ca * 2, cy + ca * 2], h2 = [cx + sa * 3 - ca * 2, cy - ca * 2];
      arm(off, h1, -fs); arm(near, h2, fs); caps();
      const bx = cx + ca * 4, by = cy + sa * 3, c = this.wpn.color;
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = c + '77'; ctx.beginPath(); ctx.arc(bx, by, 4.5 + k * 3 + Math.sin(this.time * 12), 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 1.8 + k, 0, TAU); ctx.fill();
      hand(h1); hand(h2);
    } else if (dw === 'gun2') { // a shotgun in each hand, grip in the fist
      const a = p.aim, ys = Math.cos(a) < 0 ? -1 : 1, c = Math.cos(a), s = Math.sin(a), kick = p.muzzle > 0 ? 1.5 : 0;
      for (const [sh, side, f, dy] of [[off, -fs, 0.7, 11], [near, fs, 1, 5]]) { // off gun lower, behind the hip, so both barrels show
        const h = [sh[0] + c * 7 * f - c * kick, sh[1] + dy + s * 4 - s * kick];
        arm(sh, h, side); drawGun(ctx, h[0] + c * 3 + s * 3 * ys, h[1] + s * 3 - c * 3 * ys, a, p.muzzle > 0, this.gunLook()); hand(h);
        if (side !== fs && !behind) body(); // the off-hand gun sits behind the torso
        else caps();
      }
    } else if (dw === 'fists') {
      const a = aimed ? p.aim : flip ? Math.PI : 0, fury = this.ultFx && this.ultFx.k === 'fury', ca = Math.cos(a), sa = Math.sin(a);
      const cx = p.x, cy = shY + 5, maxR = ARM_UP + ARM_FORE + 4;
      // the fist punching less is drawn first; side 1/-1 is the fist on the right/left of the aim line
      const fists = [];
      for (const side of [p.punchSide === 1 ? -1 : 1, p.punchSide]) {
        // a punch snaps out in the first 30% and eases back; the haymaker throws both fists
        const punching = p.punch > 0 && (side === p.punchSide || p.fin), u = clamp(1 - p.punch / p.punchT0, 0, 1), k = punching ? (u < 0.3 ? u / 0.3 : 1 - (u - 0.3) / 0.7 * 0.8) : 0;
        const right = ca * side < 0 || (Math.abs(ca) < 0.2 && side * sa > 0), sh = right ? [p.x + SHOULDER_X, shY] : [p.x - SHOULDER_X, shY];
        let fx, fy;
        if (punching) { const ext = (fury ? 22 : p.fin ? 23 : 19) * (0.45 + 0.55 * k); fx = cx + ca * ext - sa * side * 2; fy = cy + sa * ext * 0.8 + ca * side * 2; }
        else { fx = sh[0] + ca * 5; fy = sh[1] + 8 + sa * 3 + (side === 1 ? sway : -sway); } // guard up by the chest
        const dx = fx - sh[0], dy = fy - sh[1], d = Math.hypot(dx, dy); // cross punches stop at full reach
        if (d > maxR) { fx = sh[0] + dx / d * maxR; fy = sh[1] + dy / d * maxR; }
        arm(sh, [fx - ca * 4, fy - sa * 4], right ? 1 : -1);
        fists.push([fx, fy, punching ? k : 0]);
      }
      caps(); for (const [fx, fy, k] of fists) drawFist(ctx, fx, fy, a, k, this.wpn.fist);
    } else if (dw === 'hammer') {
      const idle = flip ? -Math.PI / 2 - 0.7 : -Math.PI / 2 + 0.7, k = clamp(p.swing / 0.25, 0, 1);
      const raised = flip ? -Math.PI / 2 + 0.9 : -Math.PI / 2 - 0.9, wk = 1 - clamp(p.windT / 0.14, 0, 1); // wind-up: hammer pulled back overhead
      const ha = p.mv ? (flip ? -2.4 : -0.7) : p.windT > 0 ? lerp(idle, raised, wk) : lerp(idle, p.aim, k);
      const hx = p.x + Math.cos(ha) * 2, hy2 = hy - 10 + Math.sin(ha) * 2 + sway * 0.5; // the grip circles the chest
      const lo = grip(off, hx, hy2, ha, 0, 4), hi = grip(near, hx, hy2, ha, 5, 11);
      arm(off, lo, -fs); arm(near, hi, fs); caps(); drawHammer(ctx, hx, hy2, ha, this.wpn.bell, this.wpn.stick); hand(lo); hand(hi);
    } else { // two-handed gun: back hand on the drum, front hand under the barrels
      const a = p.aim, L = (this.wpn.gun && this.wpn.gun.len) || 1, ys = Math.cos(a) < 0 ? -1 : 1, kick = p.muzzle > 0 ? 1 : 0;
      const gx = p.x + 4 * fs - Math.cos(a) * kick, gy = hy - 11 - Math.sin(a) * kick;
      const rear = grip(off, gx, gy, a, -4 * L, 0, 4.5 * ys), front = grip(near, gx, gy, a, 4 * L, 10 * L, 3.5 * ys);
      arm(off, rear, -fs); arm(near, front, fs); caps();
      if (this.wpn.mega) { const f = this.time * 14; for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5; ctx.fillStyle = i % 2 ? '#ff7a1a' : '#ffcf4a'; const q = 4 + i * 6, w = 3 + Math.sin(f + i * 2) * 2; ctx.fillRect(gx + Math.cos(a) * q - w / 2, gy + Math.sin(a) * q - 9 - w - (f * 2 + i * 3) % 5, w, w + 3); } ctx.globalAlpha = 1; } // always a little bit on fire
      if (this.wpn.five) { for (const o of [-2, 2, -1, 1]) drawGun(ctx, gx - Math.sin(a) * o * 4.5, gy + Math.cos(a) * o * 4.5, a + o * 0.17, p.muzzle > 0, this.gunLook()); } // the other four
      drawGun(ctx, gx, gy, a, p.muzzle > 0, this.gunLook());
      hand(rear); hand(front);
    }
  }
  drawEnemy(ctx, e, t) {
    const t0 = this.time;
    const flip = this.p.x < e.x;
    const bob = e.fly ? Math.sin(t * 5 + e.id) * 2 : 0;
    const fr = Math.floor(t * (e.fly ? 10 : 6) + e.id) % 2;
    if (e.arena) return drawArenaBoss(this, ctx, e, t);
    if (e.shadow) return drawShadow(this, ctx, e, t);
    if (e.champ) return drawChamp(this, ctx, e, t);
    if (e.jg) return drawJungler(this, ctx, e, t);
    if (e.prop) return e.ln ? drawLaneProp(this, ctx, e, t) : e.clash ? drawClashProp(this, ctx, e, t) : e.root ? drawRoot(this, ctx, e, t) : drawPylon(this, ctx, e, t);
    if (e.boss) {
      if (e.enraged || e.phase >= 3) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,20,0.18)'; ctx.beginPath(); ctx.arc(e.x, e.y - 50, 60, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      if (drawBeast(this, ctx, e, t, e.win ? 0 : bob)) return drawStun(this, ctx, e, t);
      const fi = Math.floor(t * 4) % S[e.spr].f.length, A = ctx.globalAlpha;
      warpSprite(ctx, e, S[e.spr].f[fi][0], e.x, e.y - e.fly + bob, t, e.flash > 0);
      if (e.flash > 0) { ctx.globalAlpha = A * 0.55; warpSprite(ctx, e, S[e.spr].wf[fi][0], e.x, e.y - e.fly + bob, t, true); ctx.globalAlpha = A; } drawStun(this, ctx, e, t); // same pose, part white: you can still see him under constant fire
      return;
    }
    const y = e.y - (e.zs || 0);
    if (e.rift) {
      const k = 0.8 + Math.sin(t * 4) * 0.1;
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(160,60,255,0.25)'; ctx.beginPath(); ctx.ellipse(e.x, y - 14, 22 * k, 26 * k, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.beginPath(); ctx.ellipse(e.x, y - 14, 12, 16, 0, 0, TAU); ctx.clip(); ctx.fillStyle = e.flash > 0 ? '#fff' : '#1a0430'; ctx.fillRect(e.x - 14, y - 32, 28, 36);
      for (let i = 0; i < 4; i++) { ctx.strokeStyle = ['#c05aff', '#ff5aff', '#7a3aff', '#ffffff'][i]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, y - 14, 3 + i * 3.5, t * (3 + i) + i, t * (3 + i) + i + 3.8); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = '#3a1a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, y - 14, 13, 17, 0, 0, TAU); ctx.stroke();
    } else if (e.golden) {
      const st = e.stun > 0 || e.wake > 0;
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,210,60,${0.25 + Math.sin(t * 8) * 0.08})`; ctx.beginPath(); ctx.arc(e.x, y - 16, 22, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
      spr(ctx, 'golden', e.x, y, fr, flip, e.flash > 0);
      ctx.fillStyle = '#ffe14a'; ctx.beginPath(); ctx.moveTo(e.x - 6, y - 32); ctx.lineTo(e.x - 6, y - 38); ctx.lineTo(e.x - 3, y - 35); ctx.lineTo(e.x, y - 39); ctx.lineTo(e.x + 3, y - 35); ctx.lineTo(e.x + 6, y - 38); ctx.lineTo(e.x + 6, y - 32); ctx.fill();
      if (st) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, '💫', e.x + Math.sin(t * 6) * 6, y - 42); }
      else if (e.slowT > 0) { ctx.fillStyle = '#9ae0ff'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, 'SLOWED', e.x, y - 42); }
      return;
    } else {
      if (e.wind > 0) { // lunge telegraph: red wedge on the ground and a "!"
        const r0 = 30 + e.r * 2, k = 1 - e.wind / (e.type === 'brute' ? 0.6 : 0.42);
        ctx.globalAlpha = 0.18 + 0.3 * k; ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.moveTo(e.x, y); ctx.arc(e.x, y, r0 * (0.5 + 0.5 * k), e.la - 0.45, e.la + 0.45); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#ff3a2a'; ctx.font = 'bold 11px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, '!', e.x, y - e.fly - S[e.spr].h * e.scale - 6);
      }
      if (e.elite) { ctx.strokeStyle = `hsl(${(t * 200) % 360},100%,60%)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(e.x, y, e.r + 3, (e.r + 3) * 0.45, 0, 0, TAU); ctx.stroke(); }
      const frz = e.frz > t0;
      spr(ctx, e.spr, e.x, y - e.fly + bob, frz ? 0 : fr, flip, e.flash > 0 || (e.wind > 0 && Math.floor(t0 * 16) % 2 === 0), e.scale); if (this.enemies.length < 120) Lt.lit(ctx, e.spr, e.x, y - e.fly + bob, frz ? 0 : fr, flip, e.scale, e.flash > 0 ? 0 : 0.38, this.world.th.lava);
      if (frz) { ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; itext(ctx, e.hacked > t0 ? '💻' : '💫', e.x, y - e.fly - S[e.spr].h * e.scale - 2); }
      if (e.trait) drawTrait(this, ctx, e, y, y - e.fly - S[e.spr].h * e.scale);
      if (e.bounty) drawBountyMark(ctx, e, y, y - e.fly - S[e.spr].h * e.scale, t);
    }
    if (e.burnT > 0 && Math.random() < 0.15) this.spark(e.x, e.y - e.hy, 1, '#ff7a1a', 15, 0.3, 2, true, -40);
    if (e.hp < e.maxHp || e.elite || e.rift || e.v || e.trait) {
      const w = Math.max(10, e.r * 2.2), by = e.rift ? y - 36 : y - e.fly - S[e.spr].h * e.scale - 3, bh = e.v || e.elite ? 2 : 1;
      ctx.fillStyle = '#000'; ctx.fillRect(e.x - w / 2 - 1, by - 1, w + 2, bh + 2);
      ctx.fillStyle = e.rift ? '#c05aff' : e.elite ? '#ffcf3a' : e.bar || '#ff3a3a'; ctx.fillRect(e.x - w / 2, by, w * Math.max(0, e.hp / e.maxHp), bh);
    }
  }
}
