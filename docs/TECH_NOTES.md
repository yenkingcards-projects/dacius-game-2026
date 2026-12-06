# Tech notes: what we took from the five repos

Goal: runs in a browser tab on a MacBook and a phone (landscape) without the fans spinning up, ships as static files on GitHub Pages, ~20-minute experience in the 2.5D look of the reference art.

| Repo | What it is | Usable in this browser game? | Decision |
|---|---|---|---|
| **Jolt Physics** (jrouwe/JoltPhysics, JoltPhysics.js) | C++ rigid-body physics; JoltPhysics.js is the WASM/JS port | Yes, technically (WASM, multi-MB) | **Not used.** A top-down horde game needs circle-vs-circle and circle-vs-tile collision, not rigid bodies. A spatial hash grid plus tile push-out costs ~0.1 ms per frame with 230 enemies; Jolt would add a multi-MB download and a per-frame WASM boundary for nothing we use. Revisit if we add ragdoll demons or real 3D. |
| **Terrain3D** (TokisanGames/Terrain3D) | Godot 4 GDExtension for heightmap terrain | No: Godot only | **Not used.** Borrowed the idea instead: terrain is generated once (value noise → lava / rock / ground), baked to a single offscreen canvas and blitted per frame. That is the "clipmap" idea taken to its cheapest 2D form. |
| **Effekseer** (effekseer/Effekseer, EffekseerForWebGL) | Particle-effect editor + runtimes, incl. WebGL/WASM | Yes, but needs WebGL/three.js and effects authored in the Effekseer editor | **Not used yet.** All effects (shoulder flames, dragon breath, explosions, embers) are a pooled particle system (fixed 520 slots, 260 on mobile) drawn with additive blending. If an artist later authors `.efk` effects, swap the renderer to three.js and load EffekseerForWebGL for the boss. |
| **Voxel Tools** (Zylann/godot_voxel) | Godot module for voxel terrain | No: Godot only | **Not used.** The chunky 3/4 "rock block" look is faked: each wall tile draws a lit top face shifted up 6 px and a dark front face when the tile below is open. Reads as voxels, costs nothing. |
| **Recast Navigation** (recastnavigation, recast-navigation-js) | Navmesh generation + pathfinding; JS/WASM port exists | Yes (WASM) | **Idea used, library not.** Our world is a grid, and hundreds of enemies all chase one target. A single BFS flow field toward the player (recomputed only when the player changes tile, ~6k cells) gives every demon a path around rocks in O(1) per enemy. Recast's crowd sim would cost far more per agent. |

## Performance choices
- **Low internal resolution** (360 px tall on desktop, 300 on touch devices), upscaled with `image-rendering: pixelated`. Retro look and ~1/9 the pixels of native retina.
- **Frame cap ~60 fps** so 120 Hz ProMotion screens don't double the work.
- **Sprites drawn procedurally once at boot** into tiny canvases (plus flipped and white-flash variants). No sprite sheets to download.
- **Static terrain is one `drawImage` per frame**; only lava bubbles/embers in view animate.
- **Spatial hash grid** (32 px cells) for bullets, AoE, orbiting ducks and separation.
- **Caps**: 230 enemies (150 mobile), 400 bullets, 300 enemy fireballs, ~260 XP gems (extra XP merges into existing gems).
- **DOM HUD updates only when values change.**
- **Audio is synthesized WebAudio** (sfx + a small step sequencer), so there are no audio files.
- Auto-pauses when the tab is hidden.

Measured in Chrome on a Mac: game update ≈ 0.1–0.15 ms per frame with 40+ enemies on screen in level 1.

## If we go 3D later
three.js + JoltPhysics.js + recast-navigation-js (which has three.js helpers) + EffekseerForWebGL is the natural web stack. Terrain3D and Voxel Tools would mean moving to Godot and exporting to Web (larger download, slower mobile start). For a 20-minute browser game, the current 2D approach is the better trade.
