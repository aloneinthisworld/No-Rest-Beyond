import { describe, expect, it } from 'vitest';
import { MAP, ROADS } from '../src/data/map';
import type { Party, Zone } from '../src/data/zones';
import { ZONES } from '../src/data/zones';
import { newGame, restAt } from '../src/game/game';
import { levelOf } from '../src/game/levels';
import { inParty, otherPair, partyAt } from '../src/game/party';
import { pointsLeft } from '../src/game/talents';
import { lampsIn, mayTravel, travelTo } from '../src/game/travel';
import { decode, encode } from '../src/save/saves';
import { pointBox } from '../src/ui/map';

const start = newGame(ZONES);
const second = { zone: 'zone02', screen: 'gate' };

describe('the map', () => {
  it('has a point for every zone, and the two journeys meet at the tenth', () => {
    expect(MAP).toHaveLength(13);
    for (const { id } of ZONES) expect(MAP.some(({ zone }) => zone === id)).toBe(true);
    expect(ROADS[0].at(-1)).toBe(9);
    expect(ROADS[1].at(-1)).toBe(9);
    expect(new Set(ROADS.flat()).size).toBe(13);
  });

  it('has points that a thumb can hit without hitting another one', () => {
    MAP.forEach((_, a) =>
      MAP.forEach((_, b) => {
        const [one, other] = [pointBox(a), pointBox(b)];
        const apart = Math.abs(one.x - other.x) >= one.width || Math.abs(one.y - other.y) >= one.height;
        expect(a === b || apart, `${a} and ${b}`).toBe(true);
      }),
    );
  });

  it('leads to every lamp that was used, and only there', () => {
    expect(lampsIn(start, 'zone01')).toEqual([]);
    const rested = restAt({ ...start, x: 520 }, 520);
    const again = restAt(rested, 540);
    expect(lampsIn(again, 'zone01')).toEqual([{ place: start.place, x: 520 }]);
    const away = { ...again, place: second, x: 900, beaten: ['somebody'] };
    expect(travelTo(away, lampsIn(away, 'zone01')[0])).toMatchObject({ place: start.place, x: 520, beaten: [] });
  });

  it('is closed in a story moment', () => {
    const zones: Zone[] = structuredClone(ZONES);
    expect(mayTravel(zones, start)).toBe(true);
    zones[0].screens[0].noTravel = true;
    expect(mayTravel(zones, start)).toBe(false);
  });

  it('forgets a lamp that is no longer in the world, and an old save has no lamps yet', () => {
    const lost = { ...start, lamps: [{ place: { zone: 'moon', screen: 'a' }, x: 1 }] };
    expect(decode(encode(lost, 1), ZONES)!.game.lamps).toEqual([]);
    const { lamps: _, ...old } = start;
    expect(decode(encode(old as typeof start, 1), ZONES)!.game.lamps).toEqual([]);
  });
});

describe('each pair in its time', () => {
  it('changes only the pair, never the level, the coins, the bag or the skills', () => {
    const rich = { ...start, xp: 5000, copper: 300, bag: { honeyBread: 4 } };
    const there = { ...rich, place: second };
    const now = inParty(there, partyAt(ZONES, there));
    expect(now).toEqual({ ...there, pair: 'second' });
    expect(levelOf(now.xp)).toBe(levelOf(rich.xp));
    expect(pointsLeft(now, 'second')).toBe(pointsLeft(now, 'first'));
  });

  it('lets the player choose where all four walk', () => {
    const all: Party = 'all';
    expect(inParty({ ...start, pair: 'second' }, all).pair).toBe('second');
    expect(otherPair(start).pair).toBe('second');
    expect(otherPair(otherPair(start))).toEqual(start);
  });
});
