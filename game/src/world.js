// The game's rules and state, with no drawing and no browser in it: the seeded
// pass, the adventurer, the gear gates, the foes, the encounters, the quest and
// the return journey. One keyboard action is one turn; after the player's turn
// the foes take theirs. Death ends the run and the outcome is recorded.

import { FOE, MAP, PLAYER, TILE } from './config.js';
import { createRng } from './rng.js';
import { generatePass, regionAt } from './pass.js';
import { questForSeed } from './quest.js';

export const EVENT_NONE = 0;
export const EVENT_MESSAGE = 1;
export const EVENT_ENCOUNTER = 2;
export const EVENT_OVER = 4;

const BLOCKED = new Set([TILE.WALL, TILE.PINE, TILE.ROCKFALL]);
const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function createWorld(seed) {
  const rng = createRng(seed);
  const quest = questForSeed(seed);
  const pass = generatePass(rng, quest);

  const state = {
    seed,
    quest,
    tiles: pass.tiles,
    player: { x: pass.start.x, y: pass.start.y, hp: PLAYER.hp, maxHp: PLAYER.hp, rations: PLAYER.rations },
    prev: { x: pass.start.x, y: pass.start.y },
    gear: [],
    clueKnown: false,
    phase: 'out',
    questDone: false,
    passChanged: false,
    outcome: null,
    turns: 0,
    messages: [],
    encounter: null,
    foes: [],
    visited: new Set([0]),
    furthest: 1,
    foesSlain: 0,
    lastHitBy: '',
    darkGate: pass.darkGate,
    gearSpots: pass.gearSpots,
    clueSpot: pass.clue,
    questPos: pass.questPos,
    guardianPos: pass.guardianPos,
    mainDoors: pass.mainDoors,
  };

  function reset() {
    const fresh = generatePass(createRng(seed), quest);
    state.tiles = fresh.tiles;
    state.player.x = fresh.start.x;
    state.player.y = fresh.start.y;
    state.player.hp = PLAYER.hp;
    state.player.rations = PLAYER.rations;
    state.prev = { x: fresh.start.x, y: fresh.start.y };
    state.gear = [];
    state.clueKnown = false;
    state.phase = 'out';
    state.questDone = false;
    state.passChanged = false;
    state.outcome = null;
    state.turns = 0;
    state.messages = [];
    state.encounter = null;
    state.foes = fresh.foes.map((f, i) => makeFoe(f.kind, f.x, f.y, i));
    // The guardian stands over the quest object (or, for the beast quest, IS the quest).
    state.foes.push(makeFoe(quest.guardianKind, fresh.guardianPos.x, fresh.guardianPos.y, state.foes.length));
    state.visited = new Set([0]);
    state.furthest = 1;
    state.foesSlain = 0;
    state.lastHitBy = '';
    state.darkGate = fresh.darkGate;
    state.gearSpots = fresh.gearSpots;
    state.clueSpot = fresh.clue;
    state.questPos = fresh.questPos;
    state.guardianPos = fresh.guardianPos;
    state.mainDoors = fresh.mainDoors;
    say('The mountain calls. Reach the Summit Hollow, region 9.');
    say(`Rumour: ${quest.sign}`);
  }

  function makeFoe(kind, x, y, id) {
    const def = FOE[kind];
    return { id, kind, glyph: def.glyph, name: def.name, x, y, hp: def.hp, maxHp: def.hp, dmg: def.dmg, alert: def.alert, alerted: false, stationary: Boolean(def.stationary) };
  }

  function say(text) {
    state.messages.push(text);
    if (state.messages.length > 4) state.messages.shift();
  }

  function hasGear(name) {
    return state.gear.includes(name);
  }

  function foeAt(x, y) {
    return state.foes.find((f) => f.x === x && f.y === y) ?? null;
  }

  function tileAt(x, y) {
    if (x < 0 || y < 0 || x >= MAP.cols || y >= MAP.rows) return TILE.WALL;
    return state.tiles[y][x];
  }

  function hurt(amount, source) {
    state.player.hp -= amount;
    state.lastHitBy = source;
    if (state.player.hp <= 0) {
      state.player.hp = 0;
      endRun(false, `Slain by ${source}`);
    }
  }

  function endRun(won, reason) {
    if (state.outcome) return;
    state.outcome = {
      won,
      reason,
      questDone: state.questDone,
      furthest: state.furthest,
      turns: state.turns,
      gear: [...state.gear],
      foesSlain: state.foesSlain,
    };
    state.encounter = null;
  }

  /** The mountain wakes: rockfall seals the main roads, new foes stir, thorns spread. */
  function changeThePass() {
    if (state.passChanged) return;
    state.passChanged = true;
    // Seal three main doors the player came through; the goat tracks stay open.
    const toSeal = state.mainDoors.filter((d) => (d.x === 36 && d.y >= 19) || (d.x === 36 && d.y >= 10 && d.y <= 16) || d.dark);
    for (const door of toSeal) state.tiles[door.y][door.x] = TILE.ROCKFALL;
    // Woken foes in regions the player already crossed.
    const woken = [
      { kind: 'wolf', region: 2 },
      { kind: 'mite', region: 4 },
      { kind: 'crow', region: 6 },
    ];
    let id = state.foes.length;
    for (const plan of woken) {
      const spot = randomFloor(state, plan.region);
      if (spot) {
        const foe = makeFoe(plan.kind, spot.x, spot.y, id);
        foe.alerted = true;
        state.foes.push(foe);
        id += 1;
      }
    }
    // Thornbrush spreads across the lower pass.
    for (let i = 0; i < 5; i += 1) {
      const region = [2, 3, 4, 5, 6][i % 5];
      const spot = randomFloor(state, region);
      if (spot) state.tiles[spot.y][spot.x] = TILE.THORN;
    }
    say('THE PASS HAS CHANGED — rockfall seals the old road. Find the goat tracks.');
  }

  function randomFloor(worldState, region) {
    const rx = region % 3;
    const ry = Math.floor(region / 3);
    for (let tries = 0; tries < 120; tries += 1) {
      const x = rng.int(rx * 18 + 2, rx * 18 + 15);
      const y = rng.int(ry * 9 + 2, ry * 9 + 6);
      const tile = worldState.tiles[y][x];
      if (tile !== TILE.FLOOR) continue;
      if (worldState.player.x === x && worldState.player.y === y) continue;
      if (foeAt(x, y)) continue;
      return { x, y };
    }
    return null;
  }

  function completeQuest() {
    state.questDone = true;
    state.phase = 'return';
    say(quest.done);
    changeThePass();
  }

  function stepOnTile(x, y) {
    const tile = tileAt(x, y);
    if (tile === TILE.THORN) {
      hurt(1, 'the thornbrush');
      say('Thorns tear at you. (-1 HP)');
      return true;
    }
    if (tile === TILE.CLUE_STONE) {
      state.tiles[y][x] = TILE.FLOOR;
      state.clueKnown = true;
      say('You read the carved stone. The rumour was wrong — the clue is true.');
    } else if (tile === TILE.GEAR) {
      state.tiles[y][x] = TILE.FLOOR;
      const spot = state.gearSpots;
      let name = 'a strange trinket';
      if (spot.lantern.x === x && spot.lantern.y === y) name = 'Ember Lantern';
      else if (spot.boots.x === x && spot.boots.y === y) name = 'Iron Boots';
      else if (spot.blade.x === x && spot.blade.y === y) name = 'Ashen Blade';
      state.gear.push(name);
      say(`You take the ${name}.`);
    } else if (tile === TILE.SHRINE) {
      say('The shrine is empty. Dust, and a cold draught.');
    } else if (tile === TILE.QUEST) {
      if (!hasGear('Ashen Blade')) {
        say(quest.needBlade);
        return false;
      }
      state.tiles[y][x] = TILE.FLOOR;
      say(`You take ${quest.objectName}.`);
      completeQuest();
    }
    return true;
  }

  /** One player move. Returns an event flag for the caller. */
  function move(dx, dy) {
    if (state.outcome || state.encounter) return EVENT_NONE;
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    const tile = tileAt(nx, ny);
    if (BLOCKED.has(tile)) {
      say(tile === TILE.ROCKFALL ? 'Rockfall seals the road. Find the goat track.' : tile === TILE.PINE ? 'A pine blocks the way.' : 'Solid rock.');
      return EVENT_MESSAGE;
    }
    if (tile === TILE.SCREE && !hasGear('Iron Boots')) {
      say('The scree slides underfoot. Iron Boots would hold.');
      return EVENT_MESSAGE;
    }
    if (tile === TILE.DARK_GATE && !hasGear('Ember Lantern')) {
      say('Darkness swallows the tunnel. An Ember Lantern would open the way.');
      return EVENT_MESSAGE;
    }
    const foe = foeAt(nx, ny);
    if (foe) {
      openEncounter(foe);
      return EVENT_ENCOUNTER;
    }
    state.prev = { x: state.player.x, y: state.player.y };
    state.player.x = nx;
    state.player.y = ny;
    state.turns += 1;
    const region = regionAt(nx, ny);
    state.visited.add(region);
    state.furthest = Math.max(state.furthest, region + 1);
    if (!stepOnTile(nx, ny)) {
      // The quest object refused the player: step back off it.
      state.player.x = state.prev.x;
      state.player.y = state.prev.y;
      state.turns -= 1;
      return EVENT_MESSAGE;
    }
    if (state.outcome) return EVENT_OVER;
    if (state.phase === 'return' && region === 0) {
      endRun(true, 'The pass is crossed — the quest is done and you are home.');
      return EVENT_OVER;
    }
    foesAct();
    if (state.outcome) return EVENT_OVER;
    if (state.encounter) return EVENT_ENCOUNTER;
    return EVENT_MESSAGE;
  }

  function openEncounter(foe) {
    foe.alerted = true;
    state.encounter = { foe, openedAt: { x: state.player.x, y: state.player.y } };
    say(`A ${foe.name} bars the way. Choose: fight, lure, sneak, or retreat.`);
  }

  /** Resolve the open encounter with one of 'fight' | 'lure' | 'sneak' | 'retreat'. */
  function resolveEncounter(choice) {
    const enc = state.encounter;
    if (!enc || state.outcome) return EVENT_NONE;
    const foe = enc.foe;
    if (choice === 'fight') {
      const blade = hasGear('Ashen Blade');
      let dmg = blade ? 2 : 1;
      if ((foe.kind === 'warden' || foe.kind === 'beast') && !blade) dmg = 0;
      if (dmg === 0) {
        say(quest.needBlade);
        return EVENT_MESSAGE;
      }
      foe.hp -= dmg;
      say(`You strike the ${foe.name} for ${dmg}.`);
      if (foe.hp <= 0) {
        if (foe.kind === 'beast') {
          removeFoe(foe);
          say('The Gloommaw flees shrieking down the far slope!');
          state.encounter = null;
          completeQuest();
          return EVENT_MESSAGE;
        }
        removeFoe(foe);
        state.foesSlain += 1;
        say(`The ${foe.name} falls.`);
        state.encounter = null;
        return EVENT_MESSAGE;
      }
      // It lives: it strikes back.
      hurt(foe.dmg, foe.kind === 'beast' ? 'the Gloommaw' : `a ${foe.name}`);
      if (state.outcome) return EVENT_OVER;
      say(`The ${foe.name} hits you for ${foe.dmg}.`);
      return EVENT_MESSAGE;
    }
    if (choice === 'lure') {
      if (foe.kind === 'warden' || foe.kind === 'beast') {
        say(`The ${foe.name} cannot be lured.`);
        return EVENT_MESSAGE;
      }
      if (state.player.rations <= 0) {
        say('No rations left to lure with.');
        return EVENT_MESSAGE;
      }
      state.player.rations -= 1;
      moveFoeAway(foe, 3);
      foe.alerted = false;
      say(`The ${foe.name} snatches the ration and trots off. (-1 ration)`);
      state.encounter = null;
      return EVENT_MESSAGE;
    }
    if (choice === 'sneak') {
      if (foe.alerted) {
        say(`It has your scent — sneaking fails. The ${foe.name} hits you for ${foe.dmg}.`);
        hurt(foe.dmg, `a ${foe.name}`);
        if (state.outcome) return EVENT_OVER;
        return EVENT_MESSAGE;
      }
      moveFoeAway(foe, 2);
      say(`You slip past while the ${foe.name} looks away.`);
      state.encounter = null;
      return EVENT_MESSAGE;
    }
    if (choice === 'retreat') {
      const back = state.prev;
      if (foeAt(back.x, back.y) === null && tileAt(back.x, back.y) !== TILE.WALL) {
        state.player.x = back.x;
        state.player.y = back.y;
      }
      say(`You give ground. The ${foe.name} holds its ground.`);
      state.encounter = null;
      state.turns += 1;
      return EVENT_MESSAGE;
    }
    return EVENT_NONE;
  }

  function moveFoeAway(foe, steps) {
    for (let i = 0; i < steps; i += 1) {
      const away = DIRS.filter((d) => {
        const nx = foe.x + d.x;
        const ny = foe.y + d.y;
        return !BLOCKED.has(tileAt(nx, ny)) && foeAt(nx, ny) === null && !(nx === state.player.x && ny === state.player.y);
      }).sort((a, b) => manhattan({ x: foe.x + b.x, y: foe.y + b.y }, state.player) - manhattan({ x: foe.x + a.x, y: foe.y + a.y }, state.player));
      if (away.length === 0) break;
      foe.x += away[0].x;
      foe.y += away[0].y;
    }
  }

  function removeFoe(foe) {
    state.foes = state.foes.filter((f) => f !== foe);
  }

  /** Every alerted foe takes one step toward the player; one that reaches the player opens an encounter. */
  function foesAct() {
    for (const foe of [...state.foes]) {
      if (state.outcome || state.encounter) return;
      const dist = manhattan(foe, state.player);
      if (!foe.alerted && dist <= foe.alert) foe.alerted = true;
      if (!foe.alerted || foe.stationary) continue;
      if (dist <= 1) {
        openEncounter(foe);
        return;
      }
      const step = DIRS.filter((d) => {
        const nx = foe.x + d.x;
        const ny = foe.y + d.y;
        if (BLOCKED.has(tileAt(nx, ny)) || tileAt(nx, ny) === TILE.SCREE) return false;
        if (foeAt(nx, ny)) return false;
        if (nx === state.player.x && ny === state.player.y) return false;
        return manhattan({ x: nx, y: ny }, state.player) < dist;
      }).sort((a, b) => manhattan({ x: foe.x + a.x, y: foe.y + a.y }, state.player) - manhattan({ x: foe.x + b.x, y: foe.y + b.y }, state.player))[0];
      if (step) {
        foe.x += step.x;
        foe.y += step.y;
        if (manhattan(foe, state.player) <= 1) {
          openEncounter(foe);
          return;
        }
      }
    }
  }

  /** Eat a ration: +3 HP, outside an encounter. */
  function eatRation() {
    if (state.outcome || state.encounter) return EVENT_NONE;
    if (state.player.rations <= 0) {
      say('No rations left.');
      return EVENT_MESSAGE;
    }
    if (state.player.hp >= state.player.maxHp) {
      say('Already hale — save the ration.');
      return EVENT_MESSAGE;
    }
    state.player.rations -= 1;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3);
    state.turns += 1;
    say('You eat a ration. (+3 HP)');
    foesAct();
    if (state.outcome) return EVENT_OVER;
    if (state.encounter) return EVENT_ENCOUNTER;
    return EVENT_MESSAGE;
  }

  reset();
  return { state, reset, move, resolveEncounter, eatRation, hasGear };
}
