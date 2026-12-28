import type { SkillId } from './skills';

export interface Effect {
  /** From the button until the first hit or healing lands. */
  wait: number;
  /** Between two hits of the same skill. Healing for two friends lands together. */
  quick: number;
  /** How long the whole movement takes. The enemy answers after it. */
  time: number;
}

/** The movement of each skill, in milliseconds. A tap always skips it. A skill that is not here has no movement yet. */
export const EFFECTS: Partial<Record<SkillId, Effect>> = {
  bite: { wait: 190, quick: 260, time: 620 },
  shake: { wait: 190, quick: 260, time: 1050 },
  bark: { wait: 120, quick: 0, time: 850 },
  happyDance: { wait: 560, quick: 0, time: 1100 },
  boneBreaker: { wait: 430, quick: 330, time: 950 },
  timeCut: { wait: 500, quick: 260, time: 950 },
  slow: { wait: 200, quick: 0, time: 1050 },
  tinker: { wait: 500, quick: 0, time: 950 },
  borrowedSecond: { wait: 300, quick: 0, time: 1000 },
  stop: { wait: 200, quick: 0, time: 1250 },
  scratch: { wait: 170, quick: 120, time: 620 },
  shadowStep: { wait: 200, quick: 0, time: 1250 },
  gust: { wait: 330, quick: 260, time: 950 },
};
