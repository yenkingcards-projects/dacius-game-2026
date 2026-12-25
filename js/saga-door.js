// One mismatched door in an ordinary Hell Run house: three optional windows,
// not a level exit. Keep this separate from loot, shrines and secret seals.
import * as UI from './ui.js';
import { sfx } from './audio.js';
import { clearFlags, consume } from './input.js';
import { isTouch } from './util.js';

export const SAGA_WINDOWS = [
  { n: 2, title: 'Dacius Rage 2', name: 'The Sprawl', line: 'Raise a kingdom. Follow the open road into the Void.', c: '#78d9e0', url: 'https://dacius-rage-2.vercel.app/' },
  { n: 3, title: 'Dacius Rage 3', name: 'The Café', line: 'A warm cup, a puzzle and a place for the next guest.', c: '#ffc17a', url: 'https://dacius-rage-3.vercel.app/' },
  { n: 4, title: 'Dacius Rage 4', name: 'A New Day', line: 'A little squad, a long road and a day worth finding.', c: '#d4a3ff', url: 'https://yenkingcards-projects.github.io/Dacius-rage-4/' },
];

// Choose a house first (not a weighted list of tiles: large houses aren't
// favoured), then a good spot within it. All candidates are inside reachable
// ordinary furnished rooms. Do not rearrange tiles or consume any prizes.
export function findSagaDoor(W, loot = []) {
  const groups = [];
  for (const r of W.rooms) {
    if (r.temple) continue;
    const spots = [];
    for (let y = r.y + 3; y < r.y + r.h - 3; y++) for (let x = r.x + 2; x < r.x + r.w - 2; x++) {
      if (W.tile(x, y) !== 3 || W.tile(x - 1, y) !== 3 || W.tile(x + 1, y) !== 3 || W.tile(x, y + 1) !== 3) continue;
      const px = x * 16 + 8, py = y * 16 + 10;
      if (loot.some(o => Math.hypot(o.x - px, o.y - py) < 36)) continue;
      spots.push({ x: px, y: py, room: r });
    }
    if (spots.length) groups.push(spots);
  }
  if (!groups.length) return null;
  let seed = (W.seed ^ 0x3d937ad1) >>> 0;
  const next = n => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n); };
  const spots = groups[next(groups.length)];
  return spots[next(spots.length)];
}

export function clearSagaPrompt() {
  if (!document.body.classList.contains('saga-near')) return;
  document.body.classList.remove('saga-near');
  UI.setPrompt(null);
}

function windowArt(n) {
  // Three scenes cut into the ledger's paper, not imported logos or emoji.
  const art = n === 2
    ? '<path d="M5 43V30l8 0v-6h8v6h8v-6h8v6h8v13zM22 43v-8h7v8M10 27V16l6-5 6 5v8M35 22V14l5-4 5 4v13"/><ellipse cx="27" cy="12" rx="9" ry="5"/><ellipse cx="27" cy="12" rx="3" ry="3"/><path d="M19 8l16 8M17 42h-2m23 0h-2"/>'
    : n === 3
    ? '<path d="M7 43h38M10 39h32M12 22h23v8c0 6-4 9-11 9s-12-3-12-9zM35 24h5a4 4 0 0 1 0 8h-5M17 18c-4-5 5-6 1-11m8 11c-4-5 5-6 1-11m7 11c-4-5 5-6 1-11"/>'
    : '<path d="M5 42h42M10 39l10-10 4 4 8-12 12 18M8 26l4-3m-1-9 4 2m8-9v5m12-2-3 5m10 6-5 2"/><path d="M17 24a10 10 0 0 1 20 0"/><circle cx="27" cy="32" r="7"/><path d="M27 27v5l3 2"/>';
  return '<svg viewBox="0 0 52 49" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="round"><path opacity=".55" d="M3 46V17C3 0 49 0 49 17v29z"/>' + art + '</svg>';
}

export function openSagaDoor(G) {
  if (G.busy || G.endTimer > 0 || G.cut || UI.isPanelOpen()) return false;
  G.busy = true; G.sagaReading = true; clearSagaPrompt(); clearFlags(); sfx.card();
  const panel = UI.openPanel(UI.head('THE UNWRITTEN DOOR') +
    '<p class="saga-line">Someone drew three roads on the back of the feast ledger. Not one has been walked yet.</p>' +
    '<div class="saga-windows" aria-label="Choose a glimpse">' +
    SAGA_WINDOWS.map((w,i) => '<button class="saga-window" style="--tc:' + w.c + '" data-saga="' + i + '" aria-pressed="false">' + windowArt(w.n) + '<strong>' + w.title + '</strong><span>' + w.name + '</span></button>').join('') +
    '</div><div class="saga-detail"><span id="sagaHint"></span><button class="btn big" id="sagaGo">OPEN GAME</button><button class="btn alt" id="pClose">BACK</button></div>' +
    '<small class="saga-note">Opens a separate game in a new tab. Return here to keep playing.</small>', 'menu saga-panel', true);
  let selected = 0;
  const tiles = [...panel.querySelectorAll('[data-saga]')];
  const select = i => {
    selected = i; tiles.forEach((b,j) => { b.classList.toggle('sel',i === j); b.setAttribute('aria-pressed',String(i === j)); });
    panel.querySelector('#sagaHint').textContent = SAGA_WINDOWS[i].line;
  };
  tiles.forEach((b,i) => b.addEventListener('click', () => { select(i); sfx.card(); }));
  select(0);
  panel.querySelector('#sagaGo').onclick = () => { window.open(SAGA_WINDOWS[selected].url, '_blank', 'noopener,noreferrer'); };
  panel.querySelector('#pClose').onclick = () => { UI.closePanel(); clearFlags(); G.sagaReading = false; G.busy = false; sfx.card(); };
  return true;
}

export function updateSagaDoor(G) {
  const p = G.p, o = G.sagaDoor, act = consume('saga');
  const near = !!o && !G.endTimer && G.world.roomAt(p.x,p.y) === o.room && p.lv === 0 && !p.jump && !p.mv && p.dashT <= 0 && p.car <= 0 && Math.hypot(p.x-o.x,p.y-o.y) <= 29;
  if (!near) { clearSagaPrompt(); return false; }
  document.body.classList.add('saga-near');
  UI.setPrompt(isTouch ? 'An odd door' : '<b>E</b> An odd door');
  return act && openSagaDoor(G);
}

// Small, solid painted door. No pulsing, flashing, or lighting overlay.
export function drawSagaDoor(ctx, o) {
  const x = o.x, y = o.y;
  ctx.save(); ctx.translate(x,y);
  const R = (a,b,w,h,c) => { ctx.fillStyle=c; ctx.fillRect(a,b,w,h); };
  const arch = (w,h,c) => { ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(-w/2,0);ctx.lineTo(-w/2,-h+w/2);ctx.arc(0,-h+w/2,w/2,Math.PI,0);ctx.lineTo(w/2,0);ctx.closePath();ctx.fill(); };
  ctx.fillStyle='#15121985';ctx.beginPath();ctx.ellipse(0,1,15,5,0,0,Math.PI*2);ctx.fill();
  R(-16,0,32,4,'#29272f'); R(-15,-1,30,3,'#8b8390'); R(-12,-2,24,2,'#d2bfa8');
  arch(29,39,'#1d1820'); arch(25,36,'#a29582'); arch(21,33,'#382d32'); arch(17,30,'#695141');
  for(let i=-7;i<8;i+=5) R(i,-22,1,20,'#443339');
  R(-10,-25,3,3,'#ede1c6');R(-12,-20,3,5,'#716979');R(9,-23,3,5,'#716979');
  // Three tiny notches cut in the top. A conspicuous repair, not a sign.
  R(-6,-29,3,5,'#78d9e0');R(-1,-31,3,5,'#ffc17a');R(4,-29,3,5,'#d4a3ff');
  R(5,-11,4,4,'#2a2024');R(6,-11,2,2,'#ffd481');
  R(-9,-16,3,1,'#d2bfa8'); R(-9,-15,1,4,'#d2bfa8'); // the mismatched seam
  ctx.restore();
}
