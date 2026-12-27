/** How hits feel. Change the values here. Times are in milliseconds, distances in game pixels. */
export const FEEL = {
  /** Everything holds still for this long when a hit lands. */
  freeze: 60,
  /** The same for a broken enemy and for a big attack. */
  freezeHeavy: 120,
  /** How far the target is pushed back, and how fast it returns. */
  push: 8,
  pushTime: 140,
  /** How long the target stays white after the freeze. */
  flashTime: 40,
  /** An animal looks wounded below this share of its health, and usual again above the other one. */
  woundedBelow: 0.35,
  usualAbove: 0.5,
  /** The white flash that hides the change of the picture. */
  moodFlash: 100,
  /** How far the screen shakes for a broken enemy and a big attack, and for how long. */
  shake: 10,
  shakeTime: 320,
  /** At the start of a boss fight the two energy bars slide into one. First they wait a moment. */
  mergeWait: 300,
  mergeTime: 700,
  /** The time between our hit and the enemy's answer. */
  gap: 350,
  /** How long a damage number is seen. */
  numberLife: 1100,
  /** How much faster everything plays when the player turns on the fast mode. */
  fastTimes: 2,
};
