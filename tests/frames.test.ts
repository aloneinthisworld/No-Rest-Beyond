import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { START } from '../src/save/settings';
import { SPEED_BOX, WORLD_BACK_BOX } from '../src/ui/buttons';
import { drawFight, findSign } from '../src/ui/fight';
import { newShow } from '../src/ui/show';

function wordsOf(boss: boolean, merging: number): string[] {
  const words: string[] = [];
  const get = (_: object, name: string) => (said: unknown) => (name === 'fillText' ? words.push(String(said)) : name === 'measureText' ? { width: 10 } : 0);
  const pen = new Proxy({}, { get, set: () => true }) as unknown as CanvasRenderingContext2D;
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 4, enemyLevel: 4, boss });
  drawFight(pen, fight, [], null, newShow(merging), START);
  return words;
}

it('every fighter has a name, a level and health on the screen', () => {
  const words = wordsOf(false, 0);
  for (const name of ['Viktor', 'Rose']) expect(words.filter((word) => word === name)).toHaveLength(1);
  expect(words.filter((word) => word === '4')).toHaveLength(3);
});

it('each hero has an own bar of energy, and against a boss the two become one of 200', () => {
  const energy = (words: string[], max: number) => words.filter((word) => word.endsWith(`/ ${max}`));
  expect(energy(wordsOf(false, 0), 100).length).toBeGreaterThanOrEqual(2);
  expect(energy(wordsOf(true, 0), 200)).toHaveLength(1);
  // While they slide together, each still shows its own half.
  expect(energy(wordsOf(true, 1000), 200)).toHaveLength(0);
});

it('a sign can be touched under the bars of its fighter, and not under the corner button', () => {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
  fight.enemy.open = true;
  const found = [];
  for (let x = 0; x < 960; x += 6) for (let y = 0; y < 200; y += 6) if (findSign({ x, y }, fight)) found.push({ x, y });
  expect(found.length).toBeGreaterThan(0);
  for (const { x } of found) expect(x).toBeLessThan(Math.min(SPEED_BOX.x, WORLD_BACK_BOX.x));
});
