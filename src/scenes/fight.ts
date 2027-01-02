import { createFight } from '../combat/fight';
import type { FightSetup } from '../combat/fight';
import { seededRandom } from '../combat/random';
import { step, whyNot } from '../combat/step';
import type { Choice, FightState } from '../combat/types';
import { FEEL } from '../data/feel';
import type { SkillId } from '../data/skills';
import { FIGHT_TEXTS, HERO_NAMES, REFUSALS } from '../data/texts';
import { AFTER_BOXES, BUTTONS, SPEED_BOX, buttonAt, buttonBox, choiceFor } from '../ui/buttons';
import type { ButtonId } from '../ui/buttons';
import { ENTRANCE, drawEntrance } from '../ui/boss';
import { describe } from '../ui/describe';
import { drawFight, findSign } from '../ui/fight';
import { signWords } from '../ui/signs';
import { isMenu, menuEntries, pageOf, rowAt, targetEntries } from '../ui/menu';
import type { MenuEntry, MenuId } from '../ui/menu';
import { USUAL, nextMood } from '../ui/mood';
import { isInside } from '../ui/screen';
import { skillSound } from '../world/files';
import { addEvents, isPlaying, isWaiting, newShow, shownState, skip, tick } from '../ui/show';
import { isEnter, numberOf } from './scene';
import type { App, Scene } from './scene';

interface FightPlan {
  setup: FightSetup;
  /** The painted place where they meet, like bg_zone01_a. */
  background: string;
  /** Only the test fights can be fought again at once. */
  again?: () => Scene;
  /** What comes after the fight. */
  done: (fight: FightState) => Scene;
}

export function createFightScene(app: App, { setup, again, done, background }: FightPlan): Scene {
  const random = seededRandom(Date.now());
  let fight = createFight(setup);
  let lines: string[] = [];
  /** The open list, or null. */
  let menu: MenuId | null = null;
  /** The skill that waits for a target, or null. Its list lies over the menu. */
  let asking: SkillId | null = null;
  /** The page of a long list. */
  let page = 0;
  /** Hits and numbers that are being played. The fight itself never waits for them. */
  let show = newShow(fight.merged ? FEEL.mergeWait + FEEL.mergeTime : 0);
  /** The heroes breathe with this. It stands still while a hit freezes the picture. */
  let breathing = 0;
  let animalMood = USUAL;
  /** The time left in which the name of a boss is shown. */
  let entrance = fight.enemy.boss ? ENTRANCE : 0;

  app.sound.music(fight.enemy.boss ? 'music_boss_01' : 'music_fight_01');

  const goOn = () => app.go(done(fight));
  const after = again
    ? [
        { label: FIGHT_TEXTS.again, act: () => app.go(again()) },
        { label: FIGHT_TEXTS.back, act: goOn },
      ]
    : [{ label: FIGHT_TEXTS.goOn, act: goOn }];

  const isFighting = () => fight.result === 'fighting';
  /** It goes on only when the player has seen how the fight ended. */
  const isOver = () => !isFighting() && !isWaiting(show);

  const list = (): MenuEntry[] | null => 
    asking ? targetEntries(fight, asking) : menu && pageOf(menuEntries(fight, menu), page);
  /** One list back, from the target to the menu and from there to the buttons. */
  function back(): void {
    if (asking) asking = null;
    else menu = null;
  }

  function press(button: ButtonId): void {
    if (!isMenu(button)) {
      choose(choiceFor(button));
    } else if (menuEntries(fight, button).length > 0) {
      menu = button;
      page = 0;
    } else {
      const label = BUTTONS.find(({ id }) => id === button)!.label;
      lines = [button === 'item' ? REFUSALS.noneLeft : REFUSALS.nothingThere(HERO_NAMES[fight[fight.turn].id], label)];
    }
  }

  /** An entry that cannot be used does nothing, and the list stays open. */
  function pressRow(row: number): void {
    const entry = list()?.[row];
    if (entry?.refusal !== null || !entry) return;
    if (entry.asks) asking = entry.asks;
    else if (!entry.choice) page += 1;
    else choose(entry.choice);
  }

  function choose(choice: Choice): void {
    const refusal = whyNot(fight, choice);
    if (refusal) {
      lines = [refusal];
    } else {
      const result = step(fight, choice, random);
      show = addEvents(show, result.events, fight, choice);
      if (choice.type === 'skill') app.sound.play(skillSound(choice.skill));
      fight = result.state;
      lines = describe(result.events, fight);
    }
    menu = asking = null;
  }

  return {
    moving: true,
    pauses: true,
    draw(ctx, time) {
      if (entrance > 0) entrance = Math.max(0, entrance - time);
      else show = isPlaying(show) ? tick(show, time * (app.settings.fast ? FEEL.fastTimes : 1)) : show;
      if (show.frozen === 0) breathing += time;
      animalMood = nextMood(animalMood, shownState(show, fight).animal, time);
      const labels = after.map(({ label }) => label);
      drawFight(ctx, fight, lines, list(), show, app.settings, app.pictures, breathing, animalMood, labels, background);
      if (entrance > 0) drawEntrance(ctx, fight.enemy.name, entrance);
    },
    down(point) {
      if (entrance > 0) {
        entrance = 0;
      } else if (menu) {
        const row = rowAt(point, list()!.length);
        if (row === null) menu = asking = null;
        else pressRow(row);
      } else if (isInside(point, SPEED_BOX)) {
        app.toggle('fast');
      } else if (isFighting() && buttonAt(point)) {
        press(buttonAt(point)!);
      } else {
        const next = isOver() && after.find((_, n) => isInside(point, AFTER_BOXES[n]));
        const sign = isFighting() && !isWaiting(show) && findSign(point, fight);
        if (next) next.act();
        else if (sign) lines = [signWords(sign)];
        else show = skip(show);
      }
    },
    key(code) {
      const number = numberOf(code);
      if (entrance > 0) {
        entrance = 0;
      } else if (menu) {
        if (code === 'Escape') back();
        else if (number > 0) pressRow(number - 1);
      } else if (number === 6) {
        app.toggle('fast');
      } else if (isFighting() && number > 0 && number <= BUTTONS.length) {
        const { x, y } = buttonBox(number - 1);
        app.press({ x: x + 1, y: y + 1 });
        press(BUTTONS[number - 1].id);
      } else if (isEnter(code)) {
        if (isOver()) after[0].act();
        else show = skip(show);
      } else if (code === 'Escape' && isOver()) {
        goOn();
      }
    },
  };
}
