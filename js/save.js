const KEY = 'dacius-rage-2026';
const DEF = { ducksHeld: 0, ducksDelivered: 0, brother: false, runs: 0, wins: 0, bestLevel: 0, muted: false, seenIntro: false };
let loaded = {};
try { loaded = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { loaded = {}; }
export const save = Object.assign({}, DEF, loaded);
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode */ } }

export function tryCode(s) {
  const c = String(s || '').trim().toUpperCase();
  if (c === 'BROTHER') { save.brother = true; persist(); return 'brother'; }
  if (c === 'SIBLINGRIVALRY') { save.brother = false; persist(); return 'off'; }
  return null;
}
