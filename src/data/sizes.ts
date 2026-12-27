import type { HeroId } from './balance';

export interface Size {
  width: number;
  height: number;
}

/**
 * How big each hero stands in the fight, in game pixels, with the picture or without it.
 * The picture is stretched to the width. Up to a quarter wider still looks natural.
 * Rose is about two thirds as tall as Viktor, and her head is a little above his waist.
 */
export const HERO_SIZES: Record<HeroId, Size> = {
  // His picture alone would be 110 wide.
  viktor: { width: 138, height: 200 },
  soraya: { width: 138, height: 190 },
  rose: { width: 163, height: 136 },
  dexter: { width: 157, height: 124 },
};
