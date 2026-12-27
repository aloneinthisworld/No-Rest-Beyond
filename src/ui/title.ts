import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { FIGHT_TEXTS, HERO_NAMES, TITLE_TEXTS } from '../data/texts';
import { PAIR_BOX, SHAKE_BOX, START_BOSS_BOX, START_BOX, WALK_BOX } from './buttons';
import { COLORS, fillBox, text } from './draw';
import { button } from './kit';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

export function drawTitle(ctx: CanvasRenderingContext2D, pair: PairId, shake: boolean): void {
  const { human, animal } = PAIRS[pair];
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, 'No Rest Beyond', GAME_WIDTH / 2, 130, 56);
  button(ctx, WALK_BOX, TITLE_TEXTS.walk, true);
  button(ctx, START_BOX, FIGHT_TEXTS.start, true);
  button(ctx, START_BOSS_BOX, FIGHT_TEXTS.startBoss, true);
  button(ctx, PAIR_BOX, TITLE_TEXTS.pair(HERO_NAMES[human], HERO_NAMES[animal]), true);
  button(ctx, SHAKE_BOX, TITLE_TEXTS.shake(shake), true);
}
