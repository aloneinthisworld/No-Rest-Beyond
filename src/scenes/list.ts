import { buttonBox } from '../ui/buttons';
import { COLORS, text } from '../ui/draw';
import { backdrop, button, header, icon as drawIcon, panel, slot } from '../ui/kit';
import { GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import { drawMoney } from '../ui/money';
import type { Answer, Panel } from './panel';
import { isEnter, numberOf } from './scene';

export interface Row {
  name: string;
  /** One short sentence under the name. */
  effect?: string;
  /** On the right, like how many there are. */
  side?: string;
  sideColor?: string;
  /** Money on the right instead of the side. */
  price?: number;
  /** On the right, under the side. */
  note?: string;
  noteColor?: string;
  icon?: string;
  /** Grey: it is there, but it cannot be used now. */
  dim?: boolean;
  act?: () => void;
}

export interface ListPlan {
  title: () => string;
  /** The money of the pair, on the right of the title. */
  money?: () => number;
  rows: () => Row[];
  /** Said when there are no rows. */
  empty?: string;
  /** Up to five buttons at the bottom. The last one closes, and Escape chooses it. */
  answers: () => (Answer & { chosen?: boolean })[];
}

const FRAME: Box = { x: 34, y: 12, width: GAME_WIDTH - 68, height: 428 };
const TOP = 84;
// On a small phone the game is drawn at about 0.7 of its size, so 70 stays above 48 pixels.
const ROW = 70;
export const ROWS_ON_A_PAGE = 5;
const PADDING = 30;
const ICON = 50;
const PAGE_BOXES: Box[] = [
  { x: 700, y: 18, width: 92, height: 68 },
  { x: 800, y: 18, width: 92, height: 68 },
];

/** A big list over the whole screen, with pages when it is long. The bag, the shop and the saves are all this. */
export function createList({ title, money, rows, empty = '', answers }: ListPlan): Panel {
  let page = 0;
  const pages = () => Math.max(1, Math.ceil(rows().length / ROWS_ON_A_PAGE));
  const turn = (by: number) => (page = Math.min(pages() - 1, Math.max(0, page + by)));
  const onPage = () => rows().slice(page * ROWS_ON_A_PAGE, (page + 1) * ROWS_ON_A_PAGE);
  const rowBox = (n: number): Box => ({ x: FRAME.x, y: TOP + n * ROW, width: FRAME.width, height: ROW });
  const answerBox = (n: number, count: number): Box => ({ ...buttonBox(5 - count + n), y: 446 });

  return {
    draw(ctx) {
      turn(0); // The list may be shorter than before.
      backdrop(ctx);
      panel(ctx, FRAME);
      header(ctx, { x: FRAME.x + 8, y: FRAME.y + 8, width: FRAME.width - 16, height: TOP - FRAME.y - 11 });
      const left = FRAME.x + PADDING;
      const right = FRAME.x + FRAME.width - PADDING;
      const many = pages() > 1;
      text(ctx, title(), left, 52, 30, COLORS.open, 'left');
      if (money) drawMoney(ctx, money(), many ? PAGE_BOXES[0].x - 16 : right, 52, 22);
      if (many) {
        button(ctx, PAGE_BOXES[0], '<', page > 0);
        button(ctx, PAGE_BOXES[1], '>', page < pages() - 1);
      }
      const list = onPage();
      if (list.length === 0) text(ctx, empty, GAME_WIDTH / 2, 230, 24, COLORS.dim);
      list.forEach((row, n) => drawRow(ctx, row, rowBox(n), left, right));
      const buttons = answers();
      buttons.forEach(({ label, chosen }, n) => {
        const box = answerBox(n, buttons.length);
        button(ctx, box, label, !chosen);
      });
    },
    down(point) {
      const buttons = answers();
      const answer = buttons.findIndex((_, n) => isInside(point, answerBox(n, buttons.length)));
      const pageButton = pages() > 1 ? PAGE_BOXES.findIndex((box) => isInside(point, box)) : -1;
      if (answer >= 0) buttons[answer].act();
      else if (pageButton >= 0) turn(pageButton === 0 ? -1 : 1);
      else onPage().find((_, n) => isInside(point, rowBox(n)))?.act?.();
    },
    key(code) {
      const number = numberOf(code);
      if (code === 'Escape') answers().at(-1)!.act();
      else if (code === 'ArrowLeft') turn(-1);
      else if (code === 'ArrowRight') turn(1);
      else if (number > 0) onPage()[number - 1]?.act?.();
      else if (isEnter(code)) onPage()[0]?.act?.();
    },
  };
}

function drawRow(ctx: CanvasRenderingContext2D, row: Row, box: Box, left: number, right: number): void {
  const color = row.dim ? COLORS.dim : COLORS.bone;
  const x = row.icon ? left + ICON + 14 : left;
  slot(ctx, { x: left - 12, y: box.y + 3, width: right - left + 24, height: box.height - 6 });
  if (row.icon) {
    ctx.save();
    if (row.dim) ctx.globalAlpha = 0.45;
    drawIcon(ctx, { x: left, y: box.y + (box.height - ICON) / 2, width: ICON, height: ICON }, row.icon);
    ctx.restore();
  }
  const middle = box.y + box.height / 2;
  text(ctx, row.name, x, row.effect ? middle - 12 : middle, 24, color, 'left');
  if (row.effect) text(ctx, row.effect, x, middle + 15, 18, color, 'left');
  const upper = row.note ? middle - 12 : middle;
  if (row.price !== undefined) drawMoney(ctx, row.price, right, upper, 20, color);
  if (row.side) text(ctx, row.side, right, upper, 20, row.sideColor ?? color, 'right');
  if (row.note) text(ctx, row.note, right, row.side || row.price !== undefined ? middle + 15 : middle, 18, row.noteColor ?? color, 'right');
}
