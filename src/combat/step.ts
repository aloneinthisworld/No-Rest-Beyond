import { ENERGY, attackDamage, bestStat, enemyDamage } from '../data/balance';
import type { Actor, Choice, FightEvent, FightState, Random, StepResult } from './types';

/**
 * Plays one choice and returns a new state. The old state is never changed.
 * After the animal's choice the enemy acts too, and a new round begins.
 */
export function step(state: FightState, choice: Choice, random: Random): StepResult {
  const next = structuredClone(state);
  const events: FightEvent[] = [];

  act(next, choice, events);

  if (next.turn === 'human') {
    next.turn = 'animal';
  } else {
    enemyActs(next, events);
    endRound(next, random);
  }
  return { state: next, events };
}

function act(state: FightState, choice: Choice, events: FightEvent[]): void {
  switch (choice.type) {
    case 'attack':
      hit(state, state.turn, 'enemy', attackDamage(bestStat(state[state.turn].stats)), events);
      addEnergy(state, ENERGY.attack);
      return;
    case 'skill':
      throw new Error(`The skill ${choice.skill} is not built yet`);
  }
}

function enemyActs(state: FightState, events: FightEvent[]): void {
  hit(state, 'enemy', state.enemy.plan.target, enemyDamage(state.enemy.level), events);
}

function endRound(state: FightState, random: Random): void {
  addEnergy(state, ENERGY.round);
  state.enemy.plan = { type: 'hit', target: random() < 0.5 ? 'human' : 'animal' };
  state.round += 1;
  state.turn = 'human';
}

function hit(state: FightState, from: Actor, to: Actor, damage: number, events: FightEvent[]): void {
  const amount = Math.round(damage);
  const target = state[to];
  const wasStanding = target.health > 0;
  target.health = Math.max(0, target.health - amount);
  events.push({ type: 'damage', from, to, amount });
  if (wasStanding && target.health === 0) events.push({ type: 'fallen', who: to });
}

function addEnergy(state: FightState, amount: number): void {
  state.energy = Math.min(ENERGY.max, state.energy + amount);
}
