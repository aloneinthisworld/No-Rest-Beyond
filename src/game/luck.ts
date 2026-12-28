import { seededRandom } from '../combat/random';
import { GOLDEN } from '../data/balance';

/** Always the same number from 0 to 1 for the same seed and words. */
export function luckOf(seed: number, words: string): number {
  let hash = seed | 0;
  for (let i = 0; i < words.length; i++) hash = Math.imul(hash ^ words.charCodeAt(i), 0x01000193);
  return seededRandom(hash)();
}

/** Is the enemy at this place golden now? It stays so until the enemies come back. */
export function isGolden(seed: number, key: string): boolean {
  return luckOf(seed, key) < GOLDEN.chance;
}
