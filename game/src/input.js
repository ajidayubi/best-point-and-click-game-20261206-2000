// Mouse + keyboard input: converts canvas pixels to logical 1280x720
// coordinates, tracks the hovered hotspot, and forwards clicks/keys to the
// world. Inventory clicks select an item instead of walking.
import { FIELD } from './config.js';
import { HOTSPOTS } from './world.js';

export function attachInput(canvas, world, sfx) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function inventorySlotAt(x, y) {
    if (y < 657 || y > 709) return -1;
    const size = 52;
    const gap = 10;
    const startX = 420;
    for (let i = 0; i < 7; i += 1) {
      const sx = startX + i * (size + gap);
      if (x >= sx && x <= sx + size) return i;
    }
    return -1;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    world.mouse.x = p.x;
    world.mouse.y = p.y;
    if (p.y >= 646) { world.hover = null; return; }
    const h = world.hotspotAt(p.x, p.y);
    world.hover = h ? h.id : null;
  });

  canvas.addEventListener('click', (event) => {
    const p = toLogical(event);
    sfx.unlock();
    if (world.showTitle || world.screen === 'title') { world.clickAt(p.x, p.y); return; }
    if (world.flags.won || world.flags.lost) return;
    if (p.y >= 646) {
      const slot = inventorySlotAt(p.x, p.y);
      if (slot >= 0 && world.inventory[slot]) {
        const item = world.inventory[slot];
        world.selected = world.selected === item ? null : item;
        sfx.click();
      }
      return;
    }
    world.clickAt(p.x, p.y);
  });

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) { world.keys[dir] = true; event.preventDefault(); return; }
    if (event.code === 'KeyE') { world.interactNearest(); }
    if (event.code === 'KeyR') { world.restart(); }
    if (event.code === 'KeyM') {
      const muted = sfx.toggleMute();
      world.say('Nadia', muted ? 'Shh — the bakery is quiet now.' : 'The bakery hums again.');
    }
    if (event.code === 'Escape') { world.selected = null; }
  });
  window.addEventListener('keyup', (event) => {
    const dir = KEYMAP[event.code];
    if (dir) world.keys[dir] = false;
  });

  return { toLogical, inventorySlotAt };
}
