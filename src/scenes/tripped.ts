import { TRIP_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import { rested } from '../game/game';
import type { Game } from '../game/game';
import { load } from '../save/saves';
import type { Device } from '../save/saves';
import { openCodeBox } from '../ui/code-box';
import { COLORS, fillBox } from '../ui/draw';
import { GAME_HEIGHT, GAME_WIDTH } from '../ui/screen';
import { enterZone } from './loading';
import { createMessage } from './message';
import type { App, Scene } from './scene';
import { createTitleScene } from './title';
import { createWorldScene } from './world';

/** Everything that helps to find the mistake. Nothing in it says who the player is. */
export function detailsOf(error: unknown, game: Game | null, device: string): string {
  const { message, stack } = error instanceof Error ? error : { message: String(error), stack: '' };
  const where = game ? `${game.place.zone}/${game.place.screen}, x ${Math.round(game.x)}, ${game.xp} XP, pair ${game.pair}` : 'no journey';
  return [`No Rest Beyond: ${message}`, where, device, stack ?? ''].join('\n');
}

/** The last good save, at the last lamp. The journey in memory may be broken, so it is not used. */
export function backAtLamp(device?: Device): Game | null {
  const saved = load('auto', ZONES, device);
  if (!saved) return null;
  const { place, x } = saved.game.lamp;
  return { ...rested(saved.game), place, x };
}

/** Something broke. The player loses nothing and can go on. */
export function createTrippedScene(app: App, error: unknown): Scene {
  const details = detailsOf(error, app.game, navigator.userAgent);
  // From now on nothing is saved until a good journey begins again.
  app.game = null;
  const goOn = () => {
    const game = backAtLamp();
    if (!game) return app.go(createTitleScene(app));
    app.testing = false;
    app.game = game;
    enterZone(app, game.place.zone, () => createWorldScene(app, game));
  };
  const message = createMessage(TRIP_TEXTS.title, TRIP_TEXTS.lines, [
    { label: backAtLamp() ? TRIP_TEXTS.lamp : TRIP_TEXTS.start, act: goOn },
    { label: TRIP_TEXTS.copy, act: () => openCodeBox({ words: details, title: TRIP_TEXTS.send }) },
  ]);
  return {
    moving: false,
    draw(ctx, time) {
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      message.draw(ctx, time);
    },
    down: (point) => message.down(point),
    key: (code) => message.key(code),
  };
}
