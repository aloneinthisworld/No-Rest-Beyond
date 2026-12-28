import { expect, it } from 'vitest';
import { ZONES } from '../src/data/zones';
import { newGame, restAt } from '../src/game/game';
import { save } from '../src/save/saves';
import { backAtLamp, detailsOf } from '../src/scenes/tripped';

function memory() {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
}

it('goes back to the last lamp with everything that was saved', () => {
  const device = memory();
  const start = { ...newGame(ZONES), xp: 4000, copper: 77 };
  const game = { ...restAt(start, 520), place: { zone: 'zone01', screen: 'road' }, x: 1300 };
  save('auto', game, 1, device);
  expect(backAtLamp(device)).toMatchObject({ place: start.place, x: 520, xp: 4000, copper: 77 });
  expect(backAtLamp(memory())).toBeNull();
});

it('writes down what broke and where', () => {
  const words = detailsOf(new Error('no such boar'), newGame(ZONES), 'a phone');
  expect(words).toContain('No Rest Beyond: no such boar\nzone01/meadow, x 0, 0 XP, pair first\na phone\n');
  expect(detailsOf('only words', null, 'a phone')).toContain('only words\nno journey');
});
