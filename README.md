# Atomic Rehab

A three.js first-person game set on **Vozrozhdeniya Island** in the Aral Sea. You're landed on the south beach to reclaim nuclear waste and secret weaponry left behind on the island.

Play: https://sefrenethofficial.github.io/Atomic-Rehab/

## Current build
- FPS movement: walk, sprint, jump, crouch, slope-limited climbing, wading
- Vaulting over waist-high objects (drums, crates, boulders) and climbing onto them
- You start in the cabin of the beached trawler (framed pictures on the walls), walk out on deck and down the gangway to the beach
- Desert Eagle (CS2 model): pick it up off the cabin table; hip fire, aim, reload, recoil, muzzle flash, gunshot sound; shots knock items around and kick up dust, sparks and spray
- Player model (CS:CZ Urban) loaded and following the player with code-driven bone posing; hidden for now
- Island terrain with procedural sand / steppe / rock textures a giant hill climbing from the south beach up to a large rolling plain (cliffs on the other coasts), and a rusting trawler run aground at the landing
- Wind-animated grass streamed in chunks around the player
- First-person military gloves with procedural grab, carry, drop and throw animations
- Grabbable oil drums, waste drums, waste canisters and crates with simple physics
- Collision matched to real shapes: rock footprints (you can step onto and stand on rocks), the ship's hull, items

## Controls
| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump · vault / climb when heading into something waist-high |
| C / Ctrl | Crouch |
| E | Grab / drop |
| Click | Fire · throw held item |
| Right-click | Aim |
| R | Reload |
| Q / 1 | Draw / holster |
| F | Throw held item |
| Esc | Pause |

## Running locally
The page loads its glove model with `fetch`, so serve the folder instead of opening the file directly:

```
python3 -m http.server
```

then open http://localhost:8000.
