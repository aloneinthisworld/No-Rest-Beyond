import { ENERGY } from '../data/balance';
import { MEET } from '../data/meet';
import { PAIRS } from '../data/pairs';
import { HERO_NAMES, WORLD_TEXTS } from '../data/texts';
import { fullHealth } from '../game/game';
import type { Game } from '../game/game';
import { levelOf } from '../game/levels';
import { COLORS, fillBox, text } from './draw';

const WIDTH = 140;
const LEFT = 650;
const TOP = 24;

/** How strongly the bars are seen, from 0 to 1, this long after the last change. */
export function barsShown(since: number): number {
  return Math.min(1, Math.max(0, 1 - (since - MEET.barsTime) / MEET.barsFade));
}

/** Small and quiet: health and energy of the pair in the corner, without numbers. */
export function drawCondition(ctx: CanvasRenderingContext2D, game: Game, since: number): void {
  const shown = barsShown(since);
  if (shown === 0) return;
  const { human, animal } = PAIRS[game.pair];
  ctx.save();
  ctx.globalAlpha = shown;
  [human, animal].forEach((hero, n) => {
    const x = LEFT + n * (WIDTH + 16);
    const { health, energy } = game.heroes[hero];
    text(ctx, HERO_NAMES[hero], x, TOP, 18, COLORS.bone, 'left');
    smallBar(ctx, x, TOP + 15, health / fullHealth(game, hero), COLORS.health);
    smallBar(ctx, x, TOP + 30, energy / ENERGY.max, COLORS.energy);
  });
  text(ctx, WORLD_TEXTS.level(levelOf(game.xp)), LEFT - 20, TOP, 18, COLORS.open, 'right');
  ctx.restore();
}

function smallBar(ctx: CanvasRenderingContext2D, x: number, y: number, share: number, color: string): void {
  fillBox(ctx, { x: x - 1, y: y - 1, width: WIDTH + 2, height: 11 }, COLORS.edge);
  fillBox(ctx, { x, y, width: WIDTH, height: 9 }, COLORS.empty);
  fillBox(ctx, { x, y, width: WIDTH * Math.min(1, share), height: 9 }, color);
}
