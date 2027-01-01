# CLAUDE.md — Dacius Rage: Ducks of Damnation

A browser roguelite: plain HTML + Canvas 2D + ES modules. **No build step, no npm, no dependencies.** Edit a file, reload the browser.

**Changing a menu or the look?** Read `DESIGN.md` first.

## Run & test

```bash
python3 -m http.server 8642
```

Open http://localhost:8642/?debug. Saves live in `localStorage` (key in `js/save.js`). Clear it to reset progress.

Debug keys (only with `?debug`, during a run):

| Key | Does |
|---|---|
| `L` | level up |
| `K` | skip to the end of the level |
| `B` | summon the boss now |
| `J` | kill quota −1 |
| `I` | toggle infinite damage |
| `U` | full rage |
| `C` | play the cutscene |
| `T` | teleport to a relic or sedan |
| `E` | start a random event |
| `X` | +10 scales |
| `P` | teleport to the nearest unopened secret |

Player keys (left hand moves, right hand attacks): WASD move, Space dash, U burst (AOE shockwave), I special, O tree skill, P ultimate, K jump slam, L rage, M map, Esc pause, E interact (garden). Debug keys are capitals (Shift). Dash, jump and burst cooldowns show as dials in the HUD and under the hero.
| `G` / `D` | teleport to the guitar / CD |

Other debug tools:
- `?debug&god` makes you invulnerable.
- `__hero('kenny')` in the console switches hero (dacius, twobeard, kenny = Wheresscuba, barnold, thrillhouse, bbear). It skips the lock: Thrillhouse and BBear (`locked` in `characters.js`, `heroOpen()`) open on hero select once any hero has won a Hell Run.
- Code `SCALES` (debug only) gives +100 scales.
- Code `HACKING` sets the current hero's scales, held ducks and every pantry ingredient to 9999.
- Code `BIGHACK` (any build) gives max prestige (⭐10) and Dragon Hoard (10), maxes the Armoury, mastery and Hell Tiers, unlocks every weapon, golden weapon, skin, relic and the story, and puts the 💻 BIGHACK card (∞ damage) in your hand every run. Handled in `meta.js` `enterCode`.
- Codes `JOE` and `BRANDON` (any build) open Thrillhouse and BBear for good, on every profile (`HERO_CODES` in `save.js`, kept in `meta.heroes`). These two are not toggles.
- **Every code is a toggle:** typing it again undoes it (HACKING and BIGHACK keep a backup in `save.hackBak` / `save.bigBak` and restore it).
- **Auto-pick** (pause menu, `save.autoPick`): level-ups, chests, prestige picks and Hell modifiers are picked for you (best rarity wins) with a toast.
- In the console, `window.__game` is the current run and `window.__scene` is the current scene. `__scene.o.onPortal('lead','golden',0)` from the hub starts a mode directly.

Tests need no install: `node test/smoke.mjs` plays the whole game in a pretend phone (`test/minidom.mjs`) in under a minute and fails on any error, stuck menu, blank screen or broken save. Also run `node test/lore-story.mjs`, `test/portals.mjs` and `test/readability.mjs`.
They can't see how it looks: check that in the browser too, with the console open.

## File map

Every js/*.js file has a `<link rel="modulepreload">` line in index.html so phones fetch them all at once. Add one when you add a module.
Pushes to main each start a GitHub Pages deploy; pushing again before it finishes cancels or fails the deploy (and emails the owner). Batch work into one push and let the deploy finish before the next.

| File | What lives there |
|---|---|
| `js/main.js` | Boot, scene switching (title → hub → run → results), debug keys, main loop |
| `js/game.js` | The run: player, enemies, bullets, bosses, the Golden demon, the sedan, pickups, drawing, minimap |
| `js/world.js` | Procedural level (150×100 tiles, 7 buildings): tiles, **secret chambers** (`carveSecrets`: a 5×4 grotto in a rock block behind a 3-tile seal), **heights (0–2) and 3-wide, 2-deep railed stairs**, rooms with doors, flow field, collision (`step()` is the one walk rule for both pathing and collision; `move()` substeps fast movers), minimap fog |
| `js/levels.js` | **Data:** enemy types `ET`, enemy `VARIANTS` (big/swift/armoured/huge, own tint + health-bar colour), `BOSSES` (dragons + the six swamp bosses), game `MODES` (Hell Run = 6 levels, each with a swamp boss) |
| `js/cards.js` | **Data:** skill trees `TREES`, all `CARDS`, tree bonuses `TREE_BONUS`, combo gating |
| `js/perks.js` | **Data:** cards and run modifiers that *do* something (`HOOK_CARDS`, `HOOK_MODS`): each has `hooks` (`tick`, `dmg`, `hit`, `hurt`, `kill`, `dash`, `burst`, `spec`, `ult`, `spawn`, `level`, `clear`, `draw`, `grab` = pickup taken, `over` = healing past full) called by `run()`/`fold()` in `game.js`; per-run state in `G.pk`. A mod's `pay` is the % more currency when picked in a deck |
| `js/deck.js` | Deck builder (Card Table in the hub): 3 decks of 6–14 cards within an energy budget, plus up to 3 modifiers. `offer()` deals from the deck, the last slot is a wild card |
| `js/bossguard.js` | Bosses vs infinite damage: health drains at a fixed pace (`infBite`), shields at 75/50/25% with 3 pips that skills knock off |
| `js/clash.js` | Base Clash battle: towers (hit troops first; a lone hero dies in 4 shots), energy, hand, troop AI and routes (`ROUTES`), `SPELLS`, `drawTroop` |
| `js/lanes.js` | Lane Siege (mode `lanes`): your base bottom left vs the rival's top right, 3 lanes (`World` `buildLanes`, 112×80 tiles, a river corner to corner), duck squads every 20s, 3 enemy towers a lane (`TOWERS`), rival heroes (`drawChamp`), XP shop at base, recall. The Warlord comes out the moment a lane is cleared, or marches down mid at your base at `LORD_AT` (2:30); beat him and clear a lane to open the core. Every 45s a **Big Push** (`bigPush`: a siege captain + squad) storms one lane; stopping the captain pays XP. Aim: a match of about 5 minutes |
| `js/light.js` | Light and texture for every scene. Baked: `textures(th)` (tileable ground/rock per theme, `grass` and `plain` flags), `tile`, `vary`, `veins`, `bankTiles`. Live: `drawLava` flows under the baked map (lava tiles are left open), `drawLight` is a quarter-size light map laid over the world with `overlay` (0.5 is neutral; per-mode ambient), `castSprite`/`softBlob` shadows fall to the lower right, `boom` fireballs, `clouds`, `sunbeams`, `drawAir` mist and embers. Also `caustics`/`ripple` (moving water light), `mirrored`/`mirror` (reflections in water, puddles and polished floors), `lit`/`skin` (rim and soft skin light on sprites), `crevice` (baked corner shade). What is real and what is a look-alike: `docs/GRAPHICS.md` |
| `js/glass.js` | A WebGL sheet (`#glass`) laid over the game canvas (`#game`): takes the finished frame and adds bumps and shine read from the light map, lit drifting fog, two-size glow and the ACES film curve. A third canvas (`#over`) sits on top for words, damage numbers, arrows, minimap and HUD so they stay crisp: draw those with `over(ctx, W, H)`. Four gears, picked by frame time (`pace`); no WebGL means the plain picture. Per place strength is set in `light.js` `look()` (`Glass.view`) |
| `js/lanepaint.js` | Lane Siege's look: `paintLanes` bakes grass, dirt roads, the river (`W.water`), mud (`W.muds`), puddles (`W.puddles`) and a forest of trees on the wall tiles; `drawLanesLife` adds river shimmer, ripples, splashes and fireflies. Looks only |
| `js/jungle.js` | Lane Siege's jungle: `CAMPS` (Ember Toad, Mossback, Bramble Boars, Zip Beetle, and the epics Old Stonebark at 1:30 and Thunder Gobbler at 3:00), `BUFFS` (🔥 damage+burn, 💚 cooldowns+regen, ⚡ speed+rage), the blessing and Big Bill. Camp AI with telegraphed moves (`J.zones`), leash, respawns; match clock and buff chips (`drawJungleHud`). Hooks in game.js: `e.jg` in `updateEnemies`, `hurt`, `kill`, `drawEnemy`, target picks (`jgIdle`) |
| `js/warcamp.js` | **Data + menu:** Base Clash's own economy: `TROOPS` (23 cards, 8 `CLASSES`), gold, copies, levels, base upgrades `BASE`, War Chest (`settleClash`). Saved in `save.clash` |
| `js/houses.js` | How buildings look: 7 `STYLES` (roof, front wall, door, floor) tinted from the theme. No names or signs on buildings (Ben's rule) |
| `js/interiors.js` | Building insides: `PIECES` (furniture), `WALLS` (back walls), `PLANS` (which pieces go where per building style), `furnish()` (baked into the map; returns the solid tiles and never cuts a room in two), `lifeIn()` (live fire, gears, lights). `rooms[3]` is always the shrine `temple` |
| `js/shrines.js` | Shrine puzzle rooms (Hell Run, Endless). First visit: `CALM` (30s) with every foe and the boss put away (`hush`/`endCalm`) and the stage clock stopped; the wheel under the minimap (`drawCalm`) only runs while you are inside. Solving opens the chest: full heal, ducks, scales, a top ingredient and a pick of 3 run-long `BLESSINGS` (in `perks.js`) |
| `sw.js` | Offline copy: after the first visit nothing is downloaded again until a new deploy (compares index.html's Last-Modified). Off on localhost; test with `?sw` |
| `js/relics.js` | **Data:** easter-egg `RELICS` (pedals, BBQ, coffee, sedan), `RELIC_SETS`, placement and pixel art |
| `js/arena.js` | **Data + logic:** Boss Arena (portal far left, swirls the other way). `ARENA` bosses (knight, grill, amp, wraith): 1v1 in a walled oval with 4 brick pillars (`World` `buildArena`). Armour soaks damage outside **windows** (pillar crash → DIZZY, backstab, overheat after the beam, dash-through COUNTER). At 66%/33% the boss shields until its mechanic is solved (pylons, pedal solo, counter) → BREAK ×3 for 6s. Telegraphed hazards in `G.hz` (circle, line, ring with gap, cone, stripe, beam stopped by pillars). **Stages** (`updateStage`/`drawStage`, phase 2+): ponies, grease, spotlight, coffee flood. Each hurts you *and* opens a window if you turn it on the boss |
| `js/holidays.js` | **Data + logic:** yearly events (`HOLIDAYS`): dates, 20-tier pass, merchant wares and lines, which mode its portal opens. Turns itself on and off by the player's device date. Progress is shared by all heroes in `meta.hol` (resets each year); unlocks in `meta.holOwn` are kept for good. Every mode pays Cheer and Candy Canes (`settleHoliday`). **Holiday gear** (only while its event is on): event weapons and skins with `gear: 'hit'` (Santa Suit) each add `GEAR_BONUS` (+25%) damage to every foe in the event's lair and to bosses in any mode (`G.gear` in game.js `hurt`); `gear: 'hustle'` (Elf Uniform) gives `HUSTLE`: +15% move speed, dash and special recharge 20% faster (`G.hustle`) |
| `js/holidaycards.js`, `js/holidayfx.js` | The event's cards (`holiday: 'christmas'`, only dealt while it is on) and the event weapons' moves (`SPEC`, `ULT`, `GAD`) |
| `js/heroults.js` | **Hero ultimates** (`ALT_ULTS` in `weapons.js`, e.g. Western Pat Down for Dacius and Twobeard): swapped in for any weapon's own ultimate on the weapon pick (`save.ultAlt`, `ultOf()`); unlocks via `unlock.auto`. Their moves are `ULT` entries here; the shield (`G.shieldHp`/`shieldT`, soaked in `damagePlayer`) and speed boost (`G.zoomT`, `zoom()`) outlast the ultimate |
| `js/merchant.js` | Mr Tentacle Face's cart and the event portal in every hub, and his menu (Pass + Wares + 📅 Calendar). With no event on, a **calendar board** stands where the cart goes (`drawBoard`, `calendarMenu`): every yearly event, what is live, what is next and what only that month gives |
| `js/lair.js` | Christmas Lair (mode `yule`): 5 rooms in a row (3 waves, gate, boss). Its bosses run on `arena.js` through `ARENA` + `EXTRA`. Art sheet: `docs/lair.html` |
| `js/calendar.js` | **Data:** the other eleven yearly events (`EVENTS`, merged into `HOLIDAYS`): Twobeard's Birthday (Jan 3–10), Love in the Air (Feb 3–21), Luck of the Irish (Mar 5–25), The Queen's Birthday (Apr 1–28), Dacius Rage Birthday (May 10–30), Great Grill-Off `grill` (Jun 6–28), Starfire Festival `starfire` (Jul 1–21), County Fair `midway` (Aug 2–24), Recess Rumble `recess` (Sep 5–27), Haunted Manor `haunt` (Oct 3–31), The Great Gobble `gobble` (Nov 5–28). June to November passes also give a month-only **title** (`r.title`, `ev:` entries in `titles.js`, kept in `meta.holOwn.titles`). Christmas is Dec 10–31; none overlap. Each has **two versions** in `vars` that take turns by year (`vars[0]` odd years, `vars[1]` even): name, particles, pass, lines, lair rooms and bosses. `share` = part of each card offer dealt from the event's cards (Queen's: 0.8) |
| `js/partycards.js`, `js/partykit.js` | The events' cards and modifiers (`holiday: '<id>'`, optional `v: 0/1` for one version only) and the helpers that build them (`T` stat bumps, `A` hook actions) |
| `js/partyweapons.js`, `js/partyfx.js` | The events' 35 weapons (`WEAPONS` entries with `holiday`) and their specials/ultimates |
| `js/eventfx.js` | Each event's own particles (`HOLIDAYS[id].fx`, per version): hub weather, kill bursts (`killFx`) and lair overlays (`lairFx`) |
| `js/partyart.js` | Event art: carts (`CARTS`), merchants (`VENDORS`), skin hats (`HATS`), shots, and 44 lair foes (`PARTY_FOES`) |
| `js/partybosses.js`, `js/partylairs.js` | 69 event bosses on the `arena.js` engine (`MOVES` `p_*`, rigs, `B()`), and each event's 5-room lair per version (`SETS`, `GATES`, `DECO`, `TUNE`), registered as `MODES[h.mode]`. Pose sheet: `docs/events.html?e=<id>` |
| `js/icons.js` | **Data:** our own pixel icons. `ICONS` maps an emoji to a tiny drawing program on a 16×16 grid; nothing on screen uses system emoji. Data files keep emoji as the icon's *key*. `watchIcons()` swaps them in the DOM; canvas code must call `text()` from here (imported as `itext`), not `ctx.fillText`. Sheet: `docs/icons.html` |
| `js/foil.js` | Card art: `FOILS[rarity]` frames and foil patterns, drawn as layered low-res canvases that lean to the pointer (`liveCards`) |
| `js/rig.js` | Boss rigging: `Puppet` (springs, planted feet, 2-bone limbs, rope chains, outline + light pass) and `warpSprite`, which makes any flat boss sprite breathe, lean and squash |
| `js/bossart.js` | The four arena bosses as rigged puppets; each phase breaks something off. Pose sheet: `docs/bosses.html` |
| `js/beasts.js` | The campaign bosses as rigged puppets (`BEASTS`): one `dragon` with palettes and extras (`DRAKES`: Dacius's three and Twobeard's three) and the six swamp bosses. Each phase breaks something off; each sets `e.muz`, where its shots come from. Pose sheet: `docs/beasts.html?k=boss_hiss` |
| `js/bossstage.js` | Stage tricks for the campaign bosses (`TRICKS`, keyed by `BOSSES` slot, so every hero's gauntlet bosses share them). From phase 2, every 9–12s: solve it and the boss is stunned (`e.win`, ×2 damage, no contact damage); fail and it costs you |
| `js/bossmech.js` | **Boss mechanics** (`MECHS`, keyed by `BOSSES` slot): one rule per swamp boss for the whole fight. Mossback 🦆 duck rescue (stand by a cage; freed ducks fire eggs; all 4 = flipped), Gnarlroot ☀️ sun circle (damage only in the drifting ring, gold spot ×10), Queen Hiss 🗡️ back stab (turns slowly, `e.faceLock`; back ×10), King Chomp 🪨 pillar slam (3 pillars; charge into one = dazed 5s ×10), Croakzilla 💣 hot potato (carry its bomb into it), Muckmaw 🥁 beat armour (on beat ×4, gold 4th beat ×10, off beat 0.15). `OFF` (0.35) is your damage when not doing it. Stuns use `e.win` like the stage tricks (`daze()`). Hooks: `updateMech` in `updateDragon`, `mechTake` in `hurt`. Infinite damage skips it. Test: `?debug&boss=<key>&god` starts the Hell Run at that boss, out in 4s, at the first boss's HP |
| `js/puzzles.js` | **Data + logic:** Zelda-style puzzles. Seals (`crack`, `boulder`, rune `bars` + `crystal`s) and boom `barrel`s; `BREAKS` says which skill tag breaks what; skills call `smash(G, x, y, r, tag)` |
| `js/events.js` | **Data:** in-run `EVENTS` (Bounty, King of the Hill, Duck Stampede, Hell Rift) |
| `js/meta.js` | **Data:** Armoury `UPGRADES`, `MASTERY`, `HEAT` tiers, `DECREES` (achievements), `settleRun()`, `completion()` (% complete, 7 equal parts), `prestige()` (⭐ max 10: resets Armoury/mastery/tiers/currency, foes tougher; the hero gets +10% dmg/+10 HP per ⭐, a free blue+ card per ⭐ (max 3) at run start, and golden weapons `buyGold`), Dragon Hoard `meltHoard()` (melt all scales for a 🐲 star: +50% scales earned, +5% dmg each, max 10, survives prestige). Buttons in Records; golden weapons in the Armoury |
| `js/lore.js` | **Data:** the Grimoire: 9 `BOOKS`, 80 pages of verses, each with a hint and the deed that opens it. Read `docs/LORE.md` (the canon and its secrets) before writing one; read them all at `docs/lore.html` |
| `js/grimoire.js` | The Grimoire's reading stand menu, `progressOf()` (all heroes added together) and `scanLore()` (opens pages; kept in `meta.lore`) |
| `js/flowers.js` | **Data:** Princess A's `FLOWERS`, how many ducks each needs, and each flower's `wish` (challenge that pays scales). Replanting = garden prestige (`save.gardenStars`) |
| `js/weapons.js` | **Data:** main `WEAPONS` (minigun, Gatling Gauntlets, Hellhammer, plus Trading Post weapons with `shop: { cost }`): stats, special (I), ultimate (P), unlock rules. Behaviour is in `game.js` (`meleeAttack`, `special`, `ultimate`, `zap`) |
| `js/shop.js` | **Data:** Armour `SKINS` (colour overrides of the hero's `look`), bought and worn at the armour stand (Armoury, Looks tab) |
| `js/kitchen.js` | **Data:** kitchen `INGREDIENTS` (rarity tiers), `RECIPES`, `rollIngredient()`. Ingredients persist in `save.pantry` |
| `js/hub.js` | The garden: NPCs, kitchen, portal plaza, armour stand, fountain, garage, sedan |
| `js/panels.js` | Garden menus: Flower Book, Armoury, Garage, Hall of Records |
| `js/ui.js` | DOM overlays: HUD, card picker, banners, toasts, dialogue, pause |
| `js/scenes.js`, `js/cutscene.js` | Story scenes |
| `js/story.js` | **Data:** Story Mode. `STORY[hero]`: six chapters (one per Hell Run stage: `title`, `open` lines on first entry, `done` lines after its boss), `finale`, `epilogue` (Gauntlet win) and a story skin. Chapter rewards and the Legend bonus are paid in `meta.js` `settleRun`/`applyMeta`; replay from Records |
| `js/characters.js` | **Data:** the 6 heroes (`CHARACTERS`, `ORDER`): look, family, words, hub, themes, foes, bosses, weapons, trees, rage power (L), perk, story, relics. A new hero is one entry here |
| `js/foes.js` | Hand-drawn pixel art for each hero's enemies and bosses (`FOES[name] = [w, h, draw]`). Point a hero's `foes`/`bosses` at them with `art: 'name'` |
| `js/sprites.js` | Procedural pixel sprites; `tint()` makes recolours; `applyHeroSprites()` swaps in a hero's art. **Rigged arms:** the in-run body (`hero`) has no arms; `heroArm()` (2-bone IK, crisp pixel stamps), `heroHand()` and the `caps` pauldron overlay draw them. Weapons in `drawWeapon` only pick hand targets |
| `js/audio.js` | WebAudio sfx and music (synthesised; no files) |
| `js/save.js` | Save defaults, `persist()`, secret codes |

Most changes are edits to one of the **Data** files. Each one has a comment at the top explaining its fields.

## Recipes

**Add an icon.** Any new emoji in a data file needs an entry in `ICONS` in `icons.js` (or an `=other a>b` recolour). With `?debug`, `__icons()` in the console lists missing ones. Check it on `docs/icons.html`.

**Add a card.** Push to `CARDS` in `cards.js`:
```js
{ id: 'my_card', tree: 'lead', tier: 2, rar: 'rare', max: 3, icon: '🎸', name: 'Name', desc: 'What it does', apply: (G, p) => { p.dmgMul *= 1.1; } }
```
- `tier` 1–4 is gated by picks in that tree (see `tierNeed`).
- `rar` is one of common, rare, epic or combo. Combo cards only show on the final boss level of a run or with the BROTHER code.
- `boss: true` limits the card to boss levels.
- Useful player stats: `fireRate`, `dmgMul`, `projectiles`, `pierce`, `speed`, `maxHp`, `armor`, `burn`, `area`, `rageGain`, `xpMul`, `pickup`, `killHeal`, `dashCd`.

**Add a hook card or modifier.** Push to `HOOK_CARDS` / `HOOK_MODS` in `perks.js` with a `hooks` object; give a modifier a `pay`.

**Add a holiday.** Add an entry to `HOLIDAYS` in `holidays.js` (dates, pass, shop, lines, `mode`). Tag its cards, weapons and skins with `holiday: '<id>'`, add a `vendor_<id>` sprite in `sprites.js` and cart/portal colours in `merchant.js`, and copy `lair.js` for its dungeon. No GitHub Action is needed: the dates do it. Test any date with `?debug&holiday=<id>` or `?debug&holiday=off`. **The next yearly event:** add it to `EVENTS` in `calendar.js` with two `vars`, its cards to `partycards.js`, weapons to `partyweapons.js`/`partyfx.js`, particles to `eventfx.js`, cart/vendor/foes to `partyart.js`, a skin with `gear: 'hit'` and one with `gear: 'hustle'` to `shop.js`, and bosses + rooms to `partybosses.js`/`partylairs.js`. Test a version with `?debug&holiday=<id>&variant=0|1`.

**Add a shrine blessing.** Push to `BLESSINGS` in `perks.js` (`rar: 'shrine'`). They never show up in normal offers.

**Add furniture.** A draw function in `PIECES` and a `put()` in that style's `PLANS` entry in `interiors.js`.

**Add a clash troop.** Add it to `TROOPS` in `warcamp.js` (fields at the top of the file) and a case in `drawTroop` in `clash.js`; a spell needs a function in `SPELLS`.

**Level pacing.** `need()` (XP curve) and `pace()` in `game.js` steer levels to a steady beat; `cap` per mode in `levels.js` is how many cards a run gives. Past the cap a level is an instant heal (`feast()`), never a menu.

**Add a relic.** Append to `RELICS` in `relics.js` with `{ id, cat, name, desc, apply(G,p) }`, then add a `drawRelic` case. The `cat` must be a key in `RELIC_SETS`. Collecting a whole category grants that set's bonus (applied in `meta.js` `applyMeta`).

**Add an event.** Add an entry to `EVENTS` in `events.js`. It needs `start` (return state or null), `update` (set `ev.done = true` on success), `target`, `label` and optionally `end`. The reward is automatic.

**Add a level.** Push to a mode's level array in `levels.js`. Fields are documented at the top of that file.

**Add a mode.**
1. Add it to `MODES` in `levels.js`.
2. Add a portal to `PORTALS` in `hub.js`.
3. Handle its unlock in `meta.js` `settleRun`.

**Add a boss.** Add it to `BOSSES` and give it a sprite (hand-drawn in `foes.js`, registered as `boss_<name>` in `buildSprites`, or a `tint()` recolour). For a rigged one add a puppet to `BEASTS` in `beasts.js` (check it on `docs/beasts.html`); without one, `warpSprite` animates the flat sprite. Give it a stage trick in `TRICKS` (`bossstage.js`): it must telegraph, be solvable at walking speed (74) and not solve itself if you stand still. Moves are `breath`, `volley`, `swoop`, `summon`, `meteor`, `spit` and `roots`. Ground bosses set `fly: 0` and `mouth`.

**Add a weapon.** Add it to `WEAPONS` in `weapons.js`, then handle its auto attack in `meleeAttack` (or the minigun branch), its `special()` and its `ultimate()` in `game.js`, and a draw case in `drawPlayer`.

**Add a meal.** Add a `rar: 'meal'` card in `cards.js`, then a recipe in `RECIPES` in `kitchen.js`. Add ingredients to `INGREDIENTS`.

**Add an upgrade or achievement.** Append to `UPGRADES` (then apply it in `applyMeta`) or to `DECREES` (`check(run, save)`) in `meta.js`.

**Add a skin or shop weapon.** Add a skin to `SKINS` in `shop.js`. A shop weapon is a `WEAPONS` entry with `shop: { cost }`; any hero can take it once bought. `power: true` lists it under Hero Powers (superhero-style weapons with skill-shot specials; new `fx` go in `shotHit`/`shotEnd`/`drawShot`).

**Mobile controls** are MOBA style (`index.html` `#controls`, CSS under "Touch layout", `input.js` `initTouch`): a big attack button that is also the rage button (`#btnAtk`: its ring fills with rage, then it shows the hero's face and RAGE!; a press sets it off. Hold to fire when AUTO is off, drag to steer), four skills on a tight arc ~100px from its centre (special, burst, tree skill, ult on top); a locked skill shrinks to a small grey circle (`.locked`), dash + jump as a spell row. Special, jump and tree skill are drag-to-aim skill shots (`input.castAim`, preview in `drawAim`); release on ✖ cancels. Place a button with `--x/--y/--s` (centre from the right/bottom, size).

**Add a tree skill.** Add an entry to `TREE_SKILLS` in `cards.js` (keyed by tree). The run's leading tree gives its skill once it has `SKILL_AT` picks; new `kind`s go in `treeSkill()` in `game.js`.

**Add an arena boss.** Add it to `ARENA` in `arena.js` (moves, `mech`, `tip`), a `case` per move in `updateArena`, a rigged draw function in `bossart.js` (add its poses to `docs/bosses.html`), a `stage` in `updateStage`/`drawStage`, and a duel to `DUELS` in `levels.js`. Every move needs a readable telegraph (a hazard or `e.tele`) and the boss needs a way to earn a damage window.

**Add a puzzle piece.** In `puzzles.js`: a `BREAKS` entry (which skill tags open it), placement in `setupPuzzles`, a `drawPuzzles` case and a `HINTS` line. Skills report hits through `smash()`: `burst` (U), `slam` (K), `skill` (I/O, skill shots, and bullets fired in the 0.8s after), `ult` (P), `boom` (barrels), `hit` (everything else).

**Add a flower.** Append to `FLOWERS` in `flowers.js` with a `wish`.

**Add a lore page.** A `P(...)` in a book in `lore.js` (new event: a `cart()` and a `feast()`). Ids never change. Keep it true to `docs/LORE.md`, and keep it short enough to fit 1280×720 without scrolling.

**Write a hero's story.** Edit `STORY[heroId]` in `story.js`. Speakers: `queen`, `princess`, `princess2`, `casual` (hero). Heroes with no princess hear `princess` lines from the queen.

**Difficulty knobs.** Per-stage `hpm`/`rate`/`brutes` in `levels.js` `HELL`; HP growth in `Game.hpMul()`, enemy damage and speed in `spawnEnemy`, variant odds in `rollVariant`; Hell Tiers (0–8) in `meta.js` `HEAT` + `applyMeta`.

## Design rules the family cares about

- **Lava Boots** stay `tier: 3, rar: 'epic'`, the purple tier.
- **Infinite combos** in normal play only appear on the last level of a run (stage 6 of the Hell Run), and rarely. The code `BROTHER` puts them everywhere; entering it again (or `SIBLINGRIVALRY`) turns it off.
- **Level clear** (`endLevel`/`autoRewards` in `game.js`): leftover loot is collected instantly, then every level-up and chest still owed is auto-picked (highest rarity wins) and shown in one summary with the stat changes. No card menus or shake during the countdown; shake resets each level.
- **Hero select** hides Thrillhouse and BBear entirely until any hero has won a Hell Run. ◀ Title goes back to the title screen.
- The **Golden demon** in the Golden Chase moves at **1.4×** the player's speed. A touch sends you back to the garden. If it stays within 24px for 10s (not counting stuns), it reappears 380–520px away (`relocateGolden`).
- Relics are things Dacius loves: guitar pedals, BBQ tools, coffee, silver sedans. Keep new easter eggs in that spirit.
- **Combat feel** (`game.js`): melee is a 3-hit string (`p.combo`); the finisher gets `stop()` hitstop, big knockback and stagger. Enemies with `lunge` telegraph, then leap; dashing through one triggers `checkPerfect()`. Knockback ≥150 interrupts a lunge. Elites take 40% knockback (poise). On desktop the mouse steers aim (`mouseAim()`).
- **Orbiting buddies:** at most ONE ever orbits (`nd = Math.min(1, …)` in `game.js`). Extra copies add power, not more orbiters. The first orbit card is weighted ×0.12 in `offer()` so it's a lucky find. Don't give orbiters from relics or starting kits.
- **Jump slam** (K, every hero, `startJump`/`updateJump` in `game.js`): not a starting move. The `jump_slam` card (`gift: true`, `cards.js`) replaces one offer at every level-up from `JUMP_AT` (10) until taken. 30s cooldown, so it hits hard: leaps ~5 tiles over cliffs onto higher ground, stops at walls, big slam + wide stun where it lands; landing on a foe stomps it.
- **Skill shots** (`skillShot`/`updateShots`/`skillReward` in `game.js`): travelling aimed projectiles for hero-power specials (`spec.kind: 'shot'`) and the Headshot tree skill. Landing one gives hitstop, a SKILL SHOT callout, ult + rage and up to half the cooldown back. Keep their cooldowns long (10–14s). Aim: drag on mobile, mouse on desktop (`shotAngle()`).
- **Hub home:** each hub's main building (`LANDMARK` in `hub.js`) has its door at `DOOR`; walking in is how you get back to hero select. Dacius's is a hobbit hole.
- **150-kill cutscene** is per hero: `STYLES` in `cutscene.js` (punch, clap, snipe, slash, befriend; BBear hugs). A new hero needs a style.
- **Puzzles:** each seal needs a *specific* skill, so the hero has to think: cracks want a blast (Burst, Jump Slam, Ultimate or a barrel), boulders only Jump Slam or Ultimate, rune bars open when every crystal is lit by aimed skills within 12s. Barrels never hurt the hero. Prizes spawn only when a seal opens (pickup magnets could pull them through walls).
- **No system emoji on screen.** Everything is our own pixel art, at whole pixels, lit from the top left.
- Keep the game kid-friendly and silly. Princess A and Queen L are family.

## Code conventions

- 2-space indent, single quotes, terse style. Match the surrounding code.
- World units: `TS = 16` px per tile and `LH = 10` px per height level. Entities carry `lv` (height level). Draw them at `y - z`, where `z = world.zAt(x, y, lv)`.
- New `save` fields need a default in `save.js` so old saves still load.
- Don't add a bundler, a framework or npm packages. The game must keep working from GitHub Pages as static files.
