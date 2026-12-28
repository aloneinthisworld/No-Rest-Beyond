import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step } from '../src/combat/step';
import type { Choice, FightEvent, FightState } from '../src/combat/types';
import { withEnergy } from './energy';

const ATTACK: Choice = { type: 'attack' };
const SLOW: Choice = { type: 'skill', skill: 'slow' };
const STOP: Choice = { type: 'skill', skill: 'stop' };
const BONE_BREAKER: Choice = { type: 'skill', skill: 'boneBreaker' };

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

/** The heroes get a lot of health here, so that nobody falls in a long test. */
function sturdyFight(boss: boolean): FightState {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss });
  fight.human.health = 1000;
  fight.animal.health = 1000;
  return fight;
}

const bossFight = () => sturdyFight(true);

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

const attackRounds = (rounds: number): Choice[] => Array(rounds * 2).fill(ATTACK);

describe('a boss', () => {
  it('has 3 times the health of a normal enemy', () => {
    expect(bossFight().enemy.health).toBe(255);
    expect(bossFight().enemy.maxHealth).toBe(255);
  });

  it('hits 2.15 times as hard, and 2.4 times harder again on turns 3, 6 and 9', () => {
    // 8 x 2.15 is 17.2, and 17.2 x 2.4 is 41.3.
    const { hits } = play(bossFight(), ...attackRounds(9));
    expect(hits('enemy')).toEqual([17, 17, 41, 17, 17, 41, 17, 17, 41]);
  });

  it('plans the big attack before the heroes choose, and always does what it planned', () => {
    let state = bossFight();
    for (let round = 1; round <= 9; round++) {
      const plan = state.enemy.plan;
      expect(state.round).toBe(round);
      expect(plan.type).toBe(round % 3 === 0 ? 'bigAttack' : 'hit');
      const result = play(state, ATTACK, ATTACK);
      const hit = result.events.find((e) => e.type === 'damage' && e.from === 'enemy');
      expect(hit).toMatchObject({ to: plan.type === 'nothing' ? null : plan.target });
      expect(result.events.some((e) => e.type === 'bigAttack')).toBe(plan.type === 'bigAttack');
      state = result.state;
    }
  });

  it('Slow halves the big attack', () => {
    const { hits } = play(bossFight(), ...attackRounds(2), SLOW, ATTACK);
    expect(hits('enemy')).toEqual([17, 17, 21]);
  });
});

describe('a normal enemy', () => {
  it('never does a big attack', () => {
    const fight = sturdyFight(false);
    fight.enemy.health = 1000;
    const { events } = play(fight, ...attackRounds(6));
    expect(events.some((e) => e.type === 'bigAttack')).toBe(false);
  });
});

describe('Stop', () => {
  it('cancels the big attack of turn 3', () => {
    const { hits, events, state } = play(bossFight(), ...attackRounds(2), STOP, ATTACK);
    expect(hits('enemy')).toEqual([17, 17]);
    expect(events.some((e) => e.type === 'bigAttack')).toBe(false);
    expect(state.round).toBe(4);
  });

  it('the cancelled attack does not come later', () => {
    const { hits } = play(bossFight(), ...attackRounds(2), STOP, ATTACK, ...attackRounds(3));
    expect(hits('enemy')).toEqual([17, 17, 17, 17, 41]);
  });

  it('changes the plan at once', () => {
    const { state } = play(bossFight(), STOP);
    expect(state.enemy.plan).toEqual({ type: 'nothing' });
  });

  it('costs 60 of the 200 energy and makes the enemy Open', () => {
    const { state, events } = play(bossFight(), STOP);
    expect([state.human.energy, state.animal.energy]).toEqual([140, 140]);
    expect(state.enemy.open).toBe(true);
    expect(events).toEqual([{ type: 'stopped' }, { type: 'open' }]);
    expect(canChoose(withEnergy(bossFight(), 59), STOP)).toBe(false);
  });

  it('a Break after Stop does double damage, also in the same round', () => {
    const { hits } = play(bossFight(), STOP, BONE_BREAKER);
    expect(hits('animal')).toEqual([52]);
  });

  it('works on a normal enemy too', () => {
    expect(play(sturdyFight(false), STOP, ATTACK).hits('enemy')).toEqual([]);
  });
});
