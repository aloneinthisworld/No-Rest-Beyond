/**
 * What an enemy can do besides hitting. An enemy in enemies.ts puts these together with its own numbers,
 * so a new enemy needs no new code. Chances are from 0 to 1.
 */
export type Trick =
  /** Takes only this share of all damage while it is not Open. */
  | { type: 'armor'; share: number }
  /** The first hits on it miss. */
  | { type: 'dodge'; hits: number }
  /** A hit poisons: this much health at the end of each round. */
  | { type: 'poison'; chance: number; amount: number; rounds: number }
  /** Gets this much health back at the end of each round. */
  | { type: 'heal'; amount: number }
  /** A hit takes energy away. */
  | { type: 'stealEnergy'; amount: number }
  /** A hit takes something out of the bag. The pair gets it back when the fight is over. */
  | { type: 'stealItem'; chance: number }
  /** Always goes for the friend with the smallest share of health. */
  | { type: 'weakest' }
  /** Sometimes hits a second time in the same round. */
  | { type: 'twice'; chance: number }
  /** Names one hero in each round. The next skill of that hero costs more. */
  | { type: 'name'; energy: number };

export type TrickOf<T extends Trick['type']> = Extract<Trick, { type: T }>;
