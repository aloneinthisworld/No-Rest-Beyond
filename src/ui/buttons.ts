import type { Choice, FightState, Hero, Side } from '../combat/types';
import { GAME_WIDTH, isInside } from './screen';
import type { Box, Point } from './screen';

export type ButtonId = 'attack' | 'skill' | 'spell' | 'item' | 'flee';

/** In the order of the keys 1 to 5. */
export const BUTTONS: { id: ButtonId; label: string }[] = [
  { id: 'attack', label: 'Attack' },
  { id: 'skill', label: 'Skill' },
  { id: 'spell', label: 'Spell' },
  { id: 'item', label: 'Item' },
  { id: 'flee', label: 'Flee' },
];

// On a small phone the game is drawn at about 0.7 of its size, so 84 stays above 48 pixels.
const HEIGHT = 84;
const TOP = 444;
const GAP = 14;
const WIDTH = (GAME_WIDTH - GAP * (BUTTONS.length + 1)) / BUTTONS.length;

/** On the title screen, and the way back from the world. */
export const WALK_BOX: Box = { x: 190, y: 224, width: 580, height: HEIGHT };
export const WORLD_BACK_BOX: Box = { x: 14, y: 14, width: 130, height: HEIGHT };
/** In the world: what can be done here, like resting at a lamp. */
export const ACTION_BOX: Box = { x: 380, y: 448, width: 200, height: HEIGHT };
/** In the world, below a panel: one or two buttons. */
export const PANEL_BOXES: Box[] = [
  { x: 490, y: 436, width: 240, height: HEIGHT },
  { x: 230, y: 436, width: 240, height: HEIGHT },
];
/** On the title screen. The boss fight is there only for testing. */
export const START_BOX: Box = { x: 190, y: 330, width: 280, height: HEIGHT };
export const START_BOSS_BOX: Box = { x: 490, y: 330, width: 280, height: HEIGHT };
/** Which pair fights. Only for the test fights, until the story brings both pairs. */
export const PAIR_BOX: Box = { x: 190, y: 436, width: 280, height: HEIGHT };
/** Until the settings page exists, the shake is turned on and off here. */
export const SHAKE_BOX: Box = { x: 490, y: 436, width: 280, height: HEIGHT };
/** During a fight, in the top right corner. Only for testing: take it out before release. */
export const SPEED_BOX: Box = { x: 816, y: 14, width: 130, height: HEIGHT };

/** After a fight, between the heroes and the enemy, away from the five buttons so that a fast
 *  second tap does not start a new fight. */
export const AGAIN_BOX: Box = { x: 464, y: 214, width: 196, height: HEIGHT };
export const BACK_BOX: Box = { x: 464, y: 308, width: 196, height: HEIGHT };

export const AFTER_BOXES = [AGAIN_BOX, BACK_BOX];

export function buttonBox(index: number): Box {
  return { x: GAP + index * (WIDTH + GAP), y: TOP, width: WIDTH, height: HEIGHT };
}

export function buttonAt(point: Point): ButtonId | null {
  return BUTTONS.find((_, index) => isInside(point, buttonBox(index)))?.id ?? null;
}

/** What a button does at once. Skill, Spell and Item open a list instead, see menu.ts. */
export function choiceFor(button: 'attack' | 'flee'): Choice {
  return { type: button };
}

/** The standing hero with the smallest share of health. */
export function whoNeedsFood(state: FightState): Side {
  return whoNeedsIt(state, ({ health, maxHealth }) => health / maxHealth);
}

/** The standing hero with the least energy. */
export function whoNeedsEnergy(state: FightState): Side {
  return whoNeedsIt(state, ({ energy }) => energy);
}

function whoNeedsIt({ human, animal }: FightState, has: (hero: Hero) => number): Side {
  if (human.health === 0) return 'animal';
  if (animal.health === 0) return 'human';
  return has(human) <= has(animal) ? 'human' : 'animal';
}
