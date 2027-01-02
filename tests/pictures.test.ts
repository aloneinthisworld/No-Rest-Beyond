import { START } from '../src/save/settings';
import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { HeroId } from '../src/data/balance';
import { HERO_HEIGHTS, heroSize, keepShape } from '../src/data/sizes';
import { drawFight } from '../src/ui/fight';
import { createPictures } from '../src/ui/pictures';
import type { Picture, Pictures } from '../src/ui/pictures';
import { newShow } from '../src/ui/show';

/** Everything the fight screen draws, in order. */
function drawn(pictures?: Pictures): [string, ...unknown[]][] {
  const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemy: 'thornBoar' });
  const log: [string, ...unknown[]][] = [];
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (_, name) => (...values: unknown[]) => log.push([String(name), ...values]),
    set: (_, name, value) => log.push([String(name), value]) > 0,
  });
  const ctx = pen as unknown as CanvasRenderingContext2D;
  drawFight(ctx, fight, [], null, newShow(), START, pictures);
  return log;
}

const picture = { image: 'the picture', white: 'all white', width: 300, height: 400 } as unknown as Picture;

it('Rose stands in the fight with her feet on the ground line', () => {
  const log = drawn((name) => (name === 'hero_rose_usual' ? picture : null));
  // The round face above the fight shows only a part of the picture.
  const images = log.filter(({ 0: call, length }) => call === 'drawImage' && length === 6);
  expect(log).toContainEqual(['translate', 330, 384]);
  expect(images).toEqual([['drawImage', 'the picture', -60.75, -162, 121.5, 162]]);
});

it('Rose reaches the belt of Viktor, and Dexter is a little smaller', () => {
  const { viktor, rose, soraya, dexter } = HERO_HEIGHTS;
  expect(rose / viktor).toBeCloseTo(0.65, 2);
  expect(dexter / soraya).toBeGreaterThan(0.5);
  expect(dexter).toBeLessThan(rose);
});

it('a taller picture becomes wider by the same share, so nobody is stretched', () => {
  const painting = { width: 221, height: 400 };
  expect(keepShape(400, painting)).toEqual(painting);
  expect(keepShape(200, painting)).toEqual({ width: 110.5, height: 200 });
  for (const hero of Object.keys(HERO_HEIGHTS) as HeroId[]) {
    const { width, height } = heroSize(hero, painting);
    expect(height).toBe(HERO_HEIGHTS[hero]);
    expect(width / height).toBeCloseTo(221 / 400, 10);
  }
});

it('nobody touches another', () => {
  for (const [human, animal] of [['viktor', 'rose'], ['soraya', 'dexter']] as HeroId[][]) {
    expect(130 + heroSize(human, null).width / 2).toBeLessThan(330 - heroSize(animal, null).width / 2);
  }
});

it('a missing picture becomes the rectangle, for every fighter', () => {
  const asked: string[] = [];
  const log = drawn((name) => (asked.push(name), null));
  expect(new Set(asked)).toEqual(new Set(['hero_viktor_usual', 'hero_rose_usual', 'hero_rose_wounded', 'enemy_thornboar_idle']));
  expect(log).toEqual(drawn());
  expect(log.some(([call]) => call === 'drawImage')).toBe(false);
});

it('asks for each picture once, and shows the rectangle until it is there', () => {
  const waiting: Record<string, (picture: Picture | null) => void> = {};
  let changes = 0;
  const pictures = createPictures(
    (name, done) => {
      expect(waiting[name]).toBeUndefined();
      waiting[name] = done;
    },
    () => (changes += 1),
  );
  expect(pictures('hero_rose_usual')).toBeNull();
  expect(pictures('hero_rose_usual')).toBeNull();
  waiting.hero_rose_usual(picture);
  expect(pictures('hero_rose_usual')).toBe(picture);
  expect(changes).toBe(1);

  pictures('hero_viktor_usual');
  waiting.hero_viktor_usual(null);
  expect(pictures('hero_viktor_usual')).toBeNull();
  expect(changes).toBe(1);
});
