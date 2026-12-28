import { CRITICAL } from './balance';
import type { HeroId, Stats } from './balance';

export type SkillId =
  | 'bite' | 'shake' | 'bark' | 'happyDance' | 'boneBreaker'
  | 'timeCut' | 'slow' | 'tinker' | 'borrowedSecond' | 'stop'
  | 'scratch' | 'shadowStep' | 'gust' | 'coolBreeze' | 'dive'
  | 'rift' | 'fold' | 'swap' | 'window' | 'collapse';

export type Rank = 1 | 2 | 3;
export const MAX_RANK = 3;
/** One value for each rank. */
export type ByRank = readonly [number, number, number];
/** The skills a hero has learned. What is not in it is not learned. */
export type Learned = Partial<Record<SkillId, Rank>>;

interface SkillBase {
  name: string;
  /** One short sentence for the list in the fight. */
  effect: string;
  hero: HeroId;
  energy: ByRank;
  /** The button in the fight that holds this skill. */
  button: 'skill' | 'spell';
}

/** Hits once or more. It can leave a bleeding wound. */
export interface DamageSkill extends SkillBase {
  kind: 'damage';
  stat: keyof Stats;
  /** The share of a normal skill's damage that each hit does. */
  share: number;
  hits: number;
  power: ByRank;
  /** Bleed is a share of a whole normal skill, once a round. */
  bleed?: { share: ByRank; rounds: ByRank };
}

/** A Break: big damage, doubled when the enemy is Open. */
export interface BreakSkill extends SkillBase {
  kind: 'break';
  stat: keyof Stats;
  power: ByRank;
}

/** Makes the enemy Open and weakens its next hit to this share. */
export interface OpenSkill extends SkillBase {
  kind: 'open';
  nextHitTimes: ByRank;
}

/** The enemy loses its turn, also a big attack, and becomes Open. */
export interface StopSkill extends SkillBase {
  kind: 'stop';
}

/** The enemy must hit this hero next, and does only this share of its damage. */
export interface TauntSkill extends SkillBase {
  kind: 'taunt';
  nextHitTimes: ByRank;
}

/** The player chooses who takes the next hit, and that hero takes only this share of it. */
export interface SwapSkill extends SkillBase {
  kind: 'swap';
  nextHitTimes: ByRank;
}

/** Heals both heroes. It cannot wake a fallen friend. */
export interface HealSkill extends SkillBase {
  kind: 'heal';
  stat: keyof Stats;
  power: ByRank;
}

/** Heals both heroes at the end of each round, for some rounds. */
export interface BreezeSkill extends SkillBase {
  kind: 'breeze';
  stat: keyof Stats;
  power: ByRank;
}

/** A shield on one hero. It stops damage until it is used up. */
export interface ShieldSkill extends SkillBase {
  kind: 'shield';
  power: ByRank;
}

/** The animal acts twice this round. */
export interface AgainSkill extends SkillBase {
  kind: 'again';
}

/** The next hitting skill of the animal hits twice. */
export interface EchoSkill extends SkillBase {
  kind: 'echo';
}

/** The next hit on this hero misses, and the hero's own next hit is critical. */
export interface HideSkill extends SkillBase {
  kind: 'hide';
  rounds: ByRank;
  critical: ByRank;
}

export type Skill =
  | DamageSkill | BreakSkill | OpenSkill | StopSkill | TauntSkill | SwapSkill
  | HealSkill | BreezeSkill | ShieldSkill | AgainSkill | EchoSkill | HideSkill;

const always = (value: number): ByRank => [value, value, value];
/** 10% more with every rank. */
const STRONGER: ByRank = [1, 1.1, 1.2];
/** 15% more with every rank. */
const WARMER: ByRank = [1, 1.15, 1.3];

// Each pair has an opener, a stop and a Break with the same rules. Only names and stats differ.
const BASIC = { energy: always(20), kind: 'damage', share: 1, hits: 1, power: STRONGER } as const;
const OPENER = {
  effect: 'Opens the enemy and halves its next hit.',
  energy: always(30),
  button: 'spell',
  kind: 'open',
  nextHitTimes: [0.5, 0.45, 0.4],
} as const;
const STOPPER = {
  effect: 'Opens the enemy and takes away its turn.',
  energy: [60, 56, 52],
  button: 'spell',
  kind: 'stop',
} as const;
const BREAKER = {
  effect: 'Big damage. Double if the enemy is Open.',
  energy: always(45),
  button: 'skill',
  kind: 'break',
  power: STRONGER,
} as const;

/** The five skills of a hero stand in the order of their tree. */
export const SKILLS: Record<SkillId, Skill> = {
  bite: { ...BASIC, name: 'Bite', effect: 'A strong bite.', hero: 'rose', button: 'skill', stat: 'str' },
  shake: {
    name: 'Shake',
    effect: 'Hits, and the enemy bleeds for some rounds.',
    hero: 'rose',
    energy: always(30),
    button: 'skill',
    kind: 'damage',
    stat: 'str',
    share: 0.7,
    hits: 1,
    power: always(1),
    bleed: { share: [0.25, 0.25 * 1.15, 0.25 * 1.15], rounds: [3, 3, 4] },
  },
  bark: {
    name: 'Bark',
    effect: 'The enemy must hit Rose next, and much weaker.',
    hero: 'rose',
    energy: always(25),
    button: 'skill',
    kind: 'taunt',
    nextHitTimes: [0.45, 0.4, 0.35],
  },
  happyDance: {
    name: 'Happy Dance',
    effect: 'Heals both friends.',
    hero: 'rose',
    energy: always(40),
    button: 'spell',
    kind: 'heal',
    stat: 'int',
    power: WARMER,
  },
  boneBreaker: { ...BREAKER, name: 'Bone Breaker', hero: 'rose', stat: 'str' },

  timeCut: { ...BASIC, name: 'Time Cut', effect: 'A cut that comes a moment later.', hero: 'viktor', button: 'spell', stat: 'int' },
  slow: { ...OPENER, name: 'Slow', hero: 'viktor' },
  tinker: {
    name: 'Tinker',
    effect: 'A shield for one friend.',
    hero: 'viktor',
    energy: always(35),
    button: 'skill',
    kind: 'shield',
    power: [1, 1.2, 1.4],
  },
  borrowedSecond: {
    name: 'Borrowed Second',
    effect: 'Rose acts twice this round.',
    hero: 'viktor',
    energy: [40, 36, 32],
    button: 'spell',
    kind: 'again',
  },
  stop: { ...STOPPER, name: 'Stop', hero: 'viktor' },

  scratch: {
    ...BASIC,
    name: 'Scratch',
    effect: 'Two quick hits.',
    hero: 'dexter',
    button: 'skill',
    stat: 'agi',
    share: 0.55,
    hits: 2,
  },
  shadowStep: {
    name: 'Shadow Step',
    effect: 'The next hit misses him. His own is critical.',
    hero: 'dexter',
    energy: always(25),
    button: 'skill',
    kind: 'hide',
    rounds: [1, 2, 2],
    critical: [CRITICAL.times, CRITICAL.times, 1.7],
  },
  gust: {
    name: 'Gust',
    effect: 'Wind that hits every enemy.',
    hero: 'dexter',
    energy: always(35),
    button: 'spell',
    kind: 'damage',
    stat: 'int',
    share: 0.75,
    hits: 1,
    power: [1, 1.12, 1.24],
  },
  coolBreeze: {
    name: 'Cool Breeze',
    effect: 'Heals both friends for three rounds.',
    hero: 'dexter',
    energy: always(40),
    button: 'spell',
    kind: 'breeze',
    stat: 'int',
    power: WARMER,
  },
  dive: { ...BREAKER, name: 'Dive', hero: 'dexter', stat: 'agi' },

  rift: { ...BASIC, name: 'Rift', effect: 'Space tears for a moment.', hero: 'soraya', button: 'spell', stat: 'int' },
  fold: { ...OPENER, name: 'Fold', hero: 'soraya' },
  swap: {
    name: 'Swap',
    effect: 'You choose who takes the next hit.',
    hero: 'soraya',
    energy: always(25),
    button: 'spell',
    kind: 'swap',
    nextHitTimes: [1, 0.85, 0.7],
  },
  window: {
    name: 'Window',
    effect: "Dexter's next hitting skill hits twice.",
    hero: 'soraya',
    energy: [40, 36, 32],
    button: 'spell',
    kind: 'echo',
  },
  collapse: { ...STOPPER, name: 'Collapse', hero: 'soraya' },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/** The tree of a hero, in order. */
export function treeOf(hero: HeroId): SkillId[] {
  return SKILL_IDS.filter((id) => SKILLS[id].hero === hero);
}

/** These wait for the player to say for whom. */
export function needsTarget(id: SkillId): boolean {
  return SKILLS[id].kind === 'shield' || SKILLS[id].kind === 'swap';
}

/** In the test fights and in the simulator every hero knows these. The journey has its own list. */
export const TEST_SKILLS: Learned = {
  slow: 1, stop: 1, boneBreaker: 1, happyDance: 1, fold: 1, collapse: 1, dive: 1,
};
