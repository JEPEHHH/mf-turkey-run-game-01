// Browser entry: input, fixed-step simulation, rendering, and screenshot mode.
// The canvas is fixed at 960x600 in game coordinates and scaled by CSS.
import { VIEW, STEP } from './config.js';
import { createWorld, resetWorld, step, describeWorld, EVENT_CORN, EVENT_HURT, EVENT_JUMP, EVENT_DASH, EVENT_OVER, EVENT_STAGE, PLAYING, WON, LOST } from './world.js';
import { TITLE, PLAY, PAUSED, END, drawScene, drawTitle, drawEnd } from './render.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const live = document.getElementById('live');

const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') || 20261127) || 20261127;
const shot = query.get('shot') || '';
const shotFrozen = shot !== '';
const world = createWorld(seed);

let mode = TITLE;
let accumulator = 0;
let lastTime = 0;
let lastLive = '';
let jumpQueued = false;
let dashQueued = false;
const held = new Set();
function announce(message) {
  if (message !== lastLive) { live.textContent = message; lastLive = message; }
}

function react(flags) {
  if (flags & EVENT_JUMP) sfx.hop();
  if (flags & EVENT_CORN) sfx.corn();
  if (flags & EVENT_DASH) sfx.dash();
  if (flags & EVENT_HURT) sfx.hurt();
  if (flags & EVENT_STAGE) sfx.escape();
  if (flags & EVENT_OVER) {
    if (world.outcome === WON) sfx.escape(); else sfx.caught();
    mode = END;
    announce(world.outcome === WON ? 'Escaped the feast' : 'Caught by the farmer');
  }
}

function intent() {
  const value = {
    left: held.has('ArrowLeft') || held.has('KeyA'),
    right: held.has('ArrowRight') || held.has('KeyD'),
    jump: jumpQueued,
    dash: dashQueued,
  };
  jumpQueued = false;
  dashQueued = false;
  return value;
}

function startRun() {
  resetWorld(world, seed);
  mode = PLAY;
  announce('Running through the farmyard');
}

addEventListener('keydown', (event) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
  if (event.repeat) return;
  held.add(event.code);
  if (event.code === 'KeyM') toggleMute();
  if (mode !== PLAY) { startRun(); return; }
  if (event.code === 'Space' || event.code === 'ArrowUp') jumpQueued = true;
  if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') dashQueued = true;
});
addEventListener('keyup', (event) => held.delete(event.code));
addEventListener('blur', () => held.clear());
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  if (mode !== PLAY) { startRun(); return; }
  const rect = canvas.getBoundingClientRect();
  if ((event.clientY - rect.top) / rect.height > 0.58) dashQueued = true;
  else jumpQueued = true;
});

function frame(now) {
  const elapsed = Math.min(0.1, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (mode === PLAY && !shotFrozen) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      react(step(world, intent(), STEP));
      accumulator -= STEP;
      if (mode !== PLAY) break;
    }
  }
  if (mode === TITLE) drawTitle(ctx, world);
  else if (mode === END) drawEnd(ctx, world);
  else drawScene(ctx, world);
  requestAnimationFrame(frame);
}

// Screenshot poses are simulated by this same game, with a fixed seed and tick
// count. Autopilot jumps whenever an obstacle is close and collects corn.
function prepareShot() {
  if (shot === 'start') { mode = TITLE; return; }
  if (shot === 'end') {
    world.outcome = LOST;
    world.turkey.lives = 0;
    world.turkey.corn = 9;
    world.turkey.dash = 11;
    world.score = 1460;
    world.distance = 6220;
    world.stage = 2;
    mode = END;
    return;
  }
  if (shot === 'escape') {
    world.outcome = WON;
    world.turkey.corn = 12;
    world.turkey.dash = 12;
    world.score = 3480;
    world.distance = 9000;
    world.stage = 2;
    mode = END;
    return;
  }
  if (shot === 'kitchen') {
    mode = PLAY;
    world.stage = 2;
    world.distance = 7500;
    world.items = [
      { kind: 'oven', x: 520, y: VIEW.ground - 108, w: 66, h: 108, active: true, phase: 0 },
      { kind: 'knife', x: 742, y: VIEW.ground - 150, w: 20, h: 58, active: true, phase: 0 },
      { kind: 'corn', x: 648, y: VIEW.ground - 152, w: 18, h: 22, active: true },
    ];
    world.turkey.corn = 7;
    world.turkey.dash = 7;
    // Mid-dash frame: the trail, the bar flash and an obstacle both on screen.
    world.turkey.dashLeft = 0.26;
    world.turkey.invuln = 0;
    world.score = 2140;
    world.farmer.x = 120;
    world.farmer.mode = 'chase';
    world.banner = 0;
    world.particles = [];
    for (let i = 0; i < 9; i += 1) {
      world.particles.push({ x: world.turkey.x - 8 - i * 9, y: VIEW.ground - 8 - (i % 3) * 6,
        vx: -40, vy: -16, life: 0.42, colour: '#ded4c0', size: 4, grav: 160, shape: 'dust' });
    }
    return;
  }
  if (shot === 'play') {
    mode = PLAY;
    for (let i = 0; i < 1500; i += 1) {
      const near = world.items.some((item) => item.kind !== 'corn' && item.x > 250 && item.x < 320);
      step(world, { jump: near && world.turkey.onGround, dash: false }, STEP);
      if (world.outcome) break;
      if (world.distance > 8050) break;
    }
    // Guarantee a hazard in frame so the shot always shows something to dodge.
    if (!world.items.some((item) => item.kind !== 'corn' && item.x > 140 && item.x < 900)) {
      world.items.push({ kind: 'fence', x: 760, y: VIEW.ground - 62, w: 22, h: 62, active: true });
    }
    return;
  }
}

prepareShot();
requestAnimationFrame(frame);
