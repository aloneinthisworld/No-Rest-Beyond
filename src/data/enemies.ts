import type { FindId } from './collections';
import { BOSS, enemyDamage, enemyHealth } from './balance';
import { FIGHT_TEXTS } from './texts';
import type { Trick } from './tricks';

export type EnemyId = 'thornBoar';

/** A much harder hit. It comes in every n-th round, or by chance from the second round on. */
export interface BigAttack {
  when: { every: number } | { chance: number };
  /** How many times harder than a normal hit. */
  times: number;
}

export interface EnemyData {
  name: string;
  level: number;
  health: number;
  damage: number;
  bigAttack: BigAttack | null;
  /** True when it snorts before a big attack: the only hint, and it has no words. */
  snorts: boolean;
  /** What the pair gets for winning. */
  xp: number;
  copper: number;
  tricks?: Trick[];
  boss?: boolean;
  /** What it leaves behind, for the collection. */
  drop?: FindId;
}

/** Change a number here and the enemy changes in the fight, on the screen and in the simulator. */
export const ENEMIES: Record<EnemyId, EnemyData> = {
  thornBoar: {
    name: 'Thorn Boar',
    level: 1,
    // More than the formula gives, because two energy bars make the heroes stronger.
    health: 120,
    damage: 8,
    bigAttack: { when: { chance: 0.4 }, times: 2.4 },
    snorts: true,
    xp: 100,
    copper: 8,
    drop: 'boarRib',
  },
};

export type PlainEnemy = Omit<EnemyData, 'xp' | 'copper'> & { xp?: undefined; copper?: undefined };

/** An enemy without a name, made from the formulas. For tests and for the simulator. */
export function plainEnemy(level: number, boss: boolean): PlainEnemy {
  return {
    name: boss ? FIGHT_TEXTS.boss : FIGHT_TEXTS.enemy,
    level,
    health: Math.round(enemyHealth(level) * (boss ? BOSS.healthTimes : 1)),
    damage: enemyDamage(level) * (boss ? BOSS.damageTimes : 1),
    bigAttack: boss ? { when: { every: BOSS.bigAttackEvery }, times: BOSS.bigAttackTimes } : null,
    snorts: false,
  };
}
