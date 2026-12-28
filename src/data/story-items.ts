/** Things that belong to the story. They cannot be sold. Each zone adds its own here. */
export interface StoryItem {
  name: string;
  effect: string;
}

export const STORY_ITEMS: Record<string, StoryItem> = {};
