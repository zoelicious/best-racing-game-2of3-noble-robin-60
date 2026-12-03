// hud.js — every pixel of interface in Safari Savanna GP.
// One design system: dark translucent panels, cream text, amber accents.
// Same layout on every screenshot: LAP top-left, SPEED top-center,
// POSITION top-right, BEST LAP bottom-left, minimap bottom-right, and the
// controls hint along the bottom centre. Nothing covers the road.

import { CENTERLINE, TRACK_HALF_WIDTH } from './track.js';
import { TOTAL_LAPS, displayLap, formatTime, positionOf, resultsLines } from './race.js';

export const HUD = {
  panel: 'rgba(20, 16, 8, 0.72)',
  edge: 'rgba(255, 255, 255, 0.22)',
  text: '#fff6dd',
  dim: '#d8c9a3',
  accent: '#ffb703',
  good: '#80ed99',
  warn: '#ff6b35',
};

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = HUD.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = HUD.edge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

// The full in-race HUD. player is the player's car state, cars all cars.
export function drawHud(ctx, race, cars, player) {
  const pos = positionOf(cars, player);
  const kmh = Math.round(Math.abs(player.speed) * 0.9); // px/s -> km/h feel

  // Top-left: LAP big, with race time and last lap inside the same panel.
  panel(ctx, 14, 12, 300, 64);
  label(ctx, 'LAP', 28, 34, 13, HUD.dim);
  label(ctx, `${displayLap(player)}/${TOTAL_LAPS}`, 28, 66, 30, HUD.text);
  label(ctx, formatTime(race.time), 168, 40, 20, HUD.text);
  label(ctx, `LAST ${formatTime(player.lastLap)}`, 168, 62, 13, HUD.dim);

  // Top-center: SPEED, biggest number on screen.
  panel(ctx, 540, 12, 200, 64);
  label(ctx, 'SPEED', 640, 34, 13, HUD.dim, 'center');
  label(ctx, `${kmh}`, 604, 66, 32, kmh > 180 ? HUD.good : HUD.text, 'right');
  label(ctx, 'km/h', 616, 66, 15, HUD.dim);

  // Top-right: POSITION.
  panel(ctx, 1116, 12, 150, 64);
  label(ctx, 'POSITION', 1130, 34, 13, HUD.dim);
  label(ctx, `${pos}`, 1152, 66, 30, pos <= 3 ? HUD.accent : HUD.text, 'right');
  label(ctx, `/ ${cars.length}`, 1160, 66, 15, HUD.dim);
  label(ctx, pos === 1 ? 'LEADER!' : pos <= 3 ? 'PODIUM!' : 'CHASE!', 1248, 34, 12, HUD.accent, 'right');

  // Bottom-left: BEST LAP + drift hint.
  panel(ctx, 14, 636, 210, 70);
  label(ctx, 'BEST LAP', 28, 658, 13, HUD.dim);
  label(ctx, formatTime(player.bestLap), 28, 688, 24, HUD.text);
  label(ctx, player.drift > 0.3 || player.drift < -0.3 ? 'DRIFT!' : 'GRIP', 208, 688, 14, HUD.accent, 'right');

  // Bottom-centre: controls, always visible so the game is playable in 5s.
  ctx.fillStyle = 'rgba(20,16,8,0.6)';
  ctx.beginPath();
  ctx.roundRect(430, 668, 420, 30, 8);
  ctx.fill();
  label(ctx, '↑ GAS    ↓ BRAKE    ← → STEER    SPACE DRIFT    R RESET', 640, 688, 13, HUD.text, 'center');

  drawMinimap(ctx, cars, player);
}

// Minimap bottom-right: the whole track outline with a dot per car.
export function drawMinimap(ctx, cars, player) {
  const x0 = 1064;
  const y0 = 586;
  const w = 202;
  const h = 120;
  panel(ctx, x0, y0, w, h);
  label(ctx, 'SAVANNA GP', x0 + 10, y0 + 16, 11, HUD.dim);
  const sx = w / 1280;
  const sy = h / 720;
  const s = Math.min(sx, sy) * 0.94;
  const ox = x0 + (w - 1280 * s) / 2;
  const oy = y0 + 14 + (h - 14 - 720 * s) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 4, y0 + 18, w - 8, h - 22);
  ctx.clip();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  CENTERLINE.points.forEach((p, i) => {
    const px = ox + p.x * s;
    const py = oy + p.y * s;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  for (const c of cars) {
    const isP = c === player;
    ctx.fillStyle = isP ? '#ffffff' : c.color;
    ctx.beginPath();
    ctx.arc(ox + c.x * s, oy + c.y * s, isP ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (isP) {
      ctx.strokeStyle = '#2f9e44';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The 3-2-1-GO start lights, centred over the track.
export function drawCountdown(ctx, race, light) {
  const cx = 640;
  const cy = 300;
  ctx.fillStyle = 'rgba(20,16,8,0.72)';
  ctx.beginPath();
  ctx.roundRect(cx - 170, cy - 74, 340, 148, 14);
  ctx.fill();
  ctx.strokeStyle = HUD.edge;
  ctx.lineWidth = 1;
  ctx.stroke();
  label(ctx, 'SAFARI SAVANNA GP', cx, cy - 44, 16, HUD.dim, 'center');
  for (let i = 0; i < 3; i++) {
    const lx = cx - 66 + i * 66;
    const lit = light === 3 - i;
    ctx.fillStyle = lit ? '#ff3b30' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(lx, cy + 8, 26, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    label(ctx, `${3 - i}`, lx, cy + 15, 22, lit ? '#fff' : '#999', 'center');
  }
  label(ctx, light > 0 ? 'GET READY…' : 'GO!', cx, cy + 62, 18, light > 0 ? HUD.dim : HUD.good, 'center');
}

// The finish screen: results table over the track.
export function drawResults(ctx, race, cars, player) {
  ctx.fillStyle = 'rgba(20,16,8,0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  const lines = resultsLines(race, cars);
  const myLine = lines.find((l) => l.name === player.name);
  ctx.fillStyle = HUD.panel;
  ctx.beginPath();
  ctx.roundRect(340, 90, 600, 540, 14);
  ctx.fill();
  ctx.strokeStyle = HUD.edge;
  ctx.stroke();
  label(ctx, '— RACE COMPLETE —', 640, 140, 26, HUD.accent, 'center');
  label(ctx, `YOU FINISHED P${myLine.pos} OF ${cars.length} — SAFARI SAVANNA GP`, 640, 172, 16, HUD.text, 'center');
  label(ctx, `BEST LAP ${formatTime(player.bestLap)}`, 640, 198, 15, HUD.dim, 'center');
  let y = 244;
  label(ctx, 'POS   DRIVER', 400, y, 14, HUD.dim);
  label(ctx, 'TIME', 700, y, 14, HUD.dim);
  label(ctx, 'BEST LAP', 830, y, 14, HUD.dim);
  y += 10;
  ctx.strokeStyle = HUD.edge;
  ctx.beginPath();
  ctx.moveTo(380, y);
  ctx.lineTo(900, y);
  ctx.stroke();
  y += 28;
  for (const l of lines) {
    const mine = l.name === player.name;
    ctx.fillStyle = l.color;
    ctx.beginPath();
    ctx.arc(392, y - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, `${l.pos}`, 412, y, 18, mine ? HUD.accent : HUD.text);
    label(ctx, l.name + (mine ? '  (YOU)' : ''), 448, y, 18, mine ? HUD.accent : HUD.text);
    label(ctx, l.time, 700, y, 16, HUD.text);
    label(ctx, l.best, 830, y, 16, HUD.dim);
    y += 32;
  }
  label(ctx, 'Press R to race again', 640, 596, 14, HUD.dim, 'center');
}
