import { isTouch, rand, pick, TAU } from './util.js';
import { save, persist, tryCode } from './save.js';
import { initAudio, playMusic, setMuted, sfx } from './audio.js';
import { input, pollInput, consume, clearFlags, initTouch } from './input.js';
import { buildSprites } from './sprites.js';
import * as UI from './ui.js';
import { Hub, FLOWERS } from './hub.js';
import { Game } from './game.js';
import { settleRun } from './meta.js';
import { relicById, relicsFound, RELICS } from './relics.js';
import { MODES } from './levels.js';
import { INGREDIENTS } from './kitchen.js';

buildSprites();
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
  document.getElementById('tStats').textContent = save.runs ? `🐤 ${save.ducksDelivered + save.ducksHeld} ducks · 🐉 ${save.dragonKills} dragons · 🐲 ${save.scales} scales · 🎸 ${relicsFound()}/${RELICS.length} relics` : '';
  document.getElementById('tBrother').classList.toggle('hidden', !save.brother);
}
function toHub(result) {
  document.getElementById('title').classList.add('hidden');
  UI.hudShow(false, 'hub'); UI.bossBar(false); UI.infBadge(false);
  scene = new Hub({ run, onPortal: startRun });
  clearFlags(); playMusic('hub');
  if (result) showResults(result);
  else if (!save.seenIntro) intro();
}
async function intro() {
  scene.busy = true;
  await UI.sayAll([
    ['queen', 'Dacius Rage. Champion of the Garden. The demons of the Underworld have stolen our <b>golden ducks</b>.'],
    ['princess', 'ALL of them! Bring them back and I\'ll plant a new flower for every single duck. The garden will be HUGE.'],
    ['casual', 'Out here I take the armour off. Down there… I put it back on. And I RAGE.'],
    ['queen', 'Cook a meal in the kitchen, take my blessing, then step through the HELL RUN portal. Three levels. Twenty minutes. Do try not to die.'],
    ['casual', 'Bring back dragon scales and the smith upgrades my armour. And I hear there are guitar pedals, BBQ tools and coffee lying around down there…'],
  ]);
  save.seenIntro = true; persist(); scene.busy = false;
}
async function showResults(r) {
  scene.busy = true;
  const st = settleRun(r);
  const title = r.mode === 'golden' ? `👹 Caught after ${Math.floor(r.time)}s` : r.result === 'win' ? (r.mode === 'dragons' ? '🐲 GAUNTLET CONQUERED!' : '🐉 DRAGON SLAIN!') : r.result === 'quit' ? 'Retreated to the Garden' : '💀 Dacius Has Fallen';
  const m = st.mastery, tree = { lead: 'Lead Hymn', wrath: 'Wrath', fire: 'Hellfire' }[m.tree];
  const tease = r.mode === 'hell' && r.result !== 'win' ? (r.level < 3 ? '<p class="psub tease">🐉 The Dragon\'s Maw pays the most scales, and it\'s where the ∞ combo pieces hide. Push deeper next time!</p>' : '<p class="psub tease">🐉 So close! Slay Scorchmaw to open the Dragon Gauntlet portal.</p>') : '';
  await UI.message(`<h2 class="ptitle">${title}</h2>
    <div class="stats"><div><b>${r.mode === 'golden' ? Math.floor(r.time) + 's' : `${r.level}/${r.levels}`}</b><span>${r.mode === 'golden' ? 'survived' : 'level reached'}</span></div><div><b>${r.lvl}</b><span>hero level</span></div><div><b>${r.kills}</b><span>demons slain</span></div><div><b>${r.ducks}</b><span>golden ducks</span></div><div><b>🐲 ${st.scales}</b><span>scales earned</span></div><div><b>${Math.round(r.explore * 100)}%</b><span>best explored</span></div></div>
    ${r.relics.length ? `<p class="psub">Relics found: ${r.relics.map((id) => relicById[id].icon + ' ' + relicById[id].name).join(', ')}</p>` : ''}
    ${r.ings && r.ings.length ? `<p class="psub">🧺 Ingredients: ${r.ings.map(([i, n]) => `${INGREDIENTS[i].icon}×${n}`).join(' ')}</p>` : ''}
    ${st.wishes.length ? `<p class="psub">🌟 Wishes granted for ${UI.PRINCESS}: ${st.wishes.map((f) => `<b>${f.n}</b> (+🐲${f.wish.reward})`).join(', ')}</p>` : ''}
    ${st.decrees.length ? `<p class="psub">📜 New decrees: ${st.decrees.map((d) => `<b>${d.icon} ${d.name}</b> (+🐲${d.reward})`).join(', ')}</p>` : ''}
    <p class="psub">🎓 ${tree} mastery +${m.xp} XP${m.after > m.before ? ` · <b>MASTERY ${m.after} REACHED!</b>` : ''}</p>
    ${st.unlocks.map((u) => `<p class="psub"><b>${u}</b></p>`).join('')}
    ${r.infinite ? '<p class="psub">∞ You found an infinite combo. The math department is crying.</p>' : ''}
    ${tease}
    <p class="psub">${r.ducks ? `Bring the ducks to <b>${UI.PRINCESS}</b> to grow the garden! Spend scales at the <b>Royal Armoury</b>.` : 'No ducks this time. The princess still believes in you.'}</p>`, [['Back to the garden', 'ok']]);
  if (r.result === 'win' && r.mode === 'hell') await UI.sayAll([['queen', 'You slew Scorchmaw. The kingdom owes you a feast. And look: the Dragon Gauntlet portal has opened.'], ['princess', 'And the ducks! Don\'t forget the ducks!']]);
  if (r.result === 'win' && r.mode === 'dragons') await UI.sayAll([['princess', 'THREE DRAGONS?! You are the best champion in the whole entire world.'], ['queen', 'Legendary. Truly.']]);
  if (scene.bake) scene.bake();
  scene.busy = false;
}
function startRun(tree, mode = 'hell', heat = 0, weapon = 'minigun') {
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
document.getElementById('tPlay').addEventListener('click', () => { initAudio(); toHub(); });
document.getElementById('tCode').addEventListener('click', async () => {
  initAudio();
  const c = await UI.codeEntry();
  if (c === null) return;
  const r = tryCode(c);
  if (r === 'brother') { sfx.infinite(); UI.banner('🤜🤛 BROTHER MODE', 'Infinite combo cards appear in every hand', 3000, 'inf'); }
  else UI.toast(r === 'off' ? 'BROTHER mode off' : r === 'scales' ? '+100 scales (debug)' : 'Nothing happens. A duck judges you.');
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
