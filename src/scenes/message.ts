import { PANEL_BOXES } from '../ui/buttons';
import { COLORS, fillBox, text } from '../ui/draw';
import { button, panel } from '../ui/kit';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Answer, Panel } from './panel';
import { isEnter } from './scene';

const BOX = { x: 210, y: 170, width: 540, height: 240 };

/** A few words and one or two answers. The first answer is on the right, and Enter chooses it. */
export function createMessage(title: string, lines: string[], answers: Answer[]): Panel {
  return {
    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = 0.6;
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      ctx.restore();
      panel(ctx, BOX);
      text(ctx, title, GAME_WIDTH / 2, BOX.y + 62, 34, COLORS.open);
      lines.forEach((line, n) => text(ctx, line, GAME_WIDTH / 2, BOX.y + 126 + n * 38, 23));
      answers.forEach(({ label }, n) => button(ctx, boxOf(n, answers.length), label, true));
    },
    down: (point) => answers.find((_, n) => isInside(point, boxOf(n, answers.length)))?.act(),
    key(code) {
      if (isEnter(code)) answers[0].act();
      else if (code === 'Escape') answers.at(-1)!.act();
    },
  };
}

/** One button stands in the middle. */
export function boxOf(n: number, count: number) {
  return count === 1 ? { ...PANEL_BOXES[0], x: (GAME_WIDTH - PANEL_BOXES[0].width) / 2 } : PANEL_BOXES[n];
}
