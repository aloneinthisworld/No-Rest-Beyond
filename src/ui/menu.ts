import { priceOf, whyNot } from '../combat/step';
import type { Choice, FightState } from '../combat/types';
import { ITEMS, ITEM_IDS } from '../data/items';
import { SKILLS, SKILL_IDS, needsTarget } from '../data/skills';
import type { SkillId } from '../data/skills';
import { HERO_NAMES, MENU_TEXTS } from '../data/texts';
import { choiceFor, whoNeeds } from './buttons';
import type { ButtonId } from './buttons';
import { COLORS, fillBox, text } from './draw';
import { icon as drawIcon, panel } from './kit';
import { isInside } from './screen';
import type { Box, Point } from './screen';

/** The buttons that open a list instead of acting at once. */
export type MenuId = 'skill' | 'spell' | 'item';

export interface MenuEntry {
  name: string;
  /** One short sentence. */
  effect: string;
  /** On the right: the cost, or how many are left. */
  side: string;
  /** The name of the painted icon, or null while this kind of entry has none. */
  icon: string | null;
  /** Null for the row that turns the page. */
  choice: Choice | null;
  /** The player still has to say for whom. */
  asks: SkillId | null;
  /** Why it cannot be used now, or null. */
  refusal: string | null;
}

export const MENU_SIZE = 5;

// On a small phone the game is drawn at about 0.7 of its size, so 70 stays above 48 pixels.
const ROW_HEIGHT = 70;
// The energy bars below the list and the enemy on the right both stay visible.
const LEFT = 14;
const WIDTH = 620;
const BOTTOM = 388;
const PADDING = 26;
/** The frame reaches this far over the first and the last row. */
const FRAME = 6;
const ICON = 54;
const ICON_GAP = 14;

export function isMenu(button: ButtonId): button is MenuId {
  return button === 'skill' || button === 'spell' || button === 'item';
}

/** What the hero whose turn it is has under this button. */
export function menuEntries(state: FightState, menu: MenuId): MenuEntry[] {
  return menu === 'item' ? itemEntries(state) : skillEntries(state, menu);
}

function skillEntries(state: FightState, menu: 'skill' | 'spell'): MenuEntry[] {
  const hero = state[state.turn];
  return SKILL_IDS
    .filter((id) => hero.skills[id] && SKILLS[id].button === menu)
    .map((id) => {
      const { name, effect } = SKILLS[id];
      const energy = priceOf(hero, id);
      const missing = energy - hero.energy;
      const choice: Choice = { type: 'skill', skill: id };
      return {
        name,
        effect,
        side: MENU_TEXTS.cost(energy),
        icon: iconName(id),
        choice,
        asks: needsTarget(id) ? id : null,
        refusal: missing > 0 ? MENU_TEXTS.missing(missing) : whyNot(state, choice),
      };
    });
}

/** For whom? One row for each hero of the pair. */
export function targetEntries(state: FightState, skill: SkillId): MenuEntry[] {
  return (['human', 'animal'] as const).map((target) => {
    const { id, health, maxHealth } = state[target];
    const choice: Choice = { type: 'skill', skill, target };
    return {
      name: HERO_NAMES[id],
      effect: MENU_TEXTS.targets[SKILLS[skill].kind === 'swap' ? 'swap' : 'shield'],
      side: MENU_TEXTS.health(health, maxHealth),
      icon: iconName(skill),
      choice,
      asks: null,
      refusal: whyNot(state, choice),
    };
  });
}

/** Like icon_bonebreaker_rose: the skill and its hero. */
export function iconName(skill: SkillId): string {
  return `icon_${skill.toLowerCase()}_${SKILLS[skill].hero}`;
}

function itemEntries(state: FightState): MenuEntry[] {
  return ITEM_IDS
    .filter((id) => state.bag[id])
    .map((id) => {
      const isDrink = ITEMS[id].kind === 'drink';
      const target = whoNeeds(state, id);
      const who = isDrink && state.merged ? MENU_TEXTS.pair : HERO_NAMES[state[target].id];
      const choice: Choice = { type: 'item', item: id, target };
      return {
        name: ITEMS[id].name,
        effect: ITEMS[id].effect(who),
        side: MENU_TEXTS.left(state.bag[id]!),
        icon: null,
        choice,
        asks: null,
        refusal: whyNot(state, choice),
      };
    });
}

/** At most five rows at once. A longer list gets pages, and its last row turns them. */
export function pageOf(entries: MenuEntry[], page: number): MenuEntry[] {
  if (entries.length <= MENU_SIZE) return entries;
  const size = MENU_SIZE - 1;
  const pages = Math.ceil(entries.length / size);
  const start = (page % pages) * size;
  const more: MenuEntry = {
    name: MENU_TEXTS.more,
    effect: '',
    side: MENU_TEXTS.page((page % pages) + 1, pages),
    icon: null,
    choice: null,
    asks: null,
    refusal: null,
  };
  return [...entries.slice(start, start + size), more];
}

/** A menu button is usable when at least one entry under it is. */
export function isButtonUsable(state: FightState, button: ButtonId): boolean {
  if (isMenu(button)) return menuEntries(state, button).some(({ refusal }) => refusal === null);
  return whyNot(state, choiceFor(button)) === null;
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
  if (entries.length === 0) return;
  const top = rowBox(0, entries.length);
  panel(ctx, { ...top, y: top.y - FRAME, height: entries.length * ROW_HEIGHT + 2 * FRAME });
  entries.forEach(({ name, effect, side, icon, refusal }, row) => {
    const box = rowBox(row, entries.length);
    const usable = refusal === null;
    const color = usable ? COLORS.bone : COLORS.dim;
    const start = box.x + PADDING;
    const left = icon ? start + ICON + ICON_GAP : start;
    const right = box.x + box.width - PADDING;

    if (row > 0) fillBox(ctx, { x: start, y: box.y, width: right - start, height: 1 }, COLORS.edge);
    if (icon) {
      ctx.save();
      if (!usable) ctx.globalAlpha = 0.45;
      drawIcon(ctx, { x: start, y: box.y + (box.height - ICON) / 2, width: ICON, height: ICON }, icon);
      ctx.restore();
    }
    text(ctx, name, left, box.y + 24, 25, color, 'left');
    text(ctx, effect, left, box.y + 51, 18, color, 'left');
    text(ctx, side, right, box.y + 24, 20, color, 'right');
    if (refusal) text(ctx, refusal, right, box.y + 51, 18, COLORS.danger, 'right');
  });
}
