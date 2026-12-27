import type { HeroId } from './balance';

export interface Size {
  width: number;
  height: number;
}

/**
 * How big each hero stands in the fight, in game pixels, with the picture or without it.
 * The picture is stretched to this width, so keep its own shape: width / height of the PNG file.
 * Viktor's size was chosen by eye next to Rose: she reaches a little over half his height.
 */
export const HERO_SIZES: Record<HeroId, Size> = {
  viktor: { width: 138, height: 250 },
  soraya: { width: 138, height: 238 },
  rose: { width: 163, height: 136 },
  dexter: { width: 157, height: 124 },
};
