import { GAME_HEIGHT, GAME_WIDTH, fitScreen } from './ui/screen';
import { drawTitle } from './ui/title';

const stage = document.querySelector<HTMLDivElement>('#stage')!;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

canvas.width = GAME_WIDTH;
canvas.height = GAME_HEIGHT;

function resize(): void {
  const size = fitScreen(stage.clientWidth, stage.clientHeight);
  canvas.style.width = `${size.width}px`;
  canvas.style.height = `${size.height}px`;
}

new ResizeObserver(resize).observe(stage);
resize();
drawTitle(ctx);
