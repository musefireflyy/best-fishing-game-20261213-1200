// Boot and the game loop. The canvas is a fixed 1280x720 stage scaled by
// CSS to fit the window, so screenshots and play see the identical lake.

import { playEvents, unlockAudio } from './audio.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, update } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = 1280;
canvas.height = 720;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(world, shot);

// Remember the best day's basket between visits (guarded: file:// may deny).
try {
  world.bestDayValue = Number(localStorage.getItem('lantern-tide-best')) || 0;
} catch { world.bestDayValue = 0; }
let savedBest = world.bestDayValue;

attachInput(canvas, world, { onFirstGesture: unlockAudio });

// Handles for automated playtests and screenshot tooling; harmless in play.
window.__world = world;
window.__shotReady = true;

let last = performance.now();
let statusT = 0;
// Returning to a backgrounded tab must not teleport the day away:
// the clock restarts from the moment the lake is visible again.
document.addEventListener('visibilitychange', () => {
  last = performance.now();
});
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  // Screenshot scenes hold still so the render is the staged moment.
  if (!shot) update(world, dt);
  else world.t += dt * 0.25;
  playEvents(world);
  draw(ctx, world);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 0.6;
    if (status.textContent !== world.status) status.textContent = world.status;
    if (world.bestDayValue > savedBest) {
      savedBest = world.bestDayValue;
      try { localStorage.setItem('lantern-tide-best', String(savedBest)); } catch { /* private mode */ }
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
