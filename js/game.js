// The run: 3 levels (4:30 kill-quota, 4:30 kill-quota, 10 min boss), cards, rage, ducks, Scorchmaw.
import { TAU, rand, pick, clamp, lerp, weighted, angDiff, isTouch, cv } from './util.js';
import { World, TS, LH } from './world.js';
import { CUT_AT, Cutscene } from './cutscene.js';
import { HellCut, BruteCut, CdCut } from './scenes.js';
import { spr, drawGun, S } from './sprites.js';
import { byId, offer, royalOffer, modOffer, COMBOS, TREE_BONUS, treeCount } from './cards.js';
import { ET, BOSSES, MODES } from './levels.js';
import { relicById, placeRelics, drawRelic, drawSedan, setDone, RELIC_SETS } from './relics.js';
import { applyMeta } from './meta.js';
import { updateEvents, EVENTS } from './events.js';
import { sfx, playMusic } from './audio.js';
import * as UI from './ui.js';
import { save, persist } from './save.js';
import { input, consume, clearFlags } from './input.js';
import { WEAPONS } from './weapons.js';
import { rollIngredient, INGREDIENTS, RARITY } from './kitchen.js';

const CAP = isTouch ? 150 : 230, PCAP = isTouch ? 260 : 520, CELL = 32;
const need = (l) => Math.floor(4 + l * 3 + Math.pow(l, 1.5));

function drawFist(ctx, x, y, a, ext) {
  ctx.save(); ctx.translate(x + Math.cos(a) * ext, y + Math.sin(a) * ext * 0.7); ctx.rotate(a);
  ctx.fillStyle = '#140404'; ctx.fillRect(-6, -5, 12, 10);
  ctx.fillStyle = '#5a5a6a'; ctx.fillRect(-5, -4, 10, 8); ctx.fillStyle = '#b8b8c8'; ctx.fillRect(-5, -4, 10, 2);
  ctx.fillStyle = '#ffcf4a'; ctx.fillRect(2, -4, 3, 8); ctx.fillStyle = '#2a2a34'; ctx.fillRect(-5, 2, 7, 2);
  ctx.restore();
}
function drawHammer(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#140404'; ctx.fillRect(-2, -2, 24, 4); ctx.fillRect(16, -9, 12, 18);
  ctx.fillStyle = '#6a4228'; ctx.fillRect(-1, -1, 22, 2);
  ctx.fillStyle = '#5a5a6a'; ctx.fillRect(17, -8, 10, 16); ctx.fillStyle = '#9a9ab0'; ctx.fillRect(17, -8, 10, 3); ctx.fillStyle = '#3a3a48'; ctx.fillRect(17, 5, 10, 3);
  ctx.fillStyle = '#c08aff'; ctx.fillRect(21, -3, 2, 6);
  ctx.restore();
}

let vignette = null;
function getVignette() {
  if (vignette) return vignette;
  const c = cv(320, 180), g = c.getContext('2d');
  const gr = g.createRadialGradient(160, 90, 50, 160, 90, 190);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,0,0,0.65)');
  g.fillStyle = gr; g.fillRect(0, 0, 320, 180);
  return (vignette = c);
}

export class Game {
  constructor(o) {
    this.o = o; this.tree = o.tree; this.brother = save.brother; this.mode = o.mode || 'hell'; this.heat = o.heat || 0;
    this.levels = MODES[this.mode].levels;
    this.owned = {}; this.w = { ducks: 0, flamers: 0, pound: 0, rockets: 0, grenade: 0, aura: 0, lightning: 0 };
    this.mod = { dmgDealt: 1, dmgTaken: 1, spawnMul: 1, xpMul: 1, duckRate: 1, eliteMul: 1, haste: 1, hpMul: 1, meteor: false, chests: false };
    this.slow = 1; this.extraDucks = 0; this.duckBonus = 0;
    this.p = {
      x: 0, y: 0, r: 6, hp: 100, maxHp: 100, speed: 74, dmgMul: 1, fireRate: 7, projectiles: 1, spread: 0.07, pierce: 0, crit: 0.05, critMul: 2,
      range: 190, pickup: 30, armor: 0, regen: 0, killHeal: 0, rageGain: 1, xpMul: 1, luck: 0, dashCd: 2.4, area: 1, burn: 0, explode: 0,
      lavaImmune: false, thorns: 0, rageDur: 7, baseDmg: 6, inv: 0, dashT: 0, dashCdT: 0, dvx: 0, dvy: 0, face: 1, aim: 0, fireT: 0, volleys: 0,
      walk: 0, muzzle: 0, lavaT: 0, psalm: false, unending: false, lv: 0, zs: 0, car: 0, burnBonus: 0, dragonDmg: 1, shots: 0,
      specMul: 1, specCdT: 0, ultGain: 1, punch: 0, punchSide: 1, swing: 0, hop: 0, mv: null,
    };
    this.weapon = WEAPONS[o.weapon] ? o.weapon : 'minigun'; this.wpn = WEAPONS[this.weapon]; this.wpn.base(this.p);
    this.ult = 0; this.ults = 0; this.ultFx = null; this.ings = {};
    this.lvl = 1; this.xp = 0; this.xpNeed = need(1); this.rage = 0; this.rageOn = false; this.rageT = 0;
    this.kills = 0; this.ducksRun = 0; this.levelDucks = 0; this.levelIdx = 0; this.infinite = false;
    this.particles = []; for (let i = 0; i < PCAP; i++) this.particles.push({ life: 0 }); this.pi = 0;
    this.texts = []; for (let i = 0; i < 40; i++) this.texts.push({ life: 0 }); this.ti = 0;
    this.pendingLv = 0; this.pendingChest = 0; this.busy = true; this.paused = false; this.time = 0; this.eid = 1;
    this.cam = { x: 0, y: 0 }; this.shake = 0; this.hurtFlash = 0; this.viewR = 400; this.dl = [];
    // starting kit by skill tree
    if (this.tree === 'lead') this.p.fireRate *= 1.15;
    if (this.tree === 'wrath') { this.p.maxHp += 30; this.p.hp += 30; this.w.pound = 1; }
    if (this.tree === 'fire') this.w.flamers = 1;
    this.queued = [o.blessing, o.meal].filter(Boolean);
    this.tierDisc = {}; this.scales = 0; this.eventsDone = 0; this.dragons = 0; this.bestExplore = 0; this.relicsRun = []; this.bonusOn = {};
    this.rerolls = 0; this.revives = 0; this.startRage = 0; this.heatDmg = 1; this.hideMap = false;
    applyMeta(this);
    const hs = MODES[this.mode].headStart;
    if (hs) { this.lvl = 1 + hs; this.xpNeed = need(this.lvl); this.pendingLv = hs; }
    this.cutQ = []; UI.clearBuffs();
  }
  has(id) { return !!this.owned[id]; }
  bonus(tree, at) { return !!this.bonusOn[tree + at]; }

  // ───────── flow ─────────
  async start() {
    UI.setAbilities(WEAPONS[this.weapon]);
    for (const id of this.queued) { const c = byId[id]; if (c) await this.take(c, true); }
    const n = this.levels.length;
    for (let i = 0; i < n; i++) {
      this.setupLevel(i);
      if (i === 0 && this.pedalboard) this.giveGuitar(true);
      await this.levelIntro(i);
      const r = await new Promise((res) => (this.levelResolve = res));
      if (r !== 'clear') return this.finish(r);
      if (i < n - 1) await this.interlude(i);
    }
    this.finish('win');
  }
  setupLevel(i) {
    this.levelIdx = i; this.L = this.levels[i]; this.t = 0;
    this.world = new World(this.L.theme ?? i, (Math.random() * 1e9) | 0);
    const p = this.p; p.x = this.world.spawnX; p.y = this.world.spawnY; this.cam.x = p.x; this.cam.y = p.y; p.lv = 0; p.zs = 0; p.car = 0;
    this.ev = null; this.evT = 45; this.lastEv = null; this.golden = null; this.goldMs = 30; this.exploreMs = 0; this.phoenixUsed = false; this.bossDone = false;
    this.rerollLeft = this.rerolls;
    if (this.startRage) this.rage = Math.min(100, this.rage + this.startRage);
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.rockets = []; this.nades = []; this.rings = []; this.bolts = []; this.meteors = []; this.duckBombs = [];
    this.ultFx = null; p.mv = null; p.hop = 0; p.sx = undefined;
    this.levelKills = 0; this.spawnAcc = 0; this.eliteT = 40; this.duckT = 6; this.meteorT = 3; this.levelDucks = 0; this.brutesDone = 0; this.shadowDone = false;
    this.boss = null; this.endTimer = 0; this.nXp = 0; this.target = null; this.targetT = 0;
    this.wt = { flamers: 1, flameOn: 0, flameTick: 0, pound: 1.5, rockets: 1, grenade: 1.5, aura: 0, lightning: 1 };
    const gw = (this.gw = Math.ceil(this.world.pw / CELL)), gh = (this.gh = Math.ceil(this.world.ph / CELL));
    this.grid = []; for (let k = 0; k < gw * gh; k++) this.grid.push([]);
    this.props = []; this.roomNow = null;
    this.setupRooms(i);
    this.world.reveal(p.x, p.y); this._rtx = -1;
    playMusic('run'); UI.bossBar(false);
  }
  setupRooms(i) {
    const W = this.world, rooms = W.rooms;
    const spot = (r, used) => {
      for (let k = 0; k < 40; k++) {
        const tx = r.x + 2 + ((Math.random() * (r.w - 4)) | 0), ty = r.y + 2 + ((Math.random() * (r.h - 4)) | 0);
        const key = tx + ',' + ty; if (used.has(key)) continue; used.add(key);
        return [tx * TS + 8, ty * TS + 12];
      }
      return [r.x * TS + r.w * 8, r.y * TS + r.h * 8];
    };
    rooms.forEach((r, n) => {
      const used = new Set(), cx = (r.x + r.w / 2) * TS, cy = (r.y + r.h / 2) * TS + 4;
      used.add(Math.floor(cx / TS) + ',' + Math.floor(cy / TS));
      const pots = 3 + ((Math.random() * 3) | 0);
      for (let k = 0; k < pots; k++) { const [x, y] = spot(r, used); this.props.push({ k: 'pot', x, y }); }
      if (i === 0 && n === 0 && !this.guitar) { this.props.push({ k: 'guitar', x: cx, y: cy }); r.guitar = true; return; }
      if (i === 1 && n === 0 && this.mode === 'hell') { this.props.push({ k: 'cd', x: cx, y: cy }); return; }
      const roll = Math.random();
      if (roll < 0.4) this.pickups.push({ k: 'chest', x: cx, y: cy, v: 1, mag: false, t: 0 });
      else if (roll < 0.7) this.props.push({ k: 'altar', x: cx, y: cy });
      else for (let k = 0; k < 3; k++) this.pickups.push({ k: 'duck', x: cx + (k - 1) * 12, y: cy + (k % 2) * 6, v: 1, mag: false, t: 0 });
    });
    placeRelics(this);
  }
  updateRooms(dt) {
    const p = this.p, r = this.world.roomAt(p.x, p.y);
    if (r && !r.found) {
      r.found = true; sfx.card();
      const n = this.world.rooms.filter((x) => x.found).length;
      UI.toast(`🗝️ Discovered: ${r.name} (${n}/${this.world.rooms.length})`);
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
        UI.banner('RAGE ALTAR', 'Your rage overflows. Press ' + (isTouch ? 'your face' : 'Q') + '!', 1800, 'rage');
      } else if (o.k === 'guitar' && d < 13) {
        this.props.splice(i, 1); this.burst(o.x, o.y - 12, 40, '#c08aff', 140, 0.9); this.ring(o.x, o.y, 70, '#c08aff');
        this.giveGuitar(false);
      } else if (o.k === 'relic' && d < 12 && this.world.hAt(o.x, o.y) === p.lv) {
        this.props.splice(i, 1); this.collectRelic(o.id, o.x, o.y);
      } else if (o.k === 'sedan' && d < 18 && p.lv === 0) {
        this.props.splice(i, 1); this.collectRelic('sedan', o.x, o.y); p.car = 10; sfx.honk();
        UI.banner('SILVER SEDAN', 'Floor it! Ram every demon for 10 seconds', 2400, 'win');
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
  giveGuitar(silent) {
    const p = this.p; if (this.guitar) return;
    this.guitar = true; this.wt.chord = 1.5; p.dmgMul *= 1.2;
    UI.addBuff('guitar', 'Black Telecaster: +20% damage, power chords blast nearby demons every 5s');
    if (silent) { UI.toast('🎛️ Pedalboard: the Black Telecaster is already in your hands'); return; }
    sfx.riff(); this.shake = 5;
    UI.banner('BLACK TELECASTER ACQUIRED', 'BUFF: +20% damage · power chords blast nearby demons', 3000, 'inf');
  }
  collectRelic(id, x, y) {
    const r = relicById[id], first = !save.relics[id];
    save.relics[id] = (save.relics[id] || 0) + 1; persist();
    r.apply(this, this.p); this.p.hp = Math.min(this.p.hp, this.p.maxHp); this.relicsRun.push(id);
    sfx.relic(); this.shake = 4; this.burst(x, y - 8, 30, '#ffe07a', 120, 0.8); this.ring(x, y, 60, '#ffe07a');
    UI.banner(`${first ? 'NEW RELIC! ' : ''}${r.icon} ${r.name.toUpperCase()}`, r.desc + (first ? ' · added to the Garage shelf' : ''), 2600, 'win');
    if (first && setDone(r.cat)) setTimeout(() => UI.banner(`SET COMPLETE: ${RELIC_SETS[r.cat].name.toUpperCase()}`, RELIC_SETS[r.cat].desc, 3400, 'inf'), 2700);
  }
  checkExplore() {
    const e = this.world.explored, p = this.p; this.bestExplore = Math.max(this.bestExplore, e);
    const ms = [0.4, 0.7, 0.9];
    if (this.exploreMs >= ms.length || e < ms[this.exploreMs]) return;
    const k = this.exploreMs++;
    sfx.level(); this.ring(p.x, p.y, 60, '#9ae0ff');
    if (k === 0) { this.pickups.push({ k: 'chest', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); UI.banner('🗺️ 40% EXPLORED', 'Explorer\'s chest!', 1800, 'win'); }
    else if (k === 1) { for (let n = 0; n < 2; n++) this.pickups.push({ k: 'scale', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); UI.banner('🗺️ 70% EXPLORED', '+2 dragon scales', 1800, 'win'); }
    else { for (let n = 0; n < 3; n++) this.pickups.push({ k: 'scale', x: p.x, y: p.y, v: 1, mag: true, t: 0 }); this.heal(p.maxHp, true); UI.banner('🗺️ 90% EXPLORED · CARTOGRAPHER', '+3 dragon scales, full heal', 2200, 'win'); }
  }
  note(x, y) { const T = this.texts[this.ti]; this.ti = (this.ti + 1) % this.texts.length; T.x = x; T.y = y; T.s = pick(['♪', '♫', '♬']); T.c = '#d8b0ff'; T.big = true; T.life = 0.9; T.z = this.p.zs; }
  async levelIntro(i) {
    this.busy = true;
    if (i === 0 && this.mode === 'hell') await this.playCut(new HellCut());
    const L = this.L;
    const sub = L.golden ? 'The Golden Demon is 1.4× faster than you. Shoot it to slow it, stomp/rage to stun it, dash through it.'
      : L.boss ? (this.mode === 'dragons' ? `${BOSSES[L.boss].short} arrives in seconds. ∞ combo pieces can drop here.` : '10 minutes. Something big lives here. ∞ combo pieces can drop here.')
      : `Slay ${L.quota} demons · Climb the stairs · Hunt for relics`;
    UI.banner(L.golden ? 'GOLDEN CHASE' : `LEVEL ${i + 1}: ${L.name.toUpperCase()}`, sub, 2800);
    if (i === 0 && !save.seenStairs) { setTimeout(() => UI.toast('⛰️ Stairs lead up onto plateaus. High ground = +25% damage'), 6500); save.seenStairs = true; }
    if (i === 0 && !save.seenRunTip) {
      await UI.say('dacius', isTouch ? 'Left thumb moves. The minigun aims itself. Fill the RAGE meter, then hit my face.' : 'WASD to move. The minigun aims itself. SPACE to dash. Fill RAGE, then press Q.');
      save.seenRunTip = true;
    }
    if (i === 0 && !save.seenAbil) { setTimeout(() => UI.toast(isTouch ? `${WEAPONS[this.weapon].spec.icon} Special button · ${WEAPONS[this.weapon].ult.icon} Ultimate fills as you slay demons` : `F = ${WEAPONS[this.weapon].spec.name} · R = ${WEAPONS[this.weapon].ult.name} (fills as you slay)`), 4500); save.seenAbil = true; }
    if (i === 0 && !this.guitar && this.mode === 'hell') setTimeout(() => UI.toast('🎸 Rumour says a black guitar is hidden in a room nearby…'), 3500);
    if (i === 1 && this.mode === 'hell') setTimeout(() => UI.toast('💿 Somebody left a David C CD in one of these rooms…'), 3500);
    const m = await UI.chooseCard({ title: 'Hell Deals You a Card', sub: 'Every level starts with a modifier. Pick your poison.', cards: modOffer(this, 2) });
    await this.take(m);
    this.busy = false;
  }
  async interlude(i) {
    this.busy = true;
    const lines = this.mode === 'dragons'
      ? (i === 0 ? [['queen', 'One dragon down! Frostfang stirs in the Citadel crypts. Colder fire, meaner temper.']] : [['princess', 'AURUM! The golden one! It has SO many ducks in its hoard!'], ['queen', 'The last and the greatest. End this, champion.']])
      : i === 0
        ? [['princess', 'Dacius! The garden felt you rage from up here! Mama and I picked you a card.'], ['queen', 'The Citadel is next. Bones, banners and… something with wings. Choose wisely, champion.']]
        : [['queen', 'Champion. The scouts confirm it. There are dragons. Here are 3 dragon scales for your courage.'], ['princess', 'BIG dragons. And the Court Wizard hides down there, the ∞ combo pieces only show up in the dragon lair! Bring the ducks home!']];
    if (this.mode === 'hell' && i === 1) this.scales += 3;
    await UI.sayAll(lines);
    const c = await UI.chooseCard({ title: 'Royal Boon', sub: `${UI.QUEEN} & ${UI.PRINCESS} send a card from the garden.`, cards: royalOffer(this, 3) });
    await this.take(c);
    this.heal(this.p.maxHp * 0.4, true);
    this.busy = false;
  }
  finish(r) {
    this.busy = true;
    this.bestExplore = Math.max(this.bestExplore, this.world ? this.world.explored : 0);
    this.o.onEnd({ result: r, mode: this.mode, tree: this.tree, heat: this.heat, ducks: this.ducksRun, kills: this.kills, lvl: this.lvl, level: this.levelIdx + 1, levels: this.levels.length,
      infinite: this.infinite, scales: this.scales, events: this.eventsDone, explore: this.bestExplore, relics: this.relicsRun, dragons: this.dragons, time: this.L && this.L.golden ? this.t : 0,
      weapon: this.weapon, ults: this.ults, mealRar: this.o.mealRar, ings: Object.entries(this.ings) });
  }
  async take(c, silent) {
    this.owned[c.id] = (this.owned[c.id] || 0) + 1;
    c.apply(this, this.p);
    this.p.hp = Math.min(this.p.hp, this.p.maxHp);
    if (c.tree) for (const b of TREE_BONUS[c.tree]) {
      const key = c.tree + b.at;
      if (this.bonusOn[key] || treeCount(this, c.tree) < b.at) continue;
      this.bonusOn[key] = true; if (b.apply) b.apply(this, this.p);
      if (silent) UI.toast(`${b.icon} Tree bonus: ${b.name}`); else { sfx.infinite(); UI.banner(`${b.icon} TREE BONUS: ${b.name.toUpperCase()}`, b.desc, 2800, 'inf'); }
    }
    if (!this.infinite) for (const cb of COMBOS) if (this.has(cb.a) && this.has(cb.b)) {
      this.infinite = true; this.combo = cb; UI.infBadge(true);
      await UI.infinite(cb);
      UI.banner('∞ INFINITE DAMAGE ∞', cb.name, 2600, 'inf');
      break;
    }
  }
  async doLevelUp() {
    this.busy = true;
    const cards = offer(this, 3 + this.p.luck);
    const c = await UI.chooseCard({ title: `Level ${this.lvl - this.pendingLv + 1}!`, sub: this.brother ? '🤜🤛 BROTHER mode: combo pieces in every hand' : 'Pick a card', cards, levels: cards.map((x) => this.owned[x.id] || 0), reroll: this.rerollFn(0) });
    await this.take(c); clearFlags();
    this.pendingLv--; this.busy = false;
  }
  async doChest() {
    this.busy = true;
    const cards = offer(this, 3 + this.p.luck, 2);
    const c = await UI.chooseCard({ title: 'Treasure Chest!', sub: 'A demon was hoarding this. Better odds inside.', cards, levels: cards.map((x) => this.owned[x.id] || 0), reroll: this.rerollFn(2) });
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
      muted: save.muted,
      onResume: () => this.togglePause(),
      onQuit: () => { this.paused = false; UI.closePanel(); if (this.levelResolve) this.levelResolve('quit'); },
      onMute: () => this.o.toggleMute(),
    });
  }
  endLevel(r) {
    if (this.endTimer > 0) return;
    this.endTimer = r === 'clear' ? 2 : 2.4; this.endResult = r;
    if (r === 'caught') { UI.banner('CAUGHT!', `The Golden Demon drags you back to the garden · survived ${Math.floor(this.t)}s`, 2400, 'dead'); this.burst(this.p.x, this.p.y - 10, 60, '#ffd23a', 160, 1.2); sfx.roar(); }
    else if (r === 'dead') { UI.banner('DACIUS HAS FALLEN', 'The ducks will remember you.', 2400, 'dead'); this.burst(this.p.x, this.p.y - 10, 60, '#ff4a1a', 160, 1.2); sfx.boom(); }
    else {
      UI.banner(this.L.boss ? `${BOSSES[this.L.boss].short} SLAIN!` : this.levelKills >= this.L.quota ? 'QUOTA SMASHED!' : 'LEVEL CLEAR!', this.L.boss ? 'The garden is saved. Probably.' : this.levelKills >= this.L.quota ? `${this.L.quota} demons sent home crying` : 'The portal opens… the ducks are safe for now', 2200, 'win');
      for (const e of this.enemies) { e.dead = true; this.burst(e.x, e.y - 6, 4, '#ffcf4a', 60, 0.5); }
      this.enemies.length = 0; this.ebullets.length = 0;
      for (const k of this.pickups) k.mag = true;
    }
  }

  // ───────── update ─────────
  update(dt) {
    this.time += dt;
    if (this.paused) return;
    if (this.cut) {
      if (this.cut.update(dt)) { const c = this.cut; this.cut = null; document.body.classList.remove('cut'); if (c.onDone) c.onDone(); }
      return;
    }
    if (this.busy) return;
    if (this.cutQ.length && this.endTimer <= 0) { const q = this.cutQ.shift(); this.playCut(q.make()).then(q.done); return; }
    if (this.pendingLv > 0) { this.doLevelUp(); return; }
    if (this.pendingChest > 0) { this.doChest(); return; }
    const p = this.p;
    if (this.endTimer > 0) {
      this.endTimer -= dt;
      this.updatePickups(dt); this.updateParticles(dt);
      if (this.endTimer <= 0) { this.busy = true; this.levelResolve(this.endResult); }
      return;
    }
    this.t += dt;
    this.updatePlayer(dt);
    this.world.flow(p.x, p.y);
    this.buildGrid();
    this.updateSpawns(dt);
    this.updateEnemies(dt);
    this.updateWeapons(dt);
    this.updateBullets(dt);
    this.updateEBullets(dt);
    this.updatePickups(dt);
    this.updateRooms(dt);
    updateEvents(this, dt);
    this.updateParticles(dt);
    this.world.updateFx(dt, this.cam.x - 320, this.cam.y - 200, 640, 400);
    if (!this.L.boss && !this.L.golden && (this.t >= this.L.dur || this.levelKills >= this.L.quota)) this.endLevel('clear');
    if (this.L.boss && this.boss && this.t >= this.L.dur && !this.boss.enraged) {
      this.boss.enraged = true; UI.banner(`${BOSSES[this.L.boss].short} ENRAGES`, 'Out of time. Kill it NOW.', 2600, 'dead'); sfx.roar(); this.shake = 8;
    }
    UI.hud(this);
  }
  updatePlayer(dt) {
    const p = this.p, hs = this.mod.haste * (this.rageOn ? 1.2 : 1) * (p.car > 0 ? 1.9 : 1);
    const mx = input.mx, my = input.my;
    this.zHint = p.zs;
    if (consume('map')) this.hideMap = !this.hideMap;
    if (consume('dash') && p.dashCdT <= 0 && !p.mv) {
      const l = Math.hypot(mx, my);
      const dx = l ? mx / l : Math.cos(p.aim), dy = l ? my / l : Math.sin(p.aim);
      p.dashT = 0.18; p.dashCdT = p.dashCd; p.dvx = dx; p.dvy = dy; p.dashId = (p.dashId || 0) + 1; sfx.dash();
    }
    if (p.mv) { // scripted movement: Rocket Uppercut, Leap Slam
      const m = p.mv; m.t -= dt;
      this.world.move(p, m.vx * dt, m.vy * dt);
      if (m.hop) p.hop = Math.sin(Math.PI * clamp(1 - m.t / m.T, 0, 1)) * 26;
      if (m.tick) m.tick();
      if (m.t <= 0) { p.mv = null; p.hop = 0; m.end(); }
    } else if (p.dashT > 0) {
      p.dashT -= dt; this.world.move(p, p.dvx * 300 * dt, p.dvy * 300 * dt);
      this.spark(p.x, p.y - 10, 1, '#ff8a4a', 0, 0.25, 3, true);
      if (this.bonus('wrath', 3)) this.near(p.x, p.y, 20, (e) => {
        if (e.dashHit === p.dashId || e.golden || Math.hypot(e.x - p.x, e.y - p.y) > e.r + 10) return;
        e.dashHit = p.dashId; this.hurt(e, 30 + this.lvl * 4, { kb: 200, kbA: Math.atan2(p.dvy, p.dvx) }); this.burst(e.x, e.y - 6, 5, '#ffd7a0', 80, 0.4);
      });
    } else this.world.move(p, mx * p.speed * hs * dt, my * p.speed * hs * dt);
    p.dashCdT -= dt; p.inv -= dt; p.muzzle -= dt; p.specCdT -= dt; p.punch -= dt; p.swing -= dt;
    if (consume('spec') && p.specCdT <= 0 && !p.mv && p.car <= 0) this.special();
    if (consume('ult') && this.ult >= 100 && !this.ultFx) this.ultimate();
    this.updateUlt(dt);
    this.world.collide(p);
    p.zs = lerp(p.zs, this.world.zAt(p.x, p.y, p.lv), 1 - Math.exp(-dt * 18));
    if (p.lv > 0 && !this.hgTip) { this.hgTip = true; UI.toast('⛰️ HIGH GROUND: +25% damage to demons below, +20% range'); }
    if (mx || my) { p.walk += dt * 9; if (Math.abs(mx) > 0.1) p.face = mx > 0 ? 1 : -1; }
    // the Silver Sedan
    if (p.car > 0) {
      p.car -= dt;
      if (Math.random() < 0.5) this.spark(p.x - p.face * 14, p.y - 3, 1, '#aaa', 20, 0.5, 3, false, -10);
      this.near(p.x, p.y, 30, (e) => {
        if (e.golden || (e.carT || 0) > this.time || Math.hypot(e.x - p.x, e.y - p.y) > e.r + 15) return;
        e.carT = this.time + 0.35; this.hurt(e, 45 + this.lvl * 5, { kb: 240 }); sfx.smash();
      });
      if (p.car <= 0) { UI.toast('🚗 The sedan ran out of gas. Back on foot!'); this.burst(p.x, p.y - 6, 20, '#c8ccd4', 90, 0.6); }
    }
    if (this.bonus('wrath', 9) && p.hp < p.maxHp * 0.35) this.heal(4 * dt, true);
    // lava
    if (this.world.tileAt(p.x, p.y) === 1 && p.dashT <= 0 && !p.mv && p.car <= 0) {
      if (p.lavaImmune) this.heal(3 * dt, true);
      else { p.lavaT -= dt; if (p.lavaT <= 0) { p.lavaT = 0.5; this.damagePlayer(4, true); } }
      if (Math.random() < 0.3) this.spark(p.x + rand(-5, 5), p.y, 1, '#ffb02e', 20, 0.4, 2, true, -40);
    }
    if (p.regen) this.heal(p.regen * dt, true);
    // rage
    if (consume('rage') && this.rage >= 100 && !this.rageOn) {
      this.rageOn = true; this.rageT = p.rageDur; this.rage = 0; sfx.rage(); this.shake = 6;
      UI.banner('RAAAAAGE!', '', 1200, 'rage');
      this.ring(p.x, p.y, 90 * p.area, '#ff6a1a'); this.aoe(p.x, p.y, 90 * p.area, 30, 160);
      if (this.golden && Math.hypot(this.golden.x - p.x, this.golden.y - p.y) < 140) this.golden.stun = 2.5;
    }
    if (this.rageOn) {
      this.rageT -= dt;
      for (const sx of [-6, 6]) if (Math.random() < 0.8) this.spark(p.x + sx, p.y - 19, 1, Math.random() < 0.5 ? '#ffcf4a' : '#ff5a1a', 30, 0.45, 3, true, -90);
      this.wt.rageAura = (this.wt.rageAura || 0) - dt;
      if (this.wt.rageAura <= 0) { this.wt.rageAura = 0.3; this.aoe(p.x, p.y, 38 * p.area * (this.bonus('wrath', 6) ? 1.5 : 1), 10, 0); }
      if (this.rageT <= 0) { this.rageOn = false; if (p.unending) this.rage = 50; }
    }
    // camera
    const k = 1 - Math.exp(-dt * 8);
    this.cam.x = lerp(this.cam.x, p.x, k); this.cam.y = lerp(this.cam.y, p.y - 8 - p.zs, k);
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
  hpMul() { return (this.L.hpm || 1) * (1 + Math.min(this.t, 300) / 300 * 1.2) * this.mod.hpMul; }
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
  spawnEnemy(type, x, y, elite = false) {
    const d = ET[type], hm = this.hpMul() * (elite ? 8 : 1);
    const sc = elite ? 1.4 : 1;
    const e = {
      id: this.eid++, type, spr: d.spr, x, y, r: d.r * sc, hp: d.hp * hm, maxHp: d.hp * hm, spd: d.spd * (elite ? 0.9 : 1) * rand(0.88, 1.12),
      dmg: d.dmg * (1 + Math.log2(this.L.hpm || 1) * 0.3) * (elite ? 1.5 : 1) * this.heatDmg, xp: d.xp * (elite ? 14 : 1), fly: d.fly || 0, elite, scale: sc, scaleDrop: (d.scale || 0) + (elite ? 0.3 : 0),
      kx: 0, ky: 0, flash: 0, hitCd: 0, burnT: 0, burnDps: 0, burnTick: 0, dk: 0, shoot: d.shoot || 0, shootT: d.shoot ? rand(1, d.shoot) : 0, ducks: 0,
    };
    e.hy = S[d.spr].h * sc * 0.45 + e.fly;
    e.lv = this.world.hAt(x, y); e.zs = this.world.zAt(x, y, e.lv);
    this.enemies.push(e);
    return e;
  }
  updateSpawns(dt) {
    const L = this.L, t = this.t;
    let rate = L.rate(t) * this.mod.spawnMul;
    if (this.boss) rate *= 0.45;
    this.spawnAcc += rate * dt;
    const table = L.spawns(t).filter((s) => s[1] > 0);
    while (this.spawnAcc >= 1) {
      this.spawnAcc--;
      if (this.enemies.length >= CAP) { this.spawnAcc = 0; break; }
      const type = weighted(table, (s) => s[1])[0];
      const pos = this.spawnPos(!!ET[type].fly);
      if (pos) this.spawnEnemy(type, pos[0], pos[1]);
    }
    // elites
    this.eliteT -= dt * this.mod.eliteMul;
    if (this.eliteT <= 0) {
      this.eliteT = 45;
      const type = pick(table)[0], pos = this.spawnPos(!!ET[type].fly);
      if (pos) { const e = this.spawnEnemy(type, pos[0], pos[1], true); e.ducks = 1; }
    }
    // duck-thief brutes
    if (L.brutes && this.brutesDone < L.brutes.length && t >= L.brutes[this.brutesDone]) {
      this.brutesDone++;
      const pos = this.spawnPos(false);
      if (pos) {
        const e = this.spawnEnemy('brute', pos[0], pos[1], true); e.ducks = 3; e.chest = true;
        if (!this.bruteCutDone) { this.bruteCutDone = true; this.queueCut(() => new BruteCut()); }
        else { UI.banner('DUCK THIEF BRUTE!', 'It has 3 of your golden ducks', 2000); sfx.roar(); }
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
    if (L.boss && !this.boss && !this.bossDone && t >= L.bossAt) this.spawnBoss();
    // golden chase
    if (L.golden) {
      if (!this.golden && t >= 4) this.spawnGolden();
      if (t >= this.goldMs) {
        const big = this.goldMs % 60 === 0; this.goldMs += 30; this.scales += 1;
        if (big) this.pickups.push({ k: 'chest', x: this.p.x, y: this.p.y, v: 1, mag: true, t: 0 });
        UI.banner(`⏱ ${Math.floor(t)}s SURVIVED`, big ? '+1 dragon scale · treasure chest' : '+1 dragon scale', 1500, 'win'); sfx.level();
      }
    }
  }
  spawnGolden() {
    const W = this.world, p = this.p; let pos = null;
    for (let k = 0; k < 60 && !pos; k++) {
      const a = rand(TAU), d = rand(240, 330), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, i = W.idx(x, y);
      if (i >= 0 && W.dist[i] !== 65535 && W.g[i] === 0) pos = [x, y];
    }
    pos = pos || this.spawnPos(false); if (!pos) return;
    const e = this.spawnEnemy('brute', pos[0], pos[1]);
    Object.assign(e, { golden: true, spr: 'golden', hp: 1e15, maxHp: 1e15, xp: 0, r: 9, dmg: 0, stun: 0, slowT: 0, wake: 1.6, ducks: 0 });
    this.golden = e; sfx.roar(); this.shake = 6;
    UI.banner('THE GOLDEN DEMON HUNTS YOU', '1.4× your speed · bullets slow it · stomps & rage stun it · dash through it', 3200, 'dragon');
  }
  updateGolden(e, dt) {
    const p = this.p, W = this.world;
    e.stun -= dt; e.slowT -= dt; e.wake -= dt;
    e.zs = lerp(e.zs, W.zAt(e.x, e.y, e.lv), Math.min(1, dt * 18));
    if (e.stun > 0 || e.wake > 0) { if (Math.random() < 0.3) this.spark(e.x + rand(-8, 8), e.y - 22, 1, '#ffe07a', 20, 0.5, 2, true, -30); return; }
    const ps = p.speed * this.mod.haste * (this.rageOn ? 1.2 : 1) * (p.car > 0 ? 1.9 : 1);
    const s = ps * 1.4 * (e.slowT > 0 ? 0.5 : 1);
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, fi = W.flowAt(e.x, e.y);
    let vx, vy;
    if (fi >= 0 && d > 18) { vx = W.fx[fi]; vy = W.fy[fi]; } else { vx = dx / d; vy = dy / d; }
    e.x += vx * s * dt; e.y += vy * s * dt; W.collide(e);
    if (Math.random() < 0.4) this.spark(e.x + rand(-6, 6), e.y - rand(4, 24), 1, '#ffd23a', 15, 0.5, 2, true, -20);
    if (d < e.r + p.r + 1 && Math.abs(e.zs - p.zs) < 8 && p.dashT <= 0 && !p.mv && !this.o.god && this.endTimer <= 0) this.endLevel('caught');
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
  spawnBoss() {
    const p = this.p;
    const cfg = BOSSES[this.L.boss], hp = cfg.hp * (1 + 0.25 * this.heat);
    const e = this.spawnEnemy('whelp', clamp(p.x, 120, this.world.pw - 120), Math.max(80, p.y - 230));
    Object.assign(e, { type: 'dragon', spr: cfg.spr, cfg, boss: true, r: 24, hp, maxHp: hp, dmg: cfg.dmg * this.heatDmg, fly: 24, hy: 54, state: 'enter', st: 0, cool: 2, orb: 0, phase: 1, elite: false, scale: 1, shoot: 0, xp: 0, ang: 0, scaleDrop: 0 });
    this.boss = e;
    UI.bossBar(true, cfg.name);
    UI.banner(this.mode === 'dragons' ? cfg.short + ' DESCENDS' : 'WAIT… THERE ARE DRAGONS…', cfg.name, 3200, 'dragon');
    playMusic('boss'); sfx.roar(); this.shake = 10;
  }

  // ───────── enemies ─────────
  updateEnemies(dt) {
    const p = this.p, W = this.world, sl = this.slow * this.mod.haste;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash -= dt;
      if (e.boss) { this.updateDragon(e, dt); continue; }
      if (e.golden) { this.updateGolden(e, dt); continue; }
      if (e.rift) { this.updateRift(e, dt); continue; }
      let dx = p.x - e.x, dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      let vx, vy;
      const fi = e.fly ? -1 : W.flowAt(e.x, e.y);
      if (fi >= 0 && d > 20) { vx = W.fx[fi]; vy = W.fy[fi]; } else { vx = dx / d; vy = dy / d; }
      const s = e.spd * sl;
      e.x += (vx * s + e.kx) * dt; e.y += (vy * s + e.ky) * dt;
      e.kx *= 0.86; e.ky *= 0.86;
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
        if (e.hitCd <= 0) { this.damagePlayer(e.dmg); e.hitCd = 0.6; }
        if (p.thorns) this.hurt(e, p.thorns * dt, { noText: true, raw: true });
      }
      // burn
      if (e.burnT > 0) {
        e.burnT -= dt; e.burnTick -= dt;
        if (e.burnTick <= 0) { e.burnTick = 0.5; this.hurt(e, e.burnDps * 0.5, { color: '#ff9a3a' }); if (Math.random() < 0.6) this.spark(e.x, e.y - e.hy, 2, '#ff7a1a', 20, 0.4, 2, true, -50); }
      }
      // whelp fireballs
      if (e.shoot) { e.shootT -= dt; if (e.shootT <= 0) { e.shootT = e.shoot * rand(0.8, 1.2); if (d < 220) this.fireball(e.x, e.y - e.hy, Math.atan2(p.y - 8 - (e.y - e.hy), p.x - e.x), 105, e.dmg * 0.8, e.zs); } }
    }
    if (this.shadow) { this.shadow.t += dt; this.shadow.x += 260 * dt; if (this.shadow.t > 3.5) this.shadow = null; }
    // meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i]; m.t -= dt;
      if (m.t <= 0) {
        this.meteors.splice(i, 1);
        this.aoe(m.x, m.y, m.r, 40, 80); this.ring(m.x, m.y, m.r, '#ff8a2a'); this.burst(m.x, m.y, 14, '#ff6a1a', 110, 0.6); sfx.boom();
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
    e.st += dt;
    const f = e.hp / e.maxHp, ph = f < 0.3 ? 3 : f < 0.65 ? 2 : 1;
    if (ph > e.phase) {
      e.phase = ph; sfx.roar(); this.shake = 8; this.summon(e, 3 + ph * 2);
      UI.banner(`${e.cfg.short} IS ${ph === 2 ? 'ANGRY' : 'FURIOUS'}`, ph === 3 ? 'Meteors incoming!' : '', 1800, 'dragon');
    }
    const set = (s, cool) => { e.state = s; e.st = 0; if (cool) e.cool = cool; e.vn = 0; e.vt = 0; e.done = false; e.warn = 0; };
    const hover = (spd) => {
      e.orb += dt * 0.5;
      const tx = p.x + Math.cos(e.orb) * 120, ty = p.y - 60 + Math.sin(e.orb * 1.3) * 40;
      const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d, spd * dt);
      e.x += dx / d * s; e.y += dy / d * s;
    };
    const mouthX = e.x, mouthY = e.y - 52;
    switch (e.state) {
      case 'enter': hover(90); if (e.st > 2.5) set('idle', 1.5); break;
      case 'idle': {
        hover(70 * enr);
        if (e.st > e.cool / enr) {
          const M = e.cfg.moves, opts = [...M[1]];
          if (ph >= 2) opts.push(...M[2]);
          if (ph >= 3) opts.push(...M[3]);
          set(pick(opts));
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
        if (e.vt <= 0 && e.vn < 7) { e.vt = 0.25; e.vn++; this.meteor(p.x + rand(-70, 70), p.y + rand(-50, 50), e.dmg * 0.8); }
        if (e.st > 2.4) set('idle', 1.8);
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
  fireball(x, y, a, sp, dmg, z = 0) { if (this.ebullets.length < 300) this.ebullets.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg, life: 5, r: 4, z }); }
  meteor(x, y, dmg) { this.meteors.push({ x, y, t: 1.1, r: 30, dmg }); }

  // ───────── damage ─────────
  hurt(e, dmg, o = {}) {
    if (e.dead) return;
    if (e.golden) { e.slowT = 0.3; e.flash = 0.05; if ((o.kb || 0) >= 140) e.stun = Math.max(e.stun, 1); return; }
    let d = dmg;
    let crit = false;
    const p = this.p;
    if (!o.raw) {
      d *= p.dmgMul * (this.rageOn ? 2 : 1) * this.mod.dmgDealt;
      if (this.has('wizard')) d *= 1.5;
      if (!e.fly && !e.boss && p.lv > (e.lv || 0)) d *= 1.25; // high ground
      if (e.burnT > 0) d *= 1 + p.burnBonus + (this.bonus('fire', 3) ? 0.25 : 0);
      if (e.boss || e.type.startsWith('whelp')) d *= p.dragonDmg;
      if (this.bonus('wrath', 9) && p.hp < p.maxHp * 0.35) d *= 1.6;
      if (o.canCrit && (o.forceCrit || Math.random() < p.crit)) { d *= p.critMul; crit = true; }
    }
    if (this.infinite) d = Infinity;
    e.hp -= d; e.flash = 0.07;
    if (o.kb && !e.boss) { const a = o.kbA !== undefined ? o.kbA : Math.atan2(e.y - this.p.y, e.x - this.p.x); e.kx += Math.cos(a) * o.kb; e.ky += Math.sin(a) * o.kb; }
    if (!o.noText && (crit || this.infinite || Math.random() < 0.35 || e.boss)) this.text(e.x + rand(-4, 4), e.y - e.hy - 8, d, crit ? '#ffe23a' : o.color || '#fff', crit);
    if (!o.echo && this.has('mirror') && Math.random() < 0.15) this.hurt(e, dmg, { ...o, echo: true });
    if (e.hp <= 0) this.kill(e);
  }
  kill(e) {
    if (e.dead) return;
    e.dead = true; this.kills++; if (!e.boss) this.levelKills++;
    if (this.kills === CUT_AT && !this.cutDone) { this.cutDone = true; this.queueCut(() => new Cutscene(this), () => this.afterCut()); }
    const p = this.p;
    const bulletKill = this._bulletKill; this._bulletKill = false;
    if (!this.rageOn) this.rage = Math.min(100, this.rage + (e.elite ? 8 : 1.1) * p.rageGain);
    else if (p.unending) this.rageT = Math.min(p.rageDur, this.rageT + 0.06);
    if (!this.ultFx && this.ult < 100) {
      this.ult = Math.min(100, this.ult + (e.boss ? 100 : e.elite ? 6 : 1.1) * p.ultGain);
      if (this.ult >= 100) { sfx.infinite(); UI.toast(`${WEAPONS[this.weapon].ult.icon} ULTIMATE READY! ${isTouch ? 'Tap the glowing button' : 'Press R'}`); }
    }
    this.burst(e.x, e.y - e.hy, e.boss ? 80 : e.elite ? 18 : 6, e.type === 'whelp' ? '#c05ad0' : e.type === 'skel' ? '#e8e2d0' : '#ff5a2a', e.boss ? 200 : 80, 0.5);
    sfx.kill();
    if (e.boss) {
      this.boss = null; this.bossDone = true; this.dragons++; this.scales += e.cfg.scales;
      for (let k = 0; k < 2; k++) this.pickups.push({ k: 'ing', id: 'steak', x: e.x + rand(-20, 20), y: e.y + rand(-10, 10), v: 1, mag: false, t: 0 });
      this.dropIng(e.x, e.y, 4); if (Math.random() < 0.35) this.pickups.push({ k: 'ing', id: 'phoenix', x: e.x, y: e.y + 12, v: 1, mag: false, t: 0 });
      UI.bossBar(false); this.shake = 14; sfx.roar(); this.endLevel('clear');
      setTimeout(() => UI.toast(`🐲 +${e.cfg.scales} dragon scales from ${e.cfg.short}`), 2300);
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
    this.dropXp(e.x, e.y, e.xp);
    if (Math.random() < (e.elite ? 0.3 : 0.022)) this.dropIng(e.x, e.y, e.elite ? 1 : 0);
    for (let i = 0; i < e.ducks; i++) this.pickups.push({ k: 'duck', x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), v: 1, mag: false, t: 0 });
    if (e.chest || (e.elite && (this.mod.chests || Math.random() < 0.35))) this.pickups.push({ k: 'chest', x: e.x, y: e.y, v: 1, mag: false, t: 0 });
    if (Math.random() < 0.012) this.pickups.push({ k: 'heart', x: e.x, y: e.y, v: 25, mag: false, t: 0 });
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
    const p = this.p; p.hp = Math.min(p.maxHp, p.hp + a);
    if (!silent && this.has('decree') && !this._smite) {
      this._smite = true;
      let best = null, bd = 1e9;
      this.near(p.x, p.y, 160, (e) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } });
      if (best) { this.bolts.push({ pts: [[p.x, p.y - 20], [best.x, best.y - best.hy]], t: 0.15, c: '#ffd0f0' }); this.hurt(best, a * 10, { color: '#ff9ad0' }); }
      this._smite = false;
    }
  }
  damagePlayer(d, ignoreInv) {
    const p = this.p;
    if ((!ignoreInv && p.inv > 0) || p.dashT > 0 || p.mv || (this.ultFx && this.ultFx.k === 'fury') || this.endTimer > 0 || this.o.god) return;
    if (p.car > 0) d *= 0.3;
    d = Math.max(1, d * this.mod.dmgTaken - p.armor);
    p.hp -= d; if (!ignoreInv) p.inv = 0.5;
    this.rage = Math.min(100, this.rage + 3 * p.rageGain * (this.bonus('wrath', 6) ? 3 : 1));
    this.shake = Math.max(this.shake, 3); this.hurtFlash = 0.5; sfx.hurt();
    this.text(p.x, p.y - 30, d, '#ff5a5a', false);
    if (p.hp <= 0) {
      if (this.bonus('fire', 9) && !this.phoenixUsed) {
        this.phoenixUsed = true; p.hp = p.maxHp * 0.5; p.inv = 2; this.shake = 12; sfx.boom();
        this.aoe(p.x, p.y, 160 * p.area, 200 + this.lvl * 10, 300); this.ring(p.x, p.y, 160 * p.area, '#ff7a1a'); this.burst(p.x, p.y - 10, 60, '#ffcf4a', 200, 1);
        UI.banner('🐦‍🔥 PHOENIX', 'Hellfire refuses to let you die', 2200, 'rage'); return;
      }
      if (this.revives > 0) {
        this.revives--; p.hp = p.maxHp * 0.5; p.inv = 2.5; this.shake = 8; sfx.heart();
        this.aoe(p.x, p.y, 110, 80, 260); this.ring(p.x, p.y, 110, '#ff9ad0');
        UI.banner('🪽 SECOND BREAKFAST', 'Dacius gets back up. Once.', 2200, 'win'); return;
      }
      p.hp = 0; this.endLevel('dead');
    }
  }
  aoe(x, y, r, dmg, kb) { this.near(x, y, r + 12, (e) => { if (!e.boss && Math.hypot(e.x - x, e.y - y) < r + e.r) this.hurt(e, dmg, { kb, kbA: Math.atan2(e.y - y, e.x - x) }); }); if (this.boss && Math.hypot(this.boss.x - x, this.boss.y - y) < r + 30) this.hurt(this.boss, dmg); }
  addXp(v) {
    this.xp += v;
    while (this.xp >= this.xpNeed) { this.xp -= this.xpNeed; this.lvl++; this.xpNeed = need(this.lvl); this.pendingLv++; sfx.level(); }
  }

  // ───────── weapons ─────────
  findTarget() {
    const p = this.p, rr = p.range * (p.lv > 0 ? 1.2 : 1); let best = null, bd = rr * rr;
    const g = this.golden; if (g && !g.dead && Math.hypot(g.x - p.x, g.y - p.y) < 150) return g;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - e.hy - p.y + 11, d2 = dx * dx + dy * dy;
      if (d2 < bd) { bd = d2; best = e; }
    }
    return best;
  }
  updateWeapons(dt) {
    const p = this.p, w = this.w, wt = this.wt, hs = this.mod.haste;
    this.zHint = p.zs;
    // minigun
    this.targetT -= dt;
    if (this.targetT <= 0 || (this.target && this.target.dead)) { this.target = this.findTarget(); this.targetT = 0.1; }
    const tg = this.target;
    p.fireT -= dt;
    if (tg && this.weapon === 'minigun') {
      p.aim = Math.atan2(tg.y - tg.hy - (p.y - 11), tg.x - p.x);
      if (p.fireT <= 0) {
        p.fireT += 1 / (p.fireRate * (this.rageOn ? 1.5 : 1) * hs); if (p.fireT < 0) p.fireT = 0;
        this.volley();
      }
    } else if (tg) this.meleeAttack(tg, hs);
    else { p.fireT = Math.max(p.fireT, 0); if (input.mx || input.my) p.aim = Math.atan2(input.my, input.mx); }
    // orbiting ducks
    const nd = w.ducks + this.extraDucks;
    if (nd > 0) {
      const dmg = (7 + w.ducks * 2) * (this.has('egg') ? 1 + 0.25 * nd : 1);
      for (let i = 0; i < nd; i++) {
        const a = this.time * 2.6 + (i / nd) * TAU, x = p.x + Math.cos(a) * 34, y = p.y - 6 + Math.sin(a) * 24;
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
        this.aoe(n.tx, n.ty, R, 22 + w.grenade * 10, 80);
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
  // Gatling Gauntlets: a stream of punches into a cone. Hellhammer: slow smashes with a big radius.
  // Bullet cards still count: extra projectiles/pierce = more damage (and reach for the hammer).
  meleeAttack(tg, hs) {
    const p = this.p, fists = this.weapon === 'fists';
    p.aim = Math.atan2(tg.y - p.y, tg.x - p.x);
    const reach = fists ? 22 + 3 * (p.projectiles - 1) : 30 * p.area * (1 + 0.1 * (p.projectiles - 1));
    const d = Math.hypot(tg.x - p.x, tg.y - p.y) - (tg.r || 6);
    if (p.fireT > 0 || d > reach + (fists ? 8 : 20)) { p.fireT = Math.max(p.fireT, 0); return; }
    p.fireT += 1 / (p.fireRate * (fists ? 1.7 : 0.16) * (this.rageOn ? 1.5 : 1) * hs);
    p.shots++; p.volleys++;
    const crit = this.bonus('lead', 3) && p.shots % 6 === 0, pm = 1 + 0.25 * (p.projectiles - 1) + 0.15 * p.pierce;
    const ca = Math.cos(p.aim), sa = Math.sin(p.aim);
    if (fists) {
      p.punch = 0.07; p.punchSide = -p.punchSide;
      const n = this.meleeHit(p.x + ca * 6, p.y + sa * 6, reach, p.baseDmg * 1.15 * pm, 45, { cone: 0.9, a: p.aim, crit, quiet: true });
      this.spark(p.x + ca * (reach - 4), p.y + sa * (reach - 4) - 10, n ? 3 : 1, n ? '#ffe7a0' : '#ffffff', 50, 0.18, 2, true);
      if (n) sfx.hit();
    } else {
      p.swing = 0.25;
      const cx = p.x + ca * 16, cy = p.y + sa * 16;
      this.meleeHit(cx, cy, reach, p.baseDmg * 6 * pm, 170, { crit });
      this.ring(cx, cy, reach, '#c08aff'); this.burst(cx, cy, 10, '#c9a07a', 90, 0.4); this.shake = Math.max(this.shake, 2.5); sfx.smash();
    }
    if (p.psalm && p.volleys % 20 === 0) for (let k = 0; k < 16; k++) this.bullet(p.x, p.y - 11, (k / 16) * TAU, 1.5, p.zs);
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
      this.hurt(e, dmg, { canCrit: true, forceCrit: o.crit, kb, kbA: Math.atan2(dy, dx), noText: o.quiet && Math.random() < 0.6 });
      if (p.burn && !e.dead) { e.burnT = 2; e.burnDps = Math.max(e.burnDps, p.burn); }
    };
    this.near(x, y, r + 30, hit);
    if (this.boss && !this.boss.dead) hit(this.boss);
    return n;
  }
  aimAngle() { const p = this.p, tg = this.target; return tg && !tg.dead ? Math.atan2(tg.y - p.y, tg.x - p.x) : input.mx || input.my ? Math.atan2(input.my, input.mx) : p.face > 0 ? 0 : Math.PI; }
  // F: weapon special
  special() {
    const p = this.p, W = WEAPONS[this.weapon], a = this.aimAngle(), ca = Math.cos(a), sa = Math.sin(a);
    p.specCdT = W.spec.cd * p.specMul;
    this.text(p.x, p.y - 34, 0, '#ffe07a', true, W.spec.icon + ' ' + W.spec.name);
    if (this.weapon === 'minigun') {
      p.aim = a;
      for (let k = 0; k < 14; k++) this.bullet(p.x + ca * 14, p.y - 11 + sa * 14, a + rand(-0.42, 0.42), 2.6, p.zs);
      this.near(p.x, p.y, 60, (e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 60 && Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), a)) < 0.6) { e.kx += ca * 220; e.ky += sa * 220; } });
      p.muzzle = 0.18; this.shake = 5; sfx.boom();
    } else if (this.weapon === 'fists') {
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
    const p = this.p, W = WEAPONS[this.weapon];
    this.ult = 0; this.ults++; sfx.rage(); this.shake = 8;
    UI.banner(`${W.ult.icon} ${W.ult.name.toUpperCase()}!`, '', 1400, 'rage');
    this.ultFx = this.weapon === 'minigun' ? { k: 'ducks', t: 2.4, acc: 0 } : this.weapon === 'fists' ? { k: 'fury', t: 3, acc: 0 } : { k: 'quake', t: 1.9, acc: 0, n: 0 };
    this.ring(p.x, p.y, 70, '#ffe07a');
  }
  updateUlt(dt) {
    const p = this.p, f = this.ultFx;
    if (f) {
      f.t -= dt; f.acc -= dt;
      if (f.k === 'ducks' && f.acc <= 0) {
        f.acc = 0.07;
        let e = null; for (let k = 0; k < 6 && !e; k++) { const c = pick(this.enemies); if (c && !c.dead && Math.hypot(c.x - p.x, c.y - p.y) < 280) e = c; }
        this.duckBombs.push({ x: e ? e.x + rand(-6, 6) : p.x + rand(-170, 170), y: e ? e.y + rand(-6, 6) : p.y + rand(-110, 110), t: 0.5 });
        if (Math.random() < 0.3) sfx.quack();
      } else if (f.k === 'fury' && f.acc <= 0) {
        f.acc = 0.05;
        const tg = []; this.near(p.x, p.y, 90, (e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 90) tg.push(e); });
        if (this.boss && Math.hypot(this.boss.x - p.x, this.boss.y - p.y) < 110) tg.push(this.boss);
        tg.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
        for (const e of tg.slice(0, 3)) { this.hurt(e, p.baseDmg * 3, { canCrit: true, kb: 60, noText: Math.random() < 0.7 }); this.spark(e.x + rand(-5, 5), e.y - e.hy, 3, pick(['#ffe07a', '#ff6a3a', '#fff']), 70, 0.2, 3, true); }
        p.punch = 0.04; p.punchSide = -p.punchSide; if (tg.length) sfx.hit();
        if (tg[0]) p.aim = Math.atan2(tg[0].y - p.y, tg[0].x - p.x);
      } else if (f.k === 'quake' && f.acc <= 0 && f.n < 6) {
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
    sfx.relic(); UI.toast(`${g.icon} ${g.name} · ${RARITY[g.rar].name} ingredient (pantry: ${save.pantry[id]})`);
    this.text(this.p.x, this.p.y - 30, 0, RARITY[g.rar].color, true, '+' + g.icon);
  }
  volley() {
    const p = this.p, n = p.projectiles, gx = p.x + Math.cos(p.aim) * 15, gy = p.y - 11 + Math.sin(p.aim) * 15;
    for (let k = 0; k < n; k++) {
      const a = p.aim + (k - (n - 1) / 2) * 0.11 + rand(-p.spread, p.spread);
      p.shots++;
      this.bullet(gx, gy, a, 1, p.zs, this.bonus('lead', 3) && p.shots % 6 === 0);
    }
    p.volleys++; p.muzzle = 0.05; sfx.shoot();
    if (p.psalm && p.volleys % 20 === 0) for (let k = 0; k < 16; k++) this.bullet(p.x, p.y - 11, (k / 16) * TAU, 1.5, p.zs);
  }
  bullet(x, y, a, mul = 1, z = 0, crit = false) {
    if (this.bullets.length > 400) return;
    const p = this.p;
    this.bullets.push({ x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, dmg: p.baseDmg * mul, pierce: p.pierce, life: p.range * (p.lv > 0 ? 1.2 : 1) / 300, hits: null, z, crit });
  }
  updateBullets(dt) {
    const p = this.p, W = this.world, boss = this.boss;
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      b.z += (W.hAt(b.x, b.y + 11) * LH - b.z) * Math.min(1, dt * 5);
      let dead = b.life <= 0;
      if (!dead && W.tileAt(b.x, b.y + 11) === 2) { dead = true; this.spark(b.x, b.y, 2, '#ffd25a', 40, 0.2, 1, true); }
      if (!dead) {
        const hitFn = (e) => {
          if (b.hits && b.hits.includes(e.id)) return;
          const dx = e.x - b.x, dy = e.y - e.hy - b.y;
          if (dx * dx + dy * dy > (e.r + 3) ** 2) return;
          this._bulletKill = true;
          this.hurt(e, b.dmg, { canCrit: true, forceCrit: b.crit, kb: 25, kbA: Math.atan2(b.vy, b.vx) });
          this._bulletKill = false;
          if (p.burn) { e.burnT = 2; e.burnDps = Math.max(e.burnDps, p.burn); }
          sfx.hit();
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
      const b = this.ebullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      b.z += (p.zs - b.z) * Math.min(1, dt * 3);
      if (Math.random() < 0.3) { this.zHint = b.z; this.spark(b.x, b.y, 1, '#ff7a1a', 10, 0.3, 2, true); this.zHint = null; }
      const hit = Math.hypot(p.x - b.x, p.y - 10 - b.y) < b.r + 5;
      if (hit) this.damagePlayer(b.dmg);
      if (hit || b.life <= 0) { this.ebullets[i] = this.ebullets[this.ebullets.length - 1]; this.ebullets.pop(); }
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
      if (k.mag) { const sp = 140 + k.t * 120; k.x += dx / d * sp * dt; k.y += dy / d * sp * dt; }
      if (d < 9) {
        if (k.k === 'xp') { this.addXp(k.v * p.xpMul * this.mod.xpMul); this.nXp--; }
        else if (k.k === 'scale') { this.scales++; sfx.relic(); this.text(k.x, k.y - 8, 0, '#7affd8', true, '+1 🐲'); }
        else if (k.k === 'duck') { if (k.run && this.ev && this.ev.type === 'stampede') this.ev.caught++; this.ducksRun++; this.levelDucks++; sfx.quack(); UI.toast(`🐤 Golden duck! (${this.ducksRun} this run)`); this.burst(k.x, k.y, 10, '#ffcc2a', 70, 0.5); }
        else if (k.k === 'heart') { this.heal(k.v); sfx.heart(); }
        else if (k.k === 'chest') { this.pendingChest++; sfx.level(); if (Math.random() < 0.5) this.gainIng(rollIngredient(this, 2)); }
        else if (k.k === 'ing') this.gainIng(k.id);
        this.pickups[i] = this.pickups[this.pickups.length - 1]; this.pickups.pop();
      }
    }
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
  ring(x, y, r, c) { this.rings.push({ x, y, r, c, t: 0, z: this.zHint ?? this.world.hAt(x, y) * LH }); }
  text(x, y, v, color, big, str) {
    const T = this.texts[this.ti]; this.ti = (this.ti + 1) % this.texts.length;
    T.x = x; T.y = y; T.s = str || (v === Infinity ? '∞' : String(Math.max(1, Math.round(v)))); T.c = v === Infinity ? '#ff9ad0' : color; T.big = big || v === Infinity; T.life = str ? 1.1 : 0.7;
    T.z = this.world ? this.world.hAt(x, y + 20) * LH : 0;
  }
  updateParticles(dt) {
    for (const P of this.particles) { if (P.life <= 0) continue; P.life -= dt; P.x += P.vx * dt; P.y += P.vy * dt; P.vy += P.grav * dt; P.vx *= 0.97; P.vy *= 0.97; }
    for (const T of this.texts) if (T.life > 0) { T.life -= dt; T.y -= 22 * dt; }
  }

  // ───────── draw ─────────
  // Everything with a world position is drawn at (x, y - z) where z is its terrain height in px.
  draw(ctx, W, H) {
    if (!this.world) { ctx.fillStyle = '#120604'; ctx.fillRect(0, 0, W, H); return; }
    const p = this.p, Wd = this.world;
    this.viewR = Math.hypot(W, H) / 2;
    const sx = this.shake ? rand(-1, 1) * this.shake : 0, sy = this.shake ? rand(-1, 1) * this.shake : 0;
    const cx = Math.round(this.cam.x - W / 2 + sx), cy = Math.round(this.cam.y - H / 2 + sy);
    const vis = (x, y, m = 40) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m + 40;
    const zt = (x, y) => Wd.hAt(x, y) * LH;
    Wd.draw(ctx, cx, cy, W, H);
    ctx.save(); ctx.translate(-cx, -cy);
    Wd.drawFx(ctx);
    const t = this.time;
    // telegraphs
    ctx.globalAlpha = 0.25 + Math.sin(t * 20) * 0.1;
    for (const m of this.meteors) { const z = zt(m.x, m.y); ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.ellipse(m.x, m.y - z, m.r * (1.2 - m.t * 0.2), m.r * 0.7 * (1.2 - m.t * 0.2), 0, 0, TAU); ctx.fill(); }
    const B = this.boss;
    if (B && B.warn === 1) { ctx.fillStyle = '#ff2a1a'; ctx.beginPath(); ctx.moveTo(B.x, B.y - 52); ctx.arc(B.x, B.y - 52, 175, B.ang - 0.36, B.ang + 0.36); ctx.closePath(); ctx.fill(); }
    if (B && B.warn === 2) { ctx.strokeStyle = '#ff2a1a'; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(B.x + B.sdx * 300, B.y + B.sdy * 300); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // event markers on the ground
    const ev = this.ev;
    if (ev && ev.type === 'hill') {
      const z = ev.lv * LH, k = ev.prog / ev.need;
      ctx.strokeStyle = ev.on ? '#ffe07a' : '#ffb02e'; ctx.lineWidth = 2; ctx.globalAlpha = 0.6 + Math.sin(t * 6) * 0.3;
      ctx.beginPath(); ctx.ellipse(ev.x, ev.y - z, ev.r, ev.r * 0.55, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.moveTo(ev.x, ev.y - z); ctx.ellipse(ev.x, ev.y - z, ev.r * k, ev.r * 0.55 * k, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = '#5a3a20'; ctx.fillRect(ev.x, ev.y - z - 26, 2, 26); ctx.fillStyle = '#ffcf3a'; ctx.fillRect(ev.x + 2, ev.y - z - 26 + Math.sin(t * 5), 12, 8);
      ctx.fillStyle = '#c01818'; ctx.fillRect(ev.x + 5, ev.y - z - 24 + Math.sin(t * 5), 5, 4);
    }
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
        ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(g.icon, k.x, y - 1 + b);
      } else spr(ctx, k.k, k.x, y + 3 + (k.k === 'heart' ? Math.sin(t * 5) : 0));
    }
    // duck airstrike: shadows grow, ducks fall
    for (const d of this.duckBombs) {
      const z = zt(d.x, d.y), k = d.t / 0.5, gy = d.y - z;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(d.x, gy, 10 * (1 - k * 0.6), 4 * (1 - k * 0.6), 0, 0, TAU); ctx.fill();
      spr(ctx, 'duck', d.x, gy - k * 110, 0, d.x & 1);
    }
    // room props, relics, the sedan
    for (const o of this.props) {
      if (!vis(o.x, o.y, o.k === 'relic' ? 140 : 40)) continue;
      const z = zt(o.x, o.y), y = o.y - z;
      if (o.k === 'guitar') {
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(170,110,255,${0.22 + Math.sin(t * 4) * 0.08})`;
        ctx.beginPath(); ctx.ellipse(o.x, y, 18, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(o.x, y - 14, 16, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
        spr(ctx, 'guitar', o.x, y + Math.sin(t * 3) * 1.5 - 2);
        if (Math.random() < 0.04) this.note(o.x + rand(-10, 10), o.y - 30);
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
      } else if (o.k === 'sedan') {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(o.x, y, 17, 4, 0, 0, TAU); ctx.fill();
        drawSedan(ctx, o.x, y, 1);
        ctx.globalAlpha = 0.6 + Math.sin(t * 4) * 0.3; ctx.fillStyle = '#e0e4ec'; ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔑', o.x, y - 18); ctx.globalAlpha = 1;
      } else spr(ctx, o.k, o.x, y + 2, o.used ? 1 : 0);
    }
    // shadows
    ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.beginPath();
    const dl = this.dl; dl.length = 0;
    for (const e of this.enemies) {
      if (!vis(e.x, e.y, e.boss ? 120 : 40)) continue;
      dl.push(e);
      const rx = e.boss ? 40 : e.r * 1.1, ey = e.boss ? e.y : e.y - (e.zs || 0); ctx.moveTo(e.x + rx, ey); ctx.ellipse(e.x, ey, rx, rx * 0.4, 0, 0, TAU);
    }
    const py = p.y - p.zs;
    ctx.moveTo(p.x + 8, py); ctx.ellipse(p.x, py, p.car > 0 ? 17 : 8, p.car > 0 ? 4 : 3, 0, 0, TAU);
    if (this.shadow) { const s = this.shadow; ctx.moveTo(s.x + 70, s.y); ctx.ellipse(s.x, s.y, 70, 26, 0, 0, TAU); }
    ctx.fill();
    // player ring
    ctx.strokeStyle = this.rageOn ? 'rgba(255,90,30,0.9)' : p.lv > 0 ? 'rgba(255,220,90,0.85)' : 'rgba(110,255,90,0.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(p.x, py, 11, 5, 0, 0, TAU); ctx.stroke();
    dl.push(p);
    dl.sort((a, b) => a.y - b.y);
    for (const o of dl) {
      if (o === p) this.drawPlayer(ctx);
      else this.drawEnemy(ctx, o, t);
    }
    Wd.drawRoofs(ctx, p.x, p.y, Math.min(0.05, t - (this._rt || t))); this._rt = t;
    // orbit ducks
    const nd = this.w.ducks + this.extraDucks;
    for (let i = 0; i < nd; i++) { const a = t * 2.6 + (i / nd) * TAU; spr(ctx, 'duck', p.x + Math.cos(a) * 34, py - 2 + Math.sin(a) * 24, 0, Math.cos(a + 1.57) < 0); }
    // additive projectiles
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = this.infinite ? '#ff9ad0' : '#ffd25a'; ctx.lineWidth = 2; ctx.beginPath();
    for (const b of this.bullets) { const y = b.y - b.z; ctx.moveTo(b.x, y); ctx.lineTo(b.x - b.vx * 0.018, y - b.vy * 0.018); }
    ctx.stroke();
    for (const b of this.ebullets) { const y = b.y - (b.z || 0); ctx.fillStyle = '#ff5a1a'; ctx.beginPath(); ctx.arc(b.x, y, 4.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(b.x, y, 2, 0, TAU); ctx.fill(); }
    for (const P of this.particles) { if (P.life <= 0 || !P.add) continue; ctx.globalAlpha = P.life / P.max; ctx.fillStyle = P.color; const s = P.size * (0.5 + 0.5 * P.life / P.max); ctx.fillRect(P.x - s / 2, P.y - P.z - s / 2, s, s); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const P of this.particles) { if (P.life <= 0 || P.add) continue; ctx.globalAlpha = P.life / P.max * 0.7; ctx.fillStyle = P.color; ctx.fillRect(P.x - P.size / 2, P.y - P.z - P.size / 2, P.size, P.size); }
    ctx.globalAlpha = 1;
    for (const r of this.rockets) { const y = r.y - p.zs; ctx.fillStyle = '#ddd'; ctx.fillRect(r.x - 2, y - 2, 4, 4); ctx.fillStyle = '#ff8a2a'; ctx.fillRect(r.x - 1, y - 1, 2, 2); }
    for (const n of this.nades) { const k = n.t / n.dur, x = lerp(n.sx, n.tx, k), y = lerp(n.sy - p.zs, n.ty - zt(n.tx, n.ty), k) - Math.sin(k * Math.PI) * 40; ctx.fillStyle = '#4a6a2a'; ctx.fillRect(x - 2, y - 2, 5, 5); }
    for (const r of this.rings) { const k = r.t / 0.35; ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = 3 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(r.x, r.y - r.z, r.r * (0.3 + 0.7 * k), r.r * 0.6 * (0.3 + 0.7 * k), 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (const b of this.bolts) {
      ctx.strokeStyle = b.c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.pts[0][0], b.pts[0][1] - p.zs);
      for (let i = 1; i < b.pts.length; i++) { const [x0, y0] = b.pts[i - 1], [x1, y1] = b.pts[i]; ctx.lineTo((x0 + x1) / 2 + rand(-6, 6), (y0 + y1) / 2 + rand(-6, 6) - p.zs); ctx.lineTo(x1, y1 - zt(x1, y1 + 10)); }
      ctx.stroke();
    }
    // damage numbers
    ctx.textAlign = 'center'; ctx.font = 'bold 9px Rubik, sans-serif';
    for (const T of this.texts) {
      if (T.life <= 0) continue;
      ctx.globalAlpha = Math.min(1, T.life * 3);
      if (T.big) ctx.font = 'bold 13px Rubik, sans-serif';
      const y = T.y - (T.z || 0);
      ctx.fillStyle = '#000'; ctx.fillText(T.s, T.x + 1, y + 1); ctx.fillStyle = T.c; ctx.fillText(T.s, T.x, y);
      if (T.big) ctx.font = 'bold 9px Rubik, sans-serif';
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // screen overlays
    if (this.rageOn) { ctx.fillStyle = `rgba(255,40,0,${0.1 + Math.sin(t * 10) * 0.04})`; ctx.fillRect(0, 0, W, H); }
    if (this.hurtFlash > 0) { ctx.fillStyle = `rgba(255,0,0,${this.hurtFlash * 0.35})`; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(getVignette(), 0, 0, W, H);
    if (p.hp < p.maxHp * 0.3) { ctx.globalAlpha = 0.4 + Math.sin(t * 6) * 0.2; ctx.drawImage(getVignette(), 0, 0, W, H); ctx.globalAlpha = 1; }
    // off-screen arrows
    const arrow = (tx, ty, col, label) => {
      if (vis(tx, ty, -10)) return;
      const a = Math.atan2(ty - p.y, tx - p.x), ex = clamp(W / 2 + Math.cos(a) * W, 16, W - 16), ey = clamp(H / 2 + Math.sin(a) * H, 22, H - 16);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(1, -7); ctx.lineTo(1, 7); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -5); ctx.lineTo(2, 5); ctx.fill(); ctx.restore();
      ctx.font = 'bold 11px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.fillText(label, ex - Math.cos(a) * 9, ey - Math.sin(a) * 9 + 5);
    };
    let best = null, bd = 1e9;
    for (const k of this.pickups) if (k.k === 'duck') { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; best = k; } }
    if (best) arrow(best.x, best.y, '#ffcc2a', '🐤');
    for (const gt of this.props) if (gt.k === 'guitar' || gt.k === 'cd') arrow(gt.x, gt.y, gt.k === 'cd' ? '#5ab8ff' : '#c08aff', gt.k === 'cd' ? '💿' : '♪');
    if (ev) { const tg = EVENTS[ev.type].target(this, ev); if (tg) arrow(tg[0], tg[1], '#ff7aff', EVENTS[ev.type].icon); }
    if (this.golden) arrow(this.golden.x, this.golden.y, '#ffd23a', '👹');
    this.drawMinimap(ctx, W, H);
    if (this.cut) this.cut.draw(ctx, W, H);
  }
  drawMinimap(ctx, W, H) {
    if (this.hideMap || this.cut) return;
    const Wd = this.world, m = Wd.mini, s = isTouch ? 0.6 : 0.8, mw = Math.round(m.width * s), mh = Math.round(m.height * s), x0 = W - mw - 8, y0 = isTouch ? 44 : 34;
    ctx.globalAlpha = 0.88; ctx.fillStyle = '#000'; ctx.fillRect(x0 - 2, y0 - 2, mw + 4, mh + 4);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(m, x0, y0, mw, mh); ctx.globalAlpha = 1;
    const f = s / TS, t = this.time;
    const dot = (x, y, c, r = 1.5) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x0 + x * f - r), Math.round(y0 + y * f - r), r * 2, r * 2); };
    const seen = (x, y) => { const i = Wd.idx(x, y); return i >= 0 && Wd.seen[i]; };
    for (const r of Wd.rooms) if (!r.found) dot((r.x + r.w / 2) * TS, (r.y + r.h / 2) * TS, Math.sin(t * 4) > 0 ? '#ffd84a' : '#a07a20', 1.5);
    for (const o of this.props) {
      if (o.k === 'relic' && seen(o.x, o.y)) dot(o.x, o.y, Math.sin(t * 6) > 0 ? '#fff6c0' : '#ffb02e', 1.5);
      else if (o.k === 'sedan' && seen(o.x, o.y)) dot(o.x, o.y, '#d0d4dc', 2);
      else if (o.k === 'guitar' || o.k === 'cd') dot(o.x, o.y, '#c08aff', 1.5);
    }
    if (this.ev) { const tg = EVENTS[this.ev.type].target(this, this.ev); if (tg) dot(tg[0], tg[1], '#ff7aff', 2); }
    if (this.golden) dot(this.golden.x, this.golden.y, '#ffd23a', 2);
    if (this.boss) dot(this.boss.x, this.boss.y, '#ff3a1a', 2.5);
    dot(this.p.x, this.p.y, Math.sin(t * 8) > -0.3 ? '#fff' : '#6aff5a', 1.5);
    ctx.font = 'bold 8px Rubik, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#000'; ctx.fillText(`${Math.round(Wd.explored * 100)}% explored · M`, x0 + mw + 1, y0 + mh + 10);
    ctx.fillStyle = '#cfe8ff'; ctx.fillText(`${Math.round(Wd.explored * 100)}% explored · M`, x0 + mw, y0 + mh + 9);
  }
  queueCut(make, done = () => {}) { this.cutQ.push({ make, done }); }
  playCut(c) { return new Promise((res) => { c.onDone = res; this.cut = c; document.body.classList.add('cut'); }); }
  debugCut() { const k = (this.dbgCut = ((this.dbgCut ?? -1) + 1) % 4); this.queueCut(...[[() => new Cutscene(this), () => this.afterCut()], [() => new HellCut()], [() => new BruteCut()], [() => new CdCut(), () => this.cdDrop()]][k]); }
  cdDrop() {
    const p = this.p; this.shake = 14; sfx.boom();
    this.ring(p.x, p.y, 260, '#7ad8ff'); this.ring(p.x, p.y, 160, '#ffffff');
    for (const e of this.enemies.slice()) { if (e.dead || e.boss) continue; this.burst(e.x, e.y - 6, 5, pick(['#7ad8ff', '#c08aff', '#ffcf4a']), 90, 0.6); this.kill(e); }
    this.ebullets.length = 0;
    UI.banner('THE DROP', 'David C just deleted every demon on the map', 2400, 'inf');
  }
  afterCut() {
    const p = this.p;
    this.rage = 100; this.shake = 8; sfx.boom();
    this.aoe(p.x, p.y, 130 * p.area, 60 + this.lvl * 4, 260); this.ring(p.x, p.y, 130 * p.area, '#ffcf4a'); this.burst(p.x, p.y - 10, 40, '#ff7a1a', 180, 0.7);
    UI.banner(`${CUT_AT} DEMONS SLAIN`, 'Rage is full. Hit ' + (isTouch ? 'your face' : 'Q') + '!', 2200, 'rage');
  }
  drawPlayer(ctx) {
    const p = this.p, y = p.y - p.zs;
    if (p.inv > 0 && Math.floor(p.inv * 20) % 2 === 0) return;
    const flip = this.target ? Math.cos(p.aim) < 0 : p.face < 0;
    if (p.car > 0) { drawSedan(ctx, p.x, y + 1, p.face, true); drawGun(ctx, p.x + 2, y - 15, p.aim, p.muzzle > 0); return; }
    const moving = input.mx || input.my, hy = y - p.hop;
    spr(ctx, 'dacius', p.x, hy + 1, moving ? Math.floor(p.walk) % 2 : 0, flip, p.dashT > 0 || !!p.mv);
    if (this.weapon === 'fists') {
      const a = this.target || this.ultFx ? p.aim : flip ? Math.PI : 0, fury = this.ultFx && this.ultFx.k === 'fury';
      for (const side of [-1, 1]) {
        const jab = p.punch > 0 && side === p.punchSide ? (fury ? 16 : 13) : 5, ox = Math.cos(a + Math.PI / 2) * side * 5, oy = Math.sin(a + Math.PI / 2) * side * 3;
        drawFist(ctx, p.x + ox, hy - 11 + oy, a, jab);
      }
    } else if (this.weapon === 'hammer') {
      const idle = flip ? -Math.PI / 2 - 0.7 : -Math.PI / 2 + 0.7, k = clamp(p.swing / 0.25, 0, 1);
      drawHammer(ctx, p.x + (flip ? -6 : 6), hy - 12, p.mv ? (flip ? -2.4 : -0.7) : lerp(idle, p.aim, k));
    } else drawGun(ctx, p.x + (flip ? -7 : 7), hy - 12, p.aim, p.muzzle > 0);
  }
  drawEnemy(ctx, e, t) {
    const flip = this.p.x < e.x;
    const bob = e.fly ? Math.sin(t * 5 + e.id) * 2 : 0;
    const fr = Math.floor(t * (e.fly ? 10 : 6) + e.id) % 2;
    if (e.boss) {
      if (e.enraged || e.phase >= 3) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,20,0.18)'; ctx.beginPath(); ctx.arc(e.x, e.y - 50, 60, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      spr(ctx, e.spr, e.x, e.y - e.fly + bob, Math.floor(t * 4) % 2, false, e.flash > 0);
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
      if (st) { ctx.fillStyle = '#fff'; ctx.font = 'bold 9px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💫', e.x + Math.sin(t * 6) * 6, y - 42); }
      else if (e.slowT > 0) { ctx.fillStyle = '#9ae0ff'; ctx.font = 'bold 7px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SLOWED', e.x, y - 42); }
      return;
    } else {
      if (e.elite) { ctx.strokeStyle = `hsl(${(t * 200) % 360},100%,60%)`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(e.x, y, e.r + 3, (e.r + 3) * 0.45, 0, 0, TAU); ctx.stroke(); }
      spr(ctx, e.spr, e.x, y - e.fly + bob, fr, flip, e.flash > 0, e.scale);
      if (e.bounty) { ctx.fillStyle = '#ff5aff'; ctx.font = 'bold 11px Rubik, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💀', e.x, y - e.fly - S[e.spr].h * e.scale - 8 + Math.sin(t * 6) * 2); }
    }
    if (e.burnT > 0 && Math.random() < 0.15) this.spark(e.x, e.y - e.hy, 1, '#ff7a1a', 15, 0.3, 2, true, -40);
    if (e.hp < e.maxHp || e.elite || e.rift) {
      const w = Math.max(10, e.r * 2.2), by = e.rift ? y - 36 : y - e.fly - S[e.spr].h * e.scale - 3;
      ctx.fillStyle = '#000'; ctx.fillRect(e.x - w / 2 - 1, by - 1, w + 2, 3);
      ctx.fillStyle = e.rift ? '#c05aff' : e.elite ? '#ffcf3a' : '#ff3a3a'; ctx.fillRect(e.x - w / 2, by, w * Math.max(0, e.hp / e.maxHp), 1);
    }
  }
}
