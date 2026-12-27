import { whyNot } from '../combat/step';
import type { FightState } from '../combat/types';
import { SKILLS } from '../data/skills';
import type { Skill, SkillId } from '../data/skills';
import { MENU_TEXTS } from '../data/texts';
import { choiceFor } from './buttons';
import type { ButtonId } from './buttons';
import { COLORS, fillBox, text } from './draw';
import { isInside } from './screen';
import type { Box, Point } from './screen';

/** The two buttons that open a list instead of acting at once. */
export type MenuId = 'skill' | 'spell';

export interface MenuEntry {
  id: SkillId;
  skill: Skill;
  /** The energy that is still missing. 0 when there is enough. */
  missing: number;
}

export const MENU_SIZE = 5;

// On a small phone the game is drawn at about 0.7 of its size, so 70 stays above 48 pixels.
const ROW_HEIGHT = 70;
// The energy bar below the list and the enemy's plan on the right both stay visible.
const LEFT = 14;
const WIDTH = 560;
const BOTTOM = 394;
const PADDING = 18;

export function isMenu(button: ButtonId): button is MenuId {
  return button === 'skill' || button === 'spell';
}

/** What the hero whose turn it is has under this button. */
export function menuEntries(state: FightState, menu: MenuId): MenuEntry[] {
  const hero = state[state.turn].id;
  return (Object.keys(SKILLS) as SkillId[])
    .map((id) => ({ id, skill: SKILLS[id] }))
    .filter(({ skill }) => skill.hero === hero && skill.button === menu)
    .map((entry) => ({ ...entry, missing: Math.max(0, entry.skill.energy - state.energy) }));
}

/** A menu button is usable when at least one entry under it is. */
export function isButtonUsable(state: FightState, button: ButtonId): boolean {
  if (isMenu(button)) return menuEntries(state, button).some(({ missing }) => missing === 0);
  return whyNot(state, choiceFor(state, button)) === null;
}

export function rowBox(row: number, count: number): Box {
  return { x: LEFT, y: BOTTOM - (count - row) * ROW_HEIGHT, width: WIDTH, height: ROW_HEIGHT };
}

/** The row under a touch, or null when the touch is outside the list. */
export function rowAt(point: Point, count: number): number | null {
  for (let row = 0; row < count; row++) {
    if (isInside(point, rowBox(row, count))) return row;
  }
  return null;
}

export function drawMenu(ctx: CanvasRenderingContext2D, entries: MenuEntry[]): void {
  entries.forEach(({ skill, missing }, row) => {
    const box = rowBox(row, entries.length);
    const usable = missing === 0;
    const color = usable ? COLORS.bone : COLORS.dim;
    const left = box.x + PADDING;
    const right = box.x + box.width - PADDING;

    fillBox(ctx, box, usable ? COLORS.panel : COLORS.panelDim);
    ctx.strokeStyle = COLORS.edge;
    ctx.lineWidth = 2;
    ctx.strokeRect(box.x + 1, box.y + 1, box.width - 2, box.height - 2);
    text(ctx, skill.name, left, box.y + 24, 25, color, 'left');
    text(ctx, skill.effect, left, box.y + 51, 18, color, 'left');
    text(ctx, MENU_TEXTS.cost(skill.energy), right, box.y + 24, 20, color, 'right');
    if (!usable) text(ctx, MENU_TEXTS.missing(missing), right, box.y + 51, 18, COLORS.danger, 'right');
  });
}
