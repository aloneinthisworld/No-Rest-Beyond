import { GEAR, GEAR_IDS } from '../data/gear';
import { ITEMS, ITEM_IDS } from '../data/items';
import type { Shop } from '../data/shops';
import { BAG_TEXTS, FIGHT_TEXTS, HERO_NAMES, MENU_TEXTS, SHOP_TEXTS } from '../data/texts';
import { buy, countOf, isFull, sell, sellPrice, wareOf } from '../game/trade';
import type { Ware } from '../game/trade';
import { COLORS } from '../ui/draw';
import { moneyWords } from '../ui/money';
import { gearWords } from './bag';
import { createList } from './list';
import type { Row } from './list';
import type { Desk, Panel } from './panel';
import { changeRow, createWear, wearers } from './wear';

const effectOf = (ware: Ware) => ('food' in ware ? ITEMS[ware.food].effect(MENU_TEXTS.friend) : gearWords(ware.gear));

/** Buying and selling: one tap on a thing and one to confirm. */
export function createShop(desk: Desk, shop: Shop, close: () => void, sells = false): Panel {
  const { game, change, open } = desk;
  const show = (selling: boolean) => open(createShop(desk, shop, close, selling));
  const wares: Ware[] = [...shop.gear.map((gear) => ({ gear })), ...shop.foods.map((food) => ({ food }))];
  const own = (): Ware[] =>
    [...GEAR_IDS.map((gear) => ({ gear })), ...ITEM_IDS.map((food) => ({ food }))].filter((ware) => countOf(game(), ware) > 0);

  const wareRow = (ware: Ware): Row => {
    const { name, price } = wareOf(ware);
    const missing = price - game().copper;
    const note = isFull(game(), ware) ? SHOP_TEXTS.full : missing > 0 ? SHOP_TEXTS.missing(moneyWords(missing)) : undefined;
    return { name, effect: effectOf(ware), price, note, noteColor: COLORS.danger, dim: note !== undefined, act: note ? undefined : () => ask(ware) };
  };
  const ownRow = (ware: Ware): Row => ({
    name: wareOf(ware).name,
    effect: SHOP_TEXTS.have(countOf(game(), ware)),
    price: sellPrice(ware),
    act: () => askToSell(ware),
  });

  /** Shows what it does, and for gear what each hero would gain. */
  function ask(ware: Ware): void {
    const { name, price } = wareOf(ware);
    const rows = (): Row[] =>
      'gear' in ware
        ? wearers(game(), ware.gear).map((hero) => {
            const now = game().worn[hero]?.[GEAR[ware.gear].slot];
            return {
              name: HERO_NAMES[hero],
              effect: now ? BAG_TEXTS.wears(GEAR[now].name) : BAG_TEXTS.wearsNothing,
              ...changeRow(game(), hero, ware.gear),
            };
          })
        : [{ name, effect: effectOf(ware), side: BAG_TEXTS.ofNine(countOf(game(), ware)) }];
    const yes = () => {
      change(buy(game(), ware));
      if ('gear' in ware) open(createWear(desk, ware.gear, () => show(false)));
      else show(false);
    };
    open(
      createList({
        title: () => SHOP_TEXTS.buyQuestion(name),
        money: () => price,
        rows,
        answers: () => [{ label: SHOP_TEXTS.buy, act: yes }, { label: SHOP_TEXTS.no, act: () => show(false) }],
      }),
    );
  }

  function askToSell(ware: Ware): void {
    const yes = () => {
      change(sell(game(), ware));
      show(true);
    };
    open(
      createList({
        title: () => SHOP_TEXTS.sellQuestion(wareOf(ware).name),
        money: () => sellPrice(ware),
        rows: () => [{ name: wareOf(ware).name, effect: effectOf(ware), side: SHOP_TEXTS.have(countOf(game(), ware)) }],
        answers: () => [{ label: SHOP_TEXTS.sell, act: yes }, { label: SHOP_TEXTS.no, act: () => show(true) }],
      }),
    );
  }

  return createList({
    title: () => (sells ? SHOP_TEXTS.sellTitle : shop.name),
    money: () => game().copper,
    rows: () => (sells ? own().map(ownRow) : wares.map(wareRow)),
    empty: SHOP_TEXTS.nothing,
    answers: () => [
      { label: SHOP_TEXTS.buy, chosen: !sells, act: () => show(false) },
      { label: SHOP_TEXTS.sell, chosen: sells, act: () => show(true) },
      { label: FIGHT_TEXTS.back, act: close },
    ],
  });
}
