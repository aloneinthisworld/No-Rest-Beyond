import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { SKILLS } from '../src/data/skills';
import { MENU_SIZE, isButtonUsable, menuEntries, rowAt, rowBox } from '../src/ui/menu';
import { BUTTONS, buttonBox } from '../src/ui/buttons';
import { GAME_HEIGHT, fitScreen } from '../src/ui/screen';

const viktorsTurn = () => createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
const rosesTurn = () => ({ ...viktorsTurn(), turn: 'animal' as const });

describe('the skill menu', () => {
  it('shows only the skills of the hero whose turn it is, under the right button', () => {
    expect(menuEntries(viktorsTurn(), 'spell').map((e) => e.id)).toEqual(['slow', 'stop']);
    expect(menuEntries(viktorsTurn(), 'skill')).toEqual([]);
    expect(menuEntries(rosesTurn(), 'skill').map((e) => e.id)).toEqual(['boneBreaker']);
    expect(menuEntries(rosesTurn(), 'spell')).toEqual([]);
  });

  it('shows how much energy is missing, and nothing when there is enough', () => {
    const missing = (energy: number) =>
      menuEntries({ ...viktorsTurn(), energy }, 'spell').map((e) => e.missing);
    expect(missing(100)).toEqual([0, 0]);
    expect(missing(60)).toEqual([0, 0]);
    expect(missing(45)).toEqual([0, 15]);
    expect(missing(10)).toEqual([20, 50]);
  });

  it('never needs more than five rows, and every skill has one short sentence', () => {
    for (const { hero, button } of Object.values(SKILLS)) {
      const same = Object.values(SKILLS).filter((s) => s.hero === hero && s.button === button);
      expect(same.length).toBeLessThanOrEqual(MENU_SIZE);
    }
    for (const { effect } of Object.values(SKILLS)) {
      expect(effect).toMatch(/^[A-Z].*\.$/);
      expect(effect.length).toBeLessThanOrEqual(48);
    }
  });

  it('dims a button when nothing under it can be used', () => {
    expect(isButtonUsable(viktorsTurn(), 'spell')).toBe(true);
    expect(isButtonUsable({ ...viktorsTurn(), energy: 10 }, 'spell')).toBe(false);
    expect(isButtonUsable(viktorsTurn(), 'skill')).toBe(false);
    expect(isButtonUsable(viktorsTurn(), 'attack')).toBe(true);
  });
});

describe('the rows of the menu', () => {
  it('are at least 48 pixels tall on a small phone, on the screen, and above the buttons', () => {
    const phone = fitScreen(667, 375);
    for (let count = 1; count <= MENU_SIZE; count++) {
      for (let row = 0; row < count; row++) {
        const box = rowBox(row, count);
        expect((box.height * phone.height) / GAME_HEIGHT).toBeGreaterThanOrEqual(48);
        expect(box.y).toBeGreaterThanOrEqual(0);
        BUTTONS.forEach((_, i) => expect(box.y + box.height).toBeLessThanOrEqual(buttonBox(i).y));
      }
    }
  });

  it('are found by a touch in their middle, and a touch outside finds none', () => {
    for (let row = 0; row < 2; row++) {
      const box = rowBox(row, 2);
      expect(rowAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, 2)).toBe(row);
    }
    const top = rowBox(0, 2);
    expect(rowAt({ x: top.x + 10, y: top.y - 5 }, 2)).toBeNull();
    expect(rowAt({ x: top.x + top.width + 5, y: top.y + 10 }, 2)).toBeNull();
  });
});
