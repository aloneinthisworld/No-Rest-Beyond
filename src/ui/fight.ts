import { maxEnergy } from '../combat/step';
import type { Actor, FightState, Hero, Side } from '../combat/types';
import { ENERGY } from '../data/balance';
import { FINDS } from '../data/collections';
import { ENEMIES } from '../data/enemies';
import { EFFECTS } from '../data/effects';
import { FEEL } from '../data/feel';
import { ENEMY_BODY, ENEMY_PICTURE_HEIGHT, heroSize, keepShape } from '../data/sizes';
import type { Size } from '../data/sizes';
import { FIGHT_TEXTS, HERO_NAMES } from '../data/texts';
import { actPose, between, wave } from './acts';
import { drawEffect, drawImpact } from './effects';
import type { EffectView } from './effects';
import { REST } from './moves';
import type { Pose } from './moves';
import { STILL, breathAt } from './breath';
import type { Breath } from './breath';
import { AFTER_BOXES, AGAIN_BOX, BUTTONS, SPEED_BOX, buttonBox } from './buttons';
import { describeLoss, split } from './describe';
import { COLORS, fillBox, text } from './draw';
import { FRAME_HEIGHT, energyBox, unitFrame } from './frames';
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
import { isComing, isWaiting, looksOf, mergedShare, shakeAt, shownState } from './show';
import type { Act, Show } from './show';
import { drawFloor, drawShadow } from './shadow';
import { drawSprite } from './sprite';
import { shine } from './stamp';

const GROUND = 384;
const LYING_HEIGHT = 26;
/** A fallen fighter with a picture fades. A rectangle lies down. */
const FALLEN_ALPHA = 0.3;
/** The second animal of a borrowed second stands this far beside the first one. */
const GHOST = 46;

/** The middle of everyone's place. Feet are on the ground line. */
const MIDDLES: Record<Actor, number> = { human: 130, animal: 330, enemy: 770 };
/** Everyone's face, name and bars, along the top. */
const FRAMES: Record<Actor, Box> = {
  human: { x: 10, y: 8, width: 238, height: FRAME_HEIGHT },
  animal: { x: 256, y: 8, width: 238, height: FRAME_HEIGHT },
  enemy: { x: 556, y: 8, width: 252, height: FRAME_HEIGHT },
};
/** Against a boss the two energy bars leave their frames and become this one below them. */
const SHARED_ENERGY: Box = { x: 84, y: 100, width: 408, height: 16 };
/** How much lower the signs of the pair stand then. */
const SHARED_LOWER = 24;
/** The words of the fight, below the frames. */
const WORDS = { turn: 146, lines: 176 };

/** Where the numbers begin to hop. */
const NUMBER_Y: Record<Actor, number> = { human: 289, animal: 324, enemy: 299 };

/** The snort before a charge: two puffs of breath in front of the enemy. */
const PUFFS: Box[] = [
  { x: 634, y: GROUND - 78, width: 26, height: 14 },
  { x: 612, y: GROUND - 60, width: 16, height: 10 },
];

/** Where the words after a fight begin: below the feet. */
const AFTER_LINES = 456;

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
  /** The painted place where they fight. */
  background: string | null = null,
): void {
  fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
  const state = shownState(show, fight);

  // Only the fighters and the ground shake. Words and buttons stay where they are.
  const shake = settings.shake ? shakeAt(show) : { x: 0, y: 0 };
  ctx.save();
  ctx.translate(shake.x, shake.y);
  const painting = background && pictures(background);
  if (painting) drawPlace(ctx, painting);
  else drawFloor(ctx, -FEEL.shake, GROUND, GAME_WIDTH + 2 * FEEL.shake);
  const act = actNow(show, state, pictures);
  drawEnemy(ctx, state, show, pictures, time);
  if (act) drawEffect(ctx, 'behind', act.skill, act);
  drawHero(ctx, state, 'human', show, pictures, time, null);
  drawHero(ctx, state, 'animal', show, pictures, time, animalMood);
  if (act) drawEffect(ctx, 'front', act.skill, act);
  const places = placesOf(state, pictures);
  for (const landing of show.landings) drawImpact(ctx, landing, show.clock, places[landing.on]);
  if (isSnorting(state) && !isWaiting(show)) PUFFS.forEach((puff) => fillBox(ctx, puff, COLORS.breath));
  ctx.restore();

  button(ctx, SPEED_BOX, FIGHT_TEXTS.speed(settings.fast ? FEEL.fastTimes : 1), true);
  drawFrames(ctx, state, show, pictures);
  // The second line is the enemy's answer, so it waits until that has landed.
  // After a lost fight the lines say what brought the pair down.
  const visible = isComing(show) ? [] : isWaiting(show) ? lines.slice(0, 1) : state.result === 'lost' ? describeLoss(state) : [...lines, ...foundLine(state)];
  // After the fight the buttons are gone, so the lines stand there, away from the big words.
  const isOver = state.result !== 'fighting' && !isWaiting(show);
  const first = isOver ? AFTER_LINES : WORDS.lines;
  visible.flatMap((line) => split(line)).forEach((line, index) => text(ctx, line, GAME_WIDTH / 2, first + index * 26, 21));

  if (state.result === 'fighting') {
    text(ctx, FIGHT_TEXTS.turn(HERO_NAMES[state[state.turn].id]), GAME_WIDTH / 2, WORDS.turn, 25, COLORS.open);
    drawButtons(ctx, state);
    drawNumbers(ctx, show);
    if (menu) drawMenu(ctx, menu);
  } else {
    text(ctx, FIGHT_TEXTS[state.result], middleOf(AGAIN_BOX), 146, 56, COLORS.open);
    const reward = rewardLine(state);
    if (reward) text(ctx, reward, middleOf(AGAIN_BOX), 190, 20, COLORS.open);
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

/** Everyone's face, name, health and energy. */
function drawFrames(ctx: CanvasRenderingContext2D, state: FightState, show: Show, pictures: Pictures): void {
  const { enemy, merged } = state;
  for (const side of ['human', 'animal'] as const) {
    const { id, level, health, maxHealth, energy } = state[side];
    const active = state.result === 'fighting' && state.turn === side;
    const picture = pictures(`hero_${id}_usual`);
    const own = merged ? {} : { energy, maxEnergy: ENERGY.max };
    unitFrame(ctx, FRAMES[side], { who: id, name: HERO_NAMES[id], level, picture, color: COLORS[id], health, maxHealth, active, ...own });
  }
  const who = enemyPicture(state);
  const { name, level, health, maxHealth } = enemy;
  const golden = enemy.golden || enemy.boss;
  const color = enemy.golden ? COLORS.golden : COLORS.enemy;
  unitFrame(ctx, FRAMES.enemy, { who: who ?? 'enemy', name, level, picture: who ? pictures(who) : null, color, health, maxHealth, golden, turned: true });
  if (merged) drawSharedEnergy(ctx, state, mergedShare(show));
  for (const actor of ['human', 'animal', 'enemy'] as const) drawSigns(ctx, signRow(state, actor), signsOf(state, actor));
}

/** In a boss fight the two bars slide together and become one. The share goes from 0 to 1. */
function drawSharedEnergy(ctx: CanvasRenderingContext2D, state: FightState, share: number): void {
  const { human, animal } = state;
  if (share === 1) {
    bar(ctx, SHARED_ENERGY, human.energy, maxEnergy(state), COLORS.energy);
    return;
  }
  const half = SHARED_ENERGY.width / 2;
  (['human', 'animal'] as const).forEach((side, n) => {
    const from = energyBox(FRAMES[side]);
    const to = { ...SHARED_ENERGY, x: SHARED_ENERGY.x + n * half, width: half };
    const part = (key: keyof Box) => from[key] + (to[key] - from[key]) * share;
    // Until they are one, each bar shows its own half.
    bar(ctx, { x: part('x'), y: part('y'), width: part('width'), height: part('height') }, [human, animal][n].energy / 2, ENERGY.max, COLORS.energy);
  });
}

/** Where the signs of a fighter stand: under their own bars. */
function signRow({ merged }: FightState, who: Actor): Box {
  const { x, y, width } = FRAMES[who];
  const lower = merged && who !== 'enemy' ? SHARED_LOWER : 0;
  return { x: who === 'enemy' ? x + 4 : x + 76, y: y + FRAME_HEIGHT + 2 + lower, width, height: 34 };
}

const enemyPicture = ({ enemy }: FightState) => (enemy.id ? `enemy_${enemy.id.toLowerCase()}_idle` : null);

/** The painting fills the screen and a little more, so that it can shake. Its lower end stays in sight. */
function drawPlace(ctx: CanvasRenderingContext2D, painting: Picture): void {
  const wide = GAME_WIDTH + 2 * FEEL.shake;
  const high = GAME_HEIGHT + 2 * FEEL.shake;
  const scale = Math.max(wide / painting.width, high / painting.height);
  const [width, height] = [painting.width * scale, painting.height * scale];
  ctx.drawImage(painting.image, (GAME_WIDTH - width) / 2, GAME_HEIGHT + FEEL.shake - height, width, height);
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
  const { act, clock } = show;
  const pose = act?.by === side ? actPose(act.skill, clock - act.start) : REST;
  const breath = hero.health > 0 ? breathAt(hero.id, time) : STILL;
  // A borrowed second: a pale second animal stands ready, until it has acted.
  if (side === 'animal' && state.again && hero.health > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    drawBody(ctx, pushed(place, GHOST), picture, hero.health, COLORS[hero.id], false, breath);
    ctx.restore();
  }
  if (state.result === 'fighting' && state.turn === side && pose === REST) groundRing(ctx, body, time);
  drawBody(ctx, body, picture, hero.health, COLORS[hero.id], white, breath, pose);
}

function drawEnemy(ctx: CanvasRenderingContext2D, state: FightState, show: Show, pictures: Pictures, time: number): void {
  const { enemy } = state;
  const { push, flash } = looksOf(show, 'enemy');
  const who = enemyPicture(state);
  const picture = who ? pictures(who) : null;
  const place = enemyPlace(picture);
  const body = pushed(place, push);
  const shines = enemy.golden && enemy.health > 0;
  const open = enemy.open && enemy.health > 0;
  if (open) groundRing(ctx, body, time);
  if (shines) drawGoldLight(ctx, middleOf(body), GROUND, body.height, time);
  const color = enemy.golden ? COLORS.golden : COLORS.enemy;
  if (show.act?.skill === 'slow' && enemy.health > 0) drawSlow(ctx, body, picture, color, show.clock - show.act.start);
  else drawBody(ctx, body, picture, enemy.health, color, flash);
  if (shines) drawSparks(ctx, middleOf(body), GROUND, body.width, body.height, time);
  if (open) text(ctx, FIGHT_TEXTS.open, middleOf(body), body.y + body.height / 2, 40, COLORS.open);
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
  pose: Pose = REST,
): void {
  const feet = { x: middleOf(body), y: GROUND };
  if (picture) {
    ctx.save();
    if (health === 0) ctx.globalAlpha = FALLEN_ALPHA;
    drawShadow(ctx, feet, body.width, pose);
    drawSprite(ctx, flash ? picture.white : picture.image, feet, body, breath, pose);
    ctx.restore();
    return;
  }
  drawShadow(ctx, feet, body.width, pose);
  const lying = { ...body, x: body.x + pose.x, y: GROUND - LYING_HEIGHT, height: LYING_HEIGHT };
  fillBox(ctx, health > 0 ? { ...body, x: body.x + pose.x, y: body.y + Math.min(0, pose.y) } : lying, flash ? COLORS.flash : color);
}

/** The skill that is moving now, and everyone's place. */
function actNow({ act, clock }: Show, state: FightState, pictures: Pictures): (EffectView & Pick<Act, 'skill'>) | null {
  return act && { skill: act.skill, by: act.by, target: act.target, time: clock - act.start, places: placesOf(state, pictures) };
}

/** Everyone's place while nobody moves. */
function placesOf({ human, animal, enemy }: FightState, pictures: Pictures): Record<Actor, Box> {
  return {
    human: standing('human', heroSize(human.id, pictures(`hero_${human.id}_usual`))),
    animal: standing('animal', heroSize(animal.id, pictures(`hero_${animal.id}_usual`))),
    enemy: enemyPlace(enemy.id && pictures(`enemy_${enemy.id.toLowerCase()}_idle`)),
  };
}

/** Blue-grey, and every movement leaves pale copies behind. */
function drawSlow(ctx: CanvasRenderingContext2D, body: Box, picture: Picture | null, color: string, time: number): void {
  const share = wave(between(time, 0, EFFECTS.slow!.time));
  const swayAt = (at: number) => 46 * Math.sin(Math.max(0, at) / 170) * share;
  for (let copy = 4; copy > 0; copy--) {
    ctx.save();
    ctx.globalAlpha = 0.34 - copy * 0.06;
    drawBody(ctx, pushed(body, swayAt(time - copy * 95)), picture, 1, COLORS.slowed, picture !== null);
    ctx.restore();
  }
  const now = pushed(body, swayAt(time));
  drawBody(ctx, now, picture, 1, share > 0.15 ? COLORS.slowed : color, false);
}

/** A ring of light on the ground: it is their turn, or they stand open. */
function groundRing(ctx: CanvasRenderingContext2D, body: Box, time: number): void {
  const beat = 0.5 + 0.5 * Math.sin(time / 260);
  ctx.save();
  ctx.translate(middleOf(body), GROUND);
  ctx.scale(1, 0.2);
  shine(ctx, 0, 0, body.width * 0.74, COLORS.open);
  for (const [line, color, alpha] of [[16, COLORS.open, 0.25 + 0.2 * beat], [6, '#fff0b0', 0.75 + 0.25 * beat]] as const) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = line;
    ctx.beginPath();
    ctx.arc(0, 0, body.width * 0.52, 0, 2 * Math.PI);
    ctx.stroke();
  }
  ctx.restore();
}

/** The sign under a finger, or null. */
export function findSign(point: Point, state: FightState): Sign | null {
  for (const who of ['human', 'animal', 'enemy'] as const) {
    const sign = signAt(point, signRow(state, who), signsOf(state, who));
    if (sign) return sign;
  }
  return null;
}
