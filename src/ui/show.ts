import type { Actor, FightEvent, FightState } from '../combat/types';
import { FEEL } from '../data/feel';
import type { FlyingNumber } from './numbers';
import type { Point } from './screen';

/** A hit or a healing that the screen plays. Its number is what the player sees of it. */
export interface Landing extends FlyingNumber {
  on: Actor;
  isHit: boolean;
  /** A broken enemy or a big attack. */
  heavy: boolean;
  /** The health of the target just before, shown until this lands. */
  healthBefore: number;
  landed: boolean;
}

/** What the screen is playing. The fight itself is already further and never waits for it. */
export interface Show {
  /** Milliseconds. It stands still during a freeze. */
  clock: number;
  frozen: number;
  /** Time left until the two energy bars are one. */
  merging: number;
  landings: Landing[];
}

export function newShow(merging = 0): Show {
  return { clock: 0, frozen: 0, merging, landings: [] };
}

/** Adds the events of one choice. Before is the fight before that choice.
 *  Everything that was still waiting lands at once, so a fast player never waits. */
export function addEvents(show: Show, events: FightEvent[], before: FightState): Show {
  const landings = landNow(show);
  const health = {
    human: before.human.health,
    animal: before.animal.health,
    enemy: before.enemy.health,
  };
  let start = show.clock;
  let broken = false;
  let big = false;

  for (const event of events) {
    if (event.type === 'broken') broken = true;
    if (event.type === 'bigAttack') big = true;
    if (event.type === 'dodged') big = false;
    if (event.type !== 'damage' && event.type !== 'heal' && !isWound(event)) continue;

    const isHit = event.type !== 'heal';
    const critical = event.type === 'damage' && event.critical;
    const on = isWound(event) ? event.on : event.to;
    landings.push({
      on,
      words: isHit ? `${event.amount}${critical ? '!' : ''}` : `+${event.amount}`,
      kind: !isHit ? 'heal' : isWound(event) ? event.type : broken ? 'break' : critical ? 'critical' : 'normal',
      start,
      side: landings.at(-1)?.side === 1 ? -1 : 1,
      isHit,
      heavy: broken || big,
      healthBefore: health[on],
      landed: false,
    });
    health[on] = Math.max(0, health[on] + (isHit ? -event.amount : event.amount));
    broken = big = false;
    start += FEEL.gap;
  }
  return tick({ ...show, landings }, 0);
}

type WoundEvent = Extract<FightEvent, { type: 'bleed' | 'poison' }>;

function isWound(event: FightEvent): event is WoundEvent {
  return event.type === 'bleed' || event.type === 'poison';
}

function landNow(show: Show): Landing[] {
  return show.landings.map((l) => ({ ...l, start: Math.min(l.start, show.clock) }));
}

/** A tap during the animation. What is still waiting lands at once, so that the player always sees
 *  the enemy's answer. When nothing waits, the animation is over. */
export function skip(show: Show): Show {
  return isWaiting(show) ? tick({ ...show, landings: landNow(show) }, 0) : newShow();
}

/** Moves the show forward. Each hit that lands first holds the clock still. */
export function tick(show: Show, time: number): Show {
  let { clock, frozen } = show;
  const merging = Math.max(0, show.merging - time);
  let landings = show.landings;
  for (;;) {
    const due = landings.filter((l) => !l.landed && l.start <= clock);
    for (const { isHit, heavy } of due) {
      if (isHit) frozen = Math.max(frozen, heavy ? FEEL.freezeHeavy : FEEL.freeze);
    }
    if (due.length > 0) landings = landings.map((l) => (due.includes(l) ? { ...l, landed: true } : l));
    if (time <= 0) break;

    const next = Math.min(...landings.filter((l) => !l.landed).map((l) => l.start));
    const part = Math.min(time, frozen > 0 ? frozen : next - clock);
    if (frozen > 0) frozen -= part;
    else clock += part;
    time -= part;
  }
  return { clock, frozen, merging, landings: landings.filter((l) => clock < l.start + FEEL.numberLife) };
}

export function isPlaying(show: Show): boolean {
  return show.landings.length > 0 || show.merging > 0;
}

/** True while the enemy's answer has not landed yet. */
export function isWaiting(show: Show): boolean {
  return show.landings.some((l) => !l.landed);
}

/** How far the two energy bars have become one, from 0 to 1. */
export function mergedShare({ merging }: Show): number {
  const left = Math.min(1, merging / FEEL.mergeTime);
  return 1 - left ** 2;
}

/** The fight as the player may see it now: nothing that has not landed yet is given away. */
export function shownState(show: Show, state: FightState): FightState {
  if (!isWaiting(show)) return state;
  const health = (who: Actor) =>
    show.landings.find((l) => !l.landed && l.on === who)?.healthBefore ?? state[who].health;
  return {
    ...state,
    result: state.result === 'lost' ? 'fighting' : state.result,
    human: { ...state.human, health: health('human') },
    animal: { ...state.animal, health: health('animal') },
    enemy: { ...state.enemy, health: health('enemy') },
  };
}

/** How a fighter looks because of the last hit on it. Heroes are pushed left, the enemy right. */
export function looksOf(show: Show, who: Actor): { push: number; flash: boolean } {
  const last = show.landings.filter((l) => l.on === who && l.isHit && l.landed).at(-1);
  const age = last ? show.clock - last.start : Infinity;
  const left = Math.max(0, 1 - age / FEEL.pushTime);
  const push = FEEL.push * left ** 2;
  return { push: who === 'enemy' || push === 0 ? push : -push, flash: age < FEEL.flashTime };
}

/** How far the whole picture is moved now. */
export function shakeAt(show: Show): Point {
  const last = show.landings.filter((l) => l.heavy && l.landed).at(-1);
  const age = last ? show.clock - last.start : Infinity;
  if (age >= FEEL.shakeTime) return { x: 0, y: 0 };
  const size = FEEL.shake * (1 - age / FEEL.shakeTime);
  return { x: size * Math.cos(age / 14), y: size * 0.6 * Math.sin(age / 11) };
}
