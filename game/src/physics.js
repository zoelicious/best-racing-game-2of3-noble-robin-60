// physics.js — arcade dirt physics for Safari Savanna GP.
// Gas, brake, steering that bites harder the earlier you brake, and a
// proper dirt drift: steer hard at speed and the tail steps out, kicking
// dust, bleeding speed unless you catch it. Grass is slow, trees stop you.

import { nearestOnTrack, TRACK_HALF_WIDTH, ACACIAS, pointAt } from './track.js';

// One physics step for a car. input: { gas, brake, steer (-1..1), hand }.
// Returns nothing; mutates the car in place. dt in seconds.
export function stepCar(car, spec, input, dt) {
  if (car.spin > 0) {
    // Spinning after an animal hit: no control, car rotates and scrubs speed.
    car.spin -= dt;
    car.angle += dt * 7.5;
    car.speed *= Math.max(0, 1 - 2.4 * dt);
    car.x += Math.cos(car.angle) * car.speed * dt;
    car.y += Math.sin(car.angle) * car.speed * dt;
    return;
  }
  const near = nearestOnTrack(car.x, car.y);
  const onDirt = near.dist <= TRACK_HALF_WIDTH + 6;
  car.offTrack = !onDirt;
  const grip = onDirt ? 1 : 0.42; // grass: sluggish steering, heavy drag

  // --- longitudinal: gas pulls toward top speed, brake/reverse, drag.
  const top = spec.top * (onDirt ? 1 : 0.55);
  if (input.gas) car.speed += 165 * dt * (car.speed < 0 ? 2.2 : 1);
  if (input.brake) {
    if (car.speed > 8) car.speed -= 300 * dt; // hard brake: the fast way round
    else car.speed -= 60 * dt; // reverse, capped below
  }
  if (!input.gas && !input.brake) car.speed -= car.speed * 0.55 * dt;
  car.speed -= car.speed * (onDirt ? 0.06 : 0.5) * dt; // rolling + grass drag
  if (car.speed > top) car.speed = Math.max(top, car.speed - 220 * dt);
  if (car.speed < -70) car.speed = -70;

  // --- lateral: steering angle grows with speed, then saturates.
  const speedFactor = Math.min(1, Math.abs(car.speed) / 120);
  const steerAuthority = (1.9 + 1.1 * (1 - speedFactor)) * grip;
  const steer = input.steer * steerAuthority * (car.speed >= 0 ? 1 : -1);
  const turning = Math.abs(steer) > 0.05 && Math.abs(car.speed) > 12;
  car.angle += steer * Math.min(1, Math.abs(car.speed) / 90) * dt * (turning ? 1 : 0.4);

  // --- drift: hard steering at speed on dirt steps the tail out.
  const wantDrift = turning && Math.abs(car.speed) > 130 && Math.abs(input.steer) > 0.75;
  const targetDrift = wantDrift ? input.steer * 0.85 : 0;
  car.drift += (targetDrift - car.drift) * Math.min(1, (wantDrift ? 6 : 3.2) * dt);
  if (Math.abs(car.drift) > 0.25) car.speed -= Math.abs(car.drift) * 26 * dt; // drift scrubs speed
  if (input.hand && Math.abs(car.speed) > 60) {
    car.drift += input.steer * 2.4 * dt;
    car.speed -= 60 * dt;
  }
  car.drift = Math.max(-1, Math.min(1, car.drift));

  // --- integrate: heading + a sideways slide while drifting.
  const slide = car.drift * 0.35;
  const mx = Math.cos(car.angle) - Math.sin(car.angle) * slide;
  const my = Math.sin(car.angle) + Math.cos(car.angle) * slide;
  car.x += mx * car.speed * dt;
  car.y += my * car.speed * dt;

  // --- trees: a solid acacia stops the car and bounces it back.
  for (const t of ACACIAS) {
    const dx = car.x - t.x;
    const dy = car.y - t.y;
    const d = Math.hypot(dx, dy);
    const minD = t.r + 12;
    if (d < minD && d > 0.01) {
      car.x = t.x + (dx / d) * minD;
      car.y = t.y + (dy / d) * minD;
      car.speed *= 0.35;
      car.spin = Math.max(car.spin, 0.12);
    }
  }

  // --- stay inside the world.
  car.x = Math.max(14, Math.min(1266, car.x));
  car.y = Math.max(14, Math.min(706, car.y));

  // --- track progress from the nearest centreline sample.
  const n2 = nearestOnTrack(car.x, car.y);
  car.s = n2.s;
  car.progress = (car.lap - 1) + n2.s;
}

// Gentle bumper-to-bumper nudge so cars never overlap: push the slower one.
export function separateCars(cars) {
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < 30 && d > 0.01) {
        const push = (30 - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        const avg = (a.speed + b.speed) / 2;
        a.speed = avg;
        b.speed = avg;
      }
    }
  }
}

// Place a car on the grid: slot 0 at the front, two cars per row,
// staggered left/right of the centreline at the start line.
export function placeOnGrid(car, slot) {
  const row = Math.floor(slot / 2);
  const side = slot % 2 === 0 ? -1 : 1;
  const behind = 0.985 - row * 0.012 - (side > 0 ? 0.002 : 0); // right-side cars sit a nose behind, breaking ties
  const p = pointAt(behind);
  const nx = Math.cos(p.angle + Math.PI / 2);
  const ny = Math.sin(p.angle + Math.PI / 2);
  car.x = p.x + nx * side * 17;
  car.y = p.y + ny * side * 17;
  car.angle = p.angle;
  car.s = behind;
  car.lateral = side * 17;
  car.speed = 0;
  car.progress = behind - 1; // counts as lap 1, not yet across the line
}
