# DESIGN.md: how Dacius Rage looks and how its menus work

Read this before touching any menu. `CLAUDE.md` covers code; this covers look and layout.

**The feel:** an old arcade cabinet sitting in a volcano. Loud, warm, silly, chunky. If a screen could belong to a normal app, it's wrong.

## Menu rules (these win over everything else)
1. **One job per screen.** Two jobs = two tabs. Never stack lists under each other.
2. **Pictures first, numbers second, words last.** Tiles show a big icon and one fact (a price, pips or a tick).
3. **Words wait for a tap.** Picking a tile shows its name and effect beside the grid. Long text sits behind ⓘ.
4. **One gold button.** It is the thing to do next, and it's the biggest button there. Everything else stays quiet.
5. **No scrolling** for the main job at 1280×720 or on a sideways phone (812×375).
6. **Show the change, not the maths.** "+24 → +36 max HP" beats "+12 max HP per rank".
7. **Say why not.** A button you can't press shows what's missing ("Need 12 more").
8. **Open on something useful:** the first thing the player can afford.

If a screen needs a sentence to explain it, change the screen.

## Colour (tokens in `css/style.css`)
| Token | Only for |
|---|---|
| `--gold` | titles, money, the one main button, the picked tile |
| `--good` | owned, finished, gains |
| `--bad` | danger |
| `--surface`, `--surface-2`, `--well` | panels and holes |
| `--text`, `--text-2`, `--text-3` | main, helper and quiet text |

An item's own colour (`--tc`) may glow behind its picture. Don't add new colours for decoration.

## Type
- Bungee (`--hd`): titles, item names, buttons. Short words only.
- Rubik: everything else.
- Nothing under 11px. Effects are 15px or more.

## Shape and touch
- Chunky: 3px black edges, hard drop shadow (`--press`), no blur or glass.
- Touch targets are at least 44px.
- Our own pixel icons only, never system emoji.

## Motion
- Buying something pops its picture and plays its sound. Picking a tile only ticks.
- Menus don't replay their opening animation when something changes.
- Respect `prefers-reduced-motion`.

## Before calling a menu done
- [ ] Screenshot at 1280×720 and 812×375: no scrolling, nothing cut off.
- [ ] Squint: can you find the main button in one second?
- [ ] Remove a word. Still clear? Leave it out.
- [ ] Works with touch, mouse, and arrow keys + Enter + Esc.
- [ ] Try it broke, rich, and with everything owned.

Shops use `shelf()` in `js/panels.js` (styles: `.arm` in `css/style.css`): Kitchen, Armoury, Trading Post and Garage. Build new shops with it. Records uses the same tabs.
