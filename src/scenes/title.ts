import { BOSS_TEST } from '../data/balance';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { SAVE_TEXTS, TITLE_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import { newGame } from '../game/game';
import { SLOTS, load } from '../save/saves';
import type { Saved } from '../save/saves';
import { BIG_BOXES, PAIR_BOX, SETTINGS_BOX, START_BOSS_BOX, START_BOX } from '../ui/buttons';
import { isInside } from '../ui/screen';
import { drawTitle } from '../ui/title';
import { createFightScene } from './fight';
import { createMessage } from './message';
import type { Panel } from './panel';
import { createSettings } from './settings';
import { createSaveList } from './save-list';
import { isEnter, numberOf } from './scene';
import type { App, Scene } from './scene';
import { createWorldScene } from './world';

const TEST_BOSS_LEVEL = 4;

export function createTitleScene(app: App, pair: PairId = 'first'): Scene {
  let panel: Panel | null = null;
  const close = () => (panel = null);

  /** The test fights. They have nothing to do with the journey. */
  const fight = (boss: boolean): Scene =>
    createFightScene(app, {
      setup: boss
        ? {
            ...PAIRS[pair],
            level: TEST_BOSS_LEVEL - BOSS_TEST.levelsBelow,
            enemyLevel: TEST_BOSS_LEVEL,
            boss,
            bag: BOSS_TEST.bag,
          }
        : { ...PAIRS[pair], level: 1, enemy: 'thornBoar', bag: { honeyBread: 2, mintTea: 0 } },
      again: () => fight(boss),
      done: () => createTitleScene(app, pair),
    });

  function play({ game, older }: Saved): void {
    const start = () => {
      app.game = game;
      app.go(createWorldScene(app, game));
    };
    if (older) panel = createMessage(SAVE_TEXTS.older, SAVE_TEXTS.olderLines, [{ label: TITLE_TEXTS.goOn, act: start }]);
    else start();
  }

  function startNew(): void {
    const start = () => {
      app.game = newGame(ZONES, Date.now() % 1e9);
      app.go(createWorldScene(app, app.game));
      app.save();
    };
    if (!saved) return start();
    panel = createMessage(SAVE_TEXTS.startNew, SAVE_TEXTS.startNewLines, [
      { label: SAVE_TEXTS.startNewYes, act: start },
      { label: SAVE_TEXTS.replaceNo, act: close },
    ]);
  }

  const openSaves = () =>
    (panel = createSaveList(SAVE_TEXTS.loadTitle, SLOTS, (_, found) => found && play(found), close));

  const saved = load('auto', ZONES);
  const big = saved
    ? [
        { label: TITLE_TEXTS.goOn, act: () => play(saved) },
        { label: TITLE_TEXTS.newGame, act: startNew },
        { label: TITLE_TEXTS.load, act: openSaves },
      ]
    : [
        { label: TITLE_TEXTS.newGame, act: startNew },
        { label: TITLE_TEXTS.load, act: openSaves },
      ];
  const choices = [
    ...big.map(({ act }, n) => ({ box: BIG_BOXES[n], act })),
    { box: START_BOX, act: () => app.go(fight(false)) },
    { box: START_BOSS_BOX, act: () => app.go(fight(true)) },
    { box: PAIR_BOX, act: () => (pair = pair === 'first' ? 'second' : 'first') },
    { box: SETTINGS_BOX, act: () => (panel = createSettings(app, close)) },
  ];
  return {
    moving: false,
    draw(ctx) {
      drawTitle(ctx, big.map(({ label }) => label), pair);
      panel?.draw(ctx, 0);
    },
    down: (point) => (panel ? panel.down(point) : choices.find(({ box }) => isInside(point, box))?.act()),
    key: (code) => (panel ? panel.key(code) : choices[isEnter(code) ? 0 : numberOf(code) - 1]?.act()),
  };
}
