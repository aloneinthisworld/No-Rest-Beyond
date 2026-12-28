/** Meeting enemies in the world. Distances are in game pixels, times in milliseconds. */
export const MEET = {
  /** An enemy walks this far to each side of its place, there and back in this time. */
  wander: 45,
  wanderTime: 7000,
  /** The fight begins when the human is this close. */
  touch: 130,
  /** After an escape an enemy leaves the pair alone until they were this far away. */
  calmAgain: 240,
  /** The picture closes around the pair, and the fight opens. */
  closeTime: 480,
  /** A lamp can be used from this close. */
  near: 110,
  /** The screen goes dark while the pair rests. */
  restTime: 700,
  /** The small bars in the corner are seen for this long after the last change, and then fade. */
  barsTime: 3000,
  barsFade: 400,
};
