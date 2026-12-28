import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { FightSetup } from '../src/combat/fight';
import { step, whyNot } from '../src/combat/step';
import type { Choice, FightEvent, FightState, Side } from '../src/combat/types';
import { ITEMS } from '../src/data/items';
import type { ItemId } from '../src/data/items';
import { PAIRS } from '../src/data/pairs';
import type { Trick } from '../src/data/tricks';
import { describeLoss } from '../src/ui/describe';

const ATTACK: Choice = { type: 'attack' };
/** Always the middle. Chances of more than a half come true. */
const middle = () => 0.5;

function fightWith(tricks: Trick[], setup: Partial<FightSetup> = {}): FightState {
  const fight = createFight({ ...PAIRS.first, level: 1, enemyLevel: 5, ...setup } as FightSetup);
  fight.enemy.tricks = tricks;
  return fight;
}
function play(start: FightState, choices: Choice[], random = middle) {
  let state = start;
  const events: FightEvent[] = [];
  for (const choice of choices) {
    const result = step(state, choice, random);
    state = result.state;
    events.push(...result.events);
  }
  const of = <T extends FightEvent['type']>(type: T) => events.filter((e) => e.type === type) as (FightEvent & { type: T })[];
  return { state, events, of, hits: of('damage').filter((e) => e.to === 'enemy').map((e) => e.amount) };
}
const ROUND = [ATTACK, ATTACK];
const use = (skill: 'slow' | 'boneBreaker'): Choice => ({ type: 'skill', skill });

describe('the tricks of enemies', () => {
  it('armor: takes less until it is Open', () => {
    const fight = fightWith([{ type: 'armor', share: 0.5 }]);
    expect(play(fight, ROUND).hits).toEqual([6, 6]);
    expect(play(fight, [use('slow'), ATTACK]).hits).toEqual([11]);
    expect(play(fight, [use('slow'), use('boneBreaker')]).hits).toEqual([52]);
  });

  it('dodge: the first hits miss, and a Break that misses leaves it Open', () => {
    const fight = fightWith([]);
    fight.enemy.dodges = 1;
    const { hits, of, state } = play(fight, [use('slow'), use('boneBreaker')]);
    expect(hits).toEqual([]);
    expect(of('dodged')).toEqual([{ type: 'dodged', who: 'enemy' }]);
    expect(state.enemy.open).toBe(true);
    expect(play(fight, ROUND).hits).toEqual([11]);
  });

  it('poison: a hit costs health for some rounds, and never more than it says', () => {
    const { of } = play(fightWith([{ type: 'poison', chance: 0.6, amount: 4, rounds: 3 }]), [...ROUND, ...ROUND]);
    expect(of('poisoned')).toHaveLength(2);
    // Both hits go to different heroes: the first is ill for two rounds here, the second for one.
    expect(of('poison').map((e) => e.amount)).toEqual([4, 4, 4]);
    expect(play(fightWith([{ type: 'poison', chance: 0.4, amount: 4, rounds: 3 }]), ROUND).of('poisoned')).toEqual([]);
  });

  it('poison can end the fight, and the player reads why', () => {
    const fight = fightWith([]);
    fight.animal.health = 0;
    fight.human.health = 30;
    fight.human.poison = { amount: 14, rounds: 2 };
    const { state } = play(fight, [ATTACK]);
    expect(state.result).toBe('lost');
    expect(describeLoss(state)).toEqual(['Round 1: Viktor fell to the poison.']);
  });

  it('heal: gets health back in each round, never too much', () => {
    const { state, of } = play(fightWith([{ type: 'heal', amount: 5 }]), ROUND);
    expect(of('heal')).toEqual([{ type: 'heal', to: 'enemy', amount: 5 }]);
    expect(state.enemy.health).toBe(state.enemy.maxHealth - 22 + 5);
  });

  it('stealEnergy: a hit takes energy', () => {
    const { state } = play(fightWith([{ type: 'stealEnergy', amount: 30 }]), ROUND);
    expect(state.human.energy).toBe(80);
  });

  it('stealItem: takes something, and the pair gets it back in the end', () => {
    const fight = fightWith([{ type: 'stealItem', chance: 0.6 }], { bag: { honeyBread: 1 } });
    const { state } = play(fight, ROUND);
    expect(state.bag.honeyBread).toBe(0);
    expect(state.stolen).toEqual(['honeyBread']);
    expect(play(state, [{ type: 'flee' }]).state.bag.honeyBread).toBe(1);
  });

  it('weakest: goes for the friend with less health', () => {
    const fight = fightWith([{ type: 'weakest' }]);
    fight.human.health = 50;
    expect(play(fight, ROUND).state.enemy.plan).toMatchObject({ target: 'human' });
    expect(play({ ...fight, animal: { ...fight.animal, health: 20 } }, ROUND).state.enemy.plan).toMatchObject({ target: 'animal' });
  });

  it('twice: hits two times in one round, and Stop takes both away', () => {
    const { state } = play(fightWith([{ type: 'twice', chance: 0.6 }]), ROUND);
    expect(state.enemy.plan).toMatchObject({ second: 'animal' });
    const enemyHits = (choices: Choice[]) => play(state, choices).of('damage').filter((e) => e.from === 'enemy');
    expect(enemyHits(ROUND)).toHaveLength(2);
    expect(enemyHits([{ type: 'skill', skill: 'stop' }, ATTACK])).toHaveLength(0);
  });

  it('name: the next skill of that hero costs more, and only the next', () => {
    const { state } = play(fightWith([{ type: 'name', energy: 20 }]), ROUND);
    expect([state.human.named, state.animal.named]).toEqual([0, 20]);
    const after = play(state, [ATTACK, use('boneBreaker')]);
    expect(after.state.animal.energy).toBe(100 - 65 + 10);
  });

  it('they can be put together', () => {
    const { of } = play(fightWith([{ type: 'heal', amount: 5 }, { type: 'poison', chance: 1, amount: 4, rounds: 3 }]), ROUND);
    expect([of('heal').length, of('poison').length]).toEqual([1, 1]);
  });
});

describe('stone', () => {
  it('a hero of stone cannot act, and both together let the enemy act again', () => {
    const fight = fightWith([]);
    fight.animal.stone = 2;
    const one = play(fight, [ATTACK]);
    expect(one.state).toMatchObject({ turn: 'human', round: 2 });
    const both = fightWith([]);
    both.human.stone = both.animal.stone = 3;
    both.human.stone = 2;
    const { state } = step({ ...both, turn: 'human' }, ATTACK, middle);
    expect(state).toMatchObject({ turn: 'human', round: 3 });
  });
});

describe('all eight foods', () => {
  const eat = (item: ItemId, target: Side = 'human'): Choice => ({ type: 'item', item, target });
  const hungry = (item: ItemId, pair: 'first' | 'second' = 'first') => {
    const fight = createFight({ ...PAIRS[pair], level: 1, enemyLevel: 5, bag: { [item]: 2 } });
    fight.human.health = fight.animal.health = 10;
    fight.human.energy = 20;
    return fight;
  };
  const healed = (item: ItemId, target: Side, pair?: 'first' | 'second') =>
    step(hungry(item, pair), eat(item, target), middle).events.flatMap((e) => (e.type === 'heal' ? [e.amount] : []));

  it('fish and bone give 30%, and 40% to the one who loves them', () => {
    expect([healed('driedFish', 'animal'), healed('meatyBone', 'animal')]).toEqual([[27], [36]]);
    expect([healed('driedFish', 'animal', 'second'), healed('meatyBone', 'animal', 'second')]).toEqual([[35], [26]]);
  });
  it('bread gives half to one, stew a quarter to both', () => {
    expect(healed('honeyBread', 'human')).toEqual([50]);
    expect(healed('villageStew', 'human')).toEqual([25, 23]);
  });
  it('tea gives energy', () => {
    expect(step(hungry('mintTea'), eat('mintTea'), middle).state.human.energy).toBe(60);
  });
  it('herbs take Poison, Bleed and Stone away, and are not wasted', () => {
    const fight = hungry('bitterHerbs');
    expect(whyNot(fight, eat('bitterHerbs', 'animal'))).not.toBeNull();
    fight.animal.stone = 2;
    fight.animal.poison = fight.animal.bleed = { amount: 3, rounds: 2 };
    const { state } = step(fight, eat('bitterHerbs', 'animal'), middle);
    expect(state.animal).toMatchObject({ stone: 0, poison: { rounds: 0 }, bleed: { rounds: 0 } });
    expect(state.turn).toBe('animal');
  });
  it('broth wakes a fallen friend, who acts at once', () => {
    const fight = hungry('warmBroth');
    expect(whyNot(fight, eat('warmBroth', 'animal'))).not.toBeNull();
    fight.animal.health = 0;
    const { state } = step(fight, eat('warmBroth', 'animal'), middle);
    expect(state).toMatchObject({ turn: 'animal', animal: { health: 27 } });
  });
  it('the whistle takes the turn of an ordinary enemy, but not of a boss', () => {
    const fight = hungry('clayWhistle');
    const { state } = step(fight, eat('clayWhistle'), middle);
    expect(state.enemy.plan.type).toBe('nothing');
    expect(state.enemy.open).toBe(false);
    fight.enemy.boss = true;
    expect(whyNot(fight, eat('clayWhistle'))).not.toBeNull();
  });
  it('each one costs a turn and one piece', () => {
    for (const item of Object.keys(ITEMS) as ItemId[]) {
      const fight = hungry(item);
      if (item === 'warmBroth') fight.animal.health = 0;
      fight.human.stone = item === 'bitterHerbs' ? 1 : 0;
      const target = item === 'warmBroth' ? 'animal' : 'human';
      const { state } = step(fight, eat(item, target), middle);
      expect(state.bag[item], item).toBe(1);
      expect(state.turn, item).toBe('animal');
    }
  });
});

describe('what a win brings', () => {
  const won = (setup: Partial<FightSetup>, random: () => number) => {
    const fight = createFight({ ...PAIRS.first, level: 1, enemy: 'thornBoar', ...setup } as FightSetup);
    fight.enemy.health = 1;
    return step(fight, ATTACK, random).state.reward;
  };
  it('coins vary by a fifth, and the bone comes half of the time', () => {
    expect(won({}, () => 0)).toEqual({ xp: 100, copper: 6, drop: true });
    expect(won({}, middle)).toEqual({ xp: 100, copper: 8, drop: false });
    expect(won({}, () => 0.999)).toEqual({ xp: 100, copper: 10, drop: false });
  });
  it('a golden one is stronger, gives three times as much, and always its bone', () => {
    const plain = createFight({ ...PAIRS.first, level: 1, enemy: 'thornBoar' }).enemy;
    const golden = createFight({ ...PAIRS.first, level: 1, enemy: 'thornBoar', golden: true }).enemy;
    expect(golden.maxHealth).toBe(plain.maxHealth * 2);
    expect(golden.damage).toBeCloseTo(plain.damage * 1.2);
    expect(won({ golden: true }, middle)).toEqual({ xp: 300, copper: 24, drop: true });
  });
  it('a test fight brings nothing', () => {
    const fight = createFight({ ...PAIRS.first, level: 1, enemyLevel: 1 });
    fight.enemy.health = 1;
    expect(step(fight, ATTACK, middle).state.reward).toBeNull();
  });
});
