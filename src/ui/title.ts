import { keepShape } from '../data/sizes';
import { MISTAKE_TEXTS, SETTING_TEXTS, TEST_TEXTS } from '../data/texts';
import { BIG_BOXES, SETTINGS_BOX, TEST_ROOM_BOX } from './buttons';
import { COLORS, fillBox, text } from './draw';
import { button } from './kit';
import type { Pictures } from './pictures';
import { drawPinwheel } from './pinwheel';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

/** Instead of the title, when the zones have mistakes. The rest is in the log of the browser. */
export function drawMistakes(ctx: CanvasRenderingContext2D, mistakes: string[]): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, MISTAKE_TEXTS.title, GAME_WIDTH / 2, 80, 32, COLORS.danger);
  mistakes.slice(0, 10).forEach((mistake, i) => text(ctx, mistake, GAME_WIDTH / 2, 150 + i * 36, 19));
}

/** Labels is what the big buttons say, from top to bottom. */
export function drawTitle(ctx: CanvasRenderingContext2D, big: string[], time: number, pictures: Pictures = () => null): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  const painting = pictures('bg_title_a');
  if (painting) {
    const { width, height } = keepShape(Math.max(GAME_HEIGHT, (GAME_WIDTH * painting.height) / painting.width), painting);
    ctx.drawImage(painting.image, (GAME_WIDTH - width) / 2, (GAME_HEIGHT - height) / 2, width, height);
  }
  drawPinwheel(ctx, 800, 190, 52, time);
  text(ctx, 'No Rest Beyond', GAME_WIDTH / 2, 90, 56);
  big.forEach((label, n) => button(ctx, BIG_BOXES[n], label, true));
  button(ctx, SETTINGS_BOX, SETTING_TEXTS.title, true);
  button(ctx, TEST_ROOM_BOX, TEST_TEXTS.title, true);
}
