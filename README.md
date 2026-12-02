# Atomic Rehab

A three.js first-person game set on **Vozrozhdeniya Island** in the Aral Sea. You're landed on the south beach to reclaim nuclear waste and secret weaponry left behind on the island.

Play: https://sefrenethofficial.github.io/Atomic-Rehab/

## Current build
- FPS movement: walk, sprint, jump, crouch, slope-limited climbing, wading
- Vaulting over waist-high obstacles, mantling onto them, and grabbing ledges mid-jump
- Island terrain with procedural sand / steppe / rock textures a giant hill climbing from the south beach up to a large rolling plain (cliffs on the other coasts), with a radio mast and bunker out on the plain
- Wind-animated grass streamed in chunks around the player
- First-person military gloves with procedural grab, carry, drop and throw animations
- Grabbable oil drums, waste drums, waste canisters and crates with simple physics

## Controls
| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look |
| Shift | Sprint |
| Space | Jump · vault / climb when heading into something waist-high |
| C / Ctrl | Crouch |
| E | Grab / drop |
| Click / F | Throw held item |
| Esc | Pause |

## Running locally
The page loads its glove model with `fetch`, so serve the folder instead of opening the file directly:

```
python3 -m http.server
```

then open http://localhost:8000.
