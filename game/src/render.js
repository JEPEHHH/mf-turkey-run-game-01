// Canvas painter: every scene is drawn from primitives, so the game ships with
// no images, fonts or audio files. Screenshots are renders of this very code.
// Palette rule: the sky is the lightest band, the ground is darker than every
// actor, and each actor carries a wide dark contour, a bright core and a warm
// rim light, so a silhouette never melts into the scenery it stands on.
import { VIEW, TURKEY, STAGES, CORN_GOAL } from './config.js';
import { WON } from './world.js';

const TITLE = 'title';
const PLAY = 'play';
const PAUSED = 'paused';
const END = 'end';

// Contour and rim colours shared by both actors. The contour is nearly black
// and always stroked *before* the fill, so half of its width survives outside
// the shape as a distinct edge instead of being painted over.
const INK = 'rgba(9,5,11,0.95)';
const RIM = '#ffe3b4';

// One entry per stage: three sky stops (top to horizon), hill silhouettes that
// step darker as they come forward, a ground far darker than the turkey, and
// the plank colours shared by obstacles and platforms.
const PALETTE = [
  {
    sky: ['#1d1738', '#6b3150', '#ef8b4a'], sun: '#ffd39a', halo: 'rgba(255,186,116,0.30)',
    far: '#633d5e', mid: '#3a2140', near: '#1d1024', ground: '#2b3616', soil: '#1c240e',
    crust: '#a2c246', plank: '#8a5531', plankTop: '#ffd79a', plankSide: '#391f0b',
    haze: 'rgba(255,168,112,0.10)',
  },
  {
    sky: ['#1a1220', '#602a33', '#c05b3b'], sun: '#ffc78a', halo: 'rgba(255,150,90,0.26)',
    far: '#542a31', mid: '#3a1c23', near: '#241217', ground: '#33241a', soil: '#211610',
    crust: '#8d5c33', plank: '#7c4a2a', plankTop: '#e0b47c', plankSide: '#341c0e',
    haze: 'rgba(255,138,86,0.10)',
  },
  {
    sky: ['#141f2e', '#3d5368', '#93aab8'], sun: '#ffe7c0', halo: 'rgba(200,225,245,0.22)',
    far: '#46607a', mid: '#2e4256', near: '#1f2d3c', ground: '#38342d', soil: '#24211c',
    crust: '#8e8876', plank: '#8d8a80', plankTop: '#e7e2d2', plankSide: '#3a382f',
    haze: 'rgba(190,214,232,0.10)',
  },
];

function palette(stage) {
  return PALETTE[stage] ?? PALETTE[0];
}

function rounded(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function panel(ctx, x, y, w, h, alpha = 0.82, stroke = '#e8b96a') {
  ctx.fillStyle = `rgba(16,11,20,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// Small dark plate behind a chip of HUD copy: warm copy on a dark plate keeps
// reading even where the sky behind the panel is at its brightest.
function chip(ctx, x, y, w, h, stroke = 'rgba(255,214,102,0.5)') {
  ctx.fillStyle = 'rgba(9,6,12,0.9)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 7);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function label(ctx, value, x, y, size, colour, align = 'left') {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  const spaced = value.split('').join('\u2009');
  ctx.fillText(spaced, x, y);
}

// A flat soft ellipse used for every contact shadow. The gradient fades to
// nothing, so nothing reads as a hard grey sticker on the ground.
function softShadow(ctx, x, y, w, alpha = 0.34) {
  // Hard core first: on a dark ground a soft gradient alone disappears.
  ctx.fillStyle = `rgba(4,3,7,${Math.min(0.6, alpha * 1.5)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.46, w * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, w);
  g.addColorStop(0, `rgba(8,6,12,${alpha})`);
  g.addColorStop(0.6, `rgba(8,6,12,${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(8,6,12,0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.24);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, w, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function outlined(ctx, path, fill, outline, width = 3) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  path();
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

// Wide dark contour painted under an actor. `path` is stroked at double the
// wanted edge width and then flooded with ink, so a crisp half-width (plus a
// little bloom) survives all the way round the silhouette.
function contour(ctx, path, width = 8) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Blurred ink bloom first: the mid hills are busy enough that a clean edge
  // alone still reads soft, so each actor drags a short dark halo with it.
  ctx.fillStyle = 'rgba(10,6,12,0.55)';
  ctx.shadowColor = 'rgba(8,4,10,0.9)';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  path();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = INK;
  ctx.lineWidth = width * 2;
  ctx.beginPath();
  path();
  ctx.stroke();
  ctx.fillStyle = '#120b14';
  ctx.beginPath();
  path();
  ctx.fill();
  ctx.restore();
}

// Warm rim light: a bright arc hugging the light side of a shape, with a short
// soft bloom so it reads as a lamp behind the actor rather than a flat border.
function rim(ctx, path, width = 4, colour = RIM, alpha = 0.95) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = colour;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.shadowColor = 'rgba(255,186,112,0.85)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  path();
  ctx.stroke();
  ctx.restore();
}

// Flats suspended in the sky. They scroll slower than the ground and throw a
// shadow that grows and fades, which is what makes them read as solid.
const PLATFORMS = [
  [{ x: 90, y: 316, w: 168 }, { x: 470, y: 262, w: 206 }, { x: 790, y: 336, w: 132 }],
  [{ x: 60, y: 288, w: 190 }, { x: 420, y: 340, w: 160 }, { x: 700, y: 250, w: 214 }],
  [{ x: 50, y: 302, w: 216 }, { x: 400, y: 236, w: 176 }, { x: 720, y: 330, w: 190 }],
];

function drawSky(ctx, stage, distance, time) {
  const theme = palette(stage);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.ground);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.55, theme.sky[1]);
  grad.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.ground + 2);

  // Low sun with a wide halo: the brightest thing in frame, kept off the
  // playfield lane so it never competes with an obstacle.
  const sunY = 250 + Math.sin(time * 0.6) * 4;
  const halo = ctx.createRadialGradient(782, sunY, 12, 782, sunY, 190);
  halo.addColorStop(0, theme.halo);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(560, 40, 440, 420);
  ctx.fillStyle = theme.sun;
  ctx.beginPath();
  ctx.arc(782, sunY, 40, 0, Math.PI * 2);
  ctx.fill();

  const hills = [
    { factor: 0.05, base: VIEW.ground + 26, rx: 300, ry: 150, colour: theme.far },
    { factor: 0.11, base: VIEW.ground + 20, rx: 230, ry: 104, colour: theme.mid },
    { factor: 0.19, base: VIEW.ground + 14, rx: 190, ry: 74, colour: theme.near },
  ];
  for (const layer of hills) {
    const shift = (distance * layer.factor) % 420;
    ctx.fillStyle = layer.colour;
    ctx.beginPath();
    for (let i = -1; i < 6; i += 1) {
      ctx.ellipse(i * 420 - shift, layer.base, layer.rx, layer.ry, 0, Math.PI, Math.PI * 2);
    }
    ctx.fill();
  }

  if (stage === 0) {
    ctx.fillStyle = '#120b14';
    for (let i = 0; i < 7; i += 1) {
      const x = ((i * 180 - distance * 0.24) % 1260 + 1260) % 1260 - 120;
      ctx.fillRect(x, 352, 9, VIEW.ground - 352);
      ctx.fillRect(x - 20, 368, 49, 7);
    }
  } else if (stage === 1) {
    // Barn trusses overhead, darkest at the top, for a roofed feel.
    ctx.fillStyle = 'rgba(12,7,12,0.55)';
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 240 - distance * 0.42) % 1440 + 1440) % 1440 - 120;
      ctx.fillRect(x, 0, 22, 150);
      ctx.beginPath();
      ctx.moveTo(x + 11, 150);
      ctx.lineTo(x - 74, 232);
      ctx.lineTo(x + 96, 232);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = 'rgba(14,22,32,0.5)';
    ctx.lineWidth = 3;
    // Hanging pans between the shelves.
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 260 - distance * 0.3) % 1300 + 1300) % 1300 - 100;
      ctx.beginPath();
      ctx.moveTo(x, 24);
      ctx.lineTo(x, 66);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, 78, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = theme.haze;
  ctx.fillRect(0, VIEW.ground - 150, VIEW.width, 150);
}

function drawPlatform(ctx, x, y, w, theme, stage) {
  softShadow(ctx, x + w / 2, VIEW.ground + 8, w * 0.62, 0.3);
  if (stage === 2) {
    // Kitchen shelves hang from the ceiling: rods anchor them to the top edge.
    ctx.strokeStyle = 'rgba(190,205,215,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y); ctx.lineTo(x + 14, 0);
    ctx.moveTo(x + w - 14, y); ctx.lineTo(x + w - 14, 0);
    ctx.stroke();
  }
  // Dark underside first: a thick lip that says "solid slab", not "cloud".
  rounded(ctx, x + 4, y + 12, w - 8, 16, 6, theme.plankSide);
  rounded(ctx, x, y, w, 22, 6, theme.plank);
  const grad = ctx.createLinearGradient(0, y, 0, y + 22);
  grad.addColorStop(0, theme.plankTop);
  grad.addColorStop(0.45, theme.plank);
  grad.addColorStop(1, theme.plankSide);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 22, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(12,8,14,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Bright walkable lip plus rivets.
  ctx.fillStyle = theme.plankTop;
  ctx.fillRect(x + 5, y + 1, w - 10, 4);
  ctx.fillStyle = 'rgba(18,12,16,0.55)';
  for (let i = 12; i < w - 10; i += 26) {
    ctx.beginPath();
    ctx.arc(x + i, y + 13, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlatforms(ctx, stage, distance) {
  const theme = palette(stage);
  const list = PLATFORMS[stage] ?? PLATFORMS[0];
  const span = 1040;
  const shift = (distance * 0.35) % span;
  for (const p of list) {
    const x = ((p.x - shift) % span + span) % span - 60;
    drawPlatform(ctx, x, p.y, p.w, theme, stage);
  }
}

function drawGround(ctx, stage, distance) {
  const theme = palette(stage);
  const grad = ctx.createLinearGradient(0, VIEW.ground, 0, VIEW.height);
  grad.addColorStop(0, theme.ground);
  grad.addColorStop(1, theme.soil);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.ground, VIEW.width, VIEW.height - VIEW.ground);
  ctx.fillStyle = theme.crust;
  ctx.fillRect(0, VIEW.ground, VIEW.width, 6);
  ctx.fillStyle = 'rgba(8,6,10,0.4)';
  ctx.fillRect(0, VIEW.ground + 6, VIEW.width, 3);
  const step = stage === 2 ? 74 : 46;
  const shift = distance % step;
  ctx.strokeStyle = 'rgba(10,8,6,0.28)';
  ctx.lineWidth = 2;
  for (let x = -step; x < VIEW.width + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x - shift, VIEW.ground + 14);
    ctx.lineTo(x - shift - 22, VIEW.height);
    ctx.stroke();
  }
  // Grass tufts on the yard, tile grout in the kitchen.
  if (stage === 0) {
    ctx.strokeStyle = 'rgba(150,186,72,0.55)';
    ctx.lineWidth = 2;
    for (let x = -30; x < VIEW.width + 30; x += 27) {
      const px = ((x - distance * 0.9) % VIEW.width + VIEW.width) % VIEW.width;
      ctx.beginPath();
      ctx.moveTo(px, VIEW.ground);
      ctx.lineTo(px - 3, VIEW.ground - 7);
      ctx.moveTo(px + 4, VIEW.ground);
      ctx.lineTo(px + 6, VIEW.ground - 5);
      ctx.stroke();
    }
  }
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  const squash = t.squash > 0 ? Math.sin(t.squash * Math.PI) * 0.18 : 0;
  const w = t.width * (1 + squash * 0.5);
  const h = t.height * (1 - squash);
  const x = t.x, y = VIEW.ground - h;
  if (t.invuln > 0 && Math.floor(world.time * 16) % 2 === 0) return;
  ctx.save();
  softShadow(ctx, x + w * 0.5, VIEW.ground + 4, w * 0.9, 0.42 - Math.abs(t.vy) / 4000);
  if (t.dashLeft > 0) {
    for (let i = 1; i < 5; i += 1) {
      ctx.fillStyle = `rgba(255,232,168,${0.4 - i * 0.07})`;
      ctx.beginPath();
      ctx.ellipse(x - i * 22, y + h * 0.6, 22 - i, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Warm backlight behind the whole bird: the hills are dark, so the glow does
  // the separating work the ground can no longer do.
  const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.55, 6, x + w * 0.5, y + h * 0.55, w * 1.1);
  glow.addColorStop(0, 'rgba(255,178,104,0.34)');
  glow.addColorStop(0.6, 'rgba(255,150,80,0.14)');
  glow.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.55, w * 1.15, h * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shared outline path: tail fan and body traced once, contoured once.
  const tailPath = () => {
    for (let i = 0; i < 5; i += 1) {
      ctx.moveTo(x + 2, y + h * 0.52);
      ctx.ellipse(x + 2, y + h * 0.52, 23 - i, 9, -0.5 + i * 0.22, 0, Math.PI * 2);
    }
  };
  const bodyPath = () => {
    ctx.ellipse(x + w * 0.48, y + h * 0.62, w * 0.44, h * 0.4, 0, 0, Math.PI * 2);
  };
  // Tail fan, behind the body, contoured on its own so the quills stay apart.
  contour(ctx, tailPath, 4);
  ctx.fillStyle = '#b04f28';
  ctx.beginPath();
  tailPath();
  ctx.fill();
  ctx.strokeStyle = '#2b150b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  tailPath();
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    rim(ctx, () => {
      ctx.ellipse(x + 2, y + h * 0.52, 23 - i, 9, -0.5 + i * 0.22, Math.PI * 0.86, Math.PI * 1.66);
    }, 2, '#ffcf95', 0.7);
  }
  // Body: wide contour, bright core, thick warm rim on the light side.
  contour(ctx, bodyPath, 6);
  const bodyFill = ctx.createLinearGradient(x + w * 0.1, y + h * 0.2, x + w * 0.95, y + h);
  bodyFill.addColorStop(0, '#ffa457');
  bodyFill.addColorStop(0.55, '#f2762f');
  bodyFill.addColorStop(1, '#c14c1c');
  ctx.fillStyle = bodyFill;
  ctx.beginPath();
  bodyPath();
  ctx.fill();
  rim(ctx, () => {
    ctx.ellipse(x + w * 0.46, y + h * 0.55, w * 0.4, h * 0.33, 0, Math.PI * 1.02, Math.PI * 1.78);
  }, 5);
  ctx.fillStyle = 'rgba(255,214,150,0.42)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.52, y + h * 0.7, w * 0.27, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs: long stride and a knee kink so the run cycle reads at a glance.
  const stride = Math.sin(world.time * 18) * 9;
  ctx.strokeStyle = '#1a0d06';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.42, y + h - 5);
  ctx.lineTo(x + w * 0.42 + stride * 0.6, VIEW.ground - 8);
  ctx.lineTo(x + w * 0.42 + stride, VIEW.ground);
  ctx.moveTo(x + w * 0.66, y + h - 5);
  ctx.lineTo(x + w * 0.66 - stride * 0.6, VIEW.ground - 8);
  ctx.lineTo(x + w * 0.66 - stride, VIEW.ground);
  ctx.stroke();
  ctx.strokeStyle = '#ffc06a';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // Neck, head, wattle, beak, eye.
  const headPath = () => { ctx.arc(x + w * 0.7, y + h * 0.26, 13, 0, Math.PI * 2); };
  contour(ctx, headPath, 5);
  ctx.fillStyle = '#e8683a';
  ctx.beginPath();
  headPath();
  ctx.fill();
  rim(ctx, () => { ctx.arc(x + w * 0.7, y + h * 0.26, 13, Math.PI * 0.95, Math.PI * 1.85); }, 3.5);
  ctx.fillStyle = '#ffe8b8';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.83, y + h * 0.3, 9, 6, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a0d06';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ff3a2c';
  ctx.beginPath();
  ctx.arc(x + w * 0.66, y + h * 0.13, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a0d06';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Wing beats against the stride.
  ctx.fillStyle = '#c9552a';
  ctx.strokeStyle = '#1a0d06';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, y + h * 0.6, 15, 8, -0.4 + Math.sin(world.time * 12) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2a1409';
  ctx.beginPath();
  ctx.arc(x + w * 0.78, y + h * 0.24, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + w * 0.79, y + h * 0.235, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  const x = f.x, y = f.y;
  ctx.save();
  softShadow(ctx, x + 24, VIEW.ground + 4, 40, 0.4);
  if (f.mode === 'chase') {
    ctx.fillStyle = 'rgba(255,110,70,0.20)';
    ctx.beginPath(); ctx.arc(x + 22, y + 24, 54 + Math.sin(world.time * 9) * 5, 0, Math.PI * 2); ctx.fill();
  }
  // Warm backlight so the blue overalls never sink into a dark hill.
  const glow = ctx.createRadialGradient(x + 22, y + 24, 4, x + 22, y + 24, 62);
  glow.addColorStop(0, 'rgba(255,186,120,0.32)');
  glow.addColorStop(0.65, 'rgba(255,150,90,0.12)');
  glow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x + 22, y + 24, 62, 0, Math.PI * 2);
  ctx.fill();

  // Boots, contoured so the stance is solid against the ground.
  const bootPath = () => {
    ctx.moveTo(x + 2, y + 52); ctx.rect(x + 4, y + 52, 15, 8);
    ctx.moveTo(x + 24, y + 52); ctx.rect(x + 26, y + 52, 15, 8);
  };
  contour(ctx, bootPath, 3);
  ctx.fillStyle = '#241608';
  ctx.beginPath();
  bootPath();
  ctx.fill();

  // Torso: wide contour, bright overalls, rim on the lit shoulder.
  const torsoPath = () => { ctx.roundRect(x + 2, y + 12, 42, 42, 9); };
  contour(ctx, torsoPath, 5);
  const torsoFill = ctx.createLinearGradient(x, y, x + 46, y + 54);
  torsoFill.addColorStop(0, '#67b6e2');
  torsoFill.addColorStop(1, '#2f6c95');
  ctx.fillStyle = torsoFill;
  ctx.beginPath();
  torsoPath();
  ctx.fill();
  ctx.fillStyle = '#d4ab63';
  ctx.fillRect(x + 10, y + 30, 26, 24);
  ctx.fillStyle = 'rgba(255,238,200,0.28)';
  ctx.fillRect(x + 12, y + 32, 22, 6);
  rim(ctx, () => { ctx.roundRect(x + 3, y + 13, 41, 41, 9); }, 3.5, RIM, 0.8);

  // Raised net arm and hoop.
  ctx.strokeStyle = '#0f1c26';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 38, y + 20); ctx.lineTo(x + 54, y + 34 + f.net * 0.2); ctx.stroke();
  ctx.strokeStyle = '#3d93c4';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = '#fff3d8';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(x + 62, y + 40 + f.net * 0.2, 16, 20, 0.4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,32,42,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + 62, y + 40 + f.net * 0.2, 16 - i * 3, 20 - i * 3, 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Head with its own contour and rim light along the hat side.
  const headPath = () => { ctx.arc(x + 23, y - 2, 13, 0, Math.PI * 2); };
  contour(ctx, headPath, 5);
  ctx.fillStyle = '#ffcfa4';
  ctx.beginPath();
  headPath();
  ctx.fill();
  rim(ctx, () => { ctx.arc(x + 23, y - 2, 13, Math.PI * 1.0, Math.PI * 1.9); }, 3.5);
  ctx.fillStyle = '#2a1409';
  ctx.beginPath();
  ctx.arc(x + 18, y - 4, 2, 0, Math.PI * 2);
  ctx.arc(x + 28, y - 4, 2, 0, Math.PI * 2);
  ctx.fill();

  // Hat: brim, then crown, both contoured; the brim catches the rim light.
  const brimPath = () => { ctx.ellipse(x + 23, y - 13, 24, 6, 0, 0, Math.PI * 2); };
  contour(ctx, brimPath, 4);
  ctx.fillStyle = '#e0af55';
  ctx.beginPath();
  brimPath();
  ctx.fill();
  rim(ctx, () => { ctx.ellipse(x + 23, y - 13, 23, 5.5, 0, Math.PI * 1.05, Math.PI * 1.95); }, 3, RIM, 0.85);
  const crownPath = () => { ctx.roundRect(x + 12, y - 27, 22, 15, 5); };
  contour(ctx, crownPath, 4);
  ctx.fillStyle = '#d6a44b';
  ctx.beginPath();
  crownPath();
  ctx.fill();
  ctx.fillStyle = '#4d3119';
  ctx.fillRect(x + 15, y + 3, 16, 3);
  ctx.fillStyle = '#2a1409';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 18 + i * 6, y + 30, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawItems(ctx, world) {
  for (const item of world.items) {
    ctx.save();
    if (item.kind === 'corn') {
      softShadow(ctx, item.x + 9, VIEW.ground + 3, 14, 0.22);
      ctx.fillStyle = '#ffd24f';
      ctx.beginPath(); ctx.ellipse(item.x + 9, item.y + 11, 8, 11, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff0a8';
      ctx.beginPath(); ctx.ellipse(item.x + 6, item.y + 7, 3, 5, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f09c2b';
      ctx.beginPath(); ctx.ellipse(item.x + 11, item.y + 12, 4, 8, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7cba4a';
      ctx.beginPath(); ctx.ellipse(item.x + 9, item.y + 1, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === 'fence') {
      // Contact shadow is wider than the post: a small object on a dark floor
      // is easy to miss without it.
      softShadow(ctx, item.x + item.w / 2, VIEW.ground + 3, item.w * 1.9, 0.45);
      outlined(ctx, () => { ctx.rect(item.x, item.y, item.w, item.h); }, '#a97a4d', '#2a1608', 3);
      ctx.fillStyle = '#d4ab74';
      ctx.fillRect(item.x - 8, item.y + 12, item.w + 16, 8);
      ctx.fillRect(item.x - 8, item.y + 38, item.w + 16, 8);
      ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2;
      ctx.strokeRect(item.x - 8, item.y + 12, item.w + 16, 8);
      ctx.strokeRect(item.x - 8, item.y + 38, item.w + 16, 8);
      ctx.fillStyle = '#f2d3a2'; ctx.fillRect(item.x + 3, item.y + 3, 4, item.h - 6);
    } else if (item.kind === 'hay' || item.kind === 'shelf') {
      softShadow(ctx, item.x + item.w / 2, VIEW.ground + 3, item.w * 0.8, 0.42);
      const base = item.kind === 'hay' ? '#d8ac50' : '#9b7050';
      const edge = item.kind === 'hay' ? '#f5d78e' : '#c39b74';
      outlined(ctx, () => { ctx.roundRect(item.x, item.y, item.w, item.h, 6); }, base, '#2a1608', 3);
      ctx.fillStyle = edge;
      ctx.fillRect(item.x + 4, item.y + 3, item.w - 8, 4);
      ctx.strokeStyle = '#5c3a12'; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath(); ctx.moveTo(item.x + i * item.w / 4, item.y + 8); ctx.lineTo(item.x + i * item.w / 4, item.y + item.h - 3); ctx.stroke();
      }
      if (item.kind === 'shelf') {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(item.x + 4, item.y + 8, item.w - 8, 3);
      }
    } else if (item.kind === 'knife') {
      softShadow(ctx, item.x + item.w / 2, VIEW.ground + 3, 24, 0.3);
      // Motion streaks so a knife mid-swing never reads as a stray chip.
      ctx.strokeStyle = 'rgba(210,236,248,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(item.x + 2, item.y - 8); ctx.lineTo(item.x + item.w - 2, item.y - 8);
      ctx.moveTo(item.x + 4, item.y + 30); ctx.lineTo(item.x + item.w - 4, item.y + 30);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = 'rgba(190,230,255,0.9)';
      ctx.shadowBlur = 18;
      outlined(ctx, () => {
        ctx.moveTo(item.x - 4, item.y + 1);
        ctx.lineTo(item.x + item.w * 0.55, item.y + 1);
        ctx.lineTo(item.x + item.w + 10, item.y + 12);
        ctx.lineTo(item.x + item.w * 0.6, item.y + 22);
        ctx.lineTo(item.x - 4, item.y + 17);
        ctx.closePath();
      }, '#eef6fa', '#0f1822', 3);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(item.x + 1, item.y + 3);
      ctx.lineTo(item.x + item.w * 0.55, item.y + 4);
      ctx.lineTo(item.x + item.w + 2, item.y + 11);
      ctx.lineTo(item.x + 1, item.y + 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6c4529'; ctx.fillRect(item.x - 11, item.y + 3, 11, 16);
      ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2.5; ctx.strokeRect(item.x - 11, item.y + 3, 11, 16);
      ctx.fillStyle = '#d8dee2'; ctx.fillRect(item.x - 9, item.y + 5, 2, 12);
    } else if (item.kind === 'oven') {
      softShadow(ctx, item.x + item.w / 2, VIEW.ground + 4, item.w * 0.85, 0.5);
      outlined(ctx, () => { ctx.roundRect(item.x, item.y, item.w, item.h, 8); }, '#4b3c42', '#160f13', 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 5; i += 1) {
        ctx.beginPath(); ctx.moveTo(item.x + 2, item.y + i * 20); ctx.lineTo(item.x + item.w - 2, item.y + i * 20); ctx.stroke();
      }
      const glow = ctx.createRadialGradient(item.x + item.w / 2, item.y + item.h / 2, 3, item.x + item.w / 2, item.y + item.h / 2, 52);
      glow.addColorStop(0, '#fff6c4'); glow.addColorStop(0.5, '#ff8b3c'); glow.addColorStop(1, 'rgba(142,37,24,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, 30, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1d1318'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, 22, 30, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffcf7a'; ctx.fillRect(item.x + 6, item.y - 6, item.w - 12, 9);
      ctx.strokeStyle = '#160f13'; ctx.lineWidth = 2; ctx.strokeRect(item.x + 6, item.y - 6, item.w - 12, 9);
    }
    ctx.restore();
  }
  for (const p of world.particles) {
    const life = Math.max(0, Math.min(1, p.life * 2));
    ctx.globalAlpha = life;
    ctx.fillStyle = p.colour;
    if (p.shape === 'spark') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 6);
      ctx.beginPath();
      ctx.moveTo(0, -p.size * 1.6); ctx.lineTo(p.size * 0.7, 0);
      ctx.lineTo(0, p.size * 1.6); ctx.lineTo(-p.size * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (p.shape === 'dust') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * 1.6, p.size, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, world) {
  const t = world.turkey;
  ctx.save();

  // Score: the biggest thing on screen, top left, with its own soft plate.
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 8;
  panel(ctx, 20, 18, 250, 96, 0.5, null);
  label(ctx, 'SCORE', 36, 44, 12, '#ffd08a');
  text(ctx, String(world.score).padStart(5, '0'), 34, 88, 44, '#fff6dc', 'left', '800');

  // Lives sit as small pips on the right of the score plate, clear of the digits.
  for (let i = 0; i < TURKEY.lives; i += 1) {
    const cx = 214 + i * 18;
    ctx.fillStyle = i < t.lives ? '#ef5b3c' : 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(cx, 38, 7, 0, Math.PI * 2); ctx.fill();
    if (i < t.lives) {
      ctx.fillStyle = '#ffd08a';
      ctx.beginPath(); ctx.moveTo(cx + 7, 38); ctx.lineTo(cx + 12, 41); ctx.lineTo(cx + 7, 44); ctx.closePath(); ctx.fill();
    }
  }

  // Corn and distance, top right, right-aligned against the margin.
  panel(ctx, 700, 18, 240, 96, 0.5, null);
  text(ctx, STAGES[world.stage].name, 922, 40, 13, '#ffd08a', 'right', '700');
  ctx.fillStyle = '#ffd24f';
  ctx.beginPath(); ctx.ellipse(726, 76, 9, 12, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#7cba4a';
  ctx.beginPath(); ctx.ellipse(726, 65, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${t.corn}/${CORN_GOAL}`, 922, 92, 36, '#ffe57a', 'right', '800');
  text(ctx, `DIST ${Math.floor(world.distance / 10)} m`, 922, 108, 15, '#f4e4cc', 'right', '700');

  // Dash: a tall plate at the bottom left. Both chips sit on their own dark
  // badges so the copy holds up against the bright lower sky.
  const plateX = 20, plateW = 344, plateY = 480, plateH = 96;
  panel(ctx, plateX, plateY, plateW, plateH, 0.8, '#ffd665');
  ctx.shadowBlur = 0;
  const dashLabel = 'DASH';
  ctx.font = '800 21px system-ui, sans-serif';
  const dashW = ctx.measureText(dashLabel.split('').join('\u2009')).width;
  chip(ctx, plateX + 16, plateY + 10, dashW + 18, 32);
  const ready = t.dash >= TURKEY.dashCost;
  const note = ready ? 'READY' : `${TURKEY.dashCost - t.dash} CORN NEEDED`;
  ctx.font = '800 17px system-ui, sans-serif';
  const noteW = ctx.measureText(note).width;
  chip(ctx, plateX + plateW - noteW - 34, plateY + 12, noteW + 18, 28,
    ready ? 'rgba(140,220,110,0.75)' : 'rgba(255,214,102,0.6)');
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 6;
  label(ctx, dashLabel, plateX + 25, plateY + 34, 21, '#ffe066');
  text(ctx, note, plateX + plateW - 25, plateY + 33, 17, ready ? '#b6f08a' : '#ffd75e', 'right', '800');
  const cobs = Math.min(CORN_GOAL, t.dash);
  const barX = plateX + 18, barY = plateY + 54, barW = plateW - 36, barH = 24;
  ctx.fillStyle = 'rgba(4,4,8,0.85)';
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 10); ctx.fill();
  for (let i = 0; i < CORN_GOAL; i += 1) {
    const cellW = barW / CORN_GOAL - 4;
    const cx = barX + 3 + i * (barW / CORN_GOAL);
    ctx.fillStyle = i < cobs ? (i < TURKEY.dashCost ? '#f0a63c' : '#8fd16a') : 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.roundRect(cx, barY + 3, cellW, barH - 6, 5); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,224,150,0.45)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, barH, 10); ctx.stroke();
  if (t.dashLeft > 0) {
    ctx.fillStyle = 'rgba(255,244,200,0.9)';
    ctx.fillRect(barX, barY - 6, barW * (t.dashLeft / TURKEY.dashTime), 4);
  }
  ctx.restore();

  if (world.banner > 0) {
    panel(ctx, 300, 132, 360, 50, 0.78);
    text(ctx, `STAGE ${world.stage + 1}: ${STAGES[world.stage].name}`, 480, 165, 22, '#ffe6a8', 'center');
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(220,50,40,${world.flash * 0.9})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawScene(ctx, world) {
  drawSky(ctx, world.stage, world.distance, world.time);
  drawGround(ctx, world.stage, world.distance);
  drawPlatforms(ctx, world.stage, world.distance);
  drawItems(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawHud(ctx, world);
}

function drawTitle(ctx, world) {
  drawSky(ctx, 0, 0, world.time);
  drawGround(ctx, 0, 0);
  panel(ctx, 150, 60, 660, 470, 0.9);
  text(ctx, 'GOBBLE RUN', 480, 178, 78, '#ffd665', 'center', '800');
  text(ctx, 'ESCAPE THE FEAST', 480, 216, 26, '#fff3cf', 'center');
  const pose = { ...world, time: 0.8, turkey: { ...world.turkey, x: 700, invuln: 0, dashLeft: 0 }, farmer: { ...world.farmer, x: 210, y: VIEW.ground - 60, mode: 'chase' } };
  ctx.save(); ctx.translate(0, -110); drawFarmer(ctx, pose); drawTurkey(ctx, pose); ctx.restore();
  text(ctx, 'SPACE / CLICK  JUMP     SHIFT  DASH', 480, 398, 22, '#fff3cf', 'center');
  text(ctx, 'Farmyard, barn, kitchen — then freedom.', 480, 436, 20, '#ffd188', 'center');
  text(ctx, 'PRESS SPACE TO RUN', 480, 484, 28, '#a9d96c', 'center', '800');
}

function drawEnd(ctx, world) {
  const won = world.outcome === WON;
  drawSky(ctx, world.stage, world.distance, world.time);
  drawGround(ctx, world.stage, world.distance);
  panel(ctx, 170, 70, 620, 460, 0.9);
  text(ctx, won ? 'GOBBLE GONE!' : 'CAUGHT!', 480, 188, 68, won ? '#a9d96c' : '#ff8a6b', 'center', '800');
  text(ctx, won ? 'You escaped the feast. Turkey wins.' : 'The farmer hauled you to the table.', 480, 228, 22, '#fff3cf', 'center');
  const pose = { ...world, time: 1.2, turkey: { ...world.turkey, x: 470, invuln: 0, dashLeft: 0 }, farmer: { ...world.farmer, x: won ? 150 : 380, mode: won ? 'search' : 'chase' } };
  ctx.save(); ctx.translate(0, -92); drawFarmer(ctx, pose); drawTurkey(ctx, pose); ctx.restore();
  text(ctx, `SCORE ${world.score}`, 480, 402, 32, '#ffd665', 'center', '800');
  text(ctx, `DISTANCE ${Math.floor(world.distance / 10)}m`, 480, 440, 22, '#fff3cf', 'center');
  text(ctx, 'PRESS R OR SPACE TO RUN AGAIN', 480, 492, 22, '#a9d96c', 'center', '800');
}

export { TITLE, PLAY, PAUSED, END, drawSky, drawGround, drawTurkey, drawFarmer, drawItems, drawScene, drawTitle, drawEnd, rounded, panel, text };
