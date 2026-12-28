import { describe, expect, it, vi } from 'vitest';
import { ZONES } from '../src/data/zones';
import { newGame } from '../src/game/game';
import { decode, encode, load, save } from '../src/save/saves';
import type { Device } from '../src/save/saves';

function memory(): Device & { all: Map<string, string> } {
  const all = new Map<string, string>();
  return { all, getItem: (key) => all.get(key) ?? null, setItem: (key, value) => void all.set(key, value) };
}
const game = (xp: number) => ({ ...newGame(ZONES), xp, x: 700, place: { zone: 'zone01', screen: 'road' } });

describe('saving', () => {
  it('gives back exactly what was saved, in four separate places', () => {
    const device = memory();
    expect(load('auto', ZONES, device)).toBeNull();
    save('auto', game(100), 5, device);
    save('2', game(300), 6, device);
    expect(load('auto', ZONES, device)).toEqual({ game: game(100), at: 5, older: false });
    expect(load('2', ZONES, device)!.game.xp).toBe(300);
    expect(load('1', ZONES, device)).toBeNull();
  });

  it('uses the save before, when the newest one is damaged', () => {
    const device = memory();
    save('auto', game(100), 1, device);
    save('auto', game(200), 2, device);
    const key = 'no-rest-beyond-save-auto';
    for (const broken of [device.all.get(key)!.slice(0, 80), device.all.get(key)!.replace('200', '900'), '', 'abc', 'null']) {
      device.all.set(key, broken);
      expect(load('auto', ZONES, device)).toEqual({ game: game(100), at: 1, older: true });
    }
    // The damaged one does not push out the good one.
    save('auto', game(400), 4, device);
    device.all.set(key, 'broken');
    expect(load('auto', ZONES, device)!.game.xp).toBe(100);
  });

  it('never breaks when the device refuses', () => {
    const refuses = () => {
      throw new Error('no');
    };
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(save('auto', game(1), 1, { getItem: refuses, setItem: refuses })).toBe(false);
    expect(load('auto', ZONES, { getItem: refuses, setItem: refuses })).toBeNull();
  });

  it('loads an old version by bringing it up to date, step by step', () => {
    const { xp: _, ...old } = game(0);
    const words = encode({ ...old, points: 7 } as never, 9, 1);
    const upgrades = {
      1: (g: Record<string, unknown>) => ({ ...g, score: (g.points as number) * 10 }),
      2: ({ score, ...g }: Record<string, unknown>) => ({ ...g, xp: (score as number) * 10 }),
    };
    expect(decode(words, ZONES, upgrades, 3)!.game.xp).toBe(700);
  });

  it('does not touch a save from a newer game', () => {
    expect(decode(encode(game(1), 1, 99), ZONES)).toBeNull();
  });

  it('gives a new part of the game its start value', () => {
    const { bag: _, ...old } = game(50);
    expect(decode(encode(old as never, 1), ZONES)!.game).toEqual(game(50));
  });

  it('puts the pair at the beginning when their place is gone', () => {
    const lost = { ...game(50), place: { zone: 'zone01', screen: 'gone' }, lamp: { place: { zone: 'moon', screen: 'a' }, x: 5 } };
    const start = newGame(ZONES);
    expect(decode(encode(lost, 1), ZONES)!.game).toMatchObject({ xp: 50, place: start.place, x: 0, lamp: start.lamp });
  });
});

/** Saves of real players. When the game changes, these must still load. Only add to this list. */
describe('every old save still loads', () => {
  it.each([
    ['the first save format', '{"version":1,"at":1,"game":{"pair":"first","xp":950,"bag":{"honeyBread":1,"mintTea":0},"heroes":{"viktor":{"health":40,"energy":100},"rose":{"health":50,"energy":100},"soraya":{"health":60,"energy":100},"dexter":{"health":70,"energy":100}},"place":{"zone":"zone01","screen":"road"},"x":640,"beaten":["zone01/road/0"],"lamp":{"place":{"zone":"zone01","screen":"meadow"},"x":510}}}'],
  ])('%s', async (_, content) => {
    const { checksum } = await import('../src/save/saves');
    const { game: loaded } = decode(`${checksum(content)}:${content}`, ZONES)!;
    expect(loaded).toMatchObject({ xp: 950, x: 640, beaten: ['zone01/road/0'], bag: { honeyBread: 1 } });
    expect(loaded.heroes.viktor.health).toBe(40);
  });
});

it('a save with things and quests that no longer exist still opens, without them', () => {
  const game = newGame(ZONES);
  const old = {
    ...game,
    copper: 55,
    bag: { ...game.bag, moonCake: 2 },
    gear: { oldHat: 1, ropeCollar: 1 },
    worn: { rose: { collar: 'ropeCollar', charm: 'oldStone' } },
    finds: { dragonTooth: 1 },
    story: ['oldLetter'],
    quests: { oldQuest: { step: 1, count: 0, done: false }, testBoars: { step: 9, count: 0, done: false } },
  } as unknown as typeof game;
  const now = decode(encode(old, 1), ZONES)!.game;
  expect(now).toMatchObject({ copper: 55, bag: game.bag, gear: { ropeCollar: 1 }, worn: { rose: { collar: 'ropeCollar' } }, finds: {}, story: [] });
  expect(now.worn.rose).toEqual({ collar: 'ropeCollar' });
  expect(now.quests).toEqual({ testBoars: { step: 3, count: 0, done: false } });
});
