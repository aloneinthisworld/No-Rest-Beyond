import type { FightEvent, FightState, Side } from '../combat/types';
import { FIGHT_TEXTS, HERO_NAMES } from '../data/texts';

/** Says in words what happened: one line for the heroes and one for the enemy. */
export function describe(events: FightEvent[], state: FightState): string[] {
  const name = (who: Side) => HERO_NAMES[state[who].id];
  const foe = state.enemy.id ? state.enemy.name : FIGHT_TEXTS.plainEnemy;
  const heroes: string[] = [];
  const enemy: string[] = [];
  let line = heroes;

  for (const event of events) {
    switch (event.type) {
      case 'damage':
        if (event.from === 'enemy') line = enemy;
        if (event.critical) line.push(FIGHT_TEXTS.critical);
        if (event.from !== 'enemy') line.push(FIGHT_TEXTS.hit(name(event.from), event.amount));
        else if (event.to !== 'enemy') line.push(FIGHT_TEXTS.enemyHit(foe, name(event.to), event.amount));
        break;
      case 'bigAttack':
        line = enemy;
        line.push(FIGHT_TEXTS.bigAttack);
        break;
      case 'heal':
        line.push(FIGHT_TEXTS.heal(name(event.to), event.amount));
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
