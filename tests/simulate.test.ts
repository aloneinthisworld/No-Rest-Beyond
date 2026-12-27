import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import type { FightState } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import type { PairId } from '../src/data/pairs';
import { careless, stillLearning, smart } from '../tools/players';
import { bossSetup, playFight, report, simulate } from '../tools/simulate';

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
    expect(chosen(opened(fight({ turn: 'animal', energy: 70 })))).toBe('boneBreaker');
    expect(chosen(fight({}, false, 'second'))).toBe('fold');
    expect(chosen(opened(fight({ turn: 'animal', energy: 70 }, false, 'second')))).toBe('dive');
  });

  it('attacks when there is not enough energy to open and break', () => {
    expect(chosen(fight({ energy: 74 }))).toBe('attack');
    expect(chosen(fight({ turn: 'animal' }))).toBe('attack');
  });

  it('stops the big attack of a boss on rounds 3 and 6', () => {
    expect(chosen(fight({ round: 3, energy: 60 }, true))).toBe('stop');
    expect(chosen(fight({ round: 6, energy: 100 }, true, 'second'))).toBe('collapse');
    expect(chosen(fight({ round: 3, energy: 59 }, true))).toBe('slow');
  });

  it('saves energy in the round before a big attack', () => {
    expect(chosen(fight({ round: 2, energy: 100 }, true))).toBe('attack');
    expect(chosen(opened(fight({ round: 2, turn: 'animal', energy: 90 }, true)))).toBe('attack');
    expect(chosen(opened(fight({ round: 2, turn: 'animal', energy: 95 }, true)))).toBe('boneBreaker');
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
    const hurt = fight({ round: 2, energy: 100, bag }, true);
    hurt.animal.health = 30;
    expect(smart(hurt, random)).toEqual({ type: 'item', item: 'honeyBread', target: 'animal' });
    expect(chosen({ ...hurt, round: 3 })).toBe('stop');
  });

  it('the animal drinks tea when energy is low', () => {
    const low = fight({ round: 1, turn: 'animal', energy: 40, bag }, true);
    expect(smart(low, random)).toMatchObject({ item: 'mintTea' });
  });

  it('a player who is still learning does not see the big attack coming', () => {
    expect(stillLearning(fight({ round: 3, energy: 100 }, true), random)).toEqual({ type: 'skill', skill: 'slow' });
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
    expect(careless(fight({ energy: 10 }), random)).toEqual({ type: 'attack' });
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
