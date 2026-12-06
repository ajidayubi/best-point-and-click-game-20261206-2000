// The bakery, its people and its puzzle — pure logic, no DOM, no canvas.
// The renderer reads this state; input calls these methods. Tests drive the
// same methods, so a tested win path is the real win path.
import { BAKE_SECONDS, DIALOGUE_SECONDS, ITEM_ORDER, SUNRISE_SECONDS, WALK, WALK_SPEED } from './config.js';
import { makeRng, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_LOST = 'lost';

// Hotspots: id, label, clickable rect, and where Nadia stands to use it.
export const HOTSPOTS = [
  { id: 'pantry', label: 'Pantry Door', rect: { x: 60, y: 150, w: 110, h: 320 }, stand: { x: 185, y: 540 } },
  { id: 'sacks', label: 'Flour Sacks', rect: { x: 180, y: 370, w: 150, h: 100 }, stand: { x: 255, y: 545 } },
  { id: 'window', label: 'Window', rect: { x: 200, y: 60, w: 260, h: 300 }, stand: { x: 330, y: 520 } },
  { id: 'hook', label: 'Key Hook', rect: { x: 495, y: 140, w: 70, h: 70 }, stand: { x: 520, y: 520 } },
  { id: 'book', label: 'Recipe Book', rect: { x: 440, y: 345, w: 130, h: 65 }, stand: { x: 500, y: 525 } },
  { id: 'bowl', label: 'Mixing Bowl', rect: { x: 575, y: 345, w: 120, h: 65 }, stand: { x: 640, y: 525 } },
  { id: 'drawer', label: 'Counter Drawer', rect: { x: 735, y: 490, w: 95, h: 55 }, stand: { x: 780, y: 565 } },
  { id: 'cat', label: 'Momo the Cat', rect: { x: 515, y: 488, w: 120, h: 52 }, stand: { x: 575, y: 570 } },
  { id: 'oven', label: 'Brick Oven', rect: { x: 955, y: 120, w: 285, h: 350 }, stand: { x: 1000, y: 545 } },
  { id: 'ghost', label: 'Mr. Wisp', rect: { x: 895, y: 430, w: 100, h: 130 }, stand: { x: 940, y: 590 } },
];

const RECIPE_LINE = 'Moonflour, Star-sugar and Ember Yeast — mixed in the bowl, baked in a lit oven. That is the Dawn Loaf.';

export function createWorld(seed, sfx) {
  const rng = makeRng(seed || 7);
  const stars = [];
  for (let i = 0; i < 42; i += 1) {
    stars.push({ x: range(rng, 215, 445), y: range(rng, 75, 300), r: range(rng, 0.8, 2.2), tw: range(rng, 0, 6.28) });
  }
  const motes = [];
  for (let i = 0; i < 26; i += 1) {
    motes.push({ x: range(rng, 230, 560), y: range(rng, 180, 560), s: range(rng, 0.4, 1.4), v: range(rng, 4, 12), ph: range(rng, 0, 6.28) });
  }

  const world = {
    screen: SCREEN_TITLE,
    seed: seed || 7,
    rng,
    stars,
    motes,
    time: 0, // seconds since the night began (play only)
    timeLeft: SUNRISE_SECONDS,
    elapsed: 0,
    nadia: { x: 640, y: 560, tx: 640, ty: 560, walking: false, facing: 1, bob: 0 },
    pendingAction: null, // hotspot id to act on when Nadia arrives
    keys: { up: false, down: false, left: false, right: false },
    inventory: [], // item ids in ITEM_ORDER
    selected: null, // selected inventory item id, or null
    flags: {
      readBook: false, ovenLit: false, doughMixed: false,
      bowlHasDough: false, baking: false, bakeProgress: 0,
      loafBaked: false, won: false, lost: false, catHinted: false, ghostMet: false,
    },
    dialogue: { speaker: '', text: '', until: 0 },
    hover: null, // hovered hotspot id
    mouse: { x: 0, y: 0 },
    particles: [], // {x,y,vx,vy,life,maxLife,color,size}
    sunrise: 0, // 0 night .. 1 full dawn (animates on win)
    ghostBob: 0,
    flame: 0,
    showTitle: true,
  };

  function say(speaker, text) {
    world.dialogue = { speaker, text, until: world.time + DIALOGUE_SECONDS };
  }
  function has(item) { return world.inventory.includes(item); }
  function give(item) {
    if (has(item)) return false;
    world.inventory.push(item);
    world.inventory.sort((a, b) => ITEM_ORDER.indexOf(a) - ITEM_ORDER.indexOf(b));
    sparkle(world.nadia.x, world.nadia.y - 40);
    sfx.pickup();
    return true;
  }
  function take(item) {
    const i = world.inventory.indexOf(item);
    if (i >= 0) world.inventory.splice(i, 1);
    if (world.selected === item) world.selected = null;
  }
  function sparkle(x, y) {
    for (let i = 0; i < 14; i += 1) {
      const a = rng() * Math.PI * 2;
      world.particles.push({
        x, y, vx: Math.cos(a) * range(rng, 20, 70), vy: Math.sin(a) * range(rng, 20, 70) - 30,
        life: 0, maxLife: range(rng, 0.5, 1), color: '#ffd94d', size: range(rng, 2, 4),
      });
    }
  }
  function steam(x, y, n) {
    for (let i = 0; i < (n || 3); i += 1) {
      world.particles.push({
        x: x + range(rng, -14, 14), y, vx: range(rng, -6, 6), vy: range(rng, -46, -26),
        life: 0, maxLife: range(rng, 0.8, 1.6), color: 'rgba(240, 235, 220, 0.55)', size: range(rng, 5, 10),
      });
    }
  }

  function missingIngredients() {
    return ['moonflour', 'starsugar', 'emberyeast'].filter((it) => !has(it));
  }

  function lightOven() {
    world.flags.ovenLit = true;
    sfx.crackleStart();
    sfx.success();
    say('Nadia', 'There — the oven wakes up! Warmth at last. Now, Ember Yeast from its embers.');
  }
  function startBaking() {
    take('dough');
    world.flags.baking = true;
    world.flags.bakeProgress = 0;
    world.flags.bowlHasDough = false;
    say('Nadia', 'Into the oven, little loaf. Rise, rise...');
    sfx.success();
  }
  function finishBaking() {
    world.flags.baking = false;
    world.flags.loafBaked = true;
    give('dawnloaf');
    say('Nadia', 'The Dawn Loaf! Golden, steaming — it smells like morning itself.');
    sfx.success();
  }
  function winGame() {
    world.flags.won = true;
    world.screen = SCREEN_WIN;
    world.sunrise = Math.min(world.sunrise, 0.05);
    sfx.win();
    sfx.crackleStop();
    say('Mr. Wisp', 'A hundred years of waiting... and it tastes like sunrise. Thank you, Nadia.');
  }

  // The one action per hotspot. Returns true when Nadia did something.
  function actOn(id) {
    const f = world.flags;
    switch (id) {
      case 'book': {
        if (!f.readBook) {
          f.readBook = true;
          say('Nadia', `The old recipe, in grandmother's hand: ${RECIPE_LINE}`);
        } else {
          say('Nadia', `The recipe again: ${RECIPE_LINE}`);
        }
        sfx.click();
        return true;
      }
      case 'sacks': {
        if (!has('moonflour')) {
          give('moonflour');
          say('Nadia', 'Moonflour — ground from wheat that only grows under a full moon.');
        } else {
          say('Nadia', 'Only dust and dreams left in the sacks.');
          sfx.click();
        }
        return true;
      }
      case 'hook': {
        if (!has('pantrykey')) {
          give('pantrykey');
          say('Nadia', 'The pantry key! Momo was right — it hung by the window all along.');
        } else {
          say('Nadia', 'The hook is empty now.');
          sfx.click();
        }
        return true;
      }
      case 'pantry': {
        if (!has('pantrykey')) {
          say('Nadia', 'Locked tight. The key must be somewhere in this room...');
          sfx.fail();
        } else if (!has('starsugar')) {
          give('starsugar');
          say('Nadia', 'Star-sugar — it sparkles like the sky fell into the jar.');
        } else {
          say('Nadia', 'The pantry holds only jars of jam now.');
          sfx.click();
        }
        return true;
      }
      case 'drawer': {
        if (!has('matches')) {
          give('matches');
          say('Nadia', 'Matches! One strike and the oven will wake.');
        } else {
          say('Nadia', 'Empty, except for a single crumb.');
          sfx.click();
        }
        return true;
      }
      case 'oven': {
        if (!f.ovenLit) {
          if (has('matches')) {
            lightOven();
          } else {
            say('Nadia', 'Cold as the moon. I need fire — matches, somewhere in this room.');
            sfx.fail();
          }
        } else if (!has('emberyeast') && !f.doughMixed) {
          give('emberyeast');
          say('Nadia', 'Ember Yeast, scooped from the warm embers. It hums in my hand.');
        } else if (has('dough')) {
          startBaking();
        } else if (f.baking) {
          say('Nadia', 'Still baking... patience, little loaf.');
          sfx.click();
        } else {
          say('Nadia', 'The oven hums, warm and ready.');
          sfx.click();
        }
        return true;
      }
      case 'bowl': {
        if (f.bowlHasDough || has('dough')) {
          say('Nadia', 'The dough is ready. Into the lit oven it goes.');
          sfx.click();
        } else if (f.baking || f.loafBaked) {
          say('Nadia', 'The bowl is empty — the loaf is already on its way.');
          sfx.click();
        } else {
          const missing = missingIngredients();
          if (missing.length === 0) {
            take('moonflour'); take('starsugar'); take('emberyeast');
            give('dough');
            f.doughMixed = true;
            f.bowlHasDough = true;
            say('Nadia', 'Moonflour, Star-sugar, Ember Yeast... stirred together. The dough glows faintly!');
            sfx.success();
          } else {
            const names = { moonflour: 'Moonflour', starsugar: 'Star-sugar', emberyeast: 'Ember Yeast' };
            say('Nadia', `Not yet — the bowl still needs ${missing.map((m) => names[m]).join(' and ')}.`);
            sfx.fail();
          }
        }
        return true;
      }
      case 'cat': {
        if (!f.catHinted) {
          f.catHinted = true;
          say('Momo', 'Purrr... Momo stares at the hook by the window, then back at you. The key, perhaps?');
        } else {
          say('Momo', 'Purrr... Momo kneads the rug, dreaming of warm milk.');
        }
        sfx.pickup();
        return true;
      }
      case 'ghost': {
        if (has('dawnloaf')) {
          take('dawnloaf');
          winGame();
        } else if (!f.ghostMet) {
          f.ghostMet = true;
          say('Mr. Wisp', 'A hundred years I have waited by this door... for the smell of the Dawn Loaf. Do you bake it tonight?');
        } else {
          say('Mr. Wisp', 'The Dawn Loaf, please... before the sun comes up. I can almost taste the morning.');
        }
        sfx.click();
        return true;
      }
      case 'window': {
        if (f.won) {
          say('Nadia', 'Look — the sun! The town is waking up.');
        } else {
          say('Nadia', 'The moon is high and the night is young. Dawn feels far away... but it is coming.');
        }
        sfx.click();
        return true;
      }
      default:
        return false;
    }
  }

  // Try to use the selected inventory item on a hotspot.
  function useItemOn(item, hotspotId) {
    if (item === 'matches' && hotspotId === 'oven' && !world.flags.ovenLit) { lightOven(); return true; }
    if (item === 'dough' && hotspotId === 'oven' && world.flags.ovenLit && !world.flags.baking) { startBaking(); return true; }
    if (item === 'dawnloaf' && hotspotId === 'ghost') { take('dawnloaf'); winGame(); return true; }
    if (item === 'pantrykey' && hotspotId === 'pantry' && !has('starsugar')) { give('starsugar'); say('Nadia', 'The key turns... Star-sugar, sparkling in its jar.'); return true; }
    const names = { moonflour: 'Moonflour', starsugar: 'Star-sugar', emberyeast: 'Ember Yeast', matches: 'Matches', pantrykey: 'Pantry Key', dough: 'Dough', dawnloaf: 'Dawn Loaf' };
    say('Nadia', `The ${names[item] || item} does not belong there.`);
    sfx.fail();
    return false;
  }

  function hotspotAt(x, y) {
    for (const h of HOTSPOTS) {
      const r = h.rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return h;
    }
    return null;
  }

  function walkTo(x, y) {
    const n = world.nadia;
    n.tx = Math.max(WALK.minX, Math.min(WALK.maxX, x));
    n.ty = Math.max(WALK.minY, Math.min(WALK.maxY, y));
    n.walking = true;
  }

  // A click in the scene: hotspot (walk there, then act) or floor (walk).
  function clickAt(x, y) {
    if (world.screen === SCREEN_TITLE) {
      world.screen = SCREEN_PLAY;
      world.showTitle = false;
      say('Nadia', 'Midnight. The Dawn Loaf must be ready before sunrise, or the town sleeps one more day...');
      sfx.unlock();
      return 'start';
    }
    if (world.flags.won || world.flags.lost) return 'over';
    const h = hotspotAt(x, y);
    if (h) {
      walkTo(h.stand.x, h.stand.y);
      world.pendingAction = h.id;
      return h.id;
    }
    walkTo(x, y);
    world.pendingAction = null;
    return 'walk';
  }

  function nearestHotspot() {
    const n = world.nadia;
    let best = null;
    let bestD = Infinity;
    for (const h of HOTSPOTS) {
      const cx = h.rect.x + h.rect.w / 2;
      const cy = h.rect.y + h.rect.h / 2;
      const d = Math.hypot(cx - n.x, cy - n.y);
      if (d < bestD) { bestD = d; best = h; }
    }
    return bestD < 260 ? best : null;
  }

  function interactNearest() {
    const h = nearestHotspot();
    if (!h) { say('Nadia', 'Nothing to do here.'); return null; }
    walkTo(h.stand.x, h.stand.y);
    world.pendingAction = h.id;
    return h.id;
  }

  function restart() {
    // Reset every data field in place (methods close over this same object,
    // so they must stay attached to it — never swap the object itself).
    const fresh = createWorld(world.seed, sfx);
    for (const k of Object.keys(fresh)) {
      if (typeof fresh[k] !== 'function') world[k] = fresh[k];
    }
    world.screen = SCREEN_PLAY;
    world.showTitle = false;
    say('Nadia', 'Midnight. The Dawn Loaf must be ready before sunrise, or the town sleeps one more day...');
  }

  function score() {
    return Math.max(0, 1000 - Math.floor(world.elapsed));
  }

  function step(dt) {
    world.time += dt;
    world.ghostBob += dt;
    world.flame += dt;
    if (world.screen === SCREEN_PLAY && !world.flags.won && !world.flags.lost) {
      world.elapsed += dt;
      world.timeLeft = Math.max(0, SUNRISE_SECONDS - world.elapsed);
      if (world.timeLeft <= 0) {
        world.flags.lost = true;
        world.screen = SCREEN_LOST;
        sfx.crackleStop();
        say('Nadia', 'Dawn came... and the town sleeps on. One more night, then — I will bake it tomorrow.');
      }
    }
    if (world.flags.won && world.sunrise < 1) world.sunrise = Math.min(1, world.sunrise + dt / 3);
    if (world.dialogue.text && world.time > world.dialogue.until) world.dialogue = { speaker: '', text: '', until: 0 };

    // Nadia walks: keyboard first, else toward her click target.
    const n = world.nadia;
    let mx = 0;
    let my = 0;
    if (world.keys.left) mx -= 1;
    if (world.keys.right) mx += 1;
    if (world.keys.up) my -= 1;
    if (world.keys.down) my += 1;
    if (mx !== 0 || my !== 0) {
      world.pendingAction = null;
      n.walking = true;
      const len = Math.hypot(mx, my);
      n.x = Math.max(WALK.minX, Math.min(WALK.maxX, n.x + (mx / len) * WALK_SPEED * dt));
      n.y = Math.max(WALK.minY, Math.min(WALK.maxY, n.y + (my / len) * WALK_SPEED * dt));
      n.facing = mx !== 0 ? Math.sign(mx) : n.facing;
      n.bob += dt * 10;
    } else if (n.walking) {
      const dx = n.tx - n.x;
      const dy = n.ty - n.y;
      const d = Math.hypot(dx, dy);
      if (d < 4) {
        n.x = n.tx; n.y = n.ty; n.walking = false;
        if (world.pendingAction) {
          const id = world.pendingAction;
          world.pendingAction = null;
          if (world.selected) useItemOn(world.selected, id);
          else actOn(id);
        }
      } else {
        n.x += (dx / d) * WALK_SPEED * dt;
        n.y += (dy / d) * WALK_SPEED * dt;
        n.facing = dx !== 0 ? Math.sign(dx) : n.facing;
        n.bob += dt * 10;
      }
    }

    // Baking progresses; steam rises from the oven while it burns.
    if (world.flags.baking) {
      world.flags.bakeProgress += dt / BAKE_SECONDS;
      if (rng() < dt * 8) steam(1100, 300, 1);
      if (world.flags.bakeProgress >= 1) finishBaking();
    } else if (world.flags.ovenLit && rng() < dt * 3) {
      steam(1100, 330, 1);
    }
    // Dust motes drift down through the moonbeam.
    for (const m of world.motes) {
      m.y += m.v * dt;
      m.x += Math.sin(world.time * 0.5 + m.ph) * 4 * dt;
      if (m.y > 620) { m.y = 180; m.x = range(rng, 230, 560); }
    }
    // Particles age out.
    for (let i = world.particles.length - 1; i >= 0; i -= 1) {
      const p = world.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 12 * dt;
      if (p.life >= p.maxLife) world.particles.splice(i, 1);
    }
  }

  Object.assign(world, {
    say, has, give, take, actOn, useItemOn, hotspotAt, walkTo, clickAt,
    interactNearest, nearestHotspot, restart, score, step, sparkle, steam,
    missingIngredients,
  });
  return world;
}
