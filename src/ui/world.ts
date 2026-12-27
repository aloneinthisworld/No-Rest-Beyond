import type { HeroId } from '../data/balance';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { heroSize } from '../data/sizes';
import { FIGHT_TEXTS } from '../data/texts';
import { WALK } from '../data/walk';
import type { Walker, World } from '../world/walk';
import { breathAt } from './breath';
import { WORLD_BACK_BOX } from './buttons';
import { COLORS, fillBox } from './draw';
import { button } from './kit';
import { REST } from './moves';
import type { Pose } from './moves';
import type { Pictures } from './pictures';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import { drawFloor, drawShadow } from './shadow';
import { drawSprite } from './sprite';

const GROUND = 440;
/** Grey blocks behind the pair until there are painted places, so that you can see yourself move. */
const BLOCK_EVERY = 190;
const BLOCK_HEIGHTS = [150, 90, 210, 120, 60, 180];

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  world: World,
  pair: PairId,
  pictures: Pictures,
  time: number,
): void {
  const { human, animal, camera } = world;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  for (let i = Math.floor(camera / BLOCK_EVERY); i * BLOCK_EVERY < camera + GAME_WIDTH; i++) {
    const height = BLOCK_HEIGHTS[i % BLOCK_HEIGHTS.length];
    fillBox(ctx, { x: i * BLOCK_EVERY + 60 - camera, y: GROUND - height, width: 70, height }, COLORS.empty);
  }
  drawFloor(ctx, 0, GROUND, GAME_WIDTH);
  drawWalker(ctx, PAIRS[pair].animal, animal, camera, pictures, time);
  drawWalker(ctx, PAIRS[pair].human, human, camera, pictures, time);
  button(ctx, WORLD_BACK_BOX, FIGHT_TEXTS.back, true);
}

/** Lifts a little with each step and rocks to and fro. It grows and ends with the speed. */
export function swayOf({ speed, facing, walked }: Walker): Pose {
  const share = Math.min(1, Math.abs(speed) / WALK.speed);
  const part = (Math.PI * walked) / WALK.step;
  return {
    ...REST,
    y: -WALK.lift * share * Math.abs(Math.sin(part)),
    turn: share * (WALK.lean + WALK.rock * Math.sin(part)),
    // The paintings look to the right.
    scaleX: facing,
  };
}

function drawWalker(
  ctx: CanvasRenderingContext2D,
  hero: HeroId,
  walker: Walker,
  camera: number,
  pictures: Pictures,
  time: number,
): void {
  const feet = { x: walker.x - camera, y: GROUND };
  const picture = pictures(`hero_${hero}_usual`);
  const size = heroSize(hero, picture);
  const pose = swayOf(walker);
  drawShadow(ctx, feet, size.width, pose);
  if (picture) drawSprite(ctx, picture.image, feet, size, breathAt(hero, time), pose, walker.facing);
  else fillBox(ctx, { x: feet.x - size.width / 2, y: GROUND - size.height + pose.y, ...size }, COLORS[hero]);
}
