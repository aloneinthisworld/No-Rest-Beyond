import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step, whyNot } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import { menuEntries } from '../src/ui/menu';
import { careless, firstTry, smart } from '../tools/players';
import { withEnergy } from './energy';

const DANCE: Choice = { type: 'skill', skill: 'happyDance' };
const middle = () => 0.5;

/** Rose's turn, with this much health for each. */
function hurt(human: number, animal: number, level = 2, boss = false): FightState {
  const fight = createFight({ ...PAIRS.first, level, enemyLevel: level, boss });
  fight.human.health = human;
  fight.animal.health = animal;
  return { ...fight, turn: 'animal' };
}
const heals = (state: FightState) =>
  step(state, DANCE, middle).events.flatMap((e) => (e.type === 'heal' ? [[e.to, e.amount]] : []));

describe('Happy Dance', () => {
  it('heals both by 12 + 2 x level + INT', () => {
    // Rose has 9 INT at level 1, and 10 at level 2.
    expect(heals(hurt(40, 40, 1))).toEqual([['human', 23], ['animal', 23]]);
    expect(heals(hurt(40, 40, 2))).toEqual([['human', 26], ['animal', 26]]);
  });

  it('never heals above full health, and leaves out a hero who needs nothing', () => {
    const state = hurt(1, 40);
    state.human.health = state.human.maxHealth - 5;
    expect(heals(state)).toEqual([['human', 5], ['animal', 26]]);
    state.human.health = state.human.maxHealth;
    expect(heals(state)).toEqual([['animal', 26]]);
  });

  it('cannot wake a fallen friend', () => {
    const { state } = step(hurt(0, 40), DANCE, middle);
    expect(state.human.health).toBe(0);
    expect(heals(hurt(0, 40))).toEqual([['animal', 26]]);
  });

  it('costs 40 energy, from her own bar or from the merged one', () => {
    // The round ends after her turn: 10 for a hero alone, and 20 for the merged bar.
    expect(step(hurt(40, 40), DANCE, middle).state.animal.energy).toBe(70);
    expect(step(hurt(40, 40), DANCE, middle).state.human.energy).toBe(100);
    expect(step(hurt(40, 40, 2, true), DANCE, middle).state.human.energy).toBe(180);
    expect(canChoose(withEnergy(hurt(40, 40), 40), DANCE)).toBe(true);
    expect(canChoose(withEnergy(hurt(40, 40), 39), DANCE)).toBe(false);
  });

  it('is refused when nobody needs it, so that no turn is wasted', () => {
    const full = { ...createFight({ ...PAIRS.first, level: 2, enemyLevel: 2 }), turn: 'animal' as const };
    expect(whyNot(full, DANCE)).toBe('Already at full health.');
    expect(menuEntries(full, 'spell')).toMatchObject([{ name: 'Happy Dance', refusal: 'Already at full health.' }]);
  });

  it('belongs to Rose alone', () => {
    expect(canChoose({ ...hurt(40, 40), turn: 'human' }, DANCE)).toBe(false);
    expect(menuEntries(hurt(40, 40), 'spell')).toMatchObject([{ side: '40 energy', refusal: null }]);
  });
});

describe('the computer players', () => {
  it('dance when both are hurt, and break first when the enemy is Open', () => {
    const state = hurt(50, 50, 2, true);
    expect(smart(state, middle)).toEqual(DANCE);
    state.enemy.open = true;
    expect(smart(state, middle)).toEqual({ type: 'skill', skill: 'boneBreaker' });
  });

  it('do not dance for a scratch', () => {
    expect(smart(hurt(100, 100, 2, true), middle)).toEqual({ type: 'attack' });
  });

  it('the one who fights for the first time never does anything impossible', () => {
    for (const energy of [0, 40, 200]) {
      for (const turn of ['human', 'animal'] as const) {
        for (const player of [firstTry, careless]) {
          const state = { ...withEnergy(hurt(20, 20, 2, true), energy), turn };
          expect(canChoose(state, player(state, middle))).toBe(true);
        }
      }
    }
  });
});
