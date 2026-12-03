// car.js — the cars of Safari Savanna GP.
// The player drives a green safari jeep; each rival has its own colour and
// silhouette so the field reads at a glance, even shrunk to a contact sheet.

// One entry per car on the grid: name, body colour, silhouette, top speed.
export const CAR_ROSTER = [
  { name: 'YOU', color: '#2f9e44', dark: '#1d6b2e', shape: 'jeep', top: 232 },
  { name: 'KITO', color: '#e8590c', dark: '#a83e05', shape: 'buggy', top: 228 },
  { name: 'ZAWADI', color: '#1971c2', dark: '#0f4c81', shape: 'pickup', top: 226 },
  { name: 'JABALI', color: '#f08c00', dark: '#a86200', shape: 'jeep', top: 224 },
  { name: 'NIA', color: '#e64980', dark: '#a52c58', shape: 'coupe', top: 230 },
  { name: 'TEMBO', color: '#f8f9fa', dark: '#868e96', shape: 'truck', top: 220 },
  { name: 'SIMBA', color: '#862e9c', dark: '#5a1e6b', shape: 'coupe', top: 227 },
  { name: 'RAFIKI', color: '#704214', dark: '#4a2c0d', shape: 'rover', top: 222 },
];

export function makeCarState(rosterIndex, s, lateral) {
  return {
    roster: rosterIndex,
    s,
    lateral,
    x: 0,
    y: 0,
    angle: 0,
    speed: 0, // px per second along heading
    drift: 0, // -1..1, how sideways the car is sliding
    lap: 1,
    progress: 0, // laps completed + s, for positions
    finished: false,
    finishTime: 0,
    lapStart: 0,
    lastLap: 0,
    bestLap: 0,
    spin: 0, // seconds of spin left after hitting an animal
    offTrack: false,
    dust: 0,
  };
}

// Draw one car top-down, centred at (x, y), nose pointing along angle.
// Length ~34px, width ~18px: big enough to read at contact-sheet size.
export function drawCar(ctx, spec, x, y, angle, drift, isPlayer) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + drift * 0.28);
  // Soft shadow so the car lifts off the dirt.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 19, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = spec.color;
  const dark = spec.dark;
  if (spec.shape === 'buggy') {
    // Open-wheel buggy: narrow body, exposed wheels, roll bar.
    ctx.fillStyle = body;
    roundRect(ctx, -15, -6, 30, 12, 4);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-2, -5, 8, 10);
    ctx.fillStyle = '#222';
    ctx.fillRect(-14, -10, 7, 4);
    ctx.fillRect(-14, 6, 7, 4);
    ctx.fillRect(8, -10, 7, 4);
    ctx.fillRect(8, 6, 7, 4);
  } else if (spec.shape === 'truck') {
    // Long truck: cab + flat bed with spare tyre.
    ctx.fillStyle = body;
    roundRect(ctx, -19, -8, 38, 16, 3);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(6, -7, 10, 14);
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(-10, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.shape === 'coupe') {
    // Low sleek coupe: tapered nose, big rear wing.
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(10, -8);
    ctx.lineTo(-12, -8);
    ctx.lineTo(-17, -5);
    ctx.lineTo(-17, 5);
    ctx.lineTo(-12, 8);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-18, -9, 4, 18);
    ctx.fillStyle = '#bfe8ff';
    ctx.fillRect(2, -6, 7, 12);
  } else if (spec.shape === 'rover') {
    // Six-wheel rover: long body, roof rack, chunky tyres.
    ctx.fillStyle = body;
    roundRect(ctx, -18, -8, 36, 16, 5);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-4, -6, 12, 12);
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.strokeRect(-14, -6, 8, 12);
    ctx.fillStyle = '#222';
    for (const wx of [-13, 0, 13]) {
      ctx.fillRect(wx, -11, 6, 4);
      ctx.fillRect(wx, 7, 6, 4);
    }
  } else if (spec.shape === 'pickup') {
    // Pickup: cab up front, open bed behind.
    ctx.fillStyle = body;
    roundRect(ctx, -17, -8, 34, 16, 3);
    ctx.fill();
    ctx.fillStyle = '#bfe8ff';
    ctx.fillRect(4, -6, 8, 12);
    ctx.fillStyle = dark;
    ctx.fillRect(-16, -7, 12, 14);
    ctx.fillStyle = '#5c3a1e';
    ctx.fillRect(-15, -5, 10, 10);
  } else {
    // Jeep (default, incl. the player's safari jeep): boxy body,
    // canvas roof, spare wheel on the back, roof rack.
    ctx.fillStyle = body;
    roundRect(ctx, -17, -8, 34, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#f1e6c8';
    roundRect(ctx, -6, -7, 13, 14, 3);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.fillRect(-17, -8, 5, 16);
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(-15, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(4, -7, 8, 14);
  }
  // Headlights: two bright dots at the nose.
  ctx.fillStyle = '#fff8c9';
  ctx.fillRect(15, -6, 2.5, 3);
  ctx.fillRect(15, 3, 2.5, 3);
  // Player marker: small white ring so YOUR jeep is findable instantly.
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 23, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A dust puff spawned behind a car: position, velocity, size, life.
export function makeDust(x, y, vx, vy, big) {
  return {
    x,
    y,
    vx: vx + (Math.random() - 0.5) * 24,
    vy: vy + (Math.random() - 0.5) * 24,
    r: big ? 7 + Math.random() * 6 : 4 + Math.random() * 4,
    life: 0,
    max: big ? 0.9 : 0.6,
  };
}

// Speed streaks drawn behind a fast car: short pale lines along its heading.
export function speedLines(ctx, x, y, angle, speed) {
  if (speed < 150) return;
  const n = Math.min(6, Math.floor((speed - 140) / 16));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(255,244,214,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const bx = -26 - i * 7 - Math.random() * 6;
    const by = (Math.random() - 0.5) * 30;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 12 - Math.random() * 10, by);
    ctx.stroke();
  }
  ctx.restore();
}
