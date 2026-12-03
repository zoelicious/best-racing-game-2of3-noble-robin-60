// race.js — laps, timing, positions and the start lights.
// 3 laps. A lap counts only when the car crosses the line after passing
// the far checkpoint, so cutting the loop can never fake a lap.

import { pointAt } from './track.js';

export const TOTAL_LAPS = 3;
export const COUNTDOWN_SECONDS = 3;

export function makeRace() {
  return {
    state: 'countdown', // countdown | racing | finished
    countdown: COUNTDOWN_SECONDS, // three one-second lights, then GO
    time: 0, // seconds since GO
    message: '',
    messageUntil: 0,
    results: [], // finish order: { name, color, time }
    winner: null,
  };
}

// Which countdown light is lit: 3, 2, 1, then 0 = GO (state flips to racing).
export function countdownLight(race) {
  if (race.state !== 'countdown') return 0;
  const left = race.countdown;
  if (left > 2) return 3;
  if (left > 1) return 2;
  return 1;
}

// Advance the race clock. Cars are stepped by the caller.
export function stepRace(race, cars, dt) {
  if (race.state === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) {
      race.state = 'racing';
      race.time = 0;
      for (const c of cars) {
        c.lapStart = 0;
        c.lap = 0;
      }
    }
    return;
  }
  if (race.state !== 'racing') return;
  race.time += dt;
  for (const car of cars) {
    if (car.finished) continue;
    const prevS = car.prevS ?? car.s;
    // The far checkpoint only counts when s sweeps up through 0.5.
    // (Cars start at s ~0.985, so a plain "s > 0.5" would arm instantly.)
    if (prevS < 0.5 && car.s >= 0.5) car.passedMid = true;
    const crossed = prevS > 0.9 && car.s < 0.1;
    if (crossed && car.passedMid) {
      car.passedMid = false;
      car.lap += 1;
      const lapTime = race.time - car.lapStart;
      car.lapStart = race.time;
      car.lastLap = lapTime;
      if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      if (car.lap >= TOTAL_LAPS) {
        car.finished = true;
        car.finishTime = race.time;
        race.results.push(car);
        if (race.results.length === 1) race.winner = car;
      }
    }
    car.prevS = car.s;
  }
  if (cars.every((c) => c.finished)) race.state = 'finished';
}

// A one-line race summary for the finish screen and the results table.
export function resultsLines(race, cars) {
  const order = [...cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
  return order.map((c, i) => ({
    pos: i + 1,
    name: c.name,
    color: c.color,
    time: c.finished ? formatTime(c.finishTime) : `LAP ${displayLap(c)}/3`,
    best: formatTime(c.bestLap),
  }));
}

// Live position of a car: 1 = first. Ranked by total progress.
export function positionOf(cars, car) {
  let pos = 1;
  for (const other of cars) {
    if (other === car) continue;
    if (other.progress > car.progress + 0.0005) pos++;
  }
  return pos;
}

// Lap number to show in the HUD: 1..3, capped once finished.
export function displayLap(car) {
  if (car.finished) return TOTAL_LAPS;
  return Math.min(TOTAL_LAPS, car.lap + 1);
}

// Format seconds as M:SS.mmm.
export function formatTime(t) {
  if (!t || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
}

// __PART2__
