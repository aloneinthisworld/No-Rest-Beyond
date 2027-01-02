import { ENERGY } from '../data/balance';
import { PAIRS } from '../data/pairs';
import { HERO_NAMES } from '../data/texts';
import { fullHealth } from '../game/game';
import type { Game } from '../game/game';
import { levelOf } from '../game/levels';
import { COLORS } from './draw';
import { FRAME_HEIGHT, unitFrame } from './frames';
import type { Pictures } from './pictures';

const WIDTH = 238;

/** The faces, health and energy of the pair, in the same place as in a fight. */
export function drawCondition(ctx: CanvasRenderingContext2D, game: Game, pictures: Pictures): void {
  const { human, animal } = PAIRS[game.pair];
  [human, animal].forEach((hero, n) => {
    const { health, energy } = game.heroes[hero];
    unitFrame(ctx, { x: 10 + n * (WIDTH + 8), y: 8, width: WIDTH, height: FRAME_HEIGHT }, {
      who: hero,
      name: HERO_NAMES[hero],
      level: levelOf(game.xp),
      picture: pictures(`hero_${hero}_usual`),
      color: COLORS[hero],
      health,
      maxHealth: fullHealth(game, hero),
      energy: Math.floor(energy),
      maxEnergy: ENERGY.max,
    });
  });
}
