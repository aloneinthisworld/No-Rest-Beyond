import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { seededRandom } from '../src/combat/random';
import { step } from '../src/combat/step';
import type { Choice, FightState } from '../src/combat/types';
import { describeLoss } from '../src/ui/describe';
import { drawFight } from '../src/ui/fight';
import { newShow } from '../src/ui/show';
import { START } from '../src/save/settings';

const ATTACK: Choice = { type: 'attack' };
const middle = () => 0.5;

function bossFight(): FightState {
  return createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1, boss: true });
}

describe('after a lost fight', () => {
  it('says which hit brought each hero down, in order', () => {
    let state = bossFight();
    state.round = 3;
    state.turn = 'animal';
    state.human.health = 20;
    state.animal.health = 5;
    state.enemy.plan = { type: 'bigAttack', target: 'human' };
    // The rolls give no variation. The last one of the first round picks Rose as the next target.
    state = step(state, ATTACK, middle).state;
    expect(state.result).toBe('fighting');
    state = step(state, ATTACK, middle).state;
    expect(state.result).toBe('lost');
    expect(describeLoss(state)).toEqual([
      'Round 3: the big attack of the boss hit Viktor for 41.',
      'Round 4: the boss hit Rose for 17.',
    ]);
  });

  it('says when it was a critical hit, and names a real enemy', () => {
    const state = createFight({ human: 'viktor', animal: 'rose', level: 1, enemy: 'thornBoar' });
    state.turn = 'animal';
    state.human.health = 1;
    state.animal.health = 0;
    // Alone, Viktor acts and then the boar. Variation 0.5 is the middle, and 0 is a critical hit.
    const rolls = [0.5, 0.5, 0.5, 0];
    const lost = step({ ...state, turn: 'human' }, ATTACK, () => rolls.shift() ?? 0.5).state;
    expect(describeLoss(lost)).toEqual(['Round 1: the Thorn Boar hit Viktor for 12. Critical!']);
  });

  it('always has one line for each hero', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const random = seededRandom(seed);
      let state = bossFight();
      while (state.result === 'fighting') state = step(state, ATTACK, random).state;
      expect(state.result).toBe('lost');
      expect(describeLoss(state)).toHaveLength(2);
    }
  });
});

it('no hit ever misses, neither of a hero nor of the enemy', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const random = seededRandom(seed);
    let state = bossFight();
    while (state.result === 'fighting') {
      const { state: next, events } = step(state, ATTACK, random);
      const heroHits = events.filter((e) => e.type === 'damage' && e.from !== 'enemy');
      expect(heroHits).toHaveLength(1);
      for (const event of events) if (event.type === 'damage') expect(event.amount).toBeGreaterThan(0);
      state = next;
    }
  }
});

it('two critical hits fit on the screen, below the bars and away from the big words', () => {
  for (const boss of [false, true]) {
    let state = createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 4, boss });
    const fall = { round: 12, amount: 50, big: true, critical: true };
    state = { ...state, result: 'lost', falls: [{ who: 'human', ...fall }, { who: 'animal', ...fall }] };
    const words: [string, number][] = [];
    const get = (_: object, name: string) => (name === 'fillText' ? (said: string, _x: number, y: number) => words.push([said, y]) : () => 0);
    drawFight(new Proxy({}, { get, set: () => true }) as unknown as CanvasRenderingContext2D, state, [], null, newShow(), START);
    const lines = words.filter(([said]) => /^Round|^Critical/.test(said)).map(([, y]) => y);
    expect(lines.length).toBeGreaterThanOrEqual(2);
    for (const y of lines) {
      expect(y).toBeGreaterThan(445);
      expect(y).toBeLessThan(540);
    }
  }
});
