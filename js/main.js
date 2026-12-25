import { activeDeck } from './deck.js';
import { watchIcons } from './icons.js';
import { isTouch, rand, pick, TAU } from './util.js';
import { save, persist, tryCode, meta, loadProfile, peekProfile } from './save.js';
import { initAudio, playMusic, setMuted, sfx } from './audio.js';
import { input, pollInput, consume, clearFlags, initTouch } from './input.js';
import { buildSprites, applyHeroSprites, heroPortrait } from './sprites.js';
import { CHARACTERS, ORDER, CH, selectCH, buildWords, fellowship, heroOpen } from './characters.js';
import { WEAPONS, weaponOpen } from './weapons.js';
import { treeInfo } from './cards.js';
import { guard, FX } from './light.js';
import * as UI from './ui.js';
import { Hub, FLOWERS } from './hub.js';
import { Game } from './game.js';
import { settleRun, legends, completion, enterCode, MASTERY_XP } from './meta.js';
import { STORY, STORY_LEN, storyCount, storyDone } from './story.js';
import { relicById, relicsFound, RELICS, setRelicSkin } from './relics.js';
import { MODES } from './levels.js';
import { HOLIDAYS } from './holidays.js';
import { nextTrial } from './trials.js';
import { INGREDIENTS } from './kitchen.js';
import { nearestSeal } from './puzzles.js';
import { TitleFx, styleTitle, cycleTitle } from './titles.js';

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
// Screen fit. A home-screen web app on iPhone can start with the window still in its launch shape
// (portrait size, or short by the home-bar strip) and then rotate without sending a resize event.
// So the size is measured on every hint (resize, rotation, visual viewport, returning to the app)
// and polled for a few seconds after launch; the app box, the canvas and the "turn sideways" screen
// all follow the latest real size instead of the first one.
const view = () => { const v = visualViewport; return [Math.round(Math.max(innerWidth, v ? v.width * v.scale : 0)), Math.round(Math.max(innerHeight, v ? v.height * v.scale : 0))]; };
let lastFit = '';
function resize() {
  const [vw, vh] = view(), k = vw + 'x' + vh;
  if (k === lastFit || !vw || !vh) return; lastFit = k;
  const R = document.documentElement.style; R.setProperty('--app-w', vw + 'px'); R.setProperty('--app-h', vh + 'px');
  document.documentElement.classList.toggle('turnme', isTouch && vh > vw * 1.05);
  if (scrollY || scrollX) scrollTo(0, 0); // iOS can leave the page nudged, showing a black strip
  const ar = Math.max(1.2, Math.min(2.4, vw / vh));
  H = isTouch ? 300 : 360;
  W = Math.round(H * ar);
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;
}
const refit = () => { resize(); requestAnimationFrame(resize); setTimeout(resize, 300); }; // again once the rotation settles
for (const ev of ['resize', 'orientationchange', 'pageshow', 'focus']) addEventListener(ev, refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', refit);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refit(); });
resize();
{ let n = 0; const poll = setInterval(() => { resize(); if (++n >= 16) clearInterval(poll); }, 250); } // the first 4s after launch
if (isTouch) document.body.classList.add('touch');
initTouch();

const DEBUG = new URLSearchParams(location.search).has('debug');
if (DEBUG) { window.__fx = FX; const q = new URLSearchParams(location.search).get('q'); if (q) FX.q = +q; } // ?q=0..2 picture level
if (DEBUG) window.__title = () => showTitle();
if (DEBUG) window.__hero = (id) => { setHero(id); run = { blessing: null, meal: null, mealRar: null }; toHub(); }; // jump to a hero's hub
let scene = null;
let run = { blessing: null, meal: null, mealRar: null };

class TitleScene { // the backdrop changes with prestige (titles.js)
  constructor() { this.fx = new TitleFx(W, H); }
  update(dt) { this.fx.update(dt, W, H); }
  draw(c) { this.fx.draw(c); }
}

function showTitle() {
  scene = new TitleScene();
  UI.hudShow(false, 'title');
  document.getElementById('title').classList.remove('hidden'); styleTitle(document.getElementById('title'));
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
        <div class="hkit"><i class="hq" title="L ${c.power.name}">${c.power.icon}</i><i title="${c.perk.name}">${c.perk.icon}</i>${c.weapons.slice(0, 3).map((w) => `<i class="hw3" title="${WEAPONS[w].name}">${WEAPONS[w].icon}</i>`).join('')}</div>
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
  if (result) { UI.veil(); showResults(result); }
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
  const mname = (MODES[r.mode] || {}).name || 'Run';
  const title = golden ? `Survived ${Math.floor(r.time)}s` : win ? (r.mode === 'dragons' ? 'Gauntlet Conquered' : Object.values(HOLIDAYS).some((h) => h.mode === r.mode) ? Object.values(HOLIDAYS).find((h) => h.mode === r.mode).won : r.mode === 'arena' ? 'Arena Champion' : r.mode === 'endless' ? 'Bottom of the Depths!' : r.mode === 'clash' ? 'Rival Base Destroyed!' : r.mode === 'lanes' ? 'Lane Siege Won!' : 'Swamp Saved') : r.result === 'quit' ? 'Back to the garden' : 'Knocked out';
  // stars: a win is three; otherwise how far you got (Golden Chase: how long you lasted)
  const prog = golden ? r.time / 90 : r.levels > 1 ? (r.level - 1) / (r.levels - 1) : 0;
  const stars = win ? 3 : prog >= 0.66 ? 2 : prog >= 0.33 ? 1 : 0;
  const m = st.mastery, t = treeInfo(m.tree), xpNow = save.mastery[m.tree] || 0;
  const frac = (xp, l) => l >= 5 ? 1 : Math.max(0, Math.min(1, (xp - MASTERY_XP[l]) / (MASTERY_XP[l + 1] - MASTERY_XP[l])));
  const cur = CH.words.currency;
  const loot = [
    ...r.relics.map((id) => `<span>${relicById[id].icon}</span><small>${relicById[id].name}</small>`),
    ...(r.ings || []).map(([i, n]) => `<span>${INGREDIENTS[i].icon}</span><small>${INGREDIENTS[i].name || ''} ×${n}</small>`),
    ...st.wishes.map((f) => `<span>🌟</span><small>${f.n} wish · +${f.wish.reward} ${cur.icon}</small>`),
    ...st.decrees.map((d) => `<span>${d.icon}</span><small>${d.name} · +${d.reward} ${cur.icon}</small>`),
    r.infinite ? '<span>∞</span><small>Combo found</small>' : '',
  ].filter(Boolean);
  const nx = STORY[CH.id] && STORY[CH.id].chapters[r.level - 1];
  // NEXT UP: up to three clear goals, most useful first
  const next = [];
  if (r.mode === 'hell' && !win) next.push(nx && (save.story || {}).ch < r.level ? `📖 Chapter ${r.level}: ${nx.title} awaits` : r.level < r.levels ? `🗺️ Reach stage ${r.level + 1} for more ${cur.icon}` : '👑 Beat the final boss to open Boss Rush');
  if (r.mode === 'endless') next.push(`🕳️ Deepest floor: ${save.deepBest || r.level}. Go one deeper`);
  if (save.ducksHeld) next.push(`🐤 Take your ${save.ducksHeld} duck${save.ducksHeld > 1 ? 's' : ''} to ${UI.PRINCESS} for flowers`);
  const lockId = CH.weapons.find((id) => WEAPONS[id] && WEAPONS[id].unlock && !weaponOpen(save, id)), lock = lockId && WEAPONS[lockId];
  if (lock) next.push(`🔒 ${lock.icon} ${lock.name}: ${lock.unlock.desc}`);
  const tr = nextTrial();
  if (tr) next.push(`🎯 Hero Trial: ${tr.icon} ${tr.name} (Queen R explains)`);
  if (m.after < 5) next.push(`${t.icon} ${(MASTERY_XP[m.after + 1] - xpNow).toLocaleString()} XP to ${t.name} Mastery ${m.after + 1}`);
  const why = st.why.map(([l, n]) => `${n} ${l}`).join(' · ') + (st.firstToday ? ' · ☀️ first run today ×1.5' : '');
  const starHint = win ? 'Run won!' : golden ? `Lasted ${Math.floor(r.time)}s of 90` : r.levels > 1 ? `Reached stage ${r.level} of ${r.levels}` : 'Win to earn stars';
  const again = await UI.results({
    tone: win ? 'win' : r.result === 'quit' ? 'quit' : 'lose', title, sub: `${MODES[r.mode] ? MODES[r.mode].icon + ' ' : ''}${mname}${r.heat ? ` · Tier ${r.heat}` : ''}`, stars,
    hero: heroPortrait(CH.look, 3),
    stats: [golden ? ['⏱️', Math.floor(r.time), 'seconds'] : r.mode === 'endless' ? ['🕳️', r.level, 'floor'] : ['🗺️', `${r.level}/${r.levels}`, 'stage'], ['☠️', r.kills, 'kills'], ['⭐', r.lvl, 'level']],
    main: [[cur.icon, st.scales, 'gold'], ...(r.ducks ? [['🐤', r.ducks, 'duck']] : [])],
    xp: { icon: t.icon, name: `${t.name} Mastery`, gain: m.xp, from: m.after > m.before ? frac(xpNow - m.xp, m.before) : frac(xpNow - m.xp, m.after), to: frac(xpNow, m.after), lv: m.after, up: m.after > m.before },
    loot, unlocks: st.unlocks, next: next.slice(0, 3), why, starHint, again: true,
  });
  const sw = CH.story.win || {}, lose = CH.story.lose && r.result === 'dead' ? CH.story.lose(r) : null;
  if (lose) await UI.sayAll(lose);
  const S = STORY[CH.id] || {}, end = r.result !== 'win' ? null : r.mode === 'hell' ? S.finale : r.mode === 'dragons' ? S.epilogue : null;
  if (end || sw[r.mode]) await UI.sayAll(end || sw[r.mode]);
  if (scene.bake) scene.bake();
  scene.busy = false;
  if (again === 'again') startRun(r.tree, r.mode, r.heat, r.weapon);
}
function startRun(tree, mode = 'hell', heat = 0, weapon = CH.weapons[0]) {
  UI.setPrompt(null);
  const g = new Game({
    tree, mode, heat, weapon, deck: activeDeck(), blessing: run.blessing, meal: run.meal, mealRar: run.mealRar, god: DEBUG && new URLSearchParams(location.search).has('god'),
    toggleMute: () => { setMuted(!save.muted); persist(); return save.muted; },
    onEnd: (r) => { run = { blessing: null, meal: null, mealRar: null }; persist(); toHub(r); },
  });
  scene = g; window.__game = DEBUG ? g : undefined;
  clearFlags(); UI.hudShow(true, 'run');
  sfx.rage();
  g.start();
}

// ---- title buttons ----
{ // the cover leans towards the mouse or finger, like a card in the hand
  const T = document.getElementById('title'), A = T.querySelector('.tart');
  T.addEventListener('pointermove', (e) => { A.style.setProperty('--rx', ((0.5 - e.clientY / innerHeight) * 9).toFixed(2) + 'deg'); A.style.setProperty('--ry', ((e.clientX / innerWidth - 0.5) * 12).toFixed(2) + 'deg'); });
}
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
document.getElementById('tTheme').addEventListener('click', () => { initAudio(); const T = cycleTitle(); styleTitle(document.getElementById('title')); sfx.card(); UI.toast(`🎨 ${T.name}`); });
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
  if (e.key === 'L') g.grantLv(1);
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
  last = now; if (scene && !scene.paused && !scene.busy && !document.hidden) guard(el);
  const dt = Math.min(0.05, el / 1000);
  pollInput();
  if (consume('pause') && scene instanceof Game) scene.togglePause();
  if (scene) { scene.update(dt); scene.draw(ctx, W, H); }
  if (DEBUG) window.__scene = scene;
}
showTitle();
requestAnimationFrame(frame);
UI.bootDone();
// Offline copy and data saver (sw.js). Not on localhost, so edits always show.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) navigator.serviceWorker.register('sw.js').catch(() => {});
