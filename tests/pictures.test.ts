import { expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { HERO_SIZES } from '../src/data/sizes';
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
  drawFight(ctx, fight, [], null, newShow(), { shake: true, fast: false }, pictures);
  return log;
}

const picture = { image: 'the picture', white: 'all white', width: 300, height: 400 } as unknown as Picture;

it('Rose stands in the fight with her feet on the ground line', () => {
  const log = drawn((name) => (name === 'hero_rose_usual' ? picture : null));
  const images = log.filter(([call]) => call === 'drawImage');
  expect(log).toContainEqual(['translate', 330, 384]);
  expect(images).toEqual([['drawImage', 'the picture', -97, -162, 194, 162]]);
});

it('Rose reaches the belt of Viktor, and Dexter is a little smaller', () => {
  const { viktor, rose, soraya, dexter } = HERO_SIZES;
  expect(rose.height / viktor.height).toBeCloseTo(0.65, 2);
  expect(dexter.height / soraya.height).toBeGreaterThan(0.5);
  expect(dexter.height).toBeLessThan(rose.height);
});

it('the humans are less wide than their animals, and nobody touches another', () => {
  const { viktor, rose, soraya, dexter } = HERO_SIZES;
  for (const [human, animal] of [[viktor, rose], [soraya, dexter]]) {
    expect(human.width / animal.width).toBeGreaterThan(0.7);
    expect(human.width / animal.width).toBeLessThan(1);
    expect(130 + human.width / 2).toBeLessThan(330 - animal.width / 2);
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
