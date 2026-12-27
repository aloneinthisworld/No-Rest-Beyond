import { HERO_HEIGHTS } from '../src/data/sizes';
import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import { AGAIN_BOX, BACK_BOX, BUTTONS, SPEED_BOX, buttonAt, buttonBox, whoNeedsFood } from '../src/ui/buttons';
import { describe as say } from '../src/ui/describe';
import { GAME_HEIGHT, GAME_WIDTH, fitScreen, toGame } from '../src/ui/screen';

const newFight = () =>
  createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, bag: { honeyBread: 2, mintTea: 0 } });
const middle = () => 0.5;

describe('the five buttons', () => {
  it('are in the order Attack, Skill, Spell, Item, Flee', () => {
    expect(BUTTONS.map((b) => b.label)).toEqual(['Attack', 'Skill', 'Spell', 'Item', 'Flee']);
  });

  it('are inside the screen and at least 48 pixels tall on a small phone', () => {
    const phone = fitScreen(667, 375);
    BUTTONS.forEach((_, index) => {
      const box = buttonBox(index);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(GAME_WIDTH);
      expect(box.y + box.height).toBeLessThanOrEqual(GAME_HEIGHT);
      expect((box.height * phone.height) / GAME_HEIGHT).toBeGreaterThanOrEqual(48);
    });
  });

  it('leave room for the speed button, which is as tall and on the screen', () => {
    expect(SPEED_BOX.height).toBe(buttonBox(0).height);
    expect(SPEED_BOX.x + SPEED_BOX.width).toBeLessThanOrEqual(GAME_WIDTH);
    expect(SPEED_BOX.y + SPEED_BOX.height).toBeLessThan(buttonBox(0).y);
  });

  it('are found by a touch in their middle, and not by a touch above them', () => {
    BUTTONS.forEach(({ id }, index) => {
      const box = buttonBox(index);
      expect(buttonAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 })).toBe(id);
      expect(buttonAt({ x: box.x + box.width / 2, y: box.y - 5 })).toBeNull();
    });
  });

  it('a touch is placed correctly when the game is smaller and moved', () => {
    const canvas = { x: 100, y: 20, width: 480, height: 270 };
    expect(toGame({ x: 340, y: 155 }, canvas)).toEqual({ x: 480, y: 270 });
  });
});

describe('what a button does', () => {
  it('food goes to the standing hero who needs it most', () => {
    const fight = newFight();
    fight.animal.health = 50;
    expect(whoNeedsFood(fight)).toBe('animal');
    fight.animal.health = 0;
    expect(whoNeedsFood(fight)).toBe('human');
  });
});

describe('the words on screen', () => {
  it('tell what the heroes did and what the enemy did', () => {
    const slow = step(newFight(), { type: 'skill', skill: 'slow' }, middle);
    expect(say(slow.events, slow.state)).toEqual(['The enemy is Open.']);
    const broken = step(slow.state, { type: 'skill', skill: 'boneBreaker' }, middle);
    expect(say(broken.events, broken.state)).toEqual([
      'Broken! Rose hits for 52.',
      'The enemy hits Viktor for 4.',
    ]);
  });
});

it('the buttons after a fight cover neither the animal nor the enemy', () => {
  // The animal stands around 330, and Rose is the widest: 479 x 400. The enemy begins at 670.
  for (const box of [AGAIN_BOX, BACK_BOX]) {
    expect(box.x).toBeGreaterThan(330 + (HERO_HEIGHTS.rose * 479) / 400 / 2);
    expect(box.x + box.width).toBeLessThan(670);
  }
});
