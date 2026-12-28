import { expect, it } from 'vitest';
import { FEEL } from '../src/data/feel';
import { LOOKS, numberAt } from '../src/ui/numbers';

it('each kind of number has its own colour, and the best hits are the biggest', () => {
  expect(new Set(Object.values(LOOKS).map((look) => look.color)).size).toBe(5);
  expect(LOOKS.break.size).toBeGreaterThan(LOOKS.critical.size);
  expect(LOOKS.critical.size).toBeGreaterThan(LOOKS.normal.size);
});

it('numbers hop up, fall, fade and then are gone', () => {
  const life = FEEL.numberLife;
  const number = { words: '11', kind: 'normal', start: 1000, side: 1 } as const;
  expect(numberAt(number, 999)).toBeNull();
  const start = numberAt(number, 1000)!;
  const top = numberAt(number, 1000 + life * 0.4)!;
  const late = numberAt(number, 1000 + life * 0.95)!;
  expect(top.y).toBeLessThan(start.y);
  expect(late.y).toBeGreaterThan(top.y);
  expect(top.alpha).toBe(1);
  expect(late.alpha).toBeLessThan(0.5);
  expect(numberAt(number, 1000 + life)).toBeNull();
});
