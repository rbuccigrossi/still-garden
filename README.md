# Still Garden

An owner-private, web-first playtest for a meditative Sudoku journey. This slice has two boards, not the planned 82: touch the first garden stone, complete the child board containing the same 5, and return to the same square with that 5 revealed. Complete the parent at leisure. There is no account state or timer; this browser keeps progress locally. Sound is optional and starts after a user gesture. Audio is an original synthesized pluck/water sketch, not a recording of a Japanese traditional instrument. Reflections and responsive SVG art are original placeholders.

## Structure
- `dist/puzzles.mjs`: puzzle fixtures and platform-neutral journey rules.
- `dist/app.mjs`: touch/keyboard UI and local persistence.
- `dist/sound.mjs`: optional low-volume Web Audio.
- `test.mjs`: checks unique solution, naked-single solving path and journey logic. Run `node --test test.mjs`.

Design bar: protect concentration. Incorrect entries fade without penalty; a reflection never blocks play; scenery grows without reducing grid legibility. The next design decision is whether the descent and return feel like one continuous experience. The prototype deliberately uses open, short boards to test that before producing the full set or choosing a native wrapper.

## Interaction playtest
Tap an empty square first for one placement, or tap a palette number first to lock it for repeated placements. Tapping a filled square picks up its number. Tap the locked number again, choose a different number, or press Escape to change modes. Locks are transient and clear between boards; wrong placements do not clear the lock.

A new journey uses the harder set (40 empty squares in the outer board after returning its given, 43 in the pond). An existing save keeps its own puzzle set; Begin again starts the new boards. Automated tests separately check unique completion and the existence of a solving path using only naked and hidden singles.

## Quiet, viewport-sized layout
The regular play screen has no visible directions, quotes or counters. Sound and restart are compact icon buttons with accessible names. Portrait uses a horizontal keypad; short landscape uses a vertical rail and lets the board fill the available height. Titles and selection feedback cannot move the board.

A keypad digit dims when all nine instances are visible on the current board. It remains a selection/highlighting control, not a disabled button.

## Tile artwork playtest

A single square illustration is sampled in a fixed 9 × 9 grid. Only visible, valid digits reveal a slice; givens, correct entries, and the returned gate clue use the same treatment. The highlight is drawn over the image rather than replacing it. Both boards share this trial illustration so the reveal can be tested on the whole two-board loop. Per-level artwork and the collection are not implemented. Puzzle IDs, saved progress, and the solving rules are unchanged.

## Material playtest

The garden uses an original SVG sand texture and CSS surfaces, not a flattened mockup. The digit buttons and accessible pebble controls remain independent of the background. Dividers are shadows rather than layout gaps so the fixed nine-by-nine artwork sampling never drifts. Decorative stones are removed on short screens before sacrificing board space. The text-free treatment applies to the play screen; the restart confirmation retains its wording.

## Touch cues

When sound is enabled, a changed selection, a control activation, or a transient incorrect entry plays one quiet dry tap; repeated taps with no result stay quiet. Correct placement and completion use the existing distinct cues, with no double sound. The new tap is synthesized while field recordings and recorded percussion are auditioned separately.

## Garden settings

The menu pebble opens independent background and click/placement sliders over the same opt-in sound switch. Defaults retain the previous balance. Reset takes confirmation and clears progress, not the per-device volume settings.

## Recorded soundscapes

- Garden: [Soft Wind in the Trees](https://freesound.org/s/751473/) by Borgory (CC0), starting at 27 s.
- Pond: [stream2.wav](https://freesound.org/s/333987/) by gluckose (CC0), starting at 30 s.
- Placement: two isolated strikes from [taiko1.aif](https://freesound.org/s/95624/) by whatsanickname4u ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), starting at 2.54 and 4.705 s.

All are from the publicly playable previews. Beds are filtered, level-matched, and stitched with a two-second crossfade into 64-second stereo loops. Both drum strikes keep 1.5 seconds of the recording, including the natural decay. The edits are filtered and peak-matched, with a short fade only after the tail has fallen close to silence. Settings contains accessible credits. The existing selection/menu tap, incorrect-entry tap, transitions, and completion cues are unchanged. Sound still opts in; failed downloads preserve the dry tap and the synthesized placement fallback.

## Journey transitions

A fresh journey offers sound or silence before its first full-screen quote. Each puzzle entrance has an original short reflection and one low, bronze-like synthesized chime with a natural-feeling decay; the same chime voice marks the completed, unnumbered painting. The jade clue on the outer board opens the Quiet Pond; after solving the pond, tap the painting to return to the same clue, now revealed. The art card is not timed, and remains available if the page reloads before you tap. The ambient recording is ducked while cards are visible. The taiko, touch sounds, and the volume settings are unchanged.

On tall desktop windows the board, digit text, keypad, and finished painting scale up together. The board can reach 1640 CSS pixels on a 4K display at 100% scaling; Windows display scaling and browser chrome reduce the available viewport. Tall desktop windows load a higher-resolution export of the same painting. Phone and short landscape layouts keep their existing rules and lighter image.

## Quiet Pond artwork

The outer garden keeps its original plum-tree illustration. Quiet Pond uses Utagawa Hiroshige’s [*The Autumn Moon at Ishiyama on Lake Biwa*](https://www.metmuseum.org/art/collection/search/37086), ca. 1835, from The Metropolitan Museum of Art (JP635, Purchase, Joseph Pulitzer Bequest, 1918). The Met designates the scan public domain and provides it under [Open Access / CC0](https://www.metmuseum.org/policies/image-resources). The grid uses a square, lower-contrast crop of the landscape; the completion card shows the whole print with its inscription and margins, in the original aspect ratio, and credits the artist and museum. There is no external image request during play.

### Second doorway

New journeys add Night Rain. After Quiet Pond, the pale jade center tile is still blank: a correct placement opens the child with the same number as a given. Progress restores inside either child; continuing after its artwork returns to the authored parent cell. Existing two-board saves stay on their original boards; use **Menu → Begin again** to start the three-board journey.

Night Rain uses Hiroshige’s [*Night Rain at Karasaki*](https://www.metmuseum.org/art/collection/search/36531), ca. 1835, The Metropolitan Museum of Art (JP52), [Open Access / CC0](https://www.metmuseum.org/policies/image-resources). The board uses a muted square crop and the reveal preserves the complete scan.

### Free-order playtest

A new journey shows three tappable jade givens, with the rest of the prototype’s givens still visible. Tap any of the three or solve an ordinary square; no first stop is enforced. The center square looks like any other blank and still opens Night Rain on a correct placement. Each child returns to its own tile. Older two- and three-board saves stay intact; **Menu → Begin again** starts the new five-board playtest.

Evening Snow uses [*Evening Snow on Hira, Lake Biwa*](https://www.metmuseum.org/art/collection/search/36533) (JP54), and Returning Geese uses [*Geese Alighting at Katada, Lake Biwa*](https://www.metmuseum.org/art/collection/search/36530) (JP51). Both are by Hiroshige, ca. 1835, from The Met, [Open Access / CC0](https://www.metmuseum.org/policies/image-resources). Board crops follow the same treatment as the earlier prints.

### Authoring the 82-puzzle journey

The authoring tool drafts one child per square of the existing outer garden. Its 41 original givens become freely selectable jade clues; the other 40 doors are triggered by a correct placement. Every child keeps a designated starting clue that matches its parent digit. Candidate children use symmetric clue patterns and are checked for a unique solution reachable using naked and hidden singles. The 39/43/47 blank counts are knobs for variety, not human-rated difficulty.

```sh
node tools/author-journey.mjs > journey-draft.json
node --test test.mjs tools/author-journey.test.mjs
```

Pass an optional seed to draft a different set. The JSON is an editorial starting point, not a runtime asset: the live five-board playtest and existing saves are unchanged. Keep accepted boards and doorway IDs stable once published. Curate the puzzles by feel before assigning artwork, quotes, and credits. The route test confirms that different jade choices allow earlier ordinary placements; it does not promise a deduction from a completely blank board.

#### Optional sparser playtest candidates

`tools/sparse-playtest.json` contains four trials based on the *current* children, without changing their solutions or link digits. Starting digits drop from 38 → 23 (Quiet Pond), 39 → 27 (Night Rain), 45 → 24 (Evening Snow), and 43 → 25 (Returning Geese). Each has exactly one solution and a naked/hidden singles path. The three already-symmetric boards retain half-turn symmetry; Quiet Pond's current clue layout is not symmetric. These are playtest candidates, not difficulty labels or changes to the live build. Try Returning Geese first: it loses 18 clues, but the checked solve path leans less heavily on hidden singles than the other three.
