import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step } from '../src/combat/step';
import type { Choice, FightEvent, FightState } from '../src/combat/types';

const ATTACK: Choice = { type: 'attack' };
const SLOW: Choice = { type: 'skill', skill: 'slow' };
const BONE_BREAKER: Choice = { type: 'skill', skill: 'boneBreaker' };

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

function newFight(changes: Partial<FightState> = {}): FightState {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
  return { ...fight, ...changes };
}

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

describe('Slow', () => {
  it('costs 30 energy and makes the enemy Open', () => {
    const { state, events } = play(newFight(), SLOW);
    expect(state.energy).toBe(70);
    expect(state.enemy.open).toBe(true);
    expect(count(events, 'open')).toBe(1);
  });

  it('halves the next enemy hit, and only that one', () => {
    const { hits } = play(newFight(), SLOW, ATTACK, ATTACK, ATTACK);
    expect(hits('enemy')).toEqual([4, 8]);
  });
});

describe('Bone Breaker', () => {
  it('costs 45 energy', () => {
    // 100 - 45, and then the round ends and gives 10.
    expect(play(newFight({ turn: 'animal' }), BONE_BREAKER).state.energy).toBe(65);
  });

  it('does normal damage when the enemy is not Open, and nothing is broken', () => {
    const { hits, events } = play(newFight({ turn: 'animal' }), BONE_BREAKER);
    expect(hits('animal')).toEqual([26]);
    expect(count(events, 'broken')).toBe(0);
  });

  it('does double damage after Slow, and the enemy is broken', () => {
    const { hits, events, state } = play(newFight(), SLOW, BONE_BREAKER);
    expect(hits('animal')).toEqual([52]);
    expect(count(events, 'broken')).toBe(1);
    expect(state.enemy.open).toBe(false);
  });

  it('only the first Break after an opener is doubled', () => {
    const { hits } = play(newFight(), SLOW, BONE_BREAKER, ATTACK, BONE_BREAKER);
    expect(hits('animal')).toEqual([52, 26]);
  });
});

describe('Open', () => {
  it('waits until a Break uses it, and Attack does not use it up', () => {
    const { state, hits } = play(newFight(), SLOW, ATTACK, ATTACK);
    expect(hits('animal')).toEqual([11]);
    expect(state.enemy.open).toBe(true);
  });
});

describe('who can use a skill', () => {
  it('a skill needs enough energy', () => {
    expect(canChoose(newFight({ energy: 30 }), SLOW)).toBe(true);
    expect(canChoose(newFight({ energy: 29 }), SLOW)).toBe(false);
    expect(() => step(newFight({ energy: 29 }), SLOW, middle)).toThrow();
  });

  it('heroes use only their own skills', () => {
    expect(canChoose(newFight(), BONE_BREAKER)).toBe(false);
    expect(canChoose(newFight({ turn: 'animal' }), SLOW)).toBe(false);
    expect(() => step(newFight(), BONE_BREAKER, middle)).toThrow();
  });
});
