import type { HeroId } from './balance';

export interface Size {
  width: number;
  height: number;
}

/**
 * How big each hero stands in the fight, in game pixels, with the picture or without it.
 * The picture is stretched to the width. Up to a quarter wider still looks natural.
 * Viktor's size was chosen by eye next to Rose: she reaches three fifths of his height.
 */
export const HERO_SIZES: Record<HeroId, Size> = {
  // His picture alone would be 124 wide.
  viktor: { width: 150, height: 225 },
  soraya: { width: 150, height: 214 },
  rose: { width: 163, height: 136 },
  dexter: { width: 157, height: 124 },
};
