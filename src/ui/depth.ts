import { seededRandom } from '../combat/random';
import { DEPTH } from '../data/depth';
import type { LayerId } from '../data/depth';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import type { Point } from './screen';

export function cameraAt(time: number): number {
  return DEPTH.sway * Math.sin((2 * Math.PI * time) / DEPTH.swayTime);
}

/** How far a layer is moved now. Far things move less, and that is what makes the depth. */
export function shiftOf(layer: LayerId, time: number): number {
  return -cameraAt(time) * DEPTH.speeds[layer];
}

export interface Speck extends Point {
  radius: number;
  alpha: number;
}

const random = seededRandom(58);
const SPECKS = Array.from({ length: DEPTH.dust }, () => ({
  x: random(),
  y: random(),
  /** Game pixels in a second. */
  speedX: 6 + 12 * random(),
  speedY: -(2 + 6 * random()),
  near: random(),
  phase: random() * 2 * Math.PI,
}));

const EDGE = 20;
/** Comes in again on the other side. */
const wrap = (value: number, size: number) => ((((value + EDGE) % size) + size) % size) - EDGE;

/** One slow speck of dust. Nearer ones are bigger and softer. */
export function dustAt(index: number, time: number): Speck {
  const { x, y, speedX, speedY, near, phase } = SPECKS[index];
  const seconds = time / 1000;
  return {
    x: wrap(x * GAME_WIDTH + speedX * seconds, GAME_WIDTH + 2 * EDGE),
    y: wrap(y * GAME_HEIGHT + speedY * seconds + 6 * Math.sin(seconds / 2 + phase), GAME_HEIGHT + 2 * EDGE),
    radius: 2 + 7 * near ** 2,
    alpha: (0.34 - 0.2 * near) * (0.7 + 0.3 * Math.sin(seconds + phase)),
  };
}

/** Frames in a second, from the moments of the last frames in milliseconds. */
export function frameRate(moments: number[]): number {
  if (moments.length < 2) return 0;
  return Math.round((1000 * (moments.length - 1)) / (moments.at(-1)! - moments[0]));
}
