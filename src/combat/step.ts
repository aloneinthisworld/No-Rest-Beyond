import {
  BREAK,
  BREEZE,
  CRITICAL,
  ENERGY,
  HIT_LIMIT,
  STAND_UP_HEALTH,
  VARIATION,
  attackDamage,
  bestStat,
  criticalChance,
  enemyAgility,
} from '../data/balance';
import { ITEMS } from '../data/items';
import type { ItemId } from '../data/items';
import { SKILLS, needsTarget } from '../data/skills';
import type { SkillId } from '../data/skills';
import { REFUSALS } from '../data/texts';
import { bleedOf, breakOf, breezeOf, costOf, healOf, hitOf, shieldOf } from './power';
import type { Actor, Choice, FightEvent, FightState, Plan, Random, Side, StepResult } from './types';

const SIDES = ['human', 'animal'] as const;

/** The fight while one step is being played. */
interface Play {
  state: FightState;
  events: FightEvent[];
  random: Random;
}

/** Why the hero whose turn it is cannot do this now, or null when it is possible. */
export function whyNot(state: FightState, choice: Choice): string | null {
  if (state.result !== 'fighting') return REFUSALS.over;
  switch (choice.type) {
    case 'attack':
      return null;
    case 'skill': {
      const hero = state[state.turn];
      const rank = hero.skills[choice.skill];
      if (!rank) return REFUSALS.notYours;
      const missing = costOf(choice.skill, rank) - hero.energy;
      return missing > 0 ? REFUSALS.energy(missing) : whyNoSkill(state, choice.skill, choice.target);
    }
    case 'item': {
      const target = state[choice.target];
      if (state.bag[choice.item] === 0) return REFUSALS.noneLeft;
      if (target.health === 0) return REFUSALS.fallen;
      if (ITEMS[choice.item].kind === 'drink') {
        return target.energy === maxEnergy(state) ? REFUSALS.fullEnergy : null;
      }
      if (target.health === target.maxHealth) return REFUSALS.fullHealth;
      return null;
    }
    case 'flee':
      return state.enemy.boss ? REFUSALS.nowhereToRun : null;
  }
}

/** Why this skill would be wasted now, or null. */
function whyNoSkill(state: FightState, id: SkillId, target?: Side): string | null {
  if (needsTarget(id) && target && !isStanding(state, target)) return REFUSALS.fallen;
  switch (SKILLS[id].kind) {
    case 'heal':
      return SIDES.some((side) => canBeHealed(state, side)) ? null : REFUSALS.fullHealth;
    case 'taunt':
    case 'swap':
      return state.enemy.plan.type === 'nothing' ? REFUSALS.noTurn : null;
    case 'again':
      return isStanding(state, 'animal') ? null : REFUSALS.alone;
    case 'echo':
      if (state.echo) return REFUSALS.already;
      return isStanding(state, 'animal') ? null : REFUSALS.alone;
    default:
      return null;
  }
}

export function canChoose(state: FightState, choice: Choice): boolean {
  return whyNot(state, choice) === null;
}

/**
 * Plays one choice and returns a new state. The old state is never changed.
 * After the last hero of a round the enemy acts too, and a new round begins.
 * A fallen hero is skipped, so state.turn is always a hero who can act.
 * A choice that canChoose refuses is a mistake in the screen, so it throws.
 */
export function step(state: FightState, choice: Choice, random: Random): StepResult {
  const refusal = whyNot(state, choice);
  if (refusal !== null) throw new Error(`${JSON.stringify(choice)}: ${refusal}`);
  if (choice.type === 'skill' && needsTarget(choice.skill) && !choice.target) throw new Error(`${choice.skill} needs a target`);
  const play: Play = { state: structuredClone(state), events: [], random };

  act(play, choice);

  if (play.state.result === 'fled') {
    standUp(play);
  } else if (play.state.enemy.health === 0) {
    win(play);
  } else if (play.state.turn === 'human' && isStanding(play.state, 'animal')) {
    play.state.turn = 'animal';
  } else if (play.state.turn === 'animal' && play.state.again) {
    play.state.again = false;
  } else {
    bleed(play);
    if (play.state.enemy.health === 0) {
      win(play);
    } else {
      enemyActs(play);
      if (isStanding(play.state, 'human') || isStanding(play.state, 'animal')) endRound(play);
      else lose(play);
    }
  }
  return { state: play.state, events: play.events };
}

function isStanding(state: FightState, side: Side): boolean {
  return state[side].health > 0;
}

function canBeHealed(state: FightState, side: Side): boolean {
  return isStanding(state, side) && state[side].health < state[side].maxHealth;
}

function win(play: Play): void {
  play.state.result = 'won';
  play.events.push({ type: 'won' });
  standUp(play);
}

function standUp({ state, events }: Play): void {
  for (const side of SIDES) {
    if (isStanding(state, side)) continue;
    state[side].health = STAND_UP_HEALTH;
    events.push({ type: 'standsUp', who: side });
  }
}

function lose({ state, events }: Play): void {
  state.result = 'lost';
  events.push({ type: 'lost' });
}

function act(play: Play, choice: Choice): void {
  const hero = play.state[play.state.turn];
  switch (choice.type) {
    case 'attack':
      hit(play, play.state.turn, 'enemy', attackDamage(bestStat(hero.stats), hero.weapon));
      addEnergy(play.state, play.state.turn, ENERGY.attack);
      return;
    case 'skill':
      useSkill(play, choice.skill, choice.target);
      return;
    case 'item':
      useItem(play, choice.item, choice.target);
      return;
    case 'flee':
      play.state.result = 'fled';
      play.events.push({ type: 'fled' });
      return;
  }
}

function useSkill(play: Play, id: SkillId, target: Side = play.state.turn): void {
  const { state, events } = play;
  const { enemy, turn } = state;
  const skill = SKILLS[id];
  const hero = state[turn];
  const rank = hero.skills[id]!;
  addEnergy(state, turn, -costOf(id, rank));

  switch (skill.kind) {
    case 'open':
      enemy.open = true;
      weaken(state, skill.nextHitTimes[rank - 1]);
      events.push({ type: 'open' });
      return;
    case 'stop':
      enemy.plan = { type: 'nothing' };
      enemy.open = true;
      events.push({ type: 'stopped' }, { type: 'open' });
      return;
    case 'break': {
      for (let n = timesOf(state); n > 0 && enemy.health > 0; n--) {
        const times = enemy.open ? BREAK.openTimes : 1;
        if (enemy.open) events.push({ type: 'broken' });
        enemy.open = false;
        hit(play, turn, 'enemy', breakOf(skill, rank, hero) * times);
      }
      return;
    }
    case 'heal': {
      const amount = healOf(skill, rank, hero);
      for (const side of SIDES) if (canBeHealed(state, side)) heal(play, side, amount);
      return;
    }
    case 'damage': {
      for (let n = skill.hits * timesOf(state); n > 0 && enemy.health > 0; n--) {
        hit(play, turn, 'enemy', hitOf(skill, rank, hero));
      }
      // A new wound replaces the old one.
      enemy.bleed = bleedOf(skill, rank, hero) ?? enemy.bleed;
      return;
    }
    case 'taunt':
      aim(play, turn);
      weaken(state, skill.nextHitTimes[rank - 1]);
      return;
    case 'swap':
      aim(play, target);
      weaken(state, skill.nextHitTimes[rank - 1]);
      return;
    case 'shield': {
      const shield = Math.max(state[target].shield, shieldOf(skill, rank, hero));
      state[target].shield = shield;
      events.push({ type: 'shield', to: target, amount: shield });
      return;
    }
    case 'again':
      state.again = true;
      events.push({ type: 'again' });
      return;
    case 'echo':
      state.echo = true;
      events.push({ type: 'echo' });
      return;
    case 'hide':
      hero.hides = skill.rounds[rank - 1];
      hero.nextCritical = skill.critical[rank - 1];
      events.push({ type: 'hidden', who: turn });
      return;
    case 'breeze':
      state.breeze = { amount: breezeOf(skill, rank, hero), rounds: BREEZE.rounds };
      events.push({ type: 'breeze' });
      return;
  }
}

/** Two ways to weaken the same hit do not add up. The stronger one counts. */
function weaken({ enemy }: FightState, times: number): void {
  enemy.nextHitTimes = Math.min(enemy.nextHitTimes, times);
}

function aim({ state, events }: Play, target: Side): void {
  if (state.enemy.plan.type !== 'nothing') state.enemy.plan.target = target;
  events.push({ type: 'taunted', to: target });
}

/** How often a hitting skill hits now. An echo is used up by it. */
function timesOf(state: FightState): number {
  if (state.turn !== 'animal' || !state.echo) return 1;
  state.echo = false;
  return 2;
}

/** The wound costs health before the enemy acts, even when it has lost its turn. */
function bleed({ state, events }: Play): void {
  const { enemy } = state;
  if (enemy.bleed.rounds === 0) return;
  enemy.bleed.rounds -= 1;
  enemy.health = Math.max(0, enemy.health - enemy.bleed.amount);
  events.push({ type: 'bleed', amount: enemy.bleed.amount });
  if (enemy.health === 0) events.push({ type: 'fallen', who: 'enemy' });
}

function heal({ state, events }: Play, to: Side, amount: number): void {
  const target = state[to];
  const before = target.health;
  target.health = Math.min(target.maxHealth, before + Math.round(amount));
  events.push({ type: 'heal', to, amount: target.health - before });
}

function useItem(play: Play, id: ItemId, to: Side): void {
  const { state, events } = play;
  const item = ITEMS[id];
  state.bag[id] -= 1;
  const target = state[to];
  if (item.kind === 'drink') {
    const energy = target.energy;
    addEnergy(state, to, item.energy);
    events.push({ type: 'energy', to, amount: target.energy - energy });
    return;
  }
  heal(play, to, target.maxHealth * item.heals);
}

function enemyActs(play: Play): void {
  const { enemy } = play.state;
  const { plan } = enemy;
  if (plan.type === 'nothing') return;

  let damage = enemy.damage * enemy.nextHitTimes;
  if (plan.type === 'bigAttack') {
    damage *= enemy.bigAttack?.times ?? 1;
    play.events.push({ type: 'bigAttack' });
  }
  hit(play, 'enemy', plan.target, damage);
  enemy.nextHitTimes = 1;
}

function endRound(play: Play): void {
  const { state, random } = play;
  if (state.breeze.rounds > 0) {
    state.breeze.rounds -= 1;
    for (const side of SIDES) if (canBeHealed(state, side)) heal(play, side, state.breeze.amount);
  }
  for (const side of SIDES) state[side].hides = Math.max(0, state[side].hides - 1);
  addEnergy(state, 'human', ENERGY.round);
  addEnergy(state, 'animal', ENERGY.round);
  state.round += 1;
  state.turn = isStanding(state, 'human') ? 'human' : 'animal';
  state.enemy.plan = nextPlan(state, random);
}

/** Decided when a round begins, so that Stop can take it away. */
function nextPlan(state: FightState, random: Random): Plan {
  const when = state.enemy.bigAttack?.when;
  let big = false;
  if (when) big = 'every' in when ? state.round % when.every === 0 : random() < when.chance;
  let target: Side = random() < 0.5 ? 'human' : 'animal';
  if (!isStanding(state, target)) target = target === 'human' ? 'animal' : 'human';
  return { type: big ? 'bigAttack' : 'hit', target };
}

/** One hit: variation, then a possible critical, then rounding to a whole number. */
function hit(play: Play, from: Actor, to: Actor, damage: number): void {
  const { state, events, random } = play;
  if (to !== 'enemy' && state[to].hides > 0) {
    state[to].hides = 0;
    events.push({ type: 'dodged', who: to });
    return;
  }
  const variation = 1 + VARIATION * (random() * 2 - 1);
  const agility = from === 'enemy' ? enemyAgility(state.enemy.level) : state[from].stats.agi;
  const promised = from === 'enemy' ? 0 : state[from].nextCritical;
  if (from !== 'enemy') state[from].nextCritical = 0;
  const critical = random() < criticalChance(agility) || promised > 0;
  const target = state[to];
  let amount = Math.round(damage * variation * (critical ? promised || CRITICAL.times : 1));
  if (from === 'enemy') {
    const limit = Math.floor(target.maxHealth * HIT_LIMIT.share);
    const breaksLimit = amount > limit && critical && random() < HIT_LIMIT.breakChance;
    if (!breaksLimit) amount = Math.min(amount, limit);
  }

  let stopped = 0;
  if (to !== 'enemy') {
    stopped = Math.min(state[to].shield, amount);
    state[to].shield -= stopped;
    amount -= stopped;
  }

  const wasStanding = target.health > 0;
  target.health = Math.max(0, target.health - amount);
  events.push({ type: 'damage', from, to, amount, critical, ...(stopped > 0 && { stopped }) });
  if (!wasStanding || target.health > 0) return;
  events.push({ type: 'fallen', who: to });
  if (to === 'enemy') return;
  const big = state.enemy.plan.type === 'bigAttack';
  state.falls.push({ who: to, round: state.round, amount, big, critical });
}

/** How much energy a bar can hold: the merged bar holds as much as both together. */
export function maxEnergy({ merged }: FightState): number {
  return merged ? 2 * ENERGY.max : ENERGY.max;
}

/** Merged bars always change together, so both heroes hold the same number. */
function addEnergy(state: FightState, side: Side, amount: number): void {
  const energy = Math.min(maxEnergy(state), state[side].energy + amount);
  state[side].energy = energy;
  if (state.merged) state[side === 'human' ? 'animal' : 'human'].energy = energy;
}
