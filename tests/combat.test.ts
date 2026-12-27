import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';
import { withEnergy } from './energy';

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

const energies = ({ human, animal }: FightState) => [human.energy, animal.energy];

describe('energy in an ordinary fight: one bar for each hero', () => {
  it('both start at 100', () => {
    expect(energies(newFight())).toEqual([100, 100]);
  });

  it('Attack gives 15 to the hero who attacks, and nothing to the friend', () => {
    const { state } = step(withEnergy(newFight(), 50), ATTACK, middle);
    expect(energies(state)).toEqual([65, 50]);
  });

  it('a hero pays only for their own skills', () => {
    const opened = step(newFight(), { type: 'skill', skill: 'slow' }, middle).state;
    expect(energies(opened)).toEqual([70, 100]);
    expect(energies(step(opened, BONE_BREAKER, middle).state)).toEqual([80, 65]);
  });

  it('the energy of a friend does not help', () => {
    expect(canChoose(withEnergy(newFight({ turn: 'animal' }), 100, 44), BONE_BREAKER)).toBe(false);
    expect(canChoose(withEnergy(newFight({ turn: 'animal' }), 0, 45), BONE_BREAKER)).toBe(true);
  });

  it('each round gives 10 to both when it ends', () => {
    // The animal attacks (15) and the round ends (10).
    const { state } = step(withEnergy(newFight({ turn: 'animal' }), 50), ATTACK, middle);
    expect(energies(state)).toEqual([60, 75]);
  });

  it('never passes 100', () => {
    const human = step(withEnergy(newFight(), 95), ATTACK, middle).state;
    expect(energies(human)).toEqual([100, 95]);
    expect(energies(step(human, ATTACK, middle).state)).toEqual([100, 100]);
  });
});

describe('energy against a boss: the two bars are one', () => {
  const bossFight = () => createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss: true });

  it('only a boss fight merges the bars', () => {
    expect(bossFight().merged).toBe(true);
    expect(newFight().merged).toBe(false);
  });

  it('together they hold 200 and start full', () => {
    expect(energies(bossFight())).toEqual([200, 200]);
    expect(energies(step(withEnergy(bossFight(), 195), ATTACK, middle).state)).toEqual([200, 200]);
  });

  it('has the gains of both bars, and both heroes pay from it', () => {
    let state = withEnergy(bossFight(), 50);
    state = step(state, ATTACK, middle).state;
    expect(energies(state)).toEqual([65, 65]);
    state = step(state, BONE_BREAKER, middle).state;
    // 65 - 45, and the round gives 10 for each hero.
    expect(energies(state)).toEqual([40, 40]);
    state = step(state, { type: 'skill', skill: 'slow' }, middle).state;
    expect(energies(state)).toEqual([10, 10]);
    expect(canChoose(state, BONE_BREAKER)).toBe(false);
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

  it('Open doubles a Break', () => {
    expect(breakDamage(false).amount).toBeGreaterThan(0);
    expect(breakDamage(true).amount).toBe(breakDamage(false).amount * 2);
  });

  it('a Break uses up Open', () => {
    expect(breakDamage(true).openAfter).toBe(false);
  });
});

describe('one step of the fight', () => {
  it('returns a new state and leaves the old one as it was', () => {
    const before = withEnergy(newFight({ turn: 'animal' }), 50);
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
