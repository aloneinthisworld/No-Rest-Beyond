import type { FightSetup } from '../combat/fight';
import { BOSS_TEST, MAX_LEVEL } from '../data/balance';
import type { HeroId } from '../data/balance';
import { ENEMIES } from '../data/enemies';
import type { EnemyId } from '../data/enemies';
import { GEAR, GEAR_IDS, SLOTS } from '../data/gear';
import type { GearId } from '../data/gear';
import { ITEM_IDS } from '../data/items';
import { PAIRS } from '../data/pairs';
import type { PairId } from '../data/pairs';
import { SKILL_IDS, TEST_SKILLS } from '../data/skills';
import type { Learned, Rank } from '../data/skills';
import { FIGHT_TEXTS, HERO_NAMES, TEST_TEXTS, TITLE_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import { canWear, powerOf } from '../game/gear';
import type { Worn } from '../game/gear';
import { newGame } from '../game/game';
import type { Game } from '../game/game';
import { xpForLevel } from '../game/levels';
import { screenAt } from '../world/zones';
import { buttonBox } from '../ui/buttons';
import { COLORS, text } from '../ui/draw';
import { backdrop, button, panel } from '../ui/kit';
import { GAME_WIDTH, isInside } from '../ui/screen';
import type { Box } from '../ui/screen';
import { createFightScene } from './fight';
import { enterZone } from './loading';
import type { Panel } from './panel';
import { isEnter, numberOf } from './scene';
import type { App, Scene } from './scene';
import { createWorldScene } from './world';

// Only for testing. Take it out before release.

type EnemyPick = EnemyId | 'golden' | 'plain' | 'boss';
const PAIR_IDS = Object.keys(PAIRS) as PairId[];
const ENEMY_PICKS: EnemyPick[] = ['boss', 'plain', ...(Object.keys(ENEMIES) as EnemyId[]), 'golden'];
const TIERS = [0, ...new Set(Object.values(GEAR).map(({ level }) => level))];
const SCREENS = ZONES.flatMap((zone) => zone.screens.map((screen) => ({ zone: zone.id, screen: screen.id })));

/** The choices stay while the game is open, so that the same fight is quick to find again. */
const picks = { pair: 0, level: 2, tier: 0, enemy: 0, enemyLevel: 4, skills: 0, place: 0 };
type Pick = keyof typeof picks;
const RANGES: Record<Pick, [number, number]> = {
  pair: [0, PAIR_IDS.length - 1],
  level: [1, MAX_LEVEL],
  tier: [0, TIERS.length - 1],
  enemy: [0, ENEMY_PICKS.length - 1],
  enemyLevel: [1, MAX_LEVEL],
  skills: [0, 3],
  place: [0, SCREENS.length - 1],
};
const NAMES = Object.keys(picks) as Pick[];

function wordsOf(name: Pick): string {
  const value = picks[name];
  switch (name) {
    case 'pair': {
      const { human, animal } = PAIRS[PAIR_IDS[value]];
      return TITLE_TEXTS.pair(HERO_NAMES[human], HERO_NAMES[animal]);
    }
    case 'tier':
      return TEST_TEXTS.tier(TIERS[value]);
    case 'enemy': {
      const pick = ENEMY_PICKS[value];
      if (pick === 'boss' || pick === 'plain') return TEST_TEXTS.enemies[pick];
      return pick === 'golden' ? FIGHT_TEXTS.golden(ENEMIES.thornBoar.name) : ENEMIES[pick].name;
    }
    case 'skills':
      return TEST_TEXTS.skills[value];
    case 'place':
      return `${SCREENS[value].zone}, ${SCREENS[value].screen}`;
    default:
      return String(value);
  }
}

const skillsNow = (): Learned =>
  picks.skills === 0 ? TEST_SKILLS : (Object.fromEntries(SKILL_IDS.map((id) => [id, picks.skills as Rank])) as Learned);

/** The best piece of this tier for each slot. */
function wornNow(hero: HeroId): Worn {
  const tier = TIERS[picks.tier];
  const pieces = GEAR_IDS.filter((id) => GEAR[id].level === tier && canWear(id, hero));
  return Object.fromEntries(SLOTS.map((slot) => [slot, pieces.find((id) => GEAR[id].slot === slot)]).filter(([, id]) => id)) as Record<string, GearId>;
}

function gameNow(): Game {
  const pair = PAIR_IDS[picks.pair];
  const start = newGame(ZONES, Date.now() % 1e9);
  const worn = Object.fromEntries((Object.keys(HERO_NAMES) as HeroId[]).map((hero) => [hero, wornNow(hero)]));
  const bag = Object.fromEntries(ITEM_IDS.map((id) => [id, 9]));
  return { ...start, pair, worn, bag, skills: skillsNow(), xp: xpForLevel(picks.level), place: SCREENS[picks.place], x: 0, copper: 50000 };
}

function setupNow(): FightSetup {
  const { human, animal } = PAIRS[PAIR_IDS[picks.pair]];
  const pick = ENEMY_PICKS[picks.enemy];
  const game = gameNow();
  const start = (hero: HeroId) => ({ health: Infinity, energy: 100, ...powerOf(game, hero) });
  const enemy =
    pick === 'boss' || pick === 'plain'
      ? { enemyLevel: picks.enemyLevel, boss: pick === 'boss' }
      : { enemy: pick === 'golden' ? ('thornBoar' as const) : pick, golden: pick === 'golden' };
  const bag = pick === 'boss' ? BOSS_TEST.bag : game.bag;
  return { human, animal, level: picks.level, skills: skillsNow(), bag, start: { human: start(human), animal: start(animal) }, ...enemy };
}

const HEIGHT = 84;
const cell = (n: number): Box => ({ x: 22 + (n % 2) * 462, y: 62 + Math.floor(n / 2) * 92, width: 454, height: HEIGHT });
const side = (n: number, right: boolean): Box => ({ ...cell(n), x: cell(n).x + (right ? 368 : 0), width: 86 });

/** Everything that a test needs: a pair, a level, gear, an enemy, and any screen of the world. */
export function createTestRoom(app: App, title: () => Scene, close: () => void): Panel {
  const fight = (): Scene => createFightScene(app, { setup: setupNow(), background: screenAt(ZONES, SCREENS[picks.place]).background, again: fight, done: title });
  /** This journey is never saved by itself, so the real one stays where it is. */
  const walk = () => {
    app.testing = true;
    const game = (app.game = gameNow());
    enterZone(app, game.place.zone, () => createWorldScene(app, game));
  };
  const answers = [
    { label: TEST_TEXTS.fight, act: () => app.go(fight()) },
    { label: TEST_TEXTS.walk, act: walk },
    { label: FIGHT_TEXTS.back, act: close },
  ];
  const boxOf = (n: number) => ({ ...buttonBox(n + 2), y: 446 });
  const change = (name: Pick, by: number) => {
    const [low, high] = RANGES[name];
    const size = high - low + 1;
    picks[name] = low + ((picks[name] - low + by + size) % size);
  };
  return {
    draw(ctx) {
      backdrop(ctx);
      text(ctx, TEST_TEXTS.title, GAME_WIDTH / 2, 32, 30, COLORS.open);
      NAMES.forEach((name, n) => {
        const box = cell(n);
        panel(ctx, box);
        text(ctx, TEST_TEXTS.names[name], box.x + box.width / 2, box.y + 26, 18, COLORS.dim);
        text(ctx, wordsOf(name), box.x + box.width / 2, box.y + 54, 23);
        button(ctx, side(n, false), '<', true);
        button(ctx, side(n, true), '>', true);
      });
      answers.forEach(({ label }, n) => button(ctx, boxOf(n), label, true));
    },
    down(point) {
      answers.find((_, n) => isInside(point, boxOf(n)))?.act();
      NAMES.forEach((name, n) => {
        if (isInside(point, side(n, false))) change(name, -1);
        if (isInside(point, side(n, true))) change(name, 1);
      });
    },
    key(code) {
      const name = NAMES[numberOf(code) - 1];
      if (name) change(name, 1);
      else if (isEnter(code)) answers[0].act();
      else if (code === 'Escape') close();
    },
  };
}
