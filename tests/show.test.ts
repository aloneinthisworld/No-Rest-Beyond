import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import type { FightEvent, FightState } from '../src/combat/types';
import { FEEL } from '../src/data/feel';
import { addEvents, isPlaying, isWaiting, looksOf, newShow, shakeAt, shownState, skip, tick, mergedShare } from '../src/ui/show';

const fight = () => createFight({ human: 'viktor', animal: 'rose', level: 1, enemyLevel: 1 });
const ourHit = (amount: number, critical = false): FightEvent => ({
  type: 'damage',
  from: 'animal',
  to: 'enemy',
  amount,
  critical,
});
const theirHit = (amount: number): FightEvent => ({
  type: 'damage',
  from: 'enemy',
  to: 'human',
  amount,
  critical: false,
});
const play = (events: FightEvent[], state = fight()) => addEvents(newShow(), events, state);
const BREAK: FightEvent[] = [{ type: 'broken' }, ourHit(52)];
const BIG: FightEvent[] = [{ type: 'bigAttack' }, theirHit(29)];

describe('the numbers in the queue', () => {
  it('know a normal hit, a critical hit, a broken enemy and healing', () => {
    const kinds = (events: FightEvent[]) => play(events).landings.map((n) => [n.words, n.kind]);
    expect(kinds([ourHit(11)])).toEqual([['11', 'normal']]);
    expect(kinds([ourHit(17, true)])).toEqual([['17!', 'critical']]);
    expect(kinds([{ type: 'broken' }, ourHit(78, true)])).toEqual([['78!', 'break']]);
    expect(kinds([{ type: 'heal', to: 'human', amount: 46 }])).toEqual([['+46', 'heal']]);
    expect(kinds([...BREAK, theirHit(4)])).toEqual([
      ['52', 'break'],
      ['4', 'normal'],
    ]);
  });

  it('come one after the other, but a new choice never waits', () => {
    const first = play([ourHit(11), theirHit(4)]);
    expect(first.landings.map((n) => n.start)).toEqual([0, FEEL.gap]);
    expect(isWaiting(first)).toBe(true);
    const second = addEvents(tick(first, FEEL.freeze + 50), [ourHit(12)], fight());
    expect(second.landings.map((n) => [n.words, n.start])).toEqual([
      ['11', 0],
      ['4', 50],
      ['12', 50],
    ]);
    expect(isWaiting(second)).toBe(false);
  });
});

describe('the freeze', () => {
  it('holds everything for 60 ms on a normal hit and 120 ms on a Break', () => {
    expect(tick(play([ourHit(11)]), 60).clock).toBe(0);
    expect(tick(play([ourHit(11)]), 70).clock).toBe(10);
    expect(tick(play(BREAK), 120).clock).toBe(0);
    expect(tick(play(BREAK), 130).clock).toBe(10);
  });

  it('comes again when the enemy answers, and not for healing', () => {
    const show = play([ourHit(11), theirHit(4)]);
    expect(tick(show, 60 + FEEL.gap + 60).clock).toBe(FEEL.gap);
    expect(tick(show, 60 + FEEL.gap + 70).clock).toBe(FEEL.gap + 10);
    expect(tick(play([{ type: 'heal', to: 'human', amount: 5 }]), 10).clock).toBe(10);
  });

  it('is the same with many small frames as with one long frame', () => {
    const start = play([...BREAK, theirHit(4)]);
    let small = start;
    for (let i = 0; i < 80; i++) small = tick(small, 10);
    expect(small).toEqual(tick(start, 800));
  });

  it('ends, so the game stops drawing when nothing moves', () => {
    expect(isPlaying(tick(play([...BREAK, theirHit(4)]), 5000))).toBe(false);
  });
});

describe('a tap during the animation', () => {
  it("lands the enemy's answer at once, so its number is still seen", () => {
    const show = skip(play([ourHit(11), theirHit(4)]));
    expect(isWaiting(show)).toBe(false);
    expect(show.landings.map((n) => [n.words, n.start])).toEqual([
      ['11', 0],
      ['4', 0],
    ]);
  });

  it('ends everything when nothing is waiting any more', () => {
    expect(isPlaying(skip(play([ourHit(11)])))).toBe(false);
    expect(isPlaying(skip(skip(play([...BREAK, theirHit(4)]))))).toBe(false);
  });
});

describe('push and flash', () => {
  it('push the target away by 8 and bring it back quickly', () => {
    const show = play([ourHit(11)]);
    expect(looksOf(show, 'enemy')).toEqual({ push: 8, flash: true });
    expect(looksOf(tick(show, 60), 'enemy')).toEqual({ push: 8, flash: true });
    const later = looksOf(tick(show, 60 + FEEL.pushTime / 2), 'enemy').push;
    expect(later).toBeGreaterThan(0);
    expect(later).toBeLessThan(8);
    expect(looksOf(tick(show, 60 + FEEL.pushTime), 'enemy')).toEqual({ push: 0, flash: false });
    expect(looksOf(show, 'human')).toEqual({ push: 0, flash: false });
  });

  it('push the heroes the other way, and healing pushes nobody', () => {
    const answered = tick(play([ourHit(11), theirHit(4)]), 60 + FEEL.gap);
    expect(looksOf(answered, 'human').push).toBe(-8);
    expect(looksOf(play([{ type: 'heal', to: 'human', amount: 5 }]), 'human')).toEqual({ push: 0, flash: false });
  });
});

describe('the shake', () => {
  const moves = (events: FightEvent[]) => {
    let show = play(events);
    let most = 0;
    for (let i = 0; i < 100; i++) {
      const { x, y } = shakeAt(show);
      most = Math.max(most, Math.abs(x), Math.abs(y));
      show = tick(show, 10);
    }
    return most;
  };

  it('is there only for a broken enemy and a big attack', () => {
    expect(moves([ourHit(11)])).toBe(0);
    expect(moves([ourHit(17, true), theirHit(4)])).toBe(0);
    expect(moves(BREAK)).toBeGreaterThan(3);
    expect(moves(BIG)).toBeGreaterThan(3);
    expect(moves(BREAK)).toBeLessThanOrEqual(FEEL.shake);
  });
});

describe('what the player sees while the enemy has not answered yet', () => {
  const after = (health: number): FightState => {
    const state = fight();
    state.human.health = health;
    return state;
  };

  it('keeps the old health until the number comes', () => {
    const show = play([ourHit(11), theirHit(4)], fight());
    expect(shownState(show, after(95)).human.health).toBe(99);
    expect(shownState(tick(show, 60 + FEEL.gap), after(95)).human.health).toBe(95);
  });

  it('does not say that the fight is lost before the last hit lands', () => {
    const lost: FightState = { ...after(0), result: 'lost' };
    const show = play([ourHit(11), theirHit(99)], fight());
    expect(shownState(show, lost).result).toBe('fighting');
    expect(shownState(tick(show, 60 + FEEL.gap), lost).result).toBe('lost');
  });
});

it('the two energy bars slide into one, and a tap finishes it', () => {
  const start = newShow(1000);
  expect(isPlaying(start)).toBe(true);
  expect(mergedShare(start)).toBe(0);
  const half = mergedShare(tick(start, 700));
  expect(half).toBeGreaterThan(0);
  expect(half).toBeLessThan(1);
  expect(mergedShare(tick(start, 1000))).toBe(1);
  expect(isPlaying(tick(start, 1000))).toBe(false);
  expect(mergedShare(skip(start))).toBe(1);
});
