// The screenshot scenes behind ?shot=start|encounter|return|end. Each one plays
// the real rules forward from a fresh world, walking the adventurer with a
// breadth-first pathfinder that obeys the same gates a player does (walls,
// scree without boots, the dark tunnel without the lantern, foes in the way),
// so every frame is what a short game really looks like and the same seed
// always gives the same frame.

import { MAP, TILE } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const BLOCKED = new Set([TILE.WALL, TILE.PINE, TILE.ROCKFALL]);
const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];
const MAX_STEPS = 4000;

function passable(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return false;
  const tile = state.tiles[y][x];
  if (BLOCKED.has(tile)) return false;
  if (tile === TILE.SCREE && !state.gear.includes('Iron Boots')) return false;
  if (tile === TILE.DARK_GATE && !state.gear.includes('Ember Lantern')) return false;
  if (tile === TILE.QUEST && !state.gear.includes('Ashen Blade')) return false;
  if (state.foes.some((f) => f.x === x && f.y === y)) return false;
  return true;
}

/** Breadth-first path from the player to `to`, avoiding thorn tiles when a
 * thorn-free route exists. Returns steps or null. */
function findPath(state, to) {
  return findPathAvoiding(state, to, true) ?? findPathAvoiding(state, to, false);
}

function findPathAvoiding(state, to, avoidThorns) {
  const start = { x: state.player.x, y: state.player.y };
  if (start.x === to.x && start.y === to.y) return [];
  const foeSpots = new Set(state.foes.map((f) => `${f.x},${f.y}`));
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return true;
    const tile = state.tiles[y][x];
    if (BLOCKED.has(tile)) return true;
    if (tile === TILE.SCREE && !state.gear.includes('Iron Boots')) return true;
    if (tile === TILE.DARK_GATE && !state.gear.includes('Ember Lantern')) return true;
    if (tile === TILE.QUEST && !state.gear.includes('Ashen Blade')) return true;
    if (avoidThorns && tile === TILE.THORN) return true;
    return foeSpots.has(`${x},${y}`);
  };
  const key = (x, y) => `${x},${y}`;
  const prev = new Map();
  const queue = [start];
  prev.set(key(start.x, start.y), null);
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head];
    head += 1;
    if (cur.x === to.x && cur.y === to.y) {
      const steps = [];
      let node = cur;
      while (prev.get(key(node.x, node.y))) {
        const from = prev.get(key(node.x, node.y));
        steps.unshift({ x: node.x - from.x, y: node.y - from.y });
        node = from;
      }
      return steps;
    }
    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      const k = key(nx, ny);
      if (prev.has(k) || blocked(nx, ny)) continue;
      prev.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function nearestFoe(state, kind) {
  let best = null;
  let bestDist = Infinity;
  for (const foe of state.foes) {
    if (kind && foe.kind !== kind) continue;
    const dist = Math.abs(foe.x - state.player.x) + Math.abs(foe.y - state.player.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = foe;
    }
  }
  return best;
}

function nearestTile(state, glyph) {
  let best = null;
  let bestDist = Infinity;
  for (let y = 0; y < MAP.rows; y += 1) {
    for (let x = 0; x < MAP.cols; x += 1) {
      if (state.tiles[y][x] !== glyph) continue;
      const dist = Math.abs(x - state.player.x) + Math.abs(y - state.player.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x, y };
      }
    }
  }
  return best;
}

/**
 * Walk the player to `to`, one real turn at a time. `onEncounter` decides what
 * happens when a foe bars the way: 'fight' resolves it by fighting, 'stop'
 * leaves the encounter open for the screenshot. Returns false when the walk
 * cannot finish (no path, or the run ended). Exported for tests.
 */
export function walkTo(world, to, onEncounter) {
  const state = world.state;
  let guard = 0;
  while (guard < MAX_STEPS) {
    guard += 1;
    if (state.outcome) return false;
    if (state.encounter) {
      if (onEncounter === 'stop') return true;
      world.resolveEncounter('fight');
      continue;
    }
    if (state.player.x === to.x && state.player.y === to.y) return true;
    const path = findPath(state, to);
    if (!path || path.length === 0) return false;
    world.move(path[0].x, path[0].y);
  }
  return false;
}

/** Walk next to a foe, then step into it so the encounter opens. `policy` is
 * what a mid-walk encounter does: 'fight' resolves it, 'stop' leaves it open. */
function walkIntoFoe(world, foe, policy) {
  const state = world.state;
  const spots = DIRS.map((d) => ({ x: foe.x + d.x, y: foe.y + d.y })).filter((p) => passable(state, p.x, p.y));
  spots.sort((a, b) => Math.abs(a.x - state.player.x) + Math.abs(a.y - state.player.y) - (Math.abs(b.x - state.player.x) + Math.abs(b.y - state.player.y)));
  for (const spot of spots) {
    if (!walkTo(world, spot, policy)) continue;
    if (state.encounter) return true;
    world.move(foe.x - state.player.x, foe.y - state.player.y);
    if (state.encounter) return true;
    if (state.outcome) return false;
  }
  return Boolean(state.encounter);
}

function collectGear(world) {
  const state = world.state;
  walkTo(world, state.clueSpot, 'fight');
  if (!state.gear.includes('Ember Lantern')) walkTo(world, state.gearSpots.lantern, 'fight');
  if (!state.gear.includes('Iron Boots')) walkTo(world, state.gearSpots.boots, 'fight');
  if (!state.gear.includes('Ashen Blade')) walkTo(world, state.gearSpots.blade, 'fight');
}

function stageStart(world) {
  const state = world.state;
  walkTo(world, state.clueSpot, 'fight');
  walkTo(world, state.gearSpots.lantern, 'fight');
  // Stop at the dark tunnel's mouth, lantern in hand.
  const gate = state.darkGate;
  walkTo(world, { x: gate.x - 2, y: gate.y }, 'fight');
  return { screen: SCREEN_PLAY };
}

function stageEncounter(world) {
  const state = world.state;
  collectGear(world);
  const wolf = nearestFoe(state, 'wolf');
  // Stop at the first encounter: the choice panel is the shot.
  if (wolf) walkIntoFoe(world, wolf, 'stop');
  return { screen: SCREEN_PLAY };
}

function stageReturn(world) {
  const state = world.state;
  collectGear(world);
  // Settle the quest, then turn back and walk a few regions home.
  if (state.quest.kind === 'beast') {
    const beast = nearestFoe(state, 'beast');
    if (beast) walkIntoFoe(world, beast, 'fight');
    let guard = 0;
    while (state.encounter && guard < 40) {
      world.resolveEncounter('fight');
      guard += 1;
    }
  } else {
    walkTo(world, state.questPos, 'fight');
  }
  // Walk home through the changed pass; stop at the Riverbend crossing with the rockfall behind.
  walkTo(world, { x: 8, y: 22 }, 'fight');
  return { screen: SCREEN_PLAY };
}

function stageEnd(world) {
  const state = world.state;
  collectGear(world);
  // Fight every foe in reach, recklessly, until the run ends.
  let guard = 0;
  while (!state.outcome && guard < 60) {
    guard += 1;
    const foe = nearestFoe(state, null);
    if (!foe) break;
    if (!walkIntoFoe(world, foe, 'fight')) break;
    let rounds = 0;
    while (state.encounter && rounds < 30) {
      world.resolveEncounter('fight');
      rounds += 1;
    }
  }
  // Whatever is left, the thorns finish: step on and off them until death.
  guard = 0;
  while (!state.outcome && guard < 120) {
    guard += 1;
    if (state.encounter) {
      world.resolveEncounter('fight');
      continue;
    }
    const thorn = nearestTile(state, TILE.THORN);
    if (!thorn) break;
    const beside = DIRS.map((d) => ({ x: thorn.x + d.x, y: thorn.y + d.y })).filter((p) => passable(state, p.x, p.y))[0];
    if (!beside) break;
    if (state.player.x === thorn.x && state.player.y === thorn.y) {
      world.move(beside.x - state.player.x, beside.y - state.player.y);
    } else if (!walkTo(world, thorn, 'fight')) {
      break;
    }
  }
  return { screen: state.outcome ? SCREEN_OVER : SCREEN_PLAY };
}

/**
 * Set `world` to the named scene (start, encounter, return or end; any other
 * name is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'encounter') return stageEncounter(world);
  if (name === 'return') return stageReturn(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
