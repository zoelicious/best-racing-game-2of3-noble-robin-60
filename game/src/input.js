// input.js — keyboard controls for Safari Savanna GP.
// Arrows (and WASD as an alias), Space for a handbrake drift, R to reset
// the race, M to mute. The state object is read once per physics step,
// so holding a key is smooth and tapping is precise.

export function makeInput() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    hand: false,
    reset: false,
    mute: false,
    anyKey: false,
  };
}

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'hand',
};

export function attachInput(input, onFirstKey) {
  let fired = false;
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    const field = KEYMAP[e.code];
    if (field) input[field] = true;
    if (e.code === 'KeyR' && !e.repeat) input.reset = true;
    if (e.code === 'KeyM' && !e.repeat) input.mute = !input.mute;
    input.anyKey = true;
    if (!fired) {
      fired = true;
      if (onFirstKey) onFirstKey();
    }
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.hand = false;
  });
}

// The physics-shaped input for one step: gas, brake, steer, handbrake.
export function readDrivingInput(input) {
  return {
    gas: input.up,
    brake: input.down,
    steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
    hand: input.hand,
  };
}

// Touch fallback: on-screen pedals for players without a keyboard.
// Kept minimal — three zones (left / right / gas) drawn by the HUD layer
// only when a touch is detected. Buttons set the same input fields.
export function attachTouch(input, canvas) {
  if (!('ontouchstart' in window)) return;
  const zones = [
    { id: 'left', x: 0, w: 0.22 },
    { id: 'right', x: 0.22, w: 0.22 },
    { id: 'gas', x: 0.72, w: 0.28 },
  ];
  const setZone = (touches) => {
    input.left = input.right = input.up = false;
    for (const t of touches) {
      const fx = t.clientX / window.innerWidth;
      for (const z of zones) {
        if (fx >= z.x && fx < z.x + z.w) {
          if (z.id === 'left') input.left = true;
          if (z.id === 'right') input.right = true;
          if (z.id === 'gas') input.up = true;
        }
      }
    }
  };
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    setZone(e.touches);
    input.anyKey = true;
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    setZone(e.touches);
  }, { passive: false });
  canvas.addEventListener('touchend', (e) => {
    setZone(e.touches);
  });
}
