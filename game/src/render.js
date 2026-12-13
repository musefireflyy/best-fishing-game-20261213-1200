// All art is drawn in code on one 1280x720 canvas: dusk sky, layered hills,
// a lantern pier, living water, ten fish species and the market log panel.
// Nothing is loaded — no images, no fonts, no network.

import { BAITS, H, PIER_Y, RARITY_COLOR, RARITY_LABEL, SCENE_W, SPECIES, SPOTS, UPGRADES, W, WATER_Y, quotaForDay, speciesById } from './config.js';
import { clamp, hash01, lerp } from './random.js';
import { bait, dayProgress, lurePos, shopRows, spot } from './world.js';

export const PANEL_X = SCENE_W;
export const SHOP_CARD = { x: 150, y: 104, w: 660, h: 512 };
export const shopRowY = (i) => SHOP_CARD.y + 118 + i * 58;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, { size = 16, color = '#fff', bold = false, align = 'left', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px system-ui, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function wrap(ctx, str, x, y, maxWidth, size, color, lineHeight = size * 1.35) {
  ctx.save();
  ctx.font = `${size}px system-ui, "Segoe UI", sans-serif`;
  const words = str.split(' ');
  let line = ''; let yy = y;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) {
      text(ctx, line, x, yy, { size, color });
      line = word; yy += lineHeight;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) text(ctx, line, x, yy, { size, color });
  ctx.restore();
  return yy;
}

function mix(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], t))).join(',')})`;
}

// --- scenery ---------------------------------------------------------------

function drawSky(ctx, world) {
  const s = spot(world);
  const p = dayProgress(world);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, mix(s.sky[0], '#0b1026', p * 0.75));
  grad.addColorStop(0.55, mix(s.sky[1], '#3d348b', p * 0.65));
  grad.addColorStop(1, mix(s.sky[2], '#e07a5f', p * 0.45));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, WATER_Y + 2);

  // Stars fade in as the shift darkens.
  for (let i = 0; i < 90; i++) {
    const x = hash01(i * 3 + 1) * SCENE_W;
    const y = hash01(i * 3 + 2) * 190;
    const tw = 0.5 + 0.5 * Math.sin(world.t * 2 + i);
    ctx.fillStyle = `rgba(255,255,240,${(0.12 + p * 0.75) * tw})`;
    ctx.fillRect(x, y, hash01(i) > 0.85 ? 2.4 : 1.4, 1.4);
  }

  // The sun sinks; a pale moon takes its shift.
  const sunX = lerp(760, 620, p);
  const sunY = lerp(120, WATER_Y - 18, p);
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,214,120,0.85)');
  glow.addColorStop(0.35, 'rgba(255,170,110,0.35)');
  glow.addColorStop(1, 'rgba(255,170,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = mix('#ffe9a8', '#ff9d7a', p);
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,241,222,0.92)';
  ctx.beginPath(); ctx.arc(500 + p * 70, 66, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mix(s.sky[0], '#0b1026', p * 0.75);
  ctx.beginPath(); ctx.arc(510 + p * 70, 60, 17, 0, Math.PI * 2); ctx.fill();

  // Slow clouds, three depths.
  for (let i = 0; i < 9; i++) {
    const speed = 4 + hash01(i * 7) * 7;
    const x = ((hash01(i * 11) * 1100 + world.t * speed) % 1120) - 90;
    const y = 42 + hash01(i * 13) * 150;
    const w = 90 + hash01(i * 17) * 130;
    ctx.fillStyle = `rgba(255,235,225,${0.16 + hash01(i) * 0.16})`;
    for (const [dx, dy, r] of [[0, 0, 0.32], [0.32, -0.1, 0.42], [0.66, 0.02, 0.34], [0.45, 0.12, 0.38]]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * w, y + dy * w * 0.4, r * w, r * w * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hills and a small lighthouse that minds its own business.
  hillLayer(ctx, 238, 58, mix('#3d5a80', '#141b33', p * 0.7), 5, 1.7);
  hillLayer(ctx, 282, 44, mix('#2a4a6b', '#0e1526', p * 0.7), 9, 4.2);
  drawLighthouse(ctx, world, 862, 196);
  // Birds heading home.
  ctx.strokeStyle = 'rgba(20,30,50,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((world.t * 26 + i * 150) % 1150) - 80;
    const by = 92 + i * 17 + Math.sin(world.t * 2 + i) * 5;
    const flap = Math.sin(world.t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 9, by + flap);
    ctx.stroke();
  }
}

function hillLayer(ctx, baseY, amp, color, seed, freq) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= SCENE_W; x += 16) {
    const y = baseY - Math.abs(Math.sin(x / 190 * freq + seed)) * amp - hash01(Math.floor(x / 64) + seed * 31) * 12;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(SCENE_W, WATER_Y);
  ctx.closePath(); ctx.fill();
  // Pine silhouettes on the ridge.
  ctx.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const x = hash01(i * 19 + seed) * SCENE_W;
    const y = baseY - Math.abs(Math.sin(x / 190 * freq + seed)) * amp - 4;
    const hgt = 16 + hash01(i * 23) * 20;
    ctx.beginPath();
    ctx.moveTo(x, y - hgt); ctx.lineTo(x - 6, y); ctx.lineTo(x + 6, y);
    ctx.closePath(); ctx.fill();
  }
}

function drawLighthouse(ctx, world, x, y) {
  ctx.fillStyle = '#22314d';
  ctx.beginPath(); ctx.ellipse(x + 14, y + 96, 58, 20, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#e8e3d8' : '#c75146';
    const wTop = 17 - i * 1.6; const wBot = 19 - i * 1.6;
    ctx.beginPath();
    ctx.moveTo(x - wBot, y + 92 - i * 21); ctx.lineTo(x + wBot, y + 92 - i * 21);
    ctx.lineTo(x + wTop, y + 71 - i * 21); ctx.lineTo(x - wTop, y + 71 - i * 21);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#22314d';
  ctx.fillRect(x - 13, y - 2, 26, 16);
  ctx.beginPath(); ctx.moveTo(x - 16, y - 2); ctx.lineTo(x, y - 20); ctx.lineTo(x + 16, y - 2); ctx.closePath(); ctx.fill();
  const sweep = 0.5 + 0.5 * Math.sin(world.t * 0.45);
  const beam = ctx.createLinearGradient(x, y + 6, x - 300, y + 60);
  beam.addColorStop(0, `rgba(255,240,180,${0.28 + sweep * 0.2})`);
  beam.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 2); ctx.lineTo(x - 310, y - 26 + sweep * 70); ctx.lineTo(x - 310, y + 66 + sweep * 70);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x, y + 6, 6, 0, Math.PI * 2); ctx.fill();
}

function drawWater(ctx, world) {
  const s = spot(world);
  const p = dayProgress(world);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, mix(s.water[0], '#1d4e6e', p * 0.4));
  grad.addColorStop(0.45, s.water[1]);
  grad.addColorStop(1, s.water[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, SCENE_W, H - WATER_Y);

  // Sun glitter path.
  const sunX = lerp(760, 620, p);
  for (let i = 0; i < 46; i++) {
    const yy = WATER_Y + 8 + i * 8.4;
    const spread = 26 + i * 3.4;
    const xx = sunX + Math.sin(world.t * 1.6 + i * 1.9) * spread * 0.55 + (hash01(i * 7) - 0.5) * spread;
    const w = 14 + hash01(i * 3) * 42 * (1 - i / 60);
    ctx.fillStyle = `rgba(255,205,130,${0.24 * (1 - i / 52)})`;
    rr(ctx, xx - w / 2, yy, w, 2.6, 1.3); ctx.fill();
  }
  // Light rays slanting into the deep.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 92 + Math.sin(world.t * 0.4 + i) * 14;
    const ray = ctx.createLinearGradient(x, WATER_Y, x + 90, H);
    ray.addColorStop(0, 'rgba(170,225,255,0.10)');
    ray.addColorStop(1, 'rgba(170,225,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 34, WATER_Y); ctx.lineTo(x + 130, H); ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Lake floor: rocks, kelp and shells.
  ctx.fillStyle = 'rgba(4,18,30,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= SCENE_W; x += 24) ctx.lineTo(x, H - 26 - hash01(x / 24 + 40) * 30);
  ctx.lineTo(SCENE_W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 22; i++) {
    const x = 350 + hash01(i * 29) * (SCENE_W - 380);
    const base = H - 18 - hash01(i * 31) * 22;
    const sway = Math.sin(world.t * 1.1 + i * 1.3) * 9;
    ctx.strokeStyle = i % 3 ? 'rgba(46,160,120,0.55)' : 'rgba(110,200,160,0.5)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway, base - 42, x + sway * 1.7, base - 74 - hash01(i) * 40);
    ctx.stroke();
  }
  for (let i = 0; i < 14; i++) {
    const x = 360 + hash01(i * 37) * (SCENE_W - 400);
    const y = H - 14 - hash01(i * 41) * 26;
    ctx.fillStyle = 'rgba(120,140,160,0.5)';
    ctx.beginPath(); ctx.ellipse(x, y, 16 + hash01(i) * 22, 8 + hash01(i * 2) * 7, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Surface wavelets.
  ctx.strokeStyle = 'rgba(220,245,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const x = ((hash01(i * 43) * SCENE_W + world.t * (9 + hash01(i) * 14)) % (SCENE_W + 60)) - 30;
    const y = WATER_Y + 3 + hash01(i * 47) * 16;
    const w = 16 + hash01(i * 53) * 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 3.4, x + w, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,250,255,0.75)';
  ctx.fillRect(0, WATER_Y - 1, SCENE_W, 2);
}

// --- fish ------------------------------------------------------------------

export function drawFishShape(ctx, species, x, y, scale, dir, phase, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(phase) * 0.32;
  const long = species.id === 'eel' ? 1.55 : species.id === 'pike' ? 1.3 : 1;
  // Tail.
  ctx.fillStyle = species.fin;
  ctx.save();
  ctx.translate(-30 * long, 0); ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(4, 0); ctx.lineTo(-20, -15); ctx.lineTo(-14, 0); ctx.lineTo(-20, 15);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -18, 0, 18);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(0.72, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-34 * long, 0);
  ctx.quadraticCurveTo(-12 * long, -19, 14 * long, -14);
  ctx.quadraticCurveTo(34 * long, -6, 38 * long, 0);
  ctx.quadraticCurveTo(34 * long, 7, 14 * long, 14);
  ctx.quadraticCurveTo(-12 * long, 19, -34 * long, 0);
  ctx.fill();
  // Markings by species.
  ctx.save();
  ctx.clip();
  if (['trout', 'koi', 'golden', 'sturgeon'].includes(species.id)) {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = alpha * 0.75;
      ctx.beginPath();
      ctx.ellipse(-22 + i * 9 * long, Math.sin(i * 2.4) * 8, 4.6, 3.4, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (['perch', 'pike', 'dace'].includes(species.id)) {
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(-18 + i * 13 * long, -18, 5, 36);
  }
  if (species.id === 'golden' || species.id === 'sturgeon') {
    ctx.fillStyle = '#fff7cc';
    for (let i = 0; i < 9; i++) {
      ctx.globalAlpha = alpha * (0.5 + 0.5 * Math.sin(phase * 2 + i * 2));
      ctx.beginPath(); ctx.arc(-26 + i * 7.5 * long, Math.cos(i * 1.8) * 9, 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // Dorsal + side fins.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-8, -14); ctx.quadraticCurveTo(4, -26, 14, -13); ctx.quadraticCurveTo(2, -10, -8, -14);
  ctx.fill();
  ctx.save();
  ctx.translate(8, 7); ctx.rotate(0.5 + Math.sin(phase * 1.4) * 0.35);
  ctx.beginPath(); ctx.ellipse(0, 7, 5, 10, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Catfish whiskers / eel ribbon feel.
  if (species.id === 'catfish') {
    ctx.strokeStyle = species.belly; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const dy of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(36, dy);
      ctx.quadraticCurveTo(52, dy * 2.4 + Math.sin(phase + dy) * 3, 62, dy * 3.4);
      ctx.stroke();
    }
  }
  // Eye + mouth.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(26 * long, -4, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(27.4 * long, -4, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,46,0.65)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(34 * long, 3, 4, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawFish(ctx, world) {
  for (const f of world.fish) {
    const depthShade = clamp((f.y - WATER_Y) / 360, 0, 1);
    drawFishShape(ctx, f.species, f.x, f.y, f.scale, f.dir, f.phase, 1 - depthShade * 0.28);
    if (f.state === 'curious') {
      text(ctx, f.interest > 0.55 ? '!' : '?', f.x, f.y - 34 * f.scale, {
        size: f.interest > 0.55 ? 24 : 18, bold: true,
        color: f.interest > 0.55 ? '#ffd60a' : '#cfefff', align: 'center',
      });
    }
    if (f.species.rarity >= 5) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(world.t * 4 + f.phase);
      ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 52 * f.scale, 24 * f.scale, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }
}

// --- pier, fisher, rod -----------------------------------------------------

function rodTip(world) {
  const bend = world.rodBend;
  const chargePull = world.phase === 'charge' ? world.power / 100 : 0;
  return {
    x: 322 - bend * 26 - chargePull * 20,
    y: 312 + bend * 44 - chargePull * 26 + Math.sin(world.t * 1.8) * 1.6,
  };
}

function drawPierAndFisher(ctx, world) {
  // Posts down into the water.
  for (const px of [36, 128, 220, 312]) {
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(px, PIER_Y, 17, 190);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fillRect(px, PIER_Y, 4, 190);
    ctx.strokeStyle = 'rgba(220,245,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(px + 8, WATER_Y + 118, 20, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Deck planks.
  for (let i = 0; i < 9; i++) {
    const x = i * 40 - 6;
    ctx.fillStyle = i % 2 ? '#7a5638' : '#8a6544';
    rr(ctx, x, PIER_Y - 14, 38, 16, 3); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + 3, PIER_Y - 3, 32, 2);
  }
  ctx.fillStyle = '#5d412c';
  ctx.fillRect(0, PIER_Y + 2, 352, 10);
  // Rope rail + hanging lanterns.
  ctx.strokeStyle = 'rgba(230,210,180,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(8, PIER_Y - 86);
  ctx.quadraticCurveTo(170, PIER_Y - 62, 338, PIER_Y - 88);
  ctx.stroke();
  for (const px of [12, 168, 332]) {
    ctx.fillStyle = '#4a3428';
    ctx.fillRect(px - 4, PIER_Y - 92, 9, 80);
  }
  for (const [lx, hue] of [[88, '#ffb703'], [250, '#ff8fa3']]) {
    const sway = Math.sin(world.t * 1.4 + lx) * 4;
    const ly = PIER_Y - 58 + Math.abs(sway) * 0.4;
    ctx.strokeStyle = 'rgba(40,28,20,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, PIER_Y - 76); ctx.lineTo(lx + sway, ly - 14); ctx.stroke();
    const glow = ctx.createRadialGradient(lx + sway, ly, 2, lx + sway, ly, 54);
    glow.addColorStop(0, 'rgba(255,205,110,0.55)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx + sway - 56, ly - 56, 112, 112);
    ctx.fillStyle = hue;
    ctx.beginPath(); ctx.ellipse(lx + sway, ly, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,20,0.55)'; ctx.lineWidth = 1.4;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.ellipse(lx + sway + dx * 0.4, ly, Math.max(2, 13 - Math.abs(dx)), 16, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#7a3b1e';
    ctx.fillRect(lx + sway - 7, ly - 19, 14, 5);
    ctx.fillRect(lx + sway - 7, ly + 14, 14, 5);
  }
  // Basket + bucket beside the fisher, fuller as the day pays.
  const fill = clamp(world.basket.length / 8, 0, 1);
  ctx.fillStyle = '#a9743f';
  ctx.beginPath();
  ctx.moveTo(196, PIER_Y - 14); ctx.lineTo(208, PIER_Y - 52); ctx.lineTo(252, PIER_Y - 52); ctx.lineTo(264, PIER_Y - 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,55,25,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(202 + i * 3, PIER_Y - 24 - i * 11); ctx.lineTo(258 - i * 3, PIER_Y - 24 - i * 11); ctx.stroke();
  }
  if (fill > 0) {
    const top = world.basket[world.basket.length - 1];
    if (top && !top.junk) drawFishShape(ctx, top.species, 230, PIER_Y - 56, 0.42, 1, world.t * 6);
    text(ctx, `${world.basket.length}`, 230, PIER_Y - 30, { size: 17, bold: true, color: '#fff3d6', align: 'center' });
  }
  ctx.fillStyle = '#5b7a99';
  ctx.beginPath();
  ctx.moveTo(116, PIER_Y - 14); ctx.lineTo(122, PIER_Y - 46); ctx.lineTo(152, PIER_Y - 46); ctx.lineTo(158, PIER_Y - 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fd8ef';
  ctx.beginPath(); ctx.ellipse(137, PIER_Y - 46, 15, 4, 0, 0, Math.PI * 2); ctx.fill();

  return drawFisher(ctx, world);
}

function drawFisher(ctx, world) {
  const lean = world.fisherLean * 0.16 + (world.phase === 'reel' ? -world.rodBend * 0.12 : 0);
  const bob = Math.sin(world.t * 2.1) * 1.6;
  ctx.save();
  ctx.translate(272, PIER_Y - 14 + bob);
  ctx.rotate(lean);
  // Legs + boots.
  ctx.strokeStyle = '#2f3e55'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-12, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -52); ctx.lineTo(16, -4); ctx.stroke();
  ctx.fillStyle = '#3b2a20';
  rr(ctx, -24, -8, 20, 8, 3); ctx.fill();
  rr(ctx, 8, -8, 20, 8, 3); ctx.fill();
  // Coat.
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, '#e07a5f'); coat.addColorStop(1, '#b84e38');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-17, -46); ctx.quadraticCurveTo(-21, -96, -11, -114);
  ctx.lineTo(15, -114); ctx.quadraticCurveTo(23, -92, 19, -46);
  ctx.quadraticCurveTo(0, -38, -17, -46);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.fillRect(-3, -112, 6, 62);
  // Scarf tails in the lake breeze.
  ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-8, -108);
  ctx.quadraticCurveTo(-30, -102 + Math.sin(world.t * 3) * 4, -42, -88 + Math.sin(world.t * 3.4) * 6);
  ctx.stroke();
  // Head + hat.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(3, -128, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a3428';
  ctx.beginPath(); ctx.arc(-2, -134, 13, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath(); ctx.ellipse(3, -140, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(1, -146, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10202e';
  ctx.beginPath(); ctx.arc(12, -127, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,40,0.8)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(11, -120, 4.5, 0.2, 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,140,0.55)';
  ctx.beginPath(); ctx.ellipse(15, -121, 4.5, 3, 0, 0, Math.PI * 2); ctx.fill();
  // Arms reaching to the rod handle.
  const tip = rodTip(world);
  const handX = 34; const handY = -88;
  ctx.strokeStyle = '#c65a40'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(10, -104); ctx.quadraticCurveTo(26, -96, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -98); ctx.quadraticCurveTo(20, -84, handX - 8, handY + 9); ctx.stroke();
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod, bent by charge and by whatever is arguing underwater.
  const handle = { x: 306, y: PIER_Y - 102 + bob };
  const tipNow = rodTip(world);
  ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(handle.x - 16, handle.y + 12); ctx.lineTo(handle.x, handle.y); ctx.stroke();
  ctx.strokeStyle = '#8a6544'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(handle.x, handle.y);
  ctx.quadraticCurveTo((handle.x + tipNow.x) / 2 + 8, (handle.y + tipNow.y) / 2 - 16, tipNow.x, tipNow.y);
  ctx.stroke();
  // Reel spool.
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath(); ctx.arc(handle.x - 2, handle.y + 9, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b7a99';
  ctx.beginPath(); ctx.arc(handle.x - 2, handle.y + 9, 3, 0, Math.PI * 2); ctx.fill();
  return tipNow;
}

// --- line, bobber, lure ----------------------------------------------------

function drawLine(ctx, world, tip) {
  const b = world.bobber;
  ctx.lineCap = 'round';
  if (world.phase === 'reel' && world.hooked) {
    const f = world.hooked;
    const tension = world.reel?.tension ?? 0;
    ctx.strokeStyle = tension > 78 ? 'rgba(255,90,90,0.95)' : 'rgba(245,250,255,0.9)';
    ctx.lineWidth = tension > 78 ? 2.6 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = clamp(46 - tension * 0.5, 2, 46);
    ctx.quadraticCurveTo((tip.x + f.x) / 2, Math.max(tip.y, f.y) + sag, f.x + 30 * f.dir * f.scale, f.y - 2);
    ctx.stroke();
    return;
  }
  if (!b) {
    // Idle line: lure dangling from the rod tip, swaying.
    const sway = Math.sin(world.t * 1.7) * 7;
    ctx.strokeStyle = 'rgba(245,250,255,0.75)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + 4 + sway, tip.y + 44); ctx.stroke();
    drawLure(ctx, world, tip.x + 4 + sway, tip.y + 48);
    return;
  }
  ctx.strokeStyle = 'rgba(245,250,255,0.9)'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (world.phase === 'fly') ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 26, b.x, b.y);
  else ctx.quadraticCurveTo((tip.x + b.x) / 2, WATER_Y - 34, b.x, b.y - 4);
  ctx.stroke();
  if (b.landed) {
    const lure = lurePos(world);
    ctx.strokeStyle = 'rgba(220,245,255,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + 4);
    ctx.quadraticCurveTo(b.x + Math.sin(world.t * 2) * 6, (b.y + lure.y) / 2, lure.x, lure.y);
    ctx.stroke();
    drawLure(ctx, world, lure.x, lure.y);
    // Depth gauge beside the line.
    ctx.fillStyle = 'rgba(6,24,40,0.55)';
    rr(ctx, b.x + 16, WATER_Y + 30, 9, 300, 4); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    rr(ctx, b.x + 16, WATER_Y + 30 + world.lureDepth * 292, 9, 8, 4); ctx.fill();
    text(ctx, '↑↓ depth', b.x + 34, WATER_Y + 42, { size: 12, color: '#cfefff' });
  }
  // Bobber.
  const bobY = b.landed ? b.y + Math.sin(world.t * 3.2) * 2.6 : b.y;
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(b.x, bobY, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath(); ctx.arc(b.x, bobY, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(16,32,46,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(b.x, bobY, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.fillRect(b.x - 1.6, bobY - 15, 3.2, 8);
}

function drawLure(ctx, world, x, y) {
  const b = bait(world);
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 30);
  glow.addColorStop(0, 'rgba(255,240,180,0.65)');
  glow.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 32, y - 32, 64, 64);
  ctx.fillStyle = b.color;
  ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 7, y + 5, 5, -0.4, 2.4); ctx.stroke();
  if (b.id !== 'crumb') {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = `rgba(255,246,190,${0.5 + 0.4 * Math.sin(world.t * 5 + i * 2)})`;
      ctx.beginPath();
      ctx.arc(x + Math.sin(world.t * 2 + i * 2.1) * 15, y + Math.cos(world.t * 2.6 + i) * 11, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawAim(ctx, world, tip) {
  if (world.screen !== 'playing') return;
  if (world.phase === 'aim' || world.phase === 'charge') {
    const power = world.phase === 'charge' ? 340 + world.power * 5.4 + world.upgrades.rod * 36 : 560;
    let x = tip.x; let y = tip.y;
    let vx = Math.cos(world.aimAngle) * power;
    let vy = Math.sin(world.aimAngle) * power;
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    for (let i = 0; i < 34; i++) {
      vy += 620 * 0.055; x += vx * 0.055; y += vy * 0.055;
      if (y > WATER_Y) break;
      if (i % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 3.2 - i * 0.05, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(255,214,10,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(clamp(x, 350, SCENE_W - 24), WATER_Y + 7, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  if (world.phase === 'charge') {
    const bx = 356; const by = 560;
    ctx.fillStyle = 'rgba(6,24,40,0.72)';
    rr(ctx, bx - 8, by - 34, 316, 64, 12); ctx.fill();
    text(ctx, 'CAST POWER — release to throw!', bx, by - 16, { size: 14, bold: true, color: '#ffe9a8' });
    const grad = ctx.createLinearGradient(bx, 0, bx + 300, 0);
    grad.addColorStop(0, '#7fd4a8'); grad.addColorStop(0.65, '#ffd60a'); grad.addColorStop(1, '#ff7b54');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, bx, by, 300, 16, 8); ctx.fill();
    ctx.fillStyle = grad;
    rr(ctx, bx, by, 300 * world.power / 100, 16, 8); ctx.fill();
  }
}

// --- HUD + panel -----------------------------------------------------------

function chip(ctx, x, y, label, value, color = '#ffe9a8') {
  ctx.fillStyle = 'rgba(6,24,40,0.66)';
  const w = 26 + ctx.measureText(`${label} ${value}`).width + 34;
  rr(ctx, x, y, w, 34, 10); ctx.fill();
  text(ctx, label, x + 12, y + 17, { size: 12, bold: true, color: '#9fd8ef' });
  text(ctx, value, x + 14 + ctx.measureText(label).width + 8, y + 17, { size: 16, bold: true, color });
  return w;
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.font = '700 16px system-ui, sans-serif';
  let x = 16;
  x += chip(ctx, x, 14, `DAY ${world.day}`, `${Math.ceil(world.dayTime)}s`) + 8;
  x += chip(ctx, x, 14, 'QUOTA', `${world.basketValue}/${world.quota}`) + 8;
  chip(ctx, x, 14, 'CAUGHT', `${world.caughtToday}`, '#9fe870');
  // Dusk progress bar.
  ctx.fillStyle = 'rgba(6,24,40,0.66)';
  rr(ctx, 16, 56, 300, 12, 6); ctx.fill();
  const grad = ctx.createLinearGradient(16, 0, 316, 0);
  grad.addColorStop(0, '#ffd9a0'); grad.addColorStop(0.6, '#e88ca0'); grad.addColorStop(1, '#3d348b');
  ctx.fillStyle = grad;
  rr(ctx, 16, 56, 300 * dayProgress(world), 12, 6); ctx.fill();
  text(ctx, spot(world).name, 16, 86, { size: 15, bold: true, color: '#fff3d6' });
  text(ctx, 'Q / E spot · B shop · L log', 16, 106, { size: 12, color: '#cfefff', alpha: 0.9 });
  ctx.restore();

  // Phase prompt, always telling the player the next verb.
  const prompts = {
    aim: 'Mouse aims · HOLD Space / click to charge the cast',
    charge: 'Release to cast!',
    fly: 'Away it goes…',
    wait: 'Wait for the bite… ↑↓ sets lure depth · R reels in',
    bite: 'BITE! Press Space / click NOW!',
    reel: world.reel?.running ? 'IT RUNS — ease off! (release)' : 'HOLD to reel it in!',
    caught: 'Enter / click to keep · X to release',
  };
  if (world.screen === 'playing' && prompts[world.phase] && world.phase !== 'reel') {
    const label = prompts[world.phase];
    ctx.font = '700 17px system-ui, sans-serif';
    const w = ctx.measureText(label).width + 36;
    ctx.fillStyle = world.phase === 'bite' ? 'rgba(190,40,40,0.88)' : 'rgba(6,24,40,0.72)';
    rr(ctx, SCENE_W / 2 - w / 2, H - 52, w, 38, 12); ctx.fill();
    text(ctx, label, SCENE_W / 2, H - 33, { size: 17, bold: true, color: '#fff8ec', align: 'center' });
  }
  if (world.phase === 'bite') {
    const pulse = 1 + Math.sin(world.t * 18) * 0.16;
    ctx.save();
    ctx.translate(world.bobber?.x ?? 640, WATER_Y - 64);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '!', 0, 2, { size: 36, bold: true, color: '#fff', align: 'center' });
    ctx.restore();
  }
  if (world.messageT > 0 && world.screen === 'playing') {
    ctx.font = '15px system-ui, sans-serif';
    const w = Math.min(760, ctx.measureText(world.message).width + 34);
    ctx.fillStyle = 'rgba(10,34,54,0.82)';
    rr(ctx, SCENE_W / 2 - w / 2, 118, w, 34, 10); ctx.fill();
    text(ctx, world.message, SCENE_W / 2, 135, { size: 15, color: '#eaf7ff', align: 'center' });
  }
}

function drawReelBars(ctx, world) {
  if (world.phase !== 'reel' || !world.reel) return;
  const reel = world.reel;
  const bx = 386; const bw = 500;
  ctx.fillStyle = 'rgba(6,24,40,0.8)';
  rr(ctx, bx - 16, 596, bw + 32, 84, 14); ctx.fill();
  text(ctx, world.hooked.species.name.toUpperCase(), bx, 614, { size: 15, bold: true, color: '#ffe9a8' });
  text(ctx, reel.running ? 'RUNNING!' : 'TIRED — REEL!', bx + bw, 614, {
    size: 15, bold: true, color: reel.running ? '#ff8fa3' : '#9fe870', align: 'right',
  });
  // Tension with a green sweet zone and a red snap zone.
  text(ctx, 'TENSION', bx, 636, { size: 11, bold: true, color: '#9fd8ef' });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, bx + 76, 628, bw - 76, 15, 7); ctx.fill();
  ctx.fillStyle = 'rgba(127,212,168,0.55)';
  rr(ctx, bx + 76 + (bw - 76) * 0.3, 628, (bw - 76) * 0.42, 15, 7); ctx.fill();
  ctx.fillStyle = 'rgba(230,57,70,0.65)';
  rr(ctx, bx + 76 + (bw - 76) * 0.82, 628, (bw - 76) * 0.18, 15, 7); ctx.fill();
  const tx = bx + 76 + (bw - 76) * clamp(reel.tension / 100, 0, 1);
  ctx.fillStyle = reel.tension > 82 ? '#ff5964' : '#ffd60a';
  rr(ctx, tx - 5, 624, 10, 23, 4); ctx.fill();
  // Distance: fish icon crawling toward the pier.
  text(ctx, 'DISTANCE', bx, 662, { size: 11, bold: true, color: '#9fd8ef' });
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, bx + 76, 654, bw - 76, 13, 6); ctx.fill();
  ctx.fillStyle = '#6fc3ff';
  rr(ctx, bx + 76, 654, (bw - 76) * (1 - clamp(reel.distance / 100, 0, 1)), 13, 6); ctx.fill();
  drawFishShape(ctx, world.hooked.species, bx + 76 + (bw - 76) * clamp(reel.distance / 100, 0, 1), 660, 0.34, -1, world.t * 9);
  text(ctx, 'PIER', bx + 76, 682, { size: 10, bold: true, color: '#9fd8ef' });
  text(ctx, 'GONE', bx + bw, 682, { size: 10, bold: true, color: '#ff8fa3', align: 'right' });
}

function drawPanel(ctx, world) {
  const x = PANEL_X;
  const grad = ctx.createLinearGradient(x, 0, W, 0);
  grad.addColorStop(0, '#0d2438'); grad.addColorStop(1, '#081826');
  ctx.fillStyle = grad;
  ctx.fillRect(x, 0, W - x, H);
  ctx.fillStyle = '#e8b34b';
  ctx.fillRect(x, 0, 3, H);
  const px = x + 22;
  text(ctx, 'LANTERN TIDE', px, 34, { size: 25, bold: true, color: '#ffe9a8' });
  text(ctx, 'the dusk catch · market log', px, 60, { size: 13, color: '#9fd8ef' });

  // The day's worth, always on show.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  rr(ctx, px, 78, W - x - 44, 104, 12); ctx.fill();
  text(ctx, 'COINS', px + 16, 100, { size: 12, bold: true, color: '#9fd8ef' });
  text(ctx, `${world.coins}`, px + 16, 126, { size: 30, bold: true, color: '#ffd60a' });
  text(ctx, 'BASKET WORTH', px + 150, 100, { size: 12, bold: true, color: '#9fd8ef' });
  text(ctx, `${world.basketValue}`, px + 150, 126, { size: 30, bold: true, color: '#9fe870' });
  text(ctx, `caught today ${world.caughtToday} · quota ${world.quota} · streak ${world.streak}`, px + 16, 160, { size: 13, color: '#d7ecf7' });

  // Bait selector.
  text(ctx, 'BAIT  (1 · 2 · 3)', px, 206, { size: 12, bold: true, color: '#9fd8ef' });
  BAITS.forEach((b, i) => {
    const bx = px + i * 94;
    const active = world.baitIndex === i;
    ctx.fillStyle = active ? 'rgba(255,214,10,0.18)' : 'rgba(255,255,255,0.05)';
    rr(ctx, bx, 220, 88, 52, 10); ctx.fill();
    ctx.strokeStyle = active ? '#ffd60a' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = active ? 2.4 : 1.2;
    rr(ctx, bx, 220, 88, 52, 10); ctx.stroke();
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.ellipse(bx + 44, 238, 11, 7, 0.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, b.short, bx + 44, 258, { size: 10, bold: true, color: '#fff3d6', align: 'center' });
    const stock = b.id === 'crumb' ? '∞' : `${world.baitStock[b.id]}`;
    text(ctx, stock, bx + 78, 232, { size: 13, bold: true, color: '#ffd60a', align: 'right' });
  });

  // Gear tiers.
  text(ctx, 'GEAR  (B = shop)', px, 296, { size: 12, bold: true, color: '#9fd8ef' });
  UPGRADES.forEach((up, i) => {
    const y = 318 + i * 24;
    text(ctx, up.tiers[world.upgrades[up.id]], px, y, { size: 13.5, color: '#eaf7ff' });
    for (let t = 0; t < 4; t++) {
      ctx.fillStyle = t <= world.upgrades[up.id] ? '#ffd60a' : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(W - 92 + t * 17, y, 5, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Catch log — what the day was worth, fish by fish.
  text(ctx, 'CATCH LOG', px, 432, { size: 12, bold: true, color: '#9fd8ef' });
  text(ctx, `${world.seenSpecies.size}/${SPECIES.length} species`, W - 22, 432, { size: 12, color: '#9fd8ef', align: 'right' });
  if (world.log.length === 0) {
    wrap(ctx, 'Nothing yet. The first cast is always the bravest.', px, 458, 280, 13.5, '#b8d4e4');
  }
  world.log.slice(0, 6).forEach((entry, i) => {
    const y = 458 + i * 34;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)';
    rr(ctx, px, y - 14, W - x - 44, 30, 8); ctx.fill();
    ctx.fillStyle = RARITY_COLOR[entry.rarity];
    ctx.beginPath(); ctx.arc(px + 13, y, 5, 0, Math.PI * 2); ctx.fill();
    text(ctx, entry.name, px + 26, y - 5, { size: 13.5, bold: true, color: '#fff8ec' });
    text(ctx, entry.detail, px + 26, y + 9, { size: 11, color: '#9fd8ef' });
    text(ctx, `+${entry.value}`, W - 36, y, { size: 15, bold: true, color: '#ffd60a', align: 'right' });
  });

  text(ctx, 'Space/click cast·hook·reel   ↑↓ depth', px, H - 44, { size: 12, color: '#b8d4e4' });
  text(ctx, 'Q/E spot   B shop   P pause   M mute', px, H - 24, { size: 12, color: '#b8d4e4' });
}

// --- overlays --------------------------------------------------------------

function dimScene(ctx, alpha = 0.45) {
  ctx.fillStyle = `rgba(4,14,24,${alpha})`;
  ctx.fillRect(0, 0, SCENE_W, H);
}

function drawTitle(ctx, world) {
  dimScene(ctx, 0.34);
  const cx = SCENE_W / 2;
  ctx.fillStyle = 'rgba(7,24,40,0.86)';
  rr(ctx, cx - 340, 78, 680, 540, 22); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.4;
  rr(ctx, cx - 340, 78, 680, 540, 22); ctx.stroke();
  text(ctx, 'LANTERN TIDE', cx, 152, { size: 58, bold: true, color: '#ffe9a8', align: 'center' });
  text(ctx, '— the dusk catch —', cx, 196, { size: 20, color: '#ff8fa3', align: 'center' });
  wrap(ctx, 'One pier, three spots, ten species and a market that pays by the kilo. Cast into the dusk, hook the bite, and mind the tension — the big ones run.',
    cx - 290, 236, 580, 16.5, '#eaf7ff', 24);
  const rows = [
    ['Mouse + hold Space / click', 'aim, charge, cast'],
    ['↑ ↓', 'lure depth — deep water, big fish'],
    ['Space on the BITE!', 'hook it (early = perfect +25%)'],
    ['Hold / release', 'reel, but ease off when it runs'],
    ['1 2 3 · Q E · B', 'bait · fishing spot · dusk market'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 322 + i * 34;
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, cx - 290, y - 14, 580, 29, 8); ctx.fill();
    text(ctx, key, cx - 272, y, { size: 15, bold: true, color: '#ffd60a' });
    text(ctx, what, cx + 30, y, { size: 15, color: '#eaf7ff' });
  });
  const pulse = 0.75 + 0.25 * Math.sin(world.t * 4);
  text(ctx, 'Press ENTER or click to start Day 1', cx, 522, { size: 20, bold: true, color: '#9fe870', align: 'center', alpha: pulse });
  // Species parade along the card's foot.
  SPECIES.slice(0, 6).forEach((s, i) => {
    drawFishShape(ctx, s, cx - 250 + i * 100, 584, 0.62, 1, world.t * 5 + i);
  });
}

function drawCatchCard(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  dimScene(ctx, 0.38);
  const cx = SCENE_W / 2;
  ctx.fillStyle = 'rgba(7,24,40,0.92)';
  rr(ctx, cx - 300, 120, 600, 430, 22); ctx.fill();
  ctx.strokeStyle = c.junk ? '#b8c0c8' : RARITY_COLOR[c.species.rarity];
  ctx.lineWidth = 3;
  rr(ctx, cx - 300, 120, 600, 430, 22); ctx.stroke();
  text(ctx, c.junk ? 'NOT A FISH, BUT…' : c.isNew ? 'NEW SPECIES!' : 'CAUGHT!', cx, 162, {
    size: 30, bold: true, color: '#ffe9a8', align: 'center',
  });
  // Water tank the catch swims in.
  const tank = ctx.createLinearGradient(0, 196, 0, 356);
  tank.addColorStop(0, '#2e7fa8'); tank.addColorStop(1, '#0d2f4a');
  ctx.fillStyle = tank;
  rr(ctx, cx - 260, 196, 520, 160, 16); ctx.fill();
  ctx.save();
  rr(ctx, cx - 260, 196, 520, 160, 16); ctx.clip();
  for (let i = 0; i < 16; i++) {
    const bx = cx - 240 + hash01(i * 61) * 480;
    const by = 350 - ((world.t * 26 + hash01(i) * 160) % 160);
    ctx.strokeStyle = 'rgba(220,245,255,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(bx, by, 2.5 + hash01(i * 3) * 3.5, 0, Math.PI * 2); ctx.stroke();
  }
  if (c.junk) {
    ctx.fillStyle = c.junk.body;
    rr(ctx, cx - 46, 252, 92, 62, 10); ctx.fill();
    text(ctx, '?', cx, 284, { size: 44, bold: true, color: '#fff8ec', align: 'center' });
  } else {
    drawFishShape(ctx, c.species, cx, 278 + Math.sin(world.t * 2.4) * 7, 2.15, 1, world.t * 7);
  }
  ctx.restore();
  const name = c.junk ? c.junk.name : c.species.name;
  text(ctx, name, cx, 392, { size: 34, bold: true, color: '#fff8ec', align: 'center' });
  if (!c.junk) {
    text(ctx, `${'★'.repeat(c.species.rarity)}${'☆'.repeat(5 - c.species.rarity)}  ${RARITY_LABEL[c.species.rarity]}`, cx, 424, {
      size: 17, bold: true, color: RARITY_COLOR[c.species.rarity], align: 'center',
    });
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.cm} cm${c.perfect ? ' · perfect hook +25%' : ''}`, cx, 452, { size: 17, color: '#d7ecf7', align: 'center' });
  }
  text(ctx, c.junk ? c.junk.blurb : c.species.blurb, cx, 482, { size: 15, color: '#b8d4e4', align: 'center' });
  text(ctx, `Worth ${c.value} coins`, cx, 516, { size: 22, bold: true, color: '#ffd60a', align: 'center' });
  text(ctx, 'ENTER / click — keep it in the basket      X — release (+6s)', cx, 580, { size: 15, bold: true, color: '#9fe870', align: 'center' });
}

function drawShop(ctx, world) {
  dimScene(ctx, 0.52);
  const { x, y, w, h } = SHOP_CARD;
  ctx.fillStyle = 'rgba(7,24,40,0.95)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.4;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, 'THE DUSK MARKET', x + 34, y + 42, { size: 30, bold: true, color: '#ffe9a8' });
  text(ctx, `You have ${world.coins} coins · basket worth ${world.basketValue} (sells at dark)`, x + 34, y + 74, { size: 15, color: '#9fd8ef' });
  text(ctx, '↑↓ choose · ENTER buy · B / ESC back to the pier', x + w - 34, y + 42, { size: 13, color: '#b8d4e4', align: 'right' });
  shopRows(world).forEach((row, i) => {
    const ry = shopRowY(i);
    const active = world.shopCursor === i;
    const afford = row.cost !== null && world.coins >= row.cost;
    ctx.fillStyle = active ? 'rgba(255,214,10,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x + 26, ry - 24, w - 52, 50, 12); ctx.fill();
    ctx.strokeStyle = active ? '#ffd60a' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = active ? 2.4 : 1.2;
    rr(ctx, x + 26, ry - 24, w - 52, 50, 12); ctx.stroke();
    text(ctx, row.name, x + 48, ry - 6, { size: 18, bold: true, color: afford || row.cost === null ? '#fff8ec' : '#8fa8ba' });
    text(ctx, row.note, x + 48, ry + 14, { size: 13, color: '#9fd8ef' });
    text(ctx, row.cost === null ? 'MAX' : `${row.cost} coins`, x + w - 48, ry, {
      size: 17, bold: true, color: afford ? '#ffd60a' : '#ff8fa3', align: 'right',
    });
  });
  if (world.messageT > 0) text(ctx, world.message, x + w / 2, y + h - 24, { size: 15, color: '#ffe9a8', align: 'center' });
}

function drawDayEnd(ctx, world) {
  dimScene(ctx, 0.55);
  const r = world.dayResult ?? { earned: 0, quota: world.quota, met: false, caught: 0, best: null };
  const cx = SCENE_W / 2;
  ctx.fillStyle = 'rgba(7,24,40,0.94)';
  rr(ctx, cx - 320, 110, 640, 480, 22); ctx.fill();
  ctx.strokeStyle = r.met ? '#9fe870' : '#e8b34b'; ctx.lineWidth = 2.6;
  rr(ctx, cx - 320, 110, 640, 480, 22); ctx.stroke();
  text(ctx, `DAY ${world.day} — DARK AT LAST`, cx, 158, { size: 32, bold: true, color: '#ffe9a8', align: 'center' });
  text(ctx, r.met ? 'Quota met. The market sings your name (quietly).' : 'Quota missed — but the lake is patient, and so are you.',
    cx, 194, { size: 16, color: '#d7ecf7', align: 'center' });
  const lines = [
    ['Basket sold for', `${r.earned} coins`],
    ['Quota', `${r.quota} coins ${r.met ? '✓' : '✗'}`],
    ['Fish counted', `${r.caught}`],
    ['Best catch', r.best ? `${r.best.junk ? r.best.junk.name : r.best.species.name} · ${r.best.value} coins` : '—'],
    ['Coins in pocket', `${world.coins}`],
    ['Species discovered', `${world.seenSpecies.size} / ${SPECIES.length}`],
    ['Tomorrow\'s quota', `${quotaForDay(world.day + 1)} coins`],
  ];
  lines.forEach(([k, v], i) => {
    const y = 246 + i * 40;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)';
    rr(ctx, cx - 270, y - 16, 540, 34, 9); ctx.fill();
    text(ctx, k, cx - 248, y, { size: 16, color: '#9fd8ef' });
    text(ctx, v, cx + 248, y, { size: 16, bold: true, color: '#fff8ec', align: 'right' });
  });
  text(ctx, 'ENTER / click — sleep, then fish Day ' + (world.day + 1), cx, 556, { size: 18, bold: true, color: '#9fe870', align: 'center' });
}

function drawParticles(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(220,245,255,${0.55 * (1 - r.t / r.life)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.t / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Fireflies over the pier as it darkens.
  const p = dayProgress(world);
  for (let i = 0; i < 14; i++) {
    const x = 60 + hash01(i * 71) * 760 + Math.sin(world.t * 0.7 + i * 2) * 26;
    const y = 250 + hash01(i * 73) * 170 + Math.cos(world.t * 0.9 + i) * 16;
    ctx.fillStyle = `rgba(255,240,160,${(0.15 + p * 0.7) * (0.5 + 0.5 * Math.sin(world.t * 3 + i * 2.4))})`;
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of world.floaters) {
    text(ctx, f.text, f.x, f.y, { size: 19, bold: true, color: f.color, align: 'center', alpha: 1 - f.t / f.life });
  }
}

export function draw(ctx, world) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, world);
  drawWater(ctx, world);
  drawFish(ctx, world);
  const tip = drawPierAndFisher(ctx, world);
  drawAim(ctx, world, tip);
  drawLine(ctx, world, tip);
  drawParticles(ctx, world);
  // Night veil over the scene only; the panel stays readable.
  ctx.fillStyle = `rgba(6,10,34,${dayProgress(world) * 0.22})`;
  ctx.fillRect(0, 0, SCENE_W, H);
  drawHud(ctx, world);
  drawReelBars(ctx, world);
  drawPanel(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'shop') drawShop(ctx, world);
  if (world.screen === 'dayend') drawDayEnd(ctx, world);
  if (world.phase === 'caught' && world.screen === 'playing') drawCatchCard(ctx, world);
  if (world.paused && world.screen === 'playing') {
    dimScene(ctx, 0.5);
    text(ctx, 'PAUSED', SCENE_W / 2, 330, { size: 46, bold: true, color: '#ffe9a8', align: 'center' });
    text(ctx, 'P or click to keep fishing', SCENE_W / 2, 378, { size: 17, color: '#eaf7ff', align: 'center' });
  }
  if (world.muted) text(ctx, 'MUTED (M)', SCENE_W - 16, 30, { size: 13, bold: true, color: '#ff8fa3', align: 'right' });
}
