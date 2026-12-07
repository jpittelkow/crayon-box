# Kitchen: making things step by step, pizza first (plan)

Planned 2026-11-21, after the owner picked "Kitchen, pizza first" from six ideas for hands-on games (journal,
[2026-11-21](journal/2026-11-21.md)). The decision this plan asks for is
[ADR 0044](adr/0044-kitchen-make-it-game-pizza-first.md) (Proposed). This is a plan, not a decision: phases can be
reordered or split.

**Ground rules** for everything below: kid screens show no text (ADR 0003); every sound is a file (ADR 0032); art
is original or CC0 and looks like no other game (ADR 0011); nothing in the repo identifies the kids (CLAUDE.md).

## Where it stands (2026-11-21)
The owner saw the mockups and said to start building, changing none of K1 to K12, so the build is on every
recommended default. On the branch `kitchen/pizza`, not yet committed:
- **Phase B is built**, and most of phase C's look with it: a whole pizza can be made in the web app. It shows on
  the home screen by default (K2, ADR 0045). 19 unit tests and 4 browser tests pass.
- **Phase C, sounds:** every verb has a stand-in from the shipped files (`src/games/kitchen/sounds.ts`). No
  speech yet: there are no clips.
- **Phase A:** the batch is in `tools/sounds/generate.mjs` (`DRY=1 ONLY=kitchen` lists its 93 lines). **Run on
  2026-11-21** on the owner's go-ahead: 279 takes, no errors. The takes are on the laptop in `C:\tmp\gen3\kitchen`
  with `manifest-kitchen.json`, and `C:\tmp\gen3\audition.html` lists them for picking by ear. **Take 1 of all 93
  lines ships** (the owner's choice, 2026-11-21): 93 clips in `assets/sounds/voice/` (`food-*`, `cook-*`,
  `wash-*`, 1.4 MB), not yet listened to. K3, K4 and K8 are now fixed as built, short of a redo run before
  2026-12-31.
- **Phase C, speech: built 2026-11-21** (`voice.ts`): a picked thing's name the first three times per kid, one
  line as each step opens the first three times, "It's ready!" and one of three endings every time.
- **Phase F, the cupcake: built 2026-11-21**, with a start screen to pick pizza or cupcake (see phase F).
  Released in 0.11.0.
- **Phase D, the shelf and the parent screen, and the idle hand: built 2026-12-06** (see Step 2 below).
- **Left before the kids try it:** the playtest questions and the rest of phase E.

## Next: planned 2026-12-06
Kitchen is third in the [to-do list](todo.md) (the owner, 2026-12-06). What is built: pizza and cupcake, the start
screen, speech and stand-in sounds (0.10.0, 0.11.0). Not built: the idle hand, the shelf, the parent screen, the
playtest questions, and the three recipes after the cupcake. ADR 0044 is still Proposed.

**The order is set by the voice, not by the code.** Everything the narrator says has to exist by 2026-12-31; the
code can come later. So the lines go first, the build after.

### Step 1. Lines (by 2026-12-20)
1. **The owner listens to the 93 Kitchen takes** (and Typing's 30) in `C:\tmp\gen3\audition.html`, picks one take
   a line, and marks redos. By 2026-12-13.
2. **The three recipes are designed on paper** (steps, verbs, rail options) and mocked up, so the lines they
   need are known rather than guessed. By 2026-12-13. Draft below. **Mockups done 2026-12-06:** boards 45 to 49 on
   the canvas (candles, blowing them out, ice cream scoops, cutting cookies, a thing from the shelf shown big),
   written by `docs/design/mockups/make-kitchen-boards.py`. The start screen with all five recipes and the shelf
   were already boards 26 and 33. The batch is in `generate.mjs` as `ONLY=kitchen2` (11 lines). The owner approved boards 45 to
   49 the same day.
3. **One last Kitchen batch** (`ONLY=kitchen2`): the redos and the gap lines below, three takes each. Run
   2026-12-13; the owner's picks; a redo-only run by 2026-12-20 at the latest. 2026-12-27 is for emergencies.

### Step 2. Build (no deadline; in this order)
1. **The idle hand** (phase C's last part): after 8 s with no touch, a small hand shows the step's movement once.
   **Built 2026-12-06** on `kitchen/plan-next`: `make/hint.ts` says each verb's movement (taps for press, place
   and eat; a rub for spread and sprinkle; a hold for pour; for a step that is only a pick, it slides to the
   second rail button and taps it; nothing in the oven). Once a step; any touch puts it away; with motion
   reduced it just shows where to touch. Tests: `hint.test.ts` (3) and one browser test.
2. **The shelf and the parent screen** (phase D): a picture and the data of each thing as it leaves the oven, the
   newest 24 per kid, three across on the start screen under the recipe tiles; a Kitchen parent screen with the
   names setting (always, three times, never) and clearing a kid's shelf. **Built 2026-12-06** on
   `kitchen/plan-next`: a thing is kept when it reaches the eating (on its plate, so the cupcake has its
   frosting), as `kids/<id>/shelf/<thing>.json` and a small `.png` (`shelf.ts`). The start screen gets a shelf
   tile (the newest three on a plank) once something is kept; it opens the shelf, six to a page, five and a
   "more" tile when there are more, and a tap shows a thing big with sparkles and "Look what you made!" (when
   that line ships). The parent screen (`parentSection.ts`): saying names, step tips and sounds switches
   (`settings.json`), and each kid's count with "Clear the shelf". Tests: `shelf.test.ts` (5) and three browser
   tests.
3. **Ready for the kids** (phase E): playtest questions, the mockups brought in line with what was built, ADR 0044
   accepted, a release.
4. **Birthday cake, ice cream, cookie** (phase F), each its own PR by the [recipe doc](recipes/kitchen.md).
5. **Sound takes of its own** (pat, squelch, shake, bubbling, oven bell, munch) in place of the stand-ins. Sound
   effects have no deadline; only the narrator's voice does.

### The next three recipes (draft, for the owner)
| Recipe | Steps (verb) | New verb | Lines already made | Gap lines |
|---|---|---|---|---|
| Birthday cake | pour the batter (`pour`), oven, frosting (`pour`), sprinkles (`sprinkle`), candles: each tap adds one and the narrator counts (`count`), blow them out: a tap on each flame (`count` again, down), eat | `count` | "Let's make a cake!", candles, numbers, "Blow out the candles!", "Happy birthday!", "You made a cake!" | "Make a wish!", "One more candle!" |
| Ice cream | pick a cone (`choose`), scoop on up to three scoops (`place` on a stack), sauce (`spread`), sprinkles, a cherry (`place`), lick it (`eat`, licks instead of bites) | stacking in `place` | "Let's make an ice cream!", cone, scoop, vanilla, chocolate, strawberry, chocolate sauce, cherry | "Pick a cone.", "Mint.", "Another scoop!", "Lick it!", "Pour the sauce." |
| Cookie | roll the dough (`press`), cut a shape: the rail has star, heart, circle, square (`choose` then a tap), oven, frosting (`pour`), sprinkles and candy, eat | none | "Let's make a cookie!", "Roll the dough.", "Cut out a shape.", the shape words, star, heart, frosting, sprinkles, candy | "Milk.", "Dunk it!" (if cookies are dunked) |

Lines for any recipe: "Look what you made!" (the shelf), "Pick one." (a rail with nothing picked yet). About 12 gap
lines in all, plus the redos: a few minutes' run.

### Decisions for the owner (2026-12-06)
**Decided 2026-12-06:** the owner took every recommendation, K13 to K20.

| # | Decision | Decided (owner, 2026-12-06) |
|---|---|---|
| K13 | Order of the three recipes | Birthday cake first (counting is new and the kids know birthdays), then ice cream, then cookie |
| K14 | Blowing out candles | A tap on each flame. Blowing into the microphone is fun, but needs microphone permission and fails in a noisy room |
| K15 | Ice cream eating | Licks: each touch takes a small round lick from the top scoop down. Same verb as bites, smaller |
| K16 | Cookie: dunk in milk at the end | No: one more step for a small payoff. Make "Milk." and "Dunk it!" anyway, as spares |
| K17 | The gap lines above | Make all of them in the last batch, with any the owner adds |
| K18 | The shelf | As planned (K6): newest 24 per kid; a tile shows the thing; a tap shows it big, with "Look what you made!" |
| K19 | Mockups for the three recipes and the shelf | Yes, boards 45 on, before building (the owner's standing rule) |
| K20 | Kitchen before Driving vehicles | Yes (to-do order, the owner 2026-12-06) |

## The narrator deadline (read first)
The narrator's voice retires on **2026-12-31** (ADR 0032; the dates and the reasons to run early are in
[letters-plan.md](letters-plan.md)). Lines already made keep working; a new line can't be made after that. So
every line Kitchen may ever say is made in **one batch now**: the pizza's, the lines for the four recipes meant
to follow (which are not designed yet, so these are a guess), and spares.

| By | What | Who |
|---|---|---|
| 2026-11-21 (Sat) | This plan and ADR 0044 (Proposed) | Claude, done |
| 2026-11-29 (Sun) | Owner settles K1 to K12 below; K3, K4 and K8 are the ones the batch waits for | Owner |
| ~~2026-12-06 (Sun)~~ | `ONLY=kitchen` added to `tools/sounds/generate.mjs`; one run in the sync container, three takes a line; the audition page. **Done 2026-11-21:** 279 takes, no errors | Claude, on the owner's request |
| 2026-12-13 (Sun) | Owner's picks by ear; redos and added lines in a second run; `prepare.mjs`; clips committed. **Last planned run** | Owner, Claude |
| 2026-12-20 (Sun) | Emergency run only | Claude |
| 2026-12-31 (Thu) | The voice is gone. Building goes on with the files in hand | |

### The lines (draft, about 95)
Already shipped and reused: the colour words, numbers 0 to 9 (for candles), the praise words, "Watch me." and
"Your turn!", "Cup.", "Jam.", "Pan.", the shape words.

- **Things to make:** Pizza. Cupcake. Cake. Ice cream. Cookie. Spares: Sandwich. Pancake. Smoothie.
- **Pizza things:** Dough. Tomato sauce. Green sauce. White sauce. Cheese. Pepperoni. Mushroom. Pepper. Olive.
  Tomato. Pineapple. Corn. Basil. Spares: Ham. Sausage. Onion. Spinach. Bacon. Chicken. Egg. Broccoli.
- **Things for the next recipes:** Batter. Frosting. Sprinkles. Cherry. Strawberry. Banana. Blueberry. Candy.
  Candle. Chocolate. Vanilla. Cone. Scoop. Chocolate sauce. Star. Heart. Oven. Plate.
- **Pizza steps:** Let's make a pizza! Pat the dough. Spread the sauce. Sprinkle the cheese. Pick a topping.
  Put it on the pizza. Into the oven! It's ready! Eat it up! All gone! Yum! Mmm, yummy! You made a pizza!
  Let's make another one.
- **Steps for the next recipes:** Let's make a cupcake! Let's make a cake! Let's make an ice cream! Let's make a
  cookie! What shall we make? Pour the batter. Stir it round. Squeeze the frosting. Shake the sprinkles. Put a
  cherry on top. Put the candles on. Blow out the candles! Happy birthday! Scoop the ice cream. Roll the dough.
  Cut out a shape. You made a cupcake! You made a cake! You made an ice cream! You made a cookie! You made it!
- **If K8 says so, for a car wash game** (the second pick of the six ideas): Let's wash the car! Squirt the
  water. Rub the soap on. Rinse it off. Dry it. All clean! Shiny! Soap. Sponge. Bubbles. Muddy.

## Decisions for the owner
Each has a default the build can start on; say which to change. **2026-11-21:** the owner said to start building
and changed none, so the build uses every default. They were not gone through one by one, so each can still be
overruled; K3, K4 and K8 are fixed for good once the narrator batch is run.

| # | Decision | Recommended |
|---|---|---|
| K1 | The game's name and home tile | "Kitchen" (never shown to a kid); the tile is a chef's hat, not a pizza, because more recipes follow |
| K2 | Shown or hidden | **Settled 2026-11-21: shown by default** ([ADR 0045](adr/0045-every-game-shows-by-default.md)); a parent can hide it. The recommendation had been hidden until phase E |
| K3 | The eight toppings | Pepperoni, mushroom, green pepper, olive, tomato, pineapple, corn, basil. Swap in what the kids like to eat |
| K4 | Sauces | Three: tomato (red), green, white. Red is picked to begin with |
| K5 | Eating | Bites where a finger touches. The other way is six slices, each tapped away |
| K6 | Keeping what was made | A shelf of the newest 24 per kid, cleared from the parent area. No file in the Pictures folder yet |
| K7 | Saying names | The first three times a kid picks a thing, with Kitchen's own setting in the parent area (always, three times, never), as in Coloring |
| K8 | How much the narrator batch covers | The pizza, the four recipes to follow, the spares, and the car wash lines: about 95 lines, three takes each (the letters batch of 246 takes cost about $0.34) |
| K9 | Undo | None in the first version; checked in the playtest |
| K10 | The recipe after pizza | Cupcake (it adds pouring and squeezing); then birthday cake (candles counted aloud) |
| K11 | Mockups before building | **Settled 2026-11-21:** the owner asked for mockups; they are boards 25 to 34 on the mockup canvas (home tile, start, the six pizza steps, the shelf, the parent screen). Still to say: whether they are right |
| K12 | Where it goes in the [to-do list](todo.md) | Phase A now (the deadline); phases B to E next, ahead of section 3 (more vehicles), because the kids asked for it |

## Phases

### A. The narrator batch (dated above)
- `tools/sounds/generate.mjs`: a `kitchen` batch beside `letters2`, `coloring` and `words` (`ONLY=kitchen`, and
  `DRY=1` to list the lines without making them). Ids: `food-<thing>` (the id the recipe's rail uses),
  `cook-<step>`, `wash-<thing>`. **In the script since 2026-11-21: 93 lines, 279 requests at three takes.**
- Run in the sync server's container on the owner's request (ADR 0029: the key stays on the server). Audition
  page, the owner's picks into `tools/sounds/picks.json`, `prepare.mjs`, clips into `assets/sounds/voice/`, a row
  each in `assets/sounds/sounds.json`.
- **Done when** every line in the list above is a committed clip, or is crossed off on purpose.

### B. The verbs and a bare pizza (built 2026-11-21)
The whole pizza, start to finish. Hidden.
- `src/games/kitchen/entry.ts` and one line in `src/shell/registry.ts` (`startsHidden`); `icons.kitchen()` and
  `icons.next()`.
- `recipe.ts`: what a recipe and a step are. `recipes/pizza.ts`: the first one, as data.
- `make/made.ts`: what is being made, as plain data, and reading a saved one safely. `make/verbs.ts`: the seven
  verbs (`press`, `spread`, `sprinkle`, `place`, `choose`, `cook`, `eat`) as plain functions with no DOM, and
  `next`, where "a step skipped does itself" lives.
- `game.ts`: the counter screen (canvas, the rail, next, back), pointer events with every finger working, palms
  ignored where the screen reports size. The oven and a held finger run on a timer, the drawing on frames.
- `store.ts`: the thing in progress, one file per kid and recipe (`kids/<id>/making/pizza.json`), saved 0.4 s
  after an action and again on the way out (the unmount promise, ADR 0012).
- **Tests.** Unit (`kitchen.test.ts`, 19): each verb; a skipped step finishes itself and keeps what the kid did;
  the data survives a save and a load and odd data is dropped; every rail option has art. Browser
  (`tests/e2e/kitchen.spec.ts`, 3): a whole pizza by touch (a palm ignored, picks on the touch, a miss off the
  pizza, a dragged trail, the oven, a bite, leave and come back); next on an untouched pizza; eating it all.
  Since the clips shipped: every narrator line the recipe names is checked to exist (unit), and a browser test
  hears the step lines and a name's first three picks. Tests: 20 unit, 5 browser.

### C. The look and the sound
- **Art (built 2026-11-21),** original, CC0, in the Crayon Box look (ADR 0016), as data in `look/art.ts` and
  drawn by `look/pizza.ts`: the board, the dough (lump to base), three sauces, cheese shreds, eight toppings, the
  oven, the plate, bites and crumbs. The baked look is the same art with its second colours; cheese shreds
  swell into melted pools as the oven runs. To check by eye on the laptop, and against the mockups.
- **Sounds** (ADR 0032, [the sounds recipe](recipes/sounds.md)): one per verb. **Stand-ins are in**
  (`sounds.ts`, 2026-11-21):

  | Sound | Stand-in |
  |---|---|
  | pat | `drive/bump.wav`, soft and low |
  | spreading | the crayon loop, lower |
  | cheese landing | `ui/tap.wav`, quiet and high |
  | a topping dropped | the app's fill (the pop) |
  | a topping that missed | `ui/tap.wav`, quiet and low |
  | into the oven | `ui/page.wav`, low |
  | a touch on the oven window | `drive/puddle.wav`, short and high |
  | the oven bell, the empty plate | the app's cheer (the bell) |
  | a bite | `drive/bump.wav`, short and high |

  Wanted as takes of their own: a pat, a squelch, a shake, bubbling, an oven bell, a munch.
- **Speech (built 2026-11-21, `voice.ts`):** the recipe names its lines (`say`, `sayDone`, `sayStart`,
  `sayGone`; an option's name is `food-<id>`). One line plays at a time: a name or a moment cuts in; a step's
  line waits its turn and is dropped if the kid has moved on, so tapping next quickly says only the step
  landed on. A line counts as heard when it starts. Names use the coloring game's rule and counter (three times
  per kid, `kids/<id>/names.json` in Kitchen's own storage). The letters game's queue was not shared: it is
  built round letters and a held finger.
- **The idle hand (built 2026-12-06):** after 8 seconds with no touch, a hand shows the step's movement once.
- **Frame time:** the scene is drawn every frame (about 400 shreds and 80 toppings at most; the oldest are
  dropped quietly); only the eaten pizza is kept on spare canvases. Not yet measured on the laptop: if it is slow
  there, draw what has landed onto a layer once. The reduce-motion check (the next arrow's pulse stops; the rest
  is not checked).
- **Done when** the pizza looks and sounds like one, speaks, and the browser tests still pass.

### D. Keeping what was made
- A picture and the data of each pizza as it leaves the oven; the newest 24 per kid; one file per pizza
  (ADR 0024's rules, in [gotchas](memory/gotchas.md)).
- The start screen: the recipe tiles (**built 2026-11-21** with the cupcake) and the shelf (three across, two
  down, the sixth tile a "more" arrow).
- The parent area's Kitchen section: the names setting, clearing a kid's shelf. `forgetKid`.
- **Built 2026-12-06** (kept on reaching the eating, not at the oven: the cupcake is frosted after it). The shelf
  is its own screen behind a tile, not a row under the recipe tiles.

### E. Ready for the kids
- A recipe doc, [docs/recipes/kitchen.md](recipes/kitchen.md): how to add a thing to make (**written
  2026-11-21**, after the second recipe).
- The [playtest guide](playtest.md) gets Kitchen's questions (ADR 0044's last consequence).
- The mockup canvas has the Kitchen boards (25 to 34, 2026-11-21); bring them in line with what was built. The
  design system artifact gets the new tile, the counter and the rail ([gotchas](memory/gotchas.md)).
- ADR 0044 accepted; a release. (It already shows by default: K2.)

### F. More recipes (each its own PR, by the [recipe doc](recipes/kitchen.md))
Birthday cake (`count`: candles tapped out and counted aloud), ice cream, cookie. Each is art, sounds, a recipe
file, and a new verb where one is needed.

**Cupcake: built 2026-11-21** on the branch `kitchen/cupcake` (asked by the owner the same day), on defaults the
owner can overrule:
- **Steps:** pick a wrapper (four colours), pour the batter (vanilla, chocolate, strawberry), the oven, squeeze
  the frosting on (four kinds), shake sprinkles, put toppers on (cherry, strawberry, blueberry, banana, candy,
  candle, star, heart), eat it in bites.
- **One new verb, `pour`:** a held finger fills it in 2.5 seconds, and each touch adds a tenth, wherever it lands.
  Batter and frosting both use it; a separate `squeeze` was not needed. A jug or a piping bag shows while a
  finger is down.
- **A thing that is not round:** a recipe can say where bits and pieces go as a few ovals (the frosting's swirls
  and its peak) and what gets eaten as one oval. The pizza still uses its circles.
- **A rail option can name another clip** (`say`): the wrappers say the colour words, the batters and frostings
  the flavours. Every line the cupcake needs was already in the batch.
- **The start screen** (phase D's first part): a tile for each thing to make, each a picture of a finished one
  drawn by the game. Back on the counter goes to it; its own back leaves the game. No shelf yet.
- The shared drawing (the oven, bites, colours) moved to `look/kit.ts`; each recipe has its own look file.
- Tests: 12 more unit tests (`cupcake.test.ts`), 2 more browser tests (the start screen, a whole cupcake).
- Stand-in sound for pouring: `drive/puddle.wav`, short and low, and the crayon loop, lower, while a finger holds.
- To check in a playtest: whether holding is understood (the youngest tap), whether the jug and bag help, whether
  2.5 seconds is too long.

## Not in this plan
The other five ideas (car wash, vehicle workshop, robot or monster, garden, building site), other dough shapes,
serving the pizza to someone, and a pizza van in the driving game. Each would be its own decision.
