import { costOf } from '../src/combat/power';
import { canChoose } from '../src/combat/step';
import type { Choice, FightState, Random } from '../src/combat/types';
import { BOSS, ENERGY } from '../src/data/balance';
import { ITEMS } from '../src/data/items';
import type { ItemId } from '../src/data/items';
import { SKILLS, SKILL_IDS as IDS, needsTarget } from '../src/data/skills';
import type { Skill } from '../src/data/skills';
import { whoNeedsEnergy, whoNeedsFood } from '../src/ui/buttons';

/** Chooses for the hero whose turn it is. */
export type Player = (state: FightState, random: Random) => Choice;

/** One tea is worth more than an Attack when a hero has this much energy or less. */
const TEA_BELOW = 60;
/** Healing for both is worth a turn when the weaker hero has this share of health or less. */
const DANCE_BELOW = 0.6;
/** How a player meets an enemy for the first time: eats late, and often just attacks. */
const FIRST_TRY = { eatsBelow: 0.35, usesSkill: 0.7, choosesStop: 0.35 };
const ATTACK: Choice = { type: 'attack' };

/** Presses any button it can pay for. */
export const careless: Player = (state, random) => {
  const items = Object.keys(ITEMS) as ItemId[];
  const all: Choice[] = [
    ATTACK,
    ...IDS.flatMap((skill): Choice[] =>
      needsTarget(skill)
        ? [{ type: 'skill', skill, target: 'human' }, { type: 'skill', skill, target: 'animal' }]
        : [{ type: 'skill', skill }],
    ),
    ...items.map((item): Choice => ({
      type: 'item',
      item,
      target: ITEMS[item].kind === 'drink' ? whoNeedsEnergy(state) : whoNeedsFood(state),
    })),
  ];
  const possible = all.filter((choice) => canChoose(state, choice));
  return possible[Math.floor(random() * possible.length)];
};

/**
 * Opens and breaks, keeps the energy for a stop when a big attack comes, and eats below half
 * health. It counts the rounds of a boss and watches for a snort. Otherwise it never looks at the plan.
 */
export const smart: Player = (state) => think(state, true);

/** Plays just as well, but does not know the enemy yet: not the rhythm, and not what a snort means. */
export const stillLearning: Player = (state) => think(state, false);

/**
 * A person who meets this enemy for the first time. Knows what the buttons do, but wastes energy,
 * uses the stop at the wrong time and eats late. Real first tries looked like this.
 */
export const firstTry: Player = (state, random) => {
  const { enemy, turn } = state;
  const own = (kind: Skill['kind']): Choice[] =>
    IDS.filter((id) => SKILLS[id].kind === kind && SKILLS[id].hero === state[turn].id)
      .map((skill): Choice => ({ type: 'skill', skill }))
      .filter((choice) => canChoose(state, choice));
  const share = state[turn].health / state[turn].maxHealth;
  const bread: Choice = { type: 'item', item: 'honeyBread', target: turn };
  if (share < FIRST_TRY.eatsBelow && canChoose(state, bread)) return bread;
  if (random() >= FIRST_TRY.usesSkill) return ATTACK;
  const [dance] = own('heal');
  if (dance && !enemy.open && lowestShare(state) <= DANCE_BELOW) return dance;
  const [breaks] = own('break');
  if (breaks) return breaks;
  if (enemy.open) return ATTACK;
  return own(random() < FIRST_TRY.choosesStop ? 'stop' : 'open')[0] ?? ATTACK;
};

/** The health of the weaker hero who still stands, from 0 to 1. */
function lowestShare({ human, animal }: FightState): number {
  return Math.min(...[human, animal].filter((h) => h.health > 0).map((h) => h.health / h.maxHealth));
}

function think(state: FightState, knowsAnswer: boolean): Choice {
  const learned = { ...state.human.skills, ...state.animal.skills };
  const idOf = (kind: Skill['kind']) => IDS.find((id) => learned[id] && SKILLS[id].kind === kind);
  const find = (kind: Skill['kind']) => {
    const id = idOf(kind);
    // Never enough for a skill that nobody has learned.
    const energy = id ? costOf(id, learned[id]!) : Infinity;
    return { choice: { type: 'skill', skill: id ?? 'stop' } as Choice, energy };
  };
  const opener = find('open');
  const stop = find('stop');
  const breaker = find('break');
  const { human, animal, enemy, round } = state;
  const savesEnergy = enemy.boss && knowsAnswer && stop.energy < Infinity;
  // A boss has a rhythm that a player can learn. Others snort, and a player can see that.
  const seesSnort = knowsAnswer && enemy.snorts && enemy.plan.type === 'bigAttack';
  const bigRound = seesSnort || (savesEnergy && round % BOSS.bigAttackEvery === 0);
  const alone = human.health === 0 || animal.health === 0;

  const { energy } = state[state.turn];
  /** After spending this now, is there enough for the stop when the next big attack comes? */
  const canSpend = (cost: number) => {
    if (cost > energy) return false;
    if (!savesEnergy) return true;
    const roundsAfterThis = BOSS.bigAttackEvery - 1 - (round % BOSS.bigAttackEvery);
    const perRound = 2 * ENERGY.round + ENERGY.attack * (alone ? 1 : 2);
    return energy - cost + 2 * ENERGY.round + roundsAfterThis * perRound >= stop.energy;
  };
  /** Can the human open now, and the animal break right after it? One bar has to pay for both. */
  const canOpenAndBreak = () =>
    state.merged
      ? canSpend(opener.energy + breaker.energy)
      : canSpend(opener.energy) && animal.energy >= breaker.energy;

  const target = whoNeedsFood(state);
  const bread: Choice = { type: 'item', item: 'honeyBread', target };
  const tea: Choice = { type: 'item', item: 'mintTea', target: whoNeedsEnergy(state) };
  const isHungry = state[target].health < state[target].maxHealth / 2 && canChoose(state, bread);

  if (state.turn === 'human') {
    if (bigRound && canChoose(state, stop.choice)) return stop.choice;
    if (bigRound && canChoose(state, opener.choice)) return opener.choice;
    if (isHungry && !bigRound) return bread;
    const worthOpening = !enemy.open && !alone;
    return worthOpening && canOpenAndBreak() ? opener.choice : ATTACK;
  }
  // Alone, the animal cannot wait for an opener.
  const breaks = (enemy.open || alone) && canSpend(breaker.energy);
  const danceId = idOf('heal'); // Not every pair can heal yet.
  if (danceId && !breaks && canSpend(find('heal').energy)) {
    const dance: Choice = { type: 'skill', skill: danceId };
    if (lowestShare(state) <= DANCE_BELOW && canChoose(state, dance)) return dance;
  }
  if (isHungry) return bread;
  if (!breaks && state[whoNeedsEnergy(state)].energy <= TEA_BELOW && canChoose(state, tea)) return tea;
  return breaks ? breaker.choice : ATTACK;
}
