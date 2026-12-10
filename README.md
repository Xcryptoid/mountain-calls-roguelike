# The Ninefold Pass — When the Mountain Calls

[![Competition](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Xcryptoid/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/Xcryptoid/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser ASCII roguelike, built for the make.fun bounty
**"When the Mountain Calls: The ASCII Roguelike"**. One adventurer, shown as
`@`, crosses a seeded mountain pass of nine connected regions, one keyboard
turn at a time. Each seed sets exactly one quest — recover a relic, break a
curse, or drive out a beast — and a true clue, carved on a stone in the Pine
Steps, points the way (the rumour at the trailhead is wrong). Gear found in
the pass gates the danger: the Ember Lantern opens the dark tunnel, the Iron
Boots hold on the scree, and the Ashen Blade settles what guards the quest.
When the quest is done the mountain wakes behind you — rockfall seals the old
road, new foes stir, thorns spread — and you must find the goat tracks home.
Death ends the run, and the run reports its outcome.

## The tactical choice

Every ordinary encounter is a decision, not a dice roll. When a ridge wolf,
cave mite or stone crow bars the way, the game stops and offers four ways
through, each with its price printed on screen:

- **Fight** — strike for 1 (2 with the Ashen Blade); it hits back if it lives.
- **Lure** — spend 1 ration and it trots off, but rations also heal you.
- **Sneak** — slip past unharmed, but only while it has not caught your scent.
- **Retreat** — give ground and lose a turn; it holds its ground.

Fighting without the blade cannot hurt the stone warden or the Gloommaw, and
sneaking an alerted foe fails and costs you a hit. Which way out is best
depends on your health, your rations, and what is waiting further up the pass.

## How to play

Open `game/index.html` in desktop Chrome (no network needed), or serve the
folder with `node serve.ts` and open http://localhost:8080.

- Move: arrow keys, WASD, or HJKL — one keypress is one turn.
- `E` eat a ration (+3 HP). `P` pause. `T` restart the run on the same seed.
- In an encounter: `F` fight, `U` lure, `N` sneak, `R` retreat.
- `?seed=N` fixes the pass; `?shot=start|encounter|return|end&seed=N` stages a
  screenshot scene.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's game library.
- `game/index.html` — the page shell.
- `game/src/config.js` — tuning numbers, palette, region names, tile set.
- `game/src/rng.js` — the seeded random source.
- `game/src/pass.js` — the seeded pass: nine regions, doors, gates, gear,
  clue, quest object and foes.
- `game/src/quest.js` — the seed's one quest: relic, curse or beast.
- `game/src/world.js` — the rules: turns, gates, encounters, the changed
  pass, death and victory.
- `game/src/input.js` — keyboard input, one queued step per press.
- `game/src/render.js` — canvas ASCII drawing: map, side panel, encounter
  panel, title and end screens.
- `game/src/shots.js` — the four staged screenshot scenes, played through
  the real rules.
- `game/src/main.js` — boot and the one loop.
- `shots.json` — the four screenshot scenes and their URLs.

Everything is original work, drawn in ASCII, with no art packs and no
libraries — the only code not written for this game is the kit's vendored
`vendor/makefun-game.ts`, which writes the dossier.
