# 0049. Letters: less help as a letter is learned (the guide fades, then draw it)

- Status: Accepted (2026-12-06). The owner took every recommendation in the [table below](#decisions-for-the-owner)
  (F1 to F9) after seeing the mockups.
- Date: 2026-12-06
- Mockups: boards 37 to 39 on the mockup canvas (linked from the [ADR index](README.md)); their source is in
  [docs/design/mockups](../design/mockups/project/)
- Builds on: [ADR 0026](0026-letter-practice.md), [0028](0028-letter-tracing-whole-letter-and-confirm.md) and
  [0037](0037-letters-sound-tips-and-how-to.md). This is phase F of the [letters plan](../letters-plan.md), which
  said it needs its own short ADR. Supersedes nothing

## Context
Today every letter is traced on the same wide road, with start dots and arrows, however often a kid has done it.
The letters research (1.1 and 2.3) says help should fade as a letter is learned, and that copying a letter
freehand teaches more than tracing it. The plan left this until after the kids had played with the tracing,
sounds, hints and how-to (phases B to D); the owner said on 2026-12-06 that those checks are done and Letters is
next.

The app already keeps what this needs: per kid and per letter, how often it was finished and how often with no
hint past step 1 (`help[key].alone` in `progress.json`, ADR 0037). The two narrator lines it needs were made in
the first batch and ship today: "Now you draw it." (`level-draw-it`) and "Draw it here." (`level-draw-here`). So
nothing here depends on the voice that retires on 2026-12-31.

## Decision
### Three steps of help, per letter, per kid
The step follows that letter's count of good finishes (finished with no hint past step 1, the count the game
already keeps):
1. **The full road** (today), until 3 good finishes.
2. **A thinner road**, from 3: half as wide, the dotted centre line gone, the arrows fainter. The start dots stay.
3. **Start dots only**, from 5: no road and no arrows, only the green dot where each stroke starts. The checker
   is the same one with the same tolerance: the road was only ever a picture of where the finger may go.

### Then draw it
From 5 good finishes, when the letter is traced at step 3 it is followed by a **draw-it turn**: the letter shown
small in dark ink in a card at the side, a big empty space beside it, and "Now you draw it." There is no road, no
dot and no arrow. Once something is drawn, a big green tick button appears; tapping it praises the try and gives
the letter's star as tracing does. The checker is lenient here and **nothing is marked wrong**: any drawing that
covers about the letter's height counts. A kid who waits a while with nothing drawn hears "Draw it here." The
wipe button clears the drawing; Back leaves as usual.

### Help brings the road back
The hint ladder (ADR 0037) still works at every step. A letter where a hint past step 1 was needed goes back one
step the next time it is opened (start dots only goes back to the thinner road, and so on). A draw-it turn never
moves a letter back: there is no wrong there.

### Where it applies
- Practice and the game, the same way, from the same counts.
- **Not inside words** (ADR 0039): a word's letters keep the full road for now. A word is already harder, and
  fading there can come later from the same counts.
- Lines and shapes fade the same way as letters.

### For a parent
- The parent Letters screen gets a new section, **Less help as a letter is learned**, with a switch per kid, on by
  default, and a one-line summary of where that kid is (for example "4 letters thinner, 2 start dots only").
- A button, **Bring back the full road for every letter…**, resets the fading counts for a kid without touching
  stars or the game path. "Reset stars and game…" also resets them.

## Decisions for the owner
| # | Decision | Options | Decided (owner, 2026-12-06) |
|---|---|---|---|
| F1 | What counts towards fading | good finishes (no hint past step 1) · every finish | **good finishes** |
| F2 | When each step comes | 3 and 5 · 2 and 4 · other | **3 and 5** (the plan's numbers) |
| F3 | The thinner road | half width · two thirds (board 37's tweak) | **half width** |
| F4 | Step 3 shows | start dots only · start dots and a very faint dotted trail (board 37's tweak) | **start dots only** |
| F5 | Draw it: how it ends | a tick button the kid taps · ends by itself after a pause | **a tick button** |
| F6 | Draw it gives a star | yes · no | **yes**, like tracing |
| F7 | Needing help moves a letter back a step | yes · no | **yes** |
| F8 | Fading inside words | not yet · yes | **not yet** |
| F9 | The parent switch | on by default · off by default | **on by default** |

## Built (2026-12-06)
On the branch `letters/fade-and-draw-it`. Where the build fills in what the text above leaves open:
- The counts are kept per letter in `progress.json` as `fade`; a letter with none starts from its `help.alone`, so
  letters a kid already knows fade at once after the update. Letters drawn freehand are kept as `drawn`.
- A finish inside a word counts too (and a helped one there moves the letter back), though words keep the full road.
- Draw it: the tick shows once about 30 glyph units of line are drawn, and drawing can go on after it shows. "Draw
  it here." is said once, after 8 seconds with nothing drawn, and only with spoken tips on. The star is the one the
  letter already has from tracing; the drawing is what is new.
- At start dots only, the road appears under the kid's colour once the letter is traced.
- The draw-it card is sized to leave room for the tick on the 1280 × 800 reference screen.

## Consequences
- A letter a kid knows well becomes a different screen over time; a parent who wonders where the road went finds
  the switch and the summary on the parent Letters screen.
- A tick button is new on a letters kid screen. It has no text (ADR 0003) and appears only once something is
  drawn.
- The draw-it turn needs a lenient check of its own (about the right size and in the space), separate from the
  tracing checker.
- To check with a kid: whether the thinner road and start dots are still read as "trace here", and whether a kid
  understands the empty space without a demo.
