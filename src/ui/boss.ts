import type { FightState } from '../combat/types';
import { COLORS, fillBox, text } from './draw';
import { bar } from './kit';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import type { Box } from './screen';

/** How long the name of a boss belongs to the whole screen. */
export const ENTRANCE = 2000;

/** The wide bar of a boss, left of the speed button. */
const BAR: Box = { x: 150, y: 36, width: 640, height: 24 };
/** The words of the fight stand below it. */
export const BOSS_WORDS_LOWER = 54;

export function drawBossBar(ctx: CanvasRenderingContext2D, { enemy }: FightState): void {
  const middle = BAR.x + BAR.width / 2;
  text(ctx, enemy.name, middle, 18, 26, COLORS.open);
  bar(ctx, BAR, enemy.health, enemy.maxHealth, COLORS.health);
  // Two small stones hold the bar.
  for (const x of [BAR.x - 12, BAR.x + BAR.width + 12]) {
    ctx.save();
    ctx.translate(x, BAR.y + BAR.height / 2);
    ctx.rotate(Math.PI / 4);
    fillBox(ctx, { x: -9, y: -9, width: 18, height: 18 }, COLORS.edge);
    fillBox(ctx, { x: -6, y: -6, width: 12, height: 12 }, COLORS.health);
    ctx.restore();
  }
}

/** Darkness, two lines that open, and the name. Left goes from ENTRANCE to 0. */
export function drawEntrance(ctx: CanvasRenderingContext2D, name: string, left: number): void {
  const age = ENTRANCE - left;
  const comes = Math.min(1, age / 500);
  const leaves = Math.min(1, left / 350);
  const eased = 1 - (1 - comes) ** 3;
  ctx.save();
  ctx.globalAlpha = 0.86 * leaves;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  ctx.globalAlpha = leaves * eased;
  const wide = 700 * eased;
  for (const y of [206, 328]) fillBox(ctx, { x: (GAME_WIDTH - wide) / 2, y, width: wide, height: 2 }, COLORS.edge);
  // The name comes closer very slowly the whole time.
  text(ctx, name, GAME_WIDTH / 2, 268, 62 + (8 * age) / ENTRANCE, COLORS.open);
  ctx.restore();
}
