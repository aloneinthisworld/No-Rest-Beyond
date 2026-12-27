// A test page for the moves. It is not part of the game: take it out before release.
import type { HeroId } from './data/balance';
import { MOVES } from './data/moves';
import type { MoveId } from './data/moves';
import { heroSize } from './data/sizes';
import { HERO_NAMES, MOVE_PAGE_TEXTS } from './data/texts';
import { breathAt } from './ui/breath';
import { COLORS, fillBox, text } from './ui/draw';
import { poseAt } from './ui/moves';
import { createPictures, loadPicture } from './ui/pictures';
import { GAME_HEIGHT, GAME_WIDTH } from './ui/screen';
import { drawFloor, drawShadow } from './ui/shadow';
import { drawSprite } from './ui/sprite';
import { openStage } from './ui/stage';

const HEROES = Object.keys(HERO_NAMES) as HeroId[];
const IDS = Object.keys(MOVES) as MoveId[];
/** Each move plays, and then the hero stands still until the next turn. */
const EVERY = 1500;
const COLUMNS = 4;
const CELL = { width: GAME_WIDTH / COLUMNS, height: 262 };
const SHRINK = 0.72;

let hero: HeroId = 'rose';
const pictures = createPictures(loadPicture, () => {});
const { canvas, ctx, start } = openStage(draw);
let nextFrame = 0;

function draw(): void {
  cancelAnimationFrame(nextFrame);
  const now = performance.now();
  const picture = pictures(`hero_${hero}_usual`);
  const { width, height } = heroSize(hero, picture);
  const size = { width: width * SHRINK, height: height * SHRINK };
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);

  IDS.forEach((id, index) => {
    const left = (index % COLUMNS) * CELL.width;
    const ground = Math.floor(index / COLUMNS) * CELL.height + 215;
    const feet = { x: left + CELL.width / 2, y: ground };
    drawFloor(ctx, left + 14, ground, CELL.width - 28);
    text(ctx, MOVE_PAGE_TEXTS.moves[id], feet.x, ground + 26, 22);
    const pose = poseAt(id, now % EVERY);
    drawShadow(ctx, feet, size.width, pose);
    if (picture) drawSprite(ctx, picture.image, feet, size, breathAt(hero, now), pose);
    else drawSprite(ctx, colored(COLORS[hero]), feet, size, undefined, pose);
  });
  text(ctx, HERO_NAMES[hero], GAME_WIDTH - CELL.width / 2, 400, 30, COLORS.open);
  text(ctx, MOVE_PAGE_TEXTS.next, GAME_WIDTH - CELL.width / 2, 440, 18);
  nextFrame = requestAnimationFrame(draw);
}

/** One dot of colour, stretched to a rectangle for a hero without a picture. */
function colored(color: string): HTMLCanvasElement {
  const dot = document.createElement('canvas');
  dot.width = dot.height = 1;
  fillBox(dot.getContext('2d')!, { x: 0, y: 0, width: 1, height: 1 }, color);
  return dot;
}

function nextHero(): void {
  hero = HEROES[(HEROES.indexOf(hero) + 1) % HEROES.length];
}
canvas.addEventListener('pointerdown', nextHero);
window.addEventListener('keydown', (event) => {
  if (!event.repeat) nextHero();
});
start();
