import { ENERGY, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import { ENEMIES, plainEnemy } from '../data/enemies';
import type { EnemyId } from '../data/enemies';
import { EMPTY_BAG } from '../data/items';
import type { Bag } from '../data/items';
import type { FightState, Hero } from './types';

/** An enemy from the enemy file, or one without a name of this level. */
export type EnemyChoice = { enemy: EnemyId } | { enemyLevel: number; boss?: boolean };

export type FightSetup = {
  human: HeroId;
  animal: HeroId;
  level: number;
  bag?: Bag;
} & EnemyChoice;

function createHero(id: HeroId, level: number): Hero {
  const stats = statsAtLevel(id, level);
  const health = heroHealth(stats.stm, level);
  return { id, stats, health, maxHealth: health };
}

export function createFight(setup: FightSetup): FightState {
  const id = 'enemy' in setup ? setup.enemy : null;
  const boss = 'enemyLevel' in setup && (setup.boss ?? false);
  const data = 'enemy' in setup ? ENEMIES[setup.enemy] : plainEnemy(setup.enemyLevel, boss);
  const { name, level, health, damage, bigAttack, snorts } = data;
  return {
    result: 'fighting',
    round: 1,
    turn: 'human',
    energy: ENERGY.max,
    bag: { ...(setup.bag ?? EMPTY_BAG) },
    human: createHero(setup.human, setup.level),
    animal: createHero(setup.animal, setup.level),
    enemy: {
      id,
      name,
      level,
      boss,
      health,
      maxHealth: health,
      damage,
      bigAttack,
      snorts,
      open: false,
      nextHitTimes: 1,
      plan: { type: 'hit', target: 'human' },
    },
  };
}
