import { watchIcons } from './icons.js';
import { isTouch, rand, pick, TAU } from './util.js';
import { save, persist, tryCode, meta, loadProfile, peekProfile } from './save.js';
import { initAudio, playMusic, setMuted, sfx } from './audio.js';
import { input, pollInput, consume, clearFlags, initTouch } from './input.js';
import { buildSprites, applyHeroSprites, heroPortrait } from './sprites.js';
import { CHARACTERS, ORDER, CH, selectCH, buildWords, fellowship, heroOpen } from './characters.js';
import { WEAPONS } from './weapons.js';
import { treeInfo } from './cards.js';
import * as UI from './ui.js';
import { Hub, FLOWERS } from './hub.js';
import { Game } from './game.js';
import { settleRun, legends, completion, enterCode } from './meta.js';
import { STORY, STORY_LEN, storyCount, storyDone } from './story.js';
import { relicById, relicsFound, RELICS, setRelicSkin } from './relics.js';
import { MODES } from './levels.js';
import { INGREDIENTS } from './kitchen.js';
import { nearestSeal } from './puzzles.js';

buildSprites();
// Swap the whole game over to a hero: their save profile, sprites, words, relics and HUD.
function setHero(id) {
  loadProfile(id); selectCH(id); buildWords(); applyHeroSprites(CH); setRelicSkin(CH); UI.applyHeroUI(); setMuted(save.muted);
}
setHero(meta.hero);
watchIcons();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
let W = 640, H = 360;
function resize() {
  const ar = Math.max(1.2, Math.min(2.4, innerWidth / innerHeight));
  H = isTouch ? 300 : 360;
  W = Math.round(H * ar);
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();
if (isTouch) document.body.classList.add('touch');
initTouch();

const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) window.__hero = (id) => { setHero(id); run = { blessing: null, meal: null, mealRar: null }; toHub(); }; // jump to a hero's hub
let scene = null;
let run = { blessing: null, meal: null, mealRar: null };

class TitleScene {
  constructor() { this.e = []; for (let i = 0; i < 70; i++) this.e.push(this.ember(true)); this.t = 0; }
  ember(any) { return { x: rand(W), y: any ? rand(H) : H + 4, v: rand(10, 40), s: rand(1, 3), w: rand(TAU) }; }
  update(dt) { this.t += dt; for (const e of this.e) { e.y -= e.v * dt; e.x += Math.sin(this.t * 2 + e.w) * 8 * dt; if (e.y < -4) Object.assign(e, this.ember(false)); } }
  draw(c) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a0604'); g.addColorStop(1, '#5a1404');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const e of this.e) { c.fillStyle = e.s > 2 ? '#ffcf4a' : '#ff6a1a'; c.fillRect(e.x, e.y, e.s, e.s); }
  }
}

function showTitle() {
  scene = new TitleScene();
  UI.hudShow(false, 'title');
  document.getElementById('title').classList.remove('hidden');
  document.getElementById('tStats').innerHTML = save.runs ? `<div class="chips">${UI.chip(`🐤 ${save.ducksDelivered + save.ducksHeld}`)}${UI.chip(`🐉 ${save.dragonKills}`)}${UI.chip(`🐲 ${save.scales}`, 'gold')}${UI.chip(`🎸 ${relicsFound()}/${RELICS.length}`)}${UI.chip(`✅ ${completion().pct}%`, 'mint')}${save.prestige ? UI.chip(`⭐ ${save.prestige}`, 'gold') : ''}</div>` : '';
  document.getElementById('tBrother').classList.toggle('hidden', !save.brother);
}
// Hero select: tap a hero to see what they do, then confirm. Every hero has their own save; Fellowship comes from the others.
function heroSelect() {
  return new Promise((res) => {
    const shown = ORDER.filter((id) => heroOpen(id, peekProfile)); // locked heroes stay hidden until a Hell Run is cleared
    const cards = shown.map((id, i) => {
      const c = CHARACTERS[id], pf = peekProfile(id), open = heroOpen(id, peekProfile);
      return `<button class="hero ${id === CH.id ? 'cur' : ''} ${open ? '' : 'lockd'}" data-id="${id}" style="--tc:${c.color};--d:${i * 70}ms">
        <div class="hport"></div><div class="hname">${c.name}</div>
        <div class="hkit"><i class="hq" title="Q ${c.power.name}">${c.power.icon}</i><i title="${c.perk.name}">${c.perk.icon}</i>${c.weapons.slice(0, 3).map((w) => `<i class="hw3" title="${WEAPONS[w].name}">${WEAPONS[w].icon}</i>`).join('')}</div>
        <div class="hstat">${!open ? '🔒 LOCKED' : pf.runs ? `✅ ${completion(pf, id).pct}%${pf.prestige ? ` · ⭐${pf.prestige}` : ''} · ${c.words.currency.icon} ${pf.scales || 0}` : 'NEW'}</div></button>`;
    }).join('');
    // every hero's detail sits in the same grid cell, so the box is always as tall as the longest one
    const details = shown.map((id) => { const c = CHARACTERS[id];
      return `<span data-id="${id}" style="--hc:${c.color}">${heroOpen(id, peekProfile) ? `<b>${c.power.icon} ${c.power.name}</b> · <b>${c.perk.icon} ${c.perk.name}</b> · ${c.blurb}` : `<b>🔒 ${c.name}</b> · ${c.locked}`}</span>`; }).join('');
    const f = fellowship(peekProfile), lg = legends();
    const pn = UI.openPanel(`${UI.head('Choose a hero', (f ? UI.chip(`🤝 +${f * 4}%`, 'mint') : '') + (lg ? UI.chip(`🏰 +${lg * 5}% · +${lg * 10} HP`, 'gold') : ''))}<div class="heroes">${cards}</div>
      <p class="hdetail">${details}</p><div class="btns"><button class="btn alt" id="hBack">◀ Title</button><button class="btn big" id="hGo">PLAY</button></div>`, 'choose heroes-panel', true);
    let sel = null;
    const pickH = (id) => {
      sel = id; const c = CHARACTERS[id];
      pn.querySelectorAll('.hero').forEach((b) => b.classList.toggle('sel', b.dataset.id === id));
      pn.querySelectorAll('.hdetail span').forEach((x) => x.classList.toggle('on', x.dataset.id === id));
      const open = heroOpen(id, peekProfile), b = pn.querySelector('#hGo');
      b.textContent = open ? `PLAY ${c.name}`.toUpperCase() : '🔒 LOCKED'; b.disabled = !open;
    };
    pn.querySelectorAll('.hero').forEach((b) => {
      b.querySelector('.hport').appendChild(heroPortrait(CHARACTERS[b.dataset.id].look, 3));
      b.addEventListener('click', () => { if (sel === b.dataset.id) go(); else { sfx.card(); pickH(b.dataset.id); } });
      b.addEventListener('focus', () => { if (sel !== b.dataset.id) { sfx.card(); pickH(b.dataset.id); } });
    });
    const go = () => { if (!heroOpen(sel, peekProfile)) return; UI.closePanel(); sfx.card(); res(sel); };
    pn.querySelector('#hGo').onclick = go;
    pn.querySelector('#hBack').onclick = () => { UI.closePanel(); sfx.card(); res(null); };
    pickH(heroOpen(CH.id, peekProfile) ? CH.id : 'dacius');
    const cur = pn.querySelector('.hero.sel'); if (cur && !isTouch) cur.focus({ preventScroll: true });
  });
}
async function pickHero() {
  if (scene) scene.busy = true;
  const id = await heroSelect();
  if (!id) { UI.setPrompt(null); showTitle(); return; }
  setHero(id); run = { blessing: null, meal: null, mealRar: null };
  toHub();
}
function toHub(result) {
  document.getElementById('title').classList.add('hidden');
  UI.hudShow(false, 'hub'); UI.bossBar(false); UI.infBadge(false);
  scene = new Hub({ run, onPortal: startRun, onSwitch: pickHero });
  clearFlags(); playMusic('hub');
  if (result) showResults(result);
  else if (!save.seenIntro) intro();
}
async function intro() {
  scene.busy = true;
  if (CH.story.intro) { await UI.sayAll(CH.story.intro); save.seenIntro = true; persist(); scene.busy = false; return; }
  await UI.sayAll([
    ['queen', 'Demons stole our <b>golden ducks</b>. Bring them home, champion.'],
    ['princess', 'One new flower for every duck!'],
    ['casual', 'Armour on. Time to RAGE.'],
  ]);
  save.seenIntro = true; persist(); scene.busy = false;
}
async function showResults(r) {
  scene.busy = true;
  const st = settleRun(r);
  const golden = r.mode === 'golden', win = r.result === 'win';
  const [icon, title, cls] = golden ? ['👹', `Caught · ${Math.floor(r.time)}s`, 'dead'] : win ? [r.mode === 'dragons' ? '🐲' : r.mode === 'arena' ? '⚔️' : '🏆', r.mode === 'dragons' ? 'Gauntlet Conquered' : r.mode === 'arena' ? 'Arena Champion' : r.mode === 'endless' ? 'Bottom of the Depths!' : r.mode === 'clash' ? 'Rival Base Destroyed!' : r.mode === 'lanes' ? 'Lane Siege Won!' : 'Swamp Saved', 'win']
    : r.result === 'quit' ? ['🏡', 'Retreated', ''] : ['💀', 'Defeated', 'dead'];
  const m = st.mastery, t = treeInfo(m.tree);
  const loot = [
    UI.chip(`🐲 +${st.scales}`, 'gold'),
    r.ducks ? UI.chip(`🐤 +${r.ducks}`, 'gold') : '',
    ...r.relics.map((id) => UI.chip(`${relicById[id].icon} ${relicById[id].name}`, 'magic')),
    ...(r.ings || []).map(([i, n]) => UI.chip(`${INGREDIENTS[i].icon} ×${n}`)),
    ...st.wishes.map((f) => UI.chip(`🌟 ${f.n} +🐲${f.wish.reward}`, 'mint')),
    ...st.decrees.map((d) => UI.chip(`${d.icon} ${d.name} +🐲${d.reward}`, 'mint')),
    UI.chip(`${t.icon} +${m.xp} XP`, m.after > m.before ? 'hot' : ''),
    m.after > m.before ? UI.chip(`🎓 Mastery ${m.after}`, 'hot') : '',
    r.infinite ? UI.chip('∞ Combo', 'hot') : '',
  ].join('');
  const nx = STORY[CH.id] && STORY[CH.id].chapters[r.level - 1];
  const tip = r.mode === 'hell' && !win ? (nx && (save.story || {}).ch < r.level ? `📖 Chapter ${r.level}: ${nx.title} awaits` : r.level < r.levels ? 'Deeper swamps pay more 🐲' : 'Beat the final boss to open the Gauntlet 🐉')
    : r.mode === 'endless' ? `Deepest floor: ${save.deepBest || r.level}` : r.ducks ? `Take the ducks to ${UI.PRINCESS} 🌸` : '';
  await UI.message(`<div class="rhero">${icon}</div><h2 class="ptitle">${title}</h2>
    <div class="stats"><div><b>${golden ? Math.floor(r.time) + 's' : r.mode === 'endless' ? r.level : `${r.level}/${r.levels}`}</b><span>${golden ? 'time' : r.mode === 'endless' ? 'floor' : 'stage'}</span></div><div><b>${r.kills}</b><span>kills</span></div><div><b>${r.lvl}</b><span>level</span></div></div>
    <div class="rlabel">Rewards</div><div class="chips">${loot}</div>
    ${st.unlocks.map((u) => `<div class="unlock">🔓 ${u}</div>`).join('')}
    ${tip ? `<p class="tip">${tip}</p>` : ''}`, [['Continue', 'ok']], `res ${cls}`);
  const sw = CH.story.win || {}, lose = CH.story.lose && r.result === 'dead' ? CH.story.lose(r) : null;
  if (lose) await UI.sayAll(lose);
  const S = STORY[CH.id] || {}, end = r.result !== 'win' ? null : r.mode === 'hell' ? S.finale : r.mode === 'dragons' ? S.epilogue : null;
  if (end || sw[r.mode]) await UI.sayAll(end || sw[r.mode]);
  if (scene.bake) scene.bake();
  scene.busy = false;
}
function startRun(tree, mode = 'hell', heat = 0, weapon = CH.weapons[0]) {
  UI.setPrompt(null);
  const g = new Game({
    tree, mode, heat, weapon, blessing: run.blessing, meal: run.meal, mealRar: run.mealRar, god: DEBUG && new URLSearchParams(location.search).has('god'),
    toggleMute: () => { setMuted(!save.muted); persist(); return save.muted; },
    onEnd: (r) => { run = { blessing: null, meal: null, mealRar: null }; persist(); toHub(r); },
  });
  scene = g; window.__game = DEBUG ? g : undefined;
  clearFlags(); UI.hudShow(true, 'run');
  sfx.rage();
  g.start();
}

// ---- title buttons ----
document.getElementById('tPlay').addEventListener('click', () => { initAudio(); document.getElementById('title').classList.add('hidden'); pickHero(); });
document.getElementById('tCode').addEventListener('click', async () => {
  initAudio();
  const c = await UI.codeEntry();
  if (c === null) return;
  const r = enterCode(c);
  if (!UI.codeResult(r)) UI.toast('🦆 Nope.');
  if (r && r !== 'brother' && r !== 'off') showTitle();
  document.getElementById('tBrother').classList.toggle('hidden', !save.brother);
});
const muteBtn = document.getElementById('tMute');
muteBtn.textContent = save.muted ? '🔇' : '🔊';
muteBtn.addEventListener('click', () => { initAudio(); setMuted(!save.muted); persist(); muteBtn.textContent = save.muted ? '🔇' : '🔊'; });
document.getElementById('tFull').addEventListener('click', () => {
  const el = document.documentElement;
  (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
  try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* unsupported */ }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && scene instanceof Game && !scene.paused && !scene.busy) scene.togglePause(); });
addEventListener('pointerdown', () => initAudio(), { once: true });

// ---- debug keys (?debug) ----
if (DEBUG) addEventListener('keydown', (e) => {
  const g = scene instanceof Game ? scene : null;
  if (!g) return;
  if (e.key === 'L') g.pendingLv++;
  if (e.key === 'K') g.t = g.L.dur - 3;
  if (e.key === 'B' && g.L.boss && !g.boss) g.t = g.L.bossAt;
  if (e.key === 'I') g.infinite = !g.infinite;
  if (e.key === 'U') g.rage = 100;
  if (e.key === 'C') g.debugCut();
  if (e.key === 'D') { const o = g.props.find((x) => x.k === 'cd'); if (o) { g.p.x = o.x; g.p.y = o.y + 20; } }
  if (e.key === 'G') { const o = g.props.find((x) => x.k === 'guitar'); if (o) { g.p.x = o.x; g.p.y = o.y + 20; } }
  if (e.key === 'J') g.levelKills = g.L.quota - 1;
  if (e.key === 'P') { const o = nearestSeal(g); if (o) { g.p.x = o.sec.ex - o.sec.dir[0] * 20; g.p.y = o.sec.ey - o.sec.dir[1] * 20; g.p.lv = o.h; } }
  if (e.key === 'T') { const o = g.props.find((x) => x.k === 'relic' || x.k === 'sedan'); if (o) { g.p.x = o.x; g.p.y = o.y + 6; g.p.lv = g.world.hAt(g.p.x, g.p.y); } }
  if (e.key === 'E' && !g.ev) g.evT = 0;
  if (e.key === 'X') g.scales += 10;
});

// ---- main loop (capped ~60fps to spare batteries on 120Hz screens) ----
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const el = now - last;
  if (el < 1000 / 62) return;
  last = now;
  const dt = Math.min(0.05, el / 1000);
  pollInput();
  if (consume('pause') && scene instanceof Game) scene.togglePause();
  if (scene) { scene.update(dt); scene.draw(ctx, W, H); }
  if (DEBUG) window.__scene = scene;
}
showTitle();
requestAnimationFrame(frame);
