// The lairs of the five events in calendar.js: five rooms per version (A = odd years, B = even years), each a hall of foes
// and one boss from partybosses.js. Rooms run on lair.js. A room here is
//   [name, boss, [floor, brick, rock, background, ring, carpet], what the queen says, what the princess says]
// Health, damage and reward go by room number (TUNE), so any boss fits any room. MODES[mode].levels picks this year's version.
import { TAU } from './util.js';
import { TS } from './world.js';
import { MODES } from './levels.js';
import { HOLIDAYS, dress } from './holidays.js';
import { R, E, P } from './sprites.js';
import { drawIcon } from './icons.js';
import { line } from './bossart.js';
import './lair.js';
import './partybosses.js';

const TUNE = [[6500, 14, 5], [9200, 16, 7], [12500, 17, 9], [16000, 18, 12], [21000, 20, 20]], HPM = [1.2, 1.7, 2.3, 3, 3.8];
const WAVES = ([s, l, f, g]) => [ // s small, l leaps, f flies and shoots, g giant
  [[[s, 12]], [[s, 10], [l, 6]], [[l, 11], [l, 1, 1]]],
  [[[l, 12]], [[s, 16], [g, 1]], [[f, 7], [s, 10], [g, 1]]],
  [[[f, 7], [s, 10]], [[f, 10], [f, 1, 1]], [[f, 8], [l, 12], [g, 2]]],
  [[[s, 22]], [[f, 10], [g, 3]], [[s, 14], [l, 12], [g, 1, 1]]],
  [[[l, 18], [g, 2]], [[f, 11], [s, 18]], [[g, 5], [s, 12], [g, 1, 1]]],
];
const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const BOW = ['#ff5a4a', '#ff9a3a', '#ffe04a', '#5cc44c', '#5ab4ff', '#ac66f2'], PARTY = ['#ff5a4a', '#ffd24c', '#5cc44c', '#5ab4ff', '#ff90c4', '#ac66f2'], INK = '#1d1420';

// ───────── baked into the floor once ─────────
const each = (W, n, fn) => { for (let i = 0; i < n; i++) { const s = (k) => ((Math.sin(i * 12.9 + k) * 43758.5) % 1 + 1) % 1, x = s(1) * W.pw, y = s(2) * W.ph; if (W.g[W.idx(x, y)] !== 2) fn(Math.round(x), Math.round(y), s, i); } };
const top = (step, fn) => { let i = 0; for (let x = 4 * TS; x < 37 * TS; x += step) fn(x, 8 * TS + 2, i++); }; // along the hall's back wall
const swag = (x) => Math.sin((((x / TS) % 6) / 6) * Math.PI) * 10;
const rug = (c, W, col, hi) => { const r = (x, y, w, h, k) => R(c, x, y, w, h, k), x0 = 3 * TS, w = W.gate[0] * TS + 5 * TS - x0, y = W.cy - 22; r(x0, y, w, 44, '#0003'); r(x0, y + 2, w, 40, col); r(x0, y + 5, w, 2, hi); r(x0, y + 37, w, 2, hi); return [x0, w, y]; };
const DECO = {
  twobeard(c, W, v, col) { // confetti, bunting, rune stones and shields on the wall
    const [x0, w, y] = rug(c, W, col, '#ffd24c'); for (let x = x0 + 14; x < x0 + w - 14; x += 36) { line(c, [x, y + 30, x, y + 14, x + 6, y + 18, x, y + 22, x + 6, y + 30], 2, '#ffd24c88'); }
    each(W, 260, (x, y, s, i) => { c.globalAlpha = 0.75; R(c, x, y, 2 + (i % 2), 1 + (i % 3 === 0), PARTY[i % 6]); c.globalAlpha = 1; }); each(W, 9, (x, y, s, i) => { R(c, x - 7, y - 13, 14, 16, INK); R(c, x - 6, y - 12, 12, 14, '#7c8aa0'); R(c, x - 6, y - 12, 12, 2, '#b8c4d4'); line(c, i % 2 ? [x, y - 1, x, y - 9, x + 3, y - 6] : [x - 2, y - 1, x + 2, y - 9, x - 2, y - 9, x + 2, y - 1], 1.6, v ? '#5affc8' : '#9af0ff'); });
    top(3, (x, y, i) => { R(c, x, y + swag(x), 3, 1, '#ffffffaa'); if (i % 4 === 0) P(c, [x, y + swag(x), x + 8, y + swag(x), x + 4, y + swag(x) + 8], PARTY[(i / 4) % 6]); }); top(96, (x, y, i) => { E(c, x + 48, y - 2, 8, 8, INK); E(c, x + 48, y - 2, 7, 7, ['#e03c32', '#3a7ad8'][i % 2]); R(c, x + 41, y - 3, 14, 2, '#ffd24c'); R(c, x + 47, y - 9, 2, 14, '#ffd24c'); E(c, x + 48, y - 2, 2.4, 2.4, '#dfe5f0'); });
  },
  love(c, W, v, col) { // thorny red vines, roses and petals
    const [x0, w, y] = rug(c, W, col, '#ffb0c8'); for (let x = x0 + 16; x < x0 + w - 12; x += 40) { c.globalAlpha = 0.5; drawIcon(c, v ? '💔' : '❤️', x, y + 30, 14); c.globalAlpha = 1; }
    each(W, 24, (x, y, s, i) => { let a = s(3) * TAU, X = x, Y = y; const pts = [x, y]; for (let k = 0; k < 14; k++) { a += (s(k + 9) - 0.5) * 1.1; X += Math.cos(a) * 8; Y += Math.sin(a) * 6; if (W.g[W.idx(X, Y)] === 2) break; pts.push(X, Y); } if (pts.length < 6) return; line(c, pts, 5, '#2a0410'); line(c, pts, 3, i % 3 ? '#a01838' : '#5a1a3a'); for (let k = 2; k < pts.length - 1; k += 4) P(c, [pts[k] - 2, pts[k + 1], pts[k] + 2, pts[k + 1], pts[k] + (k % 8 ? 3 : -3), pts[k + 1] - 6], '#ff9ab0'); if (i % 2) drawIcon(c, '🌹', X, Y + 4, 12); });
    each(W, 120, (x, y, s, i) => { E(c, x, y, 2.4, 1.4, ['#ff5a7a', '#ff9ac0', '#c42850'][i % 3]); }); top(4, (x, y, i) => { R(c, x, y + swag(x), 5, 4, i % 2 ? '#8a1438' : '#b02048'); if (i % 6 === 0) drawIcon(c, '🌹', x, y + swag(x) + 8, 10); else if (i % 3 === 0) P(c, [x, y + swag(x) + 3, x + 4, y + swag(x) + 3, x + 2, y + swag(x) + 9], '#ff9ab0'); });
  },
  irish(c, W, v, col) { // a cereal bowl from the inside: hoops, marshmallows, milk and a rainbow runner
    const [x0, w, y] = rug(c, W, '#ffffff', col); BOW.forEach((k, i) => R(c, x0, y + 8 + i * 4.6, w, 5, k)); R(c, x0, y + 8, w, 1, '#ffffff88');
    each(W, 30, (x, y, s) => { c.globalAlpha = 0.7; E(c, x, y, 9 + s(3) * 13, 5 + s(4) * 6, '#ffffff'); E(c, x - 2, y + 1, 5 + s(3) * 9, 3 + s(4) * 4, '#eaf2fa'); c.globalAlpha = 1; }); each(W, 90, (x, y, s, i) => { E(c, x, y, 4.4, 3.4, '#8a5a20'); E(c, x, y - 0.6, 3.8, 2.8, '#e0a850'); E(c, x, y - 0.4, 1.4, 1, '#a8702a'); });
    each(W, 46, (x, y, s, i) => drawIcon(c, ['🍀', '🌙', '⭐', '💗', '🌈', '🎈'][i % 6], x, y + 5, 11)); top(4, (x, y, i) => { const h = 5 + Math.sin(x * 0.12) * 3 + (i % 7 === 0 ? 6 : 0); R(c, x, y - 2, 4, h, '#ffffff'); R(c, x, y - 2 + h, 4, 1, '#c0d4e8'); }); // milk running down the wall
  },
  queen(c, W, v, col) { // a garden path, flowers, toadstools, or the pages of a book
    const [x0, w, y] = rug(c, W, col, v ? '#ffcf7a' : '#ffffff'); for (let x = x0 + 12; x < x0 + w - 12; x += 24) { E(c, x, y + 22 + ((x / 24) % 2) * 5, 8, 5, '#ffffff55'); E(c, x + 10, y + 14, 6, 4, '#ffffff44'); }
    if (v) each(W, 22, (x, y, s, i) => { c.save(); c.translate(x, y); c.rotate(s(3) * 1.4 - 0.7); R(c, -9, -7, 18, 14, '#8a6a4a'); R(c, -8, -6, 16, 12, '#fff4d8'); for (let k = 0; k < 4; k++) R(c, -6, -4 + k * 2.4, 8 + (k * 3) % 5, 1, '#b09a7a'); if (i % 3 === 0) R(c, -6, -4, 4, 4, '#e0407a'); c.restore(); }); else each(W, 130, (x, y, s, i) => { R(c, x, y, 1, 4, '#3f8a4a'); R(c, x + 2, y + 1, 1, 3, '#5cc44c'); });
    each(W, 110, (x, y, s, i) => { const k = ['#ff9ad0', '#ffffff', '#c8a0ff', '#fff0a0', '#8ac8ff'][i % 5]; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) R(c, x + a - 1, y + b - 1, 2, 2, k); R(c, x - 1, y - 1, 2, 2, '#ffb02e'); }); each(W, 16, (x, y, s, i) => drawIcon(c, i % 2 ? '🍄' : '🌷', x, y + 6, 13));
    top(4, (x, y, i) => { R(c, x, y + swag(x), 4, 3, i % 2 ? '#3f8a4a' : '#5cc44c'); if (i % 4 === 0) E(c, x + 2, y + swag(x) + 4, 3, 2.6, ['#ff9ad0', '#ffffff', '#c8a0ff'][(i / 4) % 3]); });
  },
  ragefest(c, W, v, col) { // the valley: glowing cracks, bones, a road. Odd years fire, even years ice
    const hot = v ? ['#0a2a4a', '#3aa0e0', '#d8f8ff'] : ['#3a0800', '#ff5a1a', '#ffd24c'], [x0, w, y] = rug(c, W, col, hot[1] + '88'); for (let x = x0 + 18; x < x0 + w - 12; x += 44) { c.globalAlpha = 0.55; drawIcon(c, '💀', x, y + 29, 13); c.globalAlpha = 1; }
    each(W, 34, (x, y, s) => { let a = s(3) * TAU, X = x, Y = y; const pts = [x, y]; for (let k = 0; k < 9; k++) { a += (s(k + 9) - 0.5) * 2; X += Math.cos(a) * 9; Y += Math.sin(a) * 6; if (W.g[W.idx(X, Y)] === 2) break; pts.push(X, Y); } if (pts.length < 6) return; line(c, pts, 6, hot[0]); line(c, pts, 3, hot[1]); line(c, pts, 1, hot[2]); });
    each(W, 22, (x, y, s, i) => { if (i % 3) { line(c, [x - 5, y, x + 5, y - 3], 2.4, '#c8b89a'); for (const q of [-5, 5]) E(c, x + q, y - (q > 0 ? 3 : 0), 2, 2, '#e8dcc0'); } else if (v) P(c, [x - 5, y + 3, x - 2, y - 12, x + 1, y - 2, x + 4, y - 8, x + 7, y + 3], '#b8ecff'); else { E(c, x, y, 9, 4, '#7a1a08'); E(c, x, y, 7, 3, '#ff7a1a'); E(c, x - 1, y, 4, 1.6, '#ffe04a'); } });
    top(8, (x, y, i) => { if (v) P(c, [x, y - 2, x + 7, y - 2, x + 3.5, y + 6 + ((i * 7) % 12)], i % 2 ? '#c8f0ff' : '#8ad0f0'); else { const h = 5 + (i * 5) % 11; R(c, x + 1, y - 2, 5, h, '#ff5a1a'); R(c, x + 2, y - 2, 2, h + 2, '#ffcf4a'); } });
  },
};

// ───────── the rooms ─────────
const FOE = { twobeard: ['vike', 'vcake', 'vraven', 'vtroll'], love: ['lvbug', 'lvrose', 'lvcherub', 'lvthorn'], irish: ['irlep', 'irmallow', 'ircoin', 'irstone'], queen: ['fgnome', 'fshroom', 'fbook', 'ftroll'], ragefest: ['hhench', 'hgoat', 'hletter', 'hogre'] };
const GATES = { // a, b post stripes · top cap · lamp · door, door2 · icon on the post · puff when foes arrive
  twobeard: [{ a: '#8a5a32', b: '#a8703c', top: '#ffd24c', lamp: ['#ff9a3a', '#ffd24c'], door: ['#8a5a32', '#5a3820'], icon: '🪓', puff: '#ffd24c' }, { a: '#4a3a8a', b: '#6a5ab0', top: '#5affc8', lamp: ['#5affc8', '#b07aff'], door: ['#5a4aa0', '#34286a'], icon: '🪓', puff: '#5affc8' }],
  love: [{ a: '#8a1438', b: '#c42850', top: '#3f8a4a', lamp: ['#ff5a7a', '#ffb0c8'], door: ['#a01838', '#5a0c20'], icon: '🌹', puff: '#ff9ac0' }, { a: '#4a1a5a', b: '#8a2a7a', top: '#ff5a9a', lamp: ['#ff5a9a', '#d05aff'], door: ['#6a1a5a', '#34082c'], icon: '💔', puff: '#ff5a9a' }],
  irish: [{ a: '#ffffff', b: '#5cc44c', top: '#ffd24c', lamp: ['#ffd24c', '#fff3b0'], door: ['#ffd24c', '#cf9022'], icon: '🍀', puff: '#c4ee6c' }, { a: '#ffffff', b: '#5ab4ff', top: '#ff90c4', lamp: ['#ffe04a', '#ff90c4'], door: ['#ff9a3a', '#ac66f2'], icon: '🌈', puff: '#ffffff' }],
  queen: [{ a: '#ffe4f2', b: '#ff9ad0', top: '#5cc44c', lamp: ['#fff0a0', '#ff9ad0'], door: ['#ff9ad0', '#c8608a'], icon: '🌸', puff: '#ffd0f0' }, { a: '#fff4d8', b: '#c8a0ff', top: '#ffcf7a', lamp: ['#ffcf7a', '#e0b0ff'], door: ['#8a3ac0', '#5a1f8a'], icon: '📖', puff: '#e0b0ff' }],
  ragefest: [{ a: '#2a1418', b: '#5a1c18', top: '#ff7a1a', lamp: ['#ffcf4a', '#ff5a1a'], door: ['#5a1c18', '#2a0c0e'], icon: '💀', puff: '#ff7a1a' }, { a: '#24406a', b: '#5aa0d8', top: '#e8f8ff', lamp: ['#ffffff', '#86e4ff'], door: ['#5aa0d8', '#24406a'], icon: '💀', puff: '#c8f0ff' }],
};
const SETS = {
  twobeard: [[
    ['The Rainbow Bridge', 'heimdall', ['#5a6a94', '#c8a860', '#4a5a88', '#0a1024', '#ffd24c', '#3a7ad8']],
    ['The Thunder Hall', 'thor', ['#4a5470', '#8a94a8', '#3a4460', '#080c18', '#9af0ff', '#c42a38'], 'That doorman checked the list four times, champion. Twobeard was never on it.', 'Next is THOR! When he throws his hammer it comes BACK. Jump both times!'],
    ['The Wolf’s Dinner', 'fenrir', ['#3c4660', '#6a7490', '#2c3650', '#060a14', '#8ab4ff', '#24406a'], 'Something has eaten the first birthday cake. It left a very large paw print.', 'He bites three times and then his teeth get stuck in the floor. Silly wolf.'],
    ['The Hall of Tricks', 'loki', ['#33503e', '#b8923a', '#264030', '#06120a', '#5cff8a', '#2c7d3e'], 'Open none of the presents in this room. None of them.', 'Dash right THROUGH Loki. He hates that!'],
    ['The All-Father’s Table', 'odin', ['#4a4468', '#d8a83a', '#34305a', '#0a0818', '#ffd24c', '#1c2444'], 'The top table. Odin ate the birthday cake and says there was no birthday.', 'There WAS a birthday! Tell him, Champion! And bring back a slice!'],
  ], [
    ['Freya’s Meadow', 'freya', ['#5a4a88', '#c8a0e8', '#44386c', '#0c0820', '#ffb0e0', '#8a4ae0']],
    ['The Broken Chain', 'fenrir', ['#34406a', '#5a6a9a', '#26305a', '#060818', '#5affc8', '#1c3a5a'], 'Freya says the wolf got out. Freya also says it was not her fault.', 'Do not let him lick you. It is NOT a nice lick.'],
    ['The Trickster’s Tent', 'loki', ['#2c5048', '#8a6ac0', '#1e3c38', '#04100e', '#5cff8a', '#4a2a7a'], 'Loki sold tickets to the end of the world. It sold out.', 'Is it a party or a battle? BOTH! Dash through him!'],
    ['The Last Feast', 'odin', ['#443c70', '#b89ae0', '#302858', '#0a0620', '#5affc8', '#2a1a5a'], 'Odin will not leave the table until somebody sings.', 'Dodge all his spears and then he has to walk over and get them.'],
    ['Ragnarök ’n’ Roll', 'surtr', ['#4a2a34', '#c85a2a', '#34181e', '#100408', '#ff7a1a', '#8a2a1a'], 'A giant made of fire came to light the candles. All of the candles. And the hall.', 'He swings two times! TWO! Then go go go!'],
  ]],
  love: [[
    ['The Briar Gate', 'bramble', ['#5a2434', '#a02848', '#4a1428', '#12020a', '#ff5a7a', '#8a1438']],
    ['The Candy Box', 'sweetheart', ['#7a3a54', '#e87a9a', '#5a2438', '#18040c', '#ffb0c8', '#c93f84'], 'The knight is down. I smell sugar. That is never a good sign.', 'It is a giant candy heart! It says BE MINE. Do not be its.'],
    ['The Greenhouse of Teeth', 'rosie', ['#4a3a34', '#8a3a4a', '#3a2028', '#0e0608', '#ff8aa0', '#3f5a34'], 'Somebody has been watering the roses with something they should not have.', 'She bites three times and then she has hiccups!'],
    ['Cloud Nine', 'cupid', ['#8a5a78', '#ffb0d0', '#6a3a58', '#1e0a18', '#ffffff', '#ff7aa8'], 'Be kind, champion. He has not had a single card this year.', 'Count his arrows! When they run out he just flaps at you.'],
    ['The Throne of Thorns', 'briar', ['#4a1828', '#c02848', '#340c1c', '#0e0206', '#ff3a6a', '#5a0c24'], 'Queen Briar locked up all the love in the kingdom, and then she lost the key.', 'We can give her a card after. But FIRST you have to win!'],
  ], [
    ['The Bug’s Nest', 'lovebug', ['#6a2a58', '#d05a9a', '#4a1a40', '#160414', '#ff9ac0', '#8a2a7a']],
    ['The Wilted Garden', 'rosie', ['#4a3048', '#8a3a6a', '#341e34', '#0e060e', '#ff8aa0', '#4a3a4a'], 'The love bug was very contagious. Wash your hands.', 'The flowers are SAD and they have TEETH.'],
    ['The Knight of Sorrows', 'bramble', ['#4a2444', '#a03070', '#34142e', '#0e040c', '#ff5a7a', '#6a1440'], 'Sir Bramble’s heart was broken too. He is taking it out on the furniture.', 'Make him run into a pillar! It is for his own good.'],
    ['The Empty Quiver', 'cupid', ['#6a4a80', '#c890e8', '#4a3260', '#140a1e', '#ffffff', '#a85ac8'], 'Cupid says love is cancelled. I have written him a firm letter.', 'Dash through him! He is only grumpy because of his socks.'],
    ['The Last Slow Dance', 'breaker', ['#3a1c4a', '#8a2a8a', '#280f36', '#0a0410', '#ff5a9a', '#5a1464'], 'There he is. He plays one sad song, over and over, and it breaks every heart that hears it.', 'Hide from the beam! Then we will sing him a HAPPY one!'],
  ]],
  irish: [[
    ['The Cereal Box', 'paddy', ['#d8b878', '#5cc44c', '#a87a3a', '#0a1c0e', '#ffffff', '#2ca84a']],
    ['The Clover Patch', 'shamrock', ['#8ab868', '#f0e0a0', '#4a8a3a', '#06180a', '#ffffff', '#ffd24c'], 'He was very small and very loud. The next one is neither small nor quiet.', 'It throws its own LEAF. And then it needs it back!'],
    ['The Marshmallow Mile', 'marsh', ['#f0d0e0', '#a0d0ff', '#d898b8', '#1c0c18', '#ffffff', '#ff90c4'], 'Do not eat the floor, champion. Or the walls. Or the boss.', 'Can he eat ONE wall? Please?'],
    ['The End of the Rainbow', 'potgold', ['#b89a5a', '#ffd24c', '#8a6a2a', '#140e04', '#fff6c0', '#cf9022'], 'You have found the pot of gold. I am sorry to say it has found you too.', 'When it has spat out all its money it is just a POT.'],
    ['Breakfast of Kings', 'kingl', ['#7ab070', '#ffd24c', '#3a7a3a', '#04140a', '#c4ff6a', '#2c9a4a'], 'The King himself. He says it is all his: the gold, the cereal and the spoon.', 'Dash THROUGH him when he blinks! That breaks his luck!'],
  ], [
    ['The Soggy Bit', 'marsh', ['#e0d8f0', '#ff90c4', '#a8a0d0', '#100c20', '#ffffff', '#5ab4ff']],
    ['The Wrong Rainbow', 'paddy', ['#a8c8e0', '#ff9a3a', '#6a90b8', '#08121e', '#ffffff', '#5cc44c'], 'Somebody has been taking bites out of the rainbow. Purple is missing completely.', 'This little one is really good at boxing. Watch for two swings!'],
    ['The Milk Lake', 'bowl', ['#c8d8ec', '#5ab4ff', '#8aa4c8', '#0a1220', '#ffffff', '#ffd24c'], 'The bowl is alive. I blame the milk.', 'When it fills up with milk get on a SAUCER!'],
    ['The Last Pot', 'potgold', ['#a89ac8', '#ffd24c', '#6a5a98', '#0e0a1c', '#fff6c0', '#ac66f2'], 'It swallowed every coin so the Wyrm could not have them. Now it will not give them back.', 'It is too full. It is going to be sick. Stand back!'],
    ['Inside the Rainbow', 'wyrm', ['#8aa8d8', '#ff90c4', '#5a70b0', '#0a0c20', '#ffffff', '#ffffff'], 'The Rainbow Wyrm. It ate red first. Then it could not stop.', 'One stripe stays dark! Stand in THAT one!'],
  ]],
  queen: [[
    ['The Front Lawn', 'gnorman', ['#6aa85a', '#ffb8d8', '#3f7a44', '#08180c', '#ffffff', '#e8c8a0']],
    ['The Toadstool Ring', 'mushking', ['#5a8a6a', '#c8a0ff', '#34604a', '#06120e', '#e8d0ff', '#a07ad0'], 'He trod on his own rake. Twice. On my birthday! What a lovely present.', 'Next is a mushroom with a crown. Walk round his stinky cloud, Champion.'],
    ['The Crooked Tower', 'wiz', ['#5a5a94', '#d0b0ff', '#3c3c70', '#0a0a1e', '#ffd24c', '#6a4ac0'], 'This wizard offered to magic me a birthday cake. He magicked me a chicken.', 'I liked the chicken. But dash through him anyway!'],
    ['Grandmother’s Cottage', 'wolf', ['#8a7a6a', '#ff9ad0', '#5c4c44', '#120c0a', '#ffffff', '#c84a7a'], 'What big eyes he has. What a big appetite. What a silly bonnet.', 'He huffs, then he puffs, then he has to sit down!'],
    ['The Midnight Ball', 'godmonster', ['#7a4a8a', '#ff9ad0', '#54306a', '#12061a', '#fff0a0', '#d84aa8'], 'She was not invited, so she turned all of my guests into pumpkins. At MY party.', 'Happy birthday, Mama! Champion is getting you the best present EVER!'],
  ], [
    ['Once Upon a Wall', 'humpty', ['#a89ac0', '#ffcf7a', '#74688c', '#100c1a', '#ffffff', '#8a6ac0']],
    ['The Page with the Wolf', 'wolf', ['#9a8a94', '#e8c8ff', '#685a68', '#100a10', '#ffcf7a', '#a04a7a'], 'We did try to put him together again. There was some left over.', 'I know this page. I always turn it over very fast.'],
    ['The Chapter of Spells', 'wiz', ['#6a5aa0', '#ffcf7a', '#463a78', '#0c081c', '#e0b0ff', '#4a2aa0'], 'Somebody has been crossing words out. The spells are coming out wrong.', 'One of them turned a duck into TWO ducks. That was a good one.'],
    ['The Illustrated Wood', 'mushking', ['#6a8a78', '#ffb8e0', '#446050', '#08120e', '#ffcf7a', '#7a5ab0'], 'Nearly the last page. I can hear the book breathing.', 'Books are not supposed to do that.'],
    ['The End', 'storybook', ['#c8b890', '#a06ad8', '#8a7a58', '#140e18', '#ffffff', '#8a3ac0'], 'The Storybook wants a sad ending, on my birthday. I should like to speak to the author.', 'WE are the author! They lived happily ever after! Go, Champion!'],
  ]],
  ragefest: [[
    ['The Employee Entrance', 'hoss', ['#4a2420', '#a83a24', '#34140f', '#0e0202', '#ff8a3a', '#2a1014']],
    ['The Kennels', 'cerberus', ['#44201c', '#8a2a20', '#2e100e', '#0c0202', '#ffcf4a', '#4a1414'], 'The henchman has asked for the rest of the day off. Granted.', 'THREE doggies! Stand in the middle and they bite each other!'],
    ['The Office of Bad Advice', 'screwtape', ['#4a3430', '#a87a3a', '#302020', '#0c0606', '#f0dcb0', '#3a3448'], 'He writes letters telling people to be unkind. Do not read them, champion. Return them.', 'He is a very rude uncle. When his pen breaks, GET HIM.'],
    ['The Crossroads', 'devil', ['#501c1c', '#d04020', '#380c10', '#100204', '#ffd24c', '#5a0c12'], 'He will offer you a deal. It is a bad one. It is always a bad one.', 'Say NO THANK YOU and then dash through him.'],
    ['The Bottom of the Valley', 'satan', ['#3c1418', '#e04a1a', '#28080c', '#0c0002', '#ff7a1a', '#1c060c'], 'You have walked all the way down, and you were never walking alone. Happy birthday, champion.', 'We made you a cake! So hurry up and beat the big guy!'],
  ], [
    ['The Frozen Gate', 'hoss', ['#4a6488', '#8ac8f0', '#34486a', '#040c18', '#ffffff', '#24406a']],
    ['The Icy Crossroads', 'devil', ['#4a5a84', '#a0b8e8', '#303e64', '#040a16', '#86e4ff', '#5a1c34'], 'Hell has frozen over. A great many people owe you a favour now.', 'He is so cold his teeth are going click click click.'],
    ['The Valley of the Shadow', 'shade', ['#2c3450', '#5a6a98', '#1e2440', '#02040c', '#9ac8ff', '#12182c'], 'I know this valley, champion. Walk through it. Do not stop, and do not be afraid.', 'It is ONLY a shadow. Shadows cannot even eat breakfast.'],
    ['The Frozen Post Office', 'screwtape', ['#5a6a80', '#c8b890', '#3c4a60', '#060a12', '#f0dcb0', '#3a3448'], 'His ink froze, and it has not improved his manners.', 'He has written a mean letter about YOU. Send it back!'],
    ['The Deep Freeze', 'satanice', ['#4a7098', '#c8f0ff', '#2c4a70', '#020a16', '#ffffff', '#12305a'], 'There he is, stuck up to the knees in ice, and he blames you for it. Happy birthday!', 'When he breathes out too much he gets BRAIN FREEZE. Ha ha ha!'],
  ]],
};

for (const [id, sets] of Object.entries(SETS)) {
  const h = HOLIDAYS[id], hard = id === 'ragefest' ? 1.15 : 1;
  const levels = sets.map((rooms, v) => rooms.map(([name, arena, [floor, brick, rock, bg, ring, carpet], q, pr], i) => ({
    name, arena, hpm: HPM[i] * hard, waves: WAVES(FOE[id])[i], icon: h.icon, fx: () => HOLIDAYS[id].fx,
    tune: { hp: TUNE[i][0] * hard, dmg: TUNE[i][1], scales: TUNE[i][2] }, gate: GATES[id][v], say: q ? [['queen', q], ['princess', pr]] : undefined,
    look: { floor: [floor, mix(floor, '#ffffff', 0.07), mix(floor, '#000000', 0.1)], brick: [brick, mix(brick, '#000000', 0.34), mix(brick, '#000000', 0.72)], rock: [rock, mix(rock, '#000000', 0.36), mix(rock, '#000000', 0.74)], bg, ring: ring + '77', paint: (c, W) => DECO[id](c, W, v, carpet) },
    lair: true, theme: 1, dur: 1e9, i, spawns: () => [], rate: () => 0 })));
  MODES[h.mode] = { get name() { return h.modeName.charAt(0) + h.modeName.slice(1).toLowerCase().replace(/ ([a-z])(?!f )/g, (m, a) => ' ' + a.toUpperCase()); }, icon: h.icon, cap: 26, headStart: 6, get levels() { return levels[dress(id).v]; }, sets: levels };
}
