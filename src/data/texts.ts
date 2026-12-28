import type { HeroId, Stats } from './balance';

export const HERO_NAMES: Record<HeroId, string> = {
  viktor: 'Viktor',
  rose: 'Rose',
  dexter: 'Dexter',
  soraya: 'Soraya',
};

/** Why a button cannot be used now. */
export const REFUSALS = {
  nowhereToRun: 'There is nowhere to run.',
  noneLeft: 'The bag has none left.',
  fullHealth: 'Already at full health.',
  fullEnergy: 'Energy is already full.',
  fallen: 'This cannot wake a fallen friend.',
  energy: (missing: number) => `Needs ${missing} more energy.`,
  notYours: 'This hero does not know that skill.',
  over: 'The fight is over.',
  nothingThere: (hero: string, button: string) => `${hero} has nothing under ${button} yet.`,
};

export const TITLE_TEXTS = {
  walk: 'Walk',
  pair: (human: string, animal: string) => `${human} and ${animal}`,
  shake: (on: boolean) => `Screen shake: ${on ? 'on' : 'off'}`,
};

export const STAT_NAMES: Record<keyof Stats, string> = {
  str: 'Strength',
  stm: 'Stamina',
  agi: 'Agility',
  int: 'Magic',
};

export const WORLD_TEXTS = {
  rest: 'Rest',
  rested: 'You rest.',
  restedLines: ['Everyone is well again.', 'If you lose a fight, you wake up here.'],
  wakes: 'You wake up at the lamp.',
  wakesLines: ['Everyone is well again.', 'Nothing is lost.'],
  level: (level: number) => `Level ${level}`,
  levelUp: 'A new level!',
  xp: (xp: number, next: number) => `${xp} / ${next} XP`,
};

/** For us, while we build: src/data/zones.ts has a mistake. */
export const MISTAKE_TEXTS = { title: 'There is a mistake in the zones' };

/** Only on the test page of the moves. */
export const MOVE_PAGE_TEXTS = {
  moves: { lunge: 'Lunge', recoil: 'Recoil', jump: 'Jump', shake: 'Shake', sink: 'Sink', fade: 'Fade', spin: 'Spin' },
  next: 'Tap for the next hero',
};

export const DEPTH_PAGE_TEXTS = {
  trick: (trick: 'layers' | 'dust' | 'front', on: boolean) =>
    `${{ layers: 'Far and near', dust: 'Dust', front: 'In front' }[trick]}: ${on ? 'on' : 'off'}`,
  rate: (rate: number) => `${rate} per second`,
};

export const MENU_TEXTS = {
  cost: (energy: number) => `${energy} energy`,
  left: (count: number) => `${count} left`,
  pair: 'the pair',
  missing: (missing: number) => `Needs ${missing} more`,
};

export const FIGHT_TEXTS = {
  speed: (times: number) => `${times}x`,
  turn: (hero: string) => `${hero}'s turn`,
  enemy: 'Enemy',
  open: 'OPEN',
  hit: (hero: string, amount: number) => `${hero} hits for ${amount}.`,
  plainEnemy: 'enemy',
  plainBoss: 'boss',
  enemyHit: (enemy: string, hero: string, amount: number) => `The ${enemy} hits ${hero} for ${amount}.`,
  critical: 'Critical!',
  opened: 'The enemy is Open.',
  broken: 'Broken!',
  stopped: 'The enemy loses its turn.',
  bigAttack: 'Big attack!',
  heal: (hero: string, amount: number) => `${hero} gets ${amount} health.`,
  drink: (who: string, amount: number) => `${who} gets ${amount} energy.`,
  pair: 'The pair',
  heroFalls: (hero: string) => `${hero} falls.`,
  enemyFalls: (enemy: string) => `The ${enemy} falls.`,
  reward: (xp: number, copper: number) => `+${xp} XP   +${copper} copper`,
  /** After a lost fight, one line for each hero. */
  fellTo: (round: number, enemy: string, hero: string, amount: number, big: boolean, critical: boolean) =>
    `Round ${round}: ${big ? `the big attack of the ${enemy}` : `the ${enemy}`} hit ${hero} for ${amount}.${critical ? ' Critical!' : ''}`,
  standsUp: (hero: string) => `${hero} stands up again.`,
  won: 'You won',
  lost: 'You lost',
  fled: 'You got away',
  boss: 'Boss',
  start: 'Fight',
  startBoss: 'Boss fight',
  again: 'Fight again',
  back: 'Back',
  goOn: 'Go on',
};
