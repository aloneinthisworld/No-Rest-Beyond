import type { HeroId, Stats } from './balance';

export type SkillId = 'slow' | 'boneBreaker' | 'stop' | 'fold' | 'dive' | 'collapse' | 'happyDance';

interface SkillBase {
  name: string;
  /** One short sentence for the list in the fight. */
  effect: string;
  hero: HeroId;
  energy: number;
  /** The button in the fight that holds this skill. */
  button: 'skill' | 'spell';
}

/** Makes the enemy Open and weakens its next hit. */
export interface OpenSkill extends SkillBase {
  kind: 'open';
  /** The next enemy hit is multiplied by this. */
  nextHitTimes: number;
}

/** The enemy loses its turn, also a big attack, and becomes Open. */
export interface StopSkill extends SkillBase {
  kind: 'stop';
}

/** A Break: big damage, doubled when the enemy is Open. */
export interface BreakSkill extends SkillBase {
  kind: 'break';
  stat: keyof Stats;
}

/** Heals both heroes. It cannot wake a fallen friend. */
export interface HealSkill extends SkillBase {
  kind: 'heal';
  stat: keyof Stats;
}

export type Skill = OpenSkill | StopSkill | BreakSkill | HealSkill;

// Each pair has an opener, a stop and a Break with the same rules. Only names and stats differ.
const OPENER = {
  effect: 'Opens the enemy and halves its next hit.',
  energy: 30,
  button: 'spell',
  kind: 'open',
  nextHitTimes: 0.5,
} as const;
const STOPPER = {
  effect: 'Opens the enemy and takes away its turn.',
  energy: 60,
  button: 'spell',
  kind: 'stop',
} as const;
const BREAKER = {
  effect: 'Big damage. Double if the enemy is Open.',
  energy: 45,
  button: 'skill',
  kind: 'break',
} as const;

export const SKILLS: Record<SkillId, Skill> = {
  slow: { ...OPENER, name: 'Slow', hero: 'viktor' },
  stop: { ...STOPPER, name: 'Stop', hero: 'viktor' },
  boneBreaker: { ...BREAKER, name: 'Bone Breaker', hero: 'rose', stat: 'str' },
  happyDance: {
    name: 'Happy Dance',
    effect: 'Heals both friends.',
    hero: 'rose',
    energy: 40,
    button: 'spell',
    kind: 'heal',
    stat: 'int',
  },
  fold: { ...OPENER, name: 'Fold', hero: 'soraya' },
  collapse: { ...STOPPER, name: 'Collapse', hero: 'soraya' },
  dive: { ...BREAKER, name: 'Dive', hero: 'dexter', stat: 'agi' },
};
