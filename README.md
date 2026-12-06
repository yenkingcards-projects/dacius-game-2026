# Dacius Rage: Ducks of Damnation

A whimsical, hellacious, retro roguelite for the browser. About 20 minutes per run.

Rescue the golden ducks from Hell, bring them home to Princess Poppy, and watch the royal garden grow. Oh, and… wait, there are dragons.

## Play

- **Desktop (Mac):** WASD / arrows to move, the minigun aims itself. `Space` dash, `Q` rage, `E` interact, `Esc` pause, `1–4` pick a card.
- **Mobile (landscape):** left thumb anywhere on the left half = joystick. Buttons on the right: Dacius face = RAGE, runner = dash, hand = interact (garden).
- Secret code: enter it at the **Secret Recipe Box** in the garden kitchen, or *Enter Code* on the title screen.

## The run

| Level | Length | What happens |
|---|---|---|
| 1. Brimstone Flats | 5:00 | Imps, fire bats, lava slimes. Duck Thief Brutes at 2:30 and 4:30. |
| 2. Bone Citadel | 5:00 | Skeleton knights, more brutes. At 2:30… a shadow. *Wait… there are dragons…* |
| 3. Dragon's Maw | 10:00 | Whelps everywhere. **Scorchmaw, Devourer of Ducks** arrives at 2:30 (3 phases: fire breath, fireball volleys, swoops, summons, meteors). Enrages at 10:00. |

Between levels the Queen and Princess send a **Royal Boon** card. Every level starts with a **Hell Modifier** card (pick 1 of 2).

### Cards & skill trees
- 3 skill trees picked at the portal: **Lead Hymn** (minigun), **Wrath** (tank / rage), **Hellfire** (burn / explode). Each has 4 tiers; tier N unlocks after `(N-1)×2` picks in that tree.
- Level-ups offer 3 cards (4 with luck). Elite demons drop treasure chests with better odds.
- **∞ Infinite combos** — three 2-card pairs that loop forever and make every hit deal infinite damage (bosses included):
  - Court Wizard + Echo Mirror → *Wizard's Recursion*
  - Princess's Kiss + Queen's Decree → *Royal Feedback Loop*
  - Duck Mitosis + Golden Egg → *Infinite Quack*

  Combo pieces are very rare. The code `BROTHER` puts one in every hand (and in the Queen's offers). `SIBLINGRIVALRY` turns it off.

### The garden (hub)
The only place Dacius takes his armour off. Deliver ducks to Princess Poppy to plant more flowers and unlock new species (9 kinds). Cook one meal per run in the outdoor kitchen, take Queen Marigold's blessing card, then step through the hell portal.

## Tech
Plain HTML + Canvas 2D + ES modules. No build step, no dependencies, no image/audio downloads except the title art (`assets/dacius.jpg`, ~120 KB). See [docs/TECH_NOTES.md](docs/TECH_NOTES.md) for the engine research (Jolt, Terrain3D, Effekseer, Voxel Tools, Recast) and performance choices.

Run locally:

```bash
python3 -m http.server 8642
```

Then open http://localhost:8642. Add `?debug` for test keys (`L` level-up, `K` skip to level end, `B` summon boss, `I` toggle infinite, `U` fill rage) and `?debug&god` for invulnerability.

## Deploy (GitHub Pages)
Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`. Everything uses relative paths and `.nojekyll` is included.
