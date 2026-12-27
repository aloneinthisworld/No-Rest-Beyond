import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { canChoose, step } from '../src/combat/step';
import type { Choice } from '../src/combat/types';
import { HERO_NAMES } from '../src/data/texts';
import { isPulsing, planWords } from '../src/ui/plan';

const newFight = (boss: boolean) =>
  createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss });

describe('the sign above the enemy', () => {
  it('says who will be hit', () => {
    const fight = newFight(false);
    expect(planWords(fight)).toBe('Hit Viktor');
    fight.enemy.plan = { type: 'hit', target: 'animal' };
    expect(planWords(fight)).toBe('Hit Rose');
    expect(isPulsing(fight)).toBe(false);
  });

  it('shows the big attack differently, and only that one pulses', () => {
    const fight = newFight(true);
    fight.enemy.plan = { type: 'bigAttack', target: 'animal' };
    expect(planWords(fight)).toBe('BIG HIT Rose');
    expect(isPulsing(fight)).toBe(true);
    expect(isPulsing({ ...fight, result: 'won' })).toBe(false);
  });

  it('says when Stop took the turn away', () => {
    const { state } = step(newFight(true), { type: 'skill', skill: 'stop' }, () => 0.5);
    expect(planWords(state)).toBe('Loses its turn');
  });

  it('is true in every round of 500 fights with random choices', () => {
    const choices: Choice[] = [
      { type: 'attack' },
      { type: 'skill', skill: 'slow' },
      { type: 'skill', skill: 'stop' },
      { type: 'skill', skill: 'boneBreaker' },
    ];
    let checked = 0;
    for (let seed = 0; seed < 500; seed++) {
      const random = seededRandom(seed);
      let state = newFight(seed % 2 === 0);
      while (state.result === 'fighting') {
        const possible = choices.filter((choice) => canChoose(state, choice));
        const choice = possible[Math.floor(random() * possible.length)];
        // Stop may change the plan of this turn, and then the sign says so at once.
        const words = choice.type === 'skill' && choice.skill === 'stop' ? 'Loses its turn' : planWords(state);
        const { state: next, events } = step(state, choice, random);
        const hit = events.find((e) => e.type === 'damage' && e.from === 'enemy');
        if (hit?.type === 'damage' && hit.to !== 'enemy') {
          const big = events.some((e) => e.type === 'bigAttack');
          expect(words).toBe(`${big ? 'BIG HIT' : 'Hit'} ${HERO_NAMES[state[hit.to].id]}`);
          checked++;
        } else if (next.round > state.round) {
          expect(words).toBe('Loses its turn');
          checked++;
        }
        state = next;
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });
});
