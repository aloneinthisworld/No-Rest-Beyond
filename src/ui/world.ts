import type { HeroId } from '../data/balance';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import {
  ENEMY_BODY,
  ENEMY_PICTURE_HEIGHT,
  OBJECT_BODY,
  OBJECT_PICTURE_HEIGHT,
  PERSON_BODY,
  PERSON_PICTURE_HEIGHT,
  heroSize,
  keepShape,
} from '../data/sizes';
import type { Size } from '../data/sizes';
import { FIGHT_TEXTS } from '../data/texts';
import { WALK } from '../data/walk';
import type { Placed, Screen } from '../data/zones';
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
/** Grey blocks behind the pair while a painted place is missing, so that you can see yourself move. */
const BLOCK_EVERY = 190;
const BLOCK_HEIGHTS = [150, 90, 210, 120, 60, 180];

/** Dark goes from 1 to 0 while a new screen appears. */
export function drawWorld(
  ctx: CanvasRenderingContext2D,
  world: World,
  screen: Screen,
  pair: PairId,
  pictures: Pictures,
  time: number,
  dark: number,
): void {
  const { human, animal, camera } = world;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  drawBackground(ctx, world, screen.background, pictures);
  for (const object of screen.objects) {
    drawPlaced(ctx, object, `object_${object.id}_idle`, OBJECT_BODY, OBJECT_PICTURE_HEIGHT, COLORS.edge, camera, pictures);
  }
  for (const person of screen.people) {
    drawPlaced(ctx, person, `person_${person.id}_idle`, PERSON_BODY, PERSON_PICTURE_HEIGHT, COLORS.dim, camera, pictures);
  }
  for (const enemy of screen.enemies) {
    const name = `enemy_${enemy.id.toLowerCase()}_idle`;
    drawPlaced(ctx, enemy, name, ENEMY_BODY, ENEMY_PICTURE_HEIGHT, COLORS.enemy, camera, pictures);
  }
  drawWalker(ctx, PAIRS[pair].animal, animal, camera, pictures, time);
  drawWalker(ctx, PAIRS[pair].human, human, camera, pictures, time);
  if (dark > 0) {
    ctx.save();
    ctx.globalAlpha = dark;
    fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
    ctx.restore();
  }
  button(ctx, WORLD_BACK_BOX, FIGHT_TEXTS.back, true);
}

/** A painting of any size fills the view and is never stretched. Its left end is seen at the left end of the
 *  screen and its right end at the right end, so a short painting moves slower, like something far away. */
function drawBackground(ctx: CanvasRenderingContext2D, { width, camera }: World, name: string, pictures: Pictures): void {
  const painting = pictures(name);
  if (painting) {
    const scale = Math.max(GAME_HEIGHT / painting.height, GAME_WIDTH / painting.width);
    const size = { width: painting.width * scale, height: painting.height * scale };
    const share = width > GAME_WIDTH ? camera / (width - GAME_WIDTH) : 0;
    const x = (GAME_WIDTH - size.width) * share;
    ctx.drawImage(painting.image, x, (GAME_HEIGHT - size.height) / 2, size.width, size.height);
    return;
  }
  for (let i = Math.floor(camera / BLOCK_EVERY); i * BLOCK_EVERY < camera + GAME_WIDTH; i++) {
    const height = BLOCK_HEIGHTS[i % BLOCK_HEIGHTS.length];
    fillBox(ctx, { x: i * BLOCK_EVERY + 60 - camera, y: GROUND - height, width: 70, height }, COLORS.empty);
  }
  drawFloor(ctx, 0, GROUND, GAME_WIDTH);
}

function drawPlaced(
  ctx: CanvasRenderingContext2D,
  { x }: Placed,
  name: string,
  body: Size,
  pictureHeight: number,
  color: string,
  camera: number,
  pictures: Pictures,
): void {
  const picture = pictures(name);
  const size = picture ? keepShape(pictureHeight, picture) : body;
  const feet = { x: x - camera, y: GROUND };
  if (feet.x + size.width < 0 || feet.x - size.width > GAME_WIDTH) return;
  drawShadow(ctx, feet, size.width, REST);
  const box = { x: feet.x - size.width / 2, y: GROUND - size.height, ...size };
  if (picture) ctx.drawImage(picture.image, box.x, box.y, box.width, box.height);
  else fillBox(ctx, box, color);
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
