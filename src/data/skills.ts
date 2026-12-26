import type { HeroId, Stats } from './balance';

export type SkillId = 'slow' | 'boneBreaker' | 'stop';

interface SkillBase {
  name: string;
  hero: HeroId;
  energy: number;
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
  slow: { name: 'Slow', hero: 'viktor', energy: 30, kind: 'open', nextHitTimes: 0.5 },
  stop: { name: 'Stop', hero: 'viktor', energy: 60, kind: 'stop' },
  boneBreaker: { name: 'Bone Breaker', hero: 'rose', energy: 45, kind: 'break', stat: 'str' },
};
