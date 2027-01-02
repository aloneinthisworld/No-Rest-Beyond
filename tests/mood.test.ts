import { START } from '../src/save/settings';
import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { FEEL } from '../src/data/feel';
import { drawFight } from '../src/ui/fight';
import { USUAL, isChanging, nextMood } from '../src/ui/mood';
import type { Mood } from '../src/ui/mood';
import type { Picture } from '../src/ui/pictures';
import { newShow } from '../src/ui/show';

const after = (...healths: number[]) =>
  healths.reduce<Mood>((mood, health) => nextMood(mood, { health, maxHealth: 100 }, 16), USUAL);

describe('the mood of a hero', () => {
  it('becomes wounded below 35% health', () => {
    expect(after(100, 35).wounded).toBe(false);
    expect(after(100, 34).wounded).toBe(true);
  });

  it('comes back only above 50%, so the picture does not jump to and fro', () => {
    expect(after(34, 40).wounded).toBe(true);
    expect(after(34, 50).wounded).toBe(true);
    expect(after(34, 51).wounded).toBe(false);
    expect(after(34, 51, 40).wounded).toBe(false);
  });

  it('does not change when a hero falls', () => {
    expect(after(60, 0)).toEqual(USUAL);
    expect(after(20, 0).wounded).toBe(true);
  });

  it('flashes white for 100 ms at each change, and not at the start', () => {
    expect(isChanging(USUAL)).toBe(false);
    const changed = after(20);
    expect(isChanging(changed)).toBe(true);
    expect(isChanging(nextMood(changed, { health: 20, maxHealth: 100 }, 99))).toBe(true);
    expect(isChanging(nextMood(changed, { health: 20, maxHealth: 100 }, FEEL.moodFlash))).toBe(false);
    expect(isChanging(after(20, 80))).toBe(true);
  });
});

describe('the picture in the fight', () => {
  const picture = (name: string) => ({ image: name, white: `${name} white`, width: 505, height: 400 }) as unknown as Picture;

  /** The picture of Dexter that the screen draws. */
  function shown(mood: Mood, has: string[]): unknown {
    const images: unknown[] = [];
    const pen = new Proxy({} as Record<string, unknown>, {
      // A part of a picture is the round face above the fight.
      get: (_, name) => (image: unknown, ...place: unknown[]) => name === 'drawImage' && place.length === 4 && images.push(image),
      set: () => true,
    });
    drawFight(
      pen as unknown as CanvasRenderingContext2D,
      createFight({ human: 'soraya', animal: 'dexter', level: 1, enemyLevel: 1 }),
      [],
      null,
      newShow(),
      START,
      (name) => (has.includes(name) ? picture(name) : null),
      0,
      mood,
    );
    expect(images).toHaveLength(1);
    return images[0];
  }
  const both = ['hero_dexter_usual', 'hero_dexter_wounded'];
  const wounded: Mood = { wounded: true, age: 1000 };

  it('follows the mood, and is white while it changes', () => {
    expect(shown(USUAL, both)).toBe('hero_dexter_usual');
    expect(shown({ wounded: true, age: 0 }, both)).toBe('hero_dexter_wounded white');
    expect(shown(wounded, both)).toBe('hero_dexter_wounded');
    expect(shown({ wounded: false, age: 0 }, both)).toBe('hero_dexter_usual white');
  });

  it('stays usual, without a flash, when the wounded painting is missing', () => {
    expect(shown(wounded, both.slice(0, 1))).toBe('hero_dexter_usual');
    expect(shown({ wounded: true, age: 0 }, both.slice(0, 1))).toBe('hero_dexter_usual');
    expect(shown({ wounded: false, age: 0 }, both.slice(0, 1))).toBe('hero_dexter_usual');
  });
});
