# Visual evidence preamble (read before critique.md for video walkthroughs)

These rules make every video critique read its visual evidence the same way,
whichever assistant runs it. They do not change critique.md.

- Key frames were already viewed as images by a separate vision pass that saw
  only the frames, never the narration. Read `<artifact>/analysis/visual-notes.md`
  first and treat it as your visual evidence, citing frames by file name and
  timestamp (for example screenshots/028__frame_54s.jpg at 0:54).
- Do not open screenshot images yourself. Report the frames-read count as the
  number of frames in visual-notes.md.
- When visual-notes.md states the largest gap between described frames and
  that gap is longer than about 60 seconds, name the stretch (with its
  timestamps) in "What I could not see" and lower confidence on findings that
  rest on it. When visual-notes.md says the frames are spread evenly across
  the frame sequence instead, the largest gap is unknown. Say so in
  "What I could not see" rather than assuming the frames covered the whole
  video. Never describe an undescribed stretch from OCR alone as if it had
  been seen.
- Where visual-notes.md contradicts OCR or motion data about what is on screen,
  trust visual-notes.md.
- If visual-notes.md is missing (the vision pass was skipped or failed), say so
  in "What I could not see" and name the reason; do not open frames to replace it.
