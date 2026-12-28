import { describe, expect, it } from 'vitest';
import { createFight } from '../src/combat/fight';
import { step } from '../src/combat/step';
import type { Choice, Side } from '../src/combat/types';
import { EFFECTS } from '../src/data/effects';
import { FEEL } from '../src/data/feel';
import { SKILLS, SKILL_IDS } from '../src/data/skills';
import type { Learned, SkillId } from '../src/data/skills';
import { START } from '../src/save/settings';
import { actPose } from '../src/ui/acts';
import { drawFight } from '../src/ui/fight';
import { addEvents, isComing, isPlaying, isWaiting, newShow, shownState, skip, tick } from '../src/ui/show';

const MOVING = Object.keys(EFFECTS) as SkillId[];
const all = Object.fromEntries(SKILL_IDS.map((id) => [id, 1])) as Learned;

function use(id: SkillId) {
  const { hero } = SKILLS[id];
  const second = hero === 'soraya' || hero === 'dexter';
  const before = createFight({ human: second ? 'soraya' : 'viktor', animal: second ? 'dexter' : 'rose', level: 5, enemyLevel: 5, skills: all });
  before.turn = (hero === 'rose' || hero === 'dexter' ? 'animal' : 'human') as Side;
  before.human.health -= 20;
  const choice: Choice = { type: 'skill', skill: id, target: 'animal' };
  const { state, events } = step(before, choice, () => 0.5);
  return { state, show: addEvents(newShow(), events, before, choice) };
}

describe('the movement of a skill', () => {
  it.each(MOVING)('%s begins and ends where the hero stands', (id) => {
    const { time } = EFFECTS[id]!;
    for (const at of [0, time - 1, time, time + 500]) {
      const { x, y, scaleX, turn, alpha } = actPose(id, at);
      expect([Math.abs(x) < 3, Math.abs(y) < 5, Math.abs(turn) < 0.02, alpha]).toEqual([true, true, true, 1]);
      expect(scaleX).toBeCloseTo(1, 1);
    }
  });

  it.each(MOVING)('%s hits when the movement arrives, and the enemy answers after it', (id) => {
    const { wait, time } = EFFECTS[id]!;
    const { show } = use(id);
    const ours = show.landings.filter(({ on, kind }) => on === 'enemy' && kind !== 'bleed');
    const theirs = show.landings.filter(({ on, isHit }) => on !== 'enemy' && isHit);
    if (ours.length > 0) expect(ours[0].start).toBe(wait);
    for (const { start } of theirs) expect(start).toBeGreaterThanOrEqual(Math.max(time, (ours.at(-1)?.start ?? 0) + FEEL.gap));
  });

  it.each(MOVING)('%s can be drawn at every moment, and then it is over', (id) => {
    const pen = new Proxy({}, { get: () => () => 0, set: () => true }) as unknown as CanvasRenderingContext2D;
    let { show, state } = use(id);
    for (let i = 0; i < 200; i++) {
      drawFight(pen, state, [], null, show, START);
      show = tick(show, 25);
    }
    expect(isPlaying(show)).toBe(false);
  });

  it('keeps the words back until the hit arrives', () => {
    const { show } = use('bite');
    expect(isComing(show)).toBe(true);
    expect(isComing(tick(show, EFFECTS.bite!.wait))).toBe(false);
    expect(isComing(skip(show))).toBe(false);
    expect(isComing(use('slow').show)).toBe(false);
  });

  it('is skipped by a tap, and the hits still land', () => {
    const { show } = use('timeCut');
    expect(isWaiting(show)).toBe(true);
    const after = skip(show);
    expect(after.act).toBeNull();
    expect(isWaiting(after)).toBe(false);
    expect(after.landings).toHaveLength(show.landings.length);
  });

  it('never says that the fight is won before the last hit is seen', () => {
    const { show, state } = use('bite');
    const won = { ...state, result: 'won' as const };
    expect(shownState(show, won).result).toBe('fighting');
    expect(shownState(skip(show), won).result).toBe('won');
  });
});
