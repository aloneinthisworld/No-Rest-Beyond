import { GEAR } from '../data/gear';
import type { GearId } from '../data/gear';
import { PAIRS } from '../data/pairs';
import type { HeroId } from '../data/balance';
import { BAG_TEXTS, FIGHT_TEXTS, HERO_NAMES, STAT_NAMES } from '../data/texts';
import { canWear, changesOf, wear } from '../game/gear';
import type { Change } from '../game/gear';
import type { Game } from '../game/game';
import { COLORS } from '../ui/draw';
import { createList } from './list';
import type { Row } from './list';
import type { Desk, Panel } from './panel';

/** Like "+2 damage". */
export function changeWords([what, amount]: Change): string {
  const part = what === 'weapon' || what === 'armor' ? BAG_TEXTS.parts[what] : STAT_NAMES[what];
  return BAG_TEXTS.adds(part, amount);
}

/** Green for what gets better and red for what gets worse. */
export function changeRow(game: Game, hero: HeroId, id: GearId): Pick<Row, 'side' | 'sideColor' | 'note' | 'noteColor'> {
  const changes = changesOf(game, hero, id);
  const words = (list: Change[]) => list.map(changeWords).join(', ');
  const better = words(changes.filter(([, amount]) => amount > 0));
  const worse = words(changes.filter(([, amount]) => amount < 0));
  if (!better && !worse) return { side: BAG_TEXTS.same };
  if (!better) return { side: worse, sideColor: COLORS.danger };
  return { side: better, sideColor: COLORS.better, note: worse || undefined, noteColor: COLORS.danger };
}

/** The heroes of the pair, and what this piece would change for each. */
export function wearers(game: Game, id: GearId): HeroId[] {
  return Object.values(PAIRS[game.pair]).filter((hero) => canWear(id, hero));
}

/** Who wears it? One tap puts it on. */
export function createWear({ game, change }: Desk, id: GearId, after: () => void): Panel {
  const { slot, name } = GEAR[id];
  return createList({
    title: () => BAG_TEXTS.whoWears(name),
    rows: () =>
      wearers(game(), id).map((hero) => {
        const now = game().worn[hero]?.[slot];
        return {
          name: HERO_NAMES[hero],
          effect: now ? BAG_TEXTS.wears(GEAR[now].name) : BAG_TEXTS.wearsNothing,
          ...changeRow(game(), hero, id),
          act: () => {
            change(wear(game(), hero, id));
            after();
          },
        };
      }),
    answers: () => [{ label: FIGHT_TEXTS.back, act: after }],
  });
}
