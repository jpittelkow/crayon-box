# 0050. Typing: see a word, type it

- Status: Accepted (2026-12-06). The owner took every recommendation in the [table below](#decisions-for-the-owner)
  (T1 to T9) after seeing the mockups. Later the same day, once the game worked, the owner changed T8: Typing gets
  a few narrator lines of its own (see the table).
- Date: 2026-12-06
- Mockups: boards 40 to 44 on the mockup canvas (linked from the [ADR index](README.md)); their source is in
  [docs/design/mockups](../design/mockups/project/) (boards 41 and 42 are written by `make-typing-boards.py` there)
- Builds on: [ADR 0012](0012-multi-game-shell.md) (a game module), [0039](0039-writing-words.md) (the words, the
  kid's name, family words, the slow word), [0045](0045-every-game-shows-by-default.md) and
  [0047](0047-home-tiles-are-pictures-of-the-games.md) (home tiles). Supersedes nothing

## Context
The owner asked on 2026-12-06 for a new game: simple, words on the screen, including the kid's own name and simple
words, and the kid types them. The kids are 4 and under and most can't read, so the game must work with no reading:
a picture says what the word is, the narrator says it, and the word's letters are shown to copy, one at a time.

Most of what it needs already exists in Letters' writing words (ADR 0039): the kid's name from their profile and a
parent's recording of it, family words, the 24 short words with their pictures and narrator clips, a row of boxes
one per letter, and the slow word with each box lighting. Every narrator line it needs (letter names, the 24 words,
their slow takes, praise) already ships, which matters because the narrator's voice retires on 2026-12-31.

## Decision
### Where it lives
- **Its own game, Typing**, with its own home tile (board 40): a row of letter boxes being filled above a few keys,
  one glowing. Five games put the home screen back to tiles three across (ADR 0047 already allows for it).
- It shows by default like every game (ADR 0045); a parent can hide it under Settings, Games.

### Playing
1. **A word opens** (boards 41 and 42): its picture (or, for the name, the kid's own badge or photo) beside a row of
   boxes, one per letter; the narrator says the word. The first box pulses and shows its letter faintly.
2. **Keys on the screen,** big (96 to 104 px), and the **laptop's own keyboard works too**: a real key press lights
   the same key on the screen. The next key glows green.
3. **The right key** says its letter and drops it into the box; the next box pulses. **Another key** says its own
   letter and nothing goes in: no buzzer, nothing marked wrong.
4. **The word is typed** (board 43): the boxes grow, the word is said slowly as each box lights, the picture comes
   back big with a star, and a Next arrow brings the next word.

The order of words is Letters' own: the kid's name, then the family words, then the 24 words.

### For a parent (board 44)
Per kid: the keys in keyboard order or ABC order, capitals or small letters, and whether the next key glows. For
everyone: Sounds, and **Any key types** (off by default) for free play, where whatever is pressed goes in. Names
and family words stay set on the Letters screen and are shared.

## Decisions for the owner
| # | Decision | Options | Decided (owner, 2026-12-06) |
|---|---|---|---|
| T1 | Its own game, or a fourth tile inside Letters | own game · inside Letters | **own game** (the owner called it a new app) |
| T2 | Keys on the screen | keyboard order (board 41) · ABC order (board 42) · a parent picks per kid | **a parent picks, keyboard order by default**: it matches the laptop's keys |
| T3 | The laptop's own keyboard | works too, lighting the screen key · screen keys only | **works too** |
| T4 | A wrong key | says its letter, nothing goes in · goes in anyway | **says its letter, nothing goes in**, with "Any key types" for free play |
| T5 | Help finding the key | the next key glows, per kid · no glow | **glows**, on by default |
| T6 | Which words | the same as writing words (name, family words, 24 words) · its own list | **the same** |
| T7 | Capitals or small letters | per kid, capitals first · follow Letters' sets | **per kid, capitals first** |
| T8 | Narrator lines | none new (reuse what ships) · a few new ones ("Type it!") made before 2026-12-31 | ~~none new~~ **a few new ones** (owner, 2026-12-06, after seeing the built game): "Type it!", "Type your name.", "Find the A." to "Find the Z." as a hint, "You typed a word!", "You typed your name!" |
| T9 | Stars | Typing's own word stars · shared with writing words | **its own** |

## Built (2026-12-06)
- `src/games/typing/`: `store.ts` (prefs, settings, stars, the key rules), `game.ts` (the word screen),
  `parentSection.ts` (board 44), `entry.ts` and the home tile in `src/ui/tiles.ts`.
- The words, names, family words and recordings are read from Letters' storage through a new
  `GameContext.gameStorage(id)`; Typing writes only its own files (`games/typing/`).
- Narration reuses what ships: the word (or the parent's recording) as it opens, each key's letter, the slow word
  as the boxes light, then praise. Letters' "write" lead-ins are not used.
- Its own lines (T8 as changed): 30 narrator lines, `ONLY=typing` in `tools/sounds/generate.mjs`, made 2026-12-06
  (three takes each; take 1 ships, none listened to yet). "Type it!" follows the word as it opens ("Type your
  name." for the name); "Find the S." is said once a box, after 8 s with no right key or after two other keys in
  a row; the cheer is "You typed your name!" for the name and, in turns, "You typed a word!" and the usual praise.
- Tests: `src/games/typing/typing.test.ts` and `tests/e2e/typing.spec.ts`; the home-screen tests now expect five
  tiles, three across.

## Consequences
- A fifth game: the home screen goes back to three tiles across, so the five pictures are cropped at the sides.
- A key press from the laptop keyboard reaches the game; the kiosk lock (ADR 0014) must let letter keys through
  while still blocking the escape keys. To check on the laptop.
- On-screen keys take up the bottom half of the screen, so the word and picture are smaller than in Letters.
- To check with a kid: whether a kid finds a glowing key on a full keyboard, or needs the ABC keys first.
