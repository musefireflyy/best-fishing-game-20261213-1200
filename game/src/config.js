// Lantern Tide — every name, fish, price and tuning number in one place.
// The whole game is original: species, spots, baits and the dusk market
// were invented for this entry and drawn in code, never traced or copied.

export const W = 1280;
export const H = 720;
export const SCENE_W = 952;          // the lake; the log panel owns the rest
export const WATER_Y = 318;          // surface line in scene coordinates
export const PIER_Y = 438;           // deck the fisher stands on
export const DAY_SECONDS = 180;      // one dusk shift, dawn to lantern-light

export const BAITS = [
  { id: 'crumb', name: 'Dock Crumb', short: 'CRUMB', cost: 0, appeal: 1.0, rare: 0.0,
    color: '#e8c98a', note: 'Free forever. Honest, if humble.' },
  { id: 'worm', name: 'Glow Worm', short: 'GLOW WORM', cost: 6, appeal: 1.45, rare: 0.35,
    color: '#9fe870', note: 'Shines under water. Fish notice.' },
  { id: 'shrimp', name: 'Star Shrimp', short: 'STAR SHRIMP', cost: 14, appeal: 1.8, rare: 0.8,
    color: '#ff9d7a', note: 'For the ones with crowns.' },
];

// depth: 0 surface .. 1 the dark floor. strength drives the reel fight.
// value is coins per kilogram before the rarity and perfect-hook bonuses.
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', rarity: 1, depth: 0.18, kg: [0.08, 0.35], cm: [9, 16],
    value: 22, strength: 0.35, speed: 46, bait: 'crumb', body: '#f2a65a', fin: '#c96f2e', belly: '#ffe3b3',
    blurb: 'A spark with fins. The pier cats approve.' },
  { id: 'perch', name: 'Glass Perch', rarity: 1, depth: 0.34, kg: [0.3, 0.9], cm: [18, 30],
    value: 30, strength: 0.55, speed: 38, bait: 'crumb', body: '#7fd4c1', fin: '#3d9c8a', belly: '#e6fff6',
    blurb: 'You can almost read the lake through it.' },
  { id: 'dace', name: 'Reed Dace', rarity: 2, depth: 0.28, kg: [0.5, 1.4], cm: [24, 38],
    value: 38, strength: 0.7, speed: 52, bait: 'worm', body: '#a8c686', fin: '#6f9a4e', belly: '#f4ffd8',
    blurb: 'Lives where the reeds whisper.' },
  { id: 'trout', name: 'Cinder Trout', rarity: 2, depth: 0.48, kg: [0.8, 2.4], cm: [30, 48],
    value: 46, strength: 0.95, speed: 44, bait: 'worm', body: '#e07a5f', fin: '#9c4a32', belly: '#ffe8d6',
    blurb: 'Spots like cooling coals after rain.' },
  { id: 'koi', name: 'Moon Koi', rarity: 3, depth: 0.4, kg: [1.2, 3.6], cm: [38, 62],
    value: 62, strength: 1.15, speed: 34, bait: 'shrimp', body: '#f4f1de', fin: '#e07a5f', belly: '#ffffff',
    blurb: 'It carries a small, patient moon.' },
  { id: 'eel', name: 'Velvet Eel', rarity: 3, depth: 0.78, kg: [0.9, 2.8], cm: [55, 95],
    value: 58, strength: 1.3, speed: 40, bait: 'worm', body: '#5e548e', fin: '#3d348b', belly: '#c9c3f2',
    blurb: 'A ribbon that decided to be a fish.' },
  { id: 'pike', name: 'Lantern Pike', rarity: 4, depth: 0.58, kg: [2.2, 5.5], cm: [55, 88],
    value: 74, strength: 1.55, speed: 48, bait: 'shrimp', body: '#2a9d8f', fin: '#17635a', belly: '#d8f3dc',
    blurb: 'Teeth first, questions later.' },
  { id: 'catfish', name: 'Old Bell Catfish', rarity: 4, depth: 0.88, kg: [3.5, 8.5], cm: [70, 115],
    value: 68, strength: 1.8, speed: 26, bait: 'crumb', body: '#6d6875', fin: '#4a4553', belly: '#e8e3ee',
    blurb: 'Whiskers like bell ropes. Rings when happy.' },
  { id: 'sturgeon', name: 'Starback Sturgeon', rarity: 5, depth: 0.82, kg: [5, 12], cm: [90, 140],
    value: 110, strength: 2.1, speed: 30, bait: 'shrimp', body: '#355070', fin: '#1d3557', belly: '#cfd8e3',
    blurb: 'A night sky that learned to swim.' },
  { id: 'golden', name: 'Gilded Wishfish', rarity: 5, depth: 0.5, kg: [0.6, 1.8], cm: [28, 45],
    value: 240, strength: 1.45, speed: 58, bait: 'shrimp', body: '#ffd60a', fin: '#f59e0b', belly: '#fff3b0',
    blurb: 'Make a wish. Then hold the rod tighter.' },
];

export const JUNK = [
  { id: 'boot', name: 'One Good Boot', value: 3, body: '#8a5a44', blurb: 'The other one is a legend now.' },
  { id: 'tin', name: 'Dented Tea Tin', value: 5, body: '#b8c0c8', blurb: 'Still smells faintly of jasmine.' },
  { id: 'lantern', name: 'Sunken Paper Lantern', value: 18, body: '#ffb703', blurb: 'It glows a little. Nobody asks why.' },
  { id: 'bottle', name: 'Bottle, Note Inside', value: 12, body: '#90e0c0', blurb: 'The note says: nice cast.' },
];

// Three places to stand, three different lakes wearing one name.
export const SPOTS = [
  { id: 'pier', name: 'Lantern Pier', note: 'Balanced water, honest fish.',
    sky: ['#2b4c7e', '#e88ca0', '#ffd9a0'], water: ['#2e7fa8', '#123a5c', '#081c33'],
    weights: { minnow: 22, perch: 20, dace: 14, trout: 14, koi: 10, eel: 7, pike: 6, catfish: 4, sturgeon: 2, golden: 1 } },
  { id: 'reeds', name: 'Reed Shallows', note: 'Small, quick, and many.',
    sky: ['#3a7ca5', '#a8d8b9', '#fff3b0'], water: ['#43aa8b', '#1d6f5f', '#0b3d3a'],
    weights: { minnow: 30, perch: 24, dace: 22, trout: 10, koi: 6, eel: 3, pike: 3, catfish: 1, sturgeon: 0, golden: 1 } },
  { id: 'reef', name: 'Deep Lantern Reef', note: 'Slow giants in the dark.',
    sky: ['#1d3557', '#6d597a', '#e88ca0'], water: ['#1d6f8e', '#0e2a4a', '#04101f'],
    weights: { minnow: 6, perch: 8, dace: 6, trout: 12, koi: 12, eel: 16, pike: 14, catfish: 12, sturgeon: 10, golden: 4 } },
];

export const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', tiers: ['Bamboo Rod', 'Willow Rod', 'Carbon Rod', 'Moonwood Rod'],
    costs: [80, 180, 340], note: 'Reel faster, cast farther.' },
  { id: 'line', name: 'Braided Line', tiers: ['Twine Line', 'Braided Line', 'Silk Line', 'Starwire'],
    costs: [70, 160, 300], note: 'Tension rises slower. Fewer snaps.' },
  { id: 'lantern', name: 'Bright Lantern', tiers: ['Paper Lantern', 'Bright Lantern', 'Jade Lantern', 'Dawn Lantern'],
    costs: [60, 140, 260], note: 'Rare fish drift closer.' },
  { id: 'basket', name: 'Wide Basket', tiers: ['Cloth Basket', 'Wide Basket', 'Market Basket', 'Harbour Basket'],
    costs: [50, 120, 220], note: 'Every catch sells for more.' },
];

export const RARITY_LABEL = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLOR = ['', '#b8c0c8', '#7fd4a8', '#6fc3ff', '#c39bff', '#ffd60a'];

export function quotaForDay(day) {
  return 240 + (day - 1) * 90;
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) ?? SPECIES[0];
}
