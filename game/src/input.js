// Turkey Run — Thanksgiving Escape: input from keyboard and mouse.
// Keyboard: Up/Space/W jump, Down/S slide, Shift/X dash, P pause,
// R restart, M mute, Enter start. Mouse: click jumps while running, and the pause button
// (top right) plus the big buttons on the title and end screens are
// clickable. The module only records what happened; main.js decides
// what each press means in the current mode.

export function createInput(canvas, onAction) {
  const held = new Set();
  const queue = [];

  function push(action) {
    queue.push(action);
    onAction(action);
  }

  function keyName(event) {
    if (event.code === 'Space') return 'jump';
    if (event.code === 'ArrowUp' || event.code === 'KeyW') return 'jump';
    if (event.code === 'ArrowDown' || event.code === 'KeyS') return 'slide';
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'KeyX') return 'dash';
    if (event.code === 'KeyP') return 'pause';
    if (event.code === 'KeyR') return 'restart';
    if (event.code === 'KeyM') return 'mute';
    if (event.code === 'Enter') return 'start';
    return null;
  }

  window.addEventListener('keydown', (event) => {
    const action = keyName(event);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) {
      held.add(action);
      push(action);
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = keyName(event);
    if (action) held.delete(action);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    push({ type: 'click', x, y });
  });

  // Buttons the renderer draws; hit-testing lives here so main.js only
  // asks "which named button, if any, is at this point?".
  const buttons = [];
  return {
    held,
    queue,
    registerButton(name, x, y, w, h) {
      buttons.push({ name, x, y, w, h });
    },
    clearButtons() {
      buttons.length = 0;
    },
    buttonAt(x, y) {
      for (const b of buttons) {
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.name;
      }
      return null;
    },
  };
}
