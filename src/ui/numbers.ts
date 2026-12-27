import type { Actor, FightEvent } from '../combat/types';
import { COLORS } from './draw';
import type { Point } from './screen';

export type NumberKind = 'normal' | 'critical' | 'break' | 'heal';

/** One number that hops above a fighter. Times are in milliseconds. */
export interface FlyingNumber {
  on: Actor;
  words: string;
  kind: NumberKind;
  start: number;
  /** -1 drifts to the left and 1 to the right, so that two numbers do not cover each other. */
  side: -1 | 1;
}

export const LOOKS: Record<NumberKind, { color: string; size: number }> = {
  normal: { color: '#ffffff', size: 36 },
  critical: { color: '#ffee55', size: 48 },
  break: { color: '#f0a020', size: 76 },
  heal: { color: '#7fd069', size: 36 },
};

/** How long one number is seen. */
export const LIFE = 1100;
/** The time between two numbers of the same choice, such as our hit and the enemy's answer. */
export const GAP = 350;

const HOP = 70;
const DRIFT = 40;
const FADE_FROM = 0.65;

/** Puts the events of one choice in the queue. Numbers still waiting come out at once. */
export function addNumbers(queue: FlyingNumber[], events: FightEvent[], now: number): FlyingNumber[] {
  const all = queue.map((number) => ({ ...number, start: Math.min(number.start, now) }));
  let start = now;
  let broken = false;
  for (const event of events) {
    if (event.type === 'broken') broken = true;
    if (event.type !== 'damage' && event.type !== 'heal') continue;

    const side = all.at(-1)?.side === 1 ? -1 : 1;
    if (event.type === 'heal') {
      all.push({ on: event.to, words: `+${event.amount}`, kind: 'heal', start, side });
    } else {
      const kind = broken ? 'break' : event.critical ? 'critical' : 'normal';
      const words = `${event.amount}${event.critical ? '!' : ''}`;
      all.push({ on: event.to, words, kind, start, side });
      broken = false;
    }
    start += GAP;
  }
  return all;
}

export function stillFlying(queue: FlyingNumber[], now: number): FlyingNumber[] {
  return queue.filter(({ start }) => now < start + LIFE);
}

/** How far a number is from its fighter now, or null when it is not on the screen. */
export function numberAt({ start, side }: FlyingNumber, now: number): (Point & { alpha: number }) | null {
  const part = (now - start) / LIFE;
  if (part < 0 || part >= 1) return null;
  // Up until 0.4 of its life, then down again.
  const height = 1 - ((part - 0.4) / 0.4) ** 2;
  return {
    x: side * DRIFT * part,
    y: -HOP * height,
    alpha: Math.min(1, (1 - part) / (1 - FADE_FROM)),
  };
}

export function drawNumber(ctx: CanvasRenderingContext2D, number: FlyingNumber, from: Point, now: number): void {
  const place = numberAt(number, now);
  if (!place) return;
  const { color, size } = LOOKS[number.kind];
  ctx.save();
  ctx.globalAlpha = place.alpha;
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.strokeStyle = COLORS.night;
  ctx.strokeText(number.words, from.x + place.x, from.y + place.y);
  ctx.fillStyle = color;
  ctx.fillText(number.words, from.x + place.x, from.y + place.y);
  ctx.restore();
}
