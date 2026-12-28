// Every number of the power system lives here. The names say what they do, so that a
// number can be changed without reading the fight code.

export type HeroId = 'viktor' | 'rose' | 'dexter' | 'soraya';

export interface Stats {
  str: number;
  stm: number;
  agi: number;
  int: number;
}

/** Stats at level 1. */
export const HERO_STATS: Record<HeroId, Stats> = {
  rose: { str: 12, stm: 10, agi: 9, int: 9 },
  viktor: { str: 9, stm: 12, agi: 9, int: 10 },
  dexter: { str: 9, stm: 9, agi: 12, int: 10 },
  soraya: { str: 9, stm: 9, agi: 10, int: 12 },
};

/** What each new level adds: 2 to the hero's two best stats and 1 to the others. */
export const STATS_PER_LEVEL: Record<HeroId, Stats> = {
  rose: { str: 2, stm: 2, agi: 1, int: 1 },
  viktor: { str: 1, stm: 2, agi: 1, int: 2 },
  dexter: { str: 1, stm: 1, agi: 2, int: 2 },
  soraya: { str: 1, stm: 1, agi: 2, int: 2 },
};

export const MAX_LEVEL = 20;

/** Each hero has their own bar: Attack fills the bar of the hero who attacks, and a round fills both.
 *  Against a boss the two bars are added together: one bar of 200, with the gains of both. */
export const ENERGY = { max: 100, attack: 15, round: 10, /** Outside fights, in one second. */ outside: 20 };

export const HEALTH = { base: 45, perStamina: 4, perLevel: 6 };
/** A fallen hero has this much health after a won fight or an escape. */
export const STAND_UP_HEALTH = 1;
export const ATTACK = { base: 4, perStat: 0.6 };
export const SKILL = { base: 6, perStat: 1 };
/** Healing for both heroes of a pair. */
export const HEAL = { base: 12, perLevel: 2, perStat: 1 };
/** Healing for both heroes at the end of each round, for some rounds. */
export const BREEZE = { base: 5, perLevel: 1, perStat: 1 / 3, rounds: 3 };
export const SHIELD = { base: 15, perLevel: 3 };
export const BREAK = { base: 8, perStat: 1.5, openTimes: 2 };

/** Damage goes up or down by at most this share. */
export const VARIATION = 0.15;
export const CRITICAL = { base: 0.03, perAgility: 0.004, times: 1.5 };

/**
 * One attack of an enemy takes away at most this share of a hero's full health.
 * Only a critical hit can break the limit, with this small chance.
 */
export const HIT_LIMIT = { share: 0.51, breakChance: 0.02 };

export const ENEMY = {
  healthBase: 55,
  healthPerLevel: 30,
  damageBase: 6,
  damagePerLevel: 2,
  /** Only for critical hits: the average AGI of the four heroes at the same level. */
  agilityBase: 10,
  agilityPerLevel: 1.5,
};

export const BOSS = { healthTimes: 3, damageTimes: 2.15, bigAttackEvery: 3, bigAttackTimes: 2.4 };

/**
 * How a boss is measured and tested: the heroes are lower than the boss and carry this food.
 * The food decides a lot. The boss numbers are not tuned yet, see the goals in CLAUDE.md.
 */
export const BOSS_TEST = { levelsBelow: 2, bag: { honeyBread: 4, mintTea: 3 } };

/** One in twelve ordinary enemies is golden. */
export const GOLDEN = { chance: 1 / 12, healthTimes: 2, damageTimes: 1.2, rewardTimes: 3 };

/** First guesses, tested in step 303. */
export const BOSS_FOR_FOUR = { bossHealthTimes: 2, actionsPerRound: 2 };
export const GROUP_MEMBER = { healthTimes: 0.6, damageTimes: 0.6 };

/** XP to the next level is perLevel x L x (levelPlus + L). */
export const XP = { perEnemyLevel: 100, perLevel: 100, levelPlus: 8 };
export const COPPER = { base: 5, perEnemyLevel: 3, variation: 0.2, bossTimes: 10 };
/** The chance that an ordinary enemy leaves its bone or fish. */
export const DROP_CHANCE = 0.5;

export function statsAtLevel(hero: HeroId, level: number): Stats {
  const base = HERO_STATS[hero];
  const gain = STATS_PER_LEVEL[hero];
  const levels = level - 1;
  return {
    str: base.str + gain.str * levels,
    stm: base.stm + gain.stm * levels,
    agi: base.agi + gain.agi * levels,
    int: base.int + gain.int * levels,
  };
}

export function bestStat(stats: Stats): number {
  return Math.max(stats.str, stats.stm, stats.agi, stats.int);
}

export function heroHealth(stamina: number, level: number, armor = 0): number {
  return HEALTH.base + HEALTH.perStamina * stamina + HEALTH.perLevel * level + armor;
}

// Damage before variation and critical hits. The fight rounds it once, at the very end.

export function attackDamage(stat: number, weapon = 0): number {
  return ATTACK.base + ATTACK.perStat * stat + weapon;
}

export function skillDamage(stat: number, weapon = 0): number {
  return SKILL.base + SKILL.perStat * stat + weapon;
}

export function breakDamage(stat: number, weapon = 0): number {
  return BREAK.base + BREAK.perStat * stat + weapon;
}

export function healAmount(stat: number, level: number): number {
  return HEAL.base + HEAL.perLevel * level + HEAL.perStat * stat;
}

/** The chance of a critical hit, from 0 to 1. */
export function criticalChance(agility: number): number {
  return CRITICAL.base + CRITICAL.perAgility * agility;
}

export function enemyHealth(level: number): number {
  return ENEMY.healthBase + ENEMY.healthPerLevel * level;
}

export function enemyDamage(level: number): number {
  return ENEMY.damageBase + ENEMY.damagePerLevel * level;
}

export function enemyAgility(level: number): number {
  return ENEMY.agilityBase + ENEMY.agilityPerLevel * (level - 1);
}
