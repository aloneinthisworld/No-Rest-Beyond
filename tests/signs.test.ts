import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { ITEM_IDS } from '../src/data/items';
import { PAIRS } from '../src/data/pairs';
import { split } from '../src/ui/describe';
import { MENU_SIZE, menuEntries, pageOf } from '../src/ui/menu';
import { signAt, signBox, signWords, signsOf } from '../src/ui/signs';
import type { SignId } from '../src/ui/signs';

const fight = () => createFight({ ...PAIRS.first, level: 1, enemyLevel: 1, bag: Object.fromEntries(ITEM_IDS.map((id) => [id, 1])) });

it('shows six states with what is left of them, and nothing when all is well', () => {
  const state = fight();
  expect([signsOf(state, 'human'), signsOf(state, 'enemy')]).toEqual([[], []]);
  Object.assign(state.human, { shield: 18, stone: 2, poison: { amount: 4, rounds: 3 }, bleed: { amount: 4, rounds: 1 } });
  Object.assign(state.enemy, { open: true, nextHitTimes: 0.5, bleed: { amount: 4, rounds: 2 } });
  expect(signsOf(state, 'human').map(({ id, count }) => [id, count])).toEqual([['shield', 18], ['stone', 2], ['poison', 3], ['bleed', 1]]);
  expect(signsOf(state, 'enemy').map(({ id }) => id)).toEqual(['open', 'slowed', 'bleed']);
  state.human.health = 0;
  expect(signsOf(state, 'human')).toEqual([]);
});

it('a tap on a sign says one sentence', () => {
  const bar = { x: 100, y: 100, width: 130, height: 20 };
  const signs = [{ id: 'open' as SignId, count: null }, { id: 'bleed' as SignId, count: 1 }];
  const { x, y } = signBox(bar, 1);
  expect(signWords(signAt({ x: x + 5, y: y + 5 }, bar, signs)!)).toBe('Bleed: loses health for 1 more round.');
  expect(signAt({ x: 400, y: 120 }, bar, signs)).toBeNull();
});

it('a long list of food has pages, and every food is on one of them', () => {
  const all = menuEntries(fight(), 'item');
  expect(all).toHaveLength(8);
  const pages = [0, 1, 2].map((page) => pageOf(all, page));
  expect(pages.every((page) => page.length <= MENU_SIZE)).toBe(true);
  expect(pages[0].at(-1)!.choice).toBeNull();
  expect(pages[2]).toEqual(pages[0]);
  const names = new Set([...pages[0], ...pages[1]].filter((e) => e.choice).map((e) => e.name));
  expect(names.size).toBe(8);
  expect(pageOf(all.slice(0, 5), 0)).toHaveLength(5);
});

it('long lines are split between sentences, and nothing is lost', () => {
  const line = 'The Golden Thorn Boar bleeds for 5. Critical! The Golden Thorn Boar hits Viktor for 12. The shield stops 9.';
  const parts = split(line);
  expect(parts.join(' ')).toBe(line);
  expect(parts.length).toBe(2);
  for (const part of parts) expect(part.length).toBeLessThanOrEqual(62);
});
