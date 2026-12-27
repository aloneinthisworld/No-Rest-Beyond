import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { SKILLS } from '../src/data/skills';
import type { SkillId } from '../src/data/skills';
import { MENU_SIZE, iconName, isButtonUsable, menuEntries, rowAt, rowBox } from '../src/ui/menu';
import { BUTTONS, buttonBox } from '../src/ui/buttons';
import { GAME_HEIGHT, fitScreen } from '../src/ui/screen';
import { withEnergy } from './energy';

const viktorsTurn = () => createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
const rosesTurn = () => ({ ...viktorsTurn(), turn: 'animal' as const });

describe('the skill menu', () => {
  it('shows only the skills of the hero whose turn it is, under the right button', () => {
    expect(menuEntries(viktorsTurn(), 'spell').map((e) => e.name)).toEqual(['Slow', 'Stop']);
    expect(menuEntries(viktorsTurn(), 'skill')).toEqual([]);
    expect(menuEntries(rosesTurn(), 'skill').map((e) => e.name)).toEqual(['Bone Breaker']);
    expect(menuEntries(rosesTurn(), 'spell').map((e) => e.name)).toEqual(['Happy Dance']);
  });

  it('shows how much energy is missing, and nothing when there is enough', () => {
    const missing = (energy: number) =>
      menuEntries(withEnergy(viktorsTurn(), energy), 'spell').map((e) => e.refusal);
    expect(missing(100)).toEqual([null, null]);
    expect(missing(60)).toEqual([null, null]);
    expect(missing(45)).toEqual([null, 'Needs 15 more']);
    expect(missing(10)).toEqual(['Needs 20 more', 'Needs 50 more']);
  });

  it('shows each skill with its own icon, and items without one', () => {
    expect(menuEntries(rosesTurn(), 'skill')[0].icon).toBe('icon_bonebreaker_rose');
    expect(menuEntries(viktorsTurn(), 'spell').map((e) => e.icon)).toEqual(['icon_slow_viktor', 'icon_stop_viktor']);
    expect(menuEntries(viktorsTurn(), 'item').every((e) => e.icon === null)).toBe(true);
  });

  it('has a painted icon for every skill of Rose and Viktor', () => {
    const painted = Object.keys(import.meta.glob('../public/art/icon_*.png')).map((path) => path.split('/').pop());
    for (const id of Object.keys(SKILLS) as SkillId[]) {
      if (['rose', 'viktor'].includes(SKILLS[id].hero)) expect(painted).toContain(`${iconName(id)}.png`);
    }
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
    expect(isButtonUsable(withEnergy(viktorsTurn(), 10), 'spell')).toBe(false);
    expect(isButtonUsable(viktorsTurn(), 'skill')).toBe(false);
    expect(isButtonUsable(viktorsTurn(), 'attack')).toBe(true);
  });
});

describe('the list under Item', () => {
  const withBag = (honeyBread: number, mintTea: number) => ({ ...viktorsTurn(), bag: { honeyBread, mintTea } });

  it('shows what is in the bag, how many are left, and who gets the bread', () => {
    const fight = withBag(4, 1);
    fight.animal.health = 40;
    const list = menuEntries(withEnergy(fight, 20), 'item');
    expect(list.map((e) => [e.name, e.side, e.refusal])).toEqual([
      ['Honey bread', '4 left', null],
      ['Mint tea', '1 left', null],
    ]);
    expect(list[0].effect).toContain('Rose');
    expect(list[0].choice).toEqual({ type: 'item', item: 'honeyBread', target: 'animal' });
  });

  it('leaves out what is used up, and says why something would be wasted', () => {
    expect(menuEntries(withBag(0, 0), 'item')).toEqual([]);
    expect(menuEntries(withBag(0, 2), 'item').map((e) => e.name)).toEqual(['Mint tea']);
    expect(menuEntries(withBag(1, 1), 'item').map((e) => e.refusal)).toEqual([
      'Already at full health.',
      'Energy is already full.',
    ]);
    expect(isButtonUsable(withBag(1, 1), 'item')).toBe(false);
  });
});

it('mint tea goes to the hero with less energy, and to the pair against a boss', () => {
  const setup = { human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, bag: { honeyBread: 0, mintTea: 1 } } as const;
  const [tea] = menuEntries(withEnergy(createFight(setup), 80, 20), 'item');
  expect(tea).toMatchObject({ effect: 'Gives Rose 40 energy.', choice: { target: 'animal' } });
  const [bossTea] = menuEntries(withEnergy(createFight({ ...setup, boss: true }), 20), 'item');
  expect(bossTea.effect).toBe('Gives the pair 40 energy.');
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
