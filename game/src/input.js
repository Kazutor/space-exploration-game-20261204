// Keyboard and mouse, reduced to one input vector per frame: thrustX/thrustY
// in [-1, 1], scan true while the player holds E or the mouse on a target, and
// edge-triggered actions (confirm, pause, restart) the loop consumes once.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const THRUST_KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let mouseDown = false;
  let mouseX = 0;
  let mouseY = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyR') {
      actions |= ACTION_RESTART;
    }
    if (event.code.startsWith('Arrow')) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    mouseDown = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  function onMouseMove(event) {
    mouseX = event.clientX;
    mouseY = event.clientY;
  }

  function onBlur() {
    held.clear();
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);

  /** The thrust vector this frame, normalised so diagonals are not faster. */
  function thrustVector() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const dir = THRUST_KEYS[code];
      if (dir) {
        x += dir[0];
        y += dir[1];
      }
    }
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  /** True while the player holds E, or holds the mouse button down. */
  function scanning() {
    return held.has('KeyE') || mouseDown;
  }

  /** The mouse position in page pixels, for click-to-scan targeting. */
  function mousePosition() {
    return { x: mouseX, y: mouseY };
  }

  /** Actions pressed since the last call; reading them clears them. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  return { thrustVector, scanning, mousePosition, takeActions };
}
