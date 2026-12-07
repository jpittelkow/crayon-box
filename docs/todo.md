# To-do

The one ordered list of what is left, agreed with the owner on 2026-11-15 and brought up to date on 2026-12-06
(the owner: the look, listen and playtest checks are done; Letters is next). Work top to bottom; a later
part can start early only when it doesn't depend on an earlier one. Tick items off by deleting them (history goes
in the [journal](journal/README.md)); details live in the linked plans and ADRs.

New maps come last on purpose: every piece a map is made from now exists (targets, set pieces, tiles, the editor,
loading a map from a folder), but more vehicles come first.

## 1. Letters: next (the owner, 2026-12-06)
- Plan phase F (fade the guide, then draw beside it): [ADR 0049](adr/0049-letters-less-help-as-a-letter-is-learned.md)
  accepted 2026-12-06 (every recommendation, F1 to F9; boards 37 to 39), built the same day on the branch
  `letters/fade-and-draw-it` and merged (PR #80). Left: release it, then see whether a kid takes to the thinner road, the
  start dots and the empty space.
- Writing words (built in 0.9.0: the Words tile on the Letters start screen, turned on per kid in the
  parent screen; the kid's name first, then short words, one letter at a time), the later steps of [ADR 0039](adr/0039-writing-words.md): "build it" with letter tiles (W10,
  after the first playtest), less help on a word done before, "write it your way" (its own ADR). Their narrator
  lines are already made.
- **Narrator deadline:** every line the letters, coloring and Typing plans need is shipped; any new line (a word
  the family wants said, a Typing or Kitchen retake) must be made before the voice retires on 2026-12-31.

## 2. Typing: a new game (the owner, 2026-12-06; second)
A word shows with its picture and a row of boxes, and the kid types it. [ADR 0050](adr/0050-typing-game.md)
accepted 2026-12-06 (T1 to T9; boards 40 to 44), built the same day on `typing/design` (PR #81), with 30 narrator
lines of its own (T8 changed by the owner). Left:
- Listen to the new lines (`C:\tmp\gen3\audition.html` on the laptop; take 1 ships) and redo any before
  2026-12-31.
- On the laptop: the kiosk lock lets letter keys through and still blocks the escape keys.
- Merge, release, and see whether a kid finds a glowing key on the full keyboard or needs the ABC keys first.

## 3. Kitchen (asked 2026-11-21; third, the owner 2026-12-06)
The kids asked for hands-on "make a thing" games; the owner picked a Kitchen game with pizza first.
[ADR 0044](adr/0044-kitchen-make-it-game-pizza-first.md) (Proposed), [kitchen-plan.md](kitchen-plan.md).
- **Built 2026-11-21 and released in 0.10.0:** a whole pizza can be made, with the look and stand-in sounds. It and Letters show on the home screen by default
  ([ADR 0045](adr/0045-every-game-shows-by-default.md), the owner's choice). Built on the plan's defaults for the
  rest of K1 to K12, which the owner can still overrule.
- **Its narrator batch was made 2026-11-21** (93 lines, 279 takes, no errors; plan phase A) and **take 1 of every
  line ships**; the game speaks (names, step lines, "It's ready!", an ending). Any redo or added line has to be
  made before the voice retires on 2026-12-31.
- **Look, listen and play:** the owner tries it in the web app and says which lines need another take
  (`C:\tmp\gen3\audition.html` has all three); then a kid.
- **The cupcake is built** (2026-11-21, released in 0.11.0): the second recipe, with a start screen to pick pizza
  or cupcake, and a [recipe doc](recipes/kitchen.md) for the next one.
- **Home screen tiles are pictures of the games** (the owner's pick of option B,
  [ADR 0047](adr/0047-home-tiles-are-pictures-of-the-games.md)): built 2026-11-21, released in 0.11.0.
- **Planned 2026-12-06** ([kitchen-plan.md, "Next"](kitchen-plan.md#next-planned-2026-12-06)): lines first,
  because of the voice: the owner's picks of the 93 takes and the three recipes designed on paper and mocked up by
  2026-12-13, one last batch of redos and about 12 gap lines by 2026-12-20. Then the build: the idle hand, the shelf
  and the parent screen (all three built 2026-12-06 on `kitchen/plan-next`), ready for the kids, then birthday cake, ice cream and cookie. Decisions K13 to K20: all taken as recommended (the owner, 2026-12-06).

## 4. Driving: more vehicles
- **Six more are built** (2026-11-23, the owner's picks, [ADR 0048](adr/0048-driving-six-more-vehicles-and-a-helicopter-pad.md)):
  forklift, road roller, loader, street sweeper, mail van, quad bike; and a helicopter pad on the island.
  Released in 0.12.0 (PR #79).
- **Ideas not picked** (for a later round): crane, taxi, camper van, a big lorry (may be too long for the island's
  bends). A twenty-first vehicle needs the swap tray to page first: twenty fill it.
- **Steering feel** (optional, from [milestone-3.md](milestone-3.md)): a steering wheel shown on screen and a
  per-kid steering sensitivity in the parent Driving screen.

## 5. Driving: what the map pieces still lack
All five items of the old section 4 are built: [ADR 0041](adr/0041-driving-targets-to-collect-and-hit.md)
(targets), [0042](adr/0042-driving-more-set-pieces.md) (mud, ford, lights, roundabout, harbour),
[0043](adr/0043-driving-maps-from-a-folder.md) (maps from a folder), map tiles
([highway-map-plan.md](highway-map-plan.md) phases 1 and 2), and the editor and viewer
(`tools/map-editor.html`, `tools/driving-map.html`). Left:
- The editor can't draw bridges, tunnels or a harbour's sail route (numbers only), place single trees or toys,
  or make districts and overpasses (not in the map format yet: highway plan phases 5 and 7).
- The highway plan's stricter map tests (phase 5), including "no place further than 45 m from a road" (D6):
  `maps/check.ts` has `farFromRoad`; the island has 27 cells too far, the building site 59.
- Landmarks (drawn simpler far away) wait for the first landmark asset.
- Maps from the folder synced from the family server; today a file is dropped on the device by hand.

## 6. More maps (last)
- **A very large map: a highway round a big building site.** [highway-map-plan.md](highway-map-plan.md), layout
  B ([picture](design/highway-layout-b.svg)),
  [ADR 0040](adr/0040-driving-very-large-map-highway-and-building-site.md) (Proposed). Phases 1 and 2 are built
  (2026-11-16: a 1 km stand-in steps in about 0.55 ms on the dev machine). **Next:** the owner says when it
  starts (D10); then phase 7 (roads on two levels on a small test map), phases 3 to 5, then the map.
- **New maps** made with the editor: ideas are a town (streets in blocks, a fire station garage, a park) and the
  countryside (a farm, a river with fords and a bridge, a flooded field). Which ones: the owner's pick.
- **The home map** (milestone 5): a map of the family's own area from real map and terrain data, with the house
  and a few neighbours'. Built only in the private folder, never committed ([privacy rule](../CLAUDE.md)); it
  loads through the maps folder (ADR 0043). Needs a short design first: where the data comes from.

## 7. A Linux version (asked 2026-11-21, not yet placed in the order)
For a touch laptop or PC. [ADR 0046](adr/0046-linux-version.md) (Proposed), [linux-plan.md](linux-plan.md) with
the owner's choices L1 to L10. A trial build ran on 2026-11-21 (`spikes/linux-trial/`): the app builds and runs
under WebKitGTK.
- **Phase A is built** on the branch `linux/phase-a` (2026-11-21): the faults the trial found are fixed, the Linux
  bundle settings are in, and CI has a `linux-appimage` job with a smoke run beside `windows-installer`. Checked
  in WSL, and **the job passes on GitHub** (pull request #77, 2026-11-22: all seven smoke checks, a 98 MB AppImage).
- **Phase B, the gate (next, the owner):** try the AppImage from that pull request's run on the real laptop: the
  driving game's speed, touch, pen, sound. Go or no-go for everything after it.
- Then: what differs in the app (C), the kids' session and the Linux setup guide (D), releases and in-app updates
  from GitHub as on Windows (E), and the first Linux release with its checklist (F).

## Parked (not planned)
- iPad version ([ADR 0030](adr/0030-ipad-home-screen-web-app.md), a draft kept for later).
- Printing and export (ADR 0010, Deferred).
- Real sound files for the driving stand-ins (set pieces, targets, the new vehicles' engines and horns): the
  stand-ins are fine for now (owner, 2026-11-15).
- The design system artifact's 3D section (the rules are in [driving-assets.md](driving-assets.md) for now).
