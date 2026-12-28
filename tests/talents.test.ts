import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { MAX_LEVEL } from '../src/data/balance';
import type { HeroId } from '../src/data/balance';
import { SKILLS, SKILL_IDS, treeOf } from '../src/data/skills';
import type { Rank, SkillId } from '../src/data/skills';
import { FIRST_SKILLS } from '../src/data/talents';
import { ZONES } from '../src/data/zones';
import { ableOf, fightWith, newGame } from '../src/game/game';
import { xpForLevel } from '../src/game/levels';
import { forget, learn, lockedFor, pointsLeft, spentIn, whyNotLearn } from '../src/game/talents';
import { skillWords } from '../src/ui/skill-words';

const at = (level: number) => ({ ...newGame(ZONES), xp: xpForLevel(level) });
const learnAll = (game: ReturnType<typeof at>, ...ids: SkillId[]) => ids.reduce(learn, game);
const HEROES: HeroId[] = ['viktor', 'rose', 'soraya', 'dexter'];

describe('the trees', () => {
  it('every hero has five skills, and each pair has an opener and a Break from the start', () => {
    for (const hero of HEROES) expect(treeOf(hero)).toHaveLength(5);
    for (const [human, animal] of [['viktor', 'rose'], ['soraya', 'dexter']] as HeroId[][]) {
      const kinds = [...treeOf(human), ...treeOf(animal)].filter((id) => FIRST_SKILLS[id]).map((id) => SKILLS[id].kind);
      expect(kinds).toEqual(expect.arrayContaining(['open', 'break']));
      expect(FIRST_SKILLS[treeOf(human)[0]]).toBe(1);
      expect(FIRST_SKILLS[treeOf(animal)[0]]).toBe(1);
    }
  });

  it('one point for each level and each pair', () => {
    expect([1, 7, MAX_LEVEL].map((level) => pointsLeft(at(level), 'first'))).toEqual([1, 7, 20]);
    const game = learnAll(at(5), 'bite', 'timeCut');
    expect([pointsLeft(game, 'first'), pointsLeft(game, 'second')]).toEqual([3, 5]);
  });

  it('skills open after 0, 2, 4, 7 and 10 points in the same tree', () => {
    const game = at(MAX_LEVEL);
    expect(treeOf('rose').map((id) => lockedFor(game, id))).toEqual([0, 2, 4, 7, 0]);
    expect(treeOf('viktor').map((id) => lockedFor(game, id))).toEqual([0, 0, 4, 7, 10]);
    const two = learnAll(game, 'bite', 'bite');
    expect(spentIn(two, 'rose')).toBe(2);
    expect(lockedFor(two, 'shake')).toBe(0);
    expect(lockedFor(two, 'tinker')).toBe(4);
  });

  it('refuses without points, above rank three and while it is locked', () => {
    expect(whyNotLearn(at(1), 'bite')).toBeNull();
    expect(whyNotLearn(learn(at(1), 'bite'), 'timeCut')).not.toBeNull();
    expect(whyNotLearn(learnAll(at(9), 'bite', 'bite'), 'bite')).not.toBeNull();
    expect(() => learn(at(9), 'bark')).toThrow();
  });

  it('twenty points can be spent, and each one changes what the player reads', () => {
    let game = at(MAX_LEVEL);
    const pair = [...treeOf('viktor'), ...treeOf('rose')];
    for (let n = 0; n < 20; n++) {
      const id = pair.find((skill) => whyNotLearn(game, skill) === null)!;
      const before = game.skills[id];
      const next = learn(game, id);
      const able = ableOf(game, SKILLS[id].hero);
      if (before) expect(skillWords(id, next.skills[id]!, able)).not.toBe(skillWords(id, before, able));
      game = next;
    }
    expect(pointsLeft(game, 'first')).toBe(0);
  });

  it('taking back costs nothing, and only one pair forgets', () => {
    const game = learnAll(at(6), 'bite', 'bite', 'shake', 'scratch');
    const back = forget(game, 'first');
    expect([pointsLeft(back, 'first'), pointsLeft(back, 'second')]).toEqual([6, 5]);
    expect(back.skills).toEqual({ ...FIRST_SKILLS, scratch: 2 });
  });

  it('the fight uses what was learned', () => {
    const fight = createFight(fightWith(learn(at(3), 'bite'), 'thornBoar'));
    expect(fight.animal.skills).toEqual({ bite: 2, boneBreaker: 1 });
    expect(fight.human.skills).toEqual({ timeCut: 1, slow: 1 });
  });
});

it('the words fit beside the button, and every next rank says something new', () => {
  for (const id of SKILL_IDS) {
    const words = ([1, 2, 3] as Rank[]).map((rank) => skillWords(id, rank, ableOf(at(MAX_LEVEL), SKILLS[id].hero)));
    expect(new Set(words).size, id).toBe(3);
    for (const line of words) expect(line.length, line).toBeLessThanOrEqual(56);
  }
});
