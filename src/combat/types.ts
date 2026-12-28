import type { HeroId, Stats } from '../data/balance';
import type { BigAttack, EnemyId } from '../data/enemies';
import type { Bag, ItemId } from '../data/items';
import type { Trick } from '../data/tricks';
import type { Learned, SkillId } from '../data/skills';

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
  /** Added to the damage of Attack and of every hitting skill. */
  weapon: number;
  skills: Learned;
  /** This much damage is stopped before it reaches the health. */
  shield: number;
  /** For this many enemy turns the next hit misses. */
  hides: number;
  /** The next hit is critical and this many times stronger. 0 means an ordinary hit. */
  nextCritical: number;
  /** They cost health at the end of each round. */
  poison: Wound;
  bleed: Wound;
  /** A hero of stone cannot act for this many rounds. */
  stone: number;
  /** The next skill costs this much more. */
  named: number;
}

/** Nothing means that the enemy loses its turn. */
export type Plan = { type: 'hit' | 'bigAttack'; target: Side; /** A second hit, on this hero. */ second?: Side } | { type: 'nothing' };

/** Something that costs health or a turn for some rounds. */
export interface Wound {
  amount: number;
  rounds: number;
}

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
  /** The enemy loses this much health when its turn begins, for so many rounds. */
  bleed: Wound;
  /** What it can do besides hitting, see data/tricks.ts. */
  tricks: Trick[];
  /** So many hits on it still miss. */
  dodges: number;
  /** Rare, stronger and richer. */
  golden: boolean;
  /** What a win brings before luck. Null in a test fight. */
  worth: { xp: number; copper: number } | null;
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
  /** It was not a hit, but an old wound. */
  wound?: 'poison' | 'bleed';
}

export interface Reward {
  xp: number;
  copper: number;
  /** The bone or fish of this enemy. */
  drop: boolean;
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
  /** The animal acts once more in this round. */
  again: boolean;
  /** The animal's next hitting skill hits twice. */
  echo: boolean;
  /** Both heroes get this much health at the end of a round, for so many rounds. */
  breeze: Wound;
  /** What the enemy took out of the bag. It comes back when the fight is over. */
  stolen: ItemId[];
  /** After a win: what the pair gets. */
  reward: Reward | null;
  /** In the order in which the heroes fell. */
  falls: Fall[];
}

export type Choice =
  | { type: 'attack' }
  /** The target is only for skills that need one. */
  | { type: 'skill'; skill: SkillId; target?: Side }
  | { type: 'item'; item: ItemId; target: Side }
  | { type: 'flee' };

/** What happened, in order. The screen plays these, and the fight never waits for it. */
export type FightEvent =
  | { type: 'damage'; from: Actor; to: Actor; amount: number; critical: boolean; /** What a shield stopped. */ stopped?: number }
  /** An old wound costs health. */
  | { type: 'bleed' | 'poison'; on: Actor; amount: number }
  | { type: 'poisoned'; who: Side }
  | { type: 'energyStolen'; from: Side; amount: number }
  | { type: 'itemStolen'; item: ItemId }
  | { type: 'named'; who: Side }
  | { type: 'cured'; who: Side }
  /** The hit went where nobody was. */
  | { type: 'dodged'; who: Actor }
  | { type: 'shield'; to: Side; amount: number }
  | { type: 'taunted'; to: Side }
  | { type: 'again' }
  | { type: 'echo' }
  | { type: 'hidden'; who: Side }
  | { type: 'breeze' }
  | { type: 'heal'; to: Actor; amount: number }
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
