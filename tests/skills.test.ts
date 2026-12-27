import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step } from '../src/combat/step';
import type { Choice, FightEvent, FightState } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import type { SkillId } from '../src/data/skills';
import { withEnergy } from './energy';

const ATTACK: Choice = { type: 'attack' };

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

/** Plays the choices in order and collects what happened. */
function play(start: FightState, ...choices: Choice[]) {
  let state = start;
  const events: FightEvent[] = [];
  for (const choice of choices) {
    const result = step(state, choice, middle);
    state = result.state;
    events.push(...result.events);
  }
  const hits = (from: string) =>
    events.flatMap((e) => (e.type === 'damage' && e.from === from ? [e.amount] : []));
  return { state, events, hits };
}

const count = (events: FightEvent[], type: FightEvent['type']) =>
  events.filter((e) => e.type === type).length;

const skill = (id: SkillId): Choice => ({ type: 'skill', skill: id });

// Both pairs play by the same rules. Only the names are different.
describe.each([
  { pair: 'first', OPENER: skill('slow'), BREAK: skill('boneBreaker'), STOP: skill('stop') },
  { pair: 'second', OPENER: skill('fold'), BREAK: skill('dive'), STOP: skill('collapse') },
] as const)('the $pair pair', ({ pair, OPENER, BREAK, STOP }) => {
  const newFight = (changes: Partial<FightState> = {}): FightState => ({
    ...createFight({ ...PAIRS[pair], level: 1, enemyLevel: 1 }),
    ...changes,
  });

  describe('the opener', () => {
    it('costs 30 energy and makes the enemy Open', () => {
      const { state, events } = play(newFight(), OPENER);
      expect(state.human.energy).toBe(70);
      expect(state.enemy.open).toBe(true);
      expect(count(events, 'open')).toBe(1);
    });

    it('halves the next enemy hit, and only that one', () => {
      const { hits } = play(newFight(), OPENER, ATTACK, ATTACK, ATTACK);
      expect(hits('enemy')).toEqual([4, 8]);
    });
  });

  it('an enemy hit that the opener halves is never critical', () => {
    const opened = play(newFight(), OPENER).state;
    // The rolls: the Attack twice, then the variation of the enemy, then 0, which is a critical hit.
    const rolls = () => [0.5, 0.5, 0.5, 0];
    const enemyHit = (state: FightState) => {
      const left = rolls();
      const { events } = step(state, ATTACK, () => left.shift() ?? 0.5);
      return events.find((e) => e.type === 'damage' && e.from === 'enemy');
    };
    expect(enemyHit(opened)).toMatchObject({ amount: 4, critical: false });
    expect(enemyHit(newFight({ turn: 'animal' }))).toMatchObject({ amount: 12, critical: true });
  });

  describe('the Break', () => {
    it('costs 45 energy', () => {
      // 100 - 45, and then the round ends and gives 10.
      expect(play(newFight({ turn: 'animal' }), BREAK).state.animal.energy).toBe(65);
    });

    it('does normal damage when the enemy is not Open, and nothing is broken', () => {
      const { hits, events } = play(newFight({ turn: 'animal' }), BREAK);
      expect(hits('animal')).toEqual([26]);
      expect(count(events, 'broken')).toBe(0);
    });

    it('does double damage after the opener, and the enemy is broken', () => {
      const { hits, events, state } = play(newFight(), OPENER, BREAK);
      expect(hits('animal')).toEqual([52]);
      expect(count(events, 'broken')).toBe(1);
      expect(state.enemy.open).toBe(false);
    });

    it('only the first Break after an opener is doubled', () => {
      const { hits } = play(newFight(), OPENER, BREAK, ATTACK, BREAK);
      expect(hits('animal')).toEqual([52, 26]);
    });
  });

  describe('the stop', () => {
    it('costs 60, opens the enemy and takes away its turn', () => {
      const { state, events, hits } = play(newFight(), STOP, ATTACK);
      // 100 - 60, and the round gives 10.
      expect(state.human.energy).toBe(50);
      expect(state.enemy.open).toBe(true);
      expect(count(events, 'stopped')).toBe(1);
      expect(hits('enemy')).toEqual([]);
    });
  });

  describe('Open', () => {
    it('waits until a Break uses it, and Attack does not use it up', () => {
      const { state, hits } = play(newFight(), OPENER, ATTACK, ATTACK);
      expect(hits('animal')).toEqual([11]);
      expect(state.enemy.open).toBe(true);
    });
  });

  describe('who can use a skill', () => {
    it('a skill needs enough energy', () => {
      expect(canChoose(withEnergy(newFight(), 30), OPENER)).toBe(true);
      expect(canChoose(withEnergy(newFight(), 29), OPENER)).toBe(false);
      expect(() => step(withEnergy(newFight(), 29), OPENER, middle)).toThrow();
    });

    it('heroes use only their own skills', () => {
      expect(canChoose(newFight(), BREAK)).toBe(false);
      expect(canChoose(newFight({ turn: 'animal' }), OPENER)).toBe(false);
      expect(() => step(newFight(), BREAK, middle)).toThrow();
    });
  });
});

it('no hero can use a skill of the other pair', () => {
  const first = createFight({ ...PAIRS.first, level: 1, enemyLevel: 1 });
  const second = createFight({ ...PAIRS.second, level: 1, enemyLevel: 1 });
  expect(canChoose(first, skill('fold'))).toBe(false);
  expect(canChoose(second, skill('slow'))).toBe(false);
});

it('Dive grows with AGI, not with STR', () => {
  const strike = (stat: 'agi' | 'str') => {
    const fight = createFight({ ...PAIRS.second, level: 1, enemyLevel: 1 });
    fight.animal.stats[stat] += 10;
    return play({ ...fight, turn: 'animal' }, skill('dive')).hits('animal')[0];
  };
  expect(strike('agi')).toBe(41);
  expect(strike('str')).toBe(26);
});
