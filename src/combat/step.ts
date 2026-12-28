import {
  BREAK,
  BREEZE,
  COPPER,
  CRITICAL,
  DROP_CHANCE,
  ENERGY,
  HIT_LIMIT,
  STAND_UP_HEALTH,
  VARIATION,
  attackDamage,
  bestStat,
  criticalChance,
  enemyAgility,
} from '../data/balance';
import { ITEMS, ITEM_IDS, healsOf } from '../data/items';
import type { ItemId } from '../data/items';
import { SKILLS, needsTarget } from '../data/skills';
import type { SkillId } from '../data/skills';
import { REFUSALS } from '../data/texts';
import { trickOf } from './fight';
import { bleedOf, breakOf, breezeOf, costOf, healOf, hitOf, shieldOf } from './power';
import type { Actor, Choice, FightEvent, FightState, Hero, Plan, Random, Side, StepResult } from './types';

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
      const missing = priceOf(hero, choice.skill) - hero.energy;
      return missing > 0 ? REFUSALS.energy(missing) : whyNoSkill(state, choice.skill, choice.target);
    }
    case 'item': {
      return state.bag[choice.item] ? whyNoItem(state, choice.item, choice.target) : REFUSALS.noneLeft;
    }
    case 'flee':
      return state.enemy.boss ? REFUSALS.nowhereToRun : null;
  }
}

/** What a skill costs this hero now. */
export function priceOf({ skills, named }: Hero, id: SkillId): number {
  return costOf(id, skills[id] ?? 1) + named;
}

/** Why this item would be wasted now, or null. */
function whyNoItem(state: FightState, id: ItemId, side: Side): string | null {
  const target = state[side];
  const { kind } = ITEMS[id];
  if (kind === 'whistle') {
    if (state.enemy.boss) return REFUSALS.notOnBosses;
    return state.enemy.plan.type === 'nothing' ? REFUSALS.noTurn : null;
  }
  if (kind === 'stew') return SIDES.some((s) => canBeHealed(state, s)) ? null : REFUSALS.fullHealth;
  if (kind === 'broth') return target.health === 0 ? null : REFUSALS.nobodyFell;
  if (target.health === 0) return REFUSALS.fallen;
  if (kind === 'drink') return target.energy === maxEnergy(state) ? REFUSALS.fullEnergy : null;
  if (kind === 'herbs') return isIll(target) ? null : REFUSALS.notIll;
  return target.health === target.maxHealth ? REFUSALS.fullHealth : null;
}

export function isIll({ poison, bleed, stone }: Hero): boolean {
  return poison.rounds > 0 || bleed.rounds > 0 || stone > 0;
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
      return canAct(state, 'animal') ? null : REFUSALS.alone;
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

  const { state: now } = play;
  if (now.result === 'fighting' && now.enemy.health > 0) {
    if (now.turn === 'human' && canAct(now, 'animal')) now.turn = 'animal';
    else if (now.turn === 'animal' && now.again) now.again = false;
    else finishRound(play);
  }
  if (now.enemy.health === 0) win(play);
  if (now.result !== 'fighting') {
    if (now.result !== 'lost') standUp(play);
    for (const item of now.stolen.splice(0)) now.bag[item] = (now.bag[item] ?? 0) + 1;
  }
  return { state: play.state, events: play.events };
}

/** The enemy's part of the round, and the end of it. When both heroes are stone, the next round is the enemy's too. */
function finishRound(play: Play): void {
  const { state } = play;
  do {
    bleed(play);
    if (state.enemy.health === 0) return;
    enemyActs(play);
    if (areBothDown(state)) return lose(play);
    endRound(play);
    if (areBothDown(state)) return lose(play);
  } while (!canAct(state, 'human') && !canAct(state, 'animal'));
}

function areBothDown(state: FightState): boolean {
  return !isStanding(state, 'human') && !isStanding(state, 'animal');
}

/** Stands and is not stone. */
export function canAct(state: FightState, side: Side): boolean {
  return isStanding(state, side) && state[side].stone === 0;
}

function isStanding(state: FightState, side: Side): boolean {
  return state[side].health > 0;
}

function canBeHealed(state: FightState, side: Side): boolean {
  return isStanding(state, side) && state[side].health < state[side].maxHealth;
}

function win({ state, events, random }: Play): void {
  state.result = 'won';
  events.push({ type: 'won' });
  const { worth, golden, boss } = state.enemy;
  if (!worth) return;
  const luck = 1 + COPPER.variation * (random() * 2 - 1);
  const drop = golden || random() < DROP_CHANCE;
  state.reward = { xp: worth.xp, copper: Math.round(worth.copper * luck), drop: drop && !boss };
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
  addEnergy(state, turn, -priceOf(hero, id));
  hero.named = 0;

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
        // A Break that misses leaves the enemy Open.
        const breaks = enemy.open && enemy.dodges === 0;
        if (breaks) events.push({ type: 'broken' });
        hit(play, turn, 'enemy', breakOf(skill, rank, hero) * (breaks ? BREAK.openTimes : 1));
        if (breaks) enemy.open = false;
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
  events.push({ type: 'bleed', on: 'enemy', amount: enemy.bleed.amount });
  if (enemy.health === 0) events.push({ type: 'fallen', who: 'enemy' });
}

function heal({ state, events }: Play, to: Actor, amount: number): void {
  const target = state[to];
  const before = target.health;
  target.health = Math.min(target.maxHealth, before + Math.round(amount));
  events.push({ type: 'heal', to, amount: target.health - before });
}

function useItem(play: Play, id: ItemId, to: Side): void {
  const { state, events } = play;
  const item = ITEMS[id];
  state.bag[id]! -= 1;
  const target = state[to];
  switch (item.kind) {
    case 'food':
      return heal(play, to, target.maxHealth * healsOf(item, target.id));
    case 'stew':
      for (const side of SIDES) if (canBeHealed(state, side)) heal(play, side, state[side].maxHealth * item.heals);
      return;
    case 'drink': {
      const energy = target.energy;
      addEnergy(state, to, item.energy);
      events.push({ type: 'energy', to, amount: target.energy - energy });
      return;
    }
    case 'herbs':
      target.poison.rounds = target.bleed.rounds = target.stone = 0;
      events.push({ type: 'cured', who: to });
      return;
    case 'broth':
      events.push({ type: 'standsUp', who: to });
      return heal(play, to, target.maxHealth * item.heals);
    case 'whistle':
      state.enemy.plan = { type: 'nothing' };
      events.push({ type: 'stopped' });
  }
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
  if (!plan.second) return;
  const target = isStanding(play.state, plan.second) ? plan.second : other(plan.second);
  if (isStanding(play.state, target)) hit(play, 'enemy', target, enemy.damage);
}

/** What a hit of the enemy does besides the damage. */
function afterEnemyHit({ state, events, random }: Play, to: Side): void {
  const { tricks } = state.enemy;
  const target = state[to];
  if (target.health === 0) return;
  const poison = trickOf(tricks, 'poison');
  if (poison && random() < poison.chance) {
    target.poison = { amount: poison.amount, rounds: poison.rounds };
    events.push({ type: 'poisoned', who: to });
  }
  const energy = trickOf(tricks, 'stealEnergy');
  if (energy && target.energy > 0) {
    const before = target.energy;
    addEnergy(state, to, -energy.amount);
    events.push({ type: 'energyStolen', from: to, amount: before - target.energy });
  }
  const thief = trickOf(tricks, 'stealItem');
  const bag = ITEM_IDS.filter((id) => state.bag[id]);
  if (thief && bag.length > 0 && random() < thief.chance) {
    const item = bag[Math.floor(random() * bag.length)];
    state.bag[item]! -= 1;
    state.stolen.push(item);
    events.push({ type: 'itemStolen', item });
  }
}

/** Poison and Bleed on the heroes, at the end of a round. */
function hurtByWounds({ state, events }: Play): void {
  for (const side of SIDES) {
    const hero = state[side];
    for (const wound of ['poison', 'bleed'] as const) {
      if (hero[wound].rounds === 0 || hero.health === 0) continue;
      const { amount } = hero[wound];
      hero[wound].rounds -= 1;
      hero.health = Math.max(0, hero.health - amount);
      events.push({ type: wound, on: side, amount });
      if (hero.health > 0) continue;
      events.push({ type: 'fallen', who: side });
      state.falls.push({ who: side, round: state.round, amount, big: false, critical: false, wound });
    }
  }
}

function other(side: Side): Side {
  return side === 'human' ? 'animal' : 'human';
}

function endRound(play: Play): void {
  const { state, events, random } = play;
  const { tricks } = state.enemy;
  hurtByWounds(play);
  if (areBothDown(state)) return;
  if (state.breeze.rounds > 0) {
    state.breeze.rounds -= 1;
    for (const side of SIDES) if (canBeHealed(state, side)) heal(play, side, state.breeze.amount);
  }
  const healing = trickOf(tricks, 'heal');
  if (healing && state.enemy.health < state.enemy.maxHealth) heal(play, 'enemy', healing.amount);
  for (const side of SIDES) {
    state[side].hides = Math.max(0, state[side].hides - 1);
    state[side].stone = Math.max(0, state[side].stone - 1);
  }
  addEnergy(state, 'human', ENERGY.round);
  addEnergy(state, 'animal', ENERGY.round);
  state.round += 1;
  state.turn = canAct(state, 'human') ? 'human' : 'animal';
  state.again = false;
  state.enemy.plan = nextPlan(state, random);
  const naming = trickOf(tricks, 'name');
  if (!naming) return;
  const named = random() < 0.5 ? 'human' : 'animal';
  for (const side of SIDES) state[side].named = side === named ? naming.energy : 0;
  events.push({ type: 'named', who: named });
}

/** Decided when a round begins, so that Stop can take it away. */
function nextPlan(state: FightState, random: Random): Plan {
  const when = state.enemy.bigAttack?.when;
  let big = false;
  if (when) big = 'every' in when ? state.round % when.every === 0 : random() < when.chance;
  let target: Side = random() < 0.5 ? 'human' : 'animal';
  const share = (side: Side) => state[side].health / state[side].maxHealth;
  if (trickOf(state.enemy.tricks, 'weakest')) target = share('human') <= share('animal') ? 'human' : 'animal';
  if (!isStanding(state, target)) target = other(target);
  const plan: Plan = { type: big ? 'bigAttack' : 'hit', target };
  const twice = trickOf(state.enemy.tricks, 'twice');
  if (twice && random() < twice.chance) plan.second = random() < 0.5 ? 'human' : 'animal';
  return plan;
}

/** One hit: variation, then a possible critical, then rounding to a whole number. */
function hit(play: Play, from: Actor, to: Actor, damage: number): void {
  const { state, events, random } = play;
  if (to !== 'enemy' && state[to].hides > 0) {
    state[to].hides = 0;
    events.push({ type: 'dodged', who: to });
    return;
  }
  if (to === 'enemy' && state.enemy.dodges > 0) {
    state.enemy.dodges -= 1;
    events.push({ type: 'dodged', who: to });
    return;
  }
  const armor = to === 'enemy' && !state.enemy.open ? trickOf(state.enemy.tricks, 'armor') : undefined;
  if (armor) damage *= armor.share;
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
  if (to !== 'enemy') afterEnemyHit(play, to);
  if (!wasStanding || target.health > 0) return;
  events.push({ type: 'fallen', who: to });
  if (to === 'enemy') return;
  const big = state.enemy.plan.type === 'bigAttack';
  state.falls.push({ who: to, round: state.round, amount, big, critical });
}

/** How much energy a bar can hold: the merged bar holds as much as both together. */
export function maxEnergy({ merged }: Pick<FightState, 'merged'>): number {
  return merged ? 2 * ENERGY.max : ENERGY.max;
}

/** Merged bars always change together, so both heroes hold the same number. */
function addEnergy(state: FightState, side: Side, amount: number): void {
  const energy = Math.max(0, Math.min(maxEnergy(state), state[side].energy + amount));
  state[side].energy = energy;
  if (state.merged) state[side === 'human' ? 'animal' : 'human'].energy = energy;
}
