import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import { BUTTONS, buttonAt, buttonBox, choiceFor } from '../src/ui/buttons';
import { describe as say } from '../src/ui/describe';
import { GAME_HEIGHT, GAME_WIDTH, fitScreen, toGame } from '../src/ui/screen';

const newFight = () =>
  createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, bag: { honeyBread: 2 } });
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
  it('Spell is Slow for Viktor, and Skill is Bone Breaker for Rose', () => {
    const fight = newFight();
    expect(choiceFor(fight, 'spell')).toEqual({ type: 'skill', skill: 'slow' });
    expect(choiceFor(fight, 'skill')).toBeNull();
    const rose = { ...fight, turn: 'animal' as const };
    expect(choiceFor(rose, 'skill')).toEqual({ type: 'skill', skill: 'boneBreaker' });
    expect(choiceFor(rose, 'spell')).toBeNull();
  });

  it('Item goes to the standing hero who needs it most', () => {
    const fight = newFight();
    fight.animal.health = 50;
    expect(choiceFor(fight, 'item')).toMatchObject({ target: 'animal' });
    fight.animal.health = 0;
    expect(choiceFor(fight, 'item')).toMatchObject({ target: 'human' });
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
