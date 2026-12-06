// In-page logic assertions (?selftest=1). They drive the world's own
// methods — the same code the player drives — so a pass here means the
// puzzle chain really works end to end.
import { STEP } from './config.js';
import { createWorld } from './world.js';
import { createSilentAudio } from './audio.js';

export function runSelfTest(world) {
  const results = [];
  const check = (name, cond) => results.push({ name, pass: !!cond });
  const sfx = createSilentAudio();

  // 1. Fresh world
  check('fresh world starts on title with empty inventory', world.screen === 'title' && world.inventory.length === 0);

  // 2. Begin the night
  world.clickAt(640, 360);
  check('click begins play with intro line', world.screen === 'play' && world.dialogue.text.length > 0);

  // 3. Wrong order is refused kindly
  world.actOn('bowl');
  check('bowl refuses without ingredients', !world.has('dough') && /still needs/.test(world.dialogue.text));
  world.actOn('oven');
  check('oven refuses without matches', !world.flags.ovenLit);
  world.actOn('pantry');
  check('pantry refuses without key', !world.has('starsugar'));

  // 4. Ghost waits before the loaf
  world.actOn('ghost');
  check('ghost waits before the loaf', !world.flags.won && /hundred years/.test(world.dialogue.text));

  // 5. Cat hints at the key
  world.actOn('cat');
  check('cat hints at the window hook', world.flags.catHinted && /hook/.test(world.dialogue.text));

  // 6. Gather the ingredients
  world.actOn('sacks');
  check('flour sack gives moonflour', world.has('moonflour'));
  world.actOn('hook');
  check('hook gives pantry key', world.has('pantrykey'));
  world.actOn('pantry');
  check('pantry gives star-sugar with key', world.has('starsugar'));
  world.actOn('drawer');
  check('drawer gives matches', world.has('matches'));

  // 7. Light the oven, take the yeast
  world.actOn('oven');
  check('oven lights with matches', world.flags.ovenLit);
  world.actOn('oven');
  check('lit oven gives ember yeast', world.has('emberyeast'));

  // 8. Mix the dough
  world.actOn('bowl');
  check('bowl mixes dough and consumes ingredients',
    world.has('dough') && !world.has('moonflour') && !world.has('starsugar') && !world.has('emberyeast'));

  // 9. Bake the loaf
  world.actOn('oven');
  check('oven starts baking with dough', world.flags.baking && !world.has('dough'));
  for (let i = 0; i < 8 / STEP; i += 1) world.step(STEP);
  check('bake finishes into a dawn loaf', world.has('dawnloaf') && world.flags.loafBaked);

  // 10. Hand it over: sunrise
  const elapsed = world.elapsed;
  world.actOn('ghost');
  check('ghost + loaf wins the game', world.flags.won && world.screen === 'win');
  check('win score is positive', world.score() > 0 && world.score() <= 1000);
  check('elapsed time was tracked', elapsed > 0);

  // 11. A wrong item use is refused
  const w2 = createWorld(7, sfx);
  w2.clickAt(640, 360);
  w2.give('moonflour');
  check('moonflour on the oven is refused', w2.useItemOn('moonflour', 'oven') === false);

  // 12. Walking + click-to-act works through the real input path
  const w3 = createWorld(7, sfx);
  w3.clickAt(640, 360);
  w3.clickAt(250, 420); // the flour sacks
  for (let i = 0; i < 6 / STEP && !w3.has('moonflour'); i += 1) w3.step(STEP);
  check('clicking sacks walks Nadia there and collects moonflour', w3.has('moonflour'));

  // 13. Restart resets the night
  w3.restart();
  check('restart resets to a fresh night in play', w3.screen === 'play' && w3.inventory.length === 0 && !w3.flags.ovenLit);

  // 14. Dawn without the loaf loses the night
  const w4 = createWorld(7, sfx);
  w4.clickAt(640, 360);
  w4.elapsed = 299.9;
  w4.step(0.2);
  check('sunrise without the loaf loses', w4.flags.lost && w4.screen === 'lost');

  return results;
}
