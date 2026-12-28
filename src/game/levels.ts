import { MAX_LEVEL, XP, statsAtLevel } from '../data/balance';
import type { HeroId, Stats } from '../data/balance';

/** The XP from this level to the next one. */
export function xpToNext(level: number): number {
  return XP.perLevel * level * (XP.levelPlus + level);
}

/** All the XP that it takes to come from level 1 to this level. */
export function xpForLevel(level: number): number {
  let sum = 0;
  for (let l = 1; l < level; l++) sum += xpToNext(l);
  return sum;
}

export const MAX_XP = xpForLevel(MAX_LEVEL);

export function levelOf(xp: number): number {
  let level = 1;
  while (level < MAX_LEVEL && xp >= xpForLevel(level + 1)) level++;
  return level;
}

/** What a hero wins between two levels. */
export function statGains(hero: HeroId, from: number, to: number): Stats {
  const [before, after] = [statsAtLevel(hero, from), statsAtLevel(hero, to)];
  return {
    str: after.str - before.str,
    stm: after.stm - before.stm,
    agi: after.agi - before.agi,
    int: after.int - before.int,
  };
}
