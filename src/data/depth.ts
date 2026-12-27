/** From the back to the front. */
export type LayerId = 'far' | 'near' | 'heroes' | 'front';

/** The three tricks of the depth test. Only for the test page. */
export const DEPTH = {
  /** The view slides this far to each side, in game pixels, and takes this long for both, in milliseconds. */
  sway: 45,
  swayTime: 14000,
  /** How much of the slide each layer makes. */
  speeds: { far: 0.15, near: 0.5, heroes: 1, front: 1.9 } satisfies Record<LayerId, number>,
  /** Every layer is painted this much wider on both sides. */
  margin: 100,
  dust: 40,
};
