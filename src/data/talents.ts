import type { Learned } from './skills';


/** Every hero begins with the first skill and one opener or Break, so that the pair can always open and break.
 *  These cost no points, and they stay after a reset. */
export const FIRST_SKILLS: Learned = {
  bite: 1, boneBreaker: 1,
  timeCut: 1, slow: 1,
  scratch: 1, dive: 1,
  rift: 1, fold: 1,
};

/** The first, second, third, fourth and fifth skill of a tree open after this many points in the same tree. */
export const OPENS_AFTER = [0, 2, 4, 7, 10];
export const POINTS_PER_LEVEL = 1;

