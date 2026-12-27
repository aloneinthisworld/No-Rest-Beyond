import { createFight } from './combat/fight';
import { seededRandom } from './combat/random';
import { step, whyNot } from './combat/step';
import type { FightState, Random } from './combat/types';
import { HERO_NAMES, REFUSALS } from './data/texts';
import { AGAIN_BOX, BUTTONS, START_BOX, buttonAt, choiceFor } from './ui/buttons';
import type { ButtonId } from './ui/buttons';
import { describe } from './ui/describe';
import { drawFight } from './ui/fight';
import { GAME_WIDTH, fitScreen, isInside, toGame } from './ui/screen';
import { drawTitle } from './ui/title';

const stage = document.querySelector<HTMLDivElement>('#stage')!;
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const ctx = canvas.getContext('2d')!;

/** Null while the title is shown. */
let fight: FightState | null = null;
let random: Random;
let lines: string[] = [];

function draw(): void {
  if (fight) drawFight(ctx, fight, lines);
  else drawTitle(ctx);
}

/** The game always draws in 960 x 540, on as many real pixels as the screen has. */
function resize(): void {
  const size = fitScreen(stage.clientWidth, stage.clientHeight);
  canvas.style.width = `${size.width}px`;
  canvas.style.height = `${size.height}px`;
  canvas.width = Math.round(size.width * devicePixelRatio);
  canvas.height = Math.round(size.height * devicePixelRatio);
  const scale = canvas.width / GAME_WIDTH;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  draw();
}

function startFight(): void {
  random = seededRandom(Date.now());
  // A test fight until real enemies arrive.
  fight = createFight({
    human: 'viktor',
    animal: 'rose',
    level: 1,
    enemyLevel: 1,
    bag: { honeyBread: 2 },
  });
  lines = [];
  draw();
}

function press(button: ButtonId): void {
  if (!fight) return;
  const choice = choiceFor(fight, button);
  if (!choice) {
    const label = BUTTONS.find(({ id }) => id === button)!.label;
    lines = [REFUSALS.nothingThere(HERO_NAMES[fight[fight.turn].id], label)];
  } else {
    const refusal = whyNot(fight, choice);
    if (refusal) {
      lines = [refusal];
    } else {
      const result = step(fight, choice, random);
      fight = result.state;
      lines = describe(result.events, fight);
    }
  }
  draw();
}

const isFighting = () => fight?.result === 'fighting';

canvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  const point = toGame({ x: event.clientX, y: event.clientY }, canvas.getBoundingClientRect());
  if (isFighting()) {
    const button = buttonAt(point);
    if (button) press(button);
  } else if (isInside(point, fight ? AGAIN_BOX : START_BOX)) {
    startFight();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  if (isFighting()) {
    // The place of the key, not its letter, so that every keyboard language works.
    const number = /^(?:Digit|Numpad)([1-5])$/.exec(event.code)?.[1];
    if (number) press(BUTTONS[Number(number) - 1].id);
  } else if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault();
    startFight();
  }
});

new ResizeObserver(resize).observe(stage);
resize();
