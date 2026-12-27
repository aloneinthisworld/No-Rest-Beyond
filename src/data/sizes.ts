import type { HeroId } from './balance';

export interface Size {
  width: number;
  height: number;
}

/**
 * How tall each hero stands in the fight, in game pixels. This is the only number to change:
 * the width always follows the shape of the painting, so nobody is ever stretched.
 * Viktor's height was chosen by eye next to Rose: the top of her head reaches his belt.
 */
export const HERO_HEIGHTS: Record<HeroId, number> = { viktor: 250, soraya: 238, rose: 162, dexter: 148 };

/** Width divided by height. Only for the rectangle of a hero whose painting is missing. */
const RECTANGLE_SHAPES: Record<HeroId, number> = { viktor: 0.55, soraya: 0.42, rose: 1.2, dexter: 1.26 };

/** The size for a height that keeps the proportions of the picture. */
export function keepShape(height: number, shape: Size): Size {
  return { width: (height * shape.width) / shape.height, height };
}

export function heroSize(hero: HeroId, painting: Size | null): Size {
  return keepShape(HERO_HEIGHTS[hero], painting ?? { width: RECTANGLE_SHAPES[hero], height: 1 });
}
