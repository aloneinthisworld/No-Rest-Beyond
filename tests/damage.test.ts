import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { Choice, FightEvent, FightState, Random } from '../src/combat/types';
import { criticalChance, enemyAgility, statsAtLevel } from '../src/data/balance';
import { withEnergy } from './energy';

const ATTACK: Choice = { type: 'attack' };

function newFight(changes: Partial<FightState> = {}): FightState {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
  return { ...fight, ...changes };
}

/** Gives these numbers in order, then 0.5 for ever. */
function fixed(...rolls: number[]): Random {
  return () => rolls.shift() ?? 0.5;
}

function damages(events: FightEvent[]) {
  return events.flatMap((e) => (e.type === 'damage' ? [e] : []));
}

/** Plays a whole fight with Attack and returns everything that happened. */
function playFight(seed: number) {
  const random = seededRandom(seed);
  let state = newFight();
  const events: FightEvent[] = [];
  while (state.result === 'fighting') {
    const result = step(state, ATTACK, random);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

describe('the seeded generator', () => {
  it('the same seed gives the same fight twice', () => {
    expect(playFight(7)).toEqual(playFight(7));
  });

  it('another seed gives another fight', () => {
    expect(playFight(7)).not.toEqual(playFight(8));
  });

  it('gives numbers from 0 up to 1, spread evenly', () => {
    const random = seededRandom(1);
    const rolls = Array.from({ length: 10_000 }, random);
    expect(rolls.every((roll) => roll >= 0 && roll < 1)).toBe(true);
    const average = rolls.reduce((sum, roll) => sum + roll, 0) / rolls.length;
    expect(average).toBeGreaterThan(0.48);
    expect(average).toBeLessThan(0.52);
  });
});

describe('damage variation', () => {
  // Rose at level 1 does 11.2 with Attack, and a level 10 enemy does 26.
  it('goes down by 15% at the lowest roll and up by 15% at the highest', () => {
    const lowest = step(newFight({ turn: 'animal' }), ATTACK, fixed(0, 0.5));
    const highest = step(newFight({ turn: 'animal' }), ATTACK, fixed(0.9999, 0.5));
    expect(damages(lowest.events)[0].amount).toBe(10);
    expect(damages(highest.events)[0].amount).toBe(13);
  });

  it('works for the enemy too', () => {
    const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 10 });
    const enemyHit = (roll: number) =>
      damages(step({ ...fight, turn: 'animal' }, ATTACK, fixed(0.5, 0.5, roll)).events)[1].amount;
    expect(enemyHit(0)).toBe(22);
    expect(enemyHit(0.9999)).toBe(30);
  });
});

describe('critical hits', () => {
  it('the chance is 3% plus 0.4% for each AGI', () => {
    expect(criticalChance(0)).toBeCloseTo(0.03);
    expect(criticalChance(9)).toBeCloseTo(0.066);
    expect(criticalChance(12)).toBeCloseTo(0.078);
  });

  it('a critical hit does 1.5 times the damage and says so', () => {
    // Rose has 9 AGI, so a roll under 0.066 is critical.
    const critical = step(newFight({ turn: 'animal' }), ATTACK, fixed(0.5, 0.065));
    const normal = step(newFight({ turn: 'animal' }), ATTACK, fixed(0.5, 0.067));
    expect(damages(critical.events)[0]).toMatchObject({ amount: 17, critical: true });
    expect(damages(normal.events)[0]).toMatchObject({ amount: 11, critical: false });
  });

  it('the enemy lands critical hits too, for 1.5 times the damage', () => {
    // A level 1 enemy has a chance of 0.07. The last two rolls are for its hit.
    const enemyHit = (roll: number) =>
      damages(step(newFight({ turn: 'animal' }), ATTACK, fixed(0.5, 0.5, 0.5, roll)).events)[1];
    expect(enemyHit(0.069)).toMatchObject({ from: 'enemy', amount: 12, critical: true });
    expect(enemyHit(0.071)).toMatchObject({ from: 'enemy', amount: 8, critical: false });
  });

  it('an enemy is as likely to land one as an average hero of the same level', () => {
    const heroes = ['viktor', 'rose', 'dexter', 'soraya'] as const;
    for (const level of [1, 10, 20]) {
      const total = heroes.reduce((sum, hero) => sum + statsAtLevel(hero, level).agi, 0);
      expect(enemyAgility(level)).toBeCloseTo(total / heroes.length);
    }
  });
});

describe('Attack', () => {
  it('is free: it works with no energy at all', () => {
    const { state, events } = step(withEnergy(newFight(), 0), ATTACK, fixed());
    expect(damages(events)).toHaveLength(1);
    expect(state.human.energy).toBe(15);
  });

  it('brings 95 energy to 100, not 110', () => {
    expect(step(withEnergy(newFight(), 95), ATTACK, fixed()).state.human.energy).toBe(100);
  });

  it('works for the human and the animal of both pairs', () => {
    const pairs = [
      { human: 'viktor', animal: 'rose' },
      { human: 'soraya', animal: 'dexter' },
    ] as const;
    for (const pair of pairs) {
      const fight = withEnergy(createFight({ ...pair, level: 1, enemyLevel: 1 }), 0);
      const human = step(fight, ATTACK, fixed());
      expect(damages(human.events)[0]).toMatchObject({ from: 'human', to: 'enemy', amount: 11 });
      const animal = step(human.state, ATTACK, fixed());
      expect(damages(animal.events)[0]).toMatchObject({ from: 'animal', to: 'enemy', amount: 11 });
      expect(animal.state.enemy.health).toBe(85 - 22);
      expect([animal.state.human.energy, animal.state.animal.energy]).toEqual([25, 25]);
    }
  });
});
