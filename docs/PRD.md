# PRD: Dacius Rage 1, the "wow" pass

**Goal.** Someone who has never seen the game says "wow" in the first minute: on the title, in the garden, and in the first fight.
**Rules.** Still plain files, no build step. Still pixel art, still kid-friendly. Nothing in the balance changes. Playable after every pass.

## Where it falls short today
1. The world is lit evenly. Lava, rage, bullets and portals do not light anything.
2. The ground is a patchwork of plain squares, and lava does not move.
3. Foes vanish when they die. Only a few squares fly out.
4. Shadows under characters are flat ovals.
5. The title is a picture on an empty backdrop.
6. A boss, the biggest moment of a run, dies like a small foe.

## The loop
Take the next open line, build it, run the game, look at it, fix it, tick it. A line is ticked only when its check passes.

| # | Item | Check | Done |
|---|---|---|---|
| 1 | Real lighting: a light map with a mood per stage; lava, shots, rage, loot, bosses and blasts light the ground | Before and after shots of a run | |
| 2 | Bloom on hot things | Text and foes stay easy to read | |
| 3 | Ground and rock textures instead of plain squares | All six stages look right | |
| 4 | Lava that flows, with a crust edge | Never covers a cliff | |
| 5 | Shadows with the shape of the character | On foes, flyers and the hero | |
| 6 | Foes tumble and burn up, scorch marks stay, shell casings fly | Never hides a live foe | |
| 7 | Kill streak counter with rising sound | Clear of the HUD on PC and phone | |
| 8 | Boss entrance and a finale when it falls | Every boss still ends the level | |
| 9 | Air: embers in hell, mist and fireflies in the swamp, torches on stairs | | |
| 10 | The garden: evening light, lamps, glowing portals | Labels stay readable | |
| 11 | Title: a living backdrop, moving art, logo entrance | 1280x720 and 812x375 | |
| 12 | Sound: room echo, deeper blasts, no clipping | Runs without errors | |
| 13 | Speed guard: drops effects before it drops frames | Every mode runs without errors | |

## Not in this pass
New levels, heroes, cards or modes. Any change to damage, health or rewards.
