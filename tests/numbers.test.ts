import { describe, expect, it } from 'vitest';
import type { FightEvent } from '../src/combat/types';
import { GAP, LIFE, LOOKS, addNumbers, numberAt, stillFlying } from '../src/ui/numbers';

const hit = (to: 'enemy' | 'human', amount: number, critical = false): FightEvent => ({
  type: 'damage',
  from: to === 'enemy' ? 'human' : 'enemy',
  to,
  amount,
  critical,
});

describe('damage numbers', () => {
  it('look different for a normal hit, a critical hit, a broken enemy and healing', () => {
    const kinds = (events: FightEvent[]) => addNumbers([], events, 0).map((n) => [n.words, n.kind]);
    expect(kinds([hit('enemy', 11)])).toEqual([['11', 'normal']]);
    expect(kinds([hit('enemy', 17, true)])).toEqual([['17!', 'critical']]);
    expect(kinds([{ type: 'broken' }, hit('enemy', 52)])).toEqual([['52', 'break']]);
    expect(kinds([{ type: 'broken' }, hit('enemy', 78, true)])).toEqual([['78!', 'break']]);
    expect(kinds([{ type: 'heal', to: 'human', amount: 46 }])).toEqual([['+46', 'heal']]);
    expect(new Set(Object.values(LOOKS).map((look) => look.color)).size).toBe(4);
    expect(LOOKS.break.size).toBeGreaterThan(LOOKS.critical.size);
    expect(LOOKS.critical.size).toBeGreaterThan(LOOKS.normal.size);
  });

  it('only the hit right after Broken is gold, not the answer of the enemy', () => {
    const all = addNumbers([], [{ type: 'broken' }, hit('enemy', 52), hit('human', 4)], 0);
    expect(all.map((n) => n.kind)).toEqual(['break', 'normal']);
  });

  it('come one after the other', () => {
    const all = addNumbers([], [hit('enemy', 11), hit('human', 4)], 1000);
    expect(all.map((n) => n.start)).toEqual([1000, 1000 + GAP]);
  });

  it('never make a fast player wait: a new choice shows its number at once', () => {
    const first = addNumbers([], [hit('enemy', 11), hit('human', 4)], 1000);
    const second = addNumbers(first, [hit('enemy', 12)], 1050);
    expect(second.map((n) => [n.words, n.start])).toEqual([
      ['11', 1000],
      ['4', 1050],
      ['12', 1050],
    ]);
  });

  it('hop up, fall, fade and then are gone', () => {
    const [number] = addNumbers([], [hit('enemy', 11)], 1000);
    expect(numberAt(number, 999)).toBeNull();
    const start = numberAt(number, 1000)!;
    const top = numberAt(number, 1000 + LIFE * 0.4)!;
    const late = numberAt(number, 1000 + LIFE * 0.95)!;
    expect(top.y).toBeLessThan(start.y);
    expect(late.y).toBeGreaterThan(top.y);
    expect(top.alpha).toBe(1);
    expect(late.alpha).toBeLessThan(0.5);
    expect(numberAt(number, 1000 + LIFE)).toBeNull();
    expect(stillFlying([number], 1000 + LIFE - 1)).toHaveLength(1);
    expect(stillFlying([number], 1000 + LIFE)).toHaveLength(0);
  });
});
