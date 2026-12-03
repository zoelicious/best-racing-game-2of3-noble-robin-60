// main.js — Safari Savanna GP: bootstrap and game loop.
// Builds the grid, runs the countdown, steps physics + AI + animals,
// and paints the world and the HUD every frame. Fixed 120 Hz steps keep
// the race identical on fast and slow machines.

import { CAR_ROSTER, makeCarState, makeDust } from './car.js';
import { stepCar, separateCars, placeOnGrid } from './physics.js';
import { aiInput, AI_PERSONALITY, overtakeLane } from './opponents.js';
import { makeHerds, stepHerds, animalHit } from './animals.js';
import { makeRace, stepRace, countdownLight } from './race.js';
import { drawHud, drawCountdown, drawResults } from './hud.js';
import { drawWorld, drawTitle } from './render.js';
import { makeInput, attachInput, attachTouch, readDrivingInput } from './input.js';
import { makeAudio, ensureAudio, updateEngine, countdownBeep, thud, fanfare, setMuted } from './audio.js';
import { stageShot, shotFromUrl } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function buildGrid() {
  const cars = CAR_ROSTER.map((spec, i) => {
    const car = makeCarState(i, 0, 0);
    car.name = spec.name;
    car.color = spec.color;
    car.lap = 0;
    car.passedMid = false;
    // The player (roster 0, the green jeep) starts at the back of the
    // grid (slot 7): a chase through the pack, not a gift pole position.
    placeOnGrid(car, (i + 7) % 8);
    return car;
  });
  return { cars, player: cars[0] };
}

function newGame() {
  const { cars, player } = buildGrid();
  return {
    cars,
    player,
    race: makeRace(),
    herds: makeHerds(),
    dust: [],
    input: makeInput(),
    audio: makeAudio(),
    time: 0,
    frozen: false,
    started: false,
    lastLight: 3,
    fanfared: false,
  };
}

let game = newGame();
const shot = shotFromUrl();
if (shot) {
  game.started = true;
  stageShot(game, shot);
}

attachInput(game.input, () => {
  ensureAudio(game.audio);
  game.started = true;
});
attachTouch(game.input, canvas);

function resetRace() {
  // Keep the same input/audio objects (and their listeners) across resets.
  const keepInput = game.input;
  const keepAudio = game.audio;
  const keepShot = shot;
  game = newGame();
  game.input = keepInput;
  game.audio = keepAudio;
  game.input.reset = false;
  game.started = true;
  if (keepShot) stageShot(game, keepShot);
}

// One fixed step (dt = 1/120): physics, AI, animals, race clock, dust.
function step(dt) {
  const g = game;
  if (g.frozen) return;
  if (!g.started) return;
  if (g.input.reset) {
    g.input.reset = false;
    resetRace();
    return;
  }
  if (g.input.mute !== g.audio.muted) setMuted(g.audio, g.input.mute);
  const light = countdownLight(g.race);
  if (light !== g.lastLight) {
    g.lastLight = light;
    if (g.race.state === 'countdown') countdownBeep(g.audio, light);
  }
  stepRace(g.race, g.cars, dt);
  if (g.race.state === 'racing') g.time += dt;
  const racing = g.race.state === 'racing';
  stepHerds(g.herds, g.time, dt);
  for (const car of g.cars) {
    const spec = CAR_ROSTER[car.roster];
    let input;
    if (car === g.player) {
      input = racing ? readDrivingInput(g.input) : { gas: false, brake: false, steer: 0, hand: false };
    } else {
      const personality = AI_PERSONALITY[car.roster - 1] || AI_PERSONALITY[0];
      input = racing ? aiInput(car, spec, personality, g.player.progress, g.time) : { gas: false, brake: false, steer: 0, hand: false };
      if (racing) {
        // Overtake swerve: briefly aim for the far lane when tailing the player.
        const lane = overtakeLane(car, g.player, g.time);
        if (lane !== 0) input.steer += lane > 0 ? 0.25 : -0.25;
      }
    }
    stepCar(car, spec, input, dt);
    // Dust: hard acceleration, drifting, or off-track rooster tails.
    const kicking = Math.abs(car.drift) > 0.3 || car.offTrack || (input.gas && Math.abs(car.speed) > 120);
    if (kicking && racing && Math.random() < 0.6) {
      const bx = car.x - Math.cos(car.angle) * 16;
      const by = car.y - Math.sin(car.angle) * 16;
      g.dust.push(makeDust(bx, by, -Math.cos(car.angle) * 30, -Math.sin(car.angle) * 30, car.offTrack));
    }
    // Animal collision: spin out, lose speed, thud.
    if (racing && car.spin <= 0) {
      const hit = animalHit(g.herds, car);
      if (hit) {
        car.spin = 0.9;
        car.speed *= 0.25;
        if (car === g.player) thud(g.audio);
      }
    }
  }
  separateCars(g.cars);
  // Age dust.
  for (let i = g.dust.length - 1; i >= 0; i--) {
    const d = g.dust[i];
    d.life += dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.life >= d.max) g.dust.splice(i, 1);
  }
  if (g.dust.length > 220) g.dust.splice(0, g.dust.length - 220);
  updateEngine(g.audio, g.player.speed, Math.abs(g.player.drift) > 0.3);
  if (g.race.state === 'finished' && !g.fanfared) {
    g.fanfared = true;
    fanfare(g.audio);
  }
}

// Render one frame: world, then HUD, then countdown / results on top.
function render() {
  ctx.clearRect(0, 0, 1280, 720);
  drawWorld(ctx, game);
  if (!game.started && !shot) {
    drawTitle(ctx);
    return;
  }
  drawHud(ctx, game.race, game.cars, game.player);
  if (game.race.state === 'countdown') {
    drawCountdown(ctx, game.race, countdownLight(game.race));
  }
  if (game.race.state === 'finished') {
    drawResults(ctx, game.race, game.cars, game.player);
  }
}

// Fixed-step loop: accumulate real time, step at 120 Hz, render once.
let last = performance.now();
let acc = 0;
function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  const dt = 1 / 120;
  let n = 0;
  while (acc >= dt && n < 24) {
    step(dt);
    acc -= dt;
    n++;
  }
  if (n === 24) acc = 0;
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
