export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** The largest size with the game's shape that fits in the given space. */
export function fitScreen(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(width / GAME_WIDTH, height / GAME_HEIGHT);
  return { width: GAME_WIDTH * scale, height: GAME_HEIGHT * scale };
}
