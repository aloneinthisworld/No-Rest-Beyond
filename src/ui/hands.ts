import type { Direction } from '../world/walk';

/** Remembers every finger and key that is held down. The newest one says where to go. */
export function createHands() {
  let held: { by: string; direction: 1 | -1 }[] = [];
  return {
    press(by: string, direction: 1 | -1): void {
      if (held.some((hand) => hand.by === by && hand.direction === direction)) return;
      held = [...held.filter((hand) => hand.by !== by), { by, direction }];
    },
    isHeld: (by: string): boolean => held.some((hand) => hand.by === by),
    release(by: string): void {
      held = held.filter((hand) => hand.by !== by);
    },
    releaseAll(): void {
      held = [];
    },
    direction: (): Direction => held.at(-1)?.direction ?? 0,
  };
}
