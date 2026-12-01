// Keyboard and pointer input. The pointer is the watering can: its field position is read
// every frame, and clicks are queued with their field position so the loop can act on the
// bed or seed card under the can. Keys 1-3 pick a seed; Space waters the bed under the can.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const PAUSE = new Set(['KeyP', 'Escape']);
const CONFIRM = new Set(['Space', 'Enter']);

export function createInput(canvas) {
  let actions = 0;
  let pointer = { x: 640, y: 360 };
  let pointerSeen = false;
  const clicks = [];
  let selectKey = -1;

  function toField(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  }

  window.addEventListener('keydown', (event) => {
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (event.code === 'Digit1') selectKey = 0;
    else if (event.code === 'Digit2') selectKey = 1;
    else if (event.code === 'Digit3') selectKey = 2;
    else return;
    event.preventDefault();
  });
  window.addEventListener('blur', () => {
    pointerSeen = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    pointer = toField(event);
    pointerSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toField(event));
    event.preventDefault();
  });

  return {
    /** The can's field position, and whether the pointer has moved yet. */
    pointer() {
      return { x: pointer.x, y: pointer.y, seen: pointerSeen };
    },
    /** Clicks since the last call, each a field position {x, y}. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    /** A seed key pressed since the last call (0, 1, 2) or -1. */
    takeSelectKey() {
      const key = selectKey;
      selectKey = -1;
      return key;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
