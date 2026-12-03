// opponents.js — the seven AI rivals of Safari Savanna GP.
// Each rival follows the racing line with its own lateral offset, bravery
// and top speed, brakes early for the hairpin, and rubber-bands gently so
// the field stays close for the whole race instead of spreading out.

import { pointAt, nearestOnTrack } from './track.js';

// Per-rival personality: how far off the racing line, how late they brake,
// how much they wobble, and their pace relative to the player's jeep.
export const AI_PERSONALITY = [
  { offset: -14, brake: 0.86, wobble: 0.10, pace: 0.985 },
  { offset: 12, brake: 0.92, wobble: 0.14, pace: 0.965 },
  { offset: -6, brake: 0.80, wobble: 0.08, pace: 0.975 },
  { offset: 16, brake: 0.95, wobble: 0.18, pace: 0.955 },
  { offset: -18, brake: 0.88, wobble: 0.12, pace: 0.97 },
  { offset: 8, brake: 0.83, wobble: 0.16, pace: 0.96 },
  { offset: 0, brake: 0.9, wobble: 0.09, pace: 0.98 },
];

// How sharply the track turns ahead of progress s (0 = straight, 1 = hairpin).
// Sampled from the centreline headings: the hairpin is the sharpest bit.
export function cornerAhead(s, lookAhead = 0.035) {
  const a0 = pointAt(s).angle;
  const a1 = pointAt(s + lookAhead).angle;
  let d = a1 - a0;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) / lookAhead / 9; // normalised, hairpin ≈ 1
}

// One AI step: returns the input physics.stepCar wants for this rival.
export function aiInput(car, spec, personality, playerProgress, time) {
  const myS = nearestOnTrack(car.x, car.y).s;
  // Aim at a point a little ahead on the racing line, offset to my lane.
  const look = 0.02 + Math.min(0.03, Math.abs(car.speed) / 9000);
  const wob = Math.sin(time * 0.9 + car.roster * 2.1) * personality.wobble * 14;
  const target = pointAt(myS + look);
  const nx = Math.cos(target.angle + Math.PI / 2);
  const ny = Math.sin(target.angle + Math.PI / 2);
  const tx = target.x + nx * (personality.offset + wob);
  const ty = target.y + ny * (personality.offset + wob);
  const desired = Math.atan2(ty - car.y, tx - car.x);
  let diff = desired - car.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const steer = Math.max(-1, Math.min(1, diff * 2.4));

  // Brake early for corners: the sharper the corner ahead, the sooner.
  const corner = cornerAhead(myS);
  const cornerSpeed = 235 - corner * 145 * personality.brake;
  // Rubber-band: a rival far behind the player gets a little extra pace,
  // one far ahead eases off, so the pack never strings out.
  const gap = playerProgress - car.progress;
  const band = Math.max(-14, Math.min(18, gap * 26));
  const cruise = spec.top * personality.pace + band;
  const wantSpeed = Math.min(cruise, cornerSpeed);
  const gas = car.speed < wantSpeed;
  const brake = car.speed > wantSpeed + 12;
  return { gas, brake, steer, hand: false };
}

// Overtake nudge: when a rival is right behind the player and faster,
// it picks the opposite lane for a few seconds instead of sitting in the
// player's dust. Returns a lane offset adjustment for this frame.
export function overtakeLane(car, player, time) {
  const dx = player.x - car.x;
  const dy = player.y - car.y;
  const behind = Math.hypot(dx, dy);
  if (behind > 70 || behind < 4) return 0;
  const toPlayer = Math.atan2(dy, dx);
  let rel = toPlayer - car.angle;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (Math.abs(rel) > 0.7) return 0; // player is not ahead of me
  // Swerve to whichever side is free, alternating by rival index.
  const side = car.roster % 2 === 0 ? 1 : -1;
  return side * 26 * Math.max(0, 1 - behind / 70);
}
