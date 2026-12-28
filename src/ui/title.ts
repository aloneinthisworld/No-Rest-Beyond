import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { FIGHT_TEXTS, HERO_NAMES, MISTAKE_TEXTS, SETTING_TEXTS, TITLE_TEXTS } from '../data/texts';
import { BIG_BOXES, PAIR_BOX, SETTINGS_BOX, START_BOSS_BOX, START_BOX } from './buttons';
import { COLORS, fillBox, text } from './draw';
import { button } from './kit';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

/** Instead of the title, when the zones have mistakes. The rest is in the log of the browser. */
export function drawMistakes(ctx: CanvasRenderingContext2D, mistakes: string[]): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, MISTAKE_TEXTS.title, GAME_WIDTH / 2, 80, 32, COLORS.danger);
  mistakes.slice(0, 10).forEach((mistake, i) => text(ctx, mistake, GAME_WIDTH / 2, 150 + i * 36, 19));
}

/** Labels is what the three big buttons say, from top to bottom. */
export function drawTitle(ctx: CanvasRenderingContext2D, big: string[], pair: PairId): void {
  const { human, animal } = PAIRS[pair];
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, 'No Rest Beyond', GAME_WIDTH / 2, 90, 56);
  big.forEach((label, n) => button(ctx, BIG_BOXES[n], label, true));
  button(ctx, START_BOX, FIGHT_TEXTS.start, true);
  button(ctx, START_BOSS_BOX, FIGHT_TEXTS.startBoss, true);
  button(ctx, PAIR_BOX, TITLE_TEXTS.pair(HERO_NAMES[human], HERO_NAMES[animal]), true);
  button(ctx, SETTINGS_BOX, SETTING_TEXTS.title, true);
}
