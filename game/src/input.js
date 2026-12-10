// Keyboard input for a turn-based roguelike. Movement keys queue one step each
// (a held key does not auto-repeat into many turns); one-shot keys (encounter
// choices, eat, pause, restart, confirm) are queued as flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_EAT = 8;

export const CHOICE_FIGHT = 'fight';
export const CHOICE_LURE = 'lure';
export const CHOICE_SNEAK = 'sneak';
export const CHOICE_RETREAT = 'retreat';

const MOVES = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  KeyK: { x: 0, y: -1 },
  KeyJ: { x: 0, y: 1 },
  KeyH: { x: -1, y: 0 },
  KeyL: { x: 1, y: 0 },
};

const CONFIRM = new Set(['Space', 'Enter']);
const CHOICES = {
  KeyF: CHOICE_FIGHT,
  KeyU: CHOICE_LURE,
  KeyN: CHOICE_SNEAK,
  KeyR: CHOICE_RETREAT,
};

export function createInput() {
  let moves = [];
  let actions = 0;
  let choice = null;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      // A held movement key repeats in the OS; take only the first press.
      if (MOVES[event.code]) event.preventDefault();
      return;
    }
    if (MOVES[event.code]) {
      moves.push(MOVES[event.code]);
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (CHOICES[event.code]) {
      choice = CHOICES[event.code];
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyT') {
      actions |= ACTION_RESTART;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyE') {
      actions |= ACTION_EAT;
      event.preventDefault();
    }
  });

  return {
    /** The next queued step, or null. */
    takeMove() {
      return moves.shift() ?? null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The encounter choice pressed since the last call, or null. */
    takeChoice() {
      const taken = choice;
      choice = null;
      return taken;
    },
  };
}
