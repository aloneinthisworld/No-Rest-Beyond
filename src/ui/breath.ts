import type { HeroId } from '../data/balance';
import { BREATH, BREATHS } from '../data/breath';

export interface Breath {
  /** Times the height, from the feet up. */
  stretch: number;
  /** How far the top moves to the side, as a share of the height. */
  lean: number;
}

export const STILL: Breath = { stretch: 1, lean: 0 };

/** The time is in milliseconds. The lean is twice as slow as the breath, so it never looks like a machine. */
export function breathAt(id: HeroId, time: number): Breath {
  const { seconds, start } = BREATHS[id];
  const part = 2 * Math.PI * (time / 1000 / seconds + start);
  return {
    stretch: 1 + (BREATH.stretch * (1 + Math.sin(part))) / 2,
    lean: BREATH.lean * Math.sin(part / 2),
  };
}
