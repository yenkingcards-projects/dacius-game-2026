// The Queen's questions (hub). Every answer reads the live save, so it always says what YOU are missing.
// o: { run, blessing() (opens the blessing pick), broken: [[portal name, cost text]], built(mode) }
import { save } from './save.js';
import { CH, ORDER } from './characters.js';
import { MODES } from './levels.js';
import { byId, heroTrees } from './cards.js';
import { completion, canPrestige, MAX_PRESTIGE, DECREES, HEAT, masteryLevel } from './meta.js';
import { storyOf } from './story.js';
import { relicList } from './relics.js';
import { TRIALS, nextTrial, heroStars, familyStars, todayBounty, bountyDone, bountyText, TRIAL_PAY } from './trials.js';
import * as UI from './ui.js';

const modeName = (m) => CH.modes[m] || MODES[m].name;

function prestigeLines() {
  const pr = save.prestige || 0, hell = modeName('hell');
  if (pr >= MAX_PRESTIGE) return [`You wear all ${MAX_PRESTIGE} stars. There is nothing left to prove… except to the other heroes.`];
  const how = 'At the Hall of Records (the golden duck fountain), press Prestige. You start over: Armoury, mastery, Hell Tiers and your purse. You KEEP your story, relics, skins, weapons and decrees.';
  const why = 'Each star: foes get tougher and faster, but you get +10% damage, +10 HP, a free blue card at the start of every run, more loot, and golden weapons in the Armoury.';
  if (canPrestige()) return [`You are ready for star ${pr + 1}, champion!`, how, why];
  return [`First, win a ${hell}${pr ? ' again since your last star' : ''}. That proves you are ready.`, how, why];
}

function missingLines() {
  const cp = completion(save), P = cp.parts, cur = CH.words.currency, s = storyOf(save);
  const rl = relicList(CH), found = rl.filter((r) => save.relics[r.id]).length, dec = DECREES.filter((d) => save.decrees[d.id]).length;
  const tips = {
    story: `Your story: ${s.ch}/6 chapters${s.epi ? '' : ' and the Gauntlet epilogue'}. Each ${modeName('hell')} stage tells the next chapter.`,
    tiers: `Hell Tiers: ${save.maxHeat || 0}/${HEAT.length - 1} open. Win on your hottest tier to open the next one.`,
    relics: `Relics: ${found}/${rl.length} found. They hide off the beaten path in Hell. Explore every corner!`,
    decrees: `Royal Decrees: ${dec}/${DECREES.length}. The full list is at the Hall of Records.`,
    armoury: `The Royal Armoury still has ranks to buy with ${cur.many}.`,
    mastery: `Mastery: train every skill tree to level 5 (${heroTrees().map((t) => masteryLevel(t)).join(' / ')} now). Pick a different tree at the portal.`,
    garden: `The garden wants more ${CH.words.collect.many}. Every delivery blooms new flowers.`,
  };
  const low = Object.entries(P).filter(([, v]) => v < 1).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k]) => tips[k]);
  const out = [`You are ${cp.pct}% complete. Here is what is still waiting for you:`, ...low];
  out.push(`Hero Trials: ${heroStars()}/${TRIALS.length} passed. Ask me what challenge is next!`);
  return cp.pct >= 100 ? [`100%?! Champion, you have done it ALL. Maybe help another hero catch up?`] : out;
}

function challengeLines(o) {
  const t = nextTrial(), b = todayBounty(), tw = byId[b.twist], fam = familyStars(CH.id), out = [];
  if (t) out.push(`Your next Hero Trial: ${t.icon} ${t.name}. It pays ${TRIAL_PAY} ${CH.words.currency.many}, a golden duck, and a Family Star.`
    + (o.built(t.mode) ? '' : ` That portal is in ruins, so rebuild it first.`));
  else out.push('You have passed every Hero Trial! The other heroes could use a hand.');
  out.push(`Family Stars: ${fam}/${ORDER.length * TRIALS.length}. Every star, from ANY hero, gives every hero +1% damage and +1 HP. So play them all!`);
  out.push(bountyDone() ? 'Today\'s Bounty is done. A new one comes tomorrow.'
    : `Today's Bounty: ${bountyText(b)}. Twist: ${tw.icon} ${tw.name}. Finish it for double ${CH.words.currency.many} and 3 golden ducks.`);
  return out;
}

export async function queenTalk(o) {
  const Q = 'queen';
  for (let first = true; ; first = false) {
    const opts = [];
    if (!o.run.blessing) opts.push(['👑 May I have your blessing?', 'bless']);
    opts.push(['⭐ How do I prestige?', 'prestige'], ['🔍 What am I missing?', 'missing'], ['🎯 What challenge should I do next?', 'next']);
    if (o.broken.length) opts.push(['🧱 Which portals need rebuilding?', 'portals']);
    opts.push(['🚪 That is all, Your Majesty.', 'bye']);
    const v = await UI.ask(Q, first ? 'Champion! Ask me anything.' : 'Anything else, champion?', opts);
    if (v === 'x') return; // the ✕ closes the chat at once
    if (v === 'bye') { await UI.say(Q, o.run.blessing ? 'Go. The garden will be here when you return. So will I.' : 'Go safely, champion.'); return; }
    if (v === 'bless') { await o.blessing(); continue; }
    const lines = v === 'prestige' ? prestigeLines() : v === 'missing' ? missingLines() : v === 'next' ? challengeLines(o)
      : ['These portals are still rubble:', ...o.broken.map(([n, c]) => `${n}: ${c}`), 'Walk up to one to rebuild it.'];
    for (const l of lines) if (await UI.say(Q, l, true) === 'x') return;
  }
}
