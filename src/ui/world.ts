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
import { MENU_PANEL_TEXTS } from '../data/texts';
import { WALK } from '../data/walk';
import type { Placed, Screen } from '../data/zones';
import { enemyArt, objectArt, personArt } from '../world/files';
import type { Standing } from '../world/meet';
import type { Walker, World } from '../world/walk';
import { breathAt } from './breath';
import { drawGlow, drawGoldLight, drawSparks } from './lights';
import { ACTION_BOX, WORLD_BACK_BOX } from './buttons';
import { COLORS, fillBox, text } from './draw';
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

export interface WorldView {
  screen: Screen;
  enemies: Standing[];
  /** From 1 to 0 while a new screen appears. */
  dark: number;
  /** How far the picture has closed around the pair, from 0 to 1. */
  closed: number;
  /** What can be done here, or null. */
  action: string | null;
  /** The game goes on behind a panel, but its buttons are gone. */
  busy: boolean;
  /** Above the heads of the people. */
  signs?: Record<string, '!' | '?' | null>;
}

export function drawWorld(
  ctx: CanvasRenderingContext2D,
  world: World,
  { screen, enemies, dark, closed, action, busy, signs = {} }: WorldView,
  pair: PairId,
  pictures: Pictures,
  time: number,
): void {
  const { human, animal, camera } = world;
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  drawBackground(ctx, world, screen.background, pictures);
  for (const object of screen.objects) {
    if (object.id === 'lamp') drawGlow(ctx, object.x - camera, GROUND - 130, 130, 0.8 + 0.2 * Math.sin(time / 500));
    drawPlaced(ctx, object, objectArt(object.id), OBJECT_BODY, OBJECT_PICTURE_HEIGHT, COLORS.edge, camera, pictures);
  }
  for (const person of screen.people) {
    drawPlaced(ctx, person, personArt(person.id), PERSON_BODY, PERSON_PICTURE_HEIGHT, COLORS.dim, camera, pictures);
    const sign = signs[person.id];
    if (sign) text(ctx, sign, person.x - camera, GROUND - PERSON_PICTURE_HEIGHT - 32 + 5 * Math.sin(time / 350), 56, COLORS.open);
  }
  for (const enemy of enemies) {
    const x = enemy.x - camera;
    if (enemy.golden) drawGoldLight(ctx, x, GROUND, ENEMY_PICTURE_HEIGHT, time);
    drawPlaced(ctx, enemy, enemyArt(enemy.id), ENEMY_BODY, ENEMY_PICTURE_HEIGHT, enemy.golden ? COLORS.golden : COLORS.enemy, camera, pictures, enemy.facing);
    if (enemy.golden) drawSparks(ctx, x, GROUND, ENEMY_BODY.width, ENEMY_PICTURE_HEIGHT, time);
  }
  drawWalker(ctx, PAIRS[pair].animal, animal, camera, pictures, time);
  drawWalker(ctx, PAIRS[pair].human, human, camera, pictures, time);
  if (dark > 0) {
    ctx.save();
    ctx.globalAlpha = dark;
    fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
    ctx.restore();
  }
  if (closed > 0) drawIris(ctx, human.x - camera, closed);
  if (closed > 0 || busy) return;
  button(ctx, WORLD_BACK_BOX, MENU_PANEL_TEXTS.open, true);
  if (action) button(ctx, ACTION_BOX, action, true);
}

/** Everything is dark except a circle around the human, which gets smaller. */
function drawIris(ctx: CanvasRenderingContext2D, x: number, closed: number): void {
  ctx.fillStyle = COLORS.night;
  ctx.beginPath();
  ctx.rect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.arc(x, GROUND - 110, GAME_WIDTH * (1 - closed) ** 2, 0, 2 * Math.PI, true);
  ctx.fill();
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
  /** Enemies are painted looking left, towards the heroes. */
  facing: 1 | -1 = -1,
): void {
  const picture = pictures(name);
  const size = picture ? keepShape(pictureHeight, picture) : body;
  const feet = { x: x - camera, y: GROUND };
  if (feet.x + size.width < 0 || feet.x - size.width > GAME_WIDTH) return;
  drawShadow(ctx, feet, size.width, REST);
  const box = { x: feet.x - size.width / 2, y: GROUND - size.height, ...size };
  if (!picture) {
    fillBox(ctx, box, color);
    return;
  }
  ctx.save();
  ctx.translate(feet.x, GROUND);
  ctx.scale(-facing, 1);
  ctx.drawImage(picture.image, -size.width / 2, -size.height, size.width, size.height);
  ctx.restore();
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
