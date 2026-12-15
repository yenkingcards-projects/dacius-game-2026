// Reasons to play every hero, in every mode.
// Hero Trials: 8 per hero, one per mode. Each passes once per hero: pays currency + a golden duck, and adds a
//   Family Star. Every Family Star (all heroes added up) gives EVERY hero +1% damage and +1 max HP.
// Daily Bounty: one hero + one mode + one twist (a Hell modifier) a day, the same for everyone on that date.
//   Play that hero in that mode and the twist is applied; finish it for double currency and 3 golden ducks.
import { save, meta, peekProfile, persistMeta } from './save.js';
import { ORDER, CHARACTERS, heroOpen } from './characters.js';
import { MODES } from './levels.js';

export const TRIALS = [
  { id: 'hell', mode: 'hell', icon: '🔥', name: 'Win a Hell Run', test: (s) => (s.wins || 0) >= 1 },
  { id: 'tier3', mode: 'hell', icon: '🌡️', name: 'Win a Hell Run on Tier 3+', test: (s) => !!(s.decrees || {}).heat3 },
  { id: 'golden', mode: 'golden', icon: '👹', name: 'Survive 2:00 in the Golden Chase', test: (s) => (s.bestGolden || 0) >= 120 },
  { id: 'dragons', mode: 'dragons', icon: '🐉', name: 'Win the Dragon Gauntlet', test: (s) => (s.gauntletWins || 0) >= 1 },
  { id: 'arena', mode: 'arena', icon: '⚔️', name: 'Become Boss Arena Champion', test: (s) => (s.arenaWins || 0) >= 1 },
  { id: 'deep', mode: 'endless', icon: '♾️', name: 'Reach floor 20 of the Endless Depths', test: (s) => (s.deepBest || 0) >= 20 },
  { id: 'clash', mode: 'clash', icon: '🏰', name: 'Win a Base Clash', test: (s) => (s.clashWins || 0) >= 1 },
  { id: 'lanes', mode: 'lanes', icon: '🛡️', name: 'Win a Lane Siege', test: (s) => (s.lanesWins || 0) >= 1 },
];
export const TRIAL_PAY = 30;
const passed = (s) => TRIALS.filter((t) => (s.trials || {})[t.id]).length;
export const heroStars = (s = save) => passed(s);
// all heroes' stars; the current hero is read from the live save
export const familyStars = (curId) => ORDER.reduce((a, id) => a + passed(id === curId ? save : peekProfile(id)), 0);
export const nextTrial = (s = save) => TRIALS.find((t) => !(s.trials || {})[t.id]);

// After a run: mark newly passed trials, pay them out. Returns lines for the results screen.
export function settleTrials(CH, out) {
  save.trials = save.trials || {};
  for (const t of TRIALS) if (!save.trials[t.id] && t.test(save)) {
    save.trials[t.id] = true; out.scales += TRIAL_PAY; save.ducksHeld += 1;
    out.unlocks.push(`${t.icon} Hero Trial passed: ${t.name} · ${CH.words.currency.icon} +${TRIAL_PAY} · 🐤 +1 · ⭐ Family Star (every hero +1% damage)`);
  }
}

// ── Daily Bounty ──
const TWISTS = ['m_meteor', 'm_bonanza', 'm_glass', 'm_swarm', 'm_blood', 'm_haste', 'm_cursed', 'm_fog', 'm_spite', 'm_honor', 'm_ghost', 'm_tiny', 'm_giant', 'm_disco', 'm_pinata', 'm_wheel', 'm_dark'];
const BOUNTY_MODES = ['hell', 'golden', 'dragons', 'arena', 'endless', 'clash', 'lanes'];
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// picked once per day and kept, so unlocking a hero mid-day doesn't swap it
export function todayBounty() {
  const k = dayKey();
  if (meta.bounty && meta.bounty.day === k) return meta.bounty;
  const h = hash(k), heroes = ORDER.filter((id) => heroOpen(id, peekProfile));
  meta.bounty = { day: k, hero: heroes[h % heroes.length], mode: BOUNTY_MODES[(h >>> 8) % BOUNTY_MODES.length], twist: TWISTS[(h >>> 16) % TWISTS.length] };
  persistMeta(); return meta.bounty;
}
export const bountyDone = () => meta.bountyDay === dayKey();
export const bountyOn = (heroId, mode) => { const b = todayBounty(); return !bountyDone() && b.hero === heroId && b.mode === mode; };
// a zero-width break keeps the word reskin from renaming "Dacius" to the hero you're playing
const keepName = (n) => n.charAt(0) + '\u200c' + n.slice(1);
export const bountyText = (b = todayBounty()) => `${keepName(CHARACTERS[b.hero].short || CHARACTERS[b.hero].name)} in ${MODES[b.mode].icon} ${MODES[b.mode].name}`;
// a bounty run counts once you finish it properly
const counts = (r) => r.result === 'win' || (r.mode === 'golden' && r.time >= 60) || (r.mode === 'endless' && r.level >= 10);
export function settleBounty(r, CH, out) {
  if (!r.bounty || bountyDone() || !counts(r)) return;
  meta.bountyDay = dayKey(); persistMeta();
  const extra = out.scales; out.scales += extra; save.ducksHeld += 3;
  out.unlocks.push(`🎯 Daily Bounty done! Currency doubled (${CH.words.currency.icon} +${extra}) · 🐤 +3`);
}
