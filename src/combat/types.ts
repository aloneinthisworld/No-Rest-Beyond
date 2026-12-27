import type { HeroId, Stats } from '../data/balance';
import type { BigAttack, EnemyId } from '../data/enemies';
import type { Bag, ItemId } from '../data/items';
import type { SkillId } from '../data/skills';

/** The two heroes of a pair. */
export type Side = 'human' | 'animal';
export type Actor = Side | 'enemy';

export interface Hero {
  id: HeroId;
  level: number;
  stats: Stats;
  health: number;
  maxHealth: number;
  /** Each hero pays from this. When the bars are merged, both heroes hold the whole sum. */
  energy: number;
}

/** Nothing means that the enemy loses its turn. */
export type Plan = { type: 'hit' | 'bigAttack'; target: Side } | { type: 'nothing' };

export interface Enemy {
  /** Null for an enemy without a name, made from the formulas. */
  id: EnemyId | null;
  name: string;
  level: number;
  boss: boolean;
  health: number;
  maxHealth: number;
  damage: number;
  bigAttack: BigAttack | null;
  /** It snorts before a big attack. */
  snorts: boolean;
  /** An Open enemy takes double damage from the next Break. */
  open: boolean;
  /** The next hit of the enemy is multiplied by this, and then it is 1 again. */
  nextHitTimes: number;
  /** What the enemy does next. A surprise: at most a snort hints at a big attack. */
  plan: Plan;
}

export type Result = 'fighting' | 'won' | 'lost' | 'fled';

/** The hit that made a hero fall. After a lost fight the player sees it, and learns from it. */
export interface Fall {
  who: Side;
  round: number;
  amount: number;
  big: boolean;
  critical: boolean;
}

export interface FightState {
  result: Result;
  /** The round being played, starting at 1. */
  round: number;
  /** The hero who chooses now. The enemy acts by itself at the end of a round. */
  turn: Side;
  /** In a boss fight the two energy bars are added together, as if the pair were one being. */
  merged: boolean;
  /** One bag for the pair. */
  bag: Bag;
  human: Hero;
  animal: Hero;
  enemy: Enemy;
  /** In the order in which the heroes fell. */
  falls: Fall[];
}

export type Choice =
  | { type: 'attack' }
  | { type: 'skill'; skill: SkillId }
  | { type: 'item'; item: ItemId; target: Side }
  | { type: 'flee' };

/** What happened, in order. The screen plays these, and the fight never waits for it. */
export type FightEvent =
  | { type: 'damage'; from: Actor; to: Actor; amount: number; critical: boolean }
  | { type: 'heal'; to: Side; amount: number }
  /** A hero gets energy from a drink. When the bars are merged, both get it. */
  | { type: 'energy'; to: Side; amount: number }
  | { type: 'open' }
  | { type: 'stopped' }
  /** A big attack. Its damage event comes right after this one. */
  | { type: 'bigAttack' }
  /** A Break hit an Open enemy. Its damage event comes right after this one. */
  | { type: 'broken' }
  | { type: 'fallen'; who: Actor }
  /** After a win or an escape a fallen friend gets up again. */
  | { type: 'standsUp'; who: Side }
  | { type: 'won' }
  | { type: 'lost' }
  | { type: 'fled' };

/** Gives a number from 0 up to, but not including, 1. */
export type Random = () => number;

export interface StepResult {
  state: FightState;
  events: FightEvent[];
}
