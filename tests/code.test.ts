import { expect, it } from 'vitest';
import { ZONES } from '../src/data/zones';
import { newGame } from '../src/game/game';
import { fromCode, toCode } from '../src/save/code';

const game = { ...newGame(ZONES), xp: 1234, copper: 77, flags: ['traveler-met'] };

it('a code gives the same journey back, also with line breaks from a messenger', () => {
  const code = toCode(game, 5);
  expect(code).toMatch(/^NRB-[A-Za-z0-9_-]+$/);
  expect(fromCode(code, ZONES)).toEqual(game);
  expect(fromCode(`  ${code.match(/.{1,60}/g)!.join('\n')} \n`, ZONES)).toEqual(game);
});

it('a wrong code is refused', () => {
  const code = toCode(game, 5);
  const changed = code.slice(0, 80) + (code[80] === 'A' ? 'B' : 'A') + code.slice(81);
  for (const wrong of ['', 'hello', 'NRB-', 'NRB-%%%', code.slice(0, -8), code.slice(4), changed]) {
    expect(fromCode(wrong, ZONES), wrong.slice(0, 12)).toBeNull();
  }
});
