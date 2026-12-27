import { canChoose } from '../src/combat/step';
import type { Choice, FightState, Random, Side } from '../src/combat/types';
import { BOSS, ENERGY } from '../src/data/balance';
import { ITEMS } from '../src/data/items';
import type { ItemId } from '../src/data/items';
import { SKILLS } from '../src/data/skills';
import type { Skill, SkillId } from '../src/data/skills';

/** Chooses for the hero whose turn it is. */
export type Player = (state: FightState, random: Random) => Choice;

/** One tea is worth more than an Attack when the pair has this much energy or less. */
const TEA_BELOW = 60;
const ATTACK: Choice = { type: 'attack' };
const IDS = Object.keys(SKILLS) as SkillId[];

/** Presses any button it can pay for. */
export const careless: Player = (state, random) => {
  const items = Object.keys(ITEMS) as ItemId[];
  const all: Choice[] = [
    ATTACK,
    ...IDS.map((skill): Choice => ({ type: 'skill', skill })),
    ...items.map((item): Choice => ({ type: 'item', item, target: hungrier(state) })),
  ];
  const possible = all.filter((choice) => canChoose(state, choice));
  return possible[Math.floor(random() * possible.length)];
};

/** The standing hero with the smaller share of health. */
function hungrier({ human, animal }: FightState): Side {
  if (animal.health === 0) return 'human';
  if (human.health === 0) return 'animal';
  return human.health / human.maxHealth <= animal.health / animal.maxHealth ? 'human' : 'animal';
}

/**
 * Opens and breaks, keeps the energy for a stop when a big attack comes, and eats below half
 * health. It counts the rounds of a boss and watches for a snort. Otherwise it never looks at the plan.
 */
export const smart: Player = (state) => think(state, true);

/** Plays just as well, but does not know the enemy yet: not the rhythm, and not what a snort means. */
export const stillLearning: Player = (state) => think(state, false);

function think(state: FightState, knowsAnswer: boolean): Choice {
  const pair = [state.human.id, state.animal.id];
  const find = (kind: Skill['kind']) => {
    const id = IDS.find((skill) => SKILLS[skill].kind === kind && pair.includes(SKILLS[skill].hero))!;
    return { choice: { type: 'skill', skill: id } as Choice, energy: SKILLS[id].energy };
  };
  const opener = find('open');
  const stop = find('stop');
  const breaker = find('break');
  const { energy, enemy, round } = state;
  const savesEnergy = enemy.boss && knowsAnswer;
  // A boss has a rhythm that a player can learn. Others snort, and a player can see that.
  const seesSnort = knowsAnswer && enemy.snorts && enemy.plan.type === 'bigAttack';
  const bigRound = seesSnort || (savesEnergy && round % BOSS.bigAttackEvery === 0);
  const alone = state.human.health === 0 || state.animal.health === 0;

  /** After spending this now, is there enough for the stop when the next big attack comes? */
  const canSpend = (cost: number) => {
    if (cost > energy) return false;
    if (!savesEnergy) return true;
    const roundsAfterThis = BOSS.bigAttackEvery - 1 - (round % BOSS.bigAttackEvery);
    const perRound = ENERGY.round + ENERGY.attack * (alone ? 1 : 2);
    return energy - cost + ENERGY.round + roundsAfterThis * perRound >= stop.energy;
  };

  const target = hungrier(state);
  const bread: Choice = { type: 'item', item: 'honeyBread', target };
  const tea: Choice = { type: 'item', item: 'mintTea', target };
  const isHungry = state[target].health < state[target].maxHealth / 2 && canChoose(state, bread);

  if (state.turn === 'human') {
    if (bigRound && canChoose(state, stop.choice)) return stop.choice;
    if (bigRound && canChoose(state, opener.choice)) return opener.choice;
    if (isHungry && !bigRound) return bread;
    const worthOpening = !enemy.open && !alone;
    return worthOpening && canSpend(opener.energy + breaker.energy) ? opener.choice : ATTACK;
  }
  // Alone, the animal cannot wait for an opener.
  const breaks = (enemy.open || alone) && canSpend(breaker.energy);
  if (isHungry) return bread;
  if (!breaks && energy <= TEA_BELOW && canChoose(state, tea)) return tea;
  return breaks ? breaker.choice : ATTACK;
}
