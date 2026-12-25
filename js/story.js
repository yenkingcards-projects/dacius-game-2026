// Story Mode: every hero's Hell Run is a six-chapter story, one chapter per stage, plus an epilogue for beating the Gauntlet.
// Speakers: queen, princess, princess2, casual (the hero, short name), dacius (the hero, full name).
// A hero with no princess hears 'princess' lines from the queen, so heroes without one only use queen/casual.
//
// Per hero:
//   chapters[6]: { title, open: lines said the first time you enter that stage, done: lines after its boss falls (stages 1–5) }
//   finale: lines when the Hell Run is won. gauntlet: two interludes. epilogue: lines when the Gauntlet is won.
//   skin: { id, name, icon, desc, look } granted when the story is finished (worn from the Armoury, this hero only).
// Rewards (meta.js settleRun): chapter n pays 3 + 2n currency the first time, the epilogue pays 25, finishing all
// six chapters gives the story skin and the Legend bonus: +5% damage and +10 max HP for every OTHER hero.

export const CH_REWARD = (n) => 3 + 2 * n; // n = 1..6
export const EPI_REWARD = 25;
export const STORY_LEN = 7; // six chapters + epilogue

export const STORY = {
  dacius: {
    chapters: [
      { title: "The Soggy Start",
        open: [["queen", "The duck tracks end at Mossback’s gate. Odd. They go DOWN the stair, not back to the pond."], ["casual", "Three hundred pounds of turtle. Gerald, we are going to need a bigger welcome mat."]],
        done: [["princess", "Three ducks were tucked under his shell. Why were the cage latches on the INSIDE?"], ["casual", "A thief doesn’t give the ducks keys."], ["queen", "Keep that thought, Dacius. And brush the mud off before you bring it home."]] },
      { title: "Granny’s Grudge",
        open: [["queen", "Granny Gnarlroot keeps her old grove in a hollow. The scouts hear a hundred trees singing, but see only one."], ["casual", "I’ll be nice to the tree. I promise the tree nothing about Gerald."]],
        done: [["casual", "Every tree sang the same breath twice. Granny stopped singing first. Then they all vanished."], ["queen", "She tucked a scrap of a feast song into that root. Someone promised to let her hear it forever."], ["princess", "Forever is too long to sing ONE song. Even my favourite one."]] },
      { title: "The Map in the Reeds",
        open: [["princess", "Queen Hiss mapped every pond. Can she draw mine? I have a better watering can now."], ["casual", "Let's ask her without the pointy end of Gerald. Mostly."]],
        done: [["queen", "Her map circles eighteen gardens, not just ours. Twelve are crossed out."], ["casual", "The arrows lead IN toward the water. This isn't a shopping list."], ["princess", "My flowers grow the other way. What if we draw those on it?"]] },
      { title: "A Throne for One",
        open: [["casual", "King Chomp wants a throne made of gold. I'm bringing a folding chair."], ["princess", "Can it fit at our tea table? Tell him he can sit at the end."]],
        done: [["princess", "He kept my invitation. He said the gold was for company, not a crown."], ["queen", "A king can be lonely in a room full of people."], ["casual", "Put the kettle on. Just don't seat him next to the good tablecloth."]] },
      { title: "The Toad and the Lost Page",
        open: [["queen", "Croakzilla swallowed the garden shed. The BBQ and the old papers are in there."], ["casual", "The BBQ. The papers. IN THAT ORDER. Gerald's on it."]],
        done: [["casual", "Spatula, spare belt, somebody's book. The toad wouldn't give the shed to the hood."], ["queen", "One scrap says 'Keep this day.' I know those letters. Leave the scrap with me."], ["princess", "The next line is blank. May I put tomorrow's flowers there?"]] },
      { title: "The Mire Heart",
        open: [["queen", "Muckmaw is the pay-clerk. Get past those heads and find what they've been sitting on."], ["casual", "Three heads can have three opinions. But the nest isn't theirs."], ["princess", "Bring the ducks home. And tell the gold man at the bottom that his tea is warm."]] },
    ],
    finale: [["casual", "Two heads said sorry. The third asked if he could finish thinking first."], ["princess", "There's a space in the new roots for every duck. I counted twice."], ["queen", "Good. The Gauntlet gate has opened. Leave a place by that door, too. There are footsteps we still need to hear."], ["casual", "We'll keep the light on. Gerald's doing that happy whirr again."]],
    gauntlet: [
      [["queen", "Scorchmaw wasn't roaring at us. He was trying not to hear something under his own ribs."], ["casual", "Well, that explains why he was so grumpy. Frostfang next. I’ll bring a warm story."]],
      [["princess", "There was a little empty chair by Frostfang. It looked like somebody was meant to sit there."], ["queen", "Aurum's scales are blank. Leave him something to write, not another order."]],
    ],
    epilogue: [["princess", "Three dragons! Were all their scales as shiny as the last one's?"], ["casual", "Aurum's were blank. Except for a little scratch he was making himself."], ["queen", "Don't rub it out. That's his first line, and no one should write it for him."], ["casual", "Next line is ours. But first, dinner."]],
    skin: { id: 'st_dacius', name: 'Hellfire Champion', icon: '🔥', desc: 'Charred black plate with molten trim. Earned, not bought.', look: { a: '#2a1612', aHi: '#5a2a1e', aLo: '#140a08', t: '#ff6a1a', tHi: '#ffcf4a', tLo: '#a02a0a', core: '#ffcf4a' } },
  },

  twobeard: {
    chapters: [
      { title: "Mudflat Marsh",
        open: [["queen", "Mossback is sitting on the missing sealed boxes. The seals all have exactly the same little tear."], ["casual", "That's either a miracle or the world's worst quality control. Both beards are upset."]],
        done: [["casual", "The box was a pillow. He spat out a coin, scratched over the eye."], ["queen", "Keep the coin. It has a duck on both sides."], ["casual", "Two fronts. Incredible. Absolutely terrible centering."]] },
      { title: "Ogre Hollow",
        open: [["queen", "Granny Gnarlroot runs a route for a paymaster. Every delivery has the same date."], ["casual", "Asking a tree about paper goods. I see how we got here."]],
        done: [["casual", "The receipts are identical, even the smudge where she cried. Except one leaf stuck into the fold."], ["queen", "She put that there herself. Nobody can order her to make another."], ["casual", "A one of one leaf. Toploader, please."]] },
      { title: "The Drowned Maw",
        open: [["queen", "Queen Hiss keeps a register of boxes. Our fish were used as payment."], ["casual", "Fish are NOT currency. They are family. And tiny interior decorators."]],
        done: [["casual", "Every receipt ends before tomorrow. The ledger calls the goods 'all'."], ["queen", "It can count the boxes. It doesn't know which fish has a crooked fin."], ["casual", "Then it doesn't know my fish."]] },
      { title: "The Card They Wanted",
        open: [["casual", "King Chomp says there's a shiny card in the next box. There is always a next box."], ["queen", "Don't mistake his wanting one for your liking them. You can put your binder down."]],
        done: [["casual", "He wanted the Gold Duck Promo. It's mine at home. The one my wife and I laughed over."], ["queen", "Then the card won't give him what he wants, will it?"], ["casual", "No. But we can play a game with him. Sleeves first."]] },
      { title: "The Wrapper That Is Not a Copy",
        open: [["queen", "Croakzilla has the shed full of wrappers. There is a letter in it that isn't for us."], ["casual", "Nine hundred commons. I brought sorting trays and zero self-control."]],
        done: [["casual", "One wrapper had a different crease. It held a scrap: a feast date, and an empty line below it."], ["queen", "Somebody wanted a day to remember, not a day to sell."], ["casual", "I'm not opening that last box down here. It's evidence."]] },
      { title: "Three Wallets, One Nest",
        open: [["queen", "Muckmaw's accounts lead to a voice in a hood. Don't buy anything from it."], ["casual", "Three heads. Three wallets. One suspicious invoice. Both hands ready."]] },
    ],
    finale: [["casual", "The hydra kept paying for more of the same. It didn't even want the boxes in the end."], ["queen", "And did you give it your binder?"], ["casual", "No. One common card and somebody to play against. Traded in good faith."], ["queen", "And you didn't open the evidence?"], ["casual", "I didn't. BOTH beards agree. This is a historic occasion."]],
    gauntlet: [
      [["casual", "Bogmaw had a fish he talked to. It was a rock. He didn't want to stop."], ["queen", "Mudjaw is next. Perhaps ask him what music he likes."]],
      [["casual", "Mudjaw's receipts have the same crease. The Emerald Wyrm's scales don't have any printing at all."], ["queen", "Leave a blank one with him. You would want a card that was yours."]],
    ],
    epilogue: [["queen", "Bogmaw, Mudjaw and the Emerald Wyrm. How did the last one get those strange scales?"], ["casual", "He had blank ones. He was scratching on one, and didn't want to trade it."], ["queen", "He made something that wasn't for sale."], ["casual", "Finally a collector who understands value. We can be friends."]],
    skin: { id: 'st_twobeard', name: 'Bog Baron', icon: '🐟', desc: 'Deep teal plate, gold trim, smells faintly of fish. Earned, not bought.', look: { a: '#1a6a6a', aHi: '#3aa8a0', aLo: '#0a3a3a', t: '#e3c03a', tHi: '#fff08a', tLo: '#8a6a18', core: '#7affd8' } },
  },

  kenny: {
    chapters: [
      { title: "Dusty Outpost",
        open: [["queen", "Three cats are missing. The camera caught an open door and one black paw."], ["casual", "Bane? No. Show me all the footage. After we get the cats."]],
        done: [["princess", "A cat toy was tucked under Mossback's shell. He was keeping it dry!"], ["casual", "Smells like Sasha. The paw marks split in three directions. That's not an accident."]] },
      { title: "The Server Farm",
        open: [["queen", "Gnarlroot's roots are under the racks. Every recording stops and resets at the same second."], ["casual", "That's not Wi-Fi. That's somebody playing the same clip. I hate it more."]],
        done: [["casual", "Sasha came when I rattled the tin. The recording had my voice, not that sound."], ["princess2", "One cat safe! She still looks cross."], ["casual", "That is her FACE."]] },
      { title: "Laundry Room of Doom",
        open: [["princess", "Queen Hiss is guarding the laundry. She keeps pointing at the same three circles."], ["casual", "Three cats, three routes. I finally have directions that aren't a loading screen."]],
        done: [["queen", "The camera heard you calling all the cats to the door, Wheresscuba."], ["casual", "I was asleep. The voice even got my stupid little whistle right."], ["princess", "So the voice wasn't YOU. Can we stop making it play?"]] },
      { title: "Orange Fur",
        open: [["casual", "Orange fur on King Chomp's teeth. I'm trying very hard to use my inside voice."], ["queen", "Look properly before you decide. That is your best skill."]],
        done: [["casual", "Ollie was RIDING him. I'm never telling anybody how relieved I am."], ["princess2", "He looks like a knight. Two cats home!"], ["casual", "He's a lint roller with legs."]] },
      { title: "The Wrong Paw",
        open: [["queen", "Croakzilla's shed has cat food and a piece of tape somebody labeled 'Keep this day.'"], ["casual", "Keep a clip, sure. Don't let it be the only one we watch."]],
        done: [["casual", "Black paw prints by the toad. Tux has white paws. These prints are a message."], ["queen", "Would Bane lead you somewhere on purpose?"], ["casual", "He's a cat. Everything is on purpose. Whether I understand it is another matter."]] },
      { title: "The Last Collar",
        open: [["queen", "Muckmaw is wearing a collar. Tux is close."], ["casual", "No nicknames. No recorded voice. I brought the tin."], ["princess", "Then call him the way you always do. The real way."]] },
    ],
    finale: [["casual", "TUX. All three home. Nobody is ever getting past the new door latch."], ["queen", "Look. Bane opened it. The clip starts nine minutes past two."], ["casual", "Bane. Mate. You are on time-out. But why does this recording start so LATE?"], ["princess", "He won't leave the door now. Can we watch from the beginning tomorrow?"], ["casual", "Tomorrow. Right now he can have his dinner. Headshots only. But not conclusions."]],
    gauntlet: [
      [["casual", "The laundry monster was playing the same wash cycle. There's still one sock in there."], ["queen", "The tall lady is waiting. Don't mistake familiar for safe."]],
      [["princess", "The tall lady kept turning a photograph back to the same side!"], ["casual", "Natasha next. Let's find out what she has to say WITHOUT a recording."]],
    ],
    epilogue: [["princess", "You beat the laundry monster, the tall lady AND Natasha!"], ["casual", "One of their copies blinked exactly when I blinked. Another blinked on her own."], ["queen", "A recording can tell you what someone did. It cannot always tell you why."], ["casual", "I'm getting a better camera. Bane's getting a second dinner. Don't tell him."]],
    skin: { id: 'st_kenny', name: 'Bane Black', icon: '🐈‍⬛', desc: 'All-black plate with green cat-eye glow. Bane approves. Earned, not bought.', look: { a: '#141418', aHi: '#2e2e36', aLo: '#06060a', t: '#3a3a44', tHi: '#5a5a66', tLo: '#1a1a20', core: '#7aff5a' } },
  },

  barnold: {
    chapters: [
      { title: "Pyramids of Giza",
        open: [["queen", "Mummy Moneybags wrapped the first pyramid in receipts. The bunny is somewhere inside."], ["casual", "Okay. Rescue one bunny. Leave room for mercy. Sword green."]],
        done: [["princess", "A BUNNY! Was it the bunny or the other bunny?"], ["casual", "We've found ONE bunny. Praise the Lord. We'll find the other."], ["queen", "Every receipt has the same scratch. Bring one home for the sketchbook."]] },
      { title: "The Great Wall",
        open: [["queen", "The Toll Troll charges a stuffed animal to pass. He says he didn't write the price."], ["casual", "A gift and a toll aren't the same thing. I'll hear him out. Then we'll cross."]],
        done: [["casual", "He was paid in a coin with two duck faces. It's the same coin as under the mummy."], ["queen", "A hundred coins, one scratch."], ["casual", "Somebody's counting a thing without making it. That's not honest wages."]] },
      { title: "Colosseum of Coins",
        open: [["princess2", "Goldtooth has the OTHER bunny. Daddy, can we have both? Forever?"], ["casual", "Yes, sweetheart. But not if forever means never letting them have another adventure."]],
        done: [["princess2", "THE OTHER BUNNY!"], ["queen", "Goldtooth signed his pay slips on the same date, for a hundred years. His boss wears a hood."], ["casual", "I won't let a man's worst decision become every day of his life. Not even Goldtooth."]] },
      { title: "The Loan Shark's Promise",
        open: [["queen", "The Loan Shark has Camel's receipt. He says he'll sell it back to you."], ["casual", "I don't buy somebody back. I bring them home. Let me pray first."]],
        done: [["queen", "He promised the Emperor that the next day would never come. The debt never ended."], ["casual", "That's not a promise anyone should make."], ["princess", "Tell Camel tomorrow we can go outside!"]] },
      { title: "The Bill That Comes Twice",
        open: [["princess", "A piggy bank as big as our house. CAMEL might be in there!"], ["casual", "We'll open it carefully. If it's full of footballs, I'm not complaining."]],
        done: [["casual", "Forty footballs. No camel. A tax bill signed Emperor Palpatax, folded around a feast scrap."], ["queen", "The Emperor calls yesterday the greatest day. The line after it is empty."], ["casual", "We aren't promised another day. It is a gift when it comes. No one gets to put a tax on it."]] },
      { title: "The Dark Throne",
        open: [["queen", "The Emperor's vault. Camel is inside. And Palpatax has two hoods, one inside another."], ["casual", "Sword red. Heart steady. Let the man under that hood hear something new."]] },
    ],
    finale: [["casual", "Palpatax is down. There was a tired man inside the first hood, and another hood beneath it."], ["princess", "CAMEL!!!"], ["queen", "The bills are paid. Your sketches of the coins might help the others."], ["casual", "The coins can make the girls a nice mobile. Glory to God. Netflix can wait till after grace."]],
    gauntlet: [
      [["casual", "The goblin is down. One of his receipts says 'Paid' over and over. I don't think he ever believed it."], ["queen", "The mechanic is next. Stay steady."]],
      [["casual", "I got the mechanic's price list. Same bill, same date, every job."], ["queen", "The police chief is waiting. Don't let somebody's uniform be all you see."]],
    ],
    epilogue: [["princess", "The goblin, the mechanic AND the chief!"], ["queen", "You didn't even tear up the chief's photograph. Why not?"], ["casual", "I have prayed for the man in it. I'm not putting someone on a shelf just because he lost."], ["queen", "Every toy home. Come on, before the footballs occupy the sofa."]],
    skin: { id: 'st_barnold', name: 'Red Saber', icon: '🔴', desc: 'Crimson plate with white trim, glowing like a red laser sword. Earned, not bought.', look: { a: '#a01a24', aHi: '#d83a44', aLo: '#5a0a10', t: '#f0f0f4', tHi: '#ffffff', tLo: '#9a9aa4', core: '#ff3a3a' } },
  },

  thrillhouse: {
    chapters: [
      { title: "The Haunted Foyer",
        open: [["queen", "Mossback is blocking the Manor doors. He looks lonely. There are little marks on his shell."], ["casual", "Class. Today we learn that a sentence about someone is not the same as their autobiography. Lesson two, bonk."]],
        done: [["princess", "He's waving! Daddy, that is a VERY slow wave."], ["casual", "He spelled a word wrong in purple. Excellent first draft. Give him time."]] },
      { title: "Pirate Grotto",
        open: [["princess2", "Granny has the pirates' library books. The same page keeps starting over!"], ["casual", "Overdue since the Bronze Age. I'm going to need a bigger stamp."]],
        done: [["casual", "Granny hadn't been allowed to turn a page. She thought the story would disappear if she did."], ["queen", "Scrooge pays for the Manor to stay gloomy. A book can keep a memory without doing that."], ["casual", "Then let's find a book with a good second chapter."]] },
      { title: "Scrooge’s Counting House",
        open: [["queen", "Queen Hiss keeps Scrooge's accounts. Every stamp says the feast date."], ["casual", "Pop quiz: what happens AFTER the date? Full sentences, please."]],
        done: [["queen", "No entry for tomorrow. The only writing on that wall is ALL and MINE."], ["casual", "I marked it: 'You are repeating yourself. What do you mean?'"], ["princess", "Did it hand the work in? Daddy, please don't give it homework on a Friday."]] },
      { title: "One More Friend",
        open: [["casual", "Chomp has the best teeth in the class and the saddest face."], ["queen", "Ask what he likes before you decide why he's there."]],
        done: [["casual", "He wanted a seat beside somebody. I gave him a library card instead of a throne."], ["princess", "How many books can he eat at once?"], ["casual", "BORROW. The important verb is BORROW."]] },
      { title: "The Library Card in the Shed",
        open: [["princess2", "Croakzilla ate a shed. Metaphor, Daddy?"], ["casual", "Literal shed. A striking use of the literal."]],
        done: [["casual", "Scrooge's library card. He used to read stories with his friends. A scrap tucked in it says 'Keep this day.'"], ["queen", "He can remember such a day without keeping the whole Manor shut."], ["casual", "That's the lesson. And I only used three red pens."]] },
      { title: "The Last Vault",
        open: [["queen", "Muckmaw guards Scrooge's vault. All three heads look like they need a friend."], ["casual", "Three heads, three different answers. Nobody gets to copy off the other one."], ["princess", "You can ask them what they like to read!"]] },
    ],
    finale: [["casual", "Muckmaw is down. Two heads turned in their work. The third wants an extension."], ["queen", "And Scrooge is still in the Villain Parade. You know what to ask him."], ["princess", "What his FAVOURITE book is!"], ["casual", "Precisely. The Manor is not finished. Class is dismissed for the evening."]],
    gauntlet: [
      [["casual", "Scrooge has a library card and a card binder. He just asked me what I teach."], ["princess", "He's your friend now! Next is the Octopus Queen. Daddy, do all her hands get a library card?"]],
      [["queen", "The Octopus Queen had a contract that ended on the same words it began with."], ["casual", "A story ought to have a next sentence. The Grinch is the last one. I'll ask him to write it."]],
    ],
    epilogue: [["casual", "Scrooge, the Sea Witch and the Grinch. The lot of them. Scrooge chose a book, then asked if I'd play cards."], ["princess", "Are they all friends now?"], ["queen", "A friendship is not a grade you give once. He has to keep earning it."], ["casual", "He already asked for a rematch. Class resumes Monday. Still should have chosen Emerald Steel."]],
    skin: { id: 'st_thrillhouse', name: 'Emerald Steel', icon: '💚', desc: 'Emerald plate with polished steel trim. Should have chose it sooner. Earned, not bought.', look: { a: '#1a8a4a', aHi: '#3ac87a', aLo: '#0a4a24', t: '#c8ccd4', tHi: '#ffffff', tLo: '#7a7e88', core: '#7affb0' } },
  },
  bbear: {
    chapters: [
      { title: "The Art Room",
        open: [["princess", "Mossback is sitting on our crayons! He's guarding the door from the wrong side."], ["casual", "Hey buddy. Want to draw with me? I've got a purple."]],
        done: [["casual", "He put down his shell. Asked for purple in a tiny voice. Drew a caterpillar."], ["princess", "It was WONDERFUL. The two ends are a little different."], ["casual", "Good! That's how you know he drew it."]] },
      { title: "The Music Room",
        open: [["queen", "Gnarlroot tangled the piano strings. Someone keeps playing one note over and over."], ["casual", "A piano has silences between the notes, too. Let's be quiet for a second."]],
        done: [["casual", "I played Granny a little tune. She sang a different last note. Then she cried."], ["queen", "Something small and green grew down by her roots."], ["casual", "She can come for lessons. No homework on her first day."]] },
      { title: "The Library",
        open: [["queen", "Hiss is shushing everyone. All the books have the same yellow slip."], ["casual", "She loves quiet. Maybe somebody told her nobody would come back if she stopped listening."]],
        done: [["casual", "The slips say 'Keep this day'. One had a blank line. She let me borrow it to draw on, but I didn't."], ["queen", "Why not?"], ["casual", "I thought whoever writes the next part ought to choose it themselves."]] },
      { title: "A Place at the Table",
        open: [["casual", "King Chomp has lovely big teeth, but he doesn't smile. I'll offer him a brush."], ["princess", "Can he sit with us if his teeth are clean?"], ["casual", "He can sit with us even if they're not. Just pass him a napkin."]],
        done: [["princess", "He stopped chasing us when you sat beside him!"], ["casual", "Nobody ever asked him where he wanted to sit."], ["queen", "He has a lovely gold invitation now. The corner is folded, the way yours are."]] },
      { title: "Inside the Cocoon",
        open: [["princess", "Croakzilla swallowed the bug barn! All the caterpillars are inside!"], ["casual", "Gently. They're growing. Don't try to open a cocoon, even if it takes a long time."]],
        done: [["princess", "He spat it out! There are butterflies starting to come out!"], ["casual", "Each was a caterpillar, and each came back different. You couldn't draw that in advance."], ["queen", "Something with a hood was watching. It left when you waved."]] },
      { title: "Three Heads",
        open: [["queen", "Muckmaw is guarding the last caterpillars. Three heads, and the middle one is quiet."], ["casual", "We'll ask each one a question. Leave room for a long answer."], ["princess", "What if the answer is a hug?"]] },
    ],
    finale: [["casual", "Two heads laid down. The other one is thinking. I'm not going to rush him."], ["queen", "A quiet head is allowed to take its time."], ["princess", "The butterflies are HOME! None of them are quite the same!"], ["casual", "Draw them as they are. And leave another page for the ones we haven't seen yet."]],
    gauntlet: [
      [["princess", "The bear just wanted a hug! It's the snowman's turn."], ["casual", "The bear held out one paw and waited. I hope we get to draw together."]],
      [["queen", "The snowman showed you a drawing of a sunset. He says the Yeti King hasn't seen one change in years."], ["casual", "Let's visit him. We don't need to bring the right picture. We can make one together."]],
    ],
    epilogue: [["queen", "A bear, the Yeti King and a whole snowy mountain. Did you bring your warm hat?"], ["casual", "The Yeti is coming for art class. He gave me a scrap of paper with one corner torn off."], ["princess", "We can make a picture on it!"], ["casual", "Yes, but not of the day he was lonely. Of the day he comes to visit."]],
    skin: { id: 'st_bbear', name: 'Monarch Gold', icon: '🦋', desc: 'Sunflower-yellow overalls with black monarch trim. Earned on the trail, not bought.', look: { a: '#e8b02a', aHi: '#ffd86a', aLo: '#a07010', t: '#1a1a1a', tHi: '#4a4a4a', tLo: '#000000' } },
  },
};

// Chapters this profile has finished: 0–6, plus whether the epilogue is done.
export const storyOf = (s) => s.story || { ch: 0, epi: false };
export const storyDone = (s) => storyOf(s).ch >= 6;
export const storyCount = (s) => storyOf(s).ch + (storyOf(s).epi ? 1 : 0);

// Read-only replay for the Grimoire. Seeing an opening does not reveal an unearned ending.
// Completion counts and the six chapter order are shared with settleRun; no new save flags.
export function storyArchive(id, profile) {
  const S = STORY[id]; if (!S) return [];
  const progress = storyOf(profile), out = [];
  for (let i = 0; i < S.chapters.length; i++) {
    const ch = S.chapters[i], complete = progress.ch > i;
    if (!complete && !profile.seenCh?.[i]) continue;
    const scenes = [{ title: 'At the gate', lines: ch.open }];
    if (complete) scenes.push({ title: i === 5 ? 'Home again' : 'After the fight', lines: i === 5 ? S.finale : ch.done });
    out.push({ id: 'ch' + i, title: 'Chapter ' + (i + 1) + ': ' + ch.title, complete, scenes });
  }
  if (progress.epi) out.push({ id: 'epi', title: 'The Gauntlet: Epilogue', complete: true,
    scenes: [{ title: 'First victory', lines: S.gauntlet[0] }, { title: 'Second victory', lines: S.gauntlet[1] }, { title: 'Home again', lines: S.epilogue }] });
  return out;
}
