import { COLORS, fillBox, text } from './draw';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

/** How long the name of a boss belongs to the whole screen. */
export const ENTRANCE = 2000;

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
