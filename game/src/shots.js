// Staged scenes for the entry screenshots (?shot=play|start|shop|catch).
// Each is the real game in a state a player could reach — a Moon Koi on
// the line mid-fight, the title at dawn, the market, a counted catch —
// never a mock-up. The cover (play) shows water, line, fish, count, log.

import { WATER_Y, speciesById } from './config.js';
import { keepCatch, makeFish, say, spawnSchool, startDay } from './world.js';

function seedLog(world) {
  const entries = [
    ['trout', 1.84, 42, 118], ['koi', 2.41, 51, 196], ['perch', 0.62, 24, 21],
    ['dace', 1.05, 33, 52], ['minnow', 0.21, 13, 6],
  ];
  world.log = entries.map(([id, kg, cm, value]) => {
    const s = speciesById(id);
    return { name: s.name, detail: `${kg.toFixed(2)} kg · ${cm} cm`, value, rarity: s.rarity, day: world.day };
  });
  world.basket = entries.map(([id, kg, cm, value]) => ({
    junk: null, species: speciesById(id), kg, cm, value, perfect: false, isNew: false,
  }));
  world.basketValue = entries.reduce((sum, e) => sum + e[3], 0);
  world.caughtToday = entries.length;
  world.totalCaught = entries.length;
  world.seenSpecies = new Set(entries.map((e) => e[0]));
  world.streak = 3;
}

export function stageShot(world, name) {
  if (name === 'start') {
    world.screen = 'title';
    world.dayTime = 168;
    spawnSchool(world, 11);
    return;
  }

  startDay(world, false);
  world.coins = 214;
  world.baitStock = { crumb: Infinity, worm: 8, shrimp: 3 };
  world.baitIndex = 1;
  world.upgrades = { rod: 1, line: 1, lantern: 1, basket: 1 };
  seedLog(world);

  if (name === 'play') {
    // Mid-fight: a Moon Koi on the line, tension in the green, log full.
    world.dayTime = 96;
    world.phase = 'reel';
    const koi = makeFish(world, speciesById('koi'), 690);
    koi.kg = 2.86; koi.cm = 56; koi.scale = 1.28;
    koi.x = 688; koi.y = WATER_Y + 150; koi.state = 'hooked'; koi.dir = -1; koi.phase = 2.2;
    world.fish = world.fish.filter((f) => f.species.id !== 'koi');
    // Spread the rest of the school so the hooked koi reads clearly.
    const perches = [[452, 560], [560, 612], [826, 548], [884, 430], [470, 404], [612, 386], [856, 632], [540, 486], [780, 596], [420, 646]];
    world.fish.forEach((f, i) => {
      const [fx, fy] = perches[i % perches.length];
      f.x = fx; f.y = fy; f.dir = i % 2 ? -1 : 1; f.state = 'swim';
    });
    world.fish.push(koi);
    world.hooked = koi;
    world.reel = {
      distance: 54, tension: 52, holding: true, running: false,
      runTimer: 1.6, perfect: true, fightT: 6.4, clickT: 0.1,
    };
    world.rodBend = 0.55;
    world.bobber = null;
    say(world, 'Moon Koi on the line! Hold to reel, ease off when it runs.', 9);
    return;
  }

  if (name === 'shop') {
    world.dayTime = 64;
    world.screen = 'shop';
    world.shopCursor = 2;
    world.phase = 'aim';
    say(world, 'The dusk market: bait, rods and lanterns for tomorrow.', 9);
    return;
  }

  if (name === 'catch') {
    world.dayTime = 118;
    world.phase = 'caught';
    const sturgeon = makeFish(world, speciesById('sturgeon'), 700);
    sturgeon.kg = 7.42; sturgeon.cm = 118;
    world.lastCatch = {
      junk: null, species: sturgeon.species, kg: sturgeon.kg, cm: sturgeon.cm,
      value: 1045, perfect: true, isNew: true, fish: sturgeon,
    };
    say(world, 'Caught Starback Sturgeon, worth 1045 coins.', 9);
    return;
  }

  // Default: a quiet wait with the lure down and fish gathering.
  world.phase = 'wait';
  world.bobber = { x: 668, y: WATER_Y + 4, vx: 0, vy: 0, landed: true, sink: 0 };
  world.lureDepth = 0.46; world.targetDepth = 0.46;
  const near = world.fish[0];
  if (near) { near.x = 612; near.y = WATER_Y + 168; near.state = 'curious'; near.interest = 0.62; near.dir = 1; }
}

export { keepCatch };
