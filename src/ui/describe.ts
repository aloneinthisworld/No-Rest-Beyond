import type { FightEvent, FightState, Side } from '../combat/types';
import { ITEMS } from '../data/items';
import { FIGHT_TEXTS, HERO_NAMES } from '../data/texts';

/** After a lost fight: what brought each hero down. Only what happened, never what to do about it. */
export function describeLoss(state: FightState): string[] {
  return state.falls.map(({ who, round, amount, big, critical, wound }) => {
    const hero = HERO_NAMES[state[who].id];
    return wound
      ? FIGHT_TEXTS.fellToWound(round, hero, wound)
      : FIGHT_TEXTS.fellTo(round, foeName(state), hero, amount, big, critical);
  });
}

function foeName({ enemy }: FightState): string {
  if (enemy.id) return enemy.name;
  return enemy.boss ? FIGHT_TEXTS.plainBoss : FIGHT_TEXTS.plainEnemy;
}

/** Says in words what happened: one line for the heroes and one for the enemy. */
export function describe(events: FightEvent[], state: FightState): string[] {
  const name = (who: Side) => HERO_NAMES[state[who].id];
  const foe = foeName(state);
  const heroes: string[] = [];
  const enemy: string[] = [];
  let line = heroes;

  for (const event of events) {
    switch (event.type) {
      case 'damage':
        if (event.from === 'enemy') line = enemy;
        if (event.critical) line.push(FIGHT_TEXTS.critical);
        if (event.from !== 'enemy') line.push(FIGHT_TEXTS.hit(name(event.from), event.amount));
        else if (event.to !== 'enemy' && event.amount > 0) line.push(FIGHT_TEXTS.enemyHit(foe, name(event.to), event.amount));
        if (event.stopped) line.push(FIGHT_TEXTS.shieldHolds(event.stopped));
        break;
      case 'bigAttack':
        line = enemy;
        line.push(FIGHT_TEXTS.bigAttack);
        break;
      case 'bleed':
        line = enemy;
        line.push(event.on === 'enemy' ? FIGHT_TEXTS.bleeds(foe, event.amount) : FIGHT_TEXTS.heroBleeds(name(event.on), event.amount));
        break;
      case 'dodged':
        if (event.who !== 'enemy') line = enemy;
        line.push(event.who === 'enemy' ? FIGHT_TEXTS.enemyDodges(foe) : FIGHT_TEXTS.dodged(name(event.who)));
        break;
      case 'poison':
        if (event.on !== 'enemy') line.push(FIGHT_TEXTS.poison(name(event.on), event.amount));
        break;
      case 'poisoned':
        line.push(FIGHT_TEXTS.poisoned(name(event.who)));
        break;
      case 'energyStolen':
        line.push(FIGHT_TEXTS.energyStolen(state.merged ? FIGHT_TEXTS.pair : name(event.from), event.amount));
        break;
      case 'itemStolen':
        line.push(FIGHT_TEXTS.itemStolen(ITEMS[event.item].name));
        break;
      case 'named':
        line.push(FIGHT_TEXTS.named(foe, name(event.who)));
        break;
      case 'cured':
        line.push(FIGHT_TEXTS.cured(name(event.who)));
        break;
      case 'shield':
        line.push(FIGHT_TEXTS.shield(name(event.to), event.amount));
        break;
      case 'taunted':
        line.push(FIGHT_TEXTS.taunted(foe, name(event.to)));
        break;
      case 'again':
        line.push(FIGHT_TEXTS.actsAgain(name('animal')));
        break;
      case 'echo':
        line.push(FIGHT_TEXTS.echo(name('animal')));
        break;
      case 'hidden':
        line.push(FIGHT_TEXTS.hidden(name(event.who)));
        break;
      case 'breeze':
        line.push(FIGHT_TEXTS.breeze);
        break;
      case 'heal':
        line.push(event.to === 'enemy' ? FIGHT_TEXTS.enemyHeals(foe, event.amount) : FIGHT_TEXTS.heal(name(event.to), event.amount));
        break;
      case 'energy':
        line.push(FIGHT_TEXTS.drink(state.merged ? FIGHT_TEXTS.pair : name(event.to), event.amount));
        break;
      case 'open':
        line.push(FIGHT_TEXTS.opened);
        break;
      case 'broken':
        line.push(FIGHT_TEXTS.broken);
        break;
      case 'stopped':
        line.push(FIGHT_TEXTS.stopped);
        break;
      case 'fallen':
        line.push(event.who === 'enemy' ? FIGHT_TEXTS.enemyFalls(foe) : FIGHT_TEXTS.heroFalls(name(event.who)));
        break;
      case 'standsUp':
        line.push(FIGHT_TEXTS.standsUp(name(event.who)));
        break;
      case 'won':
      case 'lost':
      case 'fled':
        break; // Shown in big letters.
    }
  }
  return [heroes, enemy].filter((words) => words.length > 0).map((words) => words.join(' '));
}

/** Splits a line between its sentences, so that it fits between the edges of the screen. */
export function split(line: string, most = 62): string[] {
  const lines: string[] = [];
  for (const sentence of line.split(/(?<=[.!]) /)) {
    const last = lines.at(-1);
    if (last !== undefined && last.length + sentence.length < most) lines[lines.length - 1] = `${last} ${sentence}`;
    else lines.push(sentence);
  }
  return lines;
}
