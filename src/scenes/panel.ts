import type { Game } from '../game/game';
import type { Point } from '../ui/screen';

/** Something that lies over the world. The pair stands still until it is closed. */
export interface Panel {
  draw(ctx: CanvasRenderingContext2D, time: number): void;
  down(point: Point): void;
  key(code: string): void;
  /** The finger is lifted. */
  up?(): void;
}

/** What a panel needs to change the journey and to lead to another panel. */
export interface Desk {
  game(): Game;
  change(next: Game): void;
  open(panel: Panel): void;
}

export interface Answer {
  label: string;
  act: () => void;
}
