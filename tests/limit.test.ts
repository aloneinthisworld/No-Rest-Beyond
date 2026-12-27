import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';
import { HIT_LIMIT } from '../src/data/balance';

const ATTACK: Choice = { type: 'attack' };

/** Rose is about to attack, and then the enemy hits Viktor for this much. He has 99 health. */
function fight(damage: number): FightState {
  const state = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss: true });
  state.turn = 'animal';
  state.enemy.damage = damage;
  state.enemy.plan = { type: 'hit', target: 'human' };
  return state;
}

/** The rolls: the Attack twice, the variation of the enemy, its critical roll, and the one that breaks the limit. */
function enemyHit(state: FightState, critical: boolean, breaks = 0.99) {
  const rolls = [0.5, 0.5, 0.5, critical ? 0 : 0.99, breaks];
  const { events } = step(state, ATTACK, () => rolls.shift() ?? 0.5);
  const hit = events.find((e) => e.type === 'damage' && e.from === 'enemy');
  if (hit?.type !== 'damage') throw new Error('The enemy did not hit');
  return hit;
}

describe('one attack of an enemy', () => {
  it('does its full damage below the limit, also as a critical hit', () => {
    expect(enemyHit(fight(30), false).amount).toBe(30);
    expect(enemyHit(fight(30), true)).toMatchObject({ amount: 45, critical: true });
  });

  it('takes away at most 51% of the full health, critical or not', () => {
    // 51% of 99 is 50.49.
    expect(enemyHit(fight(80), false).amount).toBe(50);
    expect(enemyHit(fight(80), true)).toMatchObject({ amount: 50, critical: true });
  });

  it('counts from the full health, not from what is left', () => {
    const hurt = fight(80);
    hurt.human.health = 20;
    expect(enemyHit(hurt, false).amount).toBe(50);
  });

  it('only a critical hit can break the limit, and only with extreme bad luck', () => {
    expect(HIT_LIMIT.breakChance).toBeLessThanOrEqual(0.02);
    expect(enemyHit(fight(80), true, 0).amount).toBe(120);
    expect(enemyHit(fight(80), false, 0).amount).toBe(50);
  });

  it('almost never takes more than 51% in many whole boss fights', () => {
    let attacks = 0;
    let above = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const random = seededRandom(seed);
      let state = createFight({ human: 'soraya', animal: 'dexter', level: 8, enemyLevel: 10, boss: true });
      while (state.result === 'fighting') {
        const { state: next, events } = step(state, ATTACK, random);
        for (const e of events) {
          if (e.type !== 'damage' || e.to === 'enemy') continue;
          attacks += 1;
          if (e.amount > state[e.to].maxHealth * 0.51) above += 1;
        }
        state = next;
      }
    }
    expect(attacks).toBeGreaterThan(5000);
    expect(above / attacks).toBeLessThan(0.002);
  });
});

it('the attacks of heroes have no limit', () => {
  const state = fight(1);
  state.enemy.maxHealth = state.enemy.health = 10;
  const rolls = [0.5, 0];
  const { events } = step(state, ATTACK, () => rolls.shift() ?? 0.5);
  expect(events[0]).toMatchObject({ from: 'animal', amount: 17, critical: true });
});
