import { GAME_WIDTH, fitScreen } from './screen';

/** The game always draws in 960 x 540, on as many real pixels as the screen has.
 *  Start calls draw, and then again whenever the size changes. */
export function openStage(draw: () => void): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; start: () => void; resize: () => void } {
  const stage = document.querySelector<HTMLDivElement>('#stage')!;
  const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
  const ctx = canvas.getContext('2d')!;
  const resize = () => {
    const size = fitScreen(stage.clientWidth, stage.clientHeight);
    canvas.style.width = `${size.width}px`;
    canvas.style.height = `${size.height}px`;
    canvas.width = Math.round(size.width * devicePixelRatio);
    canvas.height = Math.round(size.height * devicePixelRatio);
    const scale = canvas.width / GAME_WIDTH;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  };
  return {
    canvas,
    ctx,
    resize,
    start: () => {
      new ResizeObserver(resize).observe(stage);
      resize();
      // A canvas does not wait for its font. Without the font, the words stay in the other one.
      document.fonts.load('20px Marcellus').then(draw, () => {});
    },
  };
}
