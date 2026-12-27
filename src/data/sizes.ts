import type { HeroId } from './balance';

/** How tall each painted hero stands in the fight, from the feet to the highest point, in game pixels.
 *  Rose is about two thirds of Viktor, and her head is a little above his waist. */
export const HERO_HEIGHTS: Record<HeroId, number> = {
  viktor: 200,
  soraya: 190,
  rose: 136,
  dexter: 124,
};
export const ENEMY_HEIGHT = 200;
