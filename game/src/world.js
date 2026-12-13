// The lake itself: state, fish brains, the cast, the bite and the fight.
// Rendering only reads this; input only calls the action functions below.
// Every sound the game makes is queued as an event string for audio.js.

import { BAITS, DAY_SECONDS, JUNK, PIER_Y, SCENE_W, SPECIES, SPOTS, UPGRADES, WATER_Y, quotaForDay, speciesById } from './config.js';
import { clamp, lerp, makeRng } from './random.js';

export const ROD_TIP = { x: 318, y: 318 };

export function createWorld(seed = 20261213) {
  const world = {
    seed, rng: makeRng(seed), t: 0,
    screen: 'title',          // title | playing | shop | dayend
    phase: 'aim',             // aim | charge | fly | wait | bite | reel | caught | splashout
    paused: false, muted: false,
    day: 1, dayTime: DAY_SECONDS, quota: quotaForDay(1),
    coins: 40, basketValue: 0, basket: [], log: [], caughtToday: 0, totalCaught: 0,
    bestDayValue: 0, streak: 0, bestStreak: 0, perfectHooks: 0, snaps: 0, escapes: 0,
    spotIndex: 0, baitIndex: 0, baitStock: { crumb: Infinity, worm: 6, shrimp: 2 },
    upgrades: { rod: 0, line: 0, lantern: 0, basket: 0 },
    seenSpecies: new Set(),
    aimAngle: -0.62, power: 0, powerDir: 1, chargeHeld: false,
    bobber: null, lureDepth: 0.42, targetDepth: 0.42,
    fish: [], particles: [], ripples: [], floaters: [],
    hooked: null, biteFish: null, biteTimer: 0, nibbleTimer: 0, waitTime: 0,
    reel: null, lastCatch: null, message: '', messageT: 0,
    shopCursor: 0, events: [], status: 'Lantern Tide title screen',
    mouse: { x: 640, y: 300 }, fisherLean: 0, rodBend: 0,
  };
  spawnSchool(world, 11);
  return world;
}

export function spot(world) { return SPOTS[world.spotIndex]; }
export function bait(world) { return BAITS[world.baitIndex]; }
export function dayProgress(world) { return 1 - world.dayTime / DAY_SECONDS; }

function emit(world, name) { world.events.push(name); }

export function say(world, text, seconds = 3.2) {
  world.message = text;
  world.messageT = seconds;
  world.status = text;
}

// --- fish population -------------------------------------------------------

function rollSpecies(world) {
  const weights = { ...spot(world).weights };
  const rareBoost = 1 + bait(world).rare + world.upgrades.lantern * 0.35;
  for (const s of SPECIES) if (s.rarity >= 3) weights[s.id] = (weights[s.id] ?? 0) * rareBoost;
  return speciesById(world.rng.weighted(weights));
}

export function makeFish(world, species, x) {
  const kg = world.rng.range(species.kg[0], species.kg[1]);
  const sizeT = (kg - species.kg[0]) / Math.max(0.01, species.kg[1] - species.kg[0]);
  return {
    species, kg,
    cm: Math.round(lerp(species.cm[0], species.cm[1], sizeT)),
    x: x ?? world.rng.range(380, SCENE_W - 60),
    y: WATER_Y + 46 + species.depth * 300 + world.rng.range(-48, 48),
    dir: world.rng.chance(0.5) ? 1 : -1,
    speed: species.speed * world.rng.range(0.75, 1.25),
    phase: world.rng.range(0, Math.PI * 2),
    state: 'swim',           // swim | curious | nibble | hooked | flee
    interest: 0, turnTimer: world.rng.range(2, 7),
    scale: 0.5 + sizeT * 0.58 + species.rarity * 0.045,
  };
}

export function spawnSchool(world, count) {
  world.fish = [];
  for (let i = 0; i < count; i++) world.fish.push(makeFish(world, rollSpecies(world)));
}

function topUpSchool(world) {
  while (world.fish.length < 11) {
    const f = makeFish(world, rollSpecies(world), world.rng.chance(0.5) ? 350 : SCENE_W - 30);
    world.fish.push(f);
  }
}

// --- day flow --------------------------------------------------------------

export function startDay(world, keepProgress = true) {
  if (!keepProgress) {
    world.coins = 40; world.day = 1;
    world.baitStock = { crumb: Infinity, worm: 6, shrimp: 2 };
    world.upgrades = { rod: 0, line: 0, lantern: 0, basket: 0 };
    world.log = []; world.totalCaught = 0; world.seenSpecies = new Set();
  }
  world.dayTime = DAY_SECONDS;
  world.quota = quotaForDay(world.day);
  world.basket = []; world.basketValue = 0; world.caughtToday = 0; world.streak = 0;
  world.phase = 'aim'; world.bobber = null; world.hooked = null; world.reel = null;
  world.screen = 'playing'; world.paused = false;
  spawnSchool(world, 11);
  say(world, `Day ${world.day} at ${spot(world).name}. Earn ${world.quota} coins before dark.`, 4);
  emit(world, 'start');
}

export function endDay(world) {
  const earned = world.basketValue;
  world.coins += earned;
  world.bestDayValue = Math.max(world.bestDayValue, earned);
  world.dayResult = {
    earned, quota: world.quota, met: earned >= world.quota,
    caught: world.caughtToday, best: [...world.basket].sort((a, b) => b.value - a.value)[0] ?? null,
  };
  world.basket = []; world.basketValue = 0;
  world.screen = 'dayend'; world.phase = 'aim'; world.bobber = null; world.hooked = null;
  emit(world, world.dayResult.met ? 'fanfare' : 'dayend');
  world.status = `Day over. Basket sold for ${earned} coins.`;
}

// --- casting ---------------------------------------------------------------

export function beginCharge(world) {
  if (world.screen !== 'playing' || world.phase !== 'aim') return;
  if (bait(world).id !== 'crumb' && world.baitStock[bait(world).id] <= 0) {
    say(world, `No ${bait(world).name} left — press 1 for Dock Crumb, or B for the shop.`);
    emit(world, 'deny');
    return;
  }
  world.phase = 'charge';
  world.power = 0; world.powerDir = 1; world.chargeHeld = true;
}

export function releaseCast(world) {
  if (world.phase !== 'charge') return;
  world.chargeHeld = false;
  const power = 340 + world.power * 5.4 + world.upgrades.rod * 36;
  world.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: Math.cos(world.aimAngle) * power,
    vy: Math.sin(world.aimAngle) * power,
    landed: false, sink: 0,
  };
  if (bait(world).id !== 'crumb') world.baitStock[bait(world).id] -= 1;
  world.phase = 'fly';
  world.fisherLean = 1;
  emit(world, 'cast');
}

export function lurePos(world) {
  if (!world.bobber) return null;
  const b = world.bobber;
  return { x: b.x, y: WATER_Y + 24 + world.lureDepth * 310 };
}

function landBobber(world) {
  const b = world.bobber;
  b.landed = true; b.y = WATER_Y + 4;
  world.phase = 'wait'; world.waitTime = 0; world.nibbleTimer = world.rng.range(1.2, 3);
  splash(world, b.x, WATER_Y + 6, 16, '#cfefff');
  ripple(world, b.x, WATER_Y + 8, 8);
  emit(world, 'splash');
  say(world, 'The lure sinks. Watch for nibbles — hook on the big bite!', 2.6);
}

export function reelInEmpty(world) {
  if (!['wait', 'bite'].includes(world.phase)) return;
  world.bobber = null; world.phase = 'aim'; world.biteFish = null;
  for (const f of world.fish) if (f.state === 'curious' || f.state === 'nibble') f.state = 'swim';
  say(world, 'Reeled in. Aim again — Q / E changes the spot.', 2.2);
  emit(world, 'reel');
}

// --- the bite and the fight ------------------------------------------------

function startBite(world, fish) {
  world.phase = 'bite';
  world.biteFish = fish;
  fish.state = 'nibble';
  world.biteTimer = 0.85;
  ripple(world, world.bobber.x, WATER_Y + 8, 16);
  splash(world, world.bobber.x, WATER_Y + 4, 10, '#ffffff');
  emit(world, 'bite');
  world.status = 'Bite! Press Space or click to hook!';
}

export function hookAttempt(world) {
  if (world.phase === 'wait') {
    // Struck at a shadow: the curious fish scatter, the lure stays.
    let scared = false;
    for (const f of world.fish) {
      if (f.state === 'curious') { f.state = 'flee'; f.interest = 0; scared = true; }
    }
    say(world, scared ? 'Too soon — you scared them off. Wait for the bite!' : 'Nothing there yet. Patience, the lantern is lit.', 2.4);
    emit(world, 'whiff');
    return;
  }
  if (world.phase !== 'bite' || !world.biteFish) return;
  const perfect = world.biteTimer > 0.45;
  const fish = world.biteFish;
  fish.state = 'hooked';
  world.hooked = fish;
  world.biteFish = null;
  const dist = clamp(Math.hypot(fish.x - 330, fish.y - PIER_Y) / 6.2, 42, 100);
  world.reel = {
    distance: dist, tension: 34, holding: false,
    runTimer: world.rng.range(1.1, 2.0), running: false, perfect,
    fightT: 0, clickT: 0,
  };
  if (perfect) { world.perfectHooks += 1; floater(world, fish.x, fish.y - 60, 'PERFECT HOOK +25%', '#ffd60a'); }
  world.phase = 'reel';
  splash(world, fish.x, Math.min(fish.y, WATER_Y + 30), 18, '#ffffff');
  emit(world, perfect ? 'perfect' : 'hook');
  say(world, `${fish.species.name} on the line! Hold to reel, ease off when it runs.`, 3);
}

function loseFish(world, reason) {
  const fish = world.hooked;
  if (fish) { fish.state = 'flee'; fish.dir = 1; }
  world.hooked = null; world.reel = null; world.bobber = null;
  world.phase = 'aim'; world.streak = 0;
  if (reason === 'snap') { world.snaps += 1; say(world, 'The line snapped! Ease off while the fish runs.', 3.4); emit(world, 'snap'); }
  else { world.escapes += 1; say(world, 'It slipped the hook and is gone. The lake keeps its secrets.', 3.4); emit(world, 'escape'); }
  topUpSchool(world);
}

export function catchValue(world, fish, perfect) {
  const basketBonus = 1 + world.upgrades.basket * 0.12;
  const rarityBonus = 1 + (fish.species.rarity - 1) * 0.18;
  return Math.max(1, Math.round(fish.kg * fish.species.value * rarityBonus * basketBonus * (perfect ? 1.25 : 1)));
}

function landCatch(world) {
  const fish = world.hooked;
  const perfect = world.reel?.perfect ?? false;
  const junk = world.rng.chance(0.07) ? world.rng.pick(JUNK) : null;
  const isNew = !world.seenSpecies.has(fish.species.id);
  world.lastCatch = junk
    ? { junk, species: fish.species, kg: fish.kg, cm: fish.cm, value: junk.value, perfect: false, isNew: false, fish }
    : { junk: null, species: fish.species, kg: fish.kg, cm: fish.cm, value: catchValue(world, fish, perfect), perfect, isNew, fish };
  world.fish = world.fish.filter((f) => f !== fish);
  world.hooked = null; world.reel = null; world.bobber = null;
  world.phase = 'caught';
  splash(world, 360, WATER_Y + 10, 26, '#ffe9a8');
  emit(world, 'catch');
  world.status = `Caught ${world.lastCatch.junk ? junk.name : fish.species.name}, worth ${world.lastCatch.value} coins.`;
}

export function keepCatch(world, release = false) {
  if (world.phase !== 'caught' || !world.lastCatch) return;
  const c = world.lastCatch;
  if (release) {
    world.dayTime = Math.min(DAY_SECONDS, world.dayTime + 6);
    floater(world, 430, 300, 'Released · +6s of dusk', '#9fe870');
    say(world, 'You let it go. The lake remembers kindness (+6 seconds).', 2.8);
    emit(world, 'release');
  } else {
    world.basket.push(c);
    world.basketValue += c.value;
    world.caughtToday += 1; world.totalCaught += 1;
    world.streak += 1; world.bestStreak = Math.max(world.bestStreak, world.streak);
    if (!c.junk) world.seenSpecies.add(c.species.id);
    world.log.unshift({
      name: c.junk ? c.junk.name : c.species.name,
      detail: c.junk ? 'treasure?' : `${c.kg.toFixed(2)} kg · ${c.cm} cm`,
      value: c.value, rarity: c.junk ? 3 : c.species.rarity, day: world.day,
    });
    world.log = world.log.slice(0, 14);
    floater(world, 430, 300, `+${c.value} coins in the basket`, '#ffd60a');
    say(world, `${c.junk ? c.junk.name : c.species.name} counted. Basket is worth ${world.basketValue} coins.`, 2.8);
    emit(world, 'coin');
  }
  world.lastCatch = null;
  world.phase = 'aim';
  topUpSchool(world);
}

// --- shop ------------------------------------------------------------------

export function shopRows(world) {
  const rows = [
    { kind: 'bait', id: 'worm', name: 'Glow Worm ×5', cost: 24, note: `Stock: ${world.baitStock.worm}` },
    { kind: 'bait', id: 'shrimp', name: 'Star Shrimp ×3', cost: 34, note: `Stock: ${world.baitStock.shrimp}` },
  ];
  for (const up of UPGRADES) {
    const tier = world.upgrades[up.id];
    rows.push({
      kind: 'upgrade', id: up.id,
      name: tier >= 3 ? `${up.tiers[3]} (max)` : up.tiers[tier + 1],
      cost: tier >= 3 ? null : up.costs[tier],
      note: up.note,
    });
  }
  return rows;
}

export function buyRow(world, index) {
  const row = shopRows(world)[index];
  if (!row || row.cost === null) { emit(world, 'deny'); return; }
  if (world.coins < row.cost) {
    say(world, `Not enough coins — ${row.name} costs ${row.cost}, you have ${world.coins}.`, 2.6);
    emit(world, 'deny');
    return;
  }
  world.coins -= row.cost;
  if (row.kind === 'bait') world.baitStock[row.id] += row.id === 'worm' ? 5 : 3;
  else world.upgrades[row.id] += 1;
  say(world, `Bought ${row.name}. The dusk market thanks you.`, 2.6);
  emit(world, 'buy');
}

// --- particles -------------------------------------------------------------

export function splash(world, x, y, count, color) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x, y, vx: world.rng.range(-70, 70), vy: world.rng.range(-150, -30),
      life: world.rng.range(0.35, 0.8), t: 0, color, size: world.rng.range(1.6, 3.6), grav: 420,
    });
  }
}

export function ripple(world, x, y, r) {
  world.ripples.push({ x, y, r, t: 0, life: 1.6 });
}

export function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, t: 0, life: 2.2 });
}

// --- per-frame update ------------------------------------------------------

function updateFish(world, dt) {
  const lure = world.phase === 'wait' ? lurePos(world) : null;
  for (const f of world.fish) {
    f.phase += dt * (2 + f.speed / 18);
    if (f.state === 'hooked') continue;
    let tx = null; let ty = null; let speed = f.speed;
    if (f.state === 'flee') {
      speed = f.speed * 2.6;
      f.x += f.dir * speed * dt;
      f.y += Math.sin(f.phase) * 14 * dt;
      if (f.x < 330 || f.x > SCENE_W - 20) { f.state = 'swim'; f.dir *= -1; f.x = clamp(f.x, 345, SCENE_W - 40); }
      continue;
    }
    if (lure && world.phase === 'wait') {
      const d = Math.hypot(f.x - lure.x, f.y - lure.y);
      const baitMatch = f.species.bait === bait(world).id;
      const sense = (190 + world.upgrades.lantern * 45) * bait(world).appeal * (baitMatch ? 1.5 : 0.8);
      if (d < sense) {
        f.state = 'curious';
        f.interest = clamp(f.interest + dt * bait(world).appeal * (baitMatch ? 0.3 : 0.13) * (1.6 - d / sense), 0, 1.4);
        tx = lure.x + Math.sin(world.t * 1.7 + f.phase) * 34;
        ty = lure.y + Math.cos(world.t * 2.3 + f.phase) * 12;
        speed = f.speed * (0.7 + f.interest * 0.5);
      } else if (f.state === 'curious') {
        f.interest = Math.max(0, f.interest - dt * 0.25);
        if (f.interest === 0) f.state = 'swim';
      }
    }
    if (tx !== null) {
      const dx = tx - f.x; const dy = ty - f.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      f.x += (dx / len) * speed * dt;
      f.y += (dy / len) * speed * dt;
      if (Math.abs(dx) > 4) f.dir = dx > 0 ? 1 : -1;
    } else {
      f.turnTimer -= dt;
      if (f.turnTimer <= 0) {
        f.turnTimer = world.rng.range(2.5, 7);
        if (world.rng.chance(0.55)) f.dir *= -1;
      }
      f.x += f.dir * speed * dt;
      const homeY = WATER_Y + 46 + f.species.depth * 300;
      f.y += (homeY - f.y) * dt * 0.25 + Math.sin(f.phase) * 9 * dt;
      if (f.x < 355) { f.x = 355; f.dir = 1; }
      if (f.x > SCENE_W - 45) { f.x = SCENE_W - 45; f.dir = -1; }
    }
    f.y = clamp(f.y, WATER_Y + 26, 688);
  }
}

function updateReel(world, dt) {
  const reel = world.reel; const fish = world.hooked;
  if (!reel || !fish) return;
  reel.fightT += dt;
  reel.runTimer -= dt;
  if (reel.runTimer <= 0) {
    reel.running = !reel.running;
    reel.runTimer = reel.running ? world.rng.range(0.8, 1.7) : world.rng.range(1.2, 2.6);
    if (reel.running) { emit(world, 'run'); splash(world, fish.x, Math.min(fish.y, WATER_Y + 24), 8, '#dff6ff'); }
  }
  const strength = fish.species.strength * (0.7 + fish.kg / Math.max(1, fish.species.kg[1]) * 0.6);
  const lineTier = world.upgrades.line;
  const rodTier = world.upgrades.rod;
  if (reel.holding) {
    reel.distance -= dt * (13 + rodTier * 2.6) * (reel.running ? 0.32 : 1);
    reel.tension += dt * (reel.running ? 30 : 11) * strength / (1 + lineTier * 0.32);
    reel.clickT -= dt;
    if (reel.clickT <= 0) { reel.clickT = 0.14; emit(world, 'click'); }
  } else {
    reel.tension -= dt * 26;
    reel.distance += dt * (reel.running ? 5.2 * strength : 1.1);
  }
  if (!reel.holding && reel.running) reel.tension += dt * 4 * strength;
  reel.tension = clamp(reel.tension, 0, 112);
  reel.distance = clamp(reel.distance, 0, 112);
  // The fish hangs on the line between the rod tip and its own will.
  const pull = reel.distance / 100;
  const targetX = lerp(372, SCENE_W - 120, pull);
  const targetY = lerp(WATER_Y + 58, WATER_Y + 46 + fish.species.depth * 290, pull)
    + Math.sin(world.t * (reel.running ? 9 : 5)) * (reel.running ? 20 : 9);
  fish.x += (targetX - fish.x) * Math.min(1, dt * 3.2);
  fish.y += (targetY - fish.y) * Math.min(1, dt * 3.2);
  fish.dir = reel.running ? 1 : -1;
  world.rodBend = clamp(reel.tension / 100, 0, 1);
  if (world.rng.chance(dt * 6)) ripple(world, fish.x, WATER_Y + 8, 6 + reel.tension / 8);
  if (reel.tension >= 100) loseFish(world, 'snap');
  else if (reel.distance >= 108) loseFish(world, 'escape');
  else if (reel.distance <= 1.5) landCatch(world);
}

export function update(world, dt) {
  world.t += dt;
  world.messageT = Math.max(0, world.messageT - dt);
  world.fisherLean = Math.max(0, world.fisherLean - dt * 2.2);
  if (world.phase !== 'reel') world.rodBend = Math.max(0, world.rodBend - dt * 3);
  for (const p of world.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const r of world.ripples) { r.t += dt; r.r += dt * 42; }
  world.ripples = world.ripples.filter((r) => r.t < r.life);
  for (const f of world.floaters) { f.t += dt; f.y -= dt * 26; }
  world.floaters = world.floaters.filter((f) => f.t < f.life);

  updateFish(world, dt);
  if (world.screen !== 'playing' || world.paused) return;

  if (world.phase !== 'caught') {
    world.dayTime -= dt;
    if (world.dayTime <= 0) { world.dayTime = 0; endDay(world); return; }
  }

  if (world.phase === 'charge') {
    world.power += world.powerDir * dt * 105;
    if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
    if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
  } else if (world.phase === 'fly' && world.bobber) {
    const b = world.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= WATER_Y + 4 && b.vy > 0) {
      if (b.x < 345) {
        world.bobber = null; world.phase = 'aim';
        say(world, 'That landed on the pier. Aim farther over the water.', 2.6);
        emit(world, 'deny');
      } else landBobber(world);
    }
    if (b.x > SCENE_W - 24) { b.x = SCENE_W - 24; b.vx = 0; }
  } else if (world.phase === 'wait') {
    world.waitTime += dt;
    world.lureDepth += (world.targetDepth - world.lureDepth) * Math.min(1, dt * 2.4);
    if (world.rng.chance(dt * 1.4)) ripple(world, world.bobber.x, WATER_Y + 8, 5);
    world.nibbleTimer -= dt;
    const keen = world.fish.filter((f) => f.state === 'curious' && f.interest > 0.8)
      .sort((a, b) => b.interest - a.interest)[0];
    if (keen && world.waitTime > 2) startBite(world, keen);
    else if (world.nibbleTimer <= 0) {
      world.nibbleTimer = world.rng.range(1.4, 3.2);
      const near = world.fish.some((f) => f.state === 'curious');
      if (near) { ripple(world, world.bobber.x, WATER_Y + 8, 9); emit(world, 'nibble'); }
    }
  } else if (world.phase === 'bite') {
    world.biteTimer -= dt;
    if (world.biteTimer <= 0) {
      if (world.biteFish) { world.biteFish.state = 'flee'; world.biteFish.interest = 0; }
      world.biteFish = null; world.bobber = null; world.phase = 'aim'; world.streak = 0;
      say(world, 'Too late — it took the bait and left a ripple.', 3);
      emit(world, 'escape');
      topUpSchool(world);
    }
  } else if (world.phase === 'reel') {
    updateReel(world, dt);
  }
}

// --- discrete actions (keyboard + mouse share these) -----------------------

export function pressAction(world) {
  if (world.screen === 'title') { startDay(world, false); return; }
  if (world.screen === 'dayend') { world.day += 1; startDay(world, true); return; }
  if (world.screen === 'shop') { buyRow(world, world.shopCursor); return; }
  if (world.paused) { world.paused = false; return; }
  if (world.phase === 'aim') beginCharge(world);
  else if (world.phase === 'wait' || world.phase === 'bite') hookAttempt(world);
  else if (world.phase === 'reel' && world.reel) world.reel.holding = true;
  else if (world.phase === 'caught') keepCatch(world, false);
}

export function releaseAction(world) {
  if (world.phase === 'charge') releaseCast(world);
  if (world.phase === 'reel' && world.reel) world.reel.holding = false;
}

export function changeSpot(world, delta) {
  if (!['aim'].includes(world.phase) || world.screen !== 'playing') {
    say(world, 'Finish this cast before moving spots.', 2);
    return;
  }
  world.spotIndex = (world.spotIndex + delta + SPOTS.length) % SPOTS.length;
  spawnSchool(world, 11);
  say(world, `${spot(world).name} — ${spot(world).note}`, 3);
  emit(world, 'spot');
}

export function chooseBait(world, index) {
  world.baitIndex = clamp(index, 0, BAITS.length - 1);
  const b = bait(world);
  const stock = b.id === 'crumb' ? '∞' : world.baitStock[b.id];
  say(world, `${b.name} tied on (${stock} left). ${b.note}`, 2.6);
  emit(world, 'bait');
}

export function adjustDepth(world, delta) {
  world.targetDepth = clamp(world.targetDepth + delta, 0.05, 0.95);
  const label = world.targetDepth < 0.33 ? 'shallow' : world.targetDepth < 0.66 ? 'mid-water' : 'deep';
  say(world, `Lure depth: ${label}. Deep water hides the giants.`, 1.8);
}
