import type { EnemyId } from '../data/enemies';
import { MEET } from '../data/meet';
import type { Screen } from '../data/zones';
import type { Game } from '../game/game';
import { isGolden } from '../game/luck';
import type { Place } from './zones';

/** An enemy that is standing in the world now. */
export interface Standing {
  /** The name of its place in the world, like zone01/meadow/0. It stays the same when others are gone. */
  key: string;
  id: EnemyId;
  golden: boolean;
  x: number;
  facing: 1 | -1;
}

/** Everyone who is still there, each a little further on its small walk. */
export function standingEnemies({ zone, screen }: Place, { enemies, width }: Screen, { beaten, seed }: Pick<Game, 'beaten' | 'seed'>, time: number): Standing[] {
  return enemies
    .map(({ id, x }, n): Standing => {
      // Each one starts somewhere else on its walk, so that they do not move like one.
      const part = (2 * Math.PI * time) / MEET.wanderTime + n * 2.1;
      const key = `${zone}/${screen}/${n}`;
      return {
        key,
        golden: isGolden(seed, key),
        id,
        x: Math.min(width, Math.max(0, x + MEET.wander * Math.sin(part))),
        facing: Math.cos(part) >= 0 ? 1 : -1,
      };
    })
    .filter(({ key }) => !beaten.includes(key));
}

/** The enemy that the pair walks into, or null. The one they just fled from does not count. */
export function touched(enemies: Standing[], x: number, fledFrom: string | null): Standing | null {
  return enemies.find((enemy) => enemy.key !== fledFrom && Math.abs(enemy.x - x) < MEET.touch) ?? null;
}

/** Is the one they fled from calm again? */
export function isCalm(enemies: Standing[], x: number, fledFrom: string): boolean {
  const enemy = enemies.find(({ key }) => key === fledFrom);
  return !enemy || Math.abs(enemy.x - x) > MEET.calmAgain;
}
