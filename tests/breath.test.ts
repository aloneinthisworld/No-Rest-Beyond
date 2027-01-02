import { START } from '../src/save/settings';
import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { HeroId } from '../src/data/balance';
import { BREATH, BREATHS } from '../src/data/breath';
import { breathAt } from '../src/ui/breath';
import { drawFight } from '../src/ui/fight';
import type { Picture } from '../src/ui/pictures';
import { newShow } from '../src/ui/show';

const HEROES = Object.keys(BREATHS) as HeroId[];
const times = Array.from({ length: 400 }, (_, i) => i * 50);

describe('breathing', () => {
  it('stretches by at most two percent, never shrinks, and is slow and smooth', () => {
    expect(BREATH.stretch).toBeLessThanOrEqual(0.02);
    for (const id of HEROES) {
      const heights = times.map((time) => breathAt(id, time).stretch);
      expect(Math.min(...heights)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...heights)).toBeLessThanOrEqual(1.02);
      expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.015);
      heights.slice(1).forEach((h, i) => expect(Math.abs(h - heights[i])).toBeLessThan(0.002));
    }
  });

  it('every hero has an own speed', () => {
    expect(new Set(HEROES.map((id) => BREATHS[id].seconds)).size).toBe(HEROES.length);
  });
});

describe('in the fight', () => {
  const picture = { image: 'the picture', white: 'white', width: 300, height: 400 } as unknown as Picture;
  /** The feet and the shape of every picture that is drawn. */
  function drawn(time: number, roseHealth = 91) {
    const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemy: 'thornBoar' });
    fight.animal.health = roseHealth;
    const log: Record<string, unknown[][]> = {};
    const pen = new Proxy({} as Record<string, unknown>, {
      get: (_, name) => (...values: unknown[]) => (log[String(name)] ??= []).push(values),
      set: () => true,
    });
    drawFight(pen as unknown as CanvasRenderingContext2D, fight, [], null, newShow(), START, (name) =>
      name === 'hero_rose_usual' ? picture : null, time);
    return log;
  }

  /** The round faces show only a part of a picture. */
  const isWhole = (values: unknown[]) => values.length === 5;

  it('the feet never move, and the rest does', () => {
    const [a, b] = [drawn(0), drawn(900)];
    // The shake of the screen, the ring of light under Viktor, whose turn it is, and where Rose's feet stand.
    expect(a.translate).toEqual([[0, 0], [130, 384], [330, 384]]);
    expect(b.translate).toEqual(a.translate);
    expect(a.drawImage.filter(isWhole)).toEqual([['the picture', -60.75, -162, 121.5, 162]]);
    expect(b.transform).not.toEqual(a.transform);
  });

  it('a fallen hero lies still', () => {
    expect(drawn(0, 0).transform).toEqual(drawn(900, 0).transform);
  });
});
