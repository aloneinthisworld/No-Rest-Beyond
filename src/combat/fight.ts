import { ENERGY, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import { ENEMIES, plainEnemy } from '../data/enemies';
import type { EnemyId } from '../data/enemies';
import { EMPTY_BAG } from '../data/items';
import type { Bag } from '../data/items';
import type { FightState, Hero, Side } from './types';

/** An enemy from the enemy file, or one without a name of this level. */
export type EnemyChoice = { enemy: EnemyId } | { enemyLevel: number; boss?: boolean };

export type FightSetup = {
  human: HeroId;
  animal: HeroId;
  level: number;
  bag?: Bag;
  /** How the heroes come into the fight. Without it they are rested. */
  start?: Record<Side, { health: number; energy: number }>;
} & EnemyChoice;

function createHero(id: HeroId, level: number, start?: { health: number; energy: number }): Hero {
  const stats = statsAtLevel(id, level);
  const health = heroHealth(stats.stm, level);
  return { id, level, stats, health: start?.health ?? health, maxHealth: health, energy: start?.energy ?? ENERGY.max };
}

export function createFight(setup: FightSetup): FightState {
  const human = createHero(setup.human, setup.level, setup.start?.human);
  const animal = createHero(setup.animal, setup.level, setup.start?.animal);
  const id = 'enemy' in setup ? setup.enemy : null;
  const boss = 'enemyLevel' in setup && (setup.boss ?? false);
  const data = 'enemy' in setup ? ENEMIES[setup.enemy] : plainEnemy(setup.enemyLevel, boss);
  const { name, level, health, damage, bigAttack, snorts } = data;
  if (boss) human.energy = animal.energy = human.energy + animal.energy;
  return {
    result: 'fighting',
    round: 1,
    turn: 'human',
    merged: boss,
    bag: { ...(setup.bag ?? EMPTY_BAG) },
    human,
    animal,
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
    falls: [],
  };
}
