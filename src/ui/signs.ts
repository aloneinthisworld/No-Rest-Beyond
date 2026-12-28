import type { Actor, FightState } from '../combat/types';
import { SIGN_TEXTS } from '../data/texts';
import { COLORS, fillBox, text } from './draw';
import type { Box, Point } from './screen';

/** Six states, and never more. Each has its own shape, so that nobody needs to see colours. */
export type SignId = 'open' | 'bleed' | 'poison' | 'slowed' | 'shield' | 'stone';

export interface Sign {
  id: SignId;
  /** Rounds that are left, or how much a shield still stops. Null when it waits for something. */
  count: number | null;
}

const SIZE = 34;
const GAP = 6;
/** A finger needs more room than the sign. */
const TOUCH = 18;

const SIGN_COLORS: Record<SignId, string> = {
  open: COLORS.open,
  bleed: '#c8402f',
  poison: '#9a68c8',
  slowed: '#6f9cc0',
  shield: '#c08a4a',
  stone: '#9a958c',
};

export function signsOf(state: FightState, who: Actor): Sign[] {
  const signs: Sign[] = [];
  const add = (id: SignId, on: boolean, count: number | null = null) => on && signs.push({ id, count });
  if (who === 'enemy') {
    const { open, bleed, nextHitTimes, health } = state.enemy;
    if (health === 0) return [];
    add('open', open);
    add('slowed', nextHitTimes < 1, 1);
    add('bleed', bleed.rounds > 0, bleed.rounds);
    return signs;
  }
  const { poison, bleed, shield, stone, health } = state[who];
  if (health === 0) return [];
  add('shield', shield > 0, shield);
  add('stone', stone > 0, stone);
  add('poison', poison.rounds > 0, poison.rounds);
  add('bleed', bleed.rounds > 0, bleed.rounds);
  return signs;
}

/** One below the other, beginning under the left end of the health bar. */
export function signBox(bar: Box, n: number): Box {
  return { x: bar.x - SIZE - 2, y: bar.y + 6 + n * (SIZE + GAP), width: SIZE, height: SIZE };
}

export function signAt(point: Point, bar: Box, signs: Sign[]): Sign | null {
  const near = signs.filter((_, n) => {
    const { x, y } = signBox(bar, n);
    return point.x > x - TOUCH && point.x < x + SIZE + TOUCH && point.y > y - GAP / 2 && point.y < y + SIZE + GAP / 2;
  });
  return near[0] ?? null;
}

export function signWords({ id, count }: Sign): string {
  return SIGN_TEXTS[id](count ?? 0);
}

export function drawSigns(ctx: CanvasRenderingContext2D, bar: Box, signs: Sign[]): void {
  signs.forEach(({ id, count }, n) => {
    const { x, y } = signBox(bar, n);
    ctx.save();
    ctx.translate(x + SIZE / 2, y + SIZE / 2);
    ctx.fillStyle = COLORS.night;
    ctx.strokeStyle = SIGN_COLORS[id];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, SIZE / 2 - 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = SIGN_COLORS[id];
    SHAPES[id](ctx);
    ctx.restore();
    if (count === null) return;
    const words = String(count);
    const width = 10 + words.length * 8;
    fillBox(ctx, { x: x + SIZE - width + 6, y: y + SIZE - 14, width, height: 16 }, COLORS.night);
    text(ctx, words, x + SIZE - width / 2 + 6, y + SIZE - 5, 15);
  });
}

type Shape = (ctx: CanvasRenderingContext2D) => void;

function polygon(ctx: CanvasRenderingContext2D, ...points: [number, number][]): void {
  ctx.beginPath();
  points.forEach(([x, y], n) => (n === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

const SHAPES: Record<SignId, Shape> = {
  // A ring with a gap: something is no longer closed.
  open(ctx) {
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 8, -0.9, 3.6);
    ctx.stroke();
    polygon(ctx, [3, -4], [11, -12], [6, -1]);
  },
  // One drop.
  bleed(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(8, 0, 6, 4);
    ctx.arc(0, 4, 6, 0, Math.PI);
    ctx.quadraticCurveTo(-8, 0, 0, -11);
    ctx.fill();
  },
  // Three bubbles.
  poison(ctx) {
    ctx.beginPath();
    for (const [x, y, r] of [[-4, 4, 6], [6, 0, 4], [-1, -8, 3]]) {
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    }
    ctx.fill();
  },
  // An hourglass.
  slowed: (ctx) => polygon(ctx, [-8, -10], [8, -10], [1, 0], [8, 10], [-8, 10], [-1, 0]),
  shield: (ctx) => polygon(ctx, [-9, -9], [9, -9], [9, 0], [0, 12], [-9, 0]),
  // A rough block.
  stone: (ctx) => polygon(ctx, [-9, 8], [-10, -2], [-4, -9], [5, -8], [10, 0], [8, 9]),
};
