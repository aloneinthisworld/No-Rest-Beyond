import { START } from '../src/save/settings';
import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { MOVES } from '../src/data/moves';
import { drawFight } from '../src/ui/fight';
import { REST, poseAt } from '../src/ui/moves';
import { shadowOf } from '../src/ui/shadow';
import { newShow } from '../src/ui/show';

const jumpAt = (share: number) => shadowOf(poseAt('jump', MOVES.jump.time * share));

describe('the shadow', () => {
  it('is whole when somebody stands still', () => {
    expect(shadowOf(REST)).toEqual({ x: 0, size: 1, alpha: 1 });
  });

  it('shrinks and fades in the air, and grows again on the way down', () => {
    const [start, rising, top, falling, end] = [0, 0.3, 0.5, 0.7, 1].map(jumpAt);
    for (const key of ['size', 'alpha'] as const) {
      expect(rising[key]).toBeLessThan(start[key]);
      expect(top[key]).toBeLessThan(rising[key]);
      expect(top[key]).toBeGreaterThan(0);
      expect(falling[key]).toBeGreaterThan(top[key]);
      expect(end[key]).toBeCloseTo(1);
    }
  });

  it('goes along with a lunge, and leaves with a hero who sinks or fades', () => {
    expect(shadowOf(poseAt('lunge', MOVES.lunge.time / 2)).x).toBeCloseTo(MOVES.lunge.size);
    for (const id of ['sink', 'fade'] as const) expect(shadowOf(poseAt(id, MOVES[id].time)).alpha).toBe(0);
  });
});

it('everyone in the fight has a shadow on the ground, with a painting or without', () => {
  const ovals: number[][] = [];
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...values: number[]) => name === 'ellipse' && ovals.push(values),
    set: () => true,
  });
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemy: 'thornBoar' });
  drawFight(pen as unknown as CanvasRenderingContext2D, fight, [], null, newShow(), START);
  expect(new Set(ovals.map(([x]) => x))).toEqual(new Set([130, 330, 770]));
  expect(new Set(ovals.map(([, y]) => y))).toEqual(new Set([384]));
});
