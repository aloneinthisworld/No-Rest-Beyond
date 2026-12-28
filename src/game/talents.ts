import type { HeroId } from '../data/balance';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { MAX_RANK, SKILLS, treeOf } from '../data/skills';
import type { Learned, Rank, SkillId } from '../data/skills';
import { FIRST_SKILLS, OPENS_AFTER, POINTS_PER_LEVEL } from '../data/talents';
import { TALENT_TEXTS } from '../data/texts';
import type { Game } from './game';
import { levelOf } from './levels';

/** The points in the tree of this hero. The skills from the beginning cost nothing. */
export function spentIn({ skills }: Pick<Game, 'skills'>, hero: HeroId): number {
  return treeOf(hero).reduce((sum, id) => sum + (skills[id] ?? 0) - (FIRST_SKILLS[id] ?? 0), 0);
}

export function pointsLeft(game: Game, pair: PairId): number {
  const { human, animal } = PAIRS[pair];
  return levelOf(game.xp) * POINTS_PER_LEVEL - spentIn(game, human) - spentIn(game, animal);
}

/** How many more points this skill needs in its tree, or 0 when it is open. */
export function lockedFor(game: Game, id: SkillId): number {
  const { hero } = SKILLS[id];
  if (game.skills[id]) return 0;
  return Math.max(0, OPENS_AFTER[treeOf(hero).indexOf(id)] - spentIn(game, hero));
}

/** Why no point can go into this skill now, or null. */
export function whyNotLearn(game: Game, id: SkillId): string | null {
  if (game.skills[id] === MAX_RANK) return TALENT_TEXTS.full;
  const locked = lockedFor(game, id);
  if (locked > 0) return TALENT_TEXTS.locked(locked);
  return pointsLeft(game, pairOf(id)) > 0 ? null : TALENT_TEXTS.noPoints;
}

export function learn(game: Game, id: SkillId): Game {
  const refusal = whyNotLearn(game, id);
  if (refusal) throw new Error(`${id}: ${refusal}`);
  return { ...game, skills: { ...game.skills, [id]: ((game.skills[id] ?? 0) + 1) as Rank } };
}

/** Gives back every point of one pair. */
export function forget(game: Game, pair: PairId): Game {
  const own = [PAIRS[pair].human, PAIRS[pair].animal].flatMap(treeOf);
  const skills: Learned = { ...game.skills };
  for (const id of own) {
    delete skills[id];
    if (FIRST_SKILLS[id]) skills[id] = FIRST_SKILLS[id];
  }
  return { ...game, skills };
}

function pairOf(id: SkillId): PairId {
  return PAIRS.first.human === SKILLS[id].hero || PAIRS.first.animal === SKILLS[id].hero ? 'first' : 'second';
}
