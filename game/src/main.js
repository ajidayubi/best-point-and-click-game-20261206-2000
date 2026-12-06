// Boot + game loop: fixed 60 Hz steps, canvas scaled to the window.
// ?shot=start|play|mix|dawn stages a deterministic pose for screenshots.
// ?selftest=1 runs the logic assertions in-page and writes the results into
// the document (headless check), instead of starting the game.
import { FIELD, STEP } from './config.js';
import { createAudio, createSilentAudio } from './audio.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { runSelfTest } from './selftest.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const sfx = shot || params.get('selftest') ? createSilentAudio() : createAudio();
const world = createWorld(seed, sfx);

if (params.get('selftest')) {
  const results = runSelfTest(world);
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = results.map((r) => `${r.pass ? 'PASS' : 'FAIL'} ${r.name}`).join('\n');
  document.body.appendChild(pre);
  document.title = results.every((r) => r.pass) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  console.log(pre.textContent);
} else {
  if (shot) {
    stageShot(shot, world);
  }
  attachInput(canvas, world, sfx);

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
