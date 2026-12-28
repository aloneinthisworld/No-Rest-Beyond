import { QUESTS } from '../data/quests';
import type { QuestId } from '../data/quests';
import { FIGHT_TEXTS, QUEST_TEXTS } from '../data/texts';
import type { Game } from '../game/game';
import { nextWords, openQuests, questXp } from '../game/quests';
import { wareOf } from '../game/trade';
import { moneyWords } from '../ui/money';
import { createList } from './list';
import type { Panel } from './panel';

export function createQuestLog(game: Game, close: () => void): Panel {
  return createList({
    title: () => QUEST_TEXTS.title,
    rows: () => openQuests(game).map((id) => ({ name: QUESTS[id].title, effect: nextWords(game, id), side: QUEST_TEXTS.kinds[QUESTS[id].kind] })),
    empty: QUEST_TEXTS.none,
    answers: () => [{ label: FIGHT_TEXTS.back, act: close }],
  });
}

/** What the pair gets, in one line for each thing. */
export function rewardLines(id: QuestId): string[] {
  const { copper, ware } = QUESTS[id].reward;
  const things = [copper && moneyWords(copper), ware && wareOf(ware).name].filter(Boolean).join(', ');
  return [QUEST_TEXTS.xp(questXp(id)), ...(things ? [things] : [])];
}
