import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import {
  attackDamage,
  breakDamage,
  enemyDamage,
  enemyHealth,
  heroHealth,
  skillDamage,
  statsAtLevel,
} from '../src/data/balance';

describe('enemy numbers', () => {
  it('a level 1 enemy has 85 health and 8 damage', () => {
    expect(enemyHealth(1)).toBe(85);
    expect(enemyDamage(1)).toBe(8);
  });

  it('a level 10 enemy has 355 health and 26 damage', () => {
    expect(enemyHealth(10)).toBe(355);
    expect(enemyDamage(10)).toBe(26);
  });
});

describe('hero numbers', () => {
  it('a level gives +2 to the two best stats and +1 to the other two', () => {
    expect(statsAtLevel('rose', 1)).toEqual({ str: 12, stm: 10, agi: 9, int: 9 });
    expect(statsAtLevel('rose', 2)).toEqual({ str: 14, stm: 12, agi: 10, int: 10 });
    expect(statsAtLevel('viktor', 2)).toEqual({ str: 10, stm: 14, agi: 10, int: 12 });
    expect(statsAtLevel('dexter', 2)).toEqual({ str: 10, stm: 10, agi: 14, int: 12 });
    expect(statsAtLevel('soraya', 2)).toEqual({ str: 10, stm: 10, agi: 12, int: 14 });
  });

  it('health is 45 + 4 x STM + 6 x level, plus armor', () => {
    expect(heroHealth(10, 1)).toBe(91);
    expect(heroHealth(10, 1, 5)).toBe(96);
  });

  it('Attack is 4 + 0.6 x stat + weapon', () => {
    expect(attackDamage(10)).toBeCloseTo(10);
    expect(attackDamage(10, 3)).toBeCloseTo(13);
  });

  it('a 20-energy skill is 6 + 1.0 x stat + weapon', () => {
    expect(skillDamage(12)).toBeCloseTo(18);
    expect(skillDamage(12, 3)).toBeCloseTo(21);
  });

  it('a Break is 8 + 1.5 x stat + weapon', () => {
    expect(breakDamage(12)).toBeCloseTo(26);
    expect(breakDamage(12, 3)).toBeCloseTo(29);
  });
});

describe('the fight uses these numbers', () => {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });

  it('everyone starts with their own full health', () => {
    expect(fight.human.health).toBe(99);
    expect(fight.animal.health).toBe(91);
    expect(fight.enemy.health).toBe(85);
  });

  it('Attack and the enemy hit do whole-number damage', () => {
    const { events } = step({ ...fight, turn: 'animal' }, { type: 'attack' }, () => 0.5);
    const damage = events.flatMap((e) => (e.type === 'damage' ? [e.amount] : []));
    expect(damage).toEqual([11, 8]);
  });

  it('a level 10 enemy hits harder and lasts longer', () => {
    const hard = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 10 });
    expect(hard.enemy.health).toBe(355);
    const { events } = step({ ...hard, turn: 'animal' }, { type: 'attack' }, () => 0.5);
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'damage', from: 'enemy', to: 'human', amount: 26 }),
    );
  });
});
