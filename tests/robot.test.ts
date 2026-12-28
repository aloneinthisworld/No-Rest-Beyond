import { expect, it } from 'vitest';
import { ZONES } from '../src/data/zones';
import type { Zone } from '../src/data/zones';
import { missingFiles, playWorld } from '../tools/robot';

/** The publish stops when this fails. Missing pictures and sounds are only listed, by npm run robot. */
it('a robot can play the whole game to the end', () => {
  for (const seed of [1, 2, 3]) {
    const { problems, screens, quests } = playWorld(ZONES, seed);
    expect(problems).toEqual([]);
    expect(screens).toBe(ZONES.flatMap(({ screens }) => screens).length);
    expect(quests).toBeGreaterThan(0);
  }
});

const broken = (change: (zones: Zone[]) => void) => {
  const zones = structuredClone(ZONES);
  change(zones);
  return playWorld(zones).problems;
};

it('finds a screen that no road leads to', () => {
  expect(broken((zones) => delete zones[0].screens[1].exits.right)).toEqual(['No road leads to zone02/gate.']);
});

it('finds a way without a way back', () => {
  expect(broken((zones) => delete zones[1].screens[0].exits.left)).toContain('There is no way from zone02/gate to zone01/meadow.');
});

it('finds a quest that cannot be finished', () => {
  const problems = broken((zones) => zones.forEach(({ screens }) => screens.forEach((screen) => (screen.enemies = []))));
  expect(problems[0]).toMatch(/^The quest "A quiet road" stops at step 2/);
});

it('lists the pictures and sounds that do not exist yet', () => {
  const { art, sounds } = missingFiles(ZONES, new Set(['hero_rose_usual', 'music_zone01_01']));
  expect(art).toContain('bg_zone01_a');
  expect(art).not.toContain('hero_rose_usual');
  expect(sounds).toContain('fight_bite_01');
  expect(sounds.filter((name) => name.startsWith('music'))).toEqual(['music_boss_01', 'music_fight_01', 'music_title_01', 'music_zone02_01']);
});
