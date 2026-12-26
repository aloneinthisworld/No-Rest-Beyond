import {
  BOSS,
  BREAK,
  CRITICAL,
  ENERGY,
  VARIATION,
  attackDamage,
  bestStat,
  breakDamage,
  criticalChance,
  enemyAgility,
  enemyDamage,
} from '../data/balance';
import { SKILLS } from '../data/skills';
import type { SkillId } from '../data/skills';
import type { Actor, Choice, FightEvent, FightState, Plan, Random, StepResult } from './types';

/** The fight while one step is being played. */
interface Play {
  state: FightState;
  events: FightEvent[];
  random: Random;
}

/** Can the hero whose turn it is do this now? */
export function canChoose(state: FightState, choice: Choice): boolean {
  if (choice.type === 'attack') return true;
  const skill = SKILLS[choice.skill];
  return skill.hero === state[state.turn].id && skill.energy <= state.energy;
}

/**
 * Plays one choice and returns a new state. The old state is never changed.
 * After the animal's choice the enemy acts too, and a new round begins.
 * A choice that canChoose refuses is a mistake in the screen, so it throws.
 */
export function step(state: FightState, choice: Choice, random: Random): StepResult {
  if (!canChoose(state, choice)) throw new Error(`Not possible now: ${JSON.stringify(choice)}`);
  const play: Play = { state: structuredClone(state), events: [], random };

  act(play, choice);

  if (play.state.turn === 'human') {
    play.state.turn = 'animal';
  } else {
    enemyActs(play);
    endRound(play);
  }
  return { state: play.state, events: play.events };
}

function act(play: Play, choice: Choice): void {
  const hero = play.state[play.state.turn];
  switch (choice.type) {
    case 'attack':
      hit(play, play.state.turn, 'enemy', attackDamage(bestStat(hero.stats)));
      addEnergy(play.state, ENERGY.attack);
      return;
    case 'skill':
      useSkill(play, choice.skill);
      return;
  }
}

function useSkill(play: Play, id: SkillId): void {
  const { state, events } = play;
  const { enemy, turn } = state;
  const skill = SKILLS[id];
  state.energy -= skill.energy;

  switch (skill.kind) {
    case 'open':
      enemy.open = true;
      enemy.nextHitTimes = skill.nextHitTimes;
      events.push({ type: 'open' });
      return;
    case 'stop':
      enemy.plan = { type: 'nothing' };
      enemy.open = true;
      events.push({ type: 'stopped' }, { type: 'open' });
      return;
    case 'break': {
      const times = enemy.open ? BREAK.openTimes : 1;
      if (enemy.open) events.push({ type: 'broken' });
      enemy.open = false;
      hit(play, turn, 'enemy', breakDamage(state[turn].stats[skill.stat]) * times);
      return;
    }
  }
}

function enemyActs(play: Play): void {
  const { enemy } = play.state;
  const { plan } = enemy;
  if (plan.type === 'nothing') return;

  let damage = enemyDamage(enemy.level) * enemy.nextHitTimes;
  if (enemy.boss) damage *= BOSS.damageTimes;
  if (plan.type === 'bigAttack') {
    damage *= BOSS.bigAttackTimes;
    play.events.push({ type: 'bigAttack' });
  }
  hit(play, 'enemy', plan.target, damage);
  enemy.nextHitTimes = 1;
}

function endRound({ state, random }: Play): void {
  addEnergy(state, ENERGY.round);
  state.round += 1;
  state.turn = 'human';
  state.enemy.plan = nextPlan(state, random);
}

/** Decided when a round begins, so that the player sees it before choosing. */
function nextPlan({ enemy, round }: FightState, random: Random): Plan {
  const big = enemy.boss && round % BOSS.bigAttackEvery === 0;
  return { type: big ? 'bigAttack' : 'hit', target: random() < 0.5 ? 'human' : 'animal' };
}

/** One hit: variation, then a possible critical, then rounding to a whole number. */
function hit(play: Play, from: Actor, to: Actor, damage: number): void {
  const { state, events, random } = play;
  const variation = 1 + VARIATION * (random() * 2 - 1);
  const agility = from === 'enemy' ? enemyAgility(state.enemy.level) : state[from].stats.agi;
  const critical = random() < criticalChance(agility);
  const amount = Math.round(damage * variation * (critical ? CRITICAL.times : 1));

  const target = state[to];
  const wasStanding = target.health > 0;
  target.health = Math.max(0, target.health - amount);
  events.push({ type: 'damage', from, to, amount, critical });
  if (wasStanding && target.health === 0) events.push({ type: 'fallen', who: to });
}

function addEnergy(state: FightState, amount: number): void {
  state.energy = Math.min(ENERGY.max, state.energy + amount);
}
