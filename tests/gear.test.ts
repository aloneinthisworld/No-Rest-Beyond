import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import { FULL_SET } from '../src/data/collections';
import { GEAR, GEAR_IDS } from '../src/data/gear';
import type { GearId } from '../src/data/gear';
import { MOST_OF_ONE } from '../src/data/items';
import { SHOPS } from '../src/data/shops';
import { ZONES } from '../src/data/zones';
import { eat, whyNotEat } from '../src/game/eat';
import { afterFight, fightWith, fullHealth, newGame } from '../src/game/game';
import type { Game } from '../src/game/game';
import { canWear, changesOf, powerOf, takeOff, wear } from '../src/game/gear';
import { isGolden } from '../src/game/luck';
import { buy, countOf, gift, sell } from '../src/game/trade';
import { coinsOf, moneyWords } from '../src/ui/money';

const start = (changes: Partial<Game> = {}): Game => ({ ...newGame(ZONES), ...changes });
const owns = (...ids: GearId[]) => start({ gear: Object.fromEntries(ids.map((id) => [id, 1])) });

describe('money', () => {
  it('12345 copper is 1 gold 23 silver 45 copper', () => {
    expect(moneyWords(12345)).toBe('1 gold 23 silver 45 copper');
  });
  it('shows only the coins that are there', () => {
    expect(coinsOf(200)).toEqual([['silver', 2]]);
    expect(coinsOf(10005)).toEqual([['gold', 1], ['copper', 5]]);
    expect(moneyWords(0)).toBe('0 copper');
  });
});

describe('wearing', () => {
  it('taking off and putting on gives the same numbers again', () => {
    const bare = owns('wovenVest', 'ropeCollar', 'warmPebble', 'trimmedClaws');
    const dressed = (['wovenVest', 'ropeCollar', 'warmPebble', 'trimmedClaws'] as GearId[]).reduce((g, id) => wear(g, 'rose', id), bare);
    expect(powerOf(dressed, 'rose')).toEqual({ stats: { str: 13, stm: 11, agi: 10, int: 10 }, weapon: 2, armor: 7 });
    expect(fullHealth(dressed, 'rose')).toBe(fullHealth(bare, 'rose') + 7 + 4);
    const again = wear(takeOff(dressed, 'rose', 'armor'), 'rose', 'wovenVest');
    expect(powerOf(again, 'rose')).toEqual(powerOf(dressed, 'rose'));
    expect(powerOf(takeOff(again, 'rose', 'collar'), 'rose').stats.agi).toBe(9);
  });

  it('the order never changes the result', () => {
    const ids: GearId[] = ['bronzeHook', 'mazeThreadCollar', 'bullHideCoat', 'woodenHorse'];
    const dress = (order: GearId[]) => powerOf(order.reduce((g, id) => wear(g, 'viktor', id), owns(...ids)), 'viktor');
    expect(dress([...ids].reverse())).toEqual(dress(ids));
  });

  it('a new piece sends the old one back to the bag', () => {
    const game = wear(wear(owns('huntersKnife', 'bronzeHook'), 'viktor', 'huntersKnife'), 'viktor', 'bronzeHook');
    expect(game.worn.viktor).toEqual({ weapon: 'bronzeHook' });
    expect(game.gear).toEqual({ huntersKnife: 1, bronzeHook: 0 });
    expect(changesOf(game, 'viktor', 'huntersKnife')).toEqual([['weapon', -2]]);
  });

  it('knives are for hands and claws are for paws', () => {
    expect([canWear('huntersKnife', 'soraya'), canWear('huntersKnife', 'dexter')]).toEqual([true, false]);
    expect([canWear('trimmedClaws', 'viktor'), canWear('trimmedClaws', 'rose')]).toEqual([false, true]);
    expect(() => wear(owns('huntersKnife'), 'rose', 'huntersKnife')).toThrow();
  });

  it('nobody keeps more health than fits', () => {
    const vest = wear(owns('wovenVest'), 'rose', 'wovenVest');
    const full = { ...vest, heroes: { ...vest.heroes, rose: { health: fullHealth(vest, 'rose'), energy: 100 } } };
    expect(takeOff(full, 'rose', 'armor').heroes.rose.health).toBe(fullHealth(newGame(ZONES), 'rose'));
  });

  it('the fight uses it', () => {
    const middle = () => 0.5;
    const hitWith = (game: Game) => {
      const { events } = step(createFight(fightWith(game, 'thornBoar')), { type: 'attack' }, middle);
      return events[0].type === 'damage' && events[0].amount;
    };
    expect(hitWith(start())).toBe(11);
    expect(hitWith(wear(owns('huntersKnife'), 'viktor', 'huntersKnife'))).toBe(13);
    const vest = wear(owns('wovenVest'), 'viktor', 'wovenVest');
    expect(createFight(fightWith(vest, 'thornBoar')).human.maxHealth).toBe(fullHealth(vest, 'viktor'));
  });
});

describe('the shop', () => {
  it('takes the price, and pays a quarter back', () => {
    const rich = buy(start({ copper: 100 }), { gear: 'huntersKnife' });
    expect([rich.copper, countOf(rich, { gear: 'huntersKnife' })]).toEqual([40, 1]);
    const sold = sell(rich, { gear: 'huntersKnife' });
    expect([sold.copper, countOf(sold, { gear: 'huntersKnife' })]).toEqual([55, 0]);
    expect(() => sell(sold, { gear: 'huntersKnife' })).toThrow();
  });
  it('sells nothing on credit, and never a tenth piece of food', () => {
    expect(() => buy(start({ copper: 59 }), { gear: 'huntersKnife' })).toThrow();
    const full = start({ copper: 1000, bag: { meatyBone: MOST_OF_ONE } });
    expect(() => buy(full, { food: 'meatyBone' })).toThrow();
    expect(gift(full, { food: 'meatyBone' }, 3).bag.meatyBone).toBe(MOST_OF_ONE);
  });
  it('has the prices of the plan, and only things that exist', () => {
    for (const { slot, level, price } of Object.values(GEAR)) expect(price).toBe((slot === 'weapon' ? 60 : 40) * level);
    for (const { gear } of Object.values(SHOPS)) for (const id of gear) expect(GEAR_IDS).toContain(id);
  });
});

describe('eating outside a fight', () => {
  const hurt = () => start({ bag: { meatyBone: 2, villageStew: 1, clayWhistle: 1 }, heroes: { ...start().heroes, viktor: { health: 10, energy: 0 }, rose: { health: 10, energy: 100 } } });
  it('heals, and leaves the bag', () => {
    const after = eat(hurt(), 'meatyBone', 'rose');
    expect([after.heroes.rose.health, after.bag.meatyBone]).toEqual([46, 1]);
    const both = eat(hurt(), 'villageStew', 'viktor');
    expect([both.heroes.viktor.health, both.heroes.rose.health]).toEqual([35, 33]);
  });
  it('is refused when it would be wasted', () => {
    expect(whyNotEat(start({ bag: { meatyBone: 1 } }), 'meatyBone', 'rose')).not.toBeNull();
    expect(whyNotEat(hurt(), 'clayWhistle', 'rose')).not.toBeNull();
    expect(whyNotEat(hurt(), 'honeyBread', 'rose')).not.toBeNull();
  });
});

describe('bones and fish', () => {
  const win = (game: Game, drop: boolean) => {
    const fight = createFight(fightWith(game, 'thornBoar'));
    return afterFight(game, 'a', { ...fight, result: 'won', reward: { xp: 0, copper: 8, drop } });
  };
  it('are counted, also in the counter that never goes down', () => {
    const after = win(win(win(start({ xp: 0 }), true), false), true);
    expect(after).toMatchObject({ finds: { boarRib: 2 }, bonesEver: 2, copper: 24 });
  });
  it('five of a kind give one point to everyone, once', () => {
    const stm = (boarRib: number) => powerOf(start({ finds: { boarRib } }), 'dexter').stats.stm;
    expect([0, FULL_SET - 1, FULL_SET, 40].map(stm)).toEqual([9, 9, 10, 10]);
  });
});

it('about one enemy in twelve is golden, and it stays golden until the enemies come back', () => {
  let golden = 0;
  for (let seed = 0; seed < 6000; seed++) if (isGolden(seed, 'zone01/road/1')) golden += 1;
  expect(golden / 6000).toBeGreaterThan(0.07);
  expect(golden / 6000).toBeLessThan(0.097);
  expect(isGolden(5, 'a')).toBe(isGolden(5, 'a'));
});
