# sketch-to-build v2: Director-Painter loop with a pre-draw gate

Port 5191 (unit `sketch-to-build-v2`). v1 stays on 5190.

## For the Painter (the only rules it needs)
- Draw ONLY with `tools/post.sh <round> <items.json>`; preview first with `tools/post.sh <round> <items.json> preview`
  (renders scene + items to `captures/preview.png` without drawing).
- Every shape needs `z` (layer). Layers in `regions.json`: sky 10, far 20, tower 30, trees 40, river 45, balustrade 50,
  ground 55, props 60, lamp 65, woman 70, front 80. Lower z = behind. Newest is NOT automatically in front.
- Shapes that belong to a protected subject say `part:"woman"` (or lamp, tower). A shape meant to cover a subject
  (haze, glow) must say `covers:["tower"]`. Otherwise the gate rejects any cover above 4% of the subject.
- Everything must be inside the frame box (x 1400-2300, y 0-1050). Out-of-frame = rejected.
- Commands: `{"type":"view",x,y,w,h}` fit the screen; `{"type":"undo-round","round":N}`; `{"type":"move","id",x,y}`.
- A round closes when the page writes `rounds/round-N.done.json`. After that, round N is refused (409): fix with a new round.

## For the Director
- `tools/wait-done.sh N` waits for the page's receipt (no fixed sleeps).
- Look at `captures/view.png` (exactly the viewport the page shows) and `captures/preview.png` before approving.
- `tools/screen-watch.sh 5` screenshots the real Brave window with the canvas, only when it is on screen (read-only, grim).
- `node --test checker.test.js` = gate tests (10, including replays of the v1 round-2 haze and round-8 river mistakes).
