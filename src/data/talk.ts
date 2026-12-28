export type Flag = string;

/** One line of a talk. Everything a person says fits into 110 letters. */
export interface Line {
  /** Who speaks: a hero or somebody from people.ts. */
  who: string;
  /** What Rose and Dexter really say, like Woof. It is written first, and the meaning follows. */
  sound?: string;
  says: string;
  /** Other lines and answers lead to this name. */
  id?: string;
  /** The next line, when it is not simply the one below. End closes the talk. */
  goes?: string;
  /** Remembered for ever, so that people can greet the pair differently. */
  sets?: Flag;
  /** Up to three. */
  answers?: Answer[];
}

export interface Answer {
  says: string;
  goes: string;
  sets?: Flag;
}

export type Talk = Line[];
export const END = 'end';
export const LONGEST_LINE = 110;
