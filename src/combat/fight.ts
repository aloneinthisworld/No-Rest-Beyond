import { ENERGY, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId } from '../data/balance';
import { ENEMIES, plainEnemy } from '../data/enemies';
import type { EnemyId } from '../data/enemies';
import { EMPTY_BAG } from '../data/items';
import type { Bag } from '../data/items';
import { SKILL_IDS, SKILLS, TEST_SKILLS } from '../data/skills';
import type { Learned } from '../data/skills';
import type { FightState, Hero, Side } from './types';

/** An enemy from the enemy file, or one without a name of this level. */
export type EnemyChoice = { enemy: EnemyId } | { enemyLevel: number; boss?: boolean };

interface Start {
  health: number;
  energy: number;
}

export type FightSetup = {
  human: HeroId;
  animal: HeroId;
  level: number;
  bag?: Bag;
  /** What the heroes have learned. Without it they know the test skills. */
  skills?: Learned;
  /** How the heroes come into the fight. Without it they are rested. */
  start?: Record<Side, Start>;
} & EnemyChoice;

function createHero(id: HeroId, { level, skills = TEST_SKILLS }: FightSetup, start?: Start): Hero {
  const stats = statsAtLevel(id, level);
  const health = heroHealth(stats.stm, level);
  const own = SKILL_IDS.filter((skill) => SKILLS[skill].hero === id && skills[skill]);
  return {
    id,
    level,
    stats,
    health: start?.health ?? health,
    maxHealth: health,
    energy: start?.energy ?? ENERGY.max,
    weapon: 0,
    skills: Object.fromEntries(own.map((skill) => [skill, skills[skill]])),
    shield: 0,
    hides: 0,
    nextCritical: 0,
  };
}

export function createFight(setup: FightSetup): FightState {
  const human = createHero(setup.human, setup, setup.start?.human);
  const animal = createHero(setup.animal, setup, setup.start?.animal);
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
      bleed: { amount: 0, rounds: 0 },
      plan: { type: 'hit', target: 'human' },
    },
    again: false,
    echo: false,
    breeze: { amount: 0, rounds: 0 },
    falls: [],
  };
}
