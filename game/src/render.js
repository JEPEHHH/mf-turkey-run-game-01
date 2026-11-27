// Canvas painter: every scene is drawn from primitives, so the game ships with
// no images, fonts or audio files. Screenshots are renders of this very code.
import { VIEW, TURKEY, STAGES, MAX_DISTANCE, CORN_GOAL } from './config.js';
import { LOST, WON } from './world.js';

const TITLE = 'title';
const PLAY = 'play';
const PAUSED = 'paused';
const END = 'end';

function rounded(ctx, x, y, w, h, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(29,18,12,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = '#e8b96a';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(value, x, y);
}

function drawSky(ctx, stage, distance, time) {
  const theme = STAGES[stage];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(1, theme.sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(255,240,200,0.5)';
  ctx.beginPath();
  ctx.arc(790, 108, 46, 0, Math.PI * 2);
  ctx.fill();
  // Rolling hills move slower than the ground: cheap parallax depth.
  const shift = (distance * 0.12) % 320;
  ctx.fillStyle = stage === 2 ? '#64737b' : '#9a9a4f';
  for (let i = -1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(i * 320 - shift, VIEW.ground + 10, 230, 105, 0, Math.PI, 0);
    ctx.fill();
  }
  if (stage === 0) {
    ctx.fillStyle = '#8b5e3c';
    for (let i = 0; i < 6; i += 1) {
      const x = ((i * 210 - distance * 0.25) % 1260 + 1260) % 1260 - 120;
      ctx.fillRect(x, 330, 8, VIEW.ground - 330);
      ctx.fillRect(x - 18, 346, 44, 8);
    }
  } else if (stage === 1) {
    ctx.fillStyle = 'rgba(250,196,120,0.12)';
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 250 - distance * 0.5) % 1250 + 1250) % 1250 - 100;
      ctx.fillRect(x, 80, 120, VIEW.ground - 80);
    }
  } else {
    ctx.fillStyle = '#c9d6d8';
    for (let i = 0; i < 4; i += 1) {
      const x = ((i * 290 - distance * 0.3) % 1160 + 1160) % 1160 - 100;
      ctx.fillRect(x, 128, 190, 76);
      ctx.strokeStyle = '#8fa0a6';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, 128, 190, 76);
    }
  }
  const pulse = Math.sin(time * 3) * 4;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.ellipse(150 + shift * 0.1, 120 + pulse, 110, 22, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGround(ctx, stage, distance) {
  const theme = STAGES[stage];
  ctx.fillStyle = theme.ground;
  ctx.fillRect(0, VIEW.ground, VIEW.width, VIEW.height - VIEW.ground);
  ctx.fillStyle = stage === 2 ? '#d8cbbd' : theme.accent;
  ctx.fillRect(0, VIEW.ground, VIEW.width, 8);
  const step = stage === 2 ? 74 : 42;
  const shift = distance % step;
  ctx.strokeStyle = 'rgba(40,30,20,0.16)';
  ctx.lineWidth = 2;
  for (let x = -step; x < VIEW.width + step; x += step) {
    ctx.beginPath();
    ctx.moveTo(x - shift, VIEW.ground + 16);
    ctx.lineTo(x - shift - 18, VIEW.height);
    ctx.stroke();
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
  if (t.dashLeft > 0) {
    ctx.fillStyle = 'rgba(255,238,180,0.5)';
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath(); ctx.ellipse(x - i * 24, y + h * 0.6, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#8d3f26';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath(); ctx.ellipse(x + 2, y + h * 0.52, 22 - i, 8, -0.5 + i * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#bc5730';
  ctx.beginPath(); ctx.ellipse(x + w * 0.48, y + h * 0.62, w * 0.44, h * 0.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a65b';
  ctx.beginPath(); ctx.ellipse(x + w * 0.54, y + h * 0.7, w * 0.3, h * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f0a63c'; ctx.lineWidth = 4;
  const stride = Math.sin(world.time * 17) * 5;
  ctx.beginPath(); ctx.moveTo(x + w * 0.4, y + h - 4); ctx.lineTo(x + w * 0.38 + stride, VIEW.ground);
  ctx.moveTo(x + w * 0.65, y + h - 4); ctx.lineTo(x + w * 0.67 - stride, VIEW.ground); ctx.stroke();
  ctx.fillStyle = '#a84529';
  ctx.beginPath(); ctx.arc(x + w * 0.7, y + h * 0.26, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5dfb0';
  ctx.beginPath(); ctx.ellipse(x + w * 0.82, y + h * 0.3, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8322b';
  ctx.beginPath(); ctx.arc(x + w * 0.66, y + h * 0.13, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20130d';
  ctx.beginPath(); ctx.arc(x + w * 0.79, y + h * 0.24, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8763c';
  ctx.beginPath(); ctx.ellipse(x + w * 0.4, y + h * 0.6, 14, 8, -0.4 + Math.sin(world.time * 12) * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  const x = f.x, y = f.y;
  ctx.save();
  if (f.mode === 'chase') {
    ctx.fillStyle = 'rgba(255,102,70,0.16)';
    ctx.beginPath(); ctx.arc(x + 22, y + 24, 54 + Math.sin(world.time * 9) * 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#36251b';
  ctx.fillRect(x + 4, y + 52, 15, 8); ctx.fillRect(x + 26, y + 52, 15, 8);
  ctx.fillStyle = '#3c6d90';
  rounded(ctx, x + 2, y + 12, 42, 42, 9, '#3c6d90');
  ctx.fillStyle = '#c8a05c'; ctx.fillRect(x + 10, y + 30, 26, 24);
  ctx.strokeStyle = '#3c6d90'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x + 38, y + 20); ctx.lineTo(x + 54, y + 34 + f.net * 0.2); ctx.stroke();
  ctx.strokeStyle = '#d8c9a4'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x + 62, y + 40 + f.net * 0.2, 16, 20, 0.4, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#efbd92';
  ctx.beginPath(); ctx.arc(x + 23, y - 2, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c99a4a';
  ctx.beginPath(); ctx.ellipse(x + 23, y - 13, 24, 6, 0, 0, Math.PI * 2); ctx.fill();
  rounded(ctx, x + 12, y - 27, 22, 15, 5, '#c99a4a');
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(x + 15, y + 3, 16, 3);
  ctx.fillStyle = '#24150e';
  ctx.beginPath(); ctx.arc(x + 18, y - 4, 1.8, 0, Math.PI * 2); ctx.arc(x + 28, y - 4, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawItems(ctx, world) {
  for (const item of world.items) {
    ctx.save();
    if (item.kind === 'corn') {
      ctx.fillStyle = '#ffd24f';
      ctx.beginPath(); ctx.ellipse(item.x + 9, item.y + 11, 8, 11, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f09c2b';
      ctx.beginPath(); ctx.ellipse(item.x + 11, item.y + 12, 4, 8, -0.2, 0, Math.PI * 2); ctx.fill();
    } else if (item.kind === 'fence') {
      ctx.fillStyle = '#a97a4d'; ctx.fillRect(item.x, item.y, item.w, item.h);
      ctx.fillStyle = '#d4ab74'; ctx.fillRect(item.x - 6, item.y + 12, item.w + 12, 8);
      ctx.fillRect(item.x - 6, item.y + 38, item.w + 12, 8);
    } else if (item.kind === 'hay' || item.kind === 'shelf') {
      ctx.fillStyle = item.kind === 'hay' ? '#d8ac50' : '#9b7050';
      rounded(ctx, item.x, item.y, item.w, item.h, 6, item.kind === 'hay' ? '#d8ac50' : '#9b7050');
      ctx.strokeStyle = '#7a4e2c'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i += 1) {
        ctx.beginPath(); ctx.moveTo(item.x + i * item.w / 4, item.y + 3); ctx.lineTo(item.x + i * item.w / 4, item.y + item.h - 3); ctx.stroke();
      }
    } else if (item.kind === 'knife') {
      ctx.fillStyle = '#c3ccd0';
      ctx.beginPath(); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x + item.w, item.y + 8);
      ctx.lineTo(item.x + item.w, item.y + 20); ctx.lineTo(item.x, item.y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6c4529'; ctx.fillRect(item.x - 8, item.y + 4, 10, 14);
    } else if (item.kind === 'oven') {
      rounded(ctx, item.x, item.y, item.w, item.h, 10, '#4b3c42');
      const glow = ctx.createRadialGradient(item.x + item.w / 2, item.y + item.h / 2, 3, item.x + item.w / 2, item.y + item.h / 2, 46);
      glow.addColorStop(0, '#fff2b0'); glow.addColorStop(0.55, '#ff8b3c'); glow.addColorStop(1, '#8e2518');
      rounded(ctx, item.x + 8, item.y + 16, item.w - 16, item.h - 30, 7, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.ellipse(item.x + item.w / 2, item.y + item.h / 2, 24, 32, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillStyle = p.colour;
    ctx.fillRect(p.x, p.y, p.size, p.size);
    ctx.globalAlpha = 1;
  }
}

function drawHud(ctx, world) {
  const t = world.turkey;
  panel(ctx, 20, 18, 500, 56, 0.7);
  text(ctx, `SCORE ${world.score}`, 40, 56, 24, '#fff3cf');
  text(ctx, `${STAGES[world.stage].name}`, 250, 56, 20, '#ffd188');
  for (let i = 0; i < TURKEY.lives; i += 1) {
    ctx.fillStyle = i < t.lives ? '#df4838' : '#6b4b40';
    ctx.beginPath(); ctx.arc(420 + i * 24, 46, 8, 0, Math.PI * 2); ctx.fill();
  }
  panel(ctx, 642, 18, 298, 56, 0.7);
  text(ctx, `DIST ${Math.floor(world.distance / 10)}m`, 660, 56, 22, '#fff3cf');
  text(ctx, `CORN ${t.corn}/${CORN_GOAL}`, 806, 56, 20, '#ffd188');
  const dashWidth = 84;
  ctx.fillStyle = '#0007'; ctx.fillRect(660, 62, dashWidth * 2, 5);
  ctx.fillStyle = '#8fd16a'; ctx.fillRect(660, 62, dashWidth * (t.dash / CORN_GOAL) * 2, 5);
  text(ctx, 'DASH', 756, 68, 12, '#ffe2a0');
  if (world.banner > 0) {
    panel(ctx, 280, 96, 400, 50, 0.8);
    text(ctx, `STAGE ${world.stage + 1}: ${STAGES[world.stage].name}`, 480, 130, 24, '#ffe6a8', 'center');
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(220,50,40,${world.flash * 0.9})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawScene(ctx, world) {
  drawSky(ctx, world.stage, world.distance, world.time);
  drawGround(ctx, world.stage, world.distance);
  drawItems(ctx, world);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  drawHud(ctx, world);
}

function drawTitle(ctx, world) {
  drawSky(ctx, 0, 0, world.time);
  drawGround(ctx, 0, 0);
  panel(ctx, 120, 76, 720, 440, 0.86);
  text(ctx, 'GOBBLE RUN', 480, 186, 76, '#ffd665', 'center');
  text(ctx, 'ESCAPE THE FEAST', 480, 226, 26, '#fff3cf', 'center');
  const pose = { ...world, time: 0.8, turkey: { ...world.turkey, x: 760, invuln: 0, dashLeft: 0 }, farmer: { ...world.farmer, x: 150, y: VIEW.ground - 60, mode: 'chase' } };
  ctx.save(); ctx.translate(0, -76); drawFarmer(ctx, pose); drawTurkey(ctx, pose); ctx.restore();
  text(ctx, 'SPACE / CLICK  JUMP     SHIFT  DASH', 480, 368, 22, '#fff3cf', 'center');
  text(ctx, 'Farmyard, barn, kitchen — then freedom.', 480, 412, 20, '#ffd188', 'center');
  text(ctx, 'PRESS SPACE TO RUN', 480, 480, 28, '#a9d96c', 'center');
}

function drawEnd(ctx, world) {
  const won = world.outcome === WON;
  drawSky(ctx, world.stage, world.distance, world.time);
  drawGround(ctx, world.stage, world.distance);
  panel(ctx, 150, 84, 660, 440, 0.9);
  text(ctx, won ? 'GOBBLE GONE!' : 'CAUGHT!', 480, 196, 68, won ? '#a9d96c' : '#ff8a6b', 'center');
  text(ctx, won ? 'You escaped the feast. Turkey wins.' : 'The farmer hauled you to the table.', 480, 236, 22, '#fff3cf', 'center');
  const pose = { ...world, time: 1.2, turkey: { ...world.turkey, x: 470, invuln: 0, dashLeft: 0 }, farmer: { ...world.farmer, x: won ? 150 : 380, mode: won ? 'search' : 'chase' } };
  ctx.save(); ctx.translate(0, -92); drawFarmer(ctx, pose); drawTurkey(ctx, pose); ctx.restore();
  text(ctx, `SCORE ${world.score}`, 480, 410, 30, '#ffd665', 'center');
  text(ctx, `DISTANCE ${Math.floor(world.distance / 10)}m`, 480, 448, 22, '#fff3cf', 'center');
  text(ctx, 'PRESS R OR SPACE TO RUN AGAIN', 480, 496, 22, '#a9d96c', 'center');
}

export { TITLE, PLAY, PAUSED, END, drawSky, drawGround, drawTurkey, drawFarmer, drawItems, drawScene, drawTitle, drawEnd, rounded, panel, text };
