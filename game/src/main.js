// KESTREL REACH — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between five screens: title, play, paused, ship lost and survey complete.
//
// ?seed=N fixes the map. ?shot=cover|start|discovery|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, FIELD, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { EVENT_COMPLETE, EVENT_DISCOVER, EVENT_DOCK, EVENT_FLARE_WARN, EVENT_HIT, EVENT_LOST, EVENT_PICKUP, EVENT_RESCUE, EVENT_SCAN, createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SCAN, createInput } from './input.js';
import { createAudio } from './audio.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** The camera the renderer uses, so a click on the map lands in the world. */
function cameraOf(state) {
  return {
    x: Math.min(Math.max(state.ship.x - VIEW.width / 2, 0), FIELD.width - VIEW.width),
    y: Math.min(Math.max(state.ship.y - VIEW.height / 2, 0), FIELD.height - VIEW.height),
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // A scan press survives until a simulation step consumes it: a frame whose
  // accumulator has not reached a step yet must not swallow the action.
  let scanQueued = false;

  // For play-testing: the live world, readable from the console.
  window.__kestrel = { world, get screen() { return screen; } };

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Chart all seven worlds, and mind your fuel.');
  }

  function endGame(lost) {
    screen = lost ? SCREEN_OVER : SCREEN_COMPLETE;
    if (world.state.credits > best) {
      best = world.state.credits;
      saveBest(best);
    }
    announce(lost
      ? `Ship lost. ${world.state.credits} credits banked.`
      : `Survey complete. ${world.state.credits} credits.`);
  }

  function handleSounds(events) {
    if (events & EVENT_SCAN) audio.scan();
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_DOCK) audio.dock();
    if (events & EVENT_DISCOVER) audio.discover();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_FLARE_WARN) audio.warn();
    if (events & EVENT_RESCUE) audio.warn();
    if (events & EVENT_COMPLETE) audio.complete();
    if (events & EVENT_LOST) audio.lost();
  }

  function handleClick(click) {
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_COMPLETE) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // A click on the map sets a navigation beacon in the world.
    const cam = cameraOf(world.state);
    const scaleX = canvas.clientWidth / VIEW.width;
    const scaleY = canvas.clientHeight / VIEW.height;
    world.state.beacon = {
      x: Math.min(Math.max(cam.x + click.x / scaleX, 0), FIELD.width),
      y: Math.min(Math.max(cam.y + click.y / scaleY, 0), FIELD.height),
    };
  }

  function step(scanQueued) {
    const controls = {
      turn: input.turn(),
      thrust: input.thrusting(),
      brake: input.braking(),
      scan: scanQueued,
    };
    const events = world.step(STEP, controls);
    handleSounds(events);
    if (events & EVENT_COMPLETE) endGame(false);
    else if (events & EVENT_LOST) endGame(true);
    handleClick(input.takeClick());
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_COMPLETE) {
      if (actions & ACTION_CONFIRM) startGame();
      handleClick(input.takeClick());
      // The title's backdrop drifts: asteroids move, nothing scores.
      world.step(STEP, { turn: 0, thrust: false, brake: false, scan: false });
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
        accumulator = 0;
      } else {
        if (actions & ACTION_SCAN) scanQueued = true;
        while (accumulator >= STEP && screen === SCREEN_PLAY) {
          step(scanQueued);
          scanQueued = false;
          accumulator -= STEP;
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, now);
  }

  // Leaving the tab pauses a running game rather than letting fuel burn unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Kestrel Reach. Press Space or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
