import { expect, it } from 'vitest';
import { ZONES } from '../src/data/zones';
import { TALKS } from '../src/data/talks';
import { checkTalk, checkTalks, longWords, script } from '../tools/text';

it('has no mistakes in the real talks', () => {
  expect(checkTalks()).toEqual([]);
});

it('finds long lines, empty lines and unknown speakers', () => {
  const talk = [
    { who: 'viktor', says: 'a'.repeat(111) },
    { who: 'rose', says: ' ' },
    { who: 'nobody', says: 'Hello.' },
    { who: 'rose', says: 'Yes?', answers: [{ says: '', goes: 'end' }] },
  ];
  expect(checkTalk('test', talk)).toEqual([
    'test, line 1: it has 111 letters, and 110 are the most.',
    'test, line 2: it is empty.',
    'test, line 3: nobody is called nobody.',
    'test, line 4: it is empty.',
  ]);
  expect(checkTalk('test', [])).toEqual(['test: there are no lines.']);
});

it('names long words once', () => {
  const says = 'An extraordinary, extraordinary day.';
  expect(longWords({ test: [{ who: 'rose', says }] })).toEqual(['extraordinary']);
});

it('prints every talk exactly once', () => {
  const words = script(ZONES);
  for (const name of Object.keys(TALKS)) expect(words.split(`### ${name}\n`)).toHaveLength(2);
  expect(words).toContain('**Rose:** *Woof!* Hello! Hello! You smell like bread!');
});
