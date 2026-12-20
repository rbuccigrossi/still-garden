# Scene ambience

The main garden and unassigned artwork use wind. Explicit scene IDs in `dist/ambience.mjs` select brook, leaves in rain, rain and stream, forest, or bamboo. The legacy pond/rain boards retain their scene names. The same scene sounds the same no matter when it is visited or whether a save is resumed.

The four CC0 recordings are local 64-second MP3 loops. Source excerpts start at 30 s (rain on leaves), 50 s (rain and stream), 35 s (forest), and 40 s (bamboo). Each excerpt's end and beginning are crossfaded over two seconds at the middle of the output, placing the repeat seam on contiguous source audio. Output gain is matched to the original wind at approximately −38.5 LUFS. The existing brook is attenuated at playback. The existing transition, quote ducking, placement cues, and separate volume sliders are unchanged. Source credits are available from the in-game menu.

Run `node --test test.mjs full.test.mjs ambience.test.mjs` to include scene assignment and audio routing coverage.
