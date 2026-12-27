import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step, whyNot } from '../src/combat/step';
import type { Choice, FightState, Side } from '../src/combat/types';
import { withEnergy } from './energy';

const ATTACK: Choice = { type: 'attack' };
const FLEE: Choice = { type: 'flee' };
const eat = (target: Side): Choice => ({ type: 'item', item: 'honeyBread', target });

/** Always the middle: no damage variation and no critical hit. */
const middle = () => 0.5;

/** Level 1: Viktor has 99 health and Rose 91. */
function newFight(changes: { boss?: boolean; bread?: number; viktor?: number; rose?: number } = {}) {
  const fight = createFight({
    human: 'viktor',
    animal: 'rose',
    level: 1,
    enemyLevel: 1,
    boss: changes.boss,
    bag: { honeyBread: changes.bread ?? 2, mintTea: 1 },
  });
  fight.human.health = changes.viktor ?? 40;
  fight.animal.health = changes.rose ?? 40;
  return fight;
}

describe('Item', () => {
  it('honey bread heals half of the full health and leaves the bag', () => {
    const { state, events } = step(newFight(), eat('human'), middle);
    expect(state.human.health).toBe(40 + 50);
    expect(state.bag.honeyBread).toBe(1);
    expect(events).toEqual([{ type: 'heal', to: 'human', amount: 50 }]);
  });

  it('a hero can give it to the friend', () => {
    const { state } = step(newFight(), eat('animal'), middle);
    expect(state.animal.health).toBe(40 + 46);
    expect(state.human.health).toBe(40);
  });

  it('uses the turn of that hero, and gives no energy', () => {
    const { state } = step(withEnergy(newFight(), 50), eat('human'), middle);
    expect(state.turn).toBe('animal');
    expect([state.human.energy, state.animal.energy]).toEqual([50, 50]);
  });

  it('never heals above full health, and the number on screen is the true one', () => {
    const { state, events } = step(newFight({ viktor: 90 }), eat('human'), middle);
    expect(state.human.health).toBe(99);
    expect(events).toEqual([{ type: 'heal', to: 'human', amount: 9 }]);
  });

  it('is refused with a reason when it would be wasted', () => {
    expect(whyNot(newFight({ bread: 0 }), eat('human'))).toBe('The bag has none left.');
    expect(whyNot(newFight({ viktor: 99 }), eat('human'))).toBe('Already at full health.');
    expect(whyNot(newFight({ rose: 0 }), eat('animal'))).toBe('This cannot wake a fallen friend.');
    expect(() => step(newFight({ bread: 0 }), eat('human'), middle)).toThrow();
  });

  it('mint tea gives one hero 40 energy, up to 100, and uses the turn', () => {
    const tea: Choice = { type: 'item', item: 'mintTea', target: 'human' };
    const { state, events } = step(withEnergy(newFight(), 30), tea, middle);
    expect([state.human.energy, state.animal.energy]).toEqual([70, 30]);
    expect(state.bag).toEqual({ honeyBread: 2, mintTea: 0 });
    expect(state.turn).toBe('animal');
    expect(events).toEqual([{ type: 'energy', to: 'human', amount: 40 }]);
    expect(step(withEnergy(newFight(), 85), tea, middle).events).toEqual([{ type: 'energy', to: 'human', amount: 15 }]);
    expect(whyNot(newFight(), tea)).toBe('Energy is already full.');
    expect(whyNot(state, tea)).toBe('The bag has none left.');
  });

  it('mint tea can go to the friend, but not to a fallen one', () => {
    const tea: Choice = { type: 'item', item: 'mintTea', target: 'animal' };
    const { state } = step(withEnergy(newFight(), 30), tea, middle);
    expect([state.human.energy, state.animal.energy]).toEqual([30, 70]);
    expect(whyNot(withEnergy(newFight({ rose: 0 }), 30), tea)).toBe('This cannot wake a fallen friend.');
  });

  it('against a boss mint tea fills the one bar of the pair', () => {
    const tea: Choice = { type: 'item', item: 'mintTea', target: 'human' };
    const { state } = step(withEnergy(newFight({ boss: true }), 30), tea, middle);
    expect([state.human.energy, state.animal.energy]).toEqual([70, 70]);
  });

  it('a fight without a bag has no food', () => {
    const fight = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
    expect(fight.bag).toEqual({ honeyBread: 0, mintTea: 0 });
  });
});

describe('Flee', () => {
  it('always works on an ordinary enemy, and the enemy does not hit back', () => {
    for (const turn of ['human', 'animal'] as const) {
      const { state, events } = step({ ...newFight(), turn }, FLEE, () => 0);
      expect(state.result).toBe('fled');
      expect(events).toEqual([{ type: 'fled' }]);
      expect(canChoose(state, ATTACK)).toBe(false);
    }
  });

  it('takes a fallen friend along, with 1 health', () => {
    const { state } = step(newFight({ rose: 0 }), FLEE, middle);
    expect(state.animal.health).toBe(1);
  });

  it('is refused by a boss, and the button can say why', () => {
    const boss = newFight({ boss: true });
    expect(canChoose(boss, FLEE)).toBe(false);
    expect(whyNot(boss, FLEE)).toBe('There is nowhere to run.');
    expect(() => step(boss, FLEE, middle)).toThrow();
  });
});

describe('the price of losing or fleeing', () => {
  it('is nothing: the fight reports no loss of XP or coins', () => {
    const fled = step(newFight(), FLEE, middle);
    const lost = step(newFight({ viktor: 1, rose: 0 }), ATTACK, middle);
    expect(lost.state.result).toBe('lost');
    for (const { state, events } of [fled, lost]) {
      expect(JSON.stringify([state, events])).not.toMatch(/xp|coin|copper/i);
    }
  });
});

describe('whyNot', () => {
  it('says how much energy is missing', () => {
    const fight: FightState = withEnergy(newFight(), 12);
    expect(whyNot(fight, { type: 'skill', skill: 'slow' })).toBe('Needs 18 more energy.');
  });

  it('says nothing when the choice is possible', () => {
    expect(whyNot(newFight(), ATTACK)).toBeNull();
    expect(whyNot(newFight(), eat('human'))).toBeNull();
    expect(whyNot(newFight(), FLEE)).toBeNull();
  });
});
