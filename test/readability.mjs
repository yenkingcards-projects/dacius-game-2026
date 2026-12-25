import assert from 'node:assert/strict';
import { readableTheme, luma } from '../js/readability.js';
import Glass, { start, show, over } from '../js/glass.js';
const input = { ground: ['#22172c','#302338','#1a1421'], rock: ['#49394e','#292230','#130e19'],
  brick: ['#49394e','#2c2232','#130e19'], floor: ['#282037','#30253f','#20182b'], stair: ['#554966','#342943'],
  lava: '#5aff8a', lava2: '#d0ffd8', crust: '#2a6a3a', bg: '#0c0812', lavaF: .12, wallF: .15, rooms: ['Manor'] };
const before = JSON.stringify(input), out = readableTheme(input);
assert.equal(JSON.stringify(input), before);
assert.equal(out.clearLighting, true);
for (const [key, thresholds] of Object.entries({ground:[77,90,62],floor:[78,89,62],rock:[105,73,42],brick:[109,76,43],stair:[115,80]})) {
  for (let i=0;i<thresholds.length;i++) assert(luma(out[key][i]) >= thresholds[i]-.5, key);
  assert(luma(out[key][1]) !== luma(out[key][0]), key);
}
for (const k of ['lava','lava2','crust','bg','lavaF','wallF','rooms']) assert.deepEqual(out[k],input[k]);
assert.deepEqual(readableTheme({ground:['#aabbcc','#ddeeaa','#999999']}).ground,['#aabbcc','#ddeeaa','#999999']);
console.log('Readable palette brightens dark surfaces, preserves distinct swatches and does not alter hazards or maps.');

// Starting the old sheet cannot create a WebGL context while the stable renderer is the default.
const canvas = { style: {}, getContext() { throw new Error('No WebGL context should be requested'); } };
assert(Glass.stable); start(canvas, null, canvas); show(canvas, 0);
assert(!Glass.on); assert.equal(canvas.style.display, 'none');
assert.equal(over(canvas, 640, 360), canvas);
console.log('Legacy lighting sheet cannot initialize in stable mode.');
