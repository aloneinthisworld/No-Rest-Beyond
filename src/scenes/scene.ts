import type { Game } from '../game/game';
import type { Settings } from '../save/settings';
import type { Player } from '../sound/player';
import type { PictureStore } from '../ui/pictures';
import type { Point } from '../ui/screen';

/** One thing the game shows: the title, the world or a fight. Only one is there at a time. */
export interface Scene {
  /** True while the picture changes by itself. Otherwise it is drawn again only after a touch or a key. */
  moving: boolean;
  /** True when it must wait while the player looks at something else. */
  pauses?: boolean;
  /** Draws once. Time is how long ago the last drawing was, in milliseconds, and never more than 100. */
  draw(ctx: CanvasRenderingContext2D, time: number): void;
  /** A finger or the mouse goes down. By says which one, because walking needs more than one. */
  down(point: Point, by: string): void;
  move?(point: Point, by: string): void;
  up?(by: string): void;
  /** The place of a key, not its letter, so that every keyboard language works. */
  key(code: string): void;
  keyUp?(code: string): void;
  /** The player looks at something else. */
  blur?(): void;
}

/** What every scene can use. */
export interface App {
  pictures: PictureStore;
  sound: Player;
  settings: Settings;
  /** The journey, or null before it begins. */
  game: Game | null;
  go(scene: Scene): void;
  set<K extends keyof Settings>(setting: K, value: Settings[K]): void;
  /** Draws once more, after something that was not a touch or a key. */
  redraw(): void;
  /** A journey from the test room. It must not take the place of a real one. */
  testing: boolean;
  /** Keeps the journey in the automatic place. */
  save(): void;
  /** Turns a setting on or off and remembers it. */
  toggle(setting: 'shake' | 'fast'): void;
  /** Shows a button as pressed that was chosen with a key. */
  press(point: Point): void;
}

/** 1 to 9 for a number key, otherwise 0. */
export function numberOf(code: string): number {
  return Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1] ?? 0);
}

export const isEnter = (code: string) => code === 'Enter' || code === 'Space' || code === 'NumpadEnter';
