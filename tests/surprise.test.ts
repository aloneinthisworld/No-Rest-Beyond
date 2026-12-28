import { START } from '../src/save/settings';
import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { EnemyChoice } from '../src/combat/fight';
import type { Plan } from '../src/combat/types';
import { drawFight } from '../src/ui/fight';
import { newShow } from '../src/ui/show';

/** Everything the fight screen draws, written down as text. */
function drawn(plan: Plan, enemy: EnemyChoice = { enemyLevel: 1, boss: true }): string {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, ...enemy });
  fight.enemy.plan = plan;
  const log: unknown[] = [];
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...values: unknown[]) => log.push([name, ...values]),
    set: (_, name, value) => log.push([name, value]) > 0,
  });
  drawFight(pen as unknown as CanvasRenderingContext2D, fight, [], null, newShow(), START);
  return JSON.stringify(log);
}

it("the screen never gives away the enemy's next move", () => {
  const hitViktor = drawn({ type: 'hit', target: 'human' });
  expect(hitViktor).toContain('Boss');
  expect(drawn({ type: 'hit', target: 'animal' })).toBe(hitViktor);
  expect(drawn({ type: 'bigAttack', target: 'human' })).toBe(hitViktor);
  expect(drawn({ type: 'bigAttack', target: 'animal' })).toBe(hitViktor);
});

it('the boar snorts before a charge, without words and without saying whom it will hit', () => {
  const boar = { enemy: 'thornBoar' } as const;
  const words = (log: string) => (JSON.parse(log) as unknown[][]).filter(([name]) => name === 'fillText');
  const calm = drawn({ type: 'hit', target: 'human' }, boar);
  const charge = drawn({ type: 'bigAttack', target: 'human' }, boar);
  expect(drawn({ type: 'hit', target: 'animal' }, boar)).toBe(calm);
  expect(charge).not.toBe(calm);
  expect(words(charge)).toEqual(words(calm));
  expect(drawn({ type: 'bigAttack', target: 'animal' }, boar)).toBe(charge);
});
