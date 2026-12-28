import type { HeroId } from '../data/balance';
import { PAIRS } from '../data/pairs';
import { MAX_RANK, SKILLS, treeOf } from '../data/skills';
import type { Rank, SkillId } from '../data/skills';
import { FIGHT_TEXTS, HERO_NAMES, TALENT_TEXTS } from '../data/texts';
import { ableOf } from '../game/game';
import type { Game } from '../game/game';
import { learn, lockedFor, pointsLeft, whyNotLearn } from '../game/talents';
import { buttonBox } from '../ui/buttons';
import { COLORS, fillBox, text } from '../ui/draw';
import { button, icon as drawIcon, panel } from '../ui/kit';
import { iconName } from '../ui/menu';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import { skillWords } from '../ui/skill-words';
import type { Panel } from './panel';
import { isEnter } from './scene';

const TOP = 54;
const ROW = 70;
const ICON = 54;
const COLUMN = { x: 22, width: 450, gap: 16 };
const LEARN_BOX = buttonBox(3);
const BACK_BOX = buttonBox(4);
const WORDS_LEFT = 24;

const boxOf = (column: number, row: number): Box => ({
  x: COLUMN.x + column * (COLUMN.width + COLUMN.gap),
  y: TOP + row * ROW,
  width: COLUMN.width,
  height: ROW,
});

/** Two trees with five skills. One tap shows what the next rank changes, and the button below gives it the point. */
export function createTalents(game: () => Game, change: (next: Game) => void, close: () => void): Panel {
  const { pair } = game();
  const heroes: HeroId[] = [PAIRS[pair].human, PAIRS[pair].animal];
  let column = 0;
  let row = 0;
  const chosen = () => treeOf(heroes[column])[row];

  function give(): void {
    if (whyNotLearn(game(), chosen()) === null) change(learn(game(), chosen()));
  }

  return {
    draw(ctx) {
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      const left = pointsLeft(game(), pair);
      text(ctx, TALENT_TEXTS.points(left), GAME_WIDTH / 2, 28, 24, left > 0 ? COLORS.open : COLORS.dim);
      heroes.forEach((hero, c) => {
        const first = boxOf(c, 0);
        panel(ctx, { ...first, height: 5 * ROW });
        text(ctx, HERO_NAMES[hero], c === 0 ? first.x + 14 : first.x + first.width - 14, 28, 26, COLORS.bone, c === 0 ? 'left' : 'right');
        treeOf(hero).forEach((id, r) => drawSkill(ctx, game(), id, boxOf(c, r), c === column && r === row));
      });
      drawWords(ctx, game(), chosen());
      button(ctx, LEARN_BOX, TALENT_TEXTS.learn, whyNotLearn(game(), chosen()) === null);
      button(ctx, BACK_BOX, FIGHT_TEXTS.back, true);
    },
    down(point) {
      if (isInside(point, LEARN_BOX)) give();
      else if (isInside(point, BACK_BOX)) close();
      for (const c of [0, 1]) {
        for (let r = 0; r < 5; r++) if (isInside(point, boxOf(c, r))) [column, row] = [c, r];
      }
    },
    key(code) {
      if (code === 'Escape') close();
      else if (isEnter(code)) give();
      else if (code === 'ArrowLeft') column = 0;
      else if (code === 'ArrowRight') column = 1;
      else if (code === 'ArrowUp') row = Math.max(0, row - 1);
      else if (code === 'ArrowDown') row = Math.min(4, row + 1);
    },
  };
}

function drawSkill(ctx: CanvasRenderingContext2D, game: Game, id: SkillId, box: Box, isChosen: boolean): void {
  const rank = game.skills[id] ?? 0;
  const locked = lockedFor(game, id);
  const left = box.x + 26;
  const color = rank > 0 ? COLORS.bone : COLORS.dim;
  ctx.save();
  if (rank === 0) ctx.globalAlpha = locked > 0 ? 0.35 : 0.65;
  drawIcon(ctx, { x: left, y: box.y + (ROW - ICON) / 2, width: ICON, height: ICON }, iconName(id));
  ctx.restore();
  text(ctx, SKILLS[id].name, left + ICON + 16, box.y + ROW / 2, 24, color, 'left');
  const right = box.x + box.width - 26;
  if (locked > 0) text(ctx, TALENT_TEXTS.lockedShort(locked), right, box.y + ROW / 2, 18, COLORS.dim, 'right');
  else for (let n = 0; n < MAX_RANK; n++) drawPip(ctx, right - 12 - (MAX_RANK - 1 - n) * 30, box.y + ROW / 2, n < rank);
  if (!isChosen) return;
  ctx.strokeStyle = COLORS.open;
  ctx.lineWidth = 3;
  ctx.strokeRect(box.x + 14, box.y + 4, box.width - 28, ROW - 8);
}

/** A small stone, gold when the rank is learned. */
function drawPip(ctx: CanvasRenderingContext2D, x: number, y: number, on: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  fillBox(ctx, { x: -9, y: -9, width: 18, height: 18 }, COLORS.edge);
  fillBox(ctx, { x: -7, y: -7, width: 14, height: 14 }, on ? COLORS.open : COLORS.night);
  ctx.restore();
}

function drawWords(ctx: CanvasRenderingContext2D, game: Game, id: SkillId): void {
  const rank = game.skills[id] ?? 0;
  const hero = ableOf(game, SKILLS[id].hero);
  const line = (words: string, n: number, color: string) => text(ctx, words, WORDS_LEFT, 428 + n * 32, 19, color, 'left');
  line(`${SKILLS[id].name}: ${SKILLS[id].effect}`, 0, COLORS.open);
  line(rank > 0 ? TALENT_TEXTS.now(skillWords(id, rank as Rank, hero)) : TALENT_TEXTS.notYet, 1, COLORS.bone);
  if (rank < MAX_RANK) line(TALENT_TEXTS.next(skillWords(id, (rank + 1) as Rank, hero)), 2, COLORS.bone);
  const refusal = whyNotLearn(game, id);
  if (refusal) line(refusal, 3, COLORS.dim);
}
