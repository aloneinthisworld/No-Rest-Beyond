export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  width: number;
  height: number;
}

/** The largest size with the game's shape that fits in the given space. */
export function fitScreen(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
  return { width: GAME_WIDTH * scale, height: GAME_HEIGHT * scale };
}

/** Turns a place on the screen into a place in the 960 x 540 game. */
export function toGame(point: Point, canvas: Box): Point {
  return {
    x: ((point.x - canvas.x) / canvas.width) * GAME_WIDTH,
    y: ((point.y - canvas.y) / canvas.height) * GAME_HEIGHT,
  };
}

export function isInside(point: Point, box: Box): boolean {
  return (
    point.x >= box.x &&
    point.x < box.x + box.width &&
    point.y >= box.y &&
    point.y < box.y + box.height
  );
}
