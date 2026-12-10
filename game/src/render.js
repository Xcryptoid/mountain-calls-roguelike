// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred. The map is drawn
// as ASCII glyphs on a grid; the side panel names the seed, the region, the
// quest, the clue and the gear; encounters open as a centred panel with the
// four choices and their costs; the end screen reports the run's outcome.

import { CREDITS, FIELD, FONT, MAP, PALETTE, REGION_SHORT, TILE } from './config.js';
import { regionAt, regionName } from './pass.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CELL = 16;
const MAP_X = 16;
const MAP_Y = 52;
const PANEL_X = 896;
const PANEL_W = 368;
const LOG_Y = 496;
const BOTTOM_Y = 656;

const TILE_COLORS = {
  [TILE.WALL]: PALETTE.wall,
  [TILE.FLOOR]: PALETTE.dim,
  [TILE.MEADOW]: PALETTE.meadow,
  [TILE.PINE]: PALETTE.pine,
  [TILE.SCREE]: PALETTE.scree,
  [TILE.STREAM]: PALETTE.stream,
  [TILE.BRIDGE]: PALETTE.door,
  [TILE.DOOR]: PALETTE.door,
  [TILE.DARK_GATE]: PALETTE.purple,
  [TILE.SHRINE]: PALETTE.purple,
  [TILE.CLUE_STONE]: PALETTE.purple,
  [TILE.GEAR]: PALETTE.blue,
  [TILE.QUEST]: PALETTE.quest,
  [TILE.THORN]: PALETTE.thorn,
  [TILE.ROCKFALL]: PALETTE.rockfall,
};

/** Word-wrap a line to at most `width` characters, keeping words whole. */
function wrap(text, width) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > width && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    if (!fonts.has(size + (bold ? 'b' : ''))) {
      fonts.set(size + (bold ? 'b' : ''), `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    }
    context.font = fonts.get(size + (bold ? 'b' : ''));
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  function glyph(ch, cx, cy, size, color, bold) {
    text(ch, cx + CELL / 2, cy + CELL / 2 + size * 0.36, size, color, 'center', bold);
  }

  function drawHeader(state) {
    const region = regionAt(state.player.x, state.player.y);
    text('THE NINEFOLD PASS', 16, 30, 24, PALETTE.text, 'left', true);
    text(`SEED ${state.seed}`, 560, 28, 18, PALETTE.muted, 'left');
    const phase = state.phase === 'return' ? 'RETURN' : 'OUTWARD';
    text(`${phase} · REGION ${region + 1} / 9 — ${regionName(region).toUpperCase()}`, 1264, 28, 18, PALETTE.gold, 'right', true);
    if (state.phase === 'return' && state.passChanged) {
      text('THE PASS HAS CHANGED — rockfall seals the old road, the mountain stirs', 640, 48, 16, PALETTE.red, 'center', true);
    }
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(16, 40, 1248, 1);
  }

  function drawMap(state) {
    context.textBaseline = 'alphabetic';
    for (let y = 0; y < MAP.rows; y += 1) {
      for (let x = 0; x < MAP.cols; x += 1) {
        const tile = state.tiles[y][x];
        const px = MAP_X + x * CELL;
        const py = MAP_Y + y * CELL;
        if (tile === TILE.FLOOR) {
          text('.', px + CELL / 2, py + CELL / 2 + 5, 14, '#2c3648', 'center');
          continue;
        }
        glyph(tile, px, py, 15, TILE_COLORS[tile] ?? PALETTE.text, tile === TILE.QUEST || tile === TILE.DARK_GATE);
      }
    }
    // The quest object glows; the dark gate is drawn with a frame.
    for (const foe of state.foes) {
      const px = MAP_X + foe.x * CELL;
      const py = MAP_Y + foe.y * CELL;
      const color = foe.kind === 'beast' || foe.kind === 'warden' ? PALETTE.beast : PALETTE.foe;
      glyph(foe.glyph, px, py, 16, color, true);
    }
    const player = state.player;
    const px = MAP_X + player.x * CELL;
    const py = MAP_Y + player.y * CELL;
    context.fillStyle = 'rgba(255, 215, 94, 0.18)';
    context.fillRect(px, py, CELL, CELL);
    glyph('@', px, py, 17, PALETTE.player, true);
    // The open encounter's foe gets a frame so the eye finds it.
    if (state.encounter) {
      const foe = state.encounter.foe;
      context.strokeStyle = PALETTE.red;
      context.lineWidth = 2;
      context.strokeRect(MAP_X + foe.x * CELL - 1, MAP_Y + foe.y * CELL - 1, CELL + 2, CELL + 2);
    }
    // Region borders, faint, so the nine regions read at a glance.
    context.strokeStyle = 'rgba(147, 160, 181, 0.25)';
    context.lineWidth = 1;
    for (const bx of [18, 36]) {
      context.beginPath();
      context.moveTo(MAP_X + bx * CELL, MAP_Y);
      context.lineTo(MAP_X + bx * CELL, MAP_Y + MAP.rows * CELL);
      context.stroke();
    }
    for (const by of [9, 18]) {
      context.beginPath();
      context.moveTo(MAP_X, MAP_Y + by * CELL);
      context.lineTo(MAP_X + MAP.cols * CELL, MAP_Y + by * CELL);
      context.stroke();
    }
  }

  function section(y, title) {
    text(title, PANEL_X, y, 15, PALETTE.dim, 'left', true);
    return y + 22;
  }

  function drawPanel(state) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(PANEL_X - 8, MAP_Y, PANEL_W, 596);
    context.strokeStyle = PALETTE.panelEdge;
    context.strokeRect(PANEL_X - 8, MAP_Y, PANEL_W, 596);
    let y = MAP_Y + 24;
    const inner = PANEL_X + 8;
    const wrapWidth = 36;

    y = section(y, 'QUEST');
    for (const line of wrap(state.quest.name.toUpperCase(), wrapWidth)) {
      text(line, inner, y, 17, PALETTE.gold, 'left', true);
      y += 21;
    }
    for (const line of wrap(state.quest.objective, wrapWidth)) {
      text(line, inner, y, 15, PALETTE.text, 'left');
      y += 19;
    }
    y += 8;
    y = section(y, 'CLUE');
    const clueText = state.clueKnown ? state.quest.clue : 'Not yet found — seek the carved stone in the Pine Steps, region 2.';
    for (const line of wrap(clueText, wrapWidth)) {
      text(line, inner, y, 15, state.clueKnown ? PALETTE.green : PALETTE.muted, 'left');
      y += 19;
    }
    y += 8;
    y = section(y, 'GEAR');
    if (state.gear.length === 0) {
      text('Empty hands — 2 rations.', inner, y, 15, PALETTE.muted, 'left');
      y += 19;
    } else {
      for (const item of state.gear) {
        text(`• ${item}`, inner, y, 15, PALETTE.blue, 'left');
        y += 19;
      }
    }
    const gateNotes = [];
    if (!state.gear.includes('Ember Lantern')) gateNotes.push('Lantern opens the dark tunnel (4→5).');
    if (!state.gear.includes('Iron Boots')) gateNotes.push('Iron Boots cross the scree.');
    if (!state.gear.includes('Ashen Blade')) gateNotes.push('Ashen Blade settles the quest.');
    for (const note of gateNotes) {
      for (const line of wrap(note, wrapWidth)) {
        text(line, inner, y, 14, PALETTE.dim, 'left');
        y += 18;
      }
    }
    y += 8;
    y = section(y, 'VITALS');
    const hearts = '♥'.repeat(state.player.hp) + '·'.repeat(Math.max(0, state.player.maxHp - state.player.hp));
    text(`HP ${hearts}  ${state.player.hp}/${state.player.maxHp}`, inner, y, 16, PALETTE.red, 'left', true);
    y += 22;
    text(`Rations ${state.player.rations} · Turns ${state.turns} · Foes slain ${state.foesSlain}`, inner, y, 15, PALETTE.text, 'left');
    y += 26;
    y = section(y, 'REGIONS 1–9  (quest: 9)');
    const gridX = inner;
    const gridY = y;
    const cellW = 112;
    const cellH = 30;
    for (let r = 0; r < 9; r += 1) {
      const gx = gridX + (r % 3) * cellW;
      const gy = gridY + Math.floor(r / 3) * cellH;
      const current = regionAt(state.player.x, state.player.y) === r;
      const seen = state.visited.has(r);
      context.fillStyle = current ? 'rgba(255, 215, 94, 0.25)' : seen ? '#1a2233' : '#11151f';
      context.fillRect(gx, gy, cellW - 4, cellH - 4);
      context.strokeStyle = current ? PALETTE.gold : PALETTE.panelEdge;
      context.strokeRect(gx, gy, cellW - 4, cellH - 4);
      text(`${r + 1} ${REGION_SHORT[r]}`, gx + 6, gy + 19, 12, current ? PALETTE.gold : seen ? PALETTE.text : PALETTE.dim, 'left', current);
      if (r === 8) text('$', gx + cellW - 16, gy + 20, 14, PALETTE.quest, 'left', true);
    }
  }

  function drawLog(state) {
    let y = LOG_Y + 20;
    text('THE PASS SPEAKS', 16, LOG_Y, 13, PALETTE.dim, 'left', true);
    for (const message of state.messages) {
      text(`> ${message}`, 16, y, 15, PALETTE.muted, 'left');
      y += 20;
    }
  }

  function drawBottom() {
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(16, BOTTOM_Y - 6, 1248, 1);
    text('Move: arrows / WASD / HJKL   ·   E eat   ·   P pause   ·   T restart', 16, BOTTOM_Y + 18, 14, PALETTE.muted, 'left');
    text('An original game by Xcryptoid · ASCII only', 1264, BOTTOM_Y + 18, 14, PALETTE.muted, 'right');
    text('In an encounter: [F]ight  [U] lure with a ration  [N] sneak  [R] retreat', 16, BOTTOM_Y + 40, 14, PALETTE.muted, 'left');
  }

  function drawEncounter(state) {
    const enc = state.encounter;
    if (!enc) return;
    const foe = enc.foe;
    const blade = state.gear.includes('Ashen Blade');
    const fightDmg = (foe.kind === 'warden' || foe.kind === 'beast') && !blade ? 0 : blade ? 2 : 1;
    const box = { x: 220, y: 170, w: 840, h: 330 };
    context.fillStyle = 'rgba(11, 14, 20, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = '#1c1420';
    context.fillRect(box.x, box.y, box.w, box.h);
    context.strokeStyle = PALETTE.red;
    context.lineWidth = 2;
    context.strokeRect(box.x, box.y, box.w, box.h);
    const cx = box.x + box.w / 2;
    text(`A ${foe.name.toUpperCase()} BARS THE WAY`, cx, box.y + 44, 26, PALETTE.red, 'center', true);
    text(`${foe.glyph}  HP ${foe.hp}/${foe.maxHp}  ·  it hits for ${foe.dmg}  ·  ${foe.alerted ? 'it has your scent' : 'it has not noticed you'}`, cx, box.y + 76, 17, PALETTE.text, 'center');
    const choices = [
      ['[F] FIGHT', fightDmg === 0 ? 'your fists glance off — you need the Ashen Blade' : `strike for ${fightDmg}; it hits back for ${foe.dmg} if it lives`],
      ['[U] LURE', foe.kind === 'warden' || foe.kind === 'beast' ? 'it cannot be lured' : `spend 1 ration (you have ${state.player.rations}) — it trots off`],
      ['[N] SNEAK', foe.alerted ? 'it has your scent — sneaking fails and it hits you' : 'slip past while it looks away, unharmed'],
      ['[R] RETREAT', 'give ground and lose a turn — it holds its ground'],
    ];
    let y = box.y + 116;
    for (const [key, cost] of choices) {
      text(key, box.x + 36, y, 20, PALETTE.gold, 'left', true);
      text(cost, box.x + 210, y, 18, PALETTE.text, 'left');
      y += 40;
    }
    text('Choose with F, U, N or R — every choice changes how this ends.', cx, box.y + box.h - 28, 16, PALETTE.muted, 'center');
  }

  function drawCenterPanel(title, lines, prompt, accent) {
    const width = 760;
    // Wrap every line to the panel's width so no line crosses its border.
    const maxChars = Math.floor((width - 90) / (19 * 0.6));
    const wrapped = [];
    for (const line of lines) wrapped.push(...(line === '' ? [''] : wrap(line, maxChars)));
    const height = 150 + wrapped.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(11, 14, 20, 0.78)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, width, height);
    context.strokeStyle = accent ?? PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 40, PALETTE.text, 'center', true);
    let lineY = y + 108;
    for (const line of wrapped) {
      text(line, FIELD.width / 2, lineY, 19, PALETTE.muted, 'center');
      lineY += 30;
    }
    if (prompt) text(prompt, FIELD.width / 2, y + height - 30, 20, PALETTE.gold, 'center');
  }

  function drawTitle(state) {
    const lines = [
      'Nine regions. One @ adventurer. One quest per seed.',
      `This seed's quest: ${state.quest.name} — ${state.quest.objective}`,
      'Gear gates the danger: the lantern, the boots, the blade.',
      'The pass changes behind you. Death ends the run.',
      '',
      CREDITS,
    ];
    drawCenterPanel('THE NINEFOLD PASS', lines, 'Press Space to begin — move with arrows, WASD or HJKL', PALETTE.gold);
  }

  function drawOver(state) {
    const outcome = state.outcome;
    const lines = [
      outcome.reason,
      outcome.questDone
        ? 'Quest: done.'
        : `Quest: not done — ${state.quest.failed}`,
      `Furthest region: ${outcome.furthest} of 9 · Turns: ${outcome.turns} · Foes slain: ${outcome.foesSlain}`,
      `Gear carried: ${outcome.gear.length > 0 ? outcome.gear.join(', ') : 'none'}`,
      '',
      CREDITS,
    ];
    drawCenterPanel(outcome.won ? 'THE RUN ENDS — VICTORY' : 'THE RUN ENDS — SLAIN', lines, 'Press T to try the same seed again', outcome.won ? PALETTE.green : PALETTE.red);
  }

  function drawPaused() {
    drawCenterPanel('PAUSED', ['The mountain waits.'], 'Press P to carry on', PALETTE.blue);
  }

  /** Paint one frame: the field, the panel, the log and the screen's overlay. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawHeader(state);
    drawMap(state);
    drawPanel(state);
    drawLog(state);
    drawBottom();
    if (state.encounter && screen === SCREEN_PLAY) drawEncounter(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
