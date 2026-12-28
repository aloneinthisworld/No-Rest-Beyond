import { MAP } from '../data/map';
import { FIGHT_TEXTS, MAP_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import type { Game, Lamp } from '../game/game';
import { lampsIn, mayTravel } from '../game/travel';
import { button } from '../ui/kit';
import { drawMap, pointBox } from '../ui/map';
import { isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import type { Answer, Panel } from './panel';
import { isEnter } from './scene';

/** The buttons stand at the right end, Back last. */
const answerBox = (n: number, count: number): Box => ({ x: 946 - (count - n) * 180, y: 446, width: 170, height: 84 });

/** The road with thirteen places. The pair can go to every lamp it has used. */
export function createMap(game: Game, travel: (lamp: Lamp) => void, close: () => void): Panel {
  let chosen = Math.max(0, MAP.findIndex(({ zone }) => zone === game.place.zone));
  let time = 0;
  const zoneNow = () => MAP[chosen].zone;
  const isKnown = () => zoneNow() === game.place.zone || lampsIn(game, zoneNow()).length > 0;

  function lines(): string[] {
    const name = isKnown() ? ZONES.find(({ id }) => id === zoneNow())!.name : MAP_TEXTS.unknown;
    if (zoneNow() === game.place.zone) return [name, MAP_TEXTS.here];
    if (!isKnown()) return [name, MAP_TEXTS.unknownLine];
    return [name, mayTravel(ZONES, game) ? MAP_TEXTS.lamps : MAP_TEXTS.notNow];
  }
  function answers(): Answer[] {
    const lamps = mayTravel(ZONES, game) ? lampsIn(game, zoneNow()) : [];
    return [
      ...lamps.map((lamp, n) => ({ label: MAP_TEXTS.go(lamps.length > 1 ? n + 1 : null), act: () => travel(lamp) })),
      { label: FIGHT_TEXTS.back, act: close },
    ];
  }
  return {
    draw(ctx, passed) {
      time += passed;
      const lit = MAP.map(({ zone }) => zone).filter((zone) => lampsIn(game, zone).length > 0);
      drawMap(ctx, { here: game.place.zone, chosen: zoneNow(), lit, lines: lines() }, time);
      const all = answers();
      all.forEach(({ label }, n) => button(ctx, answerBox(n, all.length), label, true));
    },
    down(point) {
      const all = answers();
      const answer = all.find((_, n) => isInside(point, answerBox(n, all.length)));
      if (answer) return answer.act();
      const found = MAP.findIndex((_, n) => isInside(point, pointBox(n)));
      if (found >= 0) chosen = found;
    },
    key(code) {
      if (code === 'ArrowRight' || code === 'KeyD') chosen = (chosen + 1) % MAP.length;
      else if (code === 'ArrowLeft' || code === 'KeyA') chosen = (chosen + MAP.length - 1) % MAP.length;
      else if (code === 'Escape') close();
      else if (isEnter(code)) answers()[0].act();
    },
  };
}
