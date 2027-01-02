import type { HeroId } from '../data/balance';
import { heroSize, keepShape } from '../data/sizes';
import { MISTAKE_TEXTS, SETTING_TEXTS, TEST_TEXTS } from '../data/texts';
import { breathAt } from './breath';
import { BIG_BOXES, SETTINGS_BOX, TEST_ROOM_BOX } from './buttons';
import { COLORS, FONT, fillBox, text } from './draw';
import { button } from './kit';
import { REST } from './moves';
import type { Pictures } from './pictures';
import { drawPinwheel } from './pinwheel';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import { drawShadow } from './shadow';
import { drawSprite } from './sprite';
import { blend, stamp } from './stamp';

/** Instead of the title, when the zones have mistakes. The rest is in the log of the browser. */
export function drawMistakes(ctx: CanvasRenderingContext2D, mistakes: string[]): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, MISTAKE_TEXTS.title, GAME_WIDTH / 2, 80, 32, COLORS.danger);
  mistakes.slice(0, 10).forEach((mistake, i) => text(ctx, mistake, GAME_WIDTH / 2, 150 + i * 36, 19));
}

/** Until the title has its own painting, the first place of the journey stands behind it. */
export const TITLE_ART = ['bg_title_a', 'bg_zone01_a', 'hero_viktor_usual', 'hero_rose_usual', 'hero_dexter_usual', 'hero_soraya_usual'];
/** Where the family stands. The feet are on one line. */
const FAMILY: [HeroId, number][] = [['viktor', 90], ['soraya', 872], ['rose', 212], ['dexter', 752]];
const GROUND = 432;

/** Big is what the big buttons say, from top to bottom. Without it, a window lies over the title. */
export function drawTitle(ctx: CanvasRenderingContext2D, big: string[] | null, time: number, pictures: Pictures = () => null): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  const painting = pictures('bg_title_a') ?? pictures('bg_zone01_a');
  if (painting) {
    const { width, height } = keepShape(Math.max(GAME_HEIGHT, (GAME_WIDTH * painting.height) / painting.width), painting);
    ctx.drawImage(painting.image, (GAME_WIDTH - width) / 2, (GAME_HEIGHT - height) / 2, width, height);
  }
  for (const [hero, x] of FAMILY) {
    const picture = pictures(`hero_${hero}_usual`);
    if (!picture) continue;
    const size = heroSize(hero, picture);
    drawShadow(ctx, { x, y: GROUND }, size.width);
    // Everyone looks to the middle.
    drawSprite(ctx, picture.image, { x, y: GROUND }, size, breathAt(hero, time), { ...REST, scaleX: x < GAME_WIDTH / 2 ? 1 : -1 });
  }
  drawPinwheel(ctx, 480, 372, 34, time);
  if (!big) return;
  drawName(ctx);
  big.forEach((label, n) => button(ctx, BIG_BOXES[n], label, true));
  button(ctx, SETTINGS_BOX, SETTING_TEXTS.title, true);
  button(ctx, TEST_ROOM_BOX, TEST_TEXTS.title, true);
}

/** The name of the game in heavy gold letters. */
function drawName(ctx: CanvasRenderingContext2D): void {
  const words = 'No Rest Beyond';
  const box = { x: 130, y: 20, width: 700, height: 110 };
  const done = stamp(ctx, 'name', box, (pen) => {
    pen.font = `78px ${FONT}`;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.lineJoin = 'round';
    for (const [line, color, move] of [[15, '#0a0604', 3], [9, '#5f3505', 1]] as const) {
      pen.lineWidth = line;
      pen.strokeStyle = color;
      pen.strokeText(words, box.width / 2, 58 + move);
    }
    pen.fillStyle = blend(pen, [0, 26, 0, 88], [0, '#fff3b0'], [0.45, '#ffc21a'], [0.55, '#d98a0c'], [1, '#8f4d05']);
    pen.fillText(words, box.width / 2, 58);
  });
  if (!done) text(ctx, words, GAME_WIDTH / 2, 78, 70, COLORS.open);
}
