import { MOVES } from '../data/moves';
import type { MoveId } from '../data/moves';

/** How a flat picture is placed, compared with standing still. Forward is towards the other side. */
export interface Pose {
  /** Forward, in game pixels. */
  x: number;
  /** Down, in game pixels. Below the ground the picture is hidden. */
  y: number;
  scaleX: number;
  scaleY: number;
  /** Around the middle of the body, in radians. Forward is positive. */
  turn: number;
  alpha: number;
}

export const REST: Pose = { x: 0, y: 0, scaleX: 1, scaleY: 1, turn: 0, alpha: 1 };

/** Slow at both ends. */
const smooth = (t: number) => t * t * (3 - 2 * t);
/** How far t is between two moments, from 0 to 1. */
const between = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
/** Up and down again, like a thrown ball. */
const arc = (t: number) => 4 * t * (1 - t);

/** t goes from 0 to 1, and the size comes from the data. */
const SHAPES: Record<MoveId, (t: number, size: number) => Partial<Pose>> = {
  // Leans back a little, shoots forward, and walks back.
  lunge: (t, size) => {
    const back = arc(between(t, 0, 0.3));
    const there = smooth(between(t, 0.2, 0.45)) - smooth(between(t, 0.55, 1));
    return { x: size * there - size * 0.12 * back * (1 - there), turn: 0.1 * there - 0.05 * back };
  },
  // Thrown back at once, and slowly forward again.
  recoil: (t, size) => {
    const away = smooth(between(t, 0, 0.25)) - smooth(between(t, 0.3, 1));
    return { x: -size * away, turn: -0.12 * away };
  },
  // Crouches, flies, and lands softly.
  jump: (t, size) => {
    const crouch = arc(between(t, 0, 0.2)) + 0.8 * arc(between(t, 0.8, 1));
    const flight = arc(between(t, 0.15, 0.85));
    return { y: -size * flight, scaleX: 1 + 0.08 * crouch, scaleY: 1 - 0.12 * crouch + 0.04 * flight };
  },
  shake: (t, size) => ({ x: size * Math.sin(t * Math.PI * 8) * (1 - t) }),
  sink: (t, size) => ({ y: size * smooth(t), alpha: 1 - smooth(between(t, 0.3, 1)) }),
  fade: (t) => ({ alpha: 1 - smooth(t) }),
  // Turns around like a coin, so that a flat picture seems to have a back.
  spin: (t, size) => ({ scaleX: Math.cos(2 * Math.PI * smooth(t)), y: -size * arc(t), turn: 0.08 * Math.sin(2 * Math.PI * t) }),
};

/** The time is in milliseconds since the move began. Afterwards the end of the move stays. */
export function poseAt(id: MoveId, time: number): Pose {
  const { time: whole, size } = MOVES[id];
  return { ...REST, ...SHAPES[id](between(time, 0, whole), size) };
}
