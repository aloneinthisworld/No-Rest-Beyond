import { MEET } from '../data/meet';
import { QUESTS } from '../data/quests';
import type { QuestId } from '../data/quests';
import type { Flag } from '../data/talk';
import { TALKS } from '../data/talks';
import { PAIRS } from '../data/pairs';
import { SHOPS } from '../data/shops';
import {
  BAG_TEXTS,
  FIGHT_TEXTS,
  HERO_NAMES,
  MAP_TEXTS,
  MENU_PANEL_TEXTS,
  PARTY_TEXTS,
  QUEST_TEXTS,
  SAVE_TEXTS,
  SETTING_TEXTS,
  SHOP_TEXTS,
  TALENT_TEXTS,
  TALK_TEXTS,
  WORLD_TEXTS,
} from '../data/texts';
import { WALK } from '../data/walk';
import { ZONES } from '../data/zones';
import { afterFight, breathe, fightWith, goTo, restAt } from '../game/game';
import type { Game, Lamp } from '../game/game';
import { inParty, otherPair, partyAt } from '../game/party';
import { travelTo } from '../game/travel';
import { levelOf } from '../game/levels';
import { signOf, wishOf } from '../game/people';
import { finishQuest, happened, startQuest } from '../game/quests';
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
import { createBag } from './bag';
import { createFightScene } from './fight';
import { createLevelUp } from './level-up';
import { enterZone } from './loading';
import { createMap } from './map';
import { createMenu } from './menu';
import { createMessage } from './message';
import type { Answer, Desk, Panel } from './panel';
import { createQuestLog, rewardLines } from './quest-log';
import { OWN_SLOTS, createSaveList, describeSave } from './save-list';
import { isEnter } from './scene';
import type { App, Scene } from './scene';
import { createSettings } from './settings';
import { createShop } from './shop';
import { createTalk } from './talk';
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
  /** The other pair walks here. */
  changed?: boolean;
}

/** Walking through the world. The game says where the pair is and who is left. */
export function createWorldScene(app: App, game: Game, { facing = 1, fledFrom = null, before, wakes, changed }: Arrival = {}): Scene {
  /** Where only one pair walks, it is that pair. */
  const settle = (next: Game) => (app.game = game = inParty(next, partyAt(ZONES, next)));
  settle(game);
  const playMusic = () => app.sound.music(screenAt(ZONES, game.place).music);
  playMusic();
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
  const levelUp = (from: Game) => createLevelUp(from, game, [{ label: TALENT_TEXTS.title, act: () => openTalents(close) }, goOn]);
  if (wakes) panel = createMessage(WORLD_TEXTS.wakes, WORLD_TEXTS.wakesLines, [goOn]);

  else {
    const celebrate = () => (before && levelOf(game.xp) > levelOf(before.xp) ? open(levelUp(before)) : close());
    if (changed) welcome();
    else if (game.says) say(game.says, celebrate);
    else celebrate();
  }

  const enemies = () => standingEnemies(game.place, screenAt(ZONES, game.place), game, clock);
  const change = (next: Game) => (app.game = game = next);
  // Whoever stands too close already, like after loading a save, waits until the pair has gone away once.
  fledFrom ??= touched(enemies(), world.human.x, null)?.key ?? null;

  /** Some enemies have something to say first. */
  function meetEnemy(enemy: Standing): void {
    const { before } = placedAt(enemy);
    if (before && !game.flags.includes(before)) {
      met = null;
      closing = 0;
      say(before, () => {
        // Said once. After a lost fight nobody wants to hear it again.
        change({ ...game, flags: [...game.flags, before] });
        app.save();
        startFight(enemy);
      });
    } else {
      startFight(enemy);
    }
  }
  const placedAt = ({ key }: Standing) => screenAt(ZONES, game.place).enemies[Number(key.split('/')[2])];

  function startFight(enemy: Standing): void {
    const { key, id, golden } = enemy;
    const { after } = placedAt(enemy);
    change({ ...game, x: world.human.x });
    const { facing: looks } = world.human;
    app.go(
      createFightScene(app, {
        setup: fightWith(game, id, golden),
        done: (fight) => {
          const before = game;
          const won = fight.result === 'won';
          change({ ...afterFight(game, key, fight), says: (won && after) || null });
          app.save();
          if (fight.result === 'lost') return createWorldScene(app, game, { wakes: true });
          return createWorldScene(app, game, { facing: looks, fledFrom: won ? null : key, before });
        },
      }),
    );
  }

  function openMenu(): void {
    open(
      createMenu([
        { label: BAG_TEXTS.open, act: () => open(createBag(desk, leave(openMenu))) },
        { label: TALENT_TEXTS.title, act: () => openTalents(openMenu) },
        { label: QUEST_TEXTS.open, act: () => open(createQuestLog(game, openMenu)) },
        { label: MAP_TEXTS.open, act: () => open(createMap(game, travel, openMenu)) },
        ...(partyAt(ZONES, game) === 'all' ? [{ label: PARTY_TEXTS.swap, act: swap }] : []),
        { label: SETTING_TEXTS.title, act: () => open(createSettings(app, openMenu)) },
        { label: MENU_PANEL_TEXTS.save, act: openSaves },
        { label: MENU_PANEL_TEXTS.title_screen, act: goBack },
        { label: MENU_PANEL_TEXTS.close, act: close },
      ]),
    );
  }

  /** The other pair takes over. */
  function welcome(): void {
    const { human, animal } = PAIRS[game.pair];
    open(createMessage(PARTY_TEXTS.comes(HERO_NAMES[human], HERO_NAMES[animal]), [PARTY_TEXTS.line], [goOn]));
  }

  function travel(lamp: Lamp): void {
    change({ ...game, x: world.human.x });
    const there = (app.game = travelTo(game, lamp));
    app.save();
    enterZone(app, lamp.place.zone, () => createWorldScene(app, there));
  }

  function swap(): void {
    change(otherPair(game));
    app.save();
    close();
  }

  const desk: Desk = { game: () => game, change, open };
  /** Saves by itself when a screen that changes something is closed. */
  const leave = (after: () => void) => () => {
    app.save();
    after();
  };
  const openTalents = (after: () => void) => open(createTalents(() => game, change, leave(after)));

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
    app.go(createTitleScene(app));
  }

  /** What the pair can do where it stands, or undefined. */
  function here(): Answer | undefined {
    const near = screenAt(ZONES, game.place).objects.filter(({ x }) => Math.abs(x - world.human.x) < MEET.near);
    const shop = SHOPS[game.place.zone];
    if (near.some(({ id }) => id === 'lamp')) return { label: WORLD_TEXTS.rest, act: rest };
    if (shop && near.some(({ id }) => id === 'shop')) {
      return { label: SHOP_TEXTS.open, act: () => open(createShop(desk, shop, leave(close))) };
    }
    const person = screenAt(ZONES, game.place).people.find(({ x }) => Math.abs(x - world.human.x) < MEET.near);
    if (person) return { label: TALK_TEXTS.talk, act: () => talkTo(person.id) };
    return undefined;
  }

  function say(talk: string, after: () => void): void {
    const done = (flags: Flag[]) => {
      change({ ...game, says: null, flags: [...new Set([...game.flags, ...flags])] });
      app.save();
      after();
    };
    open(createTalk(app, TALKS[talk], done));
  }

  function talkTo(person: string): void {
    const wish = wishOf(game, person);
    /** A talk counts for a quest only when it was heard to its end. */
    const hear = (talk: string, after: () => void) =>
      say(talk, () => {
        change(happened(game, { type: 'talk', person }));
        app.save();
        after();
      });
    if (wish.type === 'talk') return hear(wish.talk, close);
    const { quest } = wish;
    const { talks, title, steps } = QUESTS[quest];
    if (wish.type === 'going') return hear(talks.going, close);
    if (wish.type === 'end') return hear(talks.end, () => thank(quest));
    const accept = () => {
      change(startQuest(game, quest));
      app.save();
      close();
    };
    const answers = [{ label: QUEST_TEXTS.yes, act: accept }, { label: QUEST_TEXTS.later, act: close }];
    hear(talks.start, () => open(createMessage(title, [steps[0].says, QUEST_TEXTS.fresh], answers)));
  }

  /** The reward, and then perhaps a new level. */
  function thank(quest: QuestId): void {
    const before = game;
    change(finishQuest(game, quest));
    app.save();
    const act = () => (levelOf(game.xp) > levelOf(before.xp) ? open(levelUp(before)) : close());
    open(createMessage(QUEST_TEXTS.done, rewardLines(quest), [{ ...goOn, act }]));
  }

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
      const { pair, place } = game;
      settle(goTo(game, next.place, world.human.x));
      app.save();
      arrived = 0;
      if (game.place.zone !== place.zone) {
        const arrival = { facing: world.human.facing, changed: game.pair !== pair };
        enterZone(app, game.place.zone, () => createWorldScene(app, game, arrival));
        return;
      }
      playMusic();
      fledFrom = null;
    }
    if (fledFrom && isCalm(enemies(), world.human.x, fledFrom)) fledFrom = null;
    met = touched(enemies(), world.human.x, fledFrom);
  }

  const sideOf = ({ x }: Point) => (x < GAME_WIDTH / 2 ? -1 : 1);
  return {
    moving: true,
    pauses: true,
    draw(ctx, time) {
      live(time);
      const view = {
        screen: screenAt(ZONES, game.place),
        enemies: enemies(),
        dark: Math.max(0, 1 - arrived / WALK.fadeTime),
        closed: Math.min(1, closing / MEET.closeTime),
        action: here()?.label ?? null,
        busy: panel !== null || resting !== null,
        signs: Object.fromEntries(screenAt(ZONES, game.place).people.map(({ id }) => [id, signOf(game, id)])),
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
      if (met && closing >= MEET.closeTime) meetEnemy(met);
    },
    down(point, by) {
      if (met || resting !== null) return;
      if (panel) panel.down(point);
      else if (isInside(point, WORLD_BACK_BOX)) openMenu();
      else if (here() && isInside(point, ACTION_BOX)) here()!.act();
      else hands.press(by, sideOf(point));
    },
    move(point, by) {
      if (hands.isHeld(by)) hands.press(by, sideOf(point));
    },
    up(by) {
      hands.release(by);
      panel?.up?.();
    },
    key(code) {
      if (panel) panel.key(code);
      else if (resting !== null || met) return;
      else if (code === 'ArrowLeft' || code === 'KeyA') hands.press(code, -1);
      else if (code === 'ArrowRight' || code === 'KeyD') hands.press(code, 1);
      else if (code === 'Escape') openMenu();
      else if (isEnter(code)) here()?.act();
    },
    keyUp: (code) => hands.release(code),
    blur() {
      hands.releaseAll();
      panel?.up?.();
      keep();
    },
  };
}
