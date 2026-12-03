// track.js — Safari Savanna GP: the dirt circuit itself.
// A closed savanna loop: bottom start straight, a fast right sweeper,
// S-curves up the left, a tight hairpin, and a kinked top straight.
// The whole loop fits on one screen so its shape reads in one screenshot.

export const TRACK_HALF_WIDTH = 36;
export const WORLD_W = 1280;
export const WORLD_H = 720;

// Control points of the centreline, in screen/world coordinates (y down).
// Driven in listed order; the start/finish straight is along the bottom.
export const TRACK_POINTS = [
  { x: 640, y: 606 },
  { x: 830, y: 606 },
  { x: 990, y: 576 },
  { x: 1108, y: 492 },
  { x: 1128, y: 372 },
  { x: 1052, y: 268 },
  { x: 920, y: 238 },
  { x: 838, y: 296 },
  { x: 788, y: 214 },
  { x: 668, y: 152 },
  { x: 498, y: 146 },
  { x: 356, y: 178 },
  { x: 238, y: 252 },
  { x: 176, y: 366 },
  { x: 206, y: 478 },
  { x: 312, y: 540 },
  { x: 452, y: 566 },
  { x: 548, y: 592 },
];

// One Catmull-Rom segment between p1 and p2, guided by p0 and p3.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const x =
    0.5 *
    (2 * p1.x +
      (-p0.x + p2.x) * t +
      (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
      (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
  const y =
    0.5 *
    (2 * p1.y +
      (-p0.y + p2.y) * t +
      (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
      (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
  return { x, y };
}

// Sample the closed loop into evenly spaced points with headings.
export function sampleCenterline(samplesPerSegment = 40) {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < samplesPerSegment; k++) {
      raw.push(catmullRom(p0, p1, p2, p3, k / samplesPerSegment));
    }
  }
  // Resample to even arc-length spacing so progress maps to distance.
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1];
    const b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[raw.length];
  const out = [];
  let j = 0;
  for (let i = 0; i < raw.length; i++) {
    const target = (i / raw.length) * total;
    while (j < raw.length - 1 && cum[j + 1] < target) j++;
    const a = raw[j];
    const b = raw[(j + 1) % raw.length];
    const segLen = cum[j + 1] - cum[j] || 1;
    const f = (target - cum[j]) / segLen;
    const x = a.x + (b.x - a.x) * f;
    const y = a.y + (b.y - a.y) * f;
    const nx = raw[(j + 2) % raw.length];
    const px = raw[(j - 1 + raw.length) % raw.length];
    out.push({ x, y, angle: Math.atan2(nx.y - px.y, nx.x - px.x) });
  }
  return { points: out, length: total };
}

export const CENTERLINE = sampleCenterline(40);

// Centreline point + heading at progress s in [0, 1).
export function pointAt(s) {
  const pts = CENTERLINE.points;
  const n = pts.length;
  const f = ((s % 1) + 1) % 1;
  const idx = f * n;
  const i = Math.floor(idx) % n;
  const frac = idx - Math.floor(idx);
  const a = pts[i];
  const b = pts[(i + 1) % n];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    angle: a.angle + (b.angle - a.angle) * frac,
  };
}

// Nearest centreline sample to (x, y): distance, progress, and the sample.
export function nearestOnTrack(x, y) {
  const pts = CENTERLINE.points;
  let best = 0;
  let bestD2 = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  return { dist: Math.sqrt(bestD2), s: best / pts.length, point: pts[best] };
}

export function isOffTrack(x, y) {
  return nearestOnTrack(x, y).dist > TRACK_HALF_WIDTH + 6;
}

// Deterministic pseudo-random helper so the scenery never changes between runs.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Acacia trees scattered on the grass, never on the dirt road.
// Kept as data (not drawn here) so render.js and physics.js share one truth.
export function placeAcacias() {
  const rng = mulberry32(20261203);
  const trees = [];
  let guard = 0;
  while (trees.length < 46 && guard++ < 900) {
    const x = 60 + rng() * (WORLD_W - 120);
    const y = 60 + rng() * (WORLD_H - 120);
    if (nearestOnTrack(x, y).dist < TRACK_HALF_WIDTH + 42) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 52)) continue;
    trees.push({ x, y, r: 13 + rng() * 9, lean: rng() * Math.PI * 2 });
  }
  return trees;
}

export const ACACIAS = placeAcacias();

// Where animals cross the road: progress along the track + how wide the herd is.
export const CROSSINGS = [
  { s: 0.21, label: 'zebra', width: 150 },
  { s: 0.58, label: 'elephant', width: 120 },
  { s: 0.83, label: 'zebra', width: 130 },
];
