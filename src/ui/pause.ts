import { PAUSE_TEXTS } from '../data/texts';
import { COLORS, fillBox, text } from './draw';
import { button } from './kit';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

export function drawPause(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.globalAlpha = 0.7;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  ctx.restore();
  text(ctx, PAUSE_TEXTS.title, GAME_WIDTH / 2, 210, 34, COLORS.open);
  button(ctx, { x: 370, y: 250, width: 220, height: 84 }, PAUSE_TEXTS.goOn, true);
}
