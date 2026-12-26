import type { HeroId, Stats } from '../data/balance';
import type { SkillId } from '../data/skills';

/** The two heroes of a pair. */
export type Side = 'human' | 'animal';
export type Actor = Side | 'enemy';


export interface Hero {
  id: HeroId;
  stats: Stats;
  health: number;
  maxHealth: number;
}

export interface Enemy {
  level: number;
  health: number;
  maxHealth: number;
  /** An Open enemy takes double damage from the next Break. */
  open: boolean;
  /** The next hit of the enemy is multiplied by this, and then it is 1 again. */
  nextHitTimes: number;
  /** What the enemy does next. The screen shows it, so it must always be true. */
  plan: { type: 'hit'; target: Side };
}

export interface FightState {
  /** The round being played, starting at 1. */
  round: number;
  /** The hero who chooses now. The enemy acts by itself at the end of a round. */
  turn: Side;
  /** One energy bar for the pair. */
  energy: number;
  human: Hero;
  animal: Hero;
  enemy: Enemy;
}

export type Choice = { type: 'attack' } | { type: 'skill'; skill: SkillId };

/** What happened, in order. The screen plays these, and the fight never waits for it. */
export type FightEvent =
  | { type: 'damage'; from: Actor; to: Actor; amount: number; critical: boolean }
  | { type: 'heal'; to: Side; amount: number }
  | { type: 'open' }
  /** A Break hit an Open enemy. Its damage event comes right after this one. */
  | { type: 'broken' }
  | { type: 'fallen'; who: Actor };

/** Gives a number from 0 up to, but not including, 1. */
export type Random = () => number;

export interface StepResult {
  state: FightState;
  events: FightEvent[];
}
