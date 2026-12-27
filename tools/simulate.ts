import { createFight } from '../src/combat/fight';
import type { FightSetup } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { FightState } from '../src/combat/types';
import { BOSS_TEST } from '../src/data/balance';
import { ENEMIES } from '../src/data/enemies';
import { PAIRS } from '../src/data/pairs';
import type { PairId } from '../src/data/pairs';
import { HERO_NAMES } from '../src/data/texts';
import { careless, firstTry, stillLearning, smart } from './players';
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
/** The bosses that each pair meets alone. Later bosses are for all four heroes. */
const BOSS_LEVELS: Record<PairId, number[]> = { first: [9, 10, 12], second: [4, 5, 7] };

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

/** A boss as the player will meet it: two levels higher, with food in the bag. */
export function bossSetup(pair: PairId, level: number): FightSetup {
  const { levelsBelow, bag } = BOSS_TEST;
  return { ...PAIRS[pair], level: level - levelsBelow, enemyLevel: level, boss: true, bag };
}

const share = (value: number) => `${Math.round(value * 100)}%`.padStart(6);
const cells = ({ wins, rounds, healthLeft }: Result) =>
  ` ${share(wins)}  ${rounds.toFixed(1).padStart(6)}  ${wins > 0 ? share(healthLeft) : '     -'} `;

/** One table for ordinary enemies and one for bosses, for each pair. */
export function report(fights: number): string {
  const { levelsBelow, bag } = BOSS_TEST;
  const lines = [`${fights} fights for each number. Health is what is left after a win.`];
  const table = (title: string, players: [string, Player][], setups: FightSetup[]) => {
    lines.push('', title, `level  |${players.map(([name]) => ` ${name.padEnd(23)}`).join('|')}`);
    lines.push(`       |${players.map(() => '   wins  rounds  health ').join('|')}`);
    for (const setup of setups) {
      const results = players.map(([, player]) => cells(simulate(setup, player, fights)));
      lines.push(`${String(createFight(setup).enemy.level).padStart(5)}  |${results.join('|')}`);
    }
  };

  for (const pair of Object.keys(PAIRS) as PairId[]) {
    const names = `${HERO_NAMES[PAIRS[pair].human]} and ${HERO_NAMES[PAIRS[pair].animal]}`;
    table(
      `${names}, ordinary enemies of the same level, no food`,
      [['careless', careless], ['smart', smart]],
      LEVELS.map((level) => ({ ...PAIRS[pair], level, enemyLevel: level })),
    );
    table(
      `${names}, ${ENEMIES.thornBoar.name}, no food`,
      [['careless', careless], ['still learning', stillLearning], ['knows the answer', smart]],
      [{ ...PAIRS[pair], level: ENEMIES.thornBoar.level, enemy: 'thornBoar' }],
    );
    table(
      `${names}, bosses ${levelsBelow} levels higher, ${bag.honeyBread} honey bread and ${bag.mintTea} mint tea`,
      [['careless', careless], ['first try', firstTry], ['still learning', stillLearning], ['knows the answer', smart]],
      BOSS_LEVELS[pair].map((level) => bossSetup(pair, level)),
    );
  }
  return lines.join('\n');
}
