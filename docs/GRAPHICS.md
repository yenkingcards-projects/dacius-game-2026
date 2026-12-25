# Graphics list

What each effect is, and where. Real = the actual technique. Look-alike = made another way, because the game is flat pixel art.

| Item | State | Where |
|---|---|---|
| Procedural noise | real | ground, rock and brick textures, fog (`light.js`, `glass.js`) |
| Normal and roughness maps | look-alike | bumps and shine worked out per pixel from the light map and the picture (`glass.js`) |
| Ambient occlusion | real, baked | dark corners under cliffs and walls (`crevice`, `world.js`), soft pool under every foe |
| Soft directional shadows | look-alike | the sprite laid on the ground, sharp at the feet and softer further out |
| Subsurface scattering | look-alike | warm light through skin and thin edges (`skin`) |
| Planar reflection | real | heroes, foes and bosses drawn again upside down in rivers, puddles and polished floors (`mirrored`, `drawPolish`) |
| Caustics | look-alike | moving net of light in water, bog and lava, and thrown on the ground beside it (`caustics`, `ripple`) |
| Fresnel rim | look-alike | bright edge on heroes and foes on the side facing the light (`skin`) |
| Emissive bloom | real | `glass.js`, two sizes |
| Volumetric fog | look-alike | six steps through drifting noise, lit by the light map (`glass.js`) |
| ACES | real, full curve | last step in `glass.js` |

## Stable view (default)

The full-screen WebGL sheet, dynamic lighting overlay, drifting fog, sunbeams/clouds, refracted reflections, screen shake and full-screen damage/rage flashes are not rendered. The shader code is retained for possible future opt-in use, but is not started. All characters and modes use a readable, gently lifted baked palette with crisp sprite edges, contrasting stairs and hazards, and subdued static shadows. Lava and water surfaces use stable textures, with local bubbles, flames, hit feedback and attack telegraphs remaining. The intentionally chosen Lights Out modifier uses only a mild, static edge shade. There is no change to collision, progression, save data, or attack rules.
