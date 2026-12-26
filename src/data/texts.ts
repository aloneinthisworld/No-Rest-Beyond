/** Why a button cannot be used now. */
export const REFUSALS = {
  nowhereToRun: 'There is nowhere to run.',
  noneLeft: 'The bag has none left.',
  fullHealth: 'Already at full health.',
  fallen: 'Food cannot wake a fallen friend.',
  energy: (missing: number) => `Needs ${missing} more energy.`,
  notYours: 'This hero does not know that skill.',
  over: 'The fight is over.',
};
