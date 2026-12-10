// The seeded mountain pass: nine connected regions in a 3 by 3 grid, carved from
// rock, with two doors on every shared border (a main road and a goat track),
// the dark tunnel gate between regions 4 and 5, the clue stone, the gear, the
// quest object and its guardian, and the ordinary foes. One seed always builds
// the same pass.

import { MAP, REGION_H, REGION_NAMES, REGION_W, TILE } from './config.js';

/** The region number (0..8) a tile sits in. */
export function regionAt(x, y) {
  const rx = Math.min(2, Math.max(0, Math.floor(x / REGION_W)));
  const ry = Math.min(2, Math.max(0, Math.floor(y / REGION_H)));
  return ry * 3 + rx;
}

export function regionName(index) {
  return REGION_NAMES[index] ?? `Region ${index + 1}`;
}

/** The tile rectangle a region covers, walls included. */
function regionBox(index) {
  const rx = index % 3;
  const ry = Math.floor(index / 3);
  return { x0: rx * REGION_W, y0: ry * REGION_H, x1: rx * REGION_W + REGION_W - 1, y1: ry * REGION_H + REGION_H - 1 };
}

function randomFloorIn(rng, tiles, region, avoid) {
  const box = regionBox(region);
  for (let tries = 0; tries < 200; tries += 1) {
    const x = rng.int(box.x0 + 2, box.x1 - 2);
    const y = rng.int(box.y0 + 2, box.y1 - 2);
    if (tiles[y][x] !== TILE.FLOOR) continue;
    if (avoid && avoid.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 3)) continue;
    return { x, y };
  }
  return { x: box.x0 + 2, y: box.y0 + 2 };
}

function scatter(rng, tiles, region, glyph, count, avoid) {
  const placed = [];
  for (let i = 0; i < count; i += 1) {
    const spot = randomFloorIn(rng, tiles, region, avoid);
    tiles[spot.y][spot.x] = glyph;
    placed.push(spot);
  }
  return placed;
}

export function generatePass(rng, quest) {
  const tiles = [];
  for (let y = 0; y < MAP.rows; y += 1) {
    tiles.push(new Array(MAP.cols).fill(TILE.WALL));
  }

  // Carve each region's floor out of the rock.
  for (let region = 0; region < 9; region += 1) {
    const box = regionBox(region);
    for (let y = box.y0 + 1; y < box.y1; y += 1) {
      for (let x = box.x0 + 1; x < box.x1; x += 1) tiles[y][x] = TILE.FLOOR;
    }
  }

  // Two doors on every shared border: the main road and a goat track. A border
  // is two wall lines thick (each region keeps its own edge), so a door opens
  // both lines. The main door between regions 4 and 5 is the dark tunnel gate.
  const mainDoors = [];
  const sideDoors = [];
  /**
   * A second door position near `avoid`, at least `gap` away when the range
   * allows it, otherwise simply different from it: a three-value range cannot
   * hold two positions two apart from a middle draw, so the fallback keeps
   * generation from ever looping on that.
   */
  function spreadInt(min, max, avoid, gap) {
    for (let i = 0; i < 40; i += 1) {
      const v = rng.int(min, max);
      if (Math.abs(v - avoid) >= gap) return v;
    }
    for (let i = 0; i < 40; i += 1) {
      const v = rng.int(min, max);
      if (v !== avoid) return v;
    }
    return avoid === min ? max : min;
  }
  function punchVertical(borderX, topY, bottomY, dark) {
    const mainY = rng.int(topY + 2, bottomY - 2);
    const sideY = spreadInt(topY + 2, bottomY - 2, mainY, 2);
    // On the dark border both doors are tunnel gates: the lantern is the only
    // way through, main road or goat track alike.
    const glyph = dark ? TILE.DARK_GATE : TILE.DOOR;
    tiles[mainY][borderX] = glyph;
    tiles[mainY][borderX - 1] = glyph;
    tiles[sideY][borderX] = glyph;
    tiles[sideY][borderX - 1] = glyph;
    mainDoors.push({ x: borderX, y: mainY, dark: Boolean(dark) });
    mainDoors.push({ x: borderX - 1, y: mainY, dark: Boolean(dark) });
    sideDoors.push({ x: borderX, y: sideY, dark: Boolean(dark) });
    sideDoors.push({ x: borderX - 1, y: sideY, dark: Boolean(dark) });
  }
  function punchHorizontal(borderY, leftX, rightX) {
    const mainX = rng.int(leftX + 2, rightX - 2);
    const sideX = spreadInt(leftX + 2, rightX - 2, mainX, 2);
    tiles[borderY][mainX] = TILE.DOOR;
    tiles[borderY - 1][mainX] = TILE.DOOR;
    tiles[borderY][sideX] = TILE.DOOR;
    tiles[borderY - 1][sideX] = TILE.DOOR;
    mainDoors.push({ x: mainX, y: borderY, dark: false });
    mainDoors.push({ x: mainX, y: borderY - 1, dark: false });
    sideDoors.push({ x: sideX, y: borderY });
    sideDoors.push({ x: sideX, y: borderY - 1 });
  }
  // Vertical borders: between regions 1|2, 2|3, 4|5 (dark), 5|6, 7|8, 8|9.
  punchVertical(18, 1, 7, false);
  punchVertical(36, 1, 7, false);
  punchVertical(18, 10, 16, true);
  punchVertical(36, 10, 16, false);
  punchVertical(18, 19, 25, false);
  punchVertical(36, 19, 25, false);
  // Horizontal borders: between regions 1|4, 2|5, 3|6, 4|7, 5|8, 6|9.
  punchHorizontal(9, 1, 16);
  punchHorizontal(9, 19, 34);
  punchHorizontal(9, 37, 52);
  punchHorizontal(18, 1, 16);
  punchHorizontal(18, 19, 34);
  punchHorizontal(18, 37, 52);

  const darkGate = mainDoors.find((d) => d.dark);

  // Dressing: meadow, pines, thorns and scree, region by region.
  scatter(rng, tiles, 0, TILE.MEADOW, 10);
  scatter(rng, tiles, 1, TILE.MEADOW, 8);
  scatter(rng, tiles, 1, TILE.PINE, 5);
  scatter(rng, tiles, 2, TILE.PINE, 6);
  scatter(rng, tiles, 2, TILE.THORN, 3);
  scatter(rng, tiles, 3, TILE.SCREE, 10);
  scatter(rng, tiles, 3, TILE.THORN, 3);
  scatter(rng, tiles, 4, TILE.PINE, 4);
  scatter(rng, tiles, 5, TILE.SCREE, 8);
  scatter(rng, tiles, 5, TILE.THORN, 3);
  scatter(rng, tiles, 6, TILE.MEADOW, 10);
  scatter(rng, tiles, 6, TILE.PINE, 4);
  scatter(rng, tiles, 6, TILE.THORN, 3);
  scatter(rng, tiles, 7, TILE.THORN, 2);
  scatter(rng, tiles, 8, TILE.PINE, 3);

  // The stream across Riverbend (region 7), crossed by one bridge.
  const streamY = 22;
  for (let x = 2; x <= 16; x += 1) {
    if (tiles[streamY][x] === TILE.FLOOR) tiles[streamY][x] = TILE.STREAM;
  }
  const bridgeX = rng.int(6, 14);
  tiles[streamY][bridgeX] = TILE.BRIDGE;

  // The clue stone in region 2, the gear, the shrine, the quest object.
  const clue = randomFloorIn(rng, tiles, 1);
  tiles[clue.y][clue.x] = TILE.CLUE_STONE;
  const lantern = randomFloorIn(rng, tiles, 2);
  tiles[lantern.y][lantern.x] = TILE.GEAR;
  const boots = randomFloorIn(rng, tiles, 3);
  tiles[boots.y][boots.x] = TILE.GEAR;
  const blade = randomFloorIn(rng, tiles, 5);
  tiles[blade.y][blade.x] = TILE.GEAR;
  const shrine = randomFloorIn(rng, tiles, 7);
  tiles[shrine.y][shrine.x] = TILE.SHRINE;

  const questPos = randomFloorIn(rng, tiles, 8);
  tiles[questPos.y][questPos.x] = quest.kind === 'beast' ? TILE.FLOOR : TILE.QUEST;
  const guardianPos = { x: questPos.x - 1, y: questPos.y };
  if (tiles[guardianPos.y][guardianPos.x] !== TILE.FLOOR) {
    guardianPos.x = questPos.x + 1;
  }
  // The guardian needs clear ground to stand on.
  tiles[guardianPos.y][guardianPos.x] = TILE.FLOOR;

  // Ordinary foes, two to a region where the pass is travelled most.
  const foePlan = [
    { kind: 'wolf', region: 3 },
    { kind: 'wolf', region: 3 },
    { kind: 'mite', region: 4 },
    { kind: 'crow', region: 5 },
    { kind: 'wolf', region: 6 },
    { kind: 'mite', region: 7 },
  ];
  const start = { x: 3, y: 4 };
  const foes = foePlan.map((plan) => {
    const spot = randomFloorIn(rng, tiles, plan.region, [start, clue, lantern, boots, blade, questPos]);
    return { kind: plan.kind, x: spot.x, y: spot.y };
  });

  return {
    tiles,
    start,
    clue,
    gearSpots: { lantern, boots, blade },
    shrine,
    questPos,
    guardianPos,
    guardianKind: quest.guardianKind,
    foes,
    mainDoors,
    sideDoors,
    darkGate,
    streamY,
    bridgeX,
  };
}
