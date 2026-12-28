import { PAIRS } from '../data/pairs';
import type { HeroId } from '../data/balance';
import { HERO_NAMES, STAT_NAMES, WORLD_TEXTS } from '../data/texts';
import type { Game } from '../game/game';
import { levelOf, statGains } from '../game/levels';
import { COLORS, fillBox, text } from '../ui/draw';
import { button } from '../ui/kit';
import { drawGlow } from '../ui/lights';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import { boxOf } from './message';
import type { Answer, Panel } from './panel';
import { isEnter } from './scene';

/** The moment belongs to the player for two seconds. Then the buttons come. */
const MOMENT = 2000;
const ROW = 32;

export function createLevelUp(before: Game, after: Game, answers: Answer[]): Panel {
  const [from, to] = [levelOf(before.xp), levelOf(after.xp)];
  const { human, animal } = PAIRS[after.pair];
  let age = 0;
  const ready = () => age >= MOMENT;
  return {
    draw(ctx, time) {
      age += time;
      const appears = Math.min(1, age / 500);
      ctx.save();
      ctx.globalAlpha = 0.82 * appears;
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      ctx.restore();
      drawGlow(ctx, GAME_WIDTH / 2, 150, 260 * (0.6 + 0.4 * appears) + 14 * Math.sin(age / 400), appears);
      text(ctx, WORLD_TEXTS.levelUp, GAME_WIDTH / 2, 60, 30, COLORS.bone);
      // The number falls into its place.
      const size = 130 + 120 * (1 - Math.min(1, age / 260)) ** 2;
      text(ctx, String(to), GAME_WIDTH / 2, 156, size, COLORS.open);
      if (age > 700) {
        drawGains(ctx, human, from, to, 300);
        drawGains(ctx, animal, from, to, 660);
      }
      if (ready()) answers.forEach(({ label }, n) => button(ctx, boxOf(n, answers.length), label, true));
    },
    down(point) {
      if (ready()) answers.find((_, n) => isInside(point, boxOf(n, answers.length)))?.act();
    },
    key(code) {
      if (ready() && (isEnter(code) || code === 'Escape')) answers[0].act();
    },
  };
}

function drawGains(ctx: CanvasRenderingContext2D, hero: HeroId, from: number, to: number, x: number): void {
  text(ctx, HERO_NAMES[hero], x, 262, 26, COLORS.open);
  const gains = statGains(hero, from, to);
  (Object.keys(gains) as (keyof typeof gains)[]).forEach((stat, n) => {
    text(ctx, STAT_NAMES[stat], x - 80, 300 + n * ROW, 22, COLORS.bone, 'left');
    text(ctx, `+${gains[stat]}`, x + 80, 300 + n * ROW, 22, COLORS.open, 'right');
  });
}
