import { maxEnergy } from '../combat/step';
import type { Actor, FightState, Hero, Side } from '../combat/types';
import { ENERGY } from '../data/balance';
import { FINDS } from '../data/collections';
import { ENEMIES } from '../data/enemies';
import { FEEL } from '../data/feel';
import { ENEMY_BODY, ENEMY_PICTURE_HEIGHT, heroSize, keepShape } from '../data/sizes';
import type { Size } from '../data/sizes';
import { FIGHT_TEXTS, HERO_NAMES } from '../data/texts';
import { BOSS_WORDS_LOWER, drawBossBar } from './boss';
import { STILL, breathAt } from './breath';
import type { Breath } from './breath';
import { AFTER_BOXES, AGAIN_BOX, BUTTONS, SPEED_BOX, buttonBox } from './buttons';
import { describeLoss, split } from './describe';
import { COLORS, fillBox, text } from './draw';
import { bar, button } from './kit';
import { drawGoldLight, drawSparks } from './lights';
import { drawSigns, signAt, signsOf } from './signs';
import type { Sign } from './signs';
import { drawMenu, isButtonUsable } from './menu';
import type { MenuEntry } from './menu';
import { USUAL, isChanging } from './mood';
import type { Mood } from './mood';
import type { Settings } from '../save/settings';
import { drawNumber } from './numbers';
import type { Picture, Pictures } from './pictures';
import { GAME_HEIGHT, GAME_WIDTH } from './screen';
import type { Box, Point } from './screen';
import { isWaiting, looksOf, mergedShare, shakeAt, shownState } from './show';
import type { Show } from './show';
import { drawFloor, drawShadow } from './shadow';
import { drawSprite } from './sprite';

const GROUND = 384;
const LYING_HEIGHT = 26;
/** A fallen fighter with a picture fades. A rectangle lies down. */
const FALLEN_ALPHA = 0.3;

/** The middle of everyone's place. Feet are on the ground line. */
const MIDDLES: Record<Actor, number> = { human: 130, animal: 330, enemy: 770 };
/** The energy bar of each hero, under their feet. */
const ENERGY_BOXES: Record<Side, Box> = {
  human: { x: 65, y: 400, width: 130, height: 24 },
  animal: { x: 250, y: 400, width: 160, height: 24 },
};

/** Where the numbers begin to hop. */
const NUMBER_Y: Record<Actor, number> = { human: 289, animal: 324, enemy: 299 };

/** The snort before a charge: two puffs of breath in front of the enemy. */
const PUFFS: Box[] = [
  { x: 634, y: GROUND - 78, width: 26, height: 14 },
  { x: 612, y: GROUND - 60, width: 16, height: 10 },
];

/** The menu is the open list, or null. The enemy's plan is a surprise, so it is never drawn.
 *  Only an enemy that snorts gives a small hint, without words. */
export function drawFight(
  ctx: CanvasRenderingContext2D,
  fight: FightState,
  lines: string[],
  menu: MenuEntry[] | null,
  show: Show,
  settings: Settings,
  pictures: Pictures = () => null,
  /** Milliseconds, for the breathing. */
  time = 0,
  /** Only the animals have a wounded painting. */
  animalMood: Mood = USUAL,
  /** What the buttons after the fight say: one or two. */
  after: string[] = [FIGHT_TEXTS.again, FIGHT_TEXTS.back],
): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  const state = shownState(show, fight);

  // Only the fighters and the ground shake. Words and buttons stay where they are.
  const shake = settings.shake ? shakeAt(show) : { x: 0, y: 0 };
  ctx.save();
  ctx.translate(shake.x, shake.y);
  drawFloor(ctx, -FEEL.shake, GROUND, GAME_WIDTH + 2 * FEEL.shake);
  drawHero(ctx, state, 'human', show, pictures, time, null);
  drawHero(ctx, state, 'animal', show, pictures, time, animalMood);
  drawEnemy(ctx, state, show, pictures, time);
  if (isSnorting(state) && !isWaiting(show)) PUFFS.forEach((puff) => fillBox(ctx, puff, COLORS.breath));
  ctx.restore();

  button(ctx, SPEED_BOX, FIGHT_TEXTS.speed(settings.fast ? FEEL.fastTimes : 1), true);
  drawEnergy(ctx, state, show);
  // The second line is the enemy's answer, so it waits until that has landed.
  // After a lost fight the lines say what brought the pair down.
  const { boss } = state.enemy;
  const lower = boss ? BOSS_WORDS_LOWER : 0;
  if (boss) drawBossBar(ctx, state);
  const visible = isWaiting(show) ? lines.slice(0, 1) : state.result === 'lost' ? describeLoss(state) : [...lines, ...foundLine(state)];
  visible.flatMap((line) => split(line)).forEach((line, index) => text(ctx, line, GAME_WIDTH / 2, 60 + lower + index * 28, 21));

  if (state.result === 'fighting') {
    text(ctx, FIGHT_TEXTS.turn(HERO_NAMES[state[state.turn].id]), GAME_WIDTH / 2, 28 + lower, 24, COLORS.open);
    drawButtons(ctx, state);
    drawNumbers(ctx, show);
    if (menu) drawMenu(ctx, menu);
  } else {
    text(ctx, FIGHT_TEXTS[state.result], middleOf(AGAIN_BOX), 138, 56, COLORS.open);
    const reward = rewardLine(state);
    if (reward) text(ctx, reward, middleOf(AGAIN_BOX), 184, 20, COLORS.open);
    after.forEach((label, n) => button(ctx, AFTER_BOXES[n], label, true));
    drawNumbers(ctx, show);
  }
}

function isSnorting({ result, enemy }: FightState): boolean {
  return result === 'fighting' && enemy.snorts && enemy.plan.type === 'bigAttack';
}

/** What the pair gets, or null. Only a win gives something. */
export function rewardLine({ reward }: FightState): string | null {
  return reward && FIGHT_TEXTS.reward(reward.xp, reward.copper);
}

/** The bone or fish that the enemy left. */
function foundLine({ reward, enemy }: FightState): string[] {
  const find = reward?.drop && enemy.id && ENEMIES[enemy.id].drop;
  return find ? [FIGHT_TEXTS.found(FINDS[find].name)] : [];
}

/** One bar for each hero. In a boss fight they slide together and become one. */
function drawEnergy(ctx: CanvasRenderingContext2D, state: FightState, show: Show): void {
  const { merged, human, animal } = state;
  const left = ENERGY_BOXES.human;
  const right = ENERGY_BOXES.animal;
  const end = right.x + right.width;
  const share = merged ? mergedShare(show) : 0;
  if (share === 1) {
    bar(ctx, { ...left, width: end - left.x }, human.energy, maxEnergy(state), COLORS.energy);
    return;
  }
  const move = ((right.x - left.x - left.width) / 2) * share;
  // Until they are one, each bar shows its own half.
  const parts = merged ? 2 : 1;
  bar(ctx, { ...left, width: left.width + move }, human.energy / parts, ENERGY.max, COLORS.energy);
  bar(ctx, { ...right, x: right.x - move, width: right.width + move }, animal.energy / parts, ENERGY.max, COLORS.energy);
}

function drawNumbers(ctx: CanvasRenderingContext2D, { landings, clock }: Show): void {
  for (const landing of landings) {
    drawNumber(ctx, landing, { x: MIDDLES[landing.on], y: NUMBER_Y[landing.on] }, clock);
  }
}

function middleOf(body: Box): number {
  return body.x + body.width / 2;
}

function pushed(body: Box, push: number): Box {
  return { ...body, x: body.x + push };
}

function drawButtons(ctx: CanvasRenderingContext2D, state: FightState): void {
  BUTTONS.forEach(({ id, label }, index) => {
    // There is nowhere to run from a boss.
    if (id === 'flee' && state.enemy.boss) return;
    button(ctx, buttonBox(index), label, isButtonUsable(state, id));
  });
}

function drawHero(
  ctx: CanvasRenderingContext2D,
  state: FightState,
  side: Side,
  show: Show,
  pictures: Pictures,
  time: number,
  mood: Mood | null,
): void {
  const hero: Hero = state[side];
  const { push, flash } = looksOf(show, side);
  const usual = pictures(`hero_${hero.id}_usual`);
  // Asked for from the start, so that it is there when it is needed.
  const wounded = mood && pictures(`hero_${hero.id}_wounded`);
  const picture = (mood?.wounded && wounded) || usual;
  const white = flash || (mood !== null && wounded !== null && isChanging(mood));
  const place = standing(side, heroSize(hero.id, picture));
  const body = pushed(place, push);
  drawBody(ctx, body, picture, hero.health, COLORS[hero.id], white, hero.health > 0 ? breathAt(hero.id, time) : STILL);
  if (state.result === 'fighting' && state.turn === side) outline(ctx, body);
  drawName(ctx, place, HERO_NAMES[hero.id], hero.health, hero.maxHealth);
  drawSigns(ctx, healthBox(place), signsOf(state, side));
}

function drawEnemy(ctx: CanvasRenderingContext2D, state: FightState, show: Show, pictures: Pictures, time: number): void {
  const { enemy } = state;
  const { push, flash } = looksOf(show, 'enemy');
  const picture = enemy.id && pictures(`enemy_${enemy.id.toLowerCase()}_idle`);
  const place = enemyPlace(picture);
  const body = pushed(place, push);
  const shines = enemy.golden && enemy.health > 0;
  if (shines) drawGoldLight(ctx, middleOf(body), GROUND, body.height, time);
  drawBody(ctx, body, picture, enemy.health, enemy.golden ? COLORS.golden : COLORS.enemy, flash);
  if (shines) drawSparks(ctx, middleOf(body), GROUND, body.width, body.height, time);
  if (enemy.open && enemy.health > 0) {
    outline(ctx, body);
    text(ctx, FIGHT_TEXTS.open, middleOf(body), body.y + body.height / 2, 34, enemy.golden && !picture ? COLORS.night : COLORS.open);
  }
  if (!enemy.boss) drawName(ctx, place, enemy.name, enemy.health, enemy.maxHealth);
  drawSigns(ctx, healthBox(place), signsOf(state, 'enemy'));
}

function standing(who: Actor, { width, height }: Size): Box {
  return { x: MIDDLES[who] - width / 2, y: GROUND - height, width, height };
}

/** Enemies keep the shape of their picture. */
function enemyPlace(picture: Picture | null): Box {
  if (!picture) return standing('enemy', ENEMY_BODY);
  return standing('enemy', keepShape(ENEMY_PICTURE_HEIGHT, picture));
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  body: Box,
  picture: Picture | null,
  health: number,
  color: string,
  flash: boolean,
  breath: Breath = STILL,
): void {
  const feet = { x: middleOf(body), y: GROUND };
  if (picture) {
    ctx.save();
    if (health === 0) ctx.globalAlpha = FALLEN_ALPHA;
    drawShadow(ctx, feet, body.width);
    drawSprite(ctx, flash ? picture.white : picture.image, feet, body, breath);
    ctx.restore();
    return;
  }
  drawShadow(ctx, feet, body.width);
  const lying = { ...body, y: GROUND - LYING_HEIGHT, height: LYING_HEIGHT };
  fillBox(ctx, health > 0 ? body : lying, flash ? COLORS.flash : color);
}

function outline(ctx: CanvasRenderingContext2D, body: Box): void {
  ctx.strokeStyle = COLORS.open;
  ctx.lineWidth = 4;
  // A little room at the top, so that a breath does not touch the frame.
  ctx.strokeRect(body.x - 4, body.y - 9, body.width + 8, body.height + 9);
}

function drawName(ctx: CanvasRenderingContext2D, body: Box, name: string, health: number, max: number): void {
  text(ctx, name, middleOf(body), body.y - 48, 21);
  bar(ctx, healthBox(body), health, max, COLORS.health);
}

function healthBox(body: Box): Box {
  const width = Math.max(130, body.width);
  return { x: middleOf(body) - width / 2, y: body.y - 34, width, height: 20 };
}

/** The sign under a finger, or null. */
export function findSign(point: Point, state: FightState, pictures: Pictures): Sign | null {
  const places: Record<Actor, Box> = {
    human: standing('human', heroSize(state.human.id, pictures(`hero_${state.human.id}_usual`))),
    animal: standing('animal', heroSize(state.animal.id, pictures(`hero_${state.animal.id}_usual`))),
    enemy: enemyPlace(state.enemy.id && pictures(`enemy_${state.enemy.id.toLowerCase()}_idle`)),
  };
  for (const who of ['human', 'animal', 'enemy'] as const) {
    const sign = signAt(point, healthBox(places[who]), signsOf(state, who));
    if (sign) return sign;
  }
  return null;
}
