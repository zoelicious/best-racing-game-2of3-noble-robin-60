// animals.js — the moving hazards of Safari Savanna GP.
// Zebra herds and one slow elephant cross the dirt road on a cycle: they
// wander in from the grass, trot across, and wander off. Hit one and your
// jeep spins. They are the reason the straights are never just straights.

import { pointAt, CROSSINGS, TRACK_HALF_WIDTH } from './track.js';

// One crossing animal: which crossing, where across the road, how fast.
export function makeAnimal(crossingIndex, slot, kind) {
  return {
    crossing: crossingIndex,
    slot, // stagger inside the herd
    kind, // 'zebra' | 'elephant'
    across: -1.4, // -1.4 (in the grass) .. +1.4 (out the other side)
    speed: kind === 'elephant' ? 0.055 : 0.22 + slot * 0.02,
    phase: Math.random(),
  };
}

export function makeHerds() {
  const herds = [];
  CROSSINGS.forEach((c, ci) => {
    const count = c.label === 'elephant' ? 1 : 4;
    const animals = [];
    for (let i = 0; i < count; i++) animals.push(makeAnimal(ci, i, c.label));
    herds.push({ crossing: c, animals, cycle: 26 + ci * 9, offset: ci * 7 });
  });
  return herds;
}

// Advance the herds. t is race seconds since GO. Each herd crosses once
// per cycle, in the middle third of its cycle, then waits in the grass.
export function stepHerds(herds, t, dt) {
  for (const herd of herds) {
    const phase = ((t + herd.offset) % herd.cycle) / herd.cycle; // 0..1
    const active = phase > 0.3 && phase < 0.68;
    for (const a of herd.animals) {
      if (active) {
        a.across += a.speed * dt * (a.kind === 'zebra' ? 1 + 0.3 * Math.sin(t * 3 + a.slot) : 1);
        if (a.across > 1.5) a.across = 1.5;
      } else if (phase <= 0.3) {
        a.across = -1.4 - a.slot * 0.12; // waiting in the grass
      } else {
        a.across = 1.5 + a.slot * 0.1; // gone out the far side
      }
    }
  }
}

// World position of an animal: across the road at its crossing point.
export function animalPos(animal, herd) {
  const c = pointAt(herd.crossing.s + animal.slot * 0.004);
  const nx = Math.cos(c.angle + Math.PI / 2);
  const ny = Math.sin(c.angle + Math.PI / 2);
  const d = animal.across * (TRACK_HALF_WIDTH + 26);
  return { x: c.x + nx * d, y: c.y + ny * d, angle: c.angle + Math.PI / 2 };
}

// Draw one animal top-down: zebra stripes or a big grey elephant.
export function drawAnimal(ctx, animal, herd) {
  const p = animalPos(animal, herd);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  if (animal.kind === 'elephant') {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(2, 3, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.ellipse(0, 0, 18, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a8699';
    ctx.beginPath();
    ctx.arc(16, -6, 5, 0, Math.PI * 2);
    ctx.arc(16, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b7686';
    ctx.fillRect(-16, -8, 5, 5);
    ctx.fillRect(-16, 3, 5, 5);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#212529';
    ctx.lineWidth = 1.6;
    for (const sx of [-7, -2, 3, 8]) {
      ctx.beginPath();
      ctx.moveTo(sx, -5);
      ctx.lineTo(sx + 2, 5);
      ctx.stroke();
    }
    ctx.fillStyle = '#212529';
    ctx.beginPath();
    ctx.arc(12, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Collision: is this car touching any animal currently on the road?
// Returns the animal hit, or null. Only animals near the dirt count.
export function animalHit(herds, car) {
  for (const herd of herds) {
    for (const a of herd.animals) {
      if (a.across < -1 || a.across > 1) continue;
      const p = animalPos(a, herd);
      const d = Math.hypot(p.x - car.x, p.y - car.y);
      const r = a.kind === 'elephant' ? 24 : 15;
      if (d < r) return { animal: a, herd };
    }
  }
  return null;
}

// A small warning sign painted on the dirt just before a crossing so the
// hazard reads before the animals arrive.
export function crossingWarning(ctx, herd) {
  const c = pointAt(herd.crossing.s - 0.02);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.angle);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(11, 9);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#212529';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 3);
  ctx.restore();
}
