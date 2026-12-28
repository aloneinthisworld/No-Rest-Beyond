import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { START } from '../src/save/settings';
import { ENTRANCE, drawEntrance } from '../src/ui/boss';
import { drawFight } from '../src/ui/fight';
import { newShow } from '../src/ui/show';

function pen() {
  const words: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...values: unknown[]) => {
      if (name === 'fillText') words.push(String(values[0]));
      return name === 'measureText' ? { width: 10 } : 0;
    },
    set: () => true,
  });
  return { words, ctx: ctx as unknown as CanvasRenderingContext2D };
}

function wordsOf(boss: boolean): string[] {
  const { words, ctx } = pen();
  drawFight(ctx, createFight({ human: 'viktor', animal: 'rose', level: 4, enemyLevel: 4, boss }), [], null, newShow(), START);
  return words;
}

it('a boss can not be fled from, and its name stands on the screen once', () => {
  expect(wordsOf(false)).toContain('Flee');
  expect(wordsOf(true)).not.toContain('Flee');
  expect(wordsOf(true).filter((word) => word === 'Boss')).toHaveLength(1);
});

it('the entrance shows the name for two seconds', () => {
  const { words, ctx } = pen();
  drawEntrance(ctx, 'Boss', ENTRANCE / 2);
  expect(ENTRANCE).toBe(2000);
  expect(words).toEqual(['Boss']);
});
