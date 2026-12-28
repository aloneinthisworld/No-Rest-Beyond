import { FIGHT_TEXTS, SAVE_TEXTS, WORLD_TEXTS } from '../data/texts';
import { ZONES } from '../data/zones';
import type { Game } from '../game/game';
import { levelOf } from '../game/levels';
import { SLOTS, load } from '../save/saves';
import type { Saved, Slot } from '../save/saves';
import { createList } from './list';
import type { Answer, Panel } from './panel';

export const OWN_SLOTS = SLOTS.filter((slot) => slot !== 'auto');

/** One row for every place. Choose is told the slot and what is in it. */
export function createSaveList(title: string, slots: Slot[], choose: (slot: Slot, saved: Saved | null) => void, close: () => void, more: Answer[] = []): Panel {
  const saves = slots.map((slot) => ({ slot, saved: load(slot, ZONES) }));
  return createList({
    title: () => title,
    rows: () =>
      saves.map(({ slot, saved }) => ({
        name: SAVE_TEXTS.slot[slot],
        effect: saved ? describeSave(saved.game) : SAVE_TEXTS.empty,
        side: saved ? new Date(saved.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : undefined,
        // An empty place is good for saving, but there is nothing to load.
        dim: !saved && slots !== OWN_SLOTS,
        act: () => choose(slot, saved),
      })),
    answers: () => [...more, { label: FIGHT_TEXTS.back, act: close }],
  });
}

export function describeSave(game: Game): string {
  const zone = ZONES.find(({ id }) => id === game.place.zone)!;
  return `${WORLD_TEXTS.level(levelOf(game.xp))}, ${zone.name}`;
}
