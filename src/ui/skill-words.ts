import { bleedOf, breakOf, breezeOf, costOf, healOf, hitOf, shieldOf } from '../combat/power';
import type { Able } from '../combat/power';
import { BREEZE } from '../data/balance';
import { SKILLS } from '../data/skills';
import type { Rank, SkillId } from '../data/skills';
import { SKILL_WORDS as WORDS } from '../data/texts';

/** What this rank does in the hands of this hero, in real numbers. */
export function skillWords(id: SkillId, rank: Rank, hero: Able): string {
  return `${whatItDoes(id, rank, hero)} ${WORDS.cost(costOf(id, rank))}`;
}

function whatItDoes(id: SkillId, rank: Rank, hero: Able): string {
  const skill = SKILLS[id];
  const n = rank - 1;
  const share = (times: number) => Math.round(times * 100);
  switch (skill.kind) {
    case 'damage': {
      const amount = Math.round(hitOf(skill, rank, hero));
      const wound = bleedOf(skill, rank, hero);
      const hits = skill.hits > 1 ? WORDS.hits(skill.hits, amount) : WORDS.hit(amount);
      return wound ? `${hits} ${WORDS.bleed(wound.amount, wound.rounds)}` : hits;
    }
    case 'break':
      return WORDS.break(Math.round(breakOf(skill, rank, hero)));
    case 'open':
      return WORDS.open(share(skill.nextHitTimes[n]));
    case 'stop':
      return WORDS.stop;
    case 'taunt':
      return WORDS.taunt(share(skill.nextHitTimes[n]));
    case 'swap':
      return WORDS.swap(share(skill.nextHitTimes[n]));
    case 'heal':
      return WORDS.heal(Math.round(healOf(skill, rank, hero)));
    case 'breeze':
      return WORDS.breeze(breezeOf(skill, rank, hero), BREEZE.rounds);
    case 'shield':
      return WORDS.shield(shieldOf(skill, rank, hero));
    case 'again':
      return WORDS.again;
    case 'echo':
      return WORDS.echo;
    case 'hide':
      return WORDS.hide(skill.rounds[n], skill.critical[n]);
  }
}
