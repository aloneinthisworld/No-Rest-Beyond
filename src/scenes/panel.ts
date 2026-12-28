import type { Point } from '../ui/screen';

/** Something that lies over the world. The pair stands still until it is closed. */
export interface Panel {
  draw(ctx: CanvasRenderingContext2D, time: number): void;
  down(point: Point): void;
  key(code: string): void;
}

export interface Answer {
  label: string;
  act: () => void;
}
