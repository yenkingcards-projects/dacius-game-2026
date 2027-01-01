import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = p => readFileSync(resolve(root, p), 'utf8');
const index = file('index.html'), notice = file('docs/privacy.html');
assert.match(index, /href="docs\/privacy\.html"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
assert.match(notice, /<h1>Privacy &amp; play terms<\/h1>/);
assert.match(notice, /href="\.\.\/"/);
assert.match(notice, /href="mailto:bendacymedia@gmail\.com"/);
assert.doesNotMatch(notice, /<(?:script|iframe|img)\b|<link[^>]*href="https?:/i);
assert.match(notice, /browser.{0,80}storage/i);
assert.match(index, /id="rotate"[\s\S]*href="docs\/privacy\.html"/);
assert.match(index, /href="css\/fonts\.css"/);
assert.doesNotMatch(index, /fonts\.(?:googleapis|gstatic)\.com/);
const fonts = file('css/fonts.css');
assert.doesNotMatch(fonts, /https?:/);
const entries = [...fonts.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m=>m[1]);
assert.ok(entries.length>0);
for (const entry of new Set(entries)) {
  const path = resolve(root, 'css', entry);
  assert.ok(existsSync(path));
  assert.equal(readFileSync(path).subarray(0,4).toString(),'wOF2');
}
for (const family of ['bungee','greatvibes','rubik']) assert.match(file('css/fonts/'+family+'-OFL.txt'), /SIL OPEN FONT LICENSE/);
assert.match(file('sw.js'), /u\.pathname\.includes\('\/docs\/'\)/);
console.log('Title/rotate legal entry, static notice, local font files/licenses and service worker route exclusion passed.');
