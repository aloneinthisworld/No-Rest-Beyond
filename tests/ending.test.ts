import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { canChoose, step } from '../src/combat/step';
import type { Choice, FightState, Side } from '../src/combat/types';

const ATTACK: Choice = { type: 'attack' };

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

/** A level 1 fight with these health points. The enemy hits for 8. */
function fightWith(health: { human?: number; animal?: number; enemy?: number }, target: Side = 'human') {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
  fight.human.health = health.human ?? fight.human.health;
  fight.animal.health = health.animal ?? fight.animal.health;
  fight.enemy.health = health.enemy ?? fight.enemy.health;
  fight.enemy.plan = { type: 'hit', target };
  return fight;
}

const types = (events: { type: string }[]) => events.map((e) => e.type);

describe('falling', () => {
  it('a fallen animal is skipped: after the human, the enemy acts', () => {
    const { state, events } = step(fightWith({ animal: 0 }), ATTACK, middle);
    expect(types(events)).toEqual(['damage', 'damage']);
    expect(state.turn).toBe('human');
    expect(state.round).toBe(2);
  });

  it('a fallen human is skipped: the next round begins with the animal', () => {
    const { state } = step({ ...fightWith({ human: 8 }), turn: 'animal' }, ATTACK, middle);
    expect(state.human.health).toBe(0);
    expect(state.result).toBe('fighting');
    expect(state.turn).toBe('animal');
  });

  it('the enemy never plans to hit a fallen hero', () => {
    const humanDown: FightState = { ...fightWith({ human: 0 }, 'animal'), turn: 'animal' };
    const animalDown = fightWith({ animal: 0 });
    for (const roll of [0, 0.3, 0.7, 0.99]) {
      const plan = (fight: FightState) => step(fight, ATTACK, () => roll).state.enemy.plan;
      expect(plan(humanDown)).toEqual({ type: 'hit', target: 'animal' });
      expect(plan(animalDown)).toEqual({ type: 'hit', target: 'human' });
    }
  });
});

describe('losing', () => {
  it('the fight goes on while one hero stands', () => {
    const { state } = step({ ...fightWith({ human: 1 }), turn: 'animal' }, ATTACK, middle);
    expect(state.result).toBe('fighting');
  });

  it('the fight is lost when both have fallen', () => {
    const { state, events } = step(fightWith({ human: 1, animal: 0 }), ATTACK, middle);
    expect(state.result).toBe('lost');
    expect(types(events)).toEqual(['damage', 'damage', 'fallen', 'lost']);
  });
});

describe('winning', () => {
  it('the fight ends at once, and the enemy does not hit back', () => {
    const { state, events } = step({ ...fightWith({ enemy: 5 }), turn: 'animal' }, ATTACK, middle);
    expect(state.result).toBe('won');
    expect(types(events)).toEqual(['damage', 'fallen', 'won']);
    expect(state.human.health).toBe(99);
  });

  it('you can win with one hero down, and the friend stands up with 1 health', () => {
    const { state, events } = step(fightWith({ animal: 0, enemy: 5 }), ATTACK, middle);
    expect(state.result).toBe('won');
    expect(state.animal.health).toBe(1);
    expect(events).toContainEqual({ type: 'standsUp', who: 'animal' });
  });

  it('a hero who did not fall keeps their health', () => {
    const { state } = step(fightWith({ human: 40, animal: 0, enemy: 5 }), ATTACK, middle);
    expect(state.human.health).toBe(40);
  });
});

describe('after the end', () => {
  it('nobody can choose any more', () => {
    const { state } = step(fightWith({ enemy: 5 }), ATTACK, middle);
    expect(canChoose(state, ATTACK)).toBe(false);
    expect(() => step(state, ATTACK, middle)).toThrow();
  });
});

describe('whole fights', () => {
  it('always end, and only a standing hero ever has the turn', () => {
    const results = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      const random = seededRandom(seed);
      let state = createFight({
        human: 'viktor',
        animal: 'rose',
        level: 1,
        enemyLevel: 1 + (seed % 6),
        boss: seed % 2 === 0,
      });
      for (let turn = 0; state.result === 'fighting'; turn++) {
        if (turn > 500) throw new Error(`The fight with seed ${seed} does not end`);
        expect(state[state.turn].health).toBeGreaterThan(0);
        state = step(state, ATTACK, random).state;
      }
      results.add(state.result);
    }
    expect(results).toEqual(new Set(['won', 'lost']));
  });
});
