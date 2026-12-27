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

/** An enemy without a picture, and how tall one with a picture is. */
export const ENEMY_BODY: Size = { width: 200, height: 170 };
export const ENEMY_PICTURE_HEIGHT = 200;

/** The same for the people and the objects in the world. */
export const PERSON_BODY: Size = { width: 110, height: 220 };
export const PERSON_PICTURE_HEIGHT = 230;
export const OBJECT_BODY: Size = { width: 50, height: 150 };
export const OBJECT_PICTURE_HEIGHT = 160;

/** The size for a height that keeps the proportions of the picture. */
export function keepShape(height: number, shape: Size): Size {
  return { width: (height * shape.width) / shape.height, height };
}

export function heroSize(hero: HeroId, painting: Size | null): Size {
  return keepShape(HERO_HEIGHTS[hero], painting ?? { width: RECTANGLE_SHAPES[hero], height: 1 });
}
