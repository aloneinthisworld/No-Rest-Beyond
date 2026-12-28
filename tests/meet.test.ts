import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { FightState } from '../src/combat/types';
import { MEET } from '../src/data/meet';
import { ZONES } from '../src/data/zones';
import { afterFight, breathe, fightWith, fullHealth, goTo, newGame, restAt } from '../src/game/game';
import { isCalm, standingEnemies, touched } from '../src/world/meet';
import { createWorldAt } from '../src/world/walk';
import { screenAt } from '../src/world/zones';

const road = { zone: 'zone01', screen: 'road' };
const onRoad = (beaten: string[] = [], time = 0) => standingEnemies(road, screenAt(ZONES, road), { beaten, seed: 1 }, time);

describe('enemies in the world', () => {
  it('walk a little around their place, and turn around', () => {
    const places = [0, 1000, 2500, 4000, 6000].map((time) => onRoad([], time)[0]);
    const { x } = screenAt(ZONES, road).enemies[0];
    for (const enemy of places) expect(Math.abs(enemy.x - x)).toBeLessThanOrEqual(MEET.wander);
    expect(new Set(places.map((p) => Math.round(p.x))).size).toBeGreaterThan(3);
    expect(new Set(places.map((p) => p.facing)).size).toBe(2);
  });

  it('are gone after a win, and the others keep their names', () => {
    const [first, second] = onRoad();
    expect(onRoad([first.key])).toEqual([second]);
  });

  it('are touched only from close by', () => {
    const [first] = onRoad();
    expect(touched([first], first.x - MEET.touch - 5, null)).toBeNull();
    expect(touched([first], first.x - MEET.touch + 5, null)).toBe(first);
    expect(touched([first], first.x + MEET.touch - 5, null)).toBe(first);
  });

  it('leave the pair alone after an escape, until they were away', () => {
    const [first] = onRoad();
    expect(touched([first], first.x, first.key)).toBeNull();
    expect(isCalm([first], first.x + 150, first.key)).toBe(false);
    expect(isCalm([first], first.x + MEET.calmAgain + 5, first.key)).toBe(true);
    expect(isCalm([], 0, first.key)).toBe(true);
  });
});

describe('world, fight and world again', () => {
  const game = newGame(ZONES);
  const fight = (more: Partial<FightState> = {}): FightState => ({ ...createFight(fightWith(game, 'thornBoar')), ...more });
  const hurt = (result: FightState['result']) => {
    const state = fight({ result, bag: { honeyBread: 1, mintTea: 0 } });
    state.human.health = 40;
    state.animal.energy = 25;
    return state;
  };

  it('a new game begins rested', () => {
    expect(fight().human.health).toBe(fight().human.maxHealth);
    expect(game.heroes.rose).toEqual({ health: fullHealth(game, 'rose'), energy: 100 });
  });

  it('the pair comes out as it was at the end, and goes into the next fight like that', () => {
    const after = afterFight(game, 'a', hurt('won'));
    expect(after.heroes.viktor.health).toBe(40);
    expect(after.bag.honeyBread).toBe(1);
    expect(after.beaten).toEqual(['a']);
    const next = createFight(fightWith(after, 'thornBoar'));
    expect([next.human.health, next.animal.energy]).toEqual([40, 25]);
  });

  it('after an escape the enemy is still there', () => {
    expect(afterFight(game, 'a', hurt('fled')).beaten).toEqual([]);
    expect(afterFight(game, 'a', hurt('fled')).heroes.viktor.health).toBe(40);
  });

  it('a lost fight costs only the way back to the last lamp', () => {
    const rich = { ...afterFight(game, 'a', hurt('won')), xp: 500, bag: { honeyBread: 7, mintTea: 1 } };
    const slept = goTo(restAt(rich, 520), road, 300);
    const after = afterFight(slept, 'b', hurt('lost'));
    expect(after).toMatchObject({ xp: 500, bag: rich.bag, place: game.place, x: 520, beaten: [] });
    expect(after.heroes.viktor.health).toBe(fullHealth(game, 'viktor'));
  });

  it('before the first lamp the pair wakes where the journey began', () => {
    expect(afterFight(goTo(game, road, 300), 'b', hurt('lost'))).toMatchObject({ place: game.place, x: 0 });
  });

  it('resting makes everyone well, and brings the enemies back', () => {
    const after = restAt(afterFight(game, 'a', hurt('won')), 520);
    expect(after.heroes).toEqual(newGame(ZONES).heroes);
    expect(after.beaten).toEqual([]);
  });

  it('energy comes back in five seconds, and health does not', () => {
    let tired = afterFight(game, 'a', hurt('won'));
    tired = { ...tired, heroes: { ...tired.heroes, rose: { health: 30, energy: 0 } } };
    const run = (ms: number) => {
      let now = tired;
      for (let t = 0; t < ms; t += 20) now = breathe(now, 20);
      return now.heroes.rose;
    };
    expect(run(4900).energy).toBeLessThan(100);
    expect(run(5040)).toEqual({ health: 30, energy: 100 });
    const rest = newGame(ZONES);
    expect(breathe(rest, 20)).toBe(rest);
  });

  it('a merged bar is divided again', () => {
    const state = fight({ result: 'won', merged: true });
    state.human.energy = state.animal.energy = 150;
    const { viktor, rose } = afterFight(game, 'a', state).heroes;
    expect([viktor.energy, rose.energy]).toEqual([75, 75]);
  });

  it('beaten enemies stay away on the next screen, and come back in another zone', () => {
    const won = afterFight(game, 'a', hurt('won'));
    expect(goTo(won, road, 300).beaten).toEqual(['a']);
    expect(goTo(won, { zone: 'zone02', screen: 'a' }, 300).beaten).toEqual([]);
  });

  it('the pair stands at the same place as before', () => {
    const world = createWorldAt(2000, 900, -1);
    expect(world.human).toMatchObject({ x: 900, facing: -1, speed: 0 });
    expect(world.animal.x).toBeGreaterThan(900);
    expect(world.camera).toBe(900 - 480);
    expect(createWorldAt(2000, 130, 1).animal.x).toBeGreaterThanOrEqual(110);
  });
});
