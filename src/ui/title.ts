import { GAME_HEIGHT, GAME_WIDTH } from './screen';

export function drawTitle(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#2a1614';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = '#d9cbb0';
  ctx.font = '56px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('No Rest Beyond', GAME_WIDTH / 2, GAME_HEIGHT / 2);
}
