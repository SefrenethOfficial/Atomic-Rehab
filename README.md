# Sefreneth's Purgatory

A FNaF: Ultimate Custom Night-style point-and-click horror game in three.js.

Sefreneth made too many games and finished none of them, so he has been sent to purgatory: the Backlog. Everything he ever abandoned ended up there, and it all wants to leave a review. Survive until 6 AM.

**Play:** https://sefrenethofficial.github.io/Atomic-Rehab/

## What's in it

- A static-filled title screen with a twitching figure in a chair (wearing a disc mask with the Face on it), a lore intro, Night 1, Night 2, a Custom Night and a How to Survive page (each character 0 to 20, presets, points and a saved best score)
- 13 characters from Sefreneth's other games, each with its own mechanic:

| Character | From | How to survive it |
| --- | --- | --- |
| Bucket Bob | WORK AT A PIZZAPLEX | Close the left door while he stands in it |
| #1 Ducky | WORK AT A PIZZAPLEX | Listen for his laugh, close the right door |
| The Statesman | WORK AT A PIZZAPLEX | Keep his music box wound on CAM 04 |
| Tom: The Salesman | WORK AT A PIZZAPLEX | Seal the office vent before he reaches it |
| The Stalker | Casinoatrocity | Blind; at the window, make no noise |
| The Face | Casinoatrocity | When the lights flicker, wear the mask |
| Paul Badfella | PHY2ICK | Hang up his calls on the desk monitor |
| Glass | PHY2ICK | If you see him on a camera, switch away |
| Royce | PHY2ICK | Three bell rings: shut the window |
| Green Slime | TACOCRAFT | Click slimes before three pile up |
| Skeleton | TACOCRAFT | Check CAM 07, or it runs for the left door |
| Vivian | SUPER TAX EVASION 47 | Collect coins on the cameras and pay her |
| The Helper Arm | WORK AT A PIZZAPLEX | Lowers while the cameras are up |

Controls: A/D look, Q/E doors, W window, F vent, S cameras (1-7 pick a camera), Z mask, H hang up, P pay.

## How it's made

Like UCN, everything you see is pre-rendered. The characters' real three.js models and builders from the other repos (the Pizzaplex animatronics, Casinoatrocity's Stalker, PHY2ICK's people and mask, TACOCRAFT's skeleton and slime, SUPER TAX EVASION 47's ghost, Physick's robotic arm) are baked into still images in `assets/`. The game shows them through three.js with a FNaF-style lens warp. Sounds in `assets/sfx/` come from WORK AT A PIZZAPLEX, Casinoatrocity, TACOCRAFT and Atomic Rehab.

### Re-baking the images

`tools/` holds the bake setup (needs Node and Chrome):

```
cd tools
npm install
node bake.mjs              # everything
node bake.mjs office O_    # just jobs whose names start with these
```

Images land in `tools/out/` with `meta.json` (overlay positions). Copy them to `assets/` and paste the `office` and `O_*` entries of `meta.json` into `const META` in `index.html`.

## Credits

Some sounds and music are by other people (the title track is by Myuu; some sound effects came with the source games). Credit or replace them before any wider release.
