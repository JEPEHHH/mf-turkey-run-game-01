// Tunable constants shared by the simulation and the painter.
export const VIEW = { width: 960, height: 600, ground: 470 };
export const STEP = 1 / 60;
export const TURKEY = {
  x: 230, width: 46, height: 54, speed: 268, jump: 560, gravity: 1680,
  lives: 3, dashCost: 4, dashSpeed: 560, dashTime: 0.34, invuln: 1.1,
};
export const FARMER = { width: 44, height: 60, speed: 196, catch: 46 };
export const STAGES = [
  { name: 'FARMYARD', length: 2600, sky: ['#f6b95d', '#ef8e4b'], ground: '#7c9a3e', accent: '#d9c273' },
  { name: 'THE BARN', length: 3000, sky: ['#b7633e', '#7d3d31'], ground: '#6d4a35', accent: '#c38b53' },
  { name: 'THE KITCHEN', length: 3400, sky: ['#5e7480', '#384b5a'], ground: '#b8a89a', accent: '#e6d4b0' },
];
export const SCORE_PER_CORN = 25;
export const SCORE_PER_METRE = 2;
export const CORN_GOAL = 12;
export const MAX_DISTANCE = STAGES.reduce((sum, s) => sum + s.length, 0);
