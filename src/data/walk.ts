/** How the pair walks. Distances are in game pixels, times in milliseconds. */
export const WALK = {
  /** In one second. */
  speed: 290,
  /** Until full speed, and until standing still again. */
  easeTime: 130,
  /** The animal stays this far behind the human, and may run a little faster to catch up. */
  behind: 175,
  catchUp: 1.35,
  /** Nobody comes closer to the end of the world than this. */
  edge: 110,
  /** How slowly the camera follows. */
  cameraTime: 260,
  /** The little sway: one step, how high it lifts, and how far the body leans forward and rocks, in radians. */
  step: 74,
  lift: 5,
  lean: 0.02,
  rock: 0.018,
  /** The test world is this wide, until zones come from data. */
  testWidth: 2400,
};
