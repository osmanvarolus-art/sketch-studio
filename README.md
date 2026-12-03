# Sketch Studio

Two agents paint one picture round by round on an Excalidraw canvas, in the background. A Director (strong model)
designs and judges; a Painter (cheap model) draws through an API with a deterministic pre-draw gate. The owner keeps one
page open, the gallery, and hears a short voice ping after every round.

- One port (default 5191), many named canvases: `canvases/<name>/` holds `regions.json`, `scene-data.json`, `captures/`,
  `rounds/` (receipts), `briefs/`, `journal.md`.
- Gallery: `http://127.0.0.1:5191/gallery.html` (all pictures, round slider, Compare; updates itself).
- Live view of one canvas: `http://127.0.0.1:5191/?canvas=<name>` (view-only). Only `?painter=1` pages draw.

## Install

As a Claude Code plugin (skill `/sketch-studio`):

    /plugin install sketch-studio --marketplace osmanvarolus-art/sketch-studio

The app itself (Node 20+, any Chromium-family browser):

    git clone https://github.com/osmanvarolus-art/sketch-studio && cd sketch-studio && npm ci
    tools/studio.sh up && tools/studio.sh gallery

## Commands

    tools/studio.sh up | new <canvas> [regions.json] | paint <canvas> | stop <canvas> | list | gallery
    CANVAS=<canvas> tools/post.sh <round> <items.json> [preview]   # Painter's only way to draw
    CANVAS=<canvas> tools/wait-done.sh <round> [timeout]          # wait for the page's receipt
    node --test checker.test.js                                   # gate tests

## The gate (checker.js)

Every shape needs numeric coordinates and a `z` layer and must sit inside the frame. A shape that would cover more than
`maxCover` of a protected subject is rejected unless it is that subject's `part` or declares `covers:[...]`.
Rejected = HTTP 422, nothing drawn. A round closes with its receipt; re-posting it = 409. The receipt compares every
drawn shape with the asked one (`verified`, `drift`).

## Owner ping

`tools/on-round.sh <canvas> <round> <verified> <count>` runs after each receipt: `notify-send` + voice
(`claude-speak say`, `spd-say` or macOS `say`). Quiet the voice: `touch ~/.config/sketch-studio/quiet`.
No pings: run the server with `STUDIO_NOTIFY=0`.

## Director rules

See `skills/sketch-studio/SKILL.md`: layers designed up front, briefs with exact coordinates, generated sets as files,
washes as ellipses, last item a `view` of the frame, never erase, one painter page per canvas.
