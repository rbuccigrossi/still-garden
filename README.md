# Still Garden 3D

A Sudoku journey through 81 paintings and the garden that connects them.

![A puzzle in progress on porcelain tiles](docs/desktop.webp)

## Play

On Windows with Python 3 installed, double-click **Play Still Garden.cmd**. Keep its window open during play. On other systems, run `python3 tools/play.py`. The launcher opens [the local game](http://127.0.0.1:8230/) and serves only `dist/`. You can also host that folder on any static web server that serves JavaScript modules. Opening the HTML via `file://` will block modules in most browsers.

Each jade blossom holds a hidden clue. Open any one, solve the smaller puzzle, and tap its completed painting to return. The jade turns over to reveal the clue and part of the garden painting. Once you know a number on a white garden tile, place it to enter its puzzle. Every square has a painting.

- Tap or click an empty tile, then choose a digit. Choose a digit first to keep using it, or pick up a number from a painted tile. Select the same digit again to clear it.
- Use arrow keys to move, **Enter** or **Space** to choose the focused tile, **1–9** to enter a number, and **Escape** to clear a selection. Use **Tab** to reach other controls.
- A mistake fades away. A correct placement flips the porcelain to show its part of the picture. After the final turn, the complete unnumbered artwork fades in and stays until you continue.
- Tile flips and artwork fades play automatically, even when system animations are turned off.
- Progress stays in the same browser profile and origin. The default game and `?journey=full` use the existing full campaign save. The old five-board and pacing playtests are at `?playtest=short` and `?playtest=pace`, each with its original save key.

[Phone view](docs/portrait.webp) · [Completed print](docs/painting.webp) · [Art and sound credits](dist/credits.html)

### Transfer progress between devices

Open **Menu → Progress backup → Download progress** to save a JSON file. On another device, choose **Restore progress** from the title screen or **Menu → Progress backup → Restore backup file…**. Check the preview, then confirm **Replace progress**. Restoring replaces the current journey on that device rather than merging saves, so download a separate backup there first if you want to keep both. Files are read locally; no account, server upload, or automatic sync is involved. Sound preferences stay on each device. Full and short playtest backups restore only into the matching journey.

### Install as a web app

From the HTTPS site, open Safari’s Share menu on iPhone and choose **Add to Home Screen** (leave **Open as Web App** on if shown). In Chrome on Android, open the menu and choose **Add to home screen → Install**. On desktop Chrome or Edge, use the browser’s **Install** option. The installed game opens in its own window and still needs a connection.

## License and credits

Still Garden’s original project code is available under the [MIT License](LICENSE). This grant covers the software, not its bundled artwork, audio recordings, or original reflections. No license for reuse of the original reflections or project artwork (including generated illustrations and textures) is granted by the software license. Third-party artwork and recordings retain the terms listed in the [art and sound credits](dist/credits.html); the vendored Three.js code retains its [own MIT notice](dist/vendor/three/LICENSE).

If you redistribute or host the playable build, keep the software license, the Three.js notice, and the asset credits included in `dist/`.

## Rendering and tests

Three.js r180 and its [MIT license](dist/vendor/three/LICENSE) are included so play requires no CDN or build step. The rounded box add-on imports the local module. Each WebGL 2 mesh aligns with a native button. The renderer redraws on changes and during animations. Without WebGL 2 the same buttons show CSS surfaces and the same puzzle art. See [the garden material notes](docs/materials.md) for the texture sources.

Run `node --test test.mjs full.test.mjs ambience.test.mjs backup.test.mjs` using a modern Node.js release. For browser coverage, install Playwright and Chromium in your development environment, then run `node tools/check-browser.cjs`. Set `BROWSER_CHANNEL=msedge` to use Edge, `GARDEN_FULL=1` to play every board with shortened artwork fades after the real-time tests, and optionally `GARDEN_SHOTS` to a directory for screenshots. Tests use an isolated profile and a local server.

## Earlier development notes

The entries below document previous playtests in chronological order, except for the current sound summary. The 3D version above supersedes their launch instructions, layout, and cues.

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

## Recorded soundscapes and feedback

The 3D build uses six CC0 natural ambience tracks and a CC0 soft-mallet vibraphone sample for correct placements. A deep taiko strike marks completion and is distributed under CC BY 4.0. See the [current credits](dist/credits.html) for creators, original recordings, licensing, and edits. [Ambience](docs/ambience.md) and [feedback audio](docs/feedback-audio.md) describe the mix.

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

### Sparser playtest

A fresh journey (or **Menu → Begin again…**) keeps the free-order outer garden and uses four less-filled versions of its children: Quiet Pond starts with 23 digits, Night Rain 27, Evening Snow 24, and Returning Geese 25. Each still solves with naked and hidden singles and keeps its original solution, link digit, artwork, and quote. Existing saves continue using their original puzzles.

### Optional pacing walk

Open the same site with `?playtest=pace` to try three alternate child boards alongside the exact Returning Geese board from the sparser playtest. The comparison has its own save and restart; regular play, the outer board, scenes, artwork and sound remain unchanged. The authoring trial used the availability of forced moves along several singles-only solve paths to pick contrasting boards. That number is not a player difficulty rating. Keep the play screen free of counters and hints while comparing how the boards feel.

## Full journey

Use `?journey=full` for the 82-board campaign. The default playtest and the pacing walk retain separate progress. The full garden starts with 43 unlabeled jade givens and 38 ordinary blanks; every square has its own child. Players can reveal jade in any order and solve ordinary squares as soon as the clues suffice. The little green gems don't show their digits until the child has been solved and the player returns. All 82 boards have a unique solution reachable with naked and hidden singles. The child clue layouts have half-turn symmetry.

The full save stays in this browser profile. It has a dedicated storage key and a campaign version to keep the boards stable across edits. A stale tab cannot overwrite a save that changed before its write; when detected, it asks for a reload. Storage denial leaves the current in-memory game playable and shows a warning instead of claiming progress was saved. Exact simultaneous writes are not a supported synchronization mode.

Source notes: `tools/build-full-boards.mjs` reproduces the fixed board data; `tools/pair-full-scenes.py` pairs a checked art manifest with the original reflections. The separate credits page records individual rights sources with the artwork. Run `node --test test.mjs full.test.mjs` to validate boards, assets, three complete routes, and recovery.
