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
  nobodyFell: 'Nobody has fallen.',
  notIll: 'Nothing to heal.',
  onlyInFights: 'This helps only in a fight.',
  notOnBosses: 'A boss does not listen.',
  energy: (missing: number) => `Needs ${missing} more energy.`,
  notYours: 'This hero does not know that skill.',
  over: 'The fight is over.',
  noTurn: 'The enemy has no turn now.',
  alone: 'There is no friend beside you now.',
  already: 'This is already waiting.',
  nothingThere: (hero: string, button: string) => `${hero} has nothing under ${button} yet.`,
};

export const TITLE_TEXTS = {
  newGame: 'New game',
  goOn: 'Continue',
  load: 'Your saves',
  pair: (human: string, animal: string) => `${human} and ${animal}`,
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

export const TALENT_TEXTS = {
  title: 'Talents',
  points: (left: number) => (left === 1 ? '1 point to spend' : `${left} points to spend`),
  learn: 'Learn',
  now: (words: string) => `Now: ${words}`,
  next: (words: string) => `Next: ${words}`,
  notYet: 'Not learned yet.',
  full: 'This is all of it.',
  locked: (points: number) => (points === 1 ? '1 more point here' : `${points} more points here`),
  lockedShort: (points: number) => (points === 1 ? '1 more point' : `${points} more points`),
  noPoints: 'The next level brings a new point.',
  forget: 'Change talents',
  forgetTitle: 'Take back all points?',
  forgetLines: (pair: string) => [`${pair} forget what they learned,`, 'and you can spend every point again.'],
  forgetYes: 'Take back',
};

/** What a skill does, in numbers. */
export const SKILL_WORDS = {
  cost: (energy: number) => `Costs ${energy}.`,
  hit: (amount: number) => `Hits for ${amount}.`,
  hits: (times: number, amount: number) => `Hits ${times} times for ${amount}.`,
  bleed: (amount: number, rounds: number) => `Then ${amount} a round, ${rounds} rounds.`,
  break: (amount: number) => `Hits for ${amount}, or ${2 * amount} when Open.`,
  open: (share: number) => `Opens. The next hit does ${share}%.`,
  stop: 'Opens. The enemy loses its turn.',
  taunt: (share: number) => `Its next hit does ${share}%.`,
  swap: (share: number) => `The next hit does ${share}%.`,
  heal: (amount: number) => `Heals both for ${amount}.`,
  breeze: (amount: number, rounds: number) => `Heals both for ${amount}, ${rounds} rounds.`,
  shield: (amount: number) => `Stops ${amount} damage.`,
  again: 'Two turns for Rose.',
  echo: 'Twice as many hits.',
  hide: (rounds: number, times: number) => `Waits ${rounds === 1 ? '1 round' : `${rounds} rounds`}. Critical: ${times} times.`,
};

export const MONEY_TEXTS = { gold: 'gold', silver: 'silver', copper: 'copper' };

export const BAG_TEXTS = {
  title: 'Your bag',
  open: 'Bag',
  filters: { gear: 'Gear', food: 'Food', finds: 'Finds', story: 'Story' },
  empty: 'Nothing here yet.',
  count: (count: number) => `${count}`,
  ofNine: (count: number) => `${count} of 9`,
  wornBy: (hero: string) => `${hero} wears it`,
  slots: { weapon: 'Weapon', collar: 'Collar', armor: 'Armor', charm: 'Charm' },
  only: { humans: 'for hands', animals: 'for paws' },
  adds: (what: string, amount: number) => `${amount > 0 ? '+' : ''}${amount} ${what}`,
  parts: { weapon: 'damage', armor: 'health' },
  whoWears: (name: string) => `${name}: who wears it?`,
  whoEats: (name: string) => `${name}: for whom?`,
  wears: (name: string) => `wears ${name}`,
  wearsNothing: 'wears nothing there',
  same: 'the same',
  takeOff: 'Take it off',
  health: (health: number, full: number) => `${health} of ${full} health`,
  set: (count: number, stat: string) => (count >= 5 ? `+1 ${stat} for everyone.` : `${5 - count} more for +1 ${stat}.`),
  look: 'Look',
  pile: "Rose's bones",
  line: "Dexter's fish",
};

export const SHOP_TEXTS = {
  open: 'Shop',
  buy: 'Buy',
  sell: 'Sell',
  sellTitle: 'What do you sell?',
  missing: (money: string) => `${money} short`,
  full: 'You carry nine',
  have: (count: number) => `You have ${count}.`,
  buyQuestion: (name: string) => `Buy ${name}?`,
  sellQuestion: (name: string) => `Sell ${name}?`,
  nothing: 'You have nothing to sell.',
  no: 'No',
};

export const CODE_TEXTS = {
  give: 'Copy out',
  take: 'Paste in',
  which: 'Which one do you take along?',
  copyLine: 'Send this code to your other device.',
  copy: 'Copy',
  copied: 'Copied. Now paste it into the game over there.',
  pasteLine: 'Paste the code from your other device here.',
  use: 'Use it',
  close: 'Close',
  wrong: 'This code is not whole. Nothing was changed. Please copy it again.',
  found: 'We found your journey.',
  play: 'Play it',
};

export const MAP_TEXTS = {
  open: 'Map',
  title: 'The road',
  /** The two journeys. */
  upper: 'Soraya and Dexter',
  lower: 'Viktor and Rose',
  here: 'You are here.',
  unknown: 'Not known yet',
  unknownLine: 'You have no lamp there.',
  lamps: 'Your lamp still burns there.',
  notNow: 'You cannot leave now.',
  go: (lamp: number | null) => (lamp === null ? 'Go there' : `Lamp ${lamp}`),
};
export const PARTY_TEXTS = { swap: 'Other pair', comes: (human: string, animal: string) => `${human} and ${animal}`, line: 'They go on from here.' };

export const TRIP_TEXTS = {
  title: 'Something tripped.',
  lines: ['Your save is safe.'],
  copy: 'Copy details',
  send: 'Send this to whoever makes the game.',
  lamp: 'To the lamp',
  start: 'To the title',
};
export const LOADING_TEXTS = { wait: 'The road is being swept.' };
export const PAUSE_TEXTS = { title: 'The road waits.', goOn: 'Continue' };

/** Only for testing. Take it out before release. */
export const TEST_TEXTS = {
  title: 'Test room',
  names: { pair: 'Pair', level: 'Level', tier: 'Gear', enemy: 'Enemy', enemyLevel: 'Level of enemy or boss', skills: 'Skills', place: 'Place' },
  tier: (level: number) => (level === 0 ? 'None' : `Level ${level}`),
  enemies: { plain: 'Enemy', boss: 'Boss' },
  skills: ['The first seven', 'All at rank 1', 'All at rank 2', 'All at rank 3'],
  fight: 'Fight',
  walk: 'Walk there',
};

export const TALK_TEXTS = { more: '>', talk: 'Talk' };

export const QUEST_TEXTS = {
  title: 'What we want to do',
  open: 'Quests',
  none: 'Nothing now. Talk to people with a sign above their head.',
  kinds: { main: 'Main', side: 'Side' },
  xp: (xp: number) => `+${xp} XP`,
  fresh: 'Will you help?',
  yes: 'Yes',
  later: 'Later',
  done: 'Well done!',
};

export const SETTING_TEXTS = {
  title: 'Settings',
  names: {
    music: 'Music',
    sounds: 'Sounds',
    voices: 'Voices',
    textSpeed: 'Text speed',
    textSize: 'Text size',
    shake: 'Screen shake',
    fast: 'Fight speed',
  },
  values: {
    textSpeed: ['Slow', 'Normal', 'Fast'],
    textSize: ['Normal', 'Big', 'Very big'],
    shake: ['Off', 'On'],
    fast: ['1x', '2x'],
  },
};

export const MENU_PANEL_TEXTS = {
  title: 'Rest a moment',
  open: 'Menu',
  save: 'Save',
  title_screen: 'To the title',
  close: 'Go on',
};

export const SAVE_TEXTS = {
  title: 'Where do you want to save?',
  loadTitle: 'Which journey?',
  slot: { auto: 'Saved by itself', 1: 'Place 1', 2: 'Place 2', 3: 'Place 3' },
  empty: 'Nothing here yet.',
  saved: 'Saved.',
  notSaved: 'This device does not want to save.',
  notSavedLines: ['The game goes on, but it forgets', 'everything when you close it.'],
  replace: 'Replace this save?',
  replaceYes: 'Replace',
  replaceNo: 'Keep it',
  older: 'We found your save before the last one.',
  olderLines: ['The newest save was damaged.', 'You only lose the last few minutes.'],
  startNew: 'Start a new journey?',
  startNewLines: ['The journey that saved itself is replaced.', 'Your three own places stay.'],
  startNewYes: 'Start new',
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

/** One short sentence for each sign beside a fighter. */
const rounds = (count: number) => (count === 1 ? '1 more round' : `${count} more rounds`);
export const SIGN_TEXTS = {
  open: () => 'Open: the next Break does double damage.',
  bleed: (count: number) => `Bleed: loses health for ${rounds(count)}.`,
  poison: (count: number) => `Poison: loses health for ${rounds(count)}.`,
  slowed: () => 'Slowed: the next hit is much weaker.',
  shield: (count: number) => `Shield: stops the next ${count} damage.`,
  stone: (count: number) => `Stone: cannot act for ${rounds(count)}.`,
};

export const MENU_TEXTS = {
  cost: (energy: number) => `${energy} energy`,
  left: (count: number) => `${count} left`,
  pair: 'the pair',
  friend: 'one friend',
  more: 'More',
  page: (page: number, pages: number) => `${page} of ${pages}`,
  missing: (missing: number) => `Needs ${missing} more`,
  health: (health: number, full: number) => `${health} of ${full} health`,
  targets: { swap: 'Takes the next hit.', shield: 'Gets the shield.' },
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
  bleeds: (enemy: string, amount: number) => `The ${enemy} bleeds for ${amount}.`,
  dodged: (hero: string) => `It misses ${hero}.`,
  enemyDodges: (enemy: string) => `The ${enemy} is too fast. It misses.`,
  heroBleeds: (hero: string, amount: number) => `${hero} bleeds for ${amount}.`,
  poison: (hero: string, amount: number) => `Poison costs ${hero} ${amount}.`,
  poisoned: (hero: string) => `${hero} is poisoned.`,
  energyStolen: (hero: string, amount: number) => `${hero} loses ${amount} energy.`,
  itemStolen: (item: string) => `It takes ${item} out of the bag.`,
  named: (enemy: string, hero: string) => `The ${enemy} says ${hero}'s name.`,
  cured: (hero: string) => `${hero} is well again.`,
  enemyHeals: (enemy: string, amount: number) => `The ${enemy} gets ${amount} health.`,
  shield: (hero: string, amount: number) => `${hero} has a shield of ${amount}.`,
  shieldHolds: (amount: number) => `The shield stops ${amount}.`,
  taunted: (enemy: string, hero: string) => `The ${enemy} looks at ${hero}.`,
  actsAgain: (hero: string) => `${hero} acts twice now.`,
  echo: (hero: string) => `${hero}'s next hitting skill hits twice.`,
  hidden: (hero: string) => `${hero} is gone.`,
  breeze: 'A cool breeze blows.',
  heal: (hero: string, amount: number) => `${hero} gets ${amount} health.`,
  drink: (who: string, amount: number) => `${who} gets ${amount} energy.`,
  pair: 'The pair',
  heroFalls: (hero: string) => `${hero} falls.`,
  enemyFalls: (enemy: string) => `The ${enemy} falls.`,
  reward: (xp: number, copper: number) => `+${xp} XP   +${copper} copper`,
  /** After a lost fight, one line for each hero. */
  fellTo: (round: number, enemy: string, hero: string, amount: number, big: boolean, critical: boolean) =>
    `Round ${round}: ${big ? `the big attack of the ${enemy}` : `the ${enemy}`} hit ${hero} for ${amount}.${critical ? ' Critical!' : ''}`,
  fellToWound: (round: number, hero: string, wound: 'poison' | 'bleed') =>
    `Round ${round}: ${hero} fell to ${wound === 'poison' ? 'the poison' : 'the bleeding'}.`,
  standsUp: (hero: string) => `${hero} stands up again.`,
  won: 'You won',
  lost: 'You lost',
  fled: 'You got away',
  found: (name: string) => `They find: ${name}.`,
  golden: (enemy: string) => `Golden ${enemy}`,
  boss: 'Boss',
  start: 'Fight',
  startBoss: 'Boss fight',
  again: 'Fight again',
  back: 'Back',
  goOn: 'Go on',
};
