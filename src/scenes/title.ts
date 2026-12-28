import { BOSS_TEST } from '../data/balance';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { ZONES } from '../data/zones';
import { newGame } from '../game/game';
import { PAIR_BOX, SHAKE_BOX, START_BOSS_BOX, START_BOX, WALK_BOX } from '../ui/buttons';
import { isInside } from '../ui/screen';
import { drawTitle } from '../ui/title';
import { createFightScene } from './fight';
import { isEnter, numberOf } from './scene';
import type { App, Scene } from './scene';
import { createWorldScene } from './world';

const TEST_BOSS_LEVEL = 4;

export function createTitleScene(app: App, pair: PairId = 'first'): Scene {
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
  const walk = () => {
    app.game ??= newGame(ZONES);
    app.game = { ...app.game, pair };
    app.go(createWorldScene(app, app.game));
  };
  const choices = [
    { box: START_BOX, act: () => app.go(fight(false)) },
    { box: START_BOSS_BOX, act: () => app.go(fight(true)) },
    { box: PAIR_BOX, act: () => (pair = pair === 'first' ? 'second' : 'first') },
    { box: SHAKE_BOX, act: () => app.toggle('shake') },
    { box: WALK_BOX, act: walk },
  ];
  return {
    moving: false,
    draw: (ctx) => drawTitle(ctx, pair, app.settings.shake),
    down: (point) => choices.find(({ box }) => isInside(point, box))?.act(),
    key: (code) => choices[isEnter(code) ? 0 : numberOf(code) - 1]?.act(),
  };
}
