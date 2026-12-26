import { ENERGY, STAND_IN } from '../data/balance';
import type { FightState, Hero, HeroId } from './types';

export interface FightSetup {
  human: HeroId;
  animal: HeroId;
  level: number;
  enemyLevel: number;
}

function createHero(id: HeroId): Hero {
  return { id, health: STAND_IN.heroHealth, maxHealth: STAND_IN.heroHealth };
}

export function createFight(setup: FightSetup): FightState {
  return {
    round: 1,
    turn: 'human',
    energy: ENERGY.max,
    human: createHero(setup.human),
    animal: createHero(setup.animal),
    enemy: {
      health: STAND_IN.enemyHealth,
      maxHealth: STAND_IN.enemyHealth,
      open: false,
      plan: { type: 'hit', target: 'human' },
    },
  };
}
