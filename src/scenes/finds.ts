import { FINDS, FIND_IDS } from '../data/collections';
import type { FindId } from '../data/collections';
import { BAG_TEXTS, FIGHT_TEXTS } from '../data/texts';
import type { Game } from '../game/game';
import { luckOf } from '../game/luck';
import { buttonBox } from '../ui/buttons';
import { COLORS, fillBox, text } from '../ui/draw';
import { button, panel } from '../ui/kit';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Panel } from './panel';

const BACK_BOX = { ...buttonBox(4), y: 446 };
const BONES = { x: 34, y: 60, width: 440, height: 374 };
const FISH = { x: 486, y: 60, width: 440, height: 374 };
const BONE_COLORS = ['#d9cdb0', '#c7b893', '#e6dcc4'];
/** More than this is not drawn. The pile is high enough then. */
const MOST_BONES = 160;
const ON_ONE_LINE = 6;

/** Rose's growing pile, and Dexter's fish on a line. */
export function createFinds({ finds }: Game, close: () => void): Panel {
  const amount = (kind: 'bone' | 'fish') =>
    FIND_IDS.filter((id: FindId) => FINDS[id].kind === kind).reduce((sum, id) => sum + (finds[id] ?? 0), 0);
  const [bones, fish] = [amount('bone'), amount('fish')];
  return {
    draw(ctx) {
      fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
      for (const [box, title] of [[BONES, BAG_TEXTS.pile], [FISH, BAG_TEXTS.line]] as const) {
        text(ctx, title, box.x + box.width / 2, 30, 26, COLORS.open);
        panel(ctx, box);
      }
      drawPile(ctx, Math.min(MOST_BONES, bones));
      drawLines(ctx, fish);
      if (fish === 0) text(ctx, BAG_TEXTS.empty, FISH.x + FISH.width / 2, 250, 22, COLORS.dim);
      if (bones === 0) text(ctx, BAG_TEXTS.empty, BONES.x + BONES.width / 2, 250, 22, COLORS.dim);
      button(ctx, BACK_BOX, FIGHT_TEXTS.back, true);
    },
    down(point) {
      if (isInside(point, BACK_BOX)) close();
    },
    key: () => close(),
  };
}

/** Every bone falls to its own place, and the pile grows from the bottom like a small hill. */
function drawPile(ctx: CanvasRenderingContext2D, count: number): void {
  const middle = BONES.x + BONES.width / 2;
  const ground = BONES.y + BONES.height - 40;
  let [row, inRow] = [0, 0];
  const rowSize = () => Math.max(1, 13 - row);
  for (let n = 0; n < count; n++) {
    const luck = (what: string) => luckOf(n, what) - 0.5;
    const x = middle + (inRow - (rowSize() - 1) / 2) * 27 + luck('x') * 12;
    drawBone(ctx, x, ground - row * 17 + luck('y') * 8, luck('turn') * 1.6, BONE_COLORS[n % 3]);
    if (++inRow === rowSize()) [row, inRow] = [row + 1, 0];
  }
}

function drawBone(ctx: CanvasRenderingContext2D, x: number, y: number, turn: number, color: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  for (const [grow, fill] of [[2, COLORS.night], [0, color]] as const) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.rect(-19, -4 - grow, 38, 8 + 2 * grow);
    for (const end of [-19, 19]) {
      for (const side of [-5, 5]) {
        ctx.moveTo(end + 7 + grow, side);
        ctx.arc(end, side, 7 + grow, 0, 2 * Math.PI);
      }
    }
    ctx.fill();
  }
  ctx.restore();
}

function drawLines(ctx: CanvasRenderingContext2D, count: number): void {
  const lines = Math.min(3, Math.ceil(count / ON_ONE_LINE));
  for (let line = 0; line < lines; line++) {
    const y = FISH.y + 56 + line * 112;
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FISH.x + 24, y - 14);
    ctx.quadraticCurveTo(FISH.x + FISH.width / 2, y + 18, FISH.x + FISH.width - 24, y - 14);
    ctx.stroke();
    for (let n = 0; n < Math.min(ON_ONE_LINE, count - line * ON_ONE_LINE); n++) {
      drawFish(ctx, FISH.x + 62 + n * 63, y + 4, line * ON_ONE_LINE + n);
    }
  }
}

function drawFish(ctx: CanvasRenderingContext2D, x: number, y: number, n: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((luckOf(n, 'hang') - 0.5) * 0.3);
  ctx.fillStyle = ['#8796a0', '#6f8792', '#a3a79c'][n % 3];
  ctx.beginPath();
  ctx.ellipse(0, 30, 12, 28, 0, 0, 2 * Math.PI);
  ctx.moveTo(0, 52);
  ctx.lineTo(-13, 74);
  ctx.lineTo(13, 74);
  ctx.fill();
  ctx.fillStyle = COLORS.night;
  ctx.beginPath();
  ctx.arc(5, 14, 2.5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
