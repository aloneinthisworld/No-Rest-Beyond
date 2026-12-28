import { FINDS, FIND_IDS } from '../data/collections';
import { GEAR, GEAR_IDS, SLOTS } from '../data/gear';
import type { GearId } from '../data/gear';
import { ITEMS, ITEM_IDS } from '../data/items';
import type { ItemId } from '../data/items';
import { PAIRS } from '../data/pairs';
import type { HeroId } from '../data/balance';
import { STORY_ITEMS } from '../data/story-items';
import { BAG_TEXTS, FIGHT_TEXTS, HERO_NAMES, MENU_TEXTS, STAT_NAMES } from '../data/texts';
import { eat, whyNotEat } from '../game/eat';
import { fullHealth } from '../game/game';
import type { Game } from '../game/game';
import { takeOff } from '../game/gear';
import { COLORS } from '../ui/draw';
import { createFinds } from './finds';
import { createList } from './list';
import type { Row } from './list';
import type { Desk, Panel } from './panel';
import { changeWords, createWear } from './wear';

export type Filter = 'gear' | 'food' | 'finds' | 'story';

/** What a piece of gear adds, in words. */
export function gearWords(id: GearId): string {
  const { slot, adds, only } = GEAR[id];
  const words = Object.entries(adds).map((change) => changeWords(change as Parameters<typeof changeWords>[0]));
  return `${BAG_TEXTS.slots[slot]}${only ? ` ${BAG_TEXTS.only[only]}` : ''}: ${words.join(', ')}`;
}

/** One list with four filters. One tap on a thing leads to what can be done with it. */
export function createBag(desk: Desk, close: () => void, filter: Filter = 'gear'): Panel {
  const { game, change, open } = desk;
  const pair = Object.values(PAIRS[game().pair]) as HeroId[];
  const back = () => open(createBag(desk, close, filter));

  const wornRows = (): Row[] =>
    pair.flatMap((hero) =>
      SLOTS.flatMap((slot): Row[] => {
        const id = game().worn[hero]?.[slot];
        if (!id) return [];
        const act = () => change(takeOff(game(), hero, slot));
        return [{ name: GEAR[id].name, effect: gearWords(id), side: BAG_TEXTS.wornBy(HERO_NAMES[hero]), sideColor: COLORS.open, note: BAG_TEXTS.takeOff, act }];
      }),
    );
  const rows: Record<Filter, () => Row[]> = {
    gear: () => [
      ...GEAR_IDS.filter((id) => game().gear[id]).map((id) => ({
        name: GEAR[id].name,
        effect: gearWords(id),
        side: BAG_TEXTS.count(game().gear[id]!),
        act: () => open(createWear(desk, id, back)),
      })),
      ...wornRows(),
    ],
    food: () =>
      ITEM_IDS.filter((id) => game().bag[id]).map((id) => {
        const refusals = pair.map((hero) => whyNotEat(game(), id, hero));
        const useless = refusals.every((refusal) => refusal !== null);
        return {
          name: ITEMS[id].name,
          effect: ITEMS[id].effect(MENU_TEXTS.friend),
          side: BAG_TEXTS.ofNine(game().bag[id]!),
          note: useless ? refusals[0]! : undefined,
          dim: useless,
          act: useless ? undefined : () => eatOrAsk(id),
        };
      }),
    finds: () =>
      FIND_IDS.filter((id) => game().finds[id]).map((id) => ({
        name: FINDS[id].name,
        effect: BAG_TEXTS.set(game().finds[id]!, STAT_NAMES[FINDS[id].stat]),
        side: BAG_TEXTS.count(game().finds[id]!),
        act: () => open(createFinds(game(), back)),
      })),
    story: () => game().story.map((id) => STORY_ITEMS[id]),
  };

  function eatOrAsk(id: ItemId): void {
    if (ITEMS[id].kind === 'stew') change(eat(game(), id, pair[0]));
    else open(createEat(desk, id, back));
  }

  const filters: Filter[] = ['gear', 'food', 'finds', 'story'];
  return createList({
    title: () => BAG_TEXTS.title,
    money: () => game().copper,
    rows: () => rows[filter](),
    empty: BAG_TEXTS.empty,
    answers: () => [
      ...filters.map((other) => ({
        label: BAG_TEXTS.filters[other],
        chosen: other === filter,
        act: () => open(createBag(desk, close, other)),
      })),
      { label: FIGHT_TEXTS.back, act: close },
    ],
  });
}

/** For whom? The list stays open until it is empty, so that both can eat. */
function createEat({ game, change }: Desk, id: ItemId, after: () => void): Panel {
  const pair = Object.values(PAIRS[game().pair]) as HeroId[];
  return createList({
    title: () => BAG_TEXTS.whoEats(ITEMS[id].name),
    rows: () =>
      pair.map((hero) => {
        const refusal = whyNotEat(game(), id, hero);
        return {
          name: HERO_NAMES[hero],
          effect: conditionWords(game(), hero),
          note: refusal ?? undefined,
          dim: refusal !== null,
          act: refusal ? undefined : () => change(eat(game(), id, hero)),
        };
      }),
    answers: () => [{ label: FIGHT_TEXTS.back, act: after }],
  });
}

function conditionWords(game: Game, hero: HeroId): string {
  const { health, energy } = game.heroes[hero];
  return `${MENU_TEXTS.health(health, fullHealth(game, hero))}, ${MENU_TEXTS.cost(Math.floor(energy))}`;
}
