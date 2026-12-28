import { EFFECTS } from '../data/effects';
import type { SkillId } from '../data/skills';
import { REST } from './moves';
import type { Pose } from './moves';

const smooth = (t: number) => t * t * (3 - 2 * t);
/** How far the time is between two moments, from 0 to 1. */
export const between = (time: number, from: number, to: number) => Math.min(1, Math.max(0, (time - from) / (to - from)));
/** There and back: comes until the second moment, stays until the third, and is gone at the fourth. */
const visit = (time: number, from: number, there: number, leaves: number, home: number) =>
  smooth(between(time, from, there)) - smooth(between(time, leaves, home));
/** From 0 up to 1 and down again. */
export const wave = (t: number) => Math.sin(Math.PI * t);

/** From the place of the animals to the enemy, in game pixels. */
const TO_ENEMY = 265;
const BEHIND_ENEMY = 525;
/** Deep enough that the whole animal is under the ground. */
const UNDER = 175;

/** How the hero who uses the skill moves. The time begins with the button. */
const MOVES: Partial<Record<SkillId, (time: number, wait: number, whole: number) => Partial<Pose>>> = {
  bite: (time, wait, whole) => {
    const there = visit(time, 0, wait, wait + 130, whole);
    return { x: TO_ENEMY * there, turn: 0.09 * there, y: -14 * wave(between(time, 0, wait)) };
  },
  // Grabs, and pulls left and right three times.
  shake: (time, wait, whole) => {
    const there = visit(time, 0, wait, whole - 260, whole);
    const pulls = Math.sin(3 * 2 * Math.PI * between(time, wait, whole - 260));
    return { x: TO_ENEMY * there + 20 * pulls, turn: 0.05 * there + 0.13 * pulls };
  },
  bark: (time, _, whole) => {
    const loud = visit(time, 0, 110, 380, whole);
    return { x: 10 * loud, scaleX: 1 + 0.05 * loud, scaleY: 1 + 0.05 * loud, turn: -0.06 * loud };
  },
  // Two turns, and not one of them is straight.
  happyDance: (time, _, whole) => {
    const t = between(time, 0, whole - 100);
    return { scaleX: Math.cos(4 * Math.PI * smooth(t)), turn: 0.24 * Math.sin(5 * Math.PI * t) * (1 - t), x: 26 * Math.sin(3 * Math.PI * t), y: -20 * Math.abs(Math.sin(4 * Math.PI * t)) };
  },
  boneBreaker: (time, wait, whole) => {
    const there = visit(time, 60, wait, wait + 160, whole);
    const crouch = wave(between(time, 0, 110));
    return { x: TO_ENEMY * there, y: -190 * wave(between(time, 70, wait)) - 26 * wave(between(time, wait + 160, whole)), turn: 0.32 * between(time, 200, wait) * there, scaleY: 1 - 0.12 * crouch };
  },
  scratch: (time, wait, whole) => {
    const there = visit(time, 0, wait - 30, wait + 190, whole);
    return { x: TO_ENEMY * there, turn: 0.07 * there };
  },
  // Down into the shadow, up behind the enemy, and home the same way.
  shadowStep: (time, _, whole) => {
    const under = [visit(time, 0, 260, 380, 560), visit(time, 760, 900, 1010, whole)];
    const away = time >= 320 && time < 950;
    return { y: UNDER * (under[0] + under[1]), x: away ? BEHIND_ENEMY : 0, scaleX: away ? -1 : 1 };
  },
  gust: (time, _, whole) => {
    const lean = visit(time, 0, 180, 520, whole);
    return { x: -14 * lean, turn: -0.07 * lean };
  },
};
/** Skills made with the hands and the head: a small step forward. */
const CAST: (time: number, wait: number, whole: number) => Partial<Pose> = (time, _, whole) => {
  const there = visit(time, 0, 180, 420, whole);
  return { x: 16 * there, turn: 0.03 * there };
};

export function actPose(skill: SkillId, time: number): Pose {
  const effect = EFFECTS[skill];
  if (!effect || time >= effect.time) return REST;
  return { ...REST, ...(MOVES[skill] ?? CAST)(time, effect.wait, effect.time) };
}
