import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';

const ATTACK: Choice = { type: 'attack' };
const BONE_BREAKER: Choice = { type: 'skill', skill: 'boneBreaker' };

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

function newFight(changes: Partial<FightState> = {}): FightState {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
  return { ...fight, ...changes };
}

describe('turn order', () => {
  it('the human acts first', () => {
    expect(newFight().turn).toBe('human');
  });

  it('after the human, the animal acts', () => {
    const { state } = step(newFight(), ATTACK, middle);
    expect(state.turn).toBe('animal');
  });

  it('after the animal, the enemy hits, and then it is the human again', () => {
    const { state, events } = step(newFight({ turn: 'animal' }), ATTACK, middle);
    const whoHits = events.filter((e) => e.type === 'damage').map((e) => e.from);
    expect(whoHits).toEqual(['animal', 'enemy']);
    expect(state.turn).toBe('human');
  });

  it('the enemy does not act between the human and the animal', () => {
    const { events } = step(newFight(), ATTACK, middle);
    const whoHits = events.filter((e) => e.type === 'damage').map((e) => e.from);
    expect(whoHits).toEqual(['human']);
  });
});

describe('shared energy', () => {
  it('starts at 100', () => {
    expect(newFight().energy).toBe(100);
  });

  it('Attack gives 15', () => {
    const { state } = step(newFight({ energy: 50 }), ATTACK, middle);
    expect(state.energy).toBe(65);
  });

  it('each round gives 10 when it ends', () => {
    // The animal attacks (15) and the round ends (10).
    const { state } = step(newFight({ turn: 'animal', energy: 50 }), ATTACK, middle);
    expect(state.energy).toBe(75);
  });

  it('never passes 100', () => {
    const human = step(newFight({ energy: 95 }), ATTACK, middle);
    expect(human.state.energy).toBe(100);
    const animal = step(human.state, ATTACK, middle);
    expect(animal.state.energy).toBe(100);
  });
});

describe('Open and Break', () => {
  function breakDamage(open: boolean) {
    const fight = newFight({ turn: 'animal' });
    const { state, events } = step({ ...fight, enemy: { ...fight.enemy, open } }, BONE_BREAKER, middle);
    const hit = events.find((e) => e.type === 'damage' && e.from === 'animal');
    if (hit?.type !== 'damage') throw new Error('The Break did no damage');
    return { amount: hit.amount, openAfter: state.enemy.open };
  }

  // The Break is built in step 22. Until then these two must fail, and it.fails says so.
  // When the Break works, it.fails turns red: change it back to it.
  it.fails('Open doubles a Break', () => {
    expect(breakDamage(false).amount).toBeGreaterThan(0);
    expect(breakDamage(true).amount).toBe(breakDamage(false).amount * 2);
  });

  it.fails('a Break uses up Open', () => {
    expect(breakDamage(true).openAfter).toBe(false);
  });
});

describe('one step of the fight', () => {
  it('returns a new state and leaves the old one as it was', () => {
    const before = newFight({ turn: 'animal', energy: 50 });
    const copy = structuredClone(before);
    step(before, ATTACK, middle);
    expect(before).toEqual(copy);
  });

  it('the enemy does exactly what its plan said', () => {
    for (const target of ['human', 'animal'] as const) {
      const fight = newFight({ turn: 'animal' });
      fight.enemy.plan = { type: 'hit', target };
      const { state } = step(fight, ATTACK, middle);
      const other = target === 'human' ? 'animal' : 'human';
      expect(state[target].health).toBeLessThan(fight[target].health);
      expect(state[other].health).toBe(fight[other].health);
    }
  });

  it('health never goes below 0, and the fall is reported once', () => {
    const fight = newFight();
    fight.enemy.health = 1;
    const { state, events } = step(fight, ATTACK, middle);
    expect(state.enemy.health).toBe(0);
    expect(events.filter((e) => e.type === 'fallen')).toEqual([{ type: 'fallen', who: 'enemy' }]);
  });
});
