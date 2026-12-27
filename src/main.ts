import { createFight } from './combat/fight';
import { seededRandom } from './combat/random';
import { step, whyNot } from './combat/step';
import type { Choice, FightState, Random } from './combat/types';
import { BOSS_TEST } from './data/balance';
import { FEEL } from './data/feel';
import { WALK } from './data/walk';
import { PAIRS } from './data/pairs';
import type { PairId } from './data/pairs';
import { HERO_NAMES, REFUSALS } from './data/texts';
import { ZONES } from './data/zones';
import { loadSettings, saveSettings } from './save/settings';
import { AGAIN_BOX, BACK_BOX, BUTTONS, PAIR_BOX, SHAKE_BOX, SPEED_BOX, START_BOSS_BOX, START_BOX, WALK_BOX, WORLD_BACK_BOX, buttonAt, buttonBox, choiceFor } from './ui/buttons';
import type { ButtonId } from './ui/buttons';
import { describe } from './ui/describe';
import { drawFight } from './ui/fight';
import { createHands } from './ui/hands';
import { touch, useKit } from './ui/kit';
import { isMenu, menuEntries, rowAt } from './ui/menu';
import type { MenuId } from './ui/menu';
import { USUAL, nextMood } from './ui/mood';
import { createPictures, loadPicture } from './ui/pictures';
import { GAME_WIDTH, isInside, toGame } from './ui/screen';
import type { Point } from './ui/screen';
import { addEvents, isPlaying, isWaiting, newShow, shownState, skip, tick } from './ui/show';
import { openStage } from './ui/stage';
import { drawMistakes, drawTitle } from './ui/title';
import { drawWorld } from './ui/world';
import { createWorld, walk } from './world/walk';
import type { World } from './world/walk';
import { checkZones, exitTaken, firstPlace, screenAt } from './world/zones';
import type { Place } from './world/zones';

const { canvas, ctx, start } = openStage(draw);

const TEST_BOSS_LEVEL = 4;

/** Without a fight and without a world, the title is shown. */
let fight: FightState | null = null;
let world: World | null = null;
/** The screen the pair is on, and how long ago they came, in milliseconds. */
let place: Place;
let arrived = 0;
/** What is wrong with the zones. Then the game does not start and says so. */
const mistakes = checkZones(ZONES);
for (const mistake of mistakes) console.error(mistake);
/** The fingers and keys that walk. */
const hands = createHands();
let pair: PairId = 'first';
let random: Random;
let lines: string[] = [];
/** The open list, or null. */
let menu: MenuId | null = null;
/** Hits and numbers that are being played. The fight itself never waits for them. */
let show = newShow();
let nextFrame = 0;
let lastFrame = 0;
/** The heroes breathe with this. It stands still while a hit freezes the picture. */
let breathing = 0;
/** Whether the animal looks usual or wounded. */
let animalMood = USUAL;
const settings = loadSettings();
const pictures = createPictures(loadPicture, () => draw());
useKit(pictures);
/** A quick tap is seen for at least this long, in milliseconds. */
const PRESS_TIME = 140;
let pressedAt = 0;
let letGoLater = 0;

/** Draws once. In a fight and in the world it keeps drawing, because the heroes breathe. */
function draw(): void {
  cancelAnimationFrame(nextFrame);
  if (mistakes.length > 0) {
    drawMistakes(ctx, mistakes);
    return;
  }
  if (world) {
    const now = performance.now();
    // At most a tenth of a second, so that nobody jumps when the player comes back to the game.
    const time = Math.min(now - lastFrame, 100);
    lastFrame = now;
    breathing += time;
    world = walk(world, hands.direction(), time);
    arrived += time;
    const next = exitTaken(ZONES, place, world, hands.direction());
    if (next) enter(next.place, next.from);
    drawWorld(ctx, world, screenAt(ZONES, place), pair, pictures, breathing, Math.max(0, 1 - arrived / WALK.fadeTime));
    nextFrame = requestAnimationFrame(draw);
    return;
  }
  if (!fight) {
    drawTitle(ctx, pair, settings.shake);
    return;
  }
  const now = performance.now();
  const speed = settings.fast ? FEEL.fastTimes : 1;
  show = isPlaying(show) ? tick(show, (now - lastFrame) * speed) : show;
  // At most a tenth of a second, so that nobody jumps when the player comes back to the game.
  if (show.frozen === 0) breathing += Math.min(now - lastFrame, 100);
  animalMood = nextMood(animalMood, shownState(show, fight).animal, now - lastFrame);
  lastFrame = now;
  drawFight(ctx, fight, lines, menu && menuEntries(fight, menu), show, settings, pictures, breathing, animalMood);
  nextFrame = requestAnimationFrame(draw);
}

/** Shows the button under this place as pressed, before anything else happens. */
function pressAt(point: Point): void {
  clearTimeout(letGoLater);
  pressedAt = performance.now();
  touch(point);
  if (!fight && !world) draw();
}

function letGo(): void {
  clearTimeout(letGoLater);
  letGoLater = window.setTimeout(() => {
    touch(null);
    if (!fight && !world) draw();
  }, Math.max(0, PRESS_TIME - (performance.now() - pressedAt)));
}

function startFight(boss: boolean): void {
  touch(null);
  random = seededRandom(Date.now());
  // Test fights until the world has places to meet enemies.
  fight = createFight(
    boss
      ? {
          ...PAIRS[pair],
          level: TEST_BOSS_LEVEL - BOSS_TEST.levelsBelow,
          enemyLevel: TEST_BOSS_LEVEL,
          boss,
          bag: BOSS_TEST.bag,
        }
      : { ...PAIRS[pair], level: 1, enemy: 'thornBoar', bag: { honeyBread: 2, mintTea: 0 } },
  );
  lines = [];
  menu = null;
  show = newShow(fight.merged ? FEEL.mergeWait + FEEL.mergeTime : 0);
  animalMood = USUAL;
  lastFrame = performance.now();
  draw();
}

function press(button: ButtonId): void {
  if (!fight) return;
  if (!isMenu(button)) {
    choose(choiceFor(button));
  } else if (menuEntries(fight, button).length > 0) {
    menu = button;
    draw();
  } else {
    const label = BUTTONS.find(({ id }) => id === button)!.label;
    lines = [
      button === 'item'
        ? REFUSALS.noneLeft
        : REFUSALS.nothingThere(HERO_NAMES[fight[fight.turn].id], label),
    ];
    draw();
  }
}

/** An entry that cannot be used does nothing, and the list stays open. */
function pressRow(row: number): void {
  if (!fight || !menu) return;
  const entry = menuEntries(fight, menu)[row];
  if (entry?.refusal === null) choose(entry.choice);
}

function toggle(setting: 'shake' | 'fast'): void {
  settings[setting] = !settings[setting];
  saveSettings(settings);
  draw();
}

function changePair(): void {
  pair = pair === 'first' ? 'second' : 'first';
  draw();
}

function enter(to: Place, from: 'left' | 'right'): void {
  place = to;
  arrived = 0;
  world = createWorld(screenAt(ZONES, to).width, from);
}

function startWalk(): void {
  touch(null);
  enter(firstPlace(ZONES), 'left');
  hands.releaseAll();
  lastFrame = performance.now();
  draw();
}

function backToTitle(): void {
  touch(null);
  fight = null;
  world = null;
  draw();
}

function finishAnimation(): void {
  show = skip(show);
  draw();
}

function closeMenu(): void {
  menu = null;
  draw();
}

function choose(choice: Choice): void {
  if (!fight) return;
  const refusal = whyNot(fight, choice);
  if (refusal) {
    lines = [refusal];
  } else {
    const result = step(fight, choice, random);
    draw(); // Brings the show up to now, before something is added to it.
    show = addEvents(show, result.events, fight);
    fight = result.state;
    lines = describe(result.events, fight);
  }
  closeMenu();
}

const isFighting = () => fight?.result === 'fighting';
/** Again is possible only when the player has seen how the fight ended. */
const isOver = () => fight !== null && !isFighting() && !isWaiting(show);

/** Where a finger or the mouse is in the game. It may be beside the game too. */
const placeOf = (event: PointerEvent) => toGame({ x: event.clientX, y: event.clientY }, canvas.getBoundingClientRect());
const handOf = (event: PointerEvent) => `pointer ${event.pointerId}`;
const sideOf = (event: PointerEvent) => (placeOf(event).x < GAME_WIDTH / 2 ? -1 : 1);

// The whole window counts for walking, because thumbs often rest beside the game.
window.addEventListener('pointerdown', (event) => {
  if (!world || event.button !== 0) return;
  if (isInside(placeOf(event), WORLD_BACK_BOX)) backToTitle();
  else hands.press(handOf(event), sideOf(event));
});
window.addEventListener('pointermove', (event) => {
  if (hands.isHeld(handOf(event))) hands.press(handOf(event), sideOf(event));
});
for (const end of ['pointerup', 'pointercancel'] as const) {
  window.addEventListener(end, (event) => {
    hands.release(handOf(event));
    letGo();
  });
}
window.addEventListener('keyup', (event) => hands.release(event.code));
window.addEventListener('blur', () => hands.releaseAll());
// A long press must not open the menu of the browser while somebody walks.
window.addEventListener('contextmenu', (event) => event.preventDefault());

canvas.addEventListener('pointerdown', (event) => {
  if (world || !event.isPrimary || event.button !== 0) return;
  const point = placeOf(event);
  pressAt(point);
  if (fight && menu) {
    const row = rowAt(point, menuEntries(fight, menu).length);
    if (row === null) closeMenu();
    else pressRow(row);
  } else if (fight && isInside(point, SPEED_BOX)) {
    toggle('fast');
  } else if (isFighting() && buttonAt(point)) {
    press(buttonAt(point)!);
  } else if (fight) {
    if (isOver() && isInside(point, AGAIN_BOX)) startFight(fight.enemy.boss);
    else if (isOver() && isInside(point, BACK_BOX)) backToTitle();
    else finishAnimation();
  } else if (isInside(point, WALK_BOX)) {
    startWalk();
    // This tap opened the world. It does not walk.
    event.stopPropagation();
  } else if (isInside(point, START_BOX)) {
    startFight(false);
  } else if (isInside(point, START_BOSS_BOX)) {
    startFight(true);
  } else if (isInside(point, PAIR_BOX)) {
    changePair();
  } else if (isInside(point, SHAKE_BOX)) {
    toggle('shake');
  }
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (world) {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') hands.press(event.code, -1);
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') hands.press(event.code, 1);
    else if (event.code === 'Escape') backToTitle();
    return;
  }
  // The place of the key, not its letter, so that every keyboard language works.
  const number = Number(/^(?:Digit|Numpad)([1-6])$/.exec(event.code)?.[1] ?? 0);
  const enter = event.code === 'Enter' || event.code === 'Space';
  if (enter) event.preventDefault();

  if (menu) {
    if (event.code === 'Escape') closeMenu();
    else if (number > 0) pressRow(number - 1);
  } else if (fight && number === 6) {
    toggle('fast');
  } else if (isFighting() && number > 0) {
    const { x, y } = buttonBox(number - 1);
    pressAt({ x: x + 1, y: y + 1 });
    letGo();
    press(BUTTONS[number - 1].id);
  } else if (fight && enter) {
    if (isOver()) startFight(fight.enemy.boss);
    else finishAnimation();
  } else if (fight) {
    if (isOver() && event.code === 'Escape') backToTitle();
  } else if (enter || number === 1) {
    startFight(false);
  } else if (number === 2) {
    startFight(true);
  } else if (number === 3) {
    changePair();
  } else if (number === 4) {
    toggle('shake');
  } else if (number === 5) {
    startWalk();
  }
});

start();
