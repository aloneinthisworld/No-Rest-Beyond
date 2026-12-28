import { BREEZE, SHIELD, breakDamage, healAmount, skillDamage } from '../data/balance';
import type { BreakSkill, BreezeSkill, DamageSkill, HealSkill, Rank, ShieldSkill, SkillId } from '../data/skills';
import { SKILLS } from '../data/skills';
import type { Hero } from './types';

// What a skill does in the hands of this hero, before variation and rounding.
// The fight and the talent screen both ask here, so that the screen never promises something else.

export type Able = Pick<Hero, 'stats' | 'level' | 'weapon'>;

export function costOf(id: SkillId, rank: Rank): number {
  return SKILLS[id].energy[rank - 1];
}

/** One hit of the skill. */
export function hitOf(skill: DamageSkill, rank: Rank, { stats, weapon }: Able): number {
  return skillDamage(stats[skill.stat], weapon) * skill.share * skill.power[rank - 1];
}

/** What the enemy loses in each round, and for how long. */
export function bleedOf(skill: DamageSkill, rank: Rank, { stats, weapon }: Able): { amount: number; rounds: number } | null {
  if (!skill.bleed) return null;
  const amount = Math.round(skillDamage(stats[skill.stat], weapon) * skill.bleed.share[rank - 1]);
  return { amount, rounds: skill.bleed.rounds[rank - 1] };
}

export function breakOf(skill: BreakSkill, rank: Rank, { stats, weapon }: Able): number {
  return breakDamage(stats[skill.stat], weapon) * skill.power[rank - 1];
}

export function healOf(skill: HealSkill, rank: Rank, { stats, level }: Able): number {
  return healAmount(stats[skill.stat], level) * skill.power[rank - 1];
}

/** What each hero gets back at the end of each round. */
export function breezeOf(skill: BreezeSkill, rank: Rank, { stats, level }: Able): number {
  return Math.round((BREEZE.base + BREEZE.perLevel * level + stats[skill.stat] * BREEZE.perStat) * skill.power[rank - 1]);
}

export function shieldOf(skill: ShieldSkill, rank: Rank, { level }: Able): number {
  return Math.round((SHIELD.base + SHIELD.perLevel * level) * skill.power[rank - 1]);
}
