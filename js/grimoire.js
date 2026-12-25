// The Grimoire: which lore pages are open (lore.js holds the words) and the book you read them in, at the stand in every garden.
// A page once found is kept for good in meta.lore.got, because prestige and replanting reset the numbers that opened it.
import { BOOKS, PAGES, originalPagesFound } from './lore.js';
import { storyArchive } from './story.js';
import { save, meta, persistMeta, peekProfile } from './save.js';
import { CH, ORDER } from './characters.js';
import { openPanel, closePanel, head, chip } from './ui.js';
import { isTouch } from './util.js';
import { sfx } from './audio.js';

const LORE = () => { const l = (meta.lore = meta.lore || {}); l.got = l.got || {}; l.seen = l.seen || {}; return l; };
export const isOpen = (p) => !!(save.bighack || LORE().got[p.id]); // BIGHACK shows every page but does not keep them
const isNew = (p) => isOpen(p) && !LORE().seen[p.id];
export const unread = () => PAGES.filter(isNew).length;

// Every hero's progress added together. Heroes with BIGHACK on are left out: borrowed progress opens nothing for good.
export function progressOf() {
  const all = ORDER.map((id) => [id, id === meta.hero ? save : peekProfile(id)]).filter(([, s]) => !s.bighack);
  const sum = (f) => all.reduce((a, [, s]) => a + (f(s) || 0), 0), max = (f) => all.reduce((a, [, s]) => Math.max(a, f(s) || 0), 0);
  const by = (f) => Object.fromEntries(ORDER.map((id) => [id, f((all.find((q) => q[0] === id) || [0, {}])[1]) || 0]));
  const story = by((s) => (s.story || {}).ch), hol = meta.hol || {};
  return {
    runs: sum((s) => s.runs), wins: sum((s) => s.wins), winsOf: by((s) => s.wins), heroes: all.filter(([, s]) => s.runs > 0).length,
    ducks: sum((s) => s.ducksDelivered), kills: sum((s) => s.totalKills), bosses: sum((s) => s.dragonKills), gauntlets: sum((s) => s.gauntletWins),
    story, ch: Math.max(...Object.values(story)), told: Object.values(story).filter((n) => n >= 1).length,
    heat: max((s) => Math.max(s.maxHeat || 0, (s.peak || {}).heat || 0)), prestige: max((s) => s.prestige), hoard: max((s) => s.hoard), stars: max((s) => s.gardenStars),
    golden: max((s) => s.bestGolden), deep: max((s) => s.deepBest), arena: max((s) => s.arenaBest), arenaWins: sum((s) => s.arenaWins), clash: sum((s) => s.clashWins), lanes: sum((s) => s.lanesWins),
    relics: new Set(all.flatMap(([, s]) => Object.keys(s.relics || {}))).size, gerald: all.some(([, s]) => s.geraldSeen),
    hol, events: Object.values(hol).filter((h) => h.xp > 0).length,
  };
}
// Opens every page whose deed is done; returns the new ones. Some pages count pages, so go round until nothing opens.
export function scanLore() {
  const L = LORE(), S = progressOf(), out = [];
  for (let more = true; more;) {
    more = false; S.pages = originalPagesFound(L.got);
    for (const p of PAGES) if (!L.got[p.id] && p.open(S)) { L.got[p.id] = 1; out.push(p); more = true; }
  }
  if (out.length) persistMeta();
  return out;
}

const bookOf = (p) => BOOKS.find((b) => b.id === p.book);
const shown = () => BOOKS.filter((b) => b.id !== 'none' || b.pages.some(isOpen)); // the last book is not on the shelf until one of its pages is
export const verses = (p) => p.v.map((t, i) => `<p><b>${i + 1}</b>${t}</p>`).join('') + (p.crayon ? `<p class="gcray">${p.crayon}</p>` : '');

// The shelf and the open book. Resolves when the player walks away.
export function grimoire() {
  return new Promise((res) => {
    const done = () => { closePanel(); res(); };
    const shelf = (from) => {
      const bs = shown(), got = PAGES.filter(isOpen).length, all = got === PAGES.length;
      const next = PAGES.find(isNew), lock = PAGES.find((p) => !isOpen(p) && p.book !== 'none' && p.book !== 'year') || PAGES.find((p) => !isOpen(p));
      const pn = openPanel(`${head('The Grimoire', chip(`📖 ${got}/${PAGES.length}`, all ? 'mint' : ''))}
        <div class="gshelf">${bs.map((b) => { const n = b.pages.filter(isOpen).length, w = b.pages.filter(isNew).length;
    return `<button class="gbook ${n ? '' : 'shut'}" data-b="${b.id}" style="--tc:${b.col}" title="${b.sub}">${w ? `<em>${w} new</em>` : ''}<span class="ati">${b.icon}</span><b>${b.name}</b><small>${n}/${b.pages.length}</small></button>`; }).join('')}</div>
        ${lock ? `<p class="ghint">🔒 A page to find: ${lock.hint}</p>` : ''}
        <div class="btns">${next ? `<button class="btn" id="gNext">Read: ${next.title}</button>` : ''}<button class="btn" id="gStory">📚 Story archive</button><button class="btn alt" id="pClose">Close</button></div>`, 'menu grim', true);
      pn.querySelector('#pClose').onclick = done;
      pn.querySelector('#gStory').onclick = archive;
      pn.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { const k = bs.find((q) => q.id === b.dataset.b); read(k.pages.find(isNew) || k.pages.find(isOpen) || k.pages[0]); }; });
      const go = pn.querySelector('#gNext'); if (go) go.onclick = () => read(next);
      const f = (from && pn.querySelector(`[data-b="${from}"]`)) || go; if (f && !isTouch) f.focus({ preventScroll: true });
    };
    // Optional replay with the current profile's earned flags; never changes progression.
    const archive = () => {
      const entries = storyArchive(CH.id, save);
      const pn = openPanel(`${head(CH.name + ' · Story archive', chip(`${entries.length}/7`))}
        <p class="psub">Read the chapters you have reached. Endings open only after a victory. No rewards or progress are changed.</p>
        <div class="garchive">${entries.length ? entries.map((e, i) => `<button class="btn alt" data-story="${i}">${e.complete ? '📖' : '🔖'} ${e.title}</button>`).join('') : '<p>Begin a story at the Hell portal to find your first chapter.</p>'}</div>
        <div class="btns"><button class="btn alt" id="pClose">Shelf</button></div>`, 'menu grim', true);
      pn.querySelector('#pClose').onclick = () => shelf();
      pn.querySelectorAll('[data-story]').forEach((b) => { b.onclick = () => storyRead(entries, +b.dataset.story); });
    };
    const storyRead = (entries, i) => {
      const entry = entries[i], r = CH.royals, ps = r.princesses || [];
      const names = { queen: r.queen.name, princess: ps[0]?.name || r.queen.name, princess2: ps[1]?.name || r.queen.name, casual: CH.id === 'kenny' ? CH.name : (CH.short || CH.name), dacius: CH.name };
      const pn = openPanel(`${head('Story archive', chip(`${i + 1}/${entries.length}`))}
        <article class="gpage" tabindex="0"><h3>${entry.title}</h3><div class="gstory">${entry.scenes.map((sc) => `<h4>${sc.title}</h4>${sc.lines.map(([who, line]) => `<p><strong>${names[who] || who}</strong><br>${line}</p>`).join('')}`).join('')}</div></article>
        <div class="btns"><button class="btn alt" id="pClose">Archive</button>${i + 1 < entries.length ? '<button class="btn" id="gNext">Next chapter</button>' : ''}</div>`, 'menu grim open', true);
      pn.scrollTop = 0; pn.querySelector('#pClose').onclick = archive;
      const go = pn.querySelector('#gNext'); if (go) go.onclick = () => storyRead(entries, i + 1);
    };
    const read = (p) => {
      const b = bookOf(p), on = isOpen(p), i = b.pages.indexOf(p); sfx.tick();
      if (on && !LORE().seen[p.id]) { LORE().seen[p.id] = 1; persistMeta(); }
      const nx = b.pages.slice(i + 1).find(isOpen) || PAGES.find(isNew);
      const pn = openPanel(`${head(b.name, chip(`${b.pages.filter(isOpen).length}/${b.pages.length}`))}
        <div class="gtabs">${b.pages.map((q, k) => `<button data-p="${k}" class="${q === p ? 'on' : ''} ${isOpen(q) ? '' : 'shut'} ${isNew(q) ? 'new' : ''}" aria-label="${isOpen(q) ? q.title : `Locked: ${q.hint}`}" title="${isOpen(q) ? q.title : q.hint}">${isOpen(q) ? q.icon : '🔒'}</button>`).join('')}</div>
        ${on ? `<article class="gpage" tabindex="0"><h3>${p.title}</h3><h4>${p.who}</h4><div class="gv">${verses(p)}</div></article>`
    : `<article class="gpage gshut"><span class="aico">🔒</span><h3>This page is stuck shut</h3><h4>${p.hint}</h4></article>`}
        <div class="btns"><button class="btn alt" id="pClose">Shelf</button>${nx ? `<button class="btn" id="gNext">${nx.book === p.book ? 'Next page' : `Read: ${nx.title}`}</button>` : ''}</div>`, 'menu grim open', true);
      pn.style.setProperty('--tc', b.col); pn.scrollTop = 0; // a fresh page starts at the top
      pn.querySelector('#pClose').onclick = () => shelf(b.id);
      pn.querySelectorAll('[data-p]').forEach((t) => { t.onclick = () => read(b.pages[+t.dataset.p]); });
      const go = pn.querySelector('#gNext'); if (go) { go.onclick = () => read(nx); if (!isTouch) go.focus({ preventScroll: true }); }
      const strip = pn.querySelector('.gtabs'), cur = pn.querySelector('.gtabs .on'); strip.scrollLeft = cur.offsetLeft - strip.clientWidth / 2 + 22;
    };
    shelf();
  });
}
