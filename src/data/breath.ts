import type { HeroId } from './balance';

/** How much a standing picture moves. Small, so that you feel it more than you see it. */
export const BREATH = {
  /** The most it grows taller, as a share. The feet stay where they are. */
  stretch: 0.02,
  /** The most the top leans to a side, as a share of the height. */
  lean: 0.008,
};

/** How long one breath takes, and where in the breath each one starts, from 0 to 1. */
export const BREATHS: Record<HeroId, { seconds: number; start: number }> = {
  viktor: { seconds: 3.8, start: 0 },
  rose: { seconds: 2.4, start: 0.35 },
  dexter: { seconds: 4.6, start: 0.6 },
  soraya: { seconds: 4.2, start: 0.2 },
};
