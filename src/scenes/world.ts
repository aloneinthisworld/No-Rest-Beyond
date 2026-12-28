import { MEET } from '../data/meet';
import { PAIRS } from '../data/pairs';
import { FIGHT_TEXTS, HERO_NAMES, MENU_PANEL_TEXTS, SAVE_TEXTS, TALENT_TEXTS, WORLD_TEXTS } from '../data/texts';
import { WALK } from '../data/walk';
import { ZONES } from '../data/zones';
import { afterFight, breathe, fightWith, goTo, restAt } from '../game/game';
import type { Game } from '../game/game';
import { levelOf } from '../game/levels';
import { forget } from '../game/talents';
import { save } from '../save/saves';
import type { Saved, Slot } from '../save/saves';
import { ACTION_BOX, WORLD_BACK_BOX } from '../ui/buttons';
import { drawCondition } from '../ui/condition';
import { COLORS, fillBox } from '../ui/draw';
import { createHands } from '../ui/hands';
import { GAME_HEIGHT, GAME_WIDTH, isInside } from '../ui/screen';
import type { Point } from '../ui/screen';
import { drawWorld } from '../ui/world';
import { isCalm, standingEnemies, touched } from '../world/meet';
import type { Standing } from '../world/meet';
import { createWorld, createWorldAt, walk } from '../world/walk';
import { exitTaken, screenAt } from '../world/zones';
import { createFightScene } from './fight';
import { createLevelUp } from './level-up';
import { createMenu } from './menu';
import { createMessage } from './message';
import type { Panel } from './panel';
import { OWN_SLOTS, createSaveList, describeSave } from './save-list';
import { isEnter } from './scene';
import type { App, Scene } from './scene';
import { createTalents } from './talents';
import { createTitleScene } from './title';

interface Arrival {
  facing?: 1 | -1;
  /** The enemy they just ran away from. It does not attack again at once. */
  fledFrom?: string | null;
  /** The journey before a won fight, to see whether there is a new level. */
  before?: Game;
  /** They lost, and wake at the lamp. */
  wakes?: boolean;
}

/** Walking through the world. The game says where the pair is and who is left. */
export function createWorldScene(app: App, game: Game, { facing = 1, fledFrom = null, before, wakes }: Arrival = {}): Scene {
  const widthOf = () => screenAt(ZONES, game.place).width;
  let world = game.x === 0 ? createWorld(widthOf()) : createWorldAt(widthOf(), game.x, facing);
  /** The fingers and keys that walk. */
  const hands = createHands();
  let clock = 0;
  /** How long ago the pair came to this screen. */
  let arrived = 0;
  /** The enemy they walked into, while the picture closes, and for how long already. */
  let met: Standing | null = null;
  let closing = 0;
  /** What lies over the world. The pair stands still then. */
  let panel: Panel | null = null;
  /** How long the pair has been resting, or null. */
  let resting: number | null = null;
  /** How long ago the small bars changed. */
  let calm = 0;

  const close = () => (panel = null);
  const open = (next: Panel) => {
    hands.releaseAll();
    panel = next;
  };
  /** Remembers where the pair stands, and saves by itself. */
  const keep = () => {
    change({ ...game, x: world.human.x });
    app.save();
  };
  const goOn = { label: FIGHT_TEXTS.goOn, act: close };
  if (wakes) panel = createMessage(WORLD_TEXTS.wakes, WORLD_TEXTS.wakesLines, [goOn]);
  else if (before && levelOf(game.xp) > levelOf(before.xp)) panel = createLevelUp(before, game, [{ label: TALENT_TEXTS.title, act: () => openTalents(close) }, goOn]);

  const enemies = () => standingEnemies(game.place, screenAt(ZONES, game.place), game.beaten, clock);
  const change = (next: Game) => (app.game = game = next);

  function startFight({ key, id }: Standing): void {
    change({ ...game, x: world.human.x });
    const { facing: looks } = world.human;
    app.go(
      createFightScene(app, {
        setup: fightWith(game, id),
        done: (fight) => {
          const before = game;
          change(afterFight(game, key, fight));
          app.save();
          if (fight.result === 'lost') return createWorldScene(app, game, { wakes: true });
          return createWorldScene(app, game, { facing: looks, fledFrom: fight.result === 'won' ? null : key, before });
        },
      }),
    );
  }

  function openMenu(): void {
    open(
      createMenu([
        { label: TALENT_TEXTS.title, act: () => openTalents(openMenu) },
        { label: MENU_PANEL_TEXTS.save, act: openSaves },
        { label: MENU_PANEL_TEXTS.title_screen, act: goBack },
        { label: MENU_PANEL_TEXTS.close, act: close },
      ]),
    );
  }

  function openTalents(after: () => void): void {
    const done = () => {
      app.save();
      after();
    };
    open(createTalents(() => game, change, done));
  }

  /** Free, at every lamp. */
  function askToForget(): void {
    const { human, animal } = PAIRS[game.pair];
    const names = `${HERO_NAMES[human]} and ${HERO_NAMES[animal]}`;
    const yes = () => {
      change(forget(game, game.pair));
      openTalents(close);
    };
    open(
      createMessage(TALENT_TEXTS.forgetTitle, TALENT_TEXTS.forgetLines(names), [
        { label: TALENT_TEXTS.forgetYes, act: yes },
        { label: SAVE_TEXTS.replaceNo, act: close },
      ]),
    );
  }

  function openSaves(): void {
    const write = (slot: Slot) => {
      keep();
      const done = save(slot, game, Date.now());
      open(
        done
          ? createMessage(SAVE_TEXTS.saved, [SAVE_TEXTS.slot[slot], describeSave(game)], [goOn])
          : createMessage(SAVE_TEXTS.notSaved, SAVE_TEXTS.notSavedLines, [goOn]),
      );
    };
    const choose = (slot: Slot, saved: Saved | null) => {
      if (!saved) return write(slot);
      const answers = [
        { label: SAVE_TEXTS.replaceYes, act: () => write(slot) },
        { label: SAVE_TEXTS.replaceNo, act: openSaves },
      ];
      open(createMessage(SAVE_TEXTS.replace, [SAVE_TEXTS.slot[slot], describeSave(saved.game)], answers));
    };
    open(createSaveList(SAVE_TEXTS.title, OWN_SLOTS, choose, openMenu));
  }

  function goBack(): void {
    keep();
    app.go(createTitleScene(app, game.pair));
  }

  /** The lamp beside the pair, or undefined. */
  const lamp = () =>
    screenAt(ZONES, game.place).objects.find(({ id, x }) => id === 'lamp' && Math.abs(x - world.human.x) < MEET.near);

  function rest(): void {
    hands.releaseAll();
    resting = 0;
  }

  function live(time: number): void {
    arrived += time;
    const { heroes } = game;
    change(breathe(game, time));
    calm = game.heroes === heroes ? calm + time : 0;
    if (resting !== null) {
      const wasDark = resting >= MEET.restTime;
      resting += time;
      if (!wasDark && resting >= MEET.restTime) {
        change(restAt(game, world.human.x));
        app.save();
        calm = 0;
        panel = createMessage(WORLD_TEXTS.rested, WORLD_TEXTS.restedLines, [
          goOn,
          { label: TALENT_TEXTS.forget, act: askToForget },
        ]);
      }
      if (resting >= 2 * MEET.restTime) resting = null;
    }
    if (met || panel || resting !== null) {
      if (met) closing += time;
      world = walk(world, 0, time);
      return;
    }
    clock += time;
    world = walk(world, hands.direction(), time);
    const next = exitTaken(ZONES, game.place, world, hands.direction());
    if (next) {
      const { width } = screenAt(ZONES, next.place);
      world = createWorld(width, next.from);
      change(goTo(game, next.place, world.human.x));
      app.save();
      arrived = 0;
      fledFrom = null;
    }
    if (fledFrom && isCalm(enemies(), world.human.x, fledFrom)) fledFrom = null;
    met = touched(enemies(), world.human.x, fledFrom);
  }

  const sideOf = ({ x }: Point) => (x < GAME_WIDTH / 2 ? -1 : 1);
  return {
    moving: true,
    draw(ctx, time) {
      live(time);
      const view = {
        screen: screenAt(ZONES, game.place),
        enemies: enemies(),
        dark: Math.max(0, 1 - arrived / WALK.fadeTime),
        closed: Math.min(1, closing / MEET.closeTime),
        action: lamp() ? WORLD_TEXTS.rest : null,
        busy: panel !== null || resting !== null,
      };
      drawWorld(ctx, world, view, game.pair, app.pictures, clock);
      if (closing === 0) drawCondition(ctx, game, calm);
      if (resting !== null) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - Math.abs(resting / MEET.restTime - 1));
        fillBox(ctx, { x: 0, y: 0, width: GAME_WIDTH, height: GAME_HEIGHT }, COLORS.night);
        ctx.restore();
      }
      panel?.draw(ctx, time);
      if (met && closing >= MEET.closeTime) startFight(met);
    },
    down(point, by) {
      if (met || resting !== null) return;
      if (panel) panel.down(point);
      else if (isInside(point, WORLD_BACK_BOX)) openMenu();
      else if (lamp() && isInside(point, ACTION_BOX)) rest();
      else hands.press(by, sideOf(point));
    },
    move(point, by) {
      if (hands.isHeld(by)) hands.press(by, sideOf(point));
    },
    up: (by) => hands.release(by),
    key(code) {
      if (panel) panel.key(code);
      else if (resting !== null || met) return;
      else if (code === 'ArrowLeft' || code === 'KeyA') hands.press(code, -1);
      else if (code === 'ArrowRight' || code === 'KeyD') hands.press(code, 1);
      else if (code === 'Escape') openMenu();
      else if (isEnter(code) && lamp()) rest();
    },
    keyUp: (code) => hands.release(code),
    blur() {
      hands.releaseAll();
      keep();
    },
  };
}
