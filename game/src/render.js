// render.js — paints the savanna: sunset grass, the dirt loop, acacia
// trees, the checkered start line, animals, cars and dust. Top-down, so
// the whole track shape reads in a single screenshot.

import { CENTERLINE, TRACK_HALF_WIDTH, ACACIAS, pointAt } from './track.js';
import { drawCar, speedLines } from './car.js';
import { drawAnimal, crossingWarning } from './animals.js';
import { CAR_ROSTER } from './car.js';

// Warm sunset palette: dry grass, orange dust, long soft shadows.
const GRASS_A = '#c9a227';
const GRASS_B = '#b98d1e';
const DIRT_A = '#a4713a';
const DIRT_B = '#8f5f2f';
const DIRT_EDGE = '#6e4a22';

// Pre-rendered static layer (grass + track + trees' ground shadows) is
// cached on an offscreen canvas so each frame only draws moving things.
let staticLayer = null;

function buildStaticLayer() {
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 720;
  const g = c.getContext('2d');
  // Sunset grass: vertical gradient, warm at the horizon (top).
  const sky = g.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#d9a441');
  sky.addColorStop(0.55, '#c9a227');
  sky.addColorStop(1, '#b98d1e');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1280, 720);
  // Dry-grass speckle: hundreds of tiny darker tufts, seeded for stability.
  let seed = 987654321;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * 1280;
    const y = rnd() * 720;
    g.fillStyle = rnd() > 0.5 ? 'rgba(120,90,20,0.20)' : 'rgba(255,220,130,0.14)';
    g.fillRect(x, y, 2 + rnd() * 3, 1.5);
  }
  // The dirt loop: wide dark edge, then two dirt tones.
  traceTrack(g, TRACK_HALF_WIDTH + 7, DIRT_EDGE);
  traceTrack(g, TRACK_HALF_WIDTH, DIRT_A);
  traceTrack(g, TRACK_HALF_WIDTH - 10, DIRT_B);
  // Tyre-worn darker lines along the racing line.
  g.strokeStyle = 'rgba(90,60,25,0.35)';
  g.lineWidth = 3;
  for (const off of [-13, 13]) {
    g.beginPath();
    CENTERLINE.points.forEach((p, i) => {
      const nx = Math.cos(p.angle + Math.PI / 2);
      const ny = Math.sin(p.angle + Math.PI / 2);
      const px = p.x + nx * off;
      const py = p.y + ny * off;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    });
    g.closePath();
    g.stroke();
  }
  // Start/finish: checkered band across the road at s = 0.
  drawStartLine(g);
  // Acacia ground shadows.
  for (const t of ACACIAS) {
    g.fillStyle = 'rgba(60,40,10,0.25)';
    g.beginPath();
    g.ellipse(t.x + 8, t.y + 9, t.r + 6, (t.r + 6) * 0.45, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function traceTrack(g, halfWidth, style) {
  g.strokeStyle = style;
  g.lineWidth = halfWidth * 2;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.beginPath();
  CENTERLINE.points.forEach((p, i) => {
    if (i === 0) g.moveTo(p.x, p.y);
    else g.lineTo(p.x, p.y);
  });
  g.closePath();
  g.stroke();
}

function drawStartLine(g) {
  const p = pointAt(0);
  const nx = Math.cos(p.angle + Math.PI / 2);
  const ny = Math.sin(p.angle + Math.PI / 2);
  const ax = Math.cos(p.angle);
  const ay = Math.sin(p.angle);
  const rows = 2;
  const cols = 8;
  const cellW = (TRACK_HALF_WIDTH * 2) / cols;
  const cellH = 7;
  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const dark = (r + cIdx) % 2 === 0;
      g.fillStyle = dark ? '#1c1c1c' : '#f8f9fa';
      const cx = p.x + nx * (-TRACK_HALF_WIDTH + cIdx * cellW) + ax * (r * cellH - cellH);
      const cy = p.y + ny * (-TRACK_HALF_WIDTH + cIdx * cellW) + ay * (r * cellH - cellH);
      g.save();
      g.translate(cx, cy);
      g.rotate(p.angle);
      g.fillRect(0, 0, cellH + 0.5, cellW + 0.5);
      g.restore();
    }
  }
}

// One acacia: flat-top canopy, thin trunk, long sunset shadow.
function drawAcacia(g, t) {
  g.strokeStyle = '#5c3a1e';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(t.x, t.y + 6);
  g.lineTo(t.x + Math.cos(t.lean) * 6, t.y - t.r * 0.7);
  g.stroke();
  g.fillStyle = '#4d7c2a';
  g.beginPath();
  g.ellipse(t.x, t.y - t.r * 0.8, t.r + 7, (t.r + 7) * 0.42, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#5f9c34';
  g.beginPath();
  g.ellipse(t.x - 4, t.y - t.r * 0.95, t.r * 0.6, t.r * 0.28, -0.2, 0, Math.PI * 2);
  g.fill();
}

// Draw the whole frame: static layer, warnings, animals, dust, cars.
export function drawWorld(ctx, state) {
  if (!staticLayer) staticLayer = buildStaticLayer();
  ctx.drawImage(staticLayer, 0, 0);
  for (const herd of state.herds) crossingWarning(ctx, herd);
  for (const t of ACACIAS) drawAcacia(ctx, t);
  // Dust puffs, oldest first so fresh ones sit on top.
  for (const d of state.dust) {
    const a = Math.max(0, 1 - d.life / d.max);
    ctx.fillStyle = `rgba(214,178,110,${(a * 0.55).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r * (1 + d.life * 1.4), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const herd of state.herds) {
    for (const animal of herd.animals) drawAnimal(ctx, animal, herd);
  }
  // Cars furthest along the track first? No — draw rivals first, player last
  // so YOUR jeep is never hidden under another car.
  const sorted = [...state.cars].sort((a, b) => (a === state.player ? 1 : b === state.player ? -1 : 0));
  for (const car of sorted) {
    const spec = CAR_ROSTER[car.roster];
    speedLines(ctx, car.x, car.y, car.angle, car.speed);
    drawCar(ctx, spec, car.x, car.y, car.angle, car.drift, car === state.player);
  }
  // Sunset vignette: warm corners, focus in the middle.
  const vg = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  vg.addColorStop(0, 'rgba(255,150,50,0)');
  vg.addColorStop(1, 'rgba(180,80,10,0.20)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, 1280, 720);
}

// Title banner painted above the track before the countdown starts.
export function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(20,16,8,0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#ffb703';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAFARI SAVANNA GP', 640, 300);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '22px sans-serif';
  ctx.fillText('Dodge the zebras. Brake early. Win the savanna.', 640, 348);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Press any key to start your engine', 640, 420);
}
