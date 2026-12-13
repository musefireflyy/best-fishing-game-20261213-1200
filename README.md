[![Make the best fishing game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/musefireflyy/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/musefireflyy/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

# Lantern Tide — The Dusk Catch

A complete fishing game for the [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) bounty on make.fun. One lantern-lit pier, three fishing spots, ten original species, and a dusk market that pays by the kilo. Cast into the sunset, set your lure depth, hook the bite, then fight the fish on a tension line that snaps if you get greedy. Everything is original: own names, art drawn in code on canvas, sounds synthesised live with WebAudio — water, line, fish, catch count and the market log are all on screen at once.

## How to play

Serve the `game/` folder with any static server, then open it in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests — every file the game loads lives under `game/`.

| Control | Action |
| --- | --- |
| Mouse | Aim the cast (dotted arc shows the throw) |
| Hold Space / mouse, release | Charge cast power, then throw |
| ↑ / ↓ (or W / S) | Lure depth — shallow, mid-water, or the deep dark |
| Space / click on the BITE! | Hook it — early in the window is a perfect hook (+25%) |
| Hold / release Space or mouse | Reel in; ease off while the fish runs or the line snaps |
| 1 / 2 / 3 | Tie on Dock Crumb, Glow Worm or Star Shrimp |
| Q / E | Move spot: Lantern Pier, Reed Shallows, Deep Lantern Reef |
| B or L | The dusk market (bait, rods, line, lantern, basket) |
| R | Reel an empty line back in |
| X on the catch card | Release the fish for +6 seconds of dusk |
| P / M | Pause / mute |

## What is in the game

- **A cast you can feel** — aim arc, ping-pong power meter, a bobber that splashes, ripples, and a glowing lure you sink to the depth where your target species lives.
- **Fish with brains** — eleven fish swim the lake, drift curious toward bait they like, show `?` then `!`, nibble, and bite; strike early and you scare them, strike late and they steal the bait.
- **A real fight** — hooked fish run and tire in telegraphed bursts; tension and distance bars, a bending rod, a reddening line, and a snap if you hold through a run. Distance escaping the other way loses the fish too.
- **Ten species, three spots** — Ember Minnow to the Gilded Wishfish and the Starback Sturgeon, each with its own depth, weight, price per kilo, strength and blurb; the Reed Shallows swarm small and quick, the Deep Lantern Reef hides slow giants.
- **A day worth counting** — 180 seconds of dusk per day, a coin quota that rises daily, a basket whose worth is always on show, and a catch log listing every fish, its weight and what it earned.
- **The dusk market** — spend coins on bait packs and four upgrade lines (rod, line, lantern, basket) with four tiers each; better gear reels faster, snaps less, draws rares closer and sells dearer.
- **Small kindnesses and surprises** — release a catch for extra dusk, perfect-hook bonuses, streaks, sunken tea tins and one good boot, fireflies, a sweeping lighthouse, and a sky that darkens from sunset to starlight as the shift runs out.

## Layout

```
game/
  index.html          the page (canvas 1280x720)
  src/
    config.js         species, spots, baits, upgrades, tuning
    random.js         seeded random + decoration hash
    world.js          the lake: fish brains, cast, bite, fight, shop
    render.js         dusk sky, water, pier, fisher, fish, log panel
    input.js          keyboard + mouse intents
    audio.js          WebAudio: waves, splash, bite, reel, fanfares
    shots.js          staged scenes for the screenshots
    main.js           boot and the game loop
screenshots/          4 real renders: mid-fight, title, market, catch
main.ts               the make.fun entry program (writes /output/dossier.json)
vendor/makefun-game.ts  the kit's dossier library, unchanged
```

## Entry

Built for the make.fun bounty **Make the best fishing game** (`best-fishing-game-20261213-1200`). `main.ts` copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see [LICENSE](LICENSE).
