import type { Size } from '../data/sizes';
import { STILL } from './breath';
import type { Breath } from './breath';
import { REST } from './moves';
import type { Pose } from './moves';
import type { Point } from './screen';

/** Draws one flat picture. The point is where the feet stand. Facing is 1 for right and -1 for left. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  feet: Point,
  { width, height }: Size,
  { stretch, lean }: Breath = STILL,
  pose: Pose = REST,
  facing: 1 | -1 = 1,
): void {
  ctx.save();
  ctx.imageSmoothingQuality = 'high';
  if (pose.y > 0) {
    // Sinking: only what is above the ground can be seen.
    ctx.beginPath();
    ctx.rect(feet.x - 2 * width, feet.y - 3 * height, 4 * width, 3 * height);
    ctx.clip();
  }
  ctx.globalAlpha *= pose.alpha;
  ctx.translate(feet.x + pose.x * facing, feet.y + pose.y);
  if (pose.turn !== 0) {
    ctx.translate(0, -height / 2);
    ctx.rotate(pose.turn * facing);
    ctx.translate(0, height / 2);
  }
  // Everything is measured from the feet, so the feet stay while the rest breathes.
  ctx.transform(pose.scaleX, 0, lean, stretch * pose.scaleY, 0, 0);
  ctx.drawImage(image, -width / 2, -height, width, height);
  ctx.restore();
}
