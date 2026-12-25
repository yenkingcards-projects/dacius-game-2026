# Dacius Rage: Ducks of Damnation

A whimsical, hellacious, retro roguelite for the browser. About 20 minutes per run.

Rescue the golden ducks from Hell, bring them home to Princess A, and watch the royal garden grow. Oh, and… wait, there are dragons.

## Play

- **Desktop (Mac):** WASD / arrows to move, the minigun aims itself. `Space` dash, `U` burst, `I` special, `O` tree skill, `P` ultimate, `K` jump slam, `L` rage, `E` interact, `M` minimap, `R` reroll a card, `Esc` pause, `1–4` pick a card.
- **Mobile (landscape):** left thumb anywhere on the left half = joystick. Buttons on the right: Dacius face = RAGE, runner = dash, hand = interact (garden).
- Secret code: enter it at the **Secret Recipe Box** in the garden kitchen, or *Enter Code* on the title screen.

## Portals

Hell Run is ready on your first visit. Seasonal lair portals appear when you return after entering any regular run, even if it was not finished. Other regular portals keep their existing rebuild costs.

- **Hell Run** — the classic 3-level descent (below). Win it to open the next **Hell Tier** (0–5; harder demons, more scales).
- **Golden Chase** — survive as long as you can. A golden demon hunts you at **1.4× your speed**; one touch and you're back in the garden. Dash through it, stomp or rage to stun it. Scales every 30s, a chest every 60s.
- **Dragon Gauntlet** — Scorchmaw, Frostfang and Aurum back to back. Unlocks after your first Hell Run win (or for 40 scales).

## The Hell Run

| Level | Length | What happens |
|---|---|---|
| 1. Brimstone Flats | 500 kills (4:30 max) | Imps, fire bats, lava slimes. Duck Thief Brutes at 2:30 and 4:30. |
| 2. Bone Citadel | 750 kills (4:30 max) | Skeleton knights, more brutes. At 2:30… a shadow. *Wait… there are dragons…* |
| 3. Dragon's Maw | 10:00 | Whelps everywhere. **Scorchmaw, Devourer of Ducks** arrives at 2:30 (3 phases: fire breath, fireball volleys, swoops, summons, meteors). Enrages at 10:00. |

Between levels the Queen and Princess send a **Royal Boon** card. Every level starts with a **Hell Modifier** card (pick 1 of 2).

### Cards & skill trees
- 3 skill trees picked at the portal: **Lead Hymn** (minigun), **Wrath** (tank / rage), **Hellfire** (burn / explode). Each has 4 tiers; tier N unlocks after `(N-1)×2` picks in that tree.
- Level-ups offer 3 cards (4 with luck). Elite demons drop treasure chests with better odds.
- **∞ Infinite combos** — three 2-card pairs that loop forever and make every hit deal infinite damage (bosses included):
  - Court Wizard + Echo Mirror → *Wizard's Recursion*
  - Princess's Kiss + Queen's Decree → *Royal Feedback Loop*
  - Duck Mitosis + Golden Egg → *Infinite Quack*

  Combo pieces only appear on stage 3 (the Dragon's Maw) in normal play. The code `BROTHER` puts one in every hand (and in the Queen's offers). `SIBLINGRIVALRY` turns it off.

### Explore the terrain
Levels are multi-level: plateaus and summits linked by stairs, plus rooms with glowing doors. High ground gives +25% damage. **Relics** hide on summits and in rooms: guitar pedals, BBQ tools, coffee, and the Silver Sedan (hop in and ram demons). Each gives a buff for the run and goes on the Garage trophy shelf; finishing a set (Pedalboard, Pitmaster, Caffeinated, Road Warrior) gives a permanent bonus. Exploring 40/70/90% of a level pays out too. `M` toggles the minimap.

Every ~50s Hell throws an **event**: Bounty, King of the Hill, Duck Stampede or Hell Rift. Clear it for a chest and dragon scales.

### Between runs
- **🐲 Dragon scales** buy permanent upgrades at the **Royal Armoury** (armour stand).
- **Mastery**: each skill tree levels up as you play it (5 perks per tree). Every tree also grants bonuses at 3/6/9 picks during a run.
- **Royal Decrees**: 16 achievements that pay scales. See them at the fountain (Hall of Records).
- **Princess A's Flower Book** shows every flower and how many ducks it needs.

### The garden (hub)
The only place Dacius takes his armour off. Deliver ducks to Princess A to plant more flowers and unlock new species (9 kinds). Cook one meal per run in the outdoor kitchen, take Queen L's blessing card, then step through the hell portal.

## Changing the game
See [CLAUDE.md](CLAUDE.md): file map and recipes for adding cards, relics, events, levels, modes, bosses and upgrades. Most content is plain data in `js/levels.js`, `js/cards.js`, `js/relics.js`, `js/events.js`, `js/meta.js`.

## Tech
Plain HTML + Canvas 2D + ES modules. No build step, no dependencies, no image/audio downloads except the title art (`assets/dacius.jpg`, ~120 KB). See [docs/TECH_NOTES.md](docs/TECH_NOTES.md) for the engine research (Jolt, Terrain3D, Effekseer, Voxel Tools, Recast) and performance choices.

Run locally:

```bash
python3 -m http.server 8642
```

Then open http://localhost:8642. Add `?debug` for test keys (`L` level-up, `K` skip to level end, `B` summon boss, `I` toggle infinite, `U` fill rage, `T` teleport to relic, `E` start event, `X` +10 scales) and `?debug&god` for invulnerability.

## Deploy (GitHub Pages)
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`. Everything uses relative paths and `.nojekyll` is included.
