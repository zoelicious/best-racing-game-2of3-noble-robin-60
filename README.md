# Safari Savanna GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A top-down dirt-track racing game across the African savanna at sunset.
Drive the green safari jeep through 3 laps against 7 rivals on a dirt
loop of S-curves and one tight hairpin. Zebra herds and a slow elephant
cross the road — hit one and you spin. Brake early, drift the dirt,
win the savanna.

## Play

Open `game/index.html` in desktop Chrome, or serve the `game/` folder
with any static server. No network needed; everything is local files.

- **Up / W** — gas
- **Down / S** — brake / reverse
- **Left / Right / A / D** — steer
- **Space** — handbrake drift
- **R** — restart the race
- **M** — mute

## What is in the game

- A recognisable dirt circuit: bottom start straight, fast right
  sweeper, S-curves, hairpin, kinked top straight — the whole loop
  visible in one screenshot, with a minimap in the corner.
- 8 cars with distinct silhouettes and colours; the field rubber-bands
  so the pack stays close for all 3 laps.
- Moving animal hazards: zebra herds and an elephant crossing the road
  on a cycle, with warning signs before each crossing.
- Dirt drift with dust, speed lines, off-track grass slowdown, acacia
  trees as solid obstacles.
- Full HUD on every screen: LAP x/3, SPEED km/h, POSITION x/8,
  BEST LAP, race time, minimap.
- Synthesized WebAudio: engine hum, wind, countdown beeps, finish fanfare.

## Layout

- `game/index.html` — the page
- `game/src/track.js` — the circuit (Catmull-Rom loop, checkpoints)
- `game/src/car.js` — car roster, silhouettes, dust
- `game/src/physics.js` — arcade dirt physics, drift, collisions
- `game/src/opponents.js` — AI rivals, braking, rubber-banding
- `game/src/animals.js` — zebra / elephant crossings
- `game/src/race.js` — laps, timing, positions, countdown
- `game/src/hud.js` — HUD, minimap, start lights, results
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/render.js` — savanna painting, acacias, start line
- `game/src/input.js` — keyboard + touch controls
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — bootstrap and fixed-step game loop
- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` with `buildDossier`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Entry

Competition: **best-racing-game-20261202-2000** — Make the Best Racing Game.
Built with the make.fun kit. License: MIT.
