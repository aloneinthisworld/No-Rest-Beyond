import { canChoose } from '../src/combat/step';
import type { Choice, FightState, Random } from '../src/combat/types';
import { BOSS, ENERGY } from '../src/data/balance';
import { SKILLS } from '../src/data/skills';
import type { Skill, SkillId } from '../src/data/skills';

/** Chooses for the hero whose turn it is. */
export type Player = (state: FightState, random: Random) => Choice;

const ATTACK: Choice = { type: 'attack' };
const IDS = Object.keys(SKILLS) as SkillId[];

/** Presses any button it can pay for. */
export const careless: Player = (state, random) => {
  const all: Choice[] = [ATTACK, ...IDS.map((skill): Choice => ({ type: 'skill', skill }))];
  const possible = all.filter((choice) => canChoose(state, choice));
  return possible[Math.floor(random() * possible.length)];
};

/**
 * Opens and breaks, and keeps the energy for a stop when a big attack comes.
 * It counts the rounds like a player who has learned the rhythm. It never looks at the plan.
 */
export const smart: Player = (state) => {
  const pair = [state.human.id, state.animal.id];
  const find = (kind: Skill['kind']) => {
    const id = IDS.find((skill) => SKILLS[skill].kind === kind && pair.includes(SKILLS[skill].hero))!;
    return { choice: { type: 'skill', skill: id } as Choice, energy: SKILLS[id].energy };
  };
  const opener = find('open');
  const stop = find('stop');
  const breaker = find('break');
  const { energy, enemy, round } = state;
  const bigRound = enemy.boss && round % BOSS.bigAttackEvery === 0;
  const alone = state.human.health === 0 || state.animal.health === 0;

  /** After spending this now, is there enough for the stop when the next big attack comes? */
  const canSpend = (cost: number) => {
    if (cost > energy) return false;
    if (!enemy.boss) return true;
    const roundsAfterThis = BOSS.bigAttackEvery - 1 - (round % BOSS.bigAttackEvery);
    const perRound = ENERGY.round + ENERGY.attack * (alone ? 1 : 2);
    return energy - cost + ENERGY.round + roundsAfterThis * perRound >= stop.energy;
  };

  if (state.turn === 'human') {
    if (bigRound && canChoose(state, stop.choice)) return stop.choice;
    if (bigRound && canChoose(state, opener.choice)) return opener.choice;
    const worthOpening = !enemy.open && !alone;
    return worthOpening && canSpend(opener.energy + breaker.energy) ? opener.choice : ATTACK;
  }
  // Alone, the animal cannot wait for an opener.
  return (enemy.open || alone) && canSpend(breaker.energy) ? breaker.choice : ATTACK;
};
