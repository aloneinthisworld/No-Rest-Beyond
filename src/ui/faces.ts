import type { HeroId } from '../data/balance';
import { HERO_NAMES } from '../data/texts';
import { COLORS, fillBox } from './draw';
import type { Picture } from './pictures';
import type { Box } from './screen';

interface Head {
  x: number;
  y: number;
  size: number;
}

/** Where the head is in the painting: a square, in dots of the painting. */
const HEADS: Record<HeroId, Head> = {
  viktor: { x: 84, y: 0, size: 82 },
  rose: { x: 266, y: 0, size: 208 },
  dexter: { x: 290, y: 0, size: 212 },
  soraya: { x: 86, y: 0, size: 74 },
};
/** The same for enemies, as shares of the width and the height, because their paintings have any size. */
const ENEMY_HEADS: Record<string, { x: number; y: number; size: number }> = {
  enemy_thornboar_idle: { x: 0, y: 0.3, size: 0.56 },
};
const ENEMY_HEAD = { x: 0, y: 0.05, size: 0.6 };

export const isHero = (who: string): who is HeroId => who in HERO_NAMES;

/** The head of a hero, a person or an enemy. Without a painting, a block in this colour. */
export function drawFace(ctx: CanvasRenderingContext2D, who: string, picture: Picture | null, box: Box, color: string): void {
  fillBox(ctx, box, '#15120f');
  if (!picture) {
    const { x, y, width, height } = box;
    fillBox(ctx, { x: x + width * 0.24, y: y + height * 0.28, width: width * 0.52, height: height * 0.72 }, color);
    for (const eye of [0.36, 0.56]) fillBox(ctx, { x: x + width * eye, y: y + height * 0.42, width: width * 0.09, height: height * 0.07 }, COLORS.open);
    return;
  }
  const { x, y, size } = headOf(who, picture);
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture.image, x, y, size, size, box.x, box.y, box.width, box.height);
  ctx.restore();
}

function headOf(who: string, { width, height }: Picture): Head {
  if (isHero(who)) return HEADS[who];
  if (who.startsWith('enemy_')) {
    const head = ENEMY_HEADS[who] ?? ENEMY_HEAD;
    return { x: head.x * width, y: head.y * height, size: head.size * Math.min(width, height) };
  }
  // People are painted from head to feet, so their head is in the upper middle.
  const size = Math.min(width, height * 0.4);
  return { x: (width - size) / 2, y: 0, size };
}
