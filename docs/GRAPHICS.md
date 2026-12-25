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

Slow phones step down by themselves (`pace`): gear 1 drops the fog and half the sharpness, gear 2 turns the sheet off, gear 3 also drops the extras in `light.js`.

Thrillhouse uses a scoped Manor readability profile (also in shared late maps and alternate modes): brighter midtone terrain, soft neutral ambient fill, gentler contact shadows and vignette, less bloom and fog, clear player/projectile edges, and a film-curve mix that preserves dark details. Both Canvas 2D and the WebGL sheet honor it. Other heroes keep their original pass. Lights Out is still visibly darker without hiding the edges of the map.
