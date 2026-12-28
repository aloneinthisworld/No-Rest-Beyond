import { expect, it } from 'vitest';
import { ZONES } from '../src/data/zones';
import { createLoadingScene } from '../src/scenes/loading';
import type { App, Scene } from '../src/scenes/scene';
import { createPictures } from '../src/ui/pictures';
import type { Picture } from '../src/ui/pictures';
import { artOf } from '../src/world/files';

const picture = { width: 1, height: 1 } as Picture;
const pen = () => new Proxy({}, { get: () => () => 0, set: () => true }) as unknown as CanvasRenderingContext2D;

function setUp() {
  const answers = new Map<string, (picture: Picture | null) => void>();
  const pictures = createPictures((name, done) => answers.set(name, done), () => {});
  const gone: Scene[] = [];
  const app = { pictures, go: (scene: Scene) => gone.push(scene) } as unknown as App;
  return { answers, pictures, gone, app };
}
const next = {} as Scene;

it('waits for every picture, and goes on when one of them fails', () => {
  const { answers, gone, app } = setUp();
  const scene = createLoadingScene(app, ['bg_a_a', 'enemy_b_idle'], () => next);
  scene.draw(pen(), 100);
  answers.get('bg_a_a')!(picture);
  scene.draw(pen(), 100);
  expect(gone).toEqual([]);
  answers.get('enemy_b_idle')!(null);
  scene.draw(pen(), 100);
  expect(gone).toEqual([next]);
});

it('does not wait for ever', () => {
  const { gone, app } = setUp();
  const scene = createLoadingScene(app, ['bg_a_a'], () => next);
  for (let i = 0; i < 205; i++) scene.draw(pen(), 100);
  expect(gone.length).toBeGreaterThan(0);
});

it('keeps the heroes and lets go of the places of another zone', () => {
  const { answers, pictures } = setUp();
  for (const name of ['hero_rose_usual', 'bg_old_a', 'bg_new_a']) {
    pictures(name);
    answers.get(name)!(picture);
  }
  pictures.keepPlaces(['bg_new_a']);
  expect(['hero_rose_usual', 'bg_old_a', 'bg_new_a'].map(pictures.isSettled)).toEqual([true, false, true]);
  // It is loaded again when somebody comes back.
  answers.delete('bg_old_a');
  pictures('bg_old_a');
  expect(answers.has('bg_old_a')).toBe(true);
});

it('knows every painting of a zone, only for the pair that walks there', () => {
  const [first, second] = ZONES.map(artOf);
  expect(first).toEqual(expect.arrayContaining(['bg_zone01_a', 'enemy_thornboar_idle', 'hero_rose_wounded', 'object_lamp_idle']));
  expect(first.some((name) => name.includes('soraya'))).toBe(false);
  expect(second).toContain('hero_soraya_usual');
  expect(new Set(first).size).toBe(first.length);
});
