import { MENU_PANEL_TEXTS } from '../data/texts';
import { COLORS, fillBox, text } from '../ui/draw';
import { button } from '../ui/kit';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import type { Answer, Panel } from './panel';
import { isEnter, numberOf } from './scene';

const WIDTH = 270;
const boxOf = (n: number): Box => ({ x: 61 + (n % 3) * (WIDTH + 14), y: 130 + Math.floor(n / 3) * 98, width: WIDTH, height: 84 });

/** The way to everything from the world. The last answer closes it. */
export function createMenu(answers: Answer[]): Panel {
  return {
    draw(ctx) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      ctx.restore();
      text(ctx, MENU_PANEL_TEXTS.title, GAME_WIDTH / 2, 76, 40, COLORS.open);
      answers.forEach(({ label }, n) => button(ctx, boxOf(n), label, true));
    },
    down: (point) => answers.find((_, n) => isInside(point, boxOf(n)))?.act(),
    key(code) {
      if (code === 'Escape' || isEnter(code)) answers.at(-1)!.act();
      else answers[numberOf(code) - 1]?.act();
    },
  };
}
