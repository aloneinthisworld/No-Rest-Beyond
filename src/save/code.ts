import type { Zone } from '../data/zones';
import type { Game } from '../game/game';
import { decode, encode } from './saves';

/** At the front, so that everyone sees what it is. */
const MARK = 'NRB-';

/** The whole journey as one line of letters that survives every messenger. */
export function toCode(game: Game, at: number): string {
  const bytes = new TextEncoder().encode(encode(game, at));
  return MARK + btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** The journey in a code, or null when anything in it is wrong. Line breaks and spaces do not matter. */
export function fromCode(code: string, zones: Zone[]): Game | null {
  const clean = code.replace(/\s+/g, '');
  if (!clean.startsWith(MARK)) return null;
  try {
    const letters = atob(clean.slice(MARK.length).replaceAll('-', '+').replaceAll('_', '/'));
    const words = new TextDecoder().decode(Uint8Array.from(letters, (letter) => letter.charCodeAt(0)));
    return decode(words, zones)?.game ?? null;
  } catch {
    return null;
  }
}
