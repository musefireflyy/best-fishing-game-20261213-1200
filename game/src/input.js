// Keyboard and mouse, translated into the world's action verbs.
// Space and the mouse button are the same finger: charge, hook, reel.

import { SCENE_W } from './config.js';
import { SHOP_CARD, shopRowY } from './render.js';
import {
  adjustDepth, buyRow, changeSpot, chooseBait, keepCatch, pressAction,
  reelInEmpty, releaseAction, shopRows,
} from './world.js';

export function attachInput(canvas, world, { onFirstGesture } = {}) {
  const toGame = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    world.mouse = p;
    if (world.screen === 'playing' && (world.phase === 'aim' || world.phase === 'charge')) {
      const dx = p.x - 322;
      const dy = p.y - 312;
      // Aim lives in the up-and-out quadrant; clamp so casts stay sane.
      world.aimAngle = Math.max(-1.25, Math.min(-0.12, Math.atan2(dy, Math.max(60, dx))));
    }
    if (world.screen === 'shop') {
      shopRows(world).forEach((_, i) => {
        if (Math.abs(p.y - shopRowY(i)) < 26 && p.x > SHOP_CARD.x && p.x < SHOP_CARD.x + SHOP_CARD.w) {
          world.shopCursor = i;
        }
      });
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    onFirstGesture?.();
    const p = toGame(event);
    if (world.screen === 'shop') {
      const row = shopRows(world).findIndex((_, i) => Math.abs(p.y - shopRowY(i)) < 26);
      if (row >= 0 && p.x > SHOP_CARD.x && p.x < SHOP_CARD.x + SHOP_CARD.w) {
        world.shopCursor = row;
        buyRow(world, row);
      }
      return;
    }
    if (p.x > SCENE_W && world.screen === 'playing') return; // panel is read-only
    pressAction(world);
  });

  window.addEventListener('pointerup', () => releaseAction(world));
  canvas.addEventListener('pointerleave', () => releaseAction(world));

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    onFirstGesture?.();

    if (key === 'm') { world.muted = !world.muted; return; }

    if (world.screen === 'shop') {
      if (key === 'arrowup' || key === 'w') world.shopCursor = (world.shopCursor + shopRows(world).length - 1) % shopRows(world).length;
      else if (key === 'arrowdown' || key === 's') world.shopCursor = (world.shopCursor + 1) % shopRows(world).length;
      else if (key === 'enter' || key === ' ') buyRow(world, world.shopCursor);
      else if (key === 'b' || key === 'escape' || key === 'l') world.screen = 'playing';
      return;
    }

    if (key === 'p' && world.screen === 'playing') { world.paused = !world.paused; return; }
    if (world.paused) { if (key === 'enter' || key === ' ') world.paused = false; return; }

    if (key === ' ' || key === 'enter') { pressAction(world); return; }
    if (world.screen !== 'playing') return;

    if (key === '1') chooseBait(world, 0);
    else if (key === '2') chooseBait(world, 1);
    else if (key === '3') chooseBait(world, 2);
    else if (key === 'q') changeSpot(world, -1);
    else if (key === 'e') changeSpot(world, 1);
    else if (key === 'arrowup' || key === 'w') adjustDepth(world, -0.14);
    else if (key === 'arrowdown' || key === 's') adjustDepth(world, 0.14);
    else if (key === 'arrowleft' || key === 'a') world.aimAngle = Math.max(-1.25, world.aimAngle - 0.06);
    else if (key === 'arrowright' || key === 'd') world.aimAngle = Math.min(-0.12, world.aimAngle + 0.06);
    else if (key === 'r') reelInEmpty(world);
    else if (key === 'x' && world.phase === 'caught') keepCatch(world, true);
    else if ((key === 'b' || key === 'l') && world.phase !== 'reel' && world.phase !== 'caught') {
      world.screen = 'shop';
      world.shopCursor = 0;
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') releaseAction(world);
  });
}
