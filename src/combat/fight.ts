import { ENERGY, GOLDEN, heroHealth, statsAtLevel } from '../data/balance';
import type { HeroId, Stats } from '../data/balance';
import { ENEMIES, plainEnemy } from '../data/enemies';
import type { EnemyData, EnemyId, PlainEnemy } from '../data/enemies';
import type { Bag } from '../data/items';
import { SKILL_IDS, SKILLS, TEST_SKILLS } from '../data/skills';
import type { Learned } from '../data/skills';
import { FIGHT_TEXTS } from '../data/texts';
import type { Trick, TrickOf } from '../data/tricks';
import type { FightState, Hero, Side } from './types';

/** An enemy from the enemy file, or one without a name of this level. */
export type EnemyChoice = { enemy: EnemyId } | { enemyLevel: number; boss?: boolean };

/** How a hero comes into the fight. Stats, weapon and armor are without gear when they are left out. */
export interface Start {
  health: number;
  energy: number;
  stats?: Stats;
  weapon?: number;
  armor?: number;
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
  golden?: boolean;
} & EnemyChoice;

/** The trick of this kind, or undefined. */
export function trickOf<T extends Trick['type']>(tricks: Trick[], type: T): TrickOf<T> | undefined {
  return tricks.find((trick) => trick.type === type) as TrickOf<T> | undefined;
}

function createHero(id: HeroId, { level, skills = TEST_SKILLS }: FightSetup, start?: Start): Hero {
  const stats = { ...(start?.stats ?? statsAtLevel(id, level)) };
  const health = heroHealth(stats.stm, level, start?.armor);
  const own = SKILL_IDS.filter((skill) => SKILLS[skill].hero === id && skills[skill]);
  return {
    id,
    level,
    stats,
    health: Math.min(health, start?.health ?? health),
    maxHealth: health,
    energy: start?.energy ?? ENERGY.max,
    weapon: start?.weapon ?? 0,
    skills: Object.fromEntries(own.map((skill) => [skill, skills[skill]])),
    shield: 0,
    hides: 0,
    nextCritical: 0,
    poison: { amount: 0, rounds: 0 },
    bleed: { amount: 0, rounds: 0 },
    stone: 0,
    named: 0,
  };
}

export function createFight(setup: FightSetup): FightState {
  const human = createHero(setup.human, setup, setup.start?.human);
  const animal = createHero(setup.animal, setup, setup.start?.animal);
  const id = 'enemy' in setup ? setup.enemy : null;
  const data: EnemyData | PlainEnemy = 'enemy' in setup ? ENEMIES[setup.enemy] : plainEnemy(setup.enemyLevel, setup.boss ?? false);
  const boss = data.boss ?? ('enemyLevel' in setup && (setup.boss ?? false));
  const { level, bigAttack, snorts, tricks = [] } = data;
  const golden = setup.golden ?? false;
  const health = data.health * (golden ? GOLDEN.healthTimes : 1);
  const damage = data.damage * (golden ? GOLDEN.damageTimes : 1);
  const times = golden ? GOLDEN.rewardTimes : 1;
  if (boss) human.energy = animal.energy = human.energy + animal.energy;
  return {
    result: 'fighting',
    round: 1,
    turn: 'human',
    merged: boss,
    bag: { ...setup.bag },
    human,
    animal,
    enemy: {
      id,
      name: golden ? FIGHT_TEXTS.golden(data.name) : data.name,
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
      tricks,
      dodges: trickOf(tricks, 'dodge')?.hits ?? 0,
      golden,
      worth: data.xp !== undefined ? { xp: data.xp * times, copper: data.copper * times } : null,
      plan: { type: 'hit', target: 'human' },
    },
    again: false,
    echo: false,
    breeze: { amount: 0, rounds: 0 },
    stolen: [],
    reward: null,
    falls: [],
  };
}
