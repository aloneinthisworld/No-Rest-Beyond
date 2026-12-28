import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { canChoose, step, whyNot } from '../src/combat/step';
import type { Choice, FightEvent, FightState, Side } from '../src/combat/types';
import { PAIRS } from '../src/data/pairs';
import { SKILLS, SKILL_IDS } from '../src/data/skills';
import type { Learned, Rank, SkillId } from '../src/data/skills';
import { REFUSALS } from '../src/data/texts';
import { withEnergy } from './energy';

const ATTACK: Choice = { type: 'attack' };
/** Always the middle: no variation, no critical hit, and the enemy looks at the animal. */
const middle = () => 0.5;
const RANKS: Rank[] = [1, 2, 3];
const all = (rank: Rank) => Object.fromEntries(SKILL_IDS.map((id) => [id, rank])) as Learned;

function fightFor(id: SkillId, rank: Rank = 1, changes: Partial<FightState> = {}): FightState {
  const pair = Object.values(PAIRS).find((p) => Object.values(p).includes(SKILLS[id].hero))!;
  const fight = createFight({ ...pair, level: 1, enemyLevel: 5, skills: all(rank) });
  const turn: Side = SKILLS[id].hero === pair.human ? 'human' : 'animal';
  fight.enemy.plan = { type: 'hit', target: 'animal' };
  return { ...fight, turn, ...changes };
}
const use = (skill: SkillId, target?: Side): Choice => ({ type: 'skill', skill, ...(target && { target }) });

function play(start: FightState, ...choices: Choice[]) {
  let state = start;
  const events: FightEvent[] = [];
  for (const choice of choices) {
    const result = step(state, choice, middle);
    state = result.state;
    events.push(...result.events);
  }
  const hits = (from: string) => events.flatMap((e) => (e.type === 'damage' && e.from === from ? [e.amount] : []));
  const has = (type: FightEvent['type']) => events.some((e) => e.type === type);
  return { state, events, hits, has };
}

describe('every skill', () => {
  it.each(SKILL_IDS.flatMap((id) => RANKS.map((rank) => [id, rank] as const)))('%s at rank %i costs what it says, and not one less', (id, rank) => {
    const cost = SKILLS[id].energy[rank - 1];
    const fight = fightFor(id, rank);
    fight.human.health = fight.animal.health = 50;
    const choice = use(id, 'human');
    expect(canChoose(withEnergy(fight, cost - 1), choice)).toBe(false);
    const { events } = step(withEnergy(fight, cost), choice, middle);
    expect(events.length).toBeGreaterThan(0);
  });

  it('must be learned first', () => {
    const fight = createFight({ ...PAIRS.first, level: 1, enemyLevel: 1, skills: { slow: 1 } });
    expect(canChoose(fight, use('slow'))).toBe(true);
    expect(whyNot(fight, use('timeCut'))).toBe(REFUSALS.notYours);
  });
});

describe('hitting', () => {
  const first = (id: SkillId, side: string) => RANKS.map((rank) => play(fightFor(id, rank), use(id)).hits(side));
  it('Bite, Time Cut and Rift hit once, and harder with every rank', () => {
    expect(first('bite', 'animal')).toEqual([[18], [20], [22]]);
    expect(first('timeCut', 'human')).toEqual([[16], [18], [19]]);
    expect(first('rift', 'human')).toEqual([[18], [20], [22]]);
  });
  it('Scratch hits twice, and Gust is wind', () => {
    expect(first('scratch', 'animal')).toEqual([[10, 10], [11, 11], [12, 12]]);
    expect(first('gust', 'animal')).toEqual([[12], [13], [15]]);
  });
  it('the Breaks grow too', () => {
    expect(first('boneBreaker', 'animal')).toEqual([[26], [29], [31]]);
    expect(first('dive', 'animal')).toEqual([[26], [29], [31]]);
  });
});

describe('Shake', () => {
  const wounds = (rank: Rank) => {
    const { events, hits } = play(fightFor('shake', rank), use('shake'), ...Array(10).fill(ATTACK));
    return [hits('animal')[0], events.flatMap((e) => (e.type === 'bleed' ? [e.amount] : []))];
  };
  it('does 70% of Bite and then bleeds for 3 rounds, stronger at rank 2 and longer at rank 3', () => {
    expect(wounds(1)).toEqual([13, [5, 5, 5]]);
    expect(wounds(2)).toEqual([13, [5, 5, 5]]);
    expect(wounds(3)).toEqual([13, [5, 5, 5, 5]]);
  });
  it('grows with STR, and there rank 2 is seen', () => {
    const strong = (rank: Rank) => {
      const fight = fightFor('shake', rank);
      fight.animal.stats.str = 40;
      return play(fight, use('shake')).state.enemy.bleed.amount;
    };
    expect([strong(1), strong(2)]).toEqual([12, 13]);
  });
  it('can win the fight before the enemy acts', () => {
    const fight = fightFor('shake');
    fight.enemy.health = 15;
    const { state, hits } = play(fight, use('shake'));
    expect(state.result).toBe('won');
    expect(hits('enemy')).toEqual([]);
  });
});

describe('leading the enemy', () => {
  const enemyHits = (start: FightState, ...choices: Choice[]) =>
    play(start, ...choices).events.flatMap((e) => (e.type === 'damage' && e.from === 'enemy' ? [[e.to, e.amount]] : []));

  it('Bark: the enemy hits Rose, and weaker with every rank', () => {
    // 16 is a full hit of this enemy.
    expect(RANKS.map((rank) => enemyHits(fightFor('bark', rank), use('bark')))).toEqual([
      [['animal', 7]],
      [['animal', 6]],
      [['animal', 6]],
    ]);
  });
  it('Swap: the player chooses who is hit', () => {
    expect(enemyHits(fightFor('swap'), use('swap', 'human'), ATTACK)).toEqual([['human', 16]]);
    expect(enemyHits(fightFor('swap'), use('swap', 'animal'), ATTACK)).toEqual([['animal', 16]]);
    expect(enemyHits(fightFor('swap', 2), use('swap', 'human'), ATTACK)).toEqual([['human', 14]]);
    expect(enemyHits(fightFor('swap', 3), use('swap', 'human'), ATTACK)).toEqual([['human', 11]]);
  });
  it('Swap needs a target that stands', () => {
    const fight = fightFor('swap');
    expect(() => step(fight, use('swap'), middle)).toThrow();
    fight.animal.health = 0;
    expect(whyNot(fight, use('swap', 'animal'))).toBe(REFUSALS.fallen);
  });
  it('the openers weaken more with every rank', () => {
    expect(RANKS.map((rank) => enemyHits(fightFor('slow', rank), use('slow'), ATTACK)[0][1])).toEqual([8, 7, 6]);
    expect(RANKS.map((rank) => enemyHits(fightFor('fold', rank), use('fold'), ATTACK)[0][1])).toEqual([8, 7, 6]);
  });
  it('two ways to weaken one hit do not add up', () => {
    expect(enemyHits(fightFor('slow'), use('slow'), use('bark'))).toEqual([['animal', 7]]);
  });
  it('nobody can lead an enemy that has lost its turn', () => {
    const { state } = play(fightFor('stop'), use('stop'));
    expect(whyNot(state, use('bark'))).toBe(REFUSALS.noTurn);
  });
});

describe('protecting', () => {
  it('Tinker: a shield stops damage until it is used up, and grows with every rank', () => {
    const shield = (rank: Rank) => play(fightFor('tinker', rank), use('tinker', 'animal')).state.animal.shield;
    expect(RANKS.map(shield)).toEqual([18, 22, 25]);
    const { state, events } = play(fightFor('tinker'), use('tinker', 'human'), ATTACK, ATTACK, ATTACK);
    const hits = events.filter((e) => e.type === 'damage' && e.from === 'enemy');
    expect(hits).toMatchObject([
      { to: 'animal', amount: 16 },
      { to: 'animal', amount: 16 },
    ]);
    expect(state.human.shield).toBe(18);
    const both = play(fightFor('tinker'), use('tinker', 'animal'), ATTACK, ATTACK, ATTACK);
    expect(both.events.filter((e) => e.type === 'damage' && e.from === 'enemy')).toMatchObject([
      { amount: 0, stopped: 16 },
      { amount: 14, stopped: 2 },
    ]);
  });
  it('Shadow Step: the next hit misses, and the own next hit is critical', () => {
    const { state, has, hits } = play(fightFor('shadowStep'), use('shadowStep'), ATTACK, ATTACK);
    expect(has('dodged')).toBe(true);
    expect(hits('animal')).toEqual([17]);
    expect(state.animal.nextCritical).toBe(0);
    expect(play(fightFor('shadowStep', 3), use('shadowStep'), ATTACK, ATTACK).hits('animal')).toEqual([19]);
  });
  it('Shadow Step waits one round, and two from rank 2', () => {
    const waits = (rank: Rank) => {
      const fight = fightFor('shadowStep', rank);
      fight.enemy.plan = { type: 'hit', target: 'human' };
      return play(fight, use('shadowStep')).state.animal.hides;
    };
    expect(RANKS.map(waits)).toEqual([0, 1, 1]);
  });
});

describe('healing', () => {
  const weak = (id: SkillId, rank: Rank) => {
    const fight = fightFor(id, rank);
    fight.human.health = fight.animal.health = 20;
    fight.enemy.damage = 0;
    return fight;
  };
  it('Happy Dance heals both at once', () => {
    expect(RANKS.map((rank) => play(weak('happyDance', rank), use('happyDance')).state.human.health - 20)).toEqual([23, 26, 30]);
  });
  it('Cool Breeze heals both for three rounds', () => {
    const { events } = play(weak('coolBreeze', 1), use('coolBreeze'), ...Array(8).fill(ATTACK));
    expect(events.filter((e) => e.type === 'heal')).toHaveLength(6);
    const once = (rank: Rank) => play(weak('coolBreeze', rank), use('coolBreeze')).state.human.health - 20;
    expect(RANKS.map(once)).toEqual([9, 11, 12]);
  });
});

describe('two at once', () => {
  it('Borrowed Second: Rose acts twice, and then the enemy', () => {
    const one = play(fightFor('borrowedSecond'), use('borrowedSecond'), ATTACK);
    expect(one.state.turn).toBe('animal');
    expect(one.hits('enemy')).toEqual([]);
    const two = play(one.state, ATTACK);
    expect(two.state).toMatchObject({ turn: 'human', round: 2, again: false });
    expect(two.hits('enemy')).toHaveLength(1);
  });
  it('Window: the next hitting skill of Dexter hits twice, also in a later round', () => {
    const { hits, state } = play(fightFor('window'), use('window'), ATTACK, ATTACK, use('scratch'));
    expect(hits('animal')).toEqual([11, 10, 10, 10, 10]);
    expect(state.echo).toBe(false);
  });
  it('Window: a Break uses Open only once', () => {
    const { hits } = play(fightFor('fold'), use('fold'), ATTACK, use('window'), use('dive'));
    expect(hits('animal').slice(1)).toEqual([52, 26]);
  });
  it('both need a friend who stands, and Window does not wait twice', () => {
    for (const id of ['borrowedSecond', 'window'] as const) {
      const fight = fightFor(id);
      fight.animal.health = 0;
      expect(whyNot(fight, use(id))).toBe(REFUSALS.alone);
    }
    expect(whyNot(fightFor('window', 1, { echo: true }), use('window'))).toBe(REFUSALS.already);
  });
});
