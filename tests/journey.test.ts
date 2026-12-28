import { beforeEach, expect, it, vi } from 'vitest';
import { TALKS } from '../src/data/talks';
import { ZONES } from '../src/data/zones';
import { newGame } from '../src/game/game';
import type { Game } from '../src/game/game';
import { decode, encode } from '../src/save/saves';
import { START as SETTINGS } from '../src/save/settings';
import type { App, Scene } from '../src/scenes/scene';
import { createWorldScene } from '../src/scenes/world';
import { createPictures } from '../src/ui/pictures';

const pen = new Proxy({}, { get: () => () => 0, set: () => true }) as unknown as CanvasRenderingContext2D;
const start = newGame(ZONES);

/** A small game without a browser. Saved is what a player would find after a reload. */
function play(game: Game) {
  const seen = { scene: null as Scene | null, saved: null as Game | null };
  const app = {
    pictures: createPictures((_, done) => done(null), () => {}),
    settings: { ...SETTINGS },
    sound: { music() {}, play() {} },
    game,
    go: (scene: Scene) => void (seen.scene = scene),
    save: () => void (seen.saved = app.game),
  } as unknown as App;
  const scene = createWorldScene(app, game);
  const wait = (time: number) => {
    for (let past = 0; past < time; past += 100) scene.draw(pen, 100);
  };
  return { app, seen, scene, wait };
}

beforeEach(() => {
  vi.useFakeTimers();
});

it('does not count a talk that the player leaves in the middle', () => {
  const { app, seen, scene, wait } = play({ ...start, x: 330 });
  wait(200);
  scene.key('Enter');
  wait(300);
  scene.blur!();
  expect(seen.saved!.flags).toEqual([]);
  for (let n = 0; n < 60; n++) scene.key('Enter');
  expect(app.game!.flags.length).toBeGreaterThan(0);
});

it('says the talk after a won fight again, until it was heard to its end', () => {
  const talk = Object.keys(TALKS)[0];
  const { app, seen, scene, wait } = play({ ...start, says: talk, x: 100 });
  wait(200);
  scene.blur!();
  expect(seen.saved!.says).toBe(talk);
  for (let n = 0; n < 60 && app.game!.says; n++) scene.key('Enter');
  expect(app.game!.says).toBeNull();
  expect(seen.saved!.says).toBeNull();
});

it('loads a save from before there were such talks, and forgets a talk that is gone', () => {
  const { says: _, ...old } = start;
  expect(decode(encode(old as Game, 1), ZONES)!.game.says).toBeNull();
  expect(decode(encode({ ...start, says: 'nobodySaysThis' }, 1), ZONES)!.game.says).toBeNull();
});

it('is not attacked at once by an enemy that stands beside the pair after loading', () => {
  const [boar] = ZONES[0].screens[0].enemies;
  const near = play({ ...start, x: boar.x - 60 });
  near.wait(2000);
  expect(near.seen.scene).toBeNull();
  // From further away the fight begins as always.
  const far = play({ ...start, x: boar.x - 300 });
  far.wait(100);
  far.scene.key('ArrowRight');
  far.wait(4000);
  expect(far.seen.scene).not.toBeNull();
});
