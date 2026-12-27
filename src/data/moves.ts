export type MoveId = 'lunge' | 'recoil' | 'jump' | 'shake' | 'sink' | 'fade' | 'spin';

/** How long each move takes, in milliseconds, and how far it goes, in game pixels.
 *  The size of a spin is how high the little hop is. A fade goes nowhere. */
export const MOVES: Record<MoveId, { time: number; size: number }> = {
  lunge: { time: 420, size: 90 },
  recoil: { time: 380, size: 28 },
  jump: { time: 480, size: 80 },
  shake: { time: 360, size: 8 },
  sink: { time: 480, size: 70 },
  fade: { time: 450, size: 0 },
  spin: { time: 480, size: 14 },
};
