import { BOSS, ENERGY, enemyHealth, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import type { FightState, Hero } from './types';

export interface FightSetup {
  human: HeroId;
  animal: HeroId;
  level: number;
  enemyLevel: number;
  boss?: boolean;
}

function createHero(id: HeroId, level: number): Hero {
  const stats = statsAtLevel(id, level);
  const health = heroHealth(stats.stm, level);
  return { id, stats, health, maxHealth: health };
}

export function createFight(setup: FightSetup): FightState {
  const boss = setup.boss ?? false;
  const health = Math.round(enemyHealth(setup.enemyLevel) * (boss ? BOSS.healthTimes : 1));
  return {
    result: 'fighting',
    round: 1,
    turn: 'human',
    energy: ENERGY.max,
    human: createHero(setup.human, setup.level),
    animal: createHero(setup.animal, setup.level),
    enemy: {
      level: setup.enemyLevel,
      boss,
      health,
      maxHealth: health,
      open: false,
      nextHitTimes: 1,
      plan: { type: 'hit', target: 'human' },
    },
  };
}
