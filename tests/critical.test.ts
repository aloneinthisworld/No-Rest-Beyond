import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';

const ATTACK: Choice = { type: 'attack' };

/** Rose is about to attack, and then the enemy hits Viktor. */
function fight(enemyLevel: number, plan: 'hit' | 'bigAttack' = 'hit', level = 1): FightState {
  const state = createFight({ human: 'viktor', animal: 'rose', level, enemyLevel, boss: true });
  state.turn = 'animal';
  state.enemy.plan = { type: plan, target: 'human' };
  return state;
}

/** The hit of the enemy. The rolls: the Attack twice, the variation of the enemy, and its critical roll. */
function enemyHit(state: FightState, critical: boolean) {
  const rolls = [0.5, 0.5, 0.5, critical ? 0 : 0.99];
  const { events } = step(state, ATTACK, () => rolls.shift() ?? 0.5);
  const hit = events.find((e) => e.type === 'damage' && e.from === 'enemy');
  if (hit?.type !== 'damage') throw new Error('The enemy did not hit');
  return hit;
}

describe('a critical hit of an enemy', () => {
  it('does 1.5 times the damage when that is less than half of the full health', () => {
    // 8 x 1.9 x 1.5 is 22.8, and Viktor has 99.
    expect(enemyHit(fight(1), true)).toMatchObject({ amount: 23, critical: true });
  });

  it('takes away at most half of the full health', () => {
    // A big attack does 36, and 55 as a critical hit. Half of 99 is 49.
    expect(enemyHit(fight(1, 'bigAttack'), false).amount).toBe(36);
    expect(enemyHit(fight(1, 'bigAttack'), true)).toMatchObject({ amount: 49, critical: true });
  });

  it('counts from the full health, not from what is left', () => {
    const hurt = fight(1, 'bigAttack');
    hurt.human.health = 45;
    expect(enemyHit(hurt, true).amount).toBe(49);
  });

  it('never does less than the same hit without the critical', () => {
    const strong = fight(5, 'bigAttack');
    const normal = enemyHit(strong, false).amount;
    expect(normal).toBeGreaterThan(49);
    expect(enemyHit(strong, true).amount).toBe(normal);
  });

  it('the critical hits of heroes have no limit', () => {
    const state = fight(1);
    state.enemy.maxHealth = state.enemy.health = 10;
    const rolls = [0.5, 0];
    const { events } = step(state, ATTACK, () => rolls.shift() ?? 0.5);
    expect(events[0]).toMatchObject({ from: 'animal', amount: 17, critical: true });
  });

  it('holds in many whole boss fights', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const random = seededRandom(seed);
      let state = createFight({ human: 'soraya', animal: 'dexter', level: 8, enemyLevel: 10, boss: true });
      while (state.result === 'fighting') {
        const { state: next, events } = step(state, ATTACK, random);
        for (const e of events) {
          if (e.type !== 'damage' || e.from !== 'enemy' || !e.critical || e.to === 'enemy') continue;
          const strongestNormal = Math.round(state.enemy.damage * (state.enemy.plan.type === 'bigAttack' ? 2.4 : 1) * 1.15);
          expect(e.amount).toBeLessThanOrEqual(Math.max(Math.floor(state[e.to].maxHealth / 2), strongestNormal));
        }
        state = next;
      }
    }
  });
});
