// Fan spots: one small thing per stage that the current hero loves (taken from their relics and blurb).
// Walk into it: the hero says a line in their own voice, gets a tiny treat, and it is ticked off for good.
//
// To add one: append { id, icon, name, say, fx } to a hero's list. fx is heal | xp | rage | tune.
import { CH } from './characters.js';
import { save, persist } from './save.js';
import { TS } from './world.js';
import { drawIcon } from './icons.js';
import * as UI from './ui.js';
import { sfx } from './audio.js';

const EGGS = {
  dacius: [
    { id: 'coffee_cart', icon: '☕', name: 'Roadside Coffee Cart', say: 'Two shots. Gerald wants one too.', fx: 'rage' },
    { id: 'duck_pond', icon: '🦆', name: 'Little Duck Pond', say: 'One of mine? No… just a pond duck. Still cute.', fx: 'heal' },
    { id: 'smoker', icon: '🍖', name: 'Backyard Smoker', say: 'Low and slow. Smells like a Saturday.', fx: 'heal' },
  ],
  twobeard: [
    { id: 'hoop', icon: '🏀', name: 'Dungeon Hoop', say: 'Both beards agree: nothing but net.', fx: 'xp' },
    { id: 'apples', icon: '🍎', name: 'Apple Crate', say: 'An apple a day keeps the demons away.', fx: 'heal' },
    { id: 'booster', icon: '🃏', name: 'Lost Booster Pack', say: 'Please be a shiny. PLEASE be a shiny.', fx: 'xp' },
  ],
  kenny: [
    { id: 'box', icon: '📦', name: 'Cardboard Box', say: 'A box! Every cat loves a box. Empty… for now.', fx: 'rage' },
    { id: 'printer', icon: '🖨️', name: 'Abandoned 3D Printer', say: 'Still printing. Tiny cat statue, 14 hours left.', fx: 'xp' },
    { id: 'sponge', icon: '🧽', name: 'Yellow Sponge', say: 'Little guy is soaking up the vibes.', fx: 'heal' },
  ],
  barnold: [
    { id: 'bakery', icon: '🥖', name: 'Tiny Bakery Stand', say: 'One baguette for the road. Merci!', fx: 'heal' },
    { id: 'easel', icon: '✏️', name: 'Sketch Easel', say: 'Quick doodle of the boss. Gave him a mustache.', fx: 'xp' },
    { id: 'candle', icon: '🕯️', name: 'Quiet Candle', say: 'A little prayer. Okay. Back to work.', fx: 'heal' },
  ],
  thrillhouse: [
    { id: 'returns', icon: '📚', name: 'Book Return Slot', say: 'Returned on time. As it should be.', fx: 'xp' },
    { id: 'squirrel', icon: '🐿️', name: 'Squirrel Totem', say: 'Squirrel says hi. I say hi back. Respect.', fx: 'rage' },
    { id: 'essay', icon: '📝', name: 'Lost Essay', say: 'B plus. Lovely use of the semicolon.', fx: 'xp' },
  ],
  bbear: [
    { id: 'piano', icon: '🎹', name: 'Dusty Piano', say: 'Still in tune. Mostly. One more song!', fx: 'tune' },
    { id: 'milkweed', icon: '🐛', name: 'Milkweed Patch', say: 'Snack time, little buddies. Eat up!', fx: 'heal' },
    { id: 'canvas', icon: '🎨', name: 'Blank Canvas', say: "Let's paint this place a little brighter.", fx: 'xp' },
  ],
};
const list = () => EGGS[CH.id] || [];
export const eggsFound = (id = CH.id) => (EGGS[id] || []).filter((e) => save.eggs[e.id]).length;

// one per stage, on open ground well away from the start; unfound ones first
export function placeEgg(G) {
  const W = G.world, l = list(); if (!l.length) return;
  const pool = l.filter((e) => !save.eggs[e.id]), e = (pool.length ? pool : l)[(Math.random() * (pool.length || l.length)) | 0];
  for (let k = 0; k < 300; k++) {
    const tx = 3 + ((Math.random() * (W.w - 6)) | 0), ty = 3 + ((Math.random() * (W.h - 6)) | 0), i = ty * W.w + tx;
    if (W.g[i] !== 0 || W.hgt[i] || W.st[i] || W.g[i - 1] || W.g[i + 1]) continue;
    const x = tx * TS + 8, y = ty * TS + 10;
    if (Math.hypot(x - W.spawnX, y - W.spawnY) < 360 || G.props.some((o) => Math.hypot(o.x - x, o.y - y) < 40)) continue;
    G.props.push({ k: 'egg', id: e.id, x, y }); return;
  }
}

export function drawEgg(ctx, o, y, t) {
  const e = list().find((q) => q.id === o.id); if (!e) return;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(o.x, y, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  drawIcon(ctx, e.icon, o.x, y + Math.sin(t * 2.5) * 1, 16);
  if (Math.sin(t * 1.7 + o.x) > 0.96) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(o.x + 5, y - 17, 2, 2); } // a rare glint, nothing louder
}

export function hitEgg(G, o) {
  const e = list().find((q) => q.id === o.id), p = G.p; if (!e) return;
  const first = !save.eggs[e.id]; save.eggs[e.id] = 1; persist();
  if (e.fx === 'heal') G.heal(p.maxHp * 0.25);
  else if (e.fx === 'xp') G.dropXp(o.x, o.y, 8 + G.levelIdx * 5);
  else if (e.fx === 'rage') { if (!G.rageOn) G.rage = Math.min(100, G.rage + 40); }
  else if (e.fx === 'tune') { G.heal(p.maxHp * 0.15); for (let k = 0; k < 5; k++) setTimeout(() => G.note(o.x + (k - 2) * 7, o.y - 26), k * 120); }
  sfx.relic(); G.burst(o.x, o.y - 8, 18, CH.color, 90, 0.6); G.ring(o.x, o.y, 34, CH.color);
  G.text(p.x, p.y - 34, 0, '#ffffff', false, `"${e.say}"`);
  UI.banner(`${e.icon} ${e.name.toUpperCase()}`, first ? `"${e.say}"  ·  Fan spot ${eggsFound()}/${list().length}` : `"${e.say}"`, 3000, 'win');
}
