import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import type { FightState } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import type { PairId } from '../src/data/pairs';
import { careless, stillLearning, smart } from '../tools/players';
import { bossSetup, playFight, report, simulate } from '../tools/simulate';
import { withEnergy } from './energy';

const fight = (changes: Partial<FightState> = {}, boss = false, pair: PairId = 'first'): FightState => ({
  ...createFight({ ...PAIRS[pair], level: 5, enemyLevel: 5, boss }),
  ...changes,
});
const opened = (state: FightState): FightState => ({ ...state, enemy: { ...state.enemy, open: true } });
const random = seededRandom(1);
const chosen = (state: FightState) => {
  const choice = smart(state, random);
  return choice.type === 'skill' ? choice.skill : choice.type;
};

describe('the smart player', () => {
  it('opens and then breaks', () => {
    expect(chosen(fight())).toBe('slow');
    expect(chosen(opened(withEnergy(fight({ turn: 'animal' }), 70)))).toBe('boneBreaker');
    expect(chosen(fight({}, false, 'second'))).toBe('fold');
    expect(chosen(opened(withEnergy(fight({ turn: 'animal' }, false, 'second'), 70)))).toBe('dive');
  });

  it('attacks when there is not enough energy to open and break', () => {
    // Two bars: the human needs 30 and the animal 45.
    expect(chosen(withEnergy(fight(), 30, 45))).toBe('slow');
    expect(chosen(withEnergy(fight(), 29, 100))).toBe('attack');
    expect(chosen(withEnergy(fight(), 100, 44))).toBe('attack');
    // One bar against a boss: 75 for both.
    expect(chosen(withEnergy(fight({}, true), 74))).toBe('attack');
    expect(chosen(fight({ turn: 'animal' }))).toBe('attack');
  });

  it('stops the big attack of a boss on rounds 3 and 6', () => {
    expect(chosen(withEnergy(fight({ round: 3 }, true), 60))).toBe('stop');
    expect(chosen(withEnergy(fight({ round: 6 }, true, 'second'), 100))).toBe('collapse');
    expect(chosen(withEnergy(fight({ round: 3 }, true), 59))).toBe('slow');
  });

  it('saves energy in the round before a big attack', () => {
    expect(chosen(withEnergy(fight({ round: 2 }, true), 100))).toBe('attack');
    expect(chosen(opened(withEnergy(fight({ round: 2, turn: 'animal' }, true), 84)))).toBe('attack');
    expect(chosen(opened(withEnergy(fight({ round: 2, turn: 'animal' }, true), 85)))).toBe('boneBreaker');
  });

  it('knows only what a player can know: the plan of the enemy changes nothing', () => {
    const state = fight({ round: 2 }, true);
    const other = structuredClone(state);
    other.enemy.plan = { type: 'bigAttack', target: 'animal' };
    expect(chosen(other)).toBe(chosen(state));
  });
});

describe('food in a boss fight', () => {
  const bag = { honeyBread: 1, mintTea: 1 };

  it('the smart player eats when a hero is below half, but never instead of a stop', () => {
    const hurt = withEnergy(fight({ round: 2, bag }, true), 100);
    hurt.animal.health = 30;
    expect(smart(hurt, random)).toEqual({ type: 'item', item: 'honeyBread', target: 'animal' });
    expect(chosen({ ...hurt, round: 3 })).toBe('stop');
  });

  it('the animal drinks tea when energy is low', () => {
    const low = withEnergy(fight({ round: 1, turn: 'animal', bag }, true), 40);
    expect(smart(low, random)).toMatchObject({ item: 'mintTea' });
  });

  it('a player who is still learning does not see the big attack coming', () => {
    expect(stillLearning(withEnergy(fight({ round: 3 }, true), 100), random)).toEqual({ type: 'skill', skill: 'slow' });
  });
});

it('knowing the rhythm of a boss helps a lot', () => {
  const wins = (player: typeof smart) => simulate(bossSetup('first', 9), player, 300).wins;
  expect(wins(smart)).toBeGreaterThan(wins(stillLearning) + 0.3);
});

describe('the simulator', () => {
  it('the careless player uses everything it can pay for', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const choice = careless(fight(), random);
      seen.add(choice.type === 'skill' ? choice.skill : choice.type);
    }
    expect([...seen].sort()).toEqual(['attack', 'slow', 'stop']);
    expect(careless(withEnergy(fight(), 10), random)).toEqual({ type: 'attack' });
  });

  it('the same seed gives the same fight', () => {
    const setup = { ...PAIRS.first, level: 5, enemyLevel: 5, boss: true };
    expect(playFight(setup, careless, 7)).toEqual(playFight(setup, careless, 7));
  });

  it('gives sensible results, and thinking helps', () => {
    const setup = { ...PAIRS.first, level: 5, enemyLevel: 5, boss: true };
    const good = simulate(setup, smart, 200);
    const bad = simulate(setup, careless, 200);
    expect(good.wins).toBeGreaterThan(bad.wins);
    expect(good.rounds).toBeGreaterThan(3);
    expect(good.healthLeft).toBeLessThanOrEqual(1);
  });

  it('prints a line for each ordinary level, the boar and each boss', () => {
    const lines = report(5).split('\n').filter((line) => /^ *\d+ +\|/.test(line));
    expect(lines).toHaveLength(2 * 5 + 2 + 6);
  });
});
