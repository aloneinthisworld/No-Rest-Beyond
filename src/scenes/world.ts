import { MEET } from '../data/meet';
import { WALK } from '../data/walk';
import { ZONES } from '../data/zones';
import { afterFight, fightWith, goTo } from '../game/game';
import type { Game } from '../game/game';
import { WORLD_BACK_BOX } from '../ui/buttons';
import { createHands } from '../ui/hands';
import { GAME_WIDTH, isInside } from '../ui/screen';
import type { Point } from '../ui/screen';
import { drawWorld } from '../ui/world';
import { isCalm, standingEnemies, touched } from '../world/meet';
import type { Standing } from '../world/meet';
import { createWorld, createWorldAt, walk } from '../world/walk';
import { exitTaken, screenAt } from '../world/zones';
import { createFightScene } from './fight';
import type { App, Scene } from './scene';
import { createTitleScene } from './title';

interface Arrival {
  facing?: 1 | -1;
  /** The enemy they just ran away from. It does not attack again at once. */
  fledFrom?: string | null;
}

/** Walking through the world. The game says where the pair is and who is left. */
export function createWorldScene(app: App, game: Game, { facing = 1, fledFrom = null }: Arrival = {}): Scene {
  const widthOf = () => screenAt(ZONES, game.place).width;
  let world = game.x === 0 ? createWorld(widthOf()) : createWorldAt(widthOf(), game.x, facing);
  /** The fingers and keys that walk. */
  const hands = createHands();
  let clock = 0;
  /** How long ago the pair came to this screen. */
  let arrived = 0;
  /** The enemy they walked into, while the picture closes, and for how long already. */
  let met: Standing | null = null;
  let closing = 0;

  const enemies = () => standingEnemies(game.place, screenAt(ZONES, game.place), game.beaten, clock);
  const change = (next: Game) => (app.game = game = next);

  function startFight({ key, id }: Standing): void {
    change({ ...game, x: world.human.x });
    const { facing: looks } = world.human;
    app.go(
      createFightScene(app, {
        setup: fightWith(game, id),
        done: (fight) => {
          change(afterFight(game, key, fight));
          return createWorldScene(app, game, { facing: looks, fledFrom: fight.result === 'won' ? null : key });
        },
      }),
    );
  }

  function goBack(): void {
    change({ ...game, x: world.human.x });
    app.go(createTitleScene(app, game.pair));
  }

  function live(time: number): void {
    arrived += time;
    if (met) {
      closing += time;
      world = walk(world, 0, time);
      return;
    }
    clock += time;
    world = walk(world, hands.direction(), time);
    const next = exitTaken(ZONES, game.place, world, hands.direction());
    if (next) {
      const { width } = screenAt(ZONES, next.place);
      world = createWorld(width, next.from);
      change(goTo(game, next.place, world.human.x));
      arrived = 0;
      fledFrom = null;
    }
    if (fledFrom && isCalm(enemies(), world.human.x, fledFrom)) fledFrom = null;
    met = touched(enemies(), world.human.x, fledFrom);
  }

  const sideOf = ({ x }: Point) => (x < GAME_WIDTH / 2 ? -1 : 1);
  return {
    moving: true,
    draw(ctx, time) {
      live(time);
      const view = {
        screen: screenAt(ZONES, game.place),
        enemies: enemies(),
        dark: Math.max(0, 1 - arrived / WALK.fadeTime),
        closed: Math.min(1, closing / MEET.closeTime),
      };
      drawWorld(ctx, world, view, game.pair, app.pictures, clock);
      if (met && closing >= MEET.closeTime) startFight(met);
    },
    down(point, by) {
      if (met) return;
      if (isInside(point, WORLD_BACK_BOX)) goBack();
      else hands.press(by, sideOf(point));
    },
    move(point, by) {
      if (hands.isHeld(by)) hands.press(by, sideOf(point));
    },
    up: (by) => hands.release(by),
    key(code) {
      if (code === 'ArrowLeft' || code === 'KeyA') hands.press(code, -1);
      else if (code === 'ArrowRight' || code === 'KeyD') hands.press(code, 1);
      else if (code === 'Escape' && !met) goBack();
    },
    keyUp: (code) => hands.release(code),
    blur: () => hands.releaseAll(),
  };
}
