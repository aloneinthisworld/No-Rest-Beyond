import { FINDS } from '../data/collections';
import { GEAR } from '../data/gear';
import { ITEMS } from '../data/items';
import { QUESTS } from '../data/quests';
import { SKILLS } from '../data/skills';
import { STORY_ITEMS } from '../data/story-items';
import { TALKS } from '../data/talks';
import type { Zone } from '../data/zones';
import { newGame } from '../game/game';
import type { Game } from '../game/game';
import { findScreen } from '../world/zones';

/** One place is written by the game itself, and three belong to the player. */
export type Slot = 'auto' | '1' | '2' | '3';
export const SLOTS: Slot[] = ['auto', '1', '2', '3'];

export interface Saved {
  game: Game;
  /** When it was saved, in milliseconds since 1970. */
  at: number;
  /** The newest save was damaged, so this is the one before it. */
  older: boolean;
}

/** The part of localStorage that is needed, so that tests can use their own. */
export type Device = Pick<Storage, 'getItem' | 'setItem'>;

/** Goes up when an old save cannot be read as it is. Then a step is added to UPGRADES. */
export const VERSION = 1;
type Raw = Record<string, unknown>;
/** UPGRADES[n] turns a game of version n into version n + 1. Never remove one: somebody still has that save. */
export const UPGRADES: Record<number, (game: Raw) => Raw> = {};

const keyOf = (slot: Slot) => `no-rest-beyond-save-${slot}`;
const olderKeyOf = (slot: Slot) => `${keyOf(slot)}-before`;

/** The words that are kept. The number at the front shows when something in them was changed or lost. */
export function encode(game: Game, at: number, version = VERSION): string {
  const words = JSON.stringify({ version, at, game });
  return `${checksum(words)}:${words}`;
}

/** Null when the words are damaged, from a newer game, or not a save at all. */
export function decode(words: string | null, zones: Zone[], upgrades = UPGRADES, newest = VERSION): Omit<Saved, 'older'> | null {
  try {
    const cut = words!.indexOf(':');
    const content = words!.slice(cut + 1);
    if (words!.slice(0, cut) !== checksum(content)) return null;
    const { version, at, game } = JSON.parse(content) as { version: number; at: number; game: Raw };
    if (version > newest) return null;
    let now = game;
    for (let v = version; v < newest; v++) now = upgrades[v](now);
    return { game: fit(onlyKnown({ ...newGame(zones), ...now }), zones), at };
  } catch {
    return null;
  }
}

/** The game changes while people play it. A thing or a quest that no longer exists would break it later, so it is left out here. */
function onlyKnown(game: Game): Game {
  const keep = <T extends object>(things: T, known: object): T => Object.fromEntries(Object.entries(things).filter(([id]) => id in known)) as T;
  const worn = Object.fromEntries(
    Object.entries(game.worn).map(([hero, pieces]) => [hero, Object.fromEntries(Object.entries(pieces).filter(([, id]) => id in GEAR))]),
  );
  // A quest that became shorter goes on at its new end.
  const quests = Object.entries(keep(game.quests, QUESTS)).map(([id, quest]) => [id, { ...quest, step: Math.min(quest.step, QUESTS[id].steps.length) }]);
  return {
    ...game,
    worn,
    quests: Object.fromEntries(quests),
    bag: keep(game.bag, ITEMS),
    gear: keep(game.gear, GEAR),
    finds: keep(game.finds, FINDS),
    skills: keep(game.skills, SKILLS),
    story: game.story.filter((id) => id in STORY_ITEMS),
    says: game.says !== null && game.says in TALKS ? game.says : null,
  };
}

/** A place that is no longer in the zones would break the game, so the pair then stands at the beginning. */
function fit(game: Game, zones: Zone[]): Game {
  const { place, x, lamp } = newGame(zones);
  const lamps = game.lamps.filter((known) => findScreen(zones, known.place));
  const safe = { ...game, lamps, lamp: findScreen(zones, game.lamp.place) ? game.lamp : lamp };
  return findScreen(zones, game.place) ? safe : { ...safe, place, x, beaten: [] };
}

/** Keeps the save before this one too. False when the device refuses. */
export function save(slot: Slot, game: Game, at: number, device: Device = localStorage): boolean {
  try {
    const before = device.getItem(keyOf(slot));
    const words = encode(game, at);
    // A damaged save must not push out the good one before it.
    if (before !== null && isWhole(before)) device.setItem(olderKeyOf(slot), before);
    device.setItem(keyOf(slot), words);
    return true;
  } catch (error) {
    console.warn('The game is not saved on this device.', error);
    return false;
  }
}

export function load(slot: Slot, zones: Zone[], device: Device = localStorage): Saved | null {
  try {
    const newest = device.getItem(keyOf(slot));
    const found = decode(newest, zones);
    if (found) return { ...found, older: false };
    const before = decode(device.getItem(olderKeyOf(slot)), zones);
    return before && { ...before, older: true };
  } catch {
    return null;
  }
}

function isWhole(words: string): boolean {
  const cut = words.indexOf(':');
  return words.slice(0, cut) === checksum(words.slice(cut + 1));
}

/** A short number made from every letter. Any change gives another number. */
export function checksum(words: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) {
    hash ^= words.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
