// shots.js — deterministic staging for the four screenshots.
// ?shot=cover | start | action | finish places every car, animal and
// number exactly where the shot needs it, then freezes the scene so the
// screenshot is the same on every render. The live game never uses this.

import { pointAt } from './track.js';
import { makeDust } from './car.js';

function placeCarAt(car, s, lateral, speed) {
  const p = pointAt(s);
  const nx = Math.cos(p.angle + Math.PI / 2);
  const ny = Math.sin(p.angle + Math.PI / 2);
  car.x = p.x + nx * lateral;
  car.y = p.y + ny * lateral;
  car.angle = p.angle;
  car.s = s;
  car.speed = speed;
  car.drift = 0;
  car.spin = 0;
  car.progress = (car.lap || 0) + s;
}

// A burst of dust behind a car, as if it just drifted through.
function dustBehind(game, car, n) {
  for (let i = 0; i < n; i++) {
    const bx = car.x - Math.cos(car.angle) * (18 + i * 4);
    const by = car.y - Math.sin(car.angle) * (18 + i * 4);
    const d = makeDust(bx, by, -Math.cos(car.angle) * 20, -Math.sin(car.angle) * 20, true);
    d.life = 0.25 + i * 0.05;
    game.dust.push(d);
  }
}

// Herds mid-crossing at the given crossing index: animals on the dirt.
function herdCrossing(game, crossingIndex) {
  const herd = game.herds[crossingIndex];
  if (!herd) return;
  herd.animals.forEach((a, i) => {
    a.across = -0.6 + i * 0.45;
  });
}

function setRaceNumbers(game, time, lap, bestLap, lastLap) {
  game.race.state = 'racing';
  game.race.time = time;
  game.player.lap = lap;
  game.player.bestLap = bestLap;
  game.player.lastLap = lastLap;
  game.player.lapStart = time - lastLap;
  game.player.passedMid = true;
}

export function stageShot(game, shot) {
  game.frozen = true;
  game.dust.length = 0;
  const cars = game.cars;
  if (shot === 'start') {
    // The grid, lights on 3, engines revving: 8 cars, two per row.
    game.race.state = 'countdown';
    game.race.countdown = 2.5;
    game.race.time = 0;
    cars.forEach((car) => {
      // Same grid slots as the live game: roster 0 (the player) is slot 7,
      // the back row, so the HUD reads P8/8 at the start.
      const slot = (car.roster + 7) % 8;
      const row = Math.floor(slot / 2);
      const side = slot % 2 === 0 ? -1 : 1;
      const s = 0.984 - row * 0.012 - (side > 0 ? 0.002 : 0);
      car.lap = 0;
      placeCarAt(car, s, side * 17, 0);
      car.progress = s - 1;
    });
    return;
  }
  if (shot === 'action') {
    // Hairpin drift: the player slides through the top-left hairpin
    // (s ~ 0.63) with a zebra herd crossing right in front of the pack.
    setRaceNumbers(game, 96.4, 1, 47.812, 49.204);
    const spots = [
      [0.63, -8, 178, 0.7],
      [0.642, 14, 168, 0],
      [0.618, 10, 172, 0],
      [0.655, -16, 160, 0],
      [0.605, -12, 166, 0],
      [0.668, 8, 158, 0],
      [0.592, 16, 170, 0],
      [0.68, -6, 152, 0],
    ];
    cars.forEach((car, i) => {
      const [s, lat, speed, drift] = spots[i];
      car.lap = 1;
      placeCarAt(car, s, lat, speed);
      car.drift = drift;
      car.progress = 1 + s;
    });
    // Rivals keep the player mid-pack: nudge two rivals just ahead.
    cars[1].progress = 1 + 0.648;
    cars[2].progress = 1 + 0.636;
    herdCrossing(game, 1);
    dustBehind(game, game.player, 8);
    dustBehind(game, cars[3], 5);
    return;
  }
  if (shot === 'finish') {
    // The jeep crosses the line first; the results table is up.
    game.race.state = 'finished';
    game.race.time = 152.438;
    const spots = [
      [0.012, -8, 120],
      [0.995, 12, 90],
      [0.988, -14, 84],
      [0.98, 10, 80],
      [0.972, -10, 76],
      [0.965, 14, 72],
      [0.958, -12, 70],
      [0.95, 8, 66],
    ];
    cars.forEach((car, i) => {
      const [s, lat, speed] = spots[i];
      car.lap = i === 0 ? 3 : 2; // the player has finished; rivals have not
      placeCarAt(car, s, lat, speed);
      car.progress = car.lap + s;
      car.finished = i < 3;
      car.finishTime = 150.2 + i * 2.4;
      car.bestLap = 46.9 + i * 0.8;
      car.lastLap = 48.1 + i * 0.7;
    });
    game.player.lap = 3;
    game.player.finished = true;
    game.player.finishTime = 150.2;
    game.player.bestLap = 46.9;
    game.player.lastLap = 48.1;
    game.player.lapStart = 102.1;
    game.race.results = [cars[0], cars[1], cars[2]];
    game.race.winner = cars[0];
    dustBehind(game, game.player, 6);
    return;
  }
  // cover (default): mid-race, lap 2, on the bottom straight charging
  // at the finish line, two rivals just ahead, the pack tight behind.
  setRaceNumbers(game, 84.5, 1, 47.812, 48.903);
  const spots = [
    [0.955, -10, 198, 0.15],
    [0.968, 12, 202, 0],
    [0.961, -14, 196, 0],
    [0.948, 14, 190, 0],
    [0.941, -12, 192, 0],
    [0.934, 10, 186, 0],
    [0.927, -14, 188, 0],
    [0.92, 12, 182, 0],
  ];
  cars.forEach((car, i) => {
    const [s, lat, speed, drift] = spots[i];
    car.lap = 1;
    placeCarAt(car, s, lat, speed);
    car.drift = drift;
    car.progress = 1 + s;
  });
  herdCrossing(game, 2);
  dustBehind(game, game.player, 7);
  dustBehind(game, cars[1], 5);
}

// The shot name from the page URL (?shot=cover), or null for live play.
export function shotFromUrl() {
  try {
    const q = new URLSearchParams(window.location.search).get('shot');
    if (q === 'cover' || q === 'start' || q === 'action' || q === 'finish') return q;
  } catch {
    /* no query: live play */
  }
  return null;
}

export const SHOT_NAMES = ['cover', 'start', 'action', 'finish'];
