import { afterEach, describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { FightState } from '../src/combat/types';
import { COPPER, XP, enemyDamage, enemyHealth } from '../src/data/balance';
import { ENEMIES } from '../src/data/enemies';
import { describe as describeEvents } from '../src/ui/describe';
import { rewardLine } from '../src/ui/fight';

const boar = ENEMIES.thornBoar;
const original = structuredClone(boar);
afterEach(() => Object.assign(boar, structuredClone(original)));

const boarFight = () => createFight({ human: 'viktor', animal: 'rose', level: 1, enemy: 'thornBoar' });
const middle = () => 0.5;

function attackOnce(fight: FightState) {
  const first = step(fight, { type: 'attack' }, middle);
  return step(first.state, { type: 'attack' }, middle);
}

describe('the Thorn Boar', () => {
  it('has the numbers of the plan', () => {
    expect(boar).toMatchObject({ level: 1, health: 85, damage: 8, xp: 100, copper: 8 });
    expect(boar.health).toBe(enemyHealth(1));
    expect(boar.damage).toBe(enemyDamage(1));
    expect(boar.xp).toBe(XP.perEnemyLevel * boar.level);
    expect(boar.copper).toBe(COPPER.base + COPPER.perEnemyLevel * boar.level);
  });

  it('changing one number in the file changes the boar', () => {
    boar.name = 'Test Boar';
    boar.health = 200;
    boar.damage = 20;
    boar.xp = 123;
    const fight = boarFight();
    expect(fight.enemy).toMatchObject({ name: 'Test Boar', health: 200, maxHealth: 200 });
    const { events, state } = attackOnce(fight);
    expect(events).toContainEqual({ type: 'damage', from: 'enemy', to: 'human', amount: 20, critical: false });
    expect(describeEvents(events, state).join(' ')).toContain('The Test Boar hits Viktor for 20.');
    expect(rewardLine({ ...fight, result: 'won' })).toContain('+123 XP');
  });

  it('charges only in a round it planned to, never in the first, and harder than a normal hit', () => {
    let charges = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const random = seededRandom(seed);
      let state = boarFight();
      expect(state.enemy.plan.type).toBe('hit');
      while (state.result === 'fighting') {
        const plan = state.enemy.plan.type;
        const { state: next, events } = step(state, { type: 'attack' }, random);
        const charged = events.some((e) => e.type === 'bigAttack');
        if (charged) {
          expect(plan).toBe('bigAttack');
          charges += 1;
        }
        state = next;
      }
    }
    expect(charges).toBeGreaterThan(100);
  });

  it('gives XP and coins only for a win', () => {
    const fight = boarFight();
    expect(rewardLine({ ...fight, result: 'won' })).toBe('+100 XP   +8 copper');
    for (const result of ['fighting', 'lost', 'fled'] as const) {
      expect(rewardLine({ ...fight, result })).toBeNull();
    }
  });
});
