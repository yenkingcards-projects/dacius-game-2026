// The other yearly events (holidays.js merges these into HOLIDAYS). Data only.
// Every event has TWO versions that take turns: `vars[0]` in odd years (2027, 2029…), `vars[1]` in even years (2028, 2030…).
// A version overrides any field of the event: name, colours, particles (fx, see eventfx.js), pass order, lines, portal text.
// Cards, weapons and skins are shared, except the ones tagged with a version (`v: 0` or `v: 1`).
// Test one with ?debug&holiday=queen&variant=1 (variant = 0 or 1).
// Extra fields: pace (pass XP multiplier, for short events), share (how much of a card offer comes from the event's own cards),
//   hi (what the merchant says the first time), mini (colour inside the portal), label (over the cart), won (results title).

// A 20-tier pass: the good things land on fixed tiers, small change fills the gaps.
const SLOTS = [2, 4, 7, 10, 13, 16, 19];
const FILL = [{ cash: 25 }, { ducks: 5 }, { cash: 35 }, { scales: 15 }, { cash: 40 }, { ing: ['steak', 3] }, { scales: 25 }, { cash: 60 }, { ducks: 10 }, { scales: 35 }, { cash: 60 }, { ing: ['phoenix', 2] }, { scales: 50 }, { cash: 80 }, { ducks: 12 }, { scales: 60 }, { cash: 100 }, { cash: 120 }, { scales: 75 }, { cash: 150 }];
function pass(...items) {
  const at = SLOTS.slice(SLOTS.length - items.length), out = []; let f = 0;
  if (items.length > 2) at[0] = 2; // something good early on
  for (let i = 0; i < 20; i++) { const k = at.indexOf(i); out.push(k >= 0 ? items[k] : FILL[f++]); }
  return out;
}
const w = (id) => ({ weapon: id }), s = (id) => ({ skin: id });
function shop(weapons, skins) {
  return [...weapons.map((id, i) => ({ id: 'w_' + id, weapon: id, cost: 90 + i * 12 })), ...skins.map((id) => ({ id: 's_' + id, skin: id, cost: 100 })),
    { id: 'g_scales', scales: 10, cost: 20 }, { id: 'g_ducks', ducks: 3, cost: 20 }, { id: 'g_steak', ing: ['steak', 2], cost: 25 }];
}

const TB = ['conficannon', 'cakelauncher', 'candlesaber'], LV = ['bouquet', 'roserapier', 'daisychain'], IR = ['clovercaster', 'shillelagh', 'horseshoes'];
const QN = ['makeupbrush', 'stethoscope', 'ballerina'], RG = ['duckgerald', 'dualgerald', 'biggerald', 'fivegerald', 'megagerald'];

export const EVENTS = {
  // ───────── January 3–10 ─────────
  twobeard: {
    name: "Twobeard's Birthday Extravaganza", icon: '🎂', from: [1, 3], to: [1, 10], pace: 2.2,
    xp: { name: 'Party Points', icon: '🎈' }, cash: { name: 'Cake Slices', icon: '🍰' },
    mode: 'asgard', modeName: 'HALLS OF ASGARD', lair: 'Halls of Asgard', merchant: 'Olga, Party Planner of Asgard', label: 'BIRTHDAY CART', won: 'Happy Birthday, Twobeard!',
    hi: 'Ha! Welcome! I am Olga. It is Twobeard’s birthday, so the gods are throwing a feast. They did not invite him. Go and fix that! Play any mode for 🎈 Party Points and 🍰 Cake Slices. My portal pays double.',
    vars: [
      { col: '#3a7ad8', col2: '#ffd24c', mini: '#0c1c3a', fx: 'confetti', sub: 'The gods forgot to invite Twobeard', shop: shop(TB, ['viking']), pass: pass(w('conficannon'), s('viking'), w('cakelauncher'), w('candlesaber')),
        lines: ['Two beards means two cakes. That is the law.', 'Odin has one eye, and it is on the cake.', 'Thor brought a hammer to a piñata party. Nobody stopped him.', 'In Asgard we do not blow out candles. We shout at them until they give up.', 'He wished for a third beard. We are all very worried.', 'The feast hall has room for a thousand Vikings. Or Twobeard and his beards.', 'Loki wrapped the presents. Do not open the presents.'] },
      { name: 'Twobeard’s Birthday: Ragnarök ’n’ Roll', col: '#8a4ae0', col2: '#5affc8', mini: '#12082a', fx: 'aurora', sub: 'The party at the end of the world', shop: shop(TB, ['partyking']), pass: pass(w('candlesaber'), w('cakelauncher'), s('partyking'), w('conficannon')),
        lines: ['It is the end of the world. There will be balloons.', 'Surtr offered to light the candles. All of them. Everywhere.', 'Look up! The northern lights came for free.', 'Freya’s cats ate the first cake. And the second cake.', 'We are partying like it is the last day. It might be. Cake?', 'Twobeard is one year older. The beards are older than that.'] },
    ],
  },
  // ───────── February 3–21 ─────────
  love: {
    name: 'Love in the Air', icon: '💘', from: [2, 3], to: [2, 21], pace: 1.15,
    xp: { name: 'Love', icon: '💗' }, cash: { name: 'Love Letters', icon: '💌' },
    mode: 'thorns', modeName: 'LAIR OF THORNS', lair: 'Lair of Thorns', merchant: 'Baron von Smooch', label: 'CART OF HEARTS', won: 'Love Wins!',
    hi: 'Enchanté! I am the Baron von Smooch. Cupid has gone sour and the roses have grown teeth. Play any mode for 💗 Love and 💌 Love Letters. My portal pays double, darling.',
    vars: [
      { col: '#e0305a', col2: '#ff9ac0', mini: '#2a0414', fx: 'petals', sub: 'Every rose has its thorns. These have more', shop: shop(LV, ['cupid']), pass: pass(w('roserapier'), s('cupid'), w('bouquet'), w('daisychain')),
        lines: ['Roses are red. These ones also bite.', 'I wrote you a poem. It is mostly the word “duck”.', 'Cupid missed me once. I have not forgiven him.', 'A bouquet says “I love you”. A Bouquet Blaster says it louder.', 'Love is patient. My sale is not.', 'Kiss the hand? No? A firm wave, then.'] },
      { name: 'Love in the Air: The Great Heartbreak', col: '#ff5a9a', col2: '#a82a6a', mini: '#1e0420', fx: 'hearts', sub: 'Somebody broke every heart in the kingdom', shop: shop(LV, ['heartthrob']), pass: pass(w('bouquet'), w('daisychain'), s('heartthrob'), w('roserapier')),
        lines: ['The Heartbreaker plays only sad songs. Badly.', 'Broken hearts, half price. Glue not included.', 'Hug a friend today. Ask first. Then hug.', 'There are plenty of ducks in the pond.', 'I was told to follow my heart. It went behind the sofa.', 'Self love counts double, like my portal.'] },
    ],
  },
  // ───────── March 5–25 ─────────
  irish: {
    name: 'The Luck of the Irish', icon: '🍀', from: [3, 5], to: [3, 25],
    xp: { name: 'Luck', icon: '🍀' }, cash: { name: 'Gold Coins', icon: '🪙' },
    mode: 'lucky', modeName: 'LUCKY LAIR', lair: 'Lucky Lair', merchant: 'Seamus McWaddle', label: 'LUCKY CART', won: 'Magically Victorious!',
    hi: 'Top o’ the mornin’! Seamus McWaddle, at yer service. The leprechauns went and hid inside a bowl o’ cereal. Play any mode for 🍀 Luck and 🪙 Gold Coins. Me portal pays double, so it does.',
    vars: [
      { col: '#2ca84a', col2: '#ffd24c', mini: '#06240e', fx: 'clovers', sub: 'Marshmallows, mischief and a very angry king', shop: shop(IR, ['leprechaun', 'potofgold']), pass: pass(w('clovercaster'), s('leprechaun'), w('shillelagh'), s('potofgold'), w('horseshoes')),
        lines: ['Found a four-leaf clover. Sold it. Found the fella who bought it. Sold him another.', 'It’s not gambling if ye always win. I do not always win.', 'The King o’ the Leprechauns is three feet tall and all of it is temper.', 'Never lend a leprechaun yer shoes.', 'Feelin’ lucky? Good. Buy somethin’ before it wears off.', 'Everythin’ in there is part of a balanced breakfast.'] },
      { name: 'The Luck of the Irish: Over the Rainbow', col: '#5ab4ff', col2: '#2ca84a', mini: '#0a1a38', fx: 'rainbow', sub: 'Somebody is eating the rainbow', shop: shop(IR, ['leprechaun', 'rainbowsuit']), pass: pass(w('horseshoes'), s('leprechaun'), w('clovercaster'), s('rainbowsuit'), w('shillelagh')),
        lines: ['There’s a wyrm at the end o’ the rainbow. It ate the start of it.', 'Seven colours in a rainbow and I’ve stock in all o’ them.', 'It’s rainin’ coins! Wear a hat. A hard one.', 'I followed a rainbow once. Walked into a pond.', 'Marshmallow weather, this. Soft, with a chance o’ stars.', 'The pot o’ gold has teeth this year. Mind yer fingers.'] },
    ],
  },
  // ───────── April 1–28 ─────────
  queen: {
    name: 'The Queen’s Birthday', icon: '👑', from: [4, 1], to: [4, 28], share: 0.8,
    xp: { name: 'Sparkle', icon: '✨' }, cash: { name: 'Pink Cupcakes', icon: '🧁' },
    mode: 'fairy', modeName: 'FAIRY GARDEN', lair: 'Fairy Garden', merchant: 'Madame Teacup', label: 'THE PINK CART', won: 'Long Live the Queen!',
    hi: 'Oh my stars, a guest! I am Madame Teacup. It is the Queen’s birthday month, and we brought one hundred birthday cards. Most of the cards you are dealt will be hers. Play any mode for ✨ Sparkle and 🧁 Pink Cupcakes. The garden portal pays double, dear.',
    vars: [
      { name: 'The Queen’s Birthday: The Fairy Garden', col: '#ff7ac0', col2: '#8ae07a', mini: '#2a0a2a', fx: 'fairydust', sub: 'A garden party, crashed by a godmother', shop: shop(QN, ['fairy']), pass: pass(w('ballerina'), s('fairy'), w('makeupbrush'), w('stethoscope')),
        lines: ['One lump of sugar, or forty?', 'The fairies did the flowers. The flowers did not enjoy it.', 'A queen can dance, heal a broken bone AND do her lipstick in a moving carriage.', 'Mind the toadstools. Two of them are guests.', 'The Fairy Godmonster was not on the list. She wrote her own list.', 'Chin up, shoulders back, and bonk them on the nose.', 'Pink is not a colour, dear. It is a decision.'] },
      { name: 'The Queen’s Birthday: Once Upon a Time', col: '#c07aff', col2: '#ffcf7a', mini: '#1a0a34', fx: 'storybook', sub: 'The storybook is writing a bad ending', shop: shop(QN, ['wizard']), pass: pass(w('stethoscope'), w('makeupbrush'), s('wizard'), w('ballerina')),
        lines: ['Once upon a time there was a Queen, and nobody messed with her. The end.', 'The wolf says he only wanted cake. Wolves say that.', 'Somebody turned down the corner of page forty. I am furious.', 'The egg was pushed. I have always said so.', 'Read to the end, dear. That is where the cake is.', 'Every good story has a dragon, a duck or a doctor. Ours has all three.'] },
    ],
  },
  // ───────── May 10–30 ─────────
  ragefest: {
    name: 'Dacius Rage Birthday Extravaganza', icon: '🔥', from: [5, 10], to: [5, 30],
    xp: { name: 'Fury', icon: '💢' }, cash: { name: 'Hot Wings', icon: '🍗' },
    mode: 'megahell', modeName: 'MEGA HELL', lair: 'Mega Hell', merchant: 'Mr. Fernsworth the Faun', label: 'THE WARDROBE CART', won: 'Happy Birthday, Dacius!',
    hi: 'Oh! Goodness. A visitor! I am Mr. Fernsworth. I came through the back of that wardrobe. It is Dacius’s birthday, and the valley below has sent some rather rude cards. Play any mode for 💢 Fury and 🍗 Hot Wings. My portal pays double, if you can stand the heat.',
    vars: [
      { name: 'Dacius Rage Birthday: Mega Hell', col: '#ff4a1a', col2: '#ffb02e', mini: '#2a0600', fx: 'embers', sub: 'Through the valley of the shadow', shop: shop(RG, ['devilsuit']), pass: pass(w('duckgerald'), s('devilsuit'), w('dualgerald'), w('biggerald'), w('fivegerald'), w('megagerald')),
        lines: ['Always winter where I come from. This is a lovely change.', 'One simply walks in past the fur coats, and mind the moths.', 'Uncle Screwtape writes a great many letters. Do not write back.', 'There are five Geralds now. I counted twice and then lay down.', 'Would you like some tea? There are sardines. And lava.', 'A lion told me about you. A very large, very good lion.'] },
      { name: 'Dacius Rage Birthday: The Deep Freeze', col: '#5ab4ff', col2: '#ff4a1a', mini: '#04122a', fx: 'ashfeathers', sub: 'Hell froze over. He is very angry about it', shop: shop(RG, ['lionheart']), pass: pass(w('dualgerald'), w('duckgerald'), s('lionheart'), w('fivegerald'), w('biggerald'), w('megagerald')),
        lines: ['Hell has frozen over. I brought scarves.', 'Do not accept the sweets. I know somebody who accepted the sweets.', 'The lamp-post is always lit. Nobody knows who pays for it.', 'The lion is on the move. So is the sale.', 'Yea, though I walk through the valley, I packed sandwiches.', 'Feathers and ash. Somewhere, a duck is very cross.'] },
    ],
  },
};
