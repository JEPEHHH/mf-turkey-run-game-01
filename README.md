# mf-turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/JEPEHHH/mf-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/JEPEHHH/mf-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

turkey-run-game-01

## Run it

```sh
bash run.sh
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>


---

# Gobble Run: Escape the Feast

An original offline browser game: a turkey named Juniper bolts from the
farmyard, through the barn and into the kitchen, then out the pantry door
before Thanksgiving dinner begins. Dodge the farmer's net, the oven blast and
the flying carving knife. Collect corn to charge your Dash.

## Play

Open `game/index.html` from any static HTTP server, or run `node serve.ts` and
visit http://localhost:8080 . The game is played with keyboard or mouse:

- Space, ArrowUp or a click in the upper half: jump.
- Shift or a click in the lower half: dash (costs four corn).
- Left / Right or A / D: nudge the turkey on the ground.
- M: mute or unmute the synthesised sound.

There are three stages — FARMYARD, THE BARN and THE KITCHEN — and each one
changes the scenery and the hazards. Fences ask for a jump. Hay bales and pantry
shelves are cover: touching one makes the farmer lose the trail and switch to
his searching walk. The kitchen adds an oven with a pulsing hot mouth and a
carving knife that swings up and down. Corn cobs arc above the hazards; grabbing
them raises the score and fills the dash meter. Three hits and the farmer drags
the turkey to the table. Run the whole distance and Juniper escapes.

## Layout

- `game/index.html` — the canvas page and its minimal styling.
- `game/src/config.js` — all tunables: speeds, jump arc, stages, scoring.
- `game/src/rng.js` — seeded mulberry32, so a seed reproduces a run exactly.
- `game/src/audio.js` — WebAudio blips synthesised at run time, no files.
- `game/src/world.js` — the fixed-step simulation, spawning and collisions.
- `game/src/render.js` — the canvas painter for every scene and UI panel.
- `game/src/main.js` — the browser loop, keyboard and pointer handling, screenshot poses.
- `screenshots/` — four real browser renders, the first by name the cover.
- `main.ts` — the Node 22 hand-in program (copies trees, writes the dossier).
- `vendor/makefun-game.ts` — the kit's dossier library, kept byte for byte.

## Screenshot scenes

The page accepts `?shot=start|play|kitchen|end|escape&seed=N`. Each pose is
simulated by the same code the player runs, with a fixed seed and a fixed number
of ticks; nothing in the screenshots is composited or edited. `?shot=play`
advances a real run with a simple jump autopilot. `?shot=kitchen` stages the
kitchen hazards for a close-up. `?shot=end` shows a caught run and `?shot=escape`
shows a successful one.

## Design notes

The farmer is not a constant-speed wall: he alternates between a chase and a
short search, lunges when close, and loses the trail at cover. That gives the
player a decision — risk the open lane for corn, or spend a moment in cover to
reset the pursuit. The dash is the answer to a cornered turkey, but corn spent
on a dash is corn not banked for score, so every escape has a small trade-off.

## Hand-in

    MAKEFUN_OUTPUT_DIR=out node main.ts

The program copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored library. No install step, no API key, no network
call and no clock read: two runs write identical bytes.

MIT licensed, copyright (c) 2026 jepehhh.