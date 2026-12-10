// Boot and the one loop: a turn-based game, so the loop only paints and drains
// queued input — one keypress is one turn, and the world advances only when the
// player acts. The game moves between four screens: title, play, paused and
// game over.
//
// ?seed=N fixes the pass. ?shot=start|encounter|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_EAT, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 6;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  // Paint every frame for a short while, not just twice: a resize (the
  // screenshot tool setting the viewport) clears the canvas, and the scene
  // must be repainted after it. Ready is set once the paint is stable.
  const started = performance.now();
  function paint() {
    renderer.draw(world.state, scene.screen);
    if (performance.now() - started < 600) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. The quest: ${world.state.quest.name}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    const outcome = world.state.outcome;
    announce(outcome.won ? `Victory. ${outcome.reason}` : `The run ends. ${outcome.reason}`);
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    const choice = input.takeChoice();

    if (actions & ACTION_RESTART) {
      startGame();
    } else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
    } else if (screen === SCREEN_PAUSED) {
      if (actions & ACTION_PAUSE || actions & ACTION_CONFIRM) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
        renderer.draw(world.state, screen);
        return;
      }
      if (world.state.encounter && choice) {
        world.resolveEncounter(choice);
      } else if (!world.state.encounter) {
        if (actions & ACTION_EAT) world.eatRation();
        const step = input.takeMove();
        if (step) world.move(step.x, step.y);
      }
      if (world.state.outcome) endGame();
    }
    renderer.draw(world.state, screen);
  }

  announce('The Ninefold Pass. Press Space to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
