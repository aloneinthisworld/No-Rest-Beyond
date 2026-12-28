import { describe, expect, it } from 'vitest';
import { WALK } from '../src/data/walk';
import { ZONES } from '../src/data/zones';
import type { Screen, Zone } from '../src/data/zones';
import { drawWorld } from '../src/ui/world';
import { standingEnemies } from '../src/world/meet';
import { createWorld, walk } from '../src/world/walk';
import { checkZones, exitTaken, firstPlace, screenAt } from '../src/world/zones';

const screen = (id: string, more: Partial<Screen> = {}): Screen => ({
  id,
  background: 'bg_test_a',
  width: 1200,
  enemies: [],
  people: [],
  objects: [],
  exits: {},
  music: 'music_test_01',
  ...more,
});
const zone = (...screens: Screen[]): Zone[] => [{ id: 'test', name: 'Test', party: 'first', screens }];
/** Two screens that lead to each other. */
const pairOfScreens = () =>
  zone(screen('a', { exits: { right: { screen: 'b' } } }), screen('b', { exits: { left: { screen: 'a' } } }));

describe('the check of the zones', () => {
  it('finds nothing wrong with the real ones', () => {
    expect(checkZones(ZONES)).toEqual([]);
    expect(checkZones(pairOfScreens())).toEqual([]);
  });

  it('accepts a third screen that is only written into the list', () => {
    const [first] = structuredClone(ZONES);
    first.screens.at(-1)!.exits.right = { screen: 'third' };
    first.screens.push(screen('third', { exits: { left: { screen: first.screens.at(-1)!.id } } }));
    expect(checkZones([first])).toEqual([]);
    expect(screenAt([first], { zone: first.id, screen: 'third' }).width).toBe(1200);
  });

  const wrong: [string, Zone[], string][] = [
    ['an exit to nowhere', zone(screen('a', { exits: { right: { screen: 'bb' } } })), 'Zone test, screen a: the right exit leads to screen bb of zone test, which does not exist.'],
    ['an exit to an unknown zone', zone(screen('a', { exits: { left: { zone: 'moon', screen: 'a' } } })), 'Zone test, screen a: the left exit leads to screen a of zone moon, which does not exist.'],
    ['an unknown enemy', zone(screen('a', { enemies: [{ id: 'thornBore' as 'thornBoar', x: 500 }] })), 'Zone test, screen a: there is no enemy called thornBore.'],
    ['somebody outside', zone(screen('a', { objects: [{ id: 'lamp', x: 1300 }] })), 'Zone test, screen a: lamp stands at 1300, but the screen goes from 0 to 1200.'],
    ['a place that is not a number', zone(screen('a', { people: [{ id: 'elder', x: NaN }] })), 'Zone test, screen a: elder stands at NaN, but the screen goes from 0 to 1200.'],
    ['an enemy beside a lamp', zone(screen('a', { width: 2000, objects: [{ id: 'lamp', x: 900 }], enemies: [{ id: 'thornBoar', x: 1000 }] })), 'Zone test, screen a: thornBoar at 1000 stands too close to the lamp. It must be more than 175 away from 900.'],
    ['an enemy at the entrance', zone(screen('a', { enemies: [{ id: 'thornBoar', x: 400 }] })), 'Zone test, screen a: thornBoar at 400 stands too close to the left entrance. It must be more than 175 away from 285.'],
    ['a narrow screen', zone(screen('a', { width: 700 })), 'Zone test, screen a: the width is 700. It must be at least 960.'],
    ['a bad picture name', zone(screen('a', { background: 'Meadow.jpg' })), 'Zone test, screen a: the background Meadow.jpg must be called like bg_zone01_a.'],
    ['a bad music name', zone(screen('a', { music: 'song' })), 'Zone test, screen a: the music song must be called like music_zone01_01.'],
    ['a bad name of a person', zone(screen('a', { people: [{ id: 'Old Man', x: 500 }] })), 'Zone test, screen a: the name Old Man may only have small letters and digits.'],
    ['the same screen twice', zone(screen('a'), screen('a')), 'Zone test: there are two screens called a.'],
    ['a zone without screens', zone(), 'Zone test: there are no screens.'],
    ['the same zone twice', [...zone(screen('a')), ...zone(screen('a'))], 'There are two zones called test.'],
    ['no zones', [], 'There are no zones.'],
  ];
  it.each(wrong)('says clearly what is wrong: %s', (_, zones, message) => {
    expect(checkZones(zones)).toEqual([message]);
  });

  it('names a part that was forgotten', () => {
    const broken = screen('a') as Partial<Screen>;
    delete broken.enemies;
    delete broken.exits;
    expect(checkZones(zone(broken as Screen))).toEqual([
      'Zone test, screen a: enemies is missing.',
      'Zone test, screen a: exits is missing.',
    ]);
  });
});

describe('going from screen to screen', () => {
  const zones = pairOfScreens();
  const a = { zone: 'test', screen: 'a' };
  const b = { zone: 'test', screen: 'b' };
  const atRightEnd = () => {
    let world = createWorld(1200);
    for (let i = 0; i < 600; i++) world = walk(world, 1, 1000 / 60);
    return world;
  };

  it('begins on the first screen', () => {
    expect(firstPlace(ZONES)).toEqual({ zone: 'zone01', screen: 'meadow' });
  });

  it('happens at the end, only while walking that way, and only where there is an exit', () => {
    expect(exitTaken(zones, a, createWorld(1200), 1)).toBeNull();
    expect(exitTaken(zones, a, atRightEnd(), 0)).toBeNull();
    expect(exitTaken(zones, a, atRightEnd(), -1)).toBeNull();
    expect(exitTaken(zones, a, atRightEnd(), 1)).toEqual({ place: b, from: 'left' });
    expect(exitTaken(zones, b, atRightEnd(), 1)).toBeNull();
  });

  it('comes in at the other end, looking inwards, and does not fall back at once', () => {
    const world = createWorld(1200, 'right');
    expect(world.human.x).toBe(1200 - WALK.edge - WALK.behind);
    expect(world.animal.x).toBe(1200 - WALK.edge);
    expect(world.human.facing).toBe(-1);
    expect(world.camera).toBe(1200 - 960);
    expect(exitTaken(zones, a, walk(world, 1, 16), 1)).toBeNull();
  });
});

describe('the drawing of a screen', () => {
  function drawn(place: Screen, camera: number) {
    const asked: string[] = [];
    const log: [string, ...unknown[]][] = [];
    const pen = new Proxy({} as Record<string, unknown>, {
      get: (_, name) => (...values: unknown[]) => log.push([String(name), ...values]),
      set: () => true,
    });
    const picture = { image: 'picture', white: 'white', width: 2700, height: 1350 } as never;
    const pictures = (name: string) => (asked.push(name), name.startsWith('bg_') ? picture : null);
    const world = { ...createWorld(place.width), camera };
    const enemies = standingEnemies({ zone: 'test', screen: place.id }, place, { beaten: [], seed: 1 }, 0);
    drawWorld(pen as unknown as CanvasRenderingContext2D, world, { screen: place, enemies, dark: 0, closed: 0, action: null, busy: false }, 'first', pictures, 0);
    return { asked, log };
  }

  it('asks for the pictures that the list names', () => {
    const { asked } = drawn(
      screen('a', { enemies: [{ id: 'thornBoar', x: 500 }], people: [{ id: 'elder', x: 600 }], objects: [{ id: 'lamp', x: 700 }] }),
      0,
    );
    expect(asked).toEqual(expect.arrayContaining(['bg_test_a', 'enemy_thornboar_idle', 'person_elder_idle', 'object_lamp_idle']));
  });

  it('never stretches the background, and never shows its end', () => {
    for (const camera of [0, 100, 240]) {
      const [, , x, y, width, height] = drawn(screen('a'), camera).log.find(([call]) => call === 'drawImage')! as number[];
      expect(width / height).toBeCloseTo(2);
      expect(y).toBeLessThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(0);
      expect(x + width).toBeGreaterThanOrEqual(960);
    }
  });
});
