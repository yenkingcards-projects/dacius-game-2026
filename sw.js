// Saves mobile data: after the first visit the whole game runs from the phone's own copy.
// Each visit asks GitHub Pages for one tiny header. Every file of a deploy carries the same Last-Modified date,
// so when index.html has a new date there is a new version, and everything is fetched fresh once. No version number to bump.
const GAME = 'dacius-game', FONTS = 'dacius-fonts', STAMP = new URL('__stamp', self.registration.scope).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function page(req) {
  const c = await caches.open(GAME), home = self.registration.scope, hit = await c.match(home), old = await c.match(STAMP);
  if (hit && old) {
    let now = null;
    try { now = (await fetch(home, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(2500) })).headers.get('last-modified'); } catch { /* offline or slow: play the saved copy */ }
    if (!now || now === (await old.text())) return hit;
  }
  try {
    const res = await fetch(home, { cache: 'reload' });
    if (!res.ok) return hit || res;
    await caches.delete(GAME);
    const n = await caches.open(GAME); await n.put(home, res.clone()); await n.put(STAMP, new Response(res.headers.get('last-modified') || ''));
    return res;
  } catch (err) { if (hit) return hit; throw err; }
}
async function file(req, name) {
  const c = await caches.open(name), hit = await c.match(req); if (hit) return hit;
  const res = await fetch(req, name === GAME ? { cache: 'no-cache' } : {}); // no-cache: never mix in an old file from the browser's own cache
  // right after a deploy the CDN can still hand out an old file: use it, but don't keep it
  const st = name === GAME && await c.match(STAMP), lm = res.headers.get('last-modified');
  if (res.ok && (name === FONTS || (st && (await st.text()) === lm))) await c.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(file(e.request, FONTS));
  if (!u.href.startsWith(self.registration.scope) || u.pathname.includes('/docs/')) return;
  if (e.request.mode === 'navigate') return e.respondWith(page(e.request));
  e.respondWith(file(e.request, GAME));
});
