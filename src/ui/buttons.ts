import type { Choice, FightState, Side } from '../combat/types';
import { SKILLS } from '../data/skills';
import type { SkillId } from '../data/skills';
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

/** On the title screen. The boss fight is there only for testing. */
export const START_BOX: Box = { x: 190, y: 330, width: 280, height: HEIGHT };
export const START_BOSS_BOX: Box = { x: 490, y: 330, width: 280, height: HEIGHT };

/** After a fight, between the heroes and the enemy, away from the five buttons so that a fast
 *  second tap does not start a new fight. */
export const AGAIN_BOX: Box = { x: 430, y: 220, width: 220, height: HEIGHT };

export function buttonBox(index: number): Box {
  return { x: GAP + index * (WIDTH + GAP), y: TOP, width: WIDTH, height: HEIGHT };
}

export function buttonAt(point: Point): ButtonId | null {
  return BUTTONS.find((_, index) => isInside(point, buttonBox(index)))?.id ?? null;
}

/** What a button does now, or null when the hero has nothing under it yet. */
export function choiceFor(state: FightState, button: ButtonId): Choice | null {
  switch (button) {
    case 'attack':
      return { type: 'attack' };
    case 'flee':
      return { type: 'flee' };
    case 'item':
      return { type: 'item', item: 'honeyBread', target: whoNeedsFood(state) };
    case 'skill':
    case 'spell': {
      // Only the first one for now. The list to choose from comes in step 28.
      const hero = state[state.turn].id;
      const ids = Object.keys(SKILLS) as SkillId[];
      const first = ids.find((id) => SKILLS[id].hero === hero && SKILLS[id].button === button);
      return first ? { type: 'skill', skill: first } : null;
    }
  }
}

/** The standing hero with the smallest share of health. */
function whoNeedsFood(state: FightState): Side {
  const share = (side: Side) => state[side].health / state[side].maxHealth;
  if (share('human') === 0) return 'animal';
  if (share('animal') === 0) return 'human';
  return share('human') <= share('animal') ? 'human' : 'animal';
}
