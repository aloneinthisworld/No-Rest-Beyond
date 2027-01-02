import { CODE_TEXTS, SAVE_TEXTS, TITLE_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import { newGame } from '../game/game';
import { fromCode, toCode } from '../save/code';
import { SLOTS, load } from '../save/saves';
import type { Saved } from '../save/saves';
import { BIG_BOXES, SETTINGS_BOX, TEST_ROOM_BOX } from '../ui/buttons';
import { openCodeBox } from '../ui/code-box';
import { isInside } from '../ui/screen';
import { drawTitle } from '../ui/title';
import { enterZone } from './loading';
import { createMessage } from './message';
import type { Panel } from './panel';
import { createSettings } from './settings';
import { createSaveList, describeSave } from './save-list';
import { isEnter, numberOf } from './scene';
import type { App, Scene } from './scene';
import { createTestRoom } from './test-room';
import { createWorldScene } from './world';

export function createTitleScene(app: App): Scene {
  let panel: Panel | null = null;
  let time = 0;
  const close = () => (panel = null);
  app.sound.music('music_title_01');

  function play({ game, older }: Saved): void {
    const start = () => {
      app.testing = false;
      app.game = game;
      app.save();
      enterZone(app, game.place.zone, () => createWorldScene(app, game));
    };
    if (older) panel = createMessage(SAVE_TEXTS.older, SAVE_TEXTS.olderLines, [{ label: TITLE_TEXTS.goOn, act: start }]);
    else start();
  }

  function startNew(): void {
    const start = () => {
      app.testing = false;
      const game = (app.game = newGame(ZONES, Date.now() % 1e9));
      enterZone(app, game.place.zone, () => createWorldScene(app, game));
      app.save();
    };
    if (!saved) return start();
    panel = createMessage(SAVE_TEXTS.startNew, SAVE_TEXTS.startNewLines, [
      { label: SAVE_TEXTS.startNewYes, act: start },
      { label: SAVE_TEXTS.replaceNo, act: close },
    ]);
  }

  function openSaves(): void {
    const more = [
      { label: CODE_TEXTS.give, act: giveCode },
      { label: CODE_TEXTS.take, act: takeCode },
    ];
    panel = createSaveList(SAVE_TEXTS.loadTitle, SLOTS, (_, found) => found && play(found), close, more);
  }
  function giveCode(): void {
    const give = (_: unknown, found: Saved | null) => found && openCodeBox({ words: toCode(found.game, found.at) });
    panel = createSaveList(CODE_TEXTS.which, SLOTS, give, openSaves);
  }
  function takeCode(): void {
    const use = (words: string) => {
      const game = fromCode(words, ZONES);
      if (!game) return CODE_TEXTS.wrong;
      panel = createMessage(CODE_TEXTS.found, [describeSave(game), SAVE_TEXTS.startNewLines[0]], [
        { label: CODE_TEXTS.play, act: () => play({ game, at: Date.now(), older: false }) },
        { label: SAVE_TEXTS.replaceNo, act: openSaves },
      ]);
      app.redraw();
      return null;
    };
    openCodeBox({ use });
  }

  /** What stood here when the title opened. */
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
    { box: SETTINGS_BOX, act: () => (panel = createSettings(app, close)) },
    { box: TEST_ROOM_BOX, act: () => (panel = createTestRoom(app, () => createTitleScene(app), close)) },
  ];
  return {
    moving: true,
    draw(ctx, passed) {
      time += passed;
      drawTitle(ctx, panel ? null : big.map(({ label }) => label), time, app.pictures);
      panel?.draw(ctx, passed);
    },
    down: (point) => (panel ? panel.down(point) : choices.find(({ box }) => isInside(point, box))?.act()),
    key: (code) => (panel ? panel.key(code) : choices[isEnter(code) ? 0 : numberOf(code) - 1]?.act()),
  };
}
