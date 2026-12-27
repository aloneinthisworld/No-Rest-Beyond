import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { Plan } from '../src/combat/types';
import { drawFight } from '../src/ui/fight';
import { newShow } from '../src/ui/show';

/** Everything the fight screen draws, written down as text. */
function drawn(plan: Plan): string {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss: true });
  fight.enemy.plan = plan;
  const log: unknown[] = [];
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...values: unknown[]) => log.push([name, ...values]),
    set: (_, name, value) => log.push([name, value]) > 0,
  });
  drawFight(pen as unknown as CanvasRenderingContext2D, fight, [], null, newShow(), { shake: true, fast: false });
  return JSON.stringify(log);
}

// Small hints without words, like a snort before a charge, are allowed for enemies that have one.
it("the screen never gives away the enemy's next move", () => {
  const hitViktor = drawn({ type: 'hit', target: 'human' });
  expect(hitViktor).toContain('Boss');
  expect(drawn({ type: 'hit', target: 'animal' })).toBe(hitViktor);
  expect(drawn({ type: 'bigAttack', target: 'human' })).toBe(hitViktor);
  expect(drawn({ type: 'bigAttack', target: 'animal' })).toBe(hitViktor);
});
