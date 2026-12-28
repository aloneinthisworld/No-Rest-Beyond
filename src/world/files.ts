import type { HeroId } from '../data/balance';
import { SKILL_IDS, SKILLS } from '../data/skills';
import type { SkillId } from '../data/skills';
import type { Zone } from '../data/zones';
import { heroesOf } from '../game/party';
import { iconName } from '../ui/menu';

/** The painting of an enemy, a person or a thing. */
export const enemyArt = (id: string) => `enemy_${id.toLowerCase()}_idle`;
export const personArt = (id: string) => `person_${id}_idle`;
export const objectArt = (id: string) => `object_${id}_idle`;
/** Only the animals have a wounded painting. */
const heroArt = (hero: HeroId) => [`hero_${hero}_usual`, ...(hero === 'rose' || hero === 'dexter' ? [`hero_${hero}_wounded`] : [])];

/** Every painting that a zone needs, each once. */
export function artOf({ party, screens }: Zone): string[] {
  const heroes = party === 'all' ? [...heroesOf('first'), ...heroesOf('second')] : heroesOf(party);
  const icons = SKILL_IDS.filter((id) => heroes.includes(SKILLS[id].hero)).map(iconName);
  const placed = screens.flatMap(({ background, enemies, people, objects }) => [
    background,
    ...enemies.map(({ id }) => enemyArt(id)),
    ...people.map(({ id }) => personArt(id)),
    ...objects.map(({ id }) => objectArt(id)),
  ]);
  return [...new Set([...heroes.flatMap(heroArt), ...icons, ...placed])];
}

/** The sound of a skill, like fight_bite_01. */
export const skillSound = (id: SkillId) => `fight_${id.toLowerCase()}_01`;

/** The music of a zone, each once. */
export const musicOf = ({ screens }: Zone): string[] => [...new Set(screens.map(({ music }) => music))];
