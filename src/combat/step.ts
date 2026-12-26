import {
  CRITICAL,
  ENERGY,
  VARIATION,
  attackDamage,
  bestStat,
  criticalChance,
  enemyDamage,
} from '../data/balance';
import type { Actor, Choice, FightEvent, FightState, Random, StepResult } from './types';

/** The fight while one step is being played. */
interface Play {
  state: FightState;
  events: FightEvent[];
  random: Random;
}

/**
 * Plays one choice and returns a new state. The old state is never changed.
 * After the animal's choice the enemy acts too, and a new round begins.
 */
export function step(state: FightState, choice: Choice, random: Random): StepResult {
  const play: Play = { state: structuredClone(state), events: [], random };

  act(play, choice);

  if (play.state.turn === 'human') {
    play.state.turn = 'animal';
  } else {
    enemyActs(play);
    endRound(play);
  }
  return { state: play.state, events: play.events };
}

function act(play: Play, choice: Choice): void {
  const hero = play.state[play.state.turn];
  switch (choice.type) {
    case 'attack':
      hit(play, play.state.turn, 'enemy', attackDamage(bestStat(hero.stats)));
      addEnergy(play.state, ENERGY.attack);
      return;
    case 'skill':
      throw new Error(`The skill ${choice.skill} is not built yet`);
  }
}

function enemyActs(play: Play): void {
  const { enemy } = play.state;
  hit(play, 'enemy', enemy.plan.target, enemyDamage(enemy.level));
}

function endRound({ state, random }: Play): void {
  addEnergy(state, ENERGY.round);
  state.enemy.plan = { type: 'hit', target: random() < 0.5 ? 'human' : 'animal' };
  state.round += 1;
  state.turn = 'human';
}

/** One hit: variation, then a possible critical, then rounding to a whole number. */
function hit(play: Play, from: Actor, to: Actor, damage: number): void {
  const { state, events, random } = play;
  const variation = 1 + VARIATION * (random() * 2 - 1);
  const critical = from !== 'enemy' && random() < criticalChance(state[from].stats.agi);
  const amount = Math.round(damage * variation * (critical ? CRITICAL.times : 1));

  const target = state[to];
  const wasStanding = target.health > 0;
  target.health = Math.max(0, target.health - amount);
  events.push({ type: 'damage', from, to, amount, critical });
  if (wasStanding && target.health === 0) events.push({ type: 'fallen', who: to });
}

function addEnergy(state: FightState, amount: number): void {
  state.energy = Math.min(ENERGY.max, state.energy + amount);
}
