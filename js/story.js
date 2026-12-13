// Story Mode: every hero's Hell Run is a six-chapter story, one chapter per stage, plus an epilogue for beating the Gauntlet.
// Speakers: queen, princess, princess2, casual (the hero, short name), dacius (the hero, full name).
// A hero with no princess hears 'princess' lines from the queen, so heroes without one only use queen/casual.
//
// Per hero:
//   chapters[6]: { title, open: lines said the first time you enter that stage, done: lines after its boss falls (stages 1–5) }
//   finale: lines when the Hell Run is won. epilogue: lines when the Gauntlet is won.
//   skin: { id, name, icon, desc, look } granted when the story is finished (worn from the Trading Post, this hero only).
// Rewards (meta.js settleRun): chapter n pays 3 + 2n currency the first time, the epilogue pays 25, finishing all
// six chapters gives the story skin and the Legend bonus: +5% damage and +10 max HP for every OTHER hero.

export const CH_REWARD = (n) => 3 + 2 * n; // n = 1..6
export const EPI_REWARD = 25;
export const STORY_LEN = 7; // six chapters + epilogue

export const STORY = {
  dacius: {
    chapters: [
      { title: 'The Soggy Start',
        open: [['queen', 'The duck tracks lead into the swamp, Dacius. Mossback the Mire Turtle is sitting on the first gate.'], ['casual', 'A turtle. Guarding ducks. Gerald and I have questions.']],
        done: [['princess', 'You flipped the turtle! He had THREE ducks under his shell!'], ['casual', 'Turtles don\'t even like ducks. Someone is paying them.']] },
      { title: 'Granny\'s Grudge',
        open: [['queen', 'Granny Gnarlroot, the grumpy cypress. She hasn\'t smiled since the Bronze Age.'], ['casual', 'I\'ll bring the matches. Kidding. Mostly.']],
        done: [['queen', 'Granny says she was only "minding the ducks for the boss". Three heads, she said.'], ['dacius', 'Three heads. Three times the RAGE.']] },
      { title: 'Snakes in the Reeds',
        open: [['princess', 'Queen Hiss lives in the reeds. If she hisses at you, hiss back!'], ['casual', 'Ssssure thing.']],
        done: [['queen', 'Hiss dropped a map. Every duck pond in the kingdom, circled in mud.'], ['princess', 'They\'re taking the ducks somewhere! Follow the circles!']] },
      { title: 'Gator Gulch',
        open: [['casual', 'King Chomp. I\'ve seen his teeth. I\'ve seen worse. I\'ve seen Gerald jam.']],
        done: [['princess', 'King Chomp CRIED. He said the hydra promised him a throne made of golden ducks.'], ['casual', 'Nobody sits on the ducks. Nobody.']] },
      { title: 'The Toad That Ate a Shed',
        open: [['queen', 'Croakzilla swallowed the royal garden shed. With the BBQ inside.'], ['casual', '…the BBQ.']],
        done: [['casual', 'Got the shed back. And the spatula. Croakzilla burped up a duck as a bonus.'], ['princess', 'One more! Muckmaw is in the Mire Heart. Bring EVERY duck home!']] },
      { title: 'The Mire Heart',
        open: [['queen', 'Muckmaw. Three heads, one nest of stolen gold. This is it, champion.'], ['casual', 'Gerald\'s warmed up. Let\'s RAGE.']] },
    ],
    finale: [['queen', 'Muckmaw is down and the golden nest is ours. You slew all six swamp bosses.'], ['princess', 'Every duck is coming HOME! I\'m planting a flower for each one!'],
      ['casual', 'Two of the hydra\'s heads said sorry. The third one is thinking about it.'], ['queen', 'One more thing… the scouts saw wings over the Dragon\'s Maw. The Gauntlet portal is open.']],
    epilogue: [['princess', 'THREE DRAGONS?! You are the best champion in the whole entire world.'], ['queen', 'Dacius Rage, Champion of the Garden. The ducks will sing of this. Badly, but loudly.'], ['casual', 'Best family in Hell. Let\'s go home.']],
    skin: { id: 'st_dacius', name: 'Hellfire Champion', icon: '🔥', desc: 'Charred black plate with molten trim. Earned, not bought.', look: { a: '#2a1612', aHi: '#5a2a1e', aLo: '#140a08', t: '#ff6a1a', tHi: '#ffcf4a', tLo: '#a02a0a', core: '#ffcf4a' } },
  },

  twobeard: {
    chapters: [
      { title: 'Mudflat Marsh',
        open: [['queen', 'Box tracks in the mud, Twobeard. Mossback the Mire Turtle is sitting on the first pallet.'], ['casual', 'Sitting. On sealed product. Unacceptable.']],
        done: [['casual', 'The turtle was using a sealed box as a PILLOW.'], ['queen', 'Breathe. Both beards. In and out.']] },
      { title: 'Ogre Hollow',
        open: [['queen', 'Granny Gnarlroot runs the ogres\' delivery route. She\'s grumpy and made of wood.'], ['casual', 'I\'m grumpy and made of beard. Fair fight.']],
        done: [['queen', 'The ogres say they deliver every box to "the hydra". Three heads. Three wallets.'], ['casual', 'A hydra with a collection. I respect it. I will still clap it.']] },
      { title: 'The Drowned Maw',
        open: [['queen', 'Queen Hiss guards the reeds. Don\'t let her rattle you.'], ['casual', 'I clap louder than she hisses.']],
        done: [['casual', 'Found a receipt in her nest. Four thousand booster boxes. Paid in fish.'], ['queen', 'OUR fish. From the tank. Now it\'s personal.']] },
      { title: 'Gator Gulch',
        open: [['casual', 'King Chomp. Every gator in the bog bows to him. I\'ll bring the clap.']],
        done: [['queen', 'Chomp says the hydra opens every box looking for ONE card. A shiny one.'], ['casual', '…the Gold Duck Promo. I have that card. It\'s in my binder. At home.']] },
      { title: 'Toadstool Bog',
        open: [['queen', 'Croakzilla ate the shed where the hydra keeps the opened wrappers.'], ['casual', 'Somebody has to recycle those.']],
        done: [['casual', 'Croakzilla burped up nine hundred bulk commons. I\'ll sort them later. Probably.'], ['queen', 'Muckmaw is next. The fish are counting on you.']] },
      { title: 'The Mire Heart',
        open: [['queen', 'Three heads, Twobeard. Each one wants your binder.'], ['casual', 'Then each one gets a clap.']] },
    ],
    finale: [['casual', 'Muckmaw is down. The sealed boxes are coming home.'], ['queen', 'And the hydra?'], ['casual', 'Traded it one bulk common for a promise to be good. Three heads, three handshakes.'],
      ['queen', 'Do NOT open the boxes all at once.'], ['casual', '…I opened one.']],
    epilogue: [['queen', 'Bogmaw, Mudjaw AND the Emerald Wyrm. The fish tank has never been healthier.'], ['casual', 'Two beards. Zero sealed boxes lost. Best day of my life.']],
    skin: { id: 'st_twobeard', name: 'Bog Baron', icon: '🐟', desc: 'Deep teal plate, gold trim, smells faintly of fish. Earned, not bought.', look: { a: '#1a6a6a', aHi: '#3aa8a0', aLo: '#0a3a3a', t: '#e3c03a', tHi: '#fff08a', tLo: '#8a6a18', core: '#7affd8' } },
  },

  kenny: {
    chapters: [
      { title: 'Dusty Outpost',
        open: [['queen', 'Paw prints in the dust, Wheresscuba. Mossback the Mire Turtle is blocking the trail.'], ['casual', 'Headshots only. Even turtles.']],
        done: [['princess', 'A cat toy! It was under the turtle! They came this way!'], ['casual', 'Smells like Sasha. Smells like… someone else too.']] },
      { title: 'The Server Farm',
        open: [['queen', 'Granny Gnarlroot has her roots in every server rack. She\'s slowing down the Wi-Fi.'], ['casual', 'That is a war crime.']],
        done: [['casual', 'SASHA! The grey one. She was sitting on a server rack, judging the robots.'], ['princess2', 'One cat home! Two to go!']] },
      { title: 'Laundry Room of Doom',
        open: [['princess', 'Queen Hiss is in the laundry! She\'s hissing at the socks!'], ['casual', 'Cats hiss. Snakes hiss. Time to find out who\'s real.']],
        done: [['queen', 'Wheresscuba… your search history leaked. The whole beach saw it.'], ['casual', 'We are NOT talking about it.']] },
      { title: 'Gator Gulch',
        open: [['casual', 'King Chomp. Orange fur on his teeth. If that\'s Ollie\'s fur…']],
        done: [['casual', 'OLLIE! Orange, loud, covered in lint. He was riding King Chomp like a horse.'], ['princess2', 'Two cats home!']] },
      { title: 'Toadstool Bog',
        open: [['queen', 'Croakzilla swallowed a shed full of cat food. Tux won\'t be far.']],
        done: [['casual', 'Little black paw prints, leading away from the toad. But Tux has white paws.'], ['queen', 'Then whose paws are those, Wheresscuba?']] },
      { title: 'The Mire Heart',
        open: [['queen', 'Muckmaw has Tux. Three heads, and one of them is wearing a cat collar.'], ['casual', 'Going to need every headshot I\'ve got.']] },
    ],
    finale: [['casual', 'TUX! All three cats, home.'], ['queen', 'Wheresscuba… look at the camera footage. It was Bane. Bane let them out. The all-black one.'], ['casual', '…BANE.'],
      ['casual', '*spray spray spray* Water bottle. You know what you did.'], ['princess', 'Bane is on time-out. The beach is safe!']],
    epilogue: [['princess', 'The laundry monster, the tall lady AND Natasha! Best cat dad ever!'], ['casual', 'Three cats home. Bane on time-out. Headshots only. Always.']],
    skin: { id: 'st_kenny', name: 'Bane Black', icon: '🐈‍⬛', desc: 'All-black plate with green cat-eye glow. Bane approves. Earned, not bought.', look: { a: '#141418', aHi: '#2e2e36', aLo: '#06060a', t: '#3a3a44', tHi: '#5a5a66', tLo: '#1a1a20', core: '#7aff5a' } },
  },

  barnold: {
    chapters: [
      { title: 'Pyramids of Giza',
        open: [['queen', 'The goblins hid stuffed animals all over the wonders, Barnold. A mummy wrapped in receipts is guarding the first pyramid.'], ['casual', 'Laser sword\'s green. Let\'s keep it that way.']],
        done: [['princess', 'A BUNNY! You found the bunny!'], ['princess2', 'Is it the bunny or the OTHER bunny?'], ['casual', 'It is a bunny. Rejoice. And Mummy Moneybags is officially unwrapped.']] },
      { title: 'The Great Wall',
        open: [['queen', 'A troll built a toll booth on the Great Wall. He charges a stuffed animal to pass.'], ['casual', 'I\'m not paying a troll. Be kind. Then swing hard.']],
        done: [['casual', 'The Toll Troll had a goblin paycheck in his coin box. Someone is paying all of these guys.'], ['queen', 'Stay humble. Follow the money.']] },
      { title: 'Colosseum of Coins',
        open: [['princess2', 'Goldtooth the Gladiator took the OTHER bunny!'], ['casual', 'Not the other bunny.']],
        done: [['princess2', 'THE OTHER BUNNY!'], ['queen', 'Goldtooth says the gold comes from an angry mechanic and the police chief. And their boss wears a hood.'], ['casual', 'A hood. That\'s never good.']] },
      { title: 'Gator Gulch',
        open: [['casual', 'A loan shark in the swamp. I prayed on it. God said: dodge left.']],
        done: [['queen', 'The Loan Shark says the camel went to the vault of somebody called the Emperor.'], ['princess', 'CAMEL! Hang on, camel!']] },
      { title: 'Toadstool Bog',
        open: [['princess', 'There\'s a piggy bank as big as a house! Is the camel inside?'], ['casual', 'One way to find out.']],
        done: [['casual', 'No camel. Just forty footballs. Girls, footballs!'], ['princess2', 'YAY! …but where\'s CAMEL?'], ['queen', 'Barnold… the piggy bank had a tax bill inside. It was signed by Emperor Palpatax.'], ['casual', 'Palpatax? I thought he was gone for good.']] },
      { title: 'The Dark Throne',
        open: [['queen', 'The Dark Throne. Camel is in the Emperor\'s vault. Sword red time, Barnold.'], ['casual', 'Red time.']] },
    ],
    finale: [['casual', 'Palpatax is down, his hood is in the lost and found, and the goblins are broke. Every stuffed animal is coming home.'], ['princess', 'CAMEL!!!'], ['queen', 'He won\'t be coming back this time. Netflix tonight? You earned it.']],
    epilogue: [['princess', 'The goblin, the mechanic AND the chief?!'], ['queen', 'Every toy home, every bill paid fairly. Proud of you.'], ['casual', 'Glory to God. Now, Netflix.']],
    skin: { id: 'st_barnold', name: 'Red Saber', icon: '🔴', desc: 'Crimson plate with white trim, glowing like a red laser sword. Earned, not bought.', look: { a: '#a01a24', aHi: '#d83a44', aLo: '#5a0a10', t: '#f0f0f4', tHi: '#ffffff', tLo: '#9a9aa4', core: '#ff3a3a' } },
  },

  thrillhouse: {
    chapters: [
      { title: 'The Haunted Foyer',
        open: [['queen', 'Mossback the Mire Turtle is blocking the Manor doors. He looks lonely.'], ['casual', 'Class, today we learn about turtles. Lesson one: bonk.']],
        done: [['princess', 'The turtle is your friend now! He\'s waving!'], ['casual', 'Slowly. Very slowly.']] },
      { title: 'Pirate Grotto',
        open: [['princess2', 'Granny Gnarlroot took the pirates\' library books! They\'re SO overdue.'], ['casual', 'Overdue books. My one weakness.']],
        done: [['casual', 'Books returned. Granny is reading Treasure Island now. She\'s hooked.'], ['queen', 'Someone is buying up all the Manor\'s cheer. Gold coins everywhere down there.']] },
      { title: 'Scrooge\'s Counting House',
        open: [['queen', 'Queen Hiss counts Scrooge\'s coins. Hiss, hiss, hiss.'], ['casual', 'Pop quiz, Hiss. What rhymes with "defeated"?']],
        done: [['queen', 'Scrooge pays the swamp bosses to keep the Manor gloomy. He hasn\'t had a friend in years.'], ['casual', 'Classic Victorian loneliness. I teach this.']] },
      { title: 'Gator Gulch',
        open: [['casual', 'King Chomp. Big teeth, bigger heart. Probably.']],
        done: [['princess', 'King Chomp gave you a hug! A very bitey hug!'], ['casual', 'Another friend for the list.']] },
      { title: 'Toadstool Bog',
        open: [['princess2', 'Croakzilla ate a shed. Daddy, is that a metaphor?'], ['casual', 'No, sweetie. He actually ate a shed.']],
        done: [['casual', 'Inside the shed: a library card with Scrooge\'s name on it. He used to love books.'], ['queen', 'Then you know what to do. Make one more friend.']] },
      { title: 'The Mire Heart',
        open: [['queen', 'Muckmaw guards Scrooge\'s last vault. Three heads, and all three look sad.'], ['casual', 'Three heads, three new friends. Gather round.']] },
    ],
    finale: [['casual', 'Scrooge is defeated… and now he\'s my friend. Turns out he just wanted someone to play cards with.'], ['princess', 'Best. Ride. EVER.']],
    epilogue: [['princess', 'Scrooge, the octopus queen AND the Grinch are all your friends?!'], ['queen', 'The Manor rides are open again. Fast pass for the whole family.'], ['casual', 'Class dismissed. Forever. Or until Monday.']],
    skin: { id: 'st_thrillhouse', name: 'Emerald Steel', icon: '💚', desc: 'Emerald plate with polished steel trim. Should have chose it sooner. Earned, not bought.', look: { a: '#1a8a4a', aHi: '#3ac87a', aLo: '#0a4a24', t: '#c8ccd4', tHi: '#ffffff', tLo: '#7a7e88', core: '#7affb0' } },
  },
  bbear: {
    chapters: [
      { title: 'The Art Room',
        open: [['princess', 'Mossback the Mire Turtle is sitting on the art room door! He\'s squishing the crayons!'], ['casual', 'Hey buddy! You look like you could use a nice drawing. Want to make one together?']],
        done: [['casual', 'He just… stopped. Put down his shell and asked for the purple crayon.'], ['princess', 'He drew a caterpillar! It\'s really good!']] },
      { title: 'The Music Room',
        open: [['queen', 'Granny Gnarlroot has tangled every piano string in the music room.'], ['casual', 'A tangled piano? Oh no. Okay. Deep breath. Nobody hurts a Steinway.']],
        done: [['casual', 'I played her some Chopin and she sat down and cried happy tears. She wants lessons now.'], ['queen', 'The caterpillar trail goes past the library. Something with scales is hoarding the books.']] },
      { title: 'The Library',
        open: [['queen', 'Queen Hiss is shushing everyone in the library. Hissssh.'], ['casual', 'She\'s right that it\'s a library. Let\'s whisper this one.']],
        done: [['queen', 'Hiss let us borrow her favourite book. She says a big bear on the summit sent the critters to scare you off.'], ['casual', 'A bear? I love bears. I bet he\'s really nice.']] },
      { title: 'Gator Gulch',
        open: [['casual', 'King Chomp! What big teeth you have. Have you tried flossing? I can show you.']],
        done: [['princess', 'He gave up! He said nobody ever offered to help with his teeth before!'], ['casual', 'Everybody deserves a little encouragement.']] },
      { title: 'Toadstool Bog',
        open: [['princess', 'Croakzilla swallowed the bug barn! The caterpillars are inside!'], ['casual', 'Gently, gently. We\'re getting them out with kindness.']],
        done: [['princess', 'He spat it out! Every caterpillar is safe and they\'re making cocoons!'], ['queen', 'One more, BBear. Muckmaw guards the last of them.']] },
      { title: 'The Mire Heart',
        open: [['queen', 'Muckmaw. Three heads, and all three are grumpy.'], ['casual', 'Three heads means three times the hugs.']] },
    ],
    finale: [
      ['casual', 'Muckmaw raised all three heads… and then just put them down. He doesn\'t want to fight anymore.'],
      ['queen', 'He says you were so welcoming he forgot why he was mad. He wants to be your friend.'],
      ['princess', 'Everyone wants to be BBear\'s friend! And the caterpillars hatched! Look at all the butterflies!'],
    ],
    epilogue: [['princess', 'The Yeti King gave up too! He said BBear was the nicest person to ever climb his mountain.'], ['queen', 'He\'s coming down for art class on Tuesdays now.'], ['casual', 'Bring a smock, buddy. We\'re painting sunsets.']],
    skin: { id: 'st_bbear', name: 'Monarch Gold', icon: '🦋', desc: 'Sunflower-yellow overalls with black monarch trim. Earned on the trail, not bought.', look: { a: '#e8b02a', aHi: '#ffd86a', aLo: '#a07010', t: '#1a1a1a', tHi: '#4a4a4a', tLo: '#000000' } },
  },
};

// Chapters this profile has finished: 0–6, plus whether the epilogue is done.
export const storyOf = (s) => s.story || { ch: 0, epi: false };
export const storyDone = (s) => storyOf(s).ch >= 6;
export const storyCount = (s) => storyOf(s).ch + (storyOf(s).epi ? 1 : 0);
