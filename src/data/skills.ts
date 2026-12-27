import type { HeroId, Stats } from './balance';

export type SkillId = 'slow' | 'boneBreaker' | 'stop';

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

export type Skill = OpenSkill | StopSkill | BreakSkill;

export const SKILLS: Record<SkillId, Skill> = {
  slow: {
    name: 'Slow',
    effect: 'Opens the enemy and halves its next hit.',
    hero: 'viktor',
    energy: 30,
    button: 'spell',
    kind: 'open',
    nextHitTimes: 0.5,
  },
  stop: {
    name: 'Stop',
    effect: 'Opens the enemy and takes away its turn.',
    hero: 'viktor',
    energy: 60,
    button: 'spell',
    kind: 'stop',
  },
  boneBreaker: {
    name: 'Bone Breaker',
    effect: 'Big damage. Double if the enemy is Open.',
    hero: 'rose',
    energy: 45,
    button: 'skill',
    kind: 'break',
    stat: 'str',
  },
};
