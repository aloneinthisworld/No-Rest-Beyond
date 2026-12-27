import { createFight } from '../src/combat/fight';
import type { FightSetup } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { FightState } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import type { PairId } from '../src/data/pairs';
import { HERO_NAMES } from '../src/data/texts';
import { careless, smart } from './players';
import type { Player } from './players';

export interface Result {
  /** The share of fights won, from 0 to 1. */
  wins: number;
  /** The average number of rounds of a fight. */
  rounds: number;
  /** The share of the pair's health that is left after a won fight. */
  healthLeft: number;
}

const LEVELS = [1, 5, 10, 15, 20];

export function playFight(setup: FightSetup, player: Player, seed: number): FightState {
  const random = seededRandom(seed);
  let state = createFight(setup);
  while (state.result === 'fighting') state = step(state, player(state, random), random).state;
  return state;
}

export function simulate(setup: FightSetup, player: Player, fights: number): Result {
  let wins = 0;
  let rounds = 0;
  let healthLeft = 0;
  for (let seed = 1; seed <= fights; seed++) {
    const { result, round, human, animal } = playFight(setup, player, seed);
    rounds += round;
    if (result !== 'won') continue;
    wins += 1;
    healthLeft += (human.health + animal.health) / (human.maxHealth + animal.maxHealth);
  }
  return { wins: wins / fights, rounds: rounds / fights, healthLeft: wins > 0 ? healthLeft / wins : 0 };
}

/** One table for each pair. Every line is an enemy of the same level as the heroes. */
export function report(fights: number): string {
  const share = (value: number) => `${Math.round(value * 100)}%`.padStart(6);
  const cells = ({ wins, rounds, healthLeft }: Result) =>
    `${share(wins)}  ${rounds.toFixed(1).padStart(6)}  ${wins > 0 ? share(healthLeft) : '     -'}`;
  const lines = [`${fights} fights for each number. Health is what is left after a win.`];

  for (const pair of Object.keys(PAIRS) as PairId[]) {
    const { human, animal } = PAIRS[pair];
    lines.push('', `${HERO_NAMES[human]} and ${HERO_NAMES[animal]}`);
    lines.push('               |        careless        |         smart');
    lines.push('level  enemy   |  wins  rounds  health  |  wins  rounds  health');
    for (const boss of [false, true]) {
      for (const level of LEVELS) {
        const setup = { human, animal, level, enemyLevel: level, boss };
        const name = (boss ? 'boss' : 'normal').padEnd(6);
        const results = [careless, smart].map((player) => cells(simulate(setup, player, fights)));
        lines.push(`${String(level).padStart(5)}  ${name}  |${results[0]}  |${results[1]}`);
      }
    }
  }
  return lines.join('\n');
}
