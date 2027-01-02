# No Rest Beyond

A turn-based RPG for the browser. A tribute to Rose (dog) and Dexter (cat).
The plan and the story are private, because this repository is public. They are in
the Claude project's folder "No Rest Beyond": "1 Game and Rules", "2 Story", the steps
of the week, and "7 Reference tables". Search for the heading you need and read only
that part. If you cannot open them, ask. Never guess the story.
Read "Name changes" and "Plan changes" in that folder too: they are newer than the steps.

## How we work
1. Do only the step I name. No extra features, no new libraries without asking.
2. Say in two sentences what you will do, then do it.
3. Write or update tests first when a rule of the fight changes.
4. Run all tests before you say that something is finished.
5. End with: what changed, how I check it on my phone, what could go wrong.
6. If something needs more than thirty minutes, stop and offer a smaller version.
7. Commit after each working step with its number, for example S042.
8. When a step is done, add its number to docs/done.txt. Numbers only, never step names.
   npm run progress shows what is done and what is next.

## Code rules
- TypeScript, Vite, Vitest, one canvas of 960 x 540, landscape. No game engine.
- src/combat has no drawing, no sound and no timers. It is step(state, choice, random).
- All numbers live in src/data/balance.ts. All content lives in src/data.
- Never use Math.random in combat. Use the seeded generator.
- Missing pictures become rectangles. Missing sounds are silent and logged.
- Touch, mouse and keyboard must always work. Buttons are at least 48 pixels tall.

## Asset names
- Small letters a to z and digits only. Exactly three parts, joined by "_". Never spaces.
- Art in public/art: type_name_state.png, like hero_rose_usual.png or
  enemy_ashshade_idle.png. Only backgrounds (bg) are .jpg, like bg_zone03_a.jpg.
- Sound in public/sound: group_name_number.mp3, two digits, like fight_bite_01.mp3.
- tests/assets.test.ts fails when a file breaks this rule. Rename the file, not the rule.

## Design rules
- One hero opens, the other breaks. Everything supports this rule.
- The enemy's next move is a surprise. The screen never shows it, not even a big attack:
  no words, signs or arrows. Small hints without words are fine, like a snort before a charge.
  The fight state still holds the plan, and the enemy always does what the plan says.
- Energy: in an ordinary fight each hero has their own bar of 100 and pays only for their own
  skills. Against a boss the two bars slide together into one of 200, as if the pair were one being.
- Losing never costs XP, coins or items.
- The game is hard and never soft. It makes people think. Players lose, learn and then win.
  How often a careful player who is still learning that enemy should win:
  ordinary enemies 80 to 90%, big bosses about 2 tries in 5, mythical monsters about 1 try in 5
  or 6, the very last boss about 1 try in 10. A boss fight takes about 15 rounds at most: a longer
  one gets a stronger or smarter boss, not more health.
  A player who knows the answer does clearly better. Bosses are above the player's level.
  Pure bad luck can lose a fight. That is intended, so do not protect the player from it.
  Tune the numbers only with the simulator (npm run simulate), never by feeling alone, and
  tune the bosses only when healing, food and gear are in the game.
- Enemies land critical hits as often as an average hero of the same level.
- One attack of an enemy takes away at most 51% of a hero's full health. Only a critical hit can
  break this limit, and that is almost impossible (HIT_LIMIT in balance.ts).
- Flat side view with one ground line. No 3D.
- No button says Command. The word Stay appears once in the whole game.

## Words
- Simple words that everyone understands. Short sentences. Warm, sometimes funny.
- Rose is happy and loud. Dexter is dry and cool. Viktor thinks aloud. Soraya is calm.
- Rose and Dexter bark and meow. The meaning is written because of the spirit contract.
- Never change names, story facts, or any word in the scenes called Rose, Dexter,
  Without them, Two bodies and After.

## Never
- Never use names, sounds, pictures, maps or fonts from other games.
- Never put private photos or videos in the public repository.
- Never put the plan or story files in the public repository, or tell the ending in
  commits and pull requests.
- Never delete or rewrite a save format without a test that loads the old one.

## Added by request: where the game ships
- By the end there is a Windows .exe, an Android .apk and an App Store file (.ipa),
  all made from this same web game. Do not add the wrapping tools until asked.
- The game works offline. Use relative paths. All saving goes through src/save.
- Keep buttons and text inside the safe area of the screen.

## Take out before release
Only for testing. They must not be in the final game:
- The 1x / 2x speed button in a fight (SPEED_BOX, the setting "fast", key 6).
- The Test room button on the title and src/scenes/test-room.ts (TEST_ROOM_BOX, TEST_TEXTS). It holds the test boss, the pairs and every screen.
- The test page of the moves (moves.html, src/moves-page.ts, its line in vite.config.ts).
- The depth test page (depth.html, src/depth-page.ts, src/ui/depth.ts, src/data/depth.ts, tests/depth.test.ts).

## Added by request: art style
- Pictures always keep their proportions. Change only the height (src/data/sizes.ts); the width follows.
- "8 Art direction" in the project folder is the only style for the whole game. Read it before any picture,
  model, effect or screen, and check the result with its section 19. In short: the look of fantasy RPGs of the
  early 2000s, simple shapes with very rich hand-painted textures, strong silhouettes, bold colours on
  creatures, natural colours in places, depth and mist, matte surfaces.
- Mature, never childish. No pixel art, no flat colours, no glossy plastic, no photorealism.
- Screens: red buttons with gold letters, black panels in worn metal, round portraits. src/ui/kit.ts and
  src/ui/frames.ts draw them. Health is green, energy is yellow.
- Everything is newly made for this game. Nothing is cut out of or traced from another game.

## The move to Godot
- Viktor decided that the game moves to Godot with real 3D. This browser game stays playable.
  The rules above about the canvas, TypeScript and "No 3D" are only for this browser game.
