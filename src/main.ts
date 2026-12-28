import { CONTENT } from './data/content';
import { ZONES } from './data/zones';
import { save } from './save/saves';
import { loadSettings, saveSettings } from './save/settings';
import { isEnter } from './scenes/scene';
import type { App, Scene } from './scenes/scene';
import { createLoadingScene } from './scenes/loading';
import { createTitleScene } from './scenes/title';
import { createTrippedScene } from './scenes/tripped';
import { createPlayer } from './sound/player';
import { KIT_ART, touch, useKit } from './ui/kit';
import { createPictures, loadPicture } from './ui/pictures';
import { toGame } from './ui/screen';
import type { Point } from './ui/screen';
import { openStage } from './ui/stage';
import { drawPause } from './ui/pause';
import { drawMistakes } from './ui/title';
import { checkContent } from './world/content';
import { checkZones } from './world/zones';

const { canvas, ctx, start, resize } = openStage(draw);

/** A quick tap is seen for at least this long, in milliseconds. */
const PRESS_TIME = 140;
/** At most this long passes between two drawings, so that nobody jumps when the player comes back. */
const LONGEST = 100;
let pressedAt = 0;
let letGoLater = 0;
let nextFrame = 0;
let lastFrame = 0;
/** The player looked at something else, and has not come back with a touch or a key yet. */
let paused = false;
/** The kind words are being drawn right now. */
let tripped = false;

/** What is wrong with the content. Then the game does not start and says so. */
const mistakes = [...checkZones(ZONES), ...checkContent(CONTENT)];
for (const mistake of mistakes) console.error(mistake);

const settings = loadSettings();
const app: App = {
  pictures: createPictures(loadPicture, () => draw()),
  settings,
  sound: createPlayer(settings),
  game: null,
  testing: false,
  go(next) {
    touch(null);
    scene = next;
    lastFrame = performance.now();
  },
  redraw: () => draw(),
  save() {
    if (app.game && !app.testing) save('auto', app.game, Date.now());
  },
  toggle(setting) {
    app.set(setting, !app.settings[setting]);
  },
  set(setting, value) {
    app.settings[setting] = value;
    saveSettings(app.settings);
    app.sound.setVolumes(app.settings);
  },
  press(point) {
    pressAt(point);
    letGo();
  },
};
useKit(app.pictures);
let scene: Scene = createLoadingScene(app, [...KIT_ART, 'bg_title_a'], () => createTitleScene(app));

/** When something breaks, the player sees kind words instead of a frozen picture. */
function trip(error: unknown): void {
  console.error(error);
  paused = false;
  // If even the kind words break, they are not tried again and again.
  if (tripped) return;
  tripped = true;
  app.go(createTrippedScene(app, error));
  // A new size also forgets the settings of a drawing that broke in the middle.
  resize();
  tripped = false;
}

function draw(): void {
  cancelAnimationFrame(nextFrame);
  if (mistakes.length > 0) {
    drawMistakes(ctx, mistakes);
    return;
  }
  const now = performance.now();
  const time = Math.min(now - lastFrame, LONGEST);
  lastFrame = now;
  try {
    scene.draw(ctx, paused ? 0 : time);
  } catch (error) {
    trip(error);
    return;
  }
  if (paused) drawPause(ctx);
  else if (scene.moving) nextFrame = requestAnimationFrame(draw);
}

/** Shows the button under this place as pressed, before anything else happens. */
function pressAt(point: Point): void {
  clearTimeout(letGoLater);
  pressedAt = performance.now();
  touch(point);
}

function letGo(): void {
  clearTimeout(letGoLater);
  letGoLater = window.setTimeout(() => {
    touch(null);
    draw();
  }, Math.max(0, PRESS_TIME - (performance.now() - pressedAt)));
}

/** Where a finger or the mouse is in the game. It may be beside the game too. */
const placeOf = (event: PointerEvent) => toGame({ x: event.clientX, y: event.clientY }, canvas.getBoundingClientRect());
const handOf = (event: PointerEvent) => `pointer ${event.pointerId}`;

// The whole window counts, because thumbs often rest beside the game.
window.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || mistakes.length > 0) return;
  draw(); // Brings the picture up to now, before something changes.
  pressAt(placeOf(event));
  if (goOn()) return;
  scene.down(placeOf(event), handOf(event));
  draw();
});
window.addEventListener('pointermove', (event) => scene.move?.(placeOf(event), handOf(event)));
for (const end of ['pointerup', 'pointercancel'] as const) {
  window.addEventListener(end, (event) => {
    scene.up?.(handOf(event));
    // On a phone, sound is allowed only when the finger is lifted.
    if (!paused) app.sound.wake();
    letGo();
  });
}
window.addEventListener('keydown', (event) => {
  if (event.repeat || mistakes.length > 0) return;
  if (isEnter(event.code)) event.preventDefault();
  draw();
  if (goOn()) return;
  scene.key(event.code);
  draw();
});
window.addEventListener('keyup', (event) => scene.keyUp?.(event.code));
/** A phone call must not cost anybody a fight. */
function pause(): void {
  scene.blur?.();
  paused = scene.pauses ?? false;
  app.sound.pause(true);
  draw();
}

/** The first touch or key after a pause only brings the game back. */
function goOn(): boolean {
  app.sound.pause(false);
  app.sound.wake();
  if (!paused) return false;
  paused = false;
  lastFrame = performance.now();
  draw();
  return true;
}

// Errors after a touch or a key end up here. Errors without an error object come from the browser or an extension.
window.addEventListener('error', ({ error }) => error && trip(error));
window.addEventListener('blur', pause);
// Phones often close a page without a word. Hidden is the last moment that is certain.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') pause();
});
window.addEventListener('pagehide', () => scene.blur?.());
// A long press must not open the menu of the browser while somebody walks.
window.addEventListener('contextmenu', (event) => event.preventDefault());

start();
