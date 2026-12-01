// Mira's Hollow — main.js: the page's entry point.
// Owns the canvas, the clock and the loop; the rules live in world.js, the
// drawing in render.js, the clicks in input.js. ?shot=<name>&seed=<n> stages
// one of the screenshot scenes instead of a fresh game.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { drawGame } from './render.js';
import { handleClick, handleKey } from './input.js';
import { freshWorld, stepWorld } from './world.js';
import { SHOT_NAMES, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 20261201;
const world = freshWorld(seed);
const shot = params.get('shot');
let frozen = false;
if (shot && SHOT_NAMES.includes(shot)) {
  stageShot(shot, world);
  frozen = true;
}

canvas.addEventListener('click', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
  const y = ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
  handleClick(world, x, y);
  announce();
});
window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key.startsWith('Arrow')) event.preventDefault();
  if (handleKey(world, event.key)) announce();
});

function announce() {
  if (!status) return;
  const s = world.season;
  status.textContent = s.over
    ? `Season over. ${world.coins} coins in the purse.`
    : `Day ${s.day} of 21, ${s.weather}, ${world.coins} coins. ${world.message}`;
}

let last = performance.now();
let start = last;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!frozen) stepWorld(world, dt);
  drawGame(ctx, world, (now - start) / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
