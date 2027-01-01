// Plays the real game in a pretend phone (minidom.mjs) and fails if anything breaks. Run: node test/smoke.mjs
// Fails on: a thrown error, a console error, a menu or a load that never ends, a NaN in the save or in the hero, a blank screen.
// Parts run as their own processes: `walk` (new player: title, hero pick, garden, a Hell Run, pause, quit),
// then `again` (loads that save, visits every place in the garden, reads the save back) and `modes` (every mode for a while).
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ME = fileURLToPath(import.meta.url), [, , part, file, which] = process.argv, KEY = 'dacius-rage-2026';
if (!part) {
  const dir = mkdtempSync(path.join(tmpdir(), 'dacius-')), sv = path.join(dir, 'save.json'), t0 = Date.now();
  const run = (args, env = {}) => new Promise((res) => {
    const c = spawn(process.execPath, [ME, ...args], { stdio: 'inherit', env: { ...process.env, ...env } }), t = setTimeout(() => { console.error(`FAIL ${args[0]}: did not finish`); c.kill('SIGKILL'); }, 100000);
    c.on('exit', (code) => { clearTimeout(t); res(code === 0); });
  });
  const none = { NO_PIXELS: '1' }; // only the first part needs real pictures, the rest just counts what is drawn
  let ok = await run(['walk', sv]);
  if (ok) ok = (await Promise.all([run(['again', sv], none), run(['modes', sv, '0'], none).then(async (a) => await run(['modes', sv, '1'], none) && a)])).every(Boolean);
  rmSync(dir, { recursive: true, force: true });
  console.log(ok ? `smoke test passed in ${Math.round((Date.now() - t0) / 1000)} s` : 'SMOKE TEST FAILED');
  process.exit(ok ? 0 : 1);
}

process.exitCode = 1; // until the very end says otherwise
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; // the same run every time
const { boot, draw } = await import('./minidom.mjs');
const bad = [], fail = (m) => { if (!bad.includes(m)) bad.push(m); };
const $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], js = (f) => import(`../js/${f}.js`);
// always the same day, with an event on
const load = async (save) => { const p = await boot({ search: '?debug', save, time: '2026-12-20T12:00' }); await p.open(); await p.run(0.5); return p; };
const press = (c) => { page.key(c); page.key(c, false); };
const stored = () => Object.fromEntries(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => { try { return [k, JSON.parse(localStorage.getItem(k))]; } catch { fail(`save ${k} is not JSON`); return [k, {}]; } }));

// a screen that draws next to nothing is blank
async function look(name) {
  const n = draw.calls; await page.run(0.2); const per = (draw.calls - n) / 12, c = $('#game');
  if (per < 40) fail(`${name}: blank screen (${per.toFixed(0)} draws a frame)`);
  if (c.shown() < 0.02) fail(`${name}: blank picture`);
}
const numbers = (o, at) => { for (const k in o) if (typeof o[k] === 'number' && o[k] !== o[k]) fail(`${at}.${k} is NaN`); };
function checkSave(o, at) { // JSON turns NaN and Infinity into null
  for (const k in o) if (o[k] === null) fail(`save: ${at}.${k} is empty (NaN?)`); else if (typeof o[k] === 'number' && o[k] < 0 && k !== 'deckOn') fail(`save: ${at}.${k} = ${o[k]}`); else if (typeof o[k] === 'object') checkSave(o[k], `${at}.${k}`);
}
// press the way out of whatever is open until done() is true
async function clear(name, done, last = true) {
  for (let i = 0; i < 90 && !done(); i++) {
    const L = $$('#panel .card, #panel button').filter((b) => !b.disabled && !/rsAgain|hBack/.test(b.id)), x = $('#pClose');
    if (x || L.length) page.tap(x || L[last ? L.length - 1 : 0]); else press('Enter');
    await page.run(0.25);
  }
  if (!done()) fail(`${name}: stuck in ${__scene.constructor.name}, busy ${__scene.busy}, paused ${!!__scene.paused}, on "${($('#panel').textContent || 'nothing open').replace(/\s+/g, ' ').trim().slice(0, 60)}"`);
  return done();
}
const inHub = () => __scene.constructor.name === 'Hub' && !__scene.busy;
const inGame = () => __scene === globalThis.__game && !__game.busy;
// run about, shoot and use every skill for `sec` seconds
async function play(name, sec) {
  const K = ['KeyW', 'KeyD', 'KeyS', 'KeyA'], S = ['KeyI', 'KeyU', 'KeyL', 'KeyK', 'Space', 'KeyP', 'KeyO', 'KeyE'], g = __game; let i = 0;
  await page.run(sec, { each: () => {
    if (__scene !== g) return; const p = g.p; if (p.hp < p.maxHp / 2) p.hp = p.maxHp; if (i++ % 20) return;
    if (g.busy) { const c = $('#panel .card') || $('#panel button'); if (c) page.tap(c); else press('Enter'); return; }
    if (i % 60 === 1) { K.forEach((k) => page.key(k, false)); page.key(K[(i / 60 | 0) % 4]); }
    p.specCdT = p.burstCdT = p.treeCdT = 0; g.ult = 100; press(S[(i / 20 | 0) % S.length]);
  } });
  K.forEach((k) => page.key(k, false)); numbers(g, name); numbers(g.p, `${name} hero`); if (g.pace && !isFinite(g.pace())) fail(`${name}: XP is not a number`);
}

let page;
const parts = {
  async walk() {
    page = await load({}); await look('title');
    page.tap('#tPlay'); await page.run(0.5); if (!$('#hGo')) fail('no hero pick after PLAY'); else page.tap('#hGo');
    await page.run(1); if (!globalThis.__scene || !await clear('first visit', inHub)) return; await look('garden');
    __scene.interact('hell'); await page.run(0.5); if (!await clear('Hell portal', () => __scene === globalThis.__game && !__game.busy, false)) return;
    await look('Hell Run'); await play('Hell Run', 12);
    if (__scene !== __game || !await clear('Hell Run', inGame, false)) return fail('the Hell Run ended early');
    press('Escape'); await page.run(0.3); if (!__game.paused) fail('pause does not open'); page.tap('#pRes'); await page.run(0.3); if (__game.paused) fail('pause does not close');
    page.hide(); await page.run(0.3); if (!__game.paused) page.key('Escape'); await page.run(0.2); page.tap('#pQuit'); page.tap('#pQuit'); await page.run(1); // it asks twice
    if (!await clear('results', inHub)) return; await look('garden after a run');
    const s = stored(); if (!s[KEY] || s[KEY].runs !== 1) fail('the first run was not saved');
    writeFileSync(file, JSON.stringify(s));
  },
  async again() {
    const old = JSON.parse(readFileSync(file)); page = await load(old); const { save } = await js('save'), { MODES } = await js('levels'); await look('title with a save');
    for (const k of ['runs', 'totalKills', 'scales']) if (save[k] !== old[KEY][k]) fail(`${k} was lost on reload: ${old[KEY][k]} -> ${save[k]}`);
    Object.assign(save, { scales: 5000, ducksHeld: 20 }); page.tap('#tPlay'); await page.run(0.4); page.tap('#hGo'); await page.run(1); if (!await clear('garden', inHub)) return;
    const ids = [...new Set(__scene.inter.map((x) => x.id))].filter((x) => !MODES[x] && x !== 'hero' && x !== 'sedan'), window0 = window._l ? Object.keys(window._l).length : 0;
    for (const id of ids) {
      __scene.interact(id); await page.run(0.3);
      for (let i = 0; i < 6; i++) { const L = $$('#panel button, #panel [data-id]').filter((b) => !b.disabled && b.id !== 'pClose'); if (!L.length) break; page.tap(L[Math.random() * L.length | 0]); await page.run(0.15); if (__scene.constructor.name !== 'Hub') break; }
      if (!await clear(`garden: ${id}`, inHub)) return;
    }
    // a card added by hand has to stay in the deck
    const { deckBuilder } = await js('deck'); save.decks.forEach((d) => { d.cards = []; d.mods = []; }); deckBuilder(); await page.run(0.2); const t = $$('#panel .atile')[1].dataset.id, tap = () => page.tap($$('#panel .atile').find((b) => b.dataset.id === t)); tap(); tap(); if (!save.decks.some((d) => d.cards.includes(t))) fail('Deck Builder: the card was not added'); page.tap('#dkClear'); page.tap('#dkUse');
    save.scales = 777; (await js('save')).persist(); page.hide(); if (stored()[KEY].scales !== 777) fail('the save was not written');
    if (window0 && Object.keys(window._l).length > window0 + 3) fail('window listeners pile up');
    // half a save, or one from long ago, must still open
    for (const raw of ['{"runs":3,"sca', 'null', '{"runs":"x","scales":null,"decks":0,"pantry":[]}']) { const s = (await js('save')).peekProfile; localStorage.setItem(`${KEY}:kenny`, raw); try { s('kenny'); } catch (e) { fail(`damaged save: ${e.message}`); } } if (localStorage.getItem(`${KEY}:kenny:bad`) === null) fail('a damaged save was not kept aside'); for (const k of ['', ':bad']) localStorage.removeItem(`${KEY}:kenny${k}`);
  },
  async modes() {
    const done = Object.fromEntries('hell golden dragons endless arena clash lanes'.split(' ').map((m) => [m, true])), sv = { runs: 60, wins: 5, scales: 300, seenIntro: true, ducksDelivered: 100, portalsV: 1, unlocked: { dragons: true }, built: done };
    const HERO = ['dacius', 'twobeard', 'kenny', 'barnold', 'thrillhouse', 'bbear'], all = { [`${KEY}:meta`]: { enteredPortal: true, heroes: { thrillhouse: true, bbear: true } } }; for (const h of HERO) all[h === 'dacius' ? KEY : `${KEY}:${h}`] = sv;
    page = await load(all); const { MODES } = await js('levels'), { heroTrees } = await js('cards'), { heroWeapons } = await js('weapons'), { save } = await js('save');
    const list = Object.keys(MODES).map((m, i) => [m, i]).filter(([, i]) => i % 2 === +which);
    for (const [m, i] of list) {
      const hero = HERO[(i + 1) % 6]; __hero(hero); await page.run(0.3); if (!await clear(`${m}: garden`, inHub)) return;
      const W = heroWeapons(save), T = heroTrees(); __scene.busy = false; __scene.o.onPortal(T[i % T.length], m, i % 4, W[(i * 5) % W.length]); await page.run(0.5);
      if (!await clear(m, inGame, false)) return; await look(m); const n = __game.lvl; await play(m, 3); if (__game.dropXp && __scene === __game && !__game.busy) { __game.dropXp(__game.p.x, __game.p.y, 5000); await play(m, 1.5); if (__game.lvl === n && !__game.pendingLv && MODES[m].cap !== 0) fail(`${m}: no level gained from 5000 XP`); }
      if (__scene !== __game) { fail(`${m}: ended early`); return; }
      if (m === 'endless') { if (!await clear(m, inGame, false)) return; const g = __game; g.p.lv = 0; g.props.push({ k: 'sedan', x: g.p.x, y: g.p.y }); await page.run(0.5); if (!save.relics.sedan) fail(`the parked car was not picked up (busy ${g.busy}, layer ${g.p.lv})`); }
      __game.busy = false; __game.finish('quit'); await page.run(0.5); if (!await clear(`${m}: results`, inHub)) return;
    }
  },
};
await Promise.race([parts[part](), new Promise((r) => setTimeout(r, 1e9))]).catch((e) => fail(`the test stopped: ${e.stack.split('\n').slice(0, 3).join(' ')}`));
if (page) { for (const e of page.errors) fail(`error: ${(e.stack || String(e)).split('\n').slice(0, 4).map((x) => x.trim()).join(' < ')}`); for (const l of page.logs) fail(`console: ${l}`); for (const [c, w] of Object.entries(page.badColors)) fail(`bad colour ${c} ${w}`); }
if (page) for (const [k, v] of Object.entries(stored())) checkSave(v, k);
const say = page ? page.say : console.error; for (const b of bad) say(`FAIL ${part}${which || ''}: ${b}`); if (!bad.length) say(`ok ${part}${which || ''} ${(page.ms / page.frames).toFixed(1)} ms a frame`);
process.exit(bad.length ? 1 : 0);
