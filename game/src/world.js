// The simulation: one pure step() advances the whole escape by a fixed tick.
// Input arrives as a small intent object; rendering reads state but never writes it.
import { VIEW, STEP, TURKEY, FARMER, STAGES, SCORE_PER_CORN, SCORE_PER_METRE, CORN_GOAL, MAX_DISTANCE } from './config.js';
import { makeRandom, between } from './rng.js';

export const EVENT_NONE = 0;
export const EVENT_CORN = 1;
export const EVENT_HURT = 2;
export const EVENT_JUMP = 4;
export const EVENT_DASH = 8;
export const EVENT_OVER = 16;
export const EVENT_STAGE = 32;

export const PLAYING = 'play';
export const WON = 'escaped';
export const LOST = 'caught';

function groundFor(distance) {
  let edge = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    edge += STAGES[i].length;
    if (distance < edge) return i;
  }
  return STAGES.length - 1;
}

function newTurkey() {
  return {
    x: TURKEY.x, y: VIEW.ground - TURKEY.height, width: TURKEY.width,
    height: TURKEY.height, vy: 0, onGround: true, lives: TURKEY.lives,
    corn: 0, dash: 0, dashLeft: 0, invuln: 0, squash: 0,
  };
}

function newFarmer() {
  return {
    x: -130, y: VIEW.ground - FARMER.height, width: FARMER.width,
    height: FARMER.height, mode: 'chase', timer: 0, lunge: 0, net: 0,
  };
}

export function createWorld(seed = 20261127) {
  const world = {
    random: makeRandom(seed), time: 0, distance: 0, score: 0,
    turkey: newTurkey(), farmer: newFarmer(),
    items: [], particles: [], stage: 0, outcome: null, flash: 0,
    nextItemAt: 420, banner: 0, hidesUsed: 0,
  };
  return world;
}

export function resetWorld(world, seed = 20261127) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

// Obstacles arrive in patterns keyed to the stage: fences to jump in the yard,
// oven blasts and swinging knives in the kitchen. Corn is the reward for risk.
function spawnWave(world) {
  const rng = world.random;
  const stage = world.stage;
  const at = world.distance + VIEW.width + 90;
  if (stage === 0) {
    if (rng() < 0.55) {
      world.items.push({ kind: 'fence', x: at, y: VIEW.ground - 62, w: 22, h: 62, active: true });
    } else {
      world.items.push({ kind: 'hay', x: at, y: VIEW.ground - 46, w: 74, h: 46, active: true });
    }
  } else if (stage === 1) {
    world.items.push({ kind: rng() < 0.5 ? 'knife' : 'fence',
      x: at, y: VIEW.ground - between(rng, 70, 160), w: 20, h: 58, active: true,
      phase: rng() * 6.283 });
  } else {
    const roll = rng();
    if (roll < 0.4) {
      world.items.push({ kind: 'oven', x: at + 120, y: VIEW.ground - 108,
        w: 66, h: 108, active: true, phase: rng() * 6.283 });
    } else if (roll < 0.8) {
      world.items.push({ kind: 'knife', x: at, y: VIEW.ground - between(rng, 90, 190),
        w: 20, h: 58, active: true, phase: rng() * 6.283 });
    } else {
      world.items.push({ kind: 'shelf', x: at, y: VIEW.ground - 58, w: 80, h: 58, active: true });
    }
  }
  const cobs = 2 + Math.floor(rng() * 3);
  for (let i = 0; i < cobs; i += 1) {
    const arc = TURKEY.jump * TURKEY.jump / TURKEY.gravity;
    const t = (i + 1) / (cobs + 1);
    world.items.push({ kind: 'corn', x: at + 30 + i * 38,
      y: VIEW.ground - 44 - Math.sin(t * Math.PI) * arc * 0.7,
      w: 18, h: 22, active: true });
  }
  world.nextItemAt = world.distance + between(rng, 540, 760) - stage * 55;
}

// Obstacles and the camera share world coordinates; the turkey stays near x=230.
function applyWorldMotion(world, dt) {
  world.distance += TURKEY.speed * dt;
  world.time += dt;
  world.stage = groundFor(world.distance);
  while (world.distance >= world.nextItemAt) spawnWave(world);
  for (const item of world.items) {
    if (!item.active) continue;
    item.x -= TURKEY.speed * dt;
    if (item.kind === 'knife') item.y = VIEW.ground - 130 + Math.sin(world.time * 2.4 + item.phase) * 62;
    if (item.x + item.w < -80) item.active = false;
  }
  world.items = world.items.filter((item) => item.active);
  for (const p of world.particles) {
    p.x -= TURKEY.speed * dt * 0.45;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.grav ?? 420) * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function burst(world, x, y, colour, count, opts = {}) {
  const spread = opts.spread ?? 220;
  const up = opts.up ?? 180;
  const size = opts.size ?? 4;
  const life = opts.life ?? 0.5;
  const grav = opts.grav ?? 420;
  for (let i = 0; i < count; i += 1) {
    world.particles.push({
      x, y, vx: (world.random() - 0.5) * spread, vy: -up * 0.4 - world.random() * up,
      life: life * (0.7 + world.random() * 0.6), colour, size: size * (0.6 + world.random()),
      grav, shape: opts.shape ?? 'dot',
    });
  }
}

function moveTurkey(world, intent, dt) {
  const t = world.turkey;
  t.invuln = Math.max(0, t.invuln - dt);
  t.squash = Math.max(0, t.squash - dt * 3);
  if (t.dashLeft > 0) {
    t.dashLeft = Math.max(0, t.dashLeft - dt);
  } else {
    const dir = (intent.right ? 1 : 0) - (intent.left ? 1 : 0);
    t.x += dir * TURKEY.speed * dt * 0.42;
  }
  t.x = Math.max(28, Math.min(VIEW.width - 120, t.x));
  if (intent.jump && t.onGround) {
    t.vy = -TURKEY.jump;
    t.onGround = false;
    t.squash = 1;
    return EVENT_JUMP;
  }
  if (intent.dash && t.dash >= TURKEY.dashCost && t.dashLeft <= 0) {
    t.dash -= TURKEY.dashCost;
    t.dashLeft = TURKEY.dashTime;
    t.invuln = Math.max(t.invuln, TURKEY.dashTime + 0.1);
    burst(world, t.x + t.width / 2, t.y + t.height / 2, '#fff1b8', 10);
    return EVENT_DASH;
  }
  return EVENT_NONE;
}

function gravityTurkey(world, dt) {
  const t = world.turkey;
  if (!t.onGround) {
    t.vy += TURKEY.gravity * dt;
    t.y += t.vy * dt;
    if (t.y >= VIEW.ground - t.height) {
      const fall = Math.min(1, Math.abs(t.vy) / TURKEY.jump);
      t.y = VIEW.ground - t.height;
      t.vy = 0;
      t.onGround = true;
      t.squash = 1;
      burst(world, t.x + t.width / 2, VIEW.ground - 3, '#e6dcc6', 4 + Math.round(fall * 7),
        { spread: 150, up: 40, size: 4, life: 0.4, grav: 240, shape: 'dust' });
    }
  }
}

// The farmer cycles chase -> search -> corner. A hay bale or shelf hides the
// turkey for a moment and sends the farmer sniffing around where it vanished.
function moveFarmer(world, dt) {
  const f = world.farmer;
  const t = world.turkey;
  f.timer -= dt;
  f.lunge = Math.max(0, f.lunge - dt);
  f.net = Math.sin(world.time * 8) * 5;
  const gap = t.x - f.x;
  if (f.timer <= 0) {
    f.mode = f.mode === 'chase' ? 'search' : 'chase';
    f.timer = f.mode === 'chase' ? 2.2 + world.random() * 1.6 : 1.1 + world.random();
  }
  const speed = FARMER.speed * (f.mode === 'chase' ? 1 : 0.55) + world.stage * 14;
  const desired = gap > FARMER.catch ? speed : gap < -FARMER.catch ? -speed : 0;
  f.x += desired * dt;
  f.x = Math.max(-160, Math.min(VIEW.width - f.width, f.x));
  if (f.mode === 'chase' && gap < 130 && gap > FARMER.catch && f.lunge <= 0 && world.random() < dt * 0.9) {
    f.lunge = 0.5;
    f.x += 26;
  }
  f.y = VIEW.ground - f.height;
}

function resolveItems(world) {
  const t = world.turkey;
  let flags = EVENT_NONE;
  for (const item of world.items) {
    if (!item.active || t.invuln > 0 && item.kind !== 'corn') continue;
    const box = { x: item.x + 3, y: item.y + 3, w: item.w - 6, h: item.h - 6 };
    if (!overlap(t, box)) continue;
    if (item.kind === 'corn') {
      item.active = false;
      t.corn = Math.min(CORN_GOAL, t.corn + 1);
      t.dash = Math.min(CORN_GOAL, t.dash + 1);
      world.score += SCORE_PER_CORN;
      burst(world, item.x, item.y, '#ffd35b', 6);
      burst(world, item.x + 9, item.y + 11, '#fff3b8', 7,
        { spread: 190, up: 110, size: 3, life: 0.55, grav: 12, shape: 'spark' });
      flags |= EVENT_CORN;
    } else if (item.kind === 'hay' || item.kind === 'shelf') {
      // Cover: the farmer loses the trail, but the turkey still collides.
      world.hidesUsed += 1;
      world.farmer.mode = 'search';
      world.farmer.timer = 1.4;
      item.active = false;
      burst(world, item.x + item.w / 2, item.y, '#e8cf9b', 8);
    } else {
      item.active = false;
      t.lives -= 1;
      t.invuln = TURKEY.invuln;
      t.squash = 1;
      world.flash = 0.35;
      burst(world, t.x + t.width / 2, t.y + t.height / 2, '#e2553f', 14);
      flags |= EVENT_HURT;
    }
  }
  return flags;
}

/**
 * Advance one fixed tick. `intent` is {left,right,jump,dash,jumpPressed,dashPressed}.
 * Returns a bit mask of events so audio can react without polling state.
 */
export function step(world, intent = {}, dt = STEP) {
  if (world.outcome) return EVENT_NONE;
  const beforeStage = world.stage;
  let flags = moveTurkey(world, intent, dt);
  gravityTurkey(world, dt);
  applyWorldMotion(world, dt);
  flags |= resolveItems(world);
  moveFarmer(world, dt);
  world.score = Math.max(world.score, Math.floor(world.distance / 8) * SCORE_PER_METRE);
  world.flash = Math.max(0, world.flash - dt);
  world.banner = Math.max(0, world.banner - dt);
  if (world.stage !== beforeStage) {
    world.banner = 1.6;
    flags |= EVENT_STAGE;
  }
  const t = world.turkey;
  const caughtByNet = t.invuln <= 0 && overlap(t, {
    x: world.farmer.x + 6, y: world.farmer.y + 12,
    w: world.farmer.width - 8, h: world.farmer.height - 12,
  });
  if (caughtByNet) {
    t.lives -= 1;
    t.invuln = TURKEY.invuln;
    world.flash = 0.35;
    flags |= EVENT_HURT;
  }
  if (t.lives <= 0) {
    world.outcome = LOST;
    return flags | EVENT_OVER;
  }
  if (world.distance >= MAX_DISTANCE) {
    world.outcome = WON;
    return flags | EVENT_OVER;
  }
  return flags;
}

// One line of the world's state, used by the screenshot autopilot and tests.
export function describeWorld(world) {
  return {
    distance: Math.round(world.distance), score: world.score,
    lives: world.turkey.lives, corn: world.turkey.corn,
    stage: world.stage, outcome: world.outcome,
  };
}
