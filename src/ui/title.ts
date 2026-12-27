import { FIGHT_TEXTS, TITLE_TEXTS } from '../data/texts';
import { SHAKE_BOX, START_BOSS_BOX, START_BOX } from './buttons';
import { COLORS, button, fillBox, text } from './draw';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';

export function drawTitle(ctx: CanvasRenderingContext2D, shake: boolean): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  text(ctx, 'No Rest Beyond', GAME_WIDTH / 2, 220, 56);
  button(ctx, START_BOX, FIGHT_TEXTS.start, true);
  button(ctx, START_BOSS_BOX, FIGHT_TEXTS.startBoss, true);
  button(ctx, SHAKE_BOX, TITLE_TEXTS.shake(shake), true);
}
