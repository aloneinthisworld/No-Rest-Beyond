import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { HeroId } from '../src/data/balance';
import { ZONES } from '../src/data/zones';
import { afterFight, fightWith, fullHealth, newGame } from '../src/game/game';
import type { Game } from '../src/game/game';
import { MAX_XP, levelOf, statGains, xpForLevel, xpToNext } from '../src/game/levels';

describe('XP and levels', () => {
  it('follow the plan: 900, 18000 and 399000', () => {
    expect(xpToNext(1)).toBe(900);
    expect(xpToNext(10)).toBe(18000);
    expect(xpForLevel(20)).toBe(399000);
  });

  it('a level begins exactly at its XP', () => {
    expect([0, 899, 900, 2899, 2900].map(levelOf)).toEqual([1, 1, 2, 2, 3]);
    expect([MAX_XP - 1, MAX_XP, MAX_XP * 9].map(levelOf)).toEqual([19, 20, 20]);
  });

  it('stats grow by 2 for the two best and 1 for the others', () => {
    for (const hero of ['viktor', 'rose', 'dexter', 'soraya'] as HeroId[]) {
      expect(Object.values(statGains(hero, 4, 5)).sort()).toEqual([1, 1, 2, 2]);
    }
    expect(statGains('rose', 1, 3)).toEqual({ str: 4, stm: 4, agi: 2, int: 2 });
  });
});

describe('XP from a fight', () => {
  const won = (game: Game) => {
    const fight = createFight(fightWith(game, 'thornBoar'));
    fight.human.health = 12;
    return afterFight(game, 'a', { ...fight, result: 'won', reward: { xp: 100, copper: 8, drop: true } });
  };

  it('a kill gives 100 times the level of the enemy', () => {
    expect(won(newGame(ZONES)).xp).toBe(100);
    expect(won(newGame(ZONES)).heroes.viktor.health).toBe(12);
  });

  it('a new level makes all four well again, also those who did not fight', () => {
    const after = won({ ...newGame(ZONES), xp: 850 });
    expect(levelOf(after.xp)).toBe(2);
    for (const hero of ['viktor', 'soraya'] as HeroId[]) expect(after.heroes[hero].health).toBe(fullHealth(after, hero));
    expect(after.heroes.viktor.health).toBeGreaterThan(fullHealth(newGame(ZONES), 'viktor'));
  });

  it('stops at level 20', () => {
    expect(won({ ...newGame(ZONES), xp: MAX_XP }).xp).toBe(MAX_XP);
  });
});
