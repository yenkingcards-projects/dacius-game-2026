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
const w = (id) => ({ weapon: id }), s = (id) => ({ skin: id }), t = (id) => ({ title: id }); // t: a title screen, only from the pass
function shop(weapons, skins) {
  return [...weapons.map((id, i) => ({ id: 'w_' + id, weapon: id, cost: 90 + i * 12 })), ...skins.map((id) => ({ id: 's_' + id, skin: id, cost: 100 })),
    { id: 'g_scales', scales: 10, cost: 20 }, { id: 'g_ducks', ducks: 3, cost: 20 }, { id: 'g_steak', ing: ['steak', 2], cost: 25 }];
}

const TB = ['conficannon', 'cakelauncher', 'candlesaber'], LV = ['bouquet', 'roserapier', 'daisychain'], IR = ['clovercaster', 'shillelagh', 'horseshoes'];
const QN = ['makeupbrush', 'stethoscope', 'ballerina'], RG = ['duckgerald', 'dualgerald', 'biggerald', 'fivegerald', 'megagerald'];
const GR = ['spatula', 'condiment', 'tongs'], SF = ['rocketbattery', 'sparkler', 'romancandle'], MW = ['cottoncandy', 'highstriker', 'dartgun'];
const RC = ['pencil', 'dodgeball', 'backpack'], HN = ['jacklauncher', 'broom', 'bonehands'], GB = ['cornpopper', 'pitchfork', 'drumstick'];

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
  // ───────── June 6–28 ─────────
  grill: {
    name: 'The Great Grill-Off', icon: '🍔', from: [6, 6], to: [6, 28],
    xp: { name: 'Sizzle', icon: '🔥' }, cash: { name: 'Burger Bucks', icon: '🍔' },
    mode: 'cookout', modeName: 'BACKYARD BLAZE', lair: 'Backyard Blaze', merchant: 'Big Smokey, Grill Sergeant', label: 'COOKOUT CART', won: 'Grill Master!',
    hi: 'HUP! Big Smokey, Grill Sergeant. Summer is here and the cookout has come ALIVE. The burgers walk. The hot dogs hop. Play any mode for 🔥 Sizzle and 🍔 Burger Bucks. My portal pays double. While June lasts, foes drop burgers: eat one to heal and SIZZLE.',
    vars: [
      { col: '#ff7a2a', col2: '#ffd24c', mini: '#2a0e04', fx: 'sizzle', sub: 'The cookout came alive. Flip it back', shop: shop(GR, ['grillmaster']), pass: pass(w('spatula'), s('grillmaster'), w('condiment'), w('tongs'), t('tgrill')),
        lines: ['Low and slow, recruit. Low and slow.', 'Never trust a burger that walks. Or one that runs.', 'The ketchup and the mustard are not speaking. Do not ask.', 'I flipped a burger so high it is still up there.', 'Bring a plate. Bring two. It is June.', 'The yellowjackets want your soda. Say no.', 'Medium rare? We do not do rare here. We do LEGENDARY.'] },
      { name: 'The Great Grill-Off: Picnic Panic', col: '#3ac07a', col2: '#ffe04a', mini: '#06200f', fx: 'fireflies', sub: 'The ants have taken the picnic', shop: shop(GR, ['beachbum']), pass: pass(w('tongs'), w('condiment'), s('beachbum'), w('spatula'), t('tgrill')),
        lines: ['The ants took the potato salad. Then the blanket. Then the park.', 'Fireflies! Do not eat them. They are not sprinkles.', 'A picnic without ants is just lunch outside.', 'The Ant King says he is “borrowing” the watermelon. For ever.', 'Sunscreen first. Then glory.', 'If you hear buzzing, run in a zigzag. It confuses everyone, me included.'] },
    ],
  },
  // ───────── July 1–21 ─────────
  starfire: {
    name: 'The Starfire Festival', icon: '🎆', from: [7, 1], to: [7, 21],
    xp: { name: 'Sparkle', icon: '✨' }, cash: { name: 'Star Tokens', icon: '⭐' },
    mode: 'starfire', modeName: 'STARFIRE SKYWAY', lair: 'Starfire Skyway', merchant: 'Professor Kaboom', label: 'FIREWORKS CART', won: 'What a Show!',
    hi: 'Ooooh! Aaaah! Professor Kaboom, master of the night sky. Somebody lit the whole fireworks shed at once and now the sky is FIGHTING BACK. Play any mode for ✨ Sparkle and ⭐ Star Tokens. My portal pays double. All July, big foes go off like fireworks when they fall.',
    vars: [
      { col: '#5a8aff', col2: '#ff5a7a', mini: '#060a2a', fx: 'fireworks', sub: 'The fireworks lit themselves', shop: shop(SF, ['rocketeer']), pass: pass(w('rocketbattery'), s('rocketeer'), w('sparkler'), w('romancandle'), t('tstar')),
        lines: ['Stand back! Further! Further than that!', 'The best part of a firework is the ooooh. The second best is the aaaah.', 'My eyebrows grew back. Mostly.', 'Always point the pointy end at the sky. Learned that the hard way.', 'The sparklers are on strike. They want more sparkle.', 'Wish on a falling star. Unless it is falling on you. Then dodge.'] },
      { name: 'The Starfire Festival: Night of Falling Stars', col: '#ac66f2', col2: '#7ae0ff', mini: '#0a0420', fx: 'meteors', sub: 'The stars are falling. Catch them', shop: shop(SF, ['stargazer']), pass: pass(w('sparkler'), w('romancandle'), s('stargazer'), w('rocketbattery'), t('tstar')),
        lines: ['A star fell in my yard. It wanted directions.', 'Look up! No, the other up!', 'Every falling star is a wish. That is a LOT of wishes tonight.', 'The Fallen Star says he slipped. I say he jumped.', 'Bring a blanket. The sky show runs all night.', 'Comets are just stars in a hurry.'] },
    ],
  },
  // ───────── August 2–24 ─────────
  midway: {
    name: 'The County Fair', icon: '🎡', from: [8, 2], to: [8, 24],
    xp: { name: 'Fun', icon: '🎈' }, cash: { name: 'Tickets', icon: '🎟️' },
    mode: 'midway', modeName: 'THE MIDWAY', lair: 'the Midway', merchant: 'Ringmaster Roxanne', label: 'PRIZE BOOTH', won: 'Grand Prize Winner!',
    hi: 'Step right UP! Ringmaster Roxanne, at your service. The fair is in town and the prizes have escaped their booths. Play any mode for 🎈 Fun and 🎟️ Tickets. My portal pays double. All August, foes drop prize tickets: grab five for a free prize.',
    vars: [
      { col: '#ff5a5a', col2: '#ffe04a', mini: '#2a0808', fx: 'midway', sub: 'The prizes escaped their booths', shop: shop(MW, ['strongman']), pass: pass(w('highstriker'), s('strongman'), w('cottoncandy'), w('dartgun'), t('tfair')),
        lines: ['Three throws for a ticket! Four if you smile.', 'Every game is fair. It is a fair. That is the rule.', 'The giant teddy bear is not for sale. He is for WINNING.', 'Cotton candy is just a cloud that made good choices.', 'Ring the bell and you win a bigger bell.', 'The Ferris wheel goes round. That is the whole trick. People love it.'] },
      { name: 'The County Fair: Midnight Carnival', col: '#ac4ae0', col2: '#5affc8', mini: '#120420', fx: 'bubbles', sub: 'The fair stays open after dark', shop: shop(MW, ['ringmaster']), pass: pass(w('dartgun'), w('highstriker'), s('ringmaster'), w('cottoncandy'), t('tfair')),
        lines: ['After midnight the carousel horses gallop for real.', 'Madame Fortuna says you will win. She says that to everyone. She is usually right.', 'The bubble machine has been on since Tuesday. Nobody can find the switch.', 'Hold on to your hat. And your popcorn. And your little brother.', 'The fun house mirrors show you what you had for breakfast.', 'One more ride! Then bed. Then one more ride.'] },
    ],
  },
  // ───────── September 5–27 ─────────
  recess: {
    name: 'Recess Rumble', icon: '🎒', from: [9, 5], to: [9, 27],
    xp: { name: 'Gold Stars', icon: '🌟' }, cash: { name: 'Pencils', icon: '✏️' },
    mode: 'recess', modeName: 'DETENTION HALL', lair: 'Detention Hall', merchant: 'Coach Quackers', label: 'SCHOOL STORE', won: 'Class Dismissed!',
    hi: '*TWEET* Coach Quackers, gym teacher! School is back and the whole building has gone wild. Play any mode for 🌟 Gold Stars and ✏️ Pencils. My portal pays double. All September, tough foes drop gold stars: each one makes you stronger for the rest of the run.',
    vars: [
      { col: '#e8b030', col2: '#3a7ad8', mini: '#1a1204', fx: 'paper', sub: 'The school went wild over the summer', shop: shop(RC, ['hallmonitor']), pass: pass(w('pencil'), s('hallmonitor'), w('dodgeball'), w('backpack'), t('tschool')),
        lines: ['Laps! Everybody! Even the lunch lady!', 'No running in the halls. Dashing is fine.', 'Your homework ate the dog? That is new.', 'Dodge, duck, dip, dive and dodge. And then dash.', 'The bus is late because the bus is a monster now.', 'A gold star for you. And you. And the duck.', 'The bell rings when I say it rings.'] },
      { name: 'Recess Rumble: Science Fair', col: '#3ac0a0', col2: '#c8f04a', mini: '#04201a', fx: 'science', sub: 'Somebody’s science project got loose', shop: shop(RC, ['labcoat']), pass: pass(w('backpack'), w('pencil'), s('labcoat'), w('dodgeball'), t('tschool')),
        lines: ['The baking-soda volcano was a B minus. It took that personally.', 'Safety goggles ON. Fun goggles also on.', 'The robot won first prize. Then it won second and third too.', 'Hypothesis: you win. Experiment: go and find out.', 'Do not lick the experiment. Any of them.', 'The potato battery is powering the whole gym.'] },
    ],
  },
  // ───────── October 3–31 ─────────
  haunt: {
    name: 'Spooky Season', icon: '🎃', from: [10, 3], to: [10, 31],
    xp: { name: 'Frights', icon: '👻' }, cash: { name: 'Candy', icon: '🍬' },
    mode: 'haunt', modeName: 'HAUNTED MANOR', lair: 'the Haunted Manor', merchant: 'Count Quackula', label: 'SPOOKY STALL', won: 'Happy Haunting!',
    hi: 'Goood evening. I am Count Quackula. Do not worry, I only drink apple juice. The manor up the hill is haunted again. Play any mode for 👻 Frights and 🍬 Candy. My portal pays double. All October, foes drop candy: trick or treat? Grab it and find out.',
    vars: [
      { col: '#ff8a1a', col2: '#8a4ae0', mini: '#1a0a04', fx: 'bats', sub: 'The manor on the hill is haunted again', shop: shop(HN, ['vampire']), pass: pass(w('jacklauncher'), s('vampire'), w('broom'), w('bonehands'), t('tspooky')),
        lines: ['Bleh! Sorry. Habit.', 'The skeletons are friendly. They just have no body to hang out with.', 'I vant to sell you a costume.', 'The witch has a new broom. It sweeps you off your feet.', 'Pumpkins are just oranges that went to the gym.', 'Trick or treat? Trick. No, treat. Both!', 'Mind the cobwebs. The spiders worked very hard.'] },
      { name: 'Spooky Season: Night of a Thousand Pumpkins', col: '#ff6a1a', col2: '#5ac84a', mini: '#140a02', fx: 'fog', sub: 'A thousand pumpkins woke up at once', shop: shop(HN, ['pumpkinhead']), pass: pass(w('broom'), w('bonehands'), s('pumpkinhead'), w('jacklauncher'), t('tspooky')),
        lines: ['A thousand pumpkins and every one of them is grinning at me.', 'The fog is so thick I lost my own cape.', 'Who carved that one? It looks like me. I am flattered.', 'Count Dracula is my cousin. We do not talk. He bites.', 'The moon is full and so is my candy bag.', 'Happy haunting! Mostly happy. A little haunting.'] },
    ],
  },
  // ───────── November 5–28 ─────────
  gobble: {
    name: 'The Great Gobble', icon: '🦃', from: [11, 5], to: [11, 28],
    xp: { name: 'Gratitude', icon: '🙏' }, cash: { name: 'Pie Slices', icon: '🥧' },
    mode: 'gobble', modeName: 'HARVEST HOLLOW', lair: 'Harvest Hollow', merchant: 'Grandma Gobbles', label: 'HARVEST WAGON', won: 'Thankful and Victorious!',
    hi: 'Oh, come in, sweetie, you look hungry. I am Grandma Gobbles. The harvest got a little out of hand this year and the scarecrows are in charge. Play any mode for 🙏 Gratitude and 🥧 Pie Slices. My portal pays double. All November, foes drop pie: every slice gives you more health for the run.',
    vars: [
      { col: '#d8641c', col2: '#ffc83a', mini: '#200c02', fx: 'leaves', sub: 'The scarecrows took over the farm', shop: shop(GB, ['turkeysuit']), pass: pass(w('cornpopper'), s('turkeysuit'), w('pitchfork'), w('drumstick'), t('tharvest')),
        lines: ['Have another slice. You are too skinny for a hero.', 'I am a turkey and I am thankful for very different things this month.', 'The corn maze has no exit. I put one in. It moved.', 'Save room for pie. Then save room for more pie.', 'The scarecrow is not scary. He is just tall and rude.', 'Say what you are thankful for. I will wait. I have pie.'] },
      { name: 'The Great Gobble: First Frost', col: '#c8a05a', col2: '#9ad8ff', mini: '#10140c', fx: 'frost', sub: 'The first frost came early', shop: shop(GB, ['scarecrow']), pass: pass(w('pitchfork'), w('drumstick'), s('scarecrow'), w('cornpopper'), t('tharvest')),
        lines: ['Frost on the pumpkins and pie in the oven. Perfect.', 'Wear a scarf, sweetie. Wear two.', 'The cornucopia keeps making food. We have run out of table.', 'Leaf piles are for jumping. That is the law in Harvest Hollow.', 'The crows are wearing tiny mittens now.', 'Thank you for visiting. Take some pie for the road. Take the road too.'] },
    ],
  },
};
