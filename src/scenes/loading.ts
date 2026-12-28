import { LOADING_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import { COLORS, fillBox, text } from '../ui/draw';
import { drawPinwheel } from '../ui/pinwheel';
import { GAME_HEIGHT, GAME_WIDTH } from '../ui/screen';
import { artOf } from '../world/files';
import type { App, Scene } from './scene';

/** A quick phone sees only a dark moment, never a pinwheel that flashes. */
const QUIET = 250;
/** After this long the game goes on without the rest. Missing pictures are rectangles until they come. */
const PATIENCE = 20000;
const BAR = { x: 330, y: 400, width: 300, height: 8 };

/** Shows a pinwheel until these pictures are here or have failed, and then the next scene. */
export function createLoadingScene(app: App, names: string[], next: () => Scene): Scene {
  let waited = 0;
  names.forEach((name) => app.pictures(name));
  const share = () => names.filter((name) => app.pictures.isSettled(name)).length / names.length;
  return {
    moving: true,
    draw(ctx, time) {
      waited += time;
      const done = names.length === 0 ? 1 : share();
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      if (waited > QUIET) {
        drawPinwheel(ctx, GAME_WIDTH / 2, 210, 70, waited, 3000);
        text(ctx, LOADING_TEXTS.wait, GAME_WIDTH / 2, 440, 20, COLORS.dim);
        fillBox(ctx, BAR, COLORS.empty);
        fillBox(ctx, { ...BAR, width: BAR.width * done }, COLORS.open);
      }
      if (done === 1 || waited > PATIENCE) app.go(next());
    },
    down() {},
    key() {},
  };
}

/** Goes to a scene in this zone. Its pictures come first, and those of other zones are let go. */
export function enterZone(app: App, zone: string, next: () => Scene): void {
  const names = artOf(ZONES.find(({ id }) => id === zone)!);
  app.pictures.keepPlaces(names);
  if (names.every((name) => app.pictures.isSettled(name))) app.go(next());
  else app.go(createLoadingScene(app, names, next));
}
