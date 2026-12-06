// The screenshot poses behind ?shot=start|play|mix|dawn. Each one reaches its
// frame through the world's own methods (give, actOn, step), so a screenshot
// is a real state of the real game — never a hand-drawn mock. Fixed seed, so
// the same pose always paints the same frame.
import { STEP } from './config.js';

function holdDialogue(world) {
  // Screenshots are taken seconds after load; keep the line on screen.
  if (world.dialogue.text) world.dialogue.until = world.time + 3600;
}

function teleport(world, x, y) {
  world.nadia.x = x;
  world.nadia.y = y;
  world.nadia.tx = x;
  world.nadia.ty = y;
  world.nadia.walking = false;
  world.pendingAction = null;
}

export function stageShot(name, world) {
  world.screen = 'play';
  world.showTitle = false;
  world.timeLeft = 300;
  if (name === 'start') {
    world.showTitle = true;
    teleport(world, 640, 560);
    world.say('Nadia', 'Midnight. The Dawn Loaf must be ready before sunrise, or the town sleeps one more day...');
    holdDialogue(world);
    return { screen: 'title' };
  }
  if (name === 'play') {
    world.give('moonflour');
    world.give('matches');
    world.give('pantrykey');
    world.actOn('book');
    teleport(world, 640, 525);
    holdDialogue(world);
    return { screen: 'play' };
  }
  if (name === 'mix') {
    world.give('matches');
    world.actOn('oven'); // lights the oven
    world.give('moonflour');
    world.give('starsugar');
    world.give('emberyeast');
    world.actOn('bowl'); // mixes the dough
    teleport(world, 1000, 545);
    world.say('Nadia', 'The dough is ready — into the oven!');
    holdDialogue(world);
    return { screen: 'play' };
  }
  if (name === 'dawn') {
    world.give('matches');
    world.actOn('oven'); // lights the oven
    world.give('moonflour');
    world.give('starsugar');
    world.give('emberyeast');
    world.actOn('bowl'); // mixes the dough
    world.actOn('oven'); // starts the bake
    world.flags.bakeProgress = 0.999;
    world.step(STEP * 2); // finishes the bake -> Dawn Loaf
    world.actOn('ghost'); // hands over the loaf -> sunrise
    world.sunrise = 1;
    world.give('dawnloaf'); // staged: the loaf shows in the strip for the shot
    teleport(world, 850, 590); // left of the ghost, clear of his sheet
    holdDialogue(world);
    return { screen: 'win' };
  }
  return stageShot('start', world);
}
