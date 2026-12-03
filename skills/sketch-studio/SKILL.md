---
name: sketch-studio
argument-hint: "[picture idea] | gallery | list | stop <canvas>"
description: Paint a picture with two agents on a live Excalidraw canvas (Director plans and judges, Painter draws through a checked API), in the background, and let the owner watch every picture in one gallery page with a voice ping after each round. Use for "/sketch-studio <idea>", "draw something", "paint a scene", "director painter loop", "show me the gallery", or when the owner wants to watch agents build a picture round by round.
---

# Sketch Studio

One server, one port (default 5191), many named canvases. Pictures are drawn by a headless browser (no window, never
the owner's focus). The owner keeps ONE page open: `http://127.0.0.1:5191/gallery.html` (all pictures, round slider,
Compare). After every round the server pings the owner: desktop notification + one spoken sentence.

App repo: the directory that contains this skill's `../../tools/studio.sh` (on the first machine
`~/Learning/sketch-to-build-v2`). Call it `$STUDIO` below.

## Arguments
- empty or an idea: paint a new picture (steps 1-5).
- `gallery`: print the gallery address. `list`: `$STUDIO/tools/studio.sh list`. `stop <canvas>`: stop its painter.

## 1. Start (idempotent)
```
$STUDIO/tools/studio.sh up            # server on 5191 (systemd user unit if present, else nohup)
$STUDIO/tools/studio.sh gallery       # tell the owner this address once; he keeps it open
```
First install on a new machine: `git clone https://github.com/osmanvarolus-art/sketch-studio && cd sketch-studio && npm ci` (Node 20+, any Chromium-family browser).

## 2. New canvas
Pick a short name (`a-z 0-9 -`). Write `regions.json` first: `frame` (the painting box, default `[1400,0,900,1050]`),
`maxCover` 0.04, `regions` = protected subjects `{name, box:[x,y,w,h], z}`, `layers` = names -> z.
```
$STUDIO/tools/studio.sh new <canvas> /path/regions.json
$STUDIO/tools/studio.sh paint <canvas>   # headless painter browser; prints "painter online"
```

## 3. Design the layers (Director's job, before any brief)
10 rounds, one art principle each, building on the same picture (append only): e.g. 1 sky/light, 2 depth, 3 main
form, 4 hero subject, 5 light source/glow, 6 second subject, 7 rhythm, 8 story/witness, 9 reflections/lights,
10 polish + signature. Decide the coordinates of every subject up front and put them in `regions.json`.

## 4. The loop (one round per tick)
Brief file `$STUDIO/canvases/<canvas>/briefs/round-NN.md`, contents:
- every shape with `z`; shapes of a protected subject carry `part:"<name>"`; a wash meant to cover one says `covers:["<name>"]`
- exact coordinates; generated sets (stars, waves, stripes) as a ready JSON file next to the brief, never hand counts
- washes and glows as ellipses, never rectangles (rectangle edges show; learned twice)
- text width: about 0.53 x fontSize per character; check it ends inside the frame
- last item: `{"type":"view","x":<frame x-10>,"y":<frame y-10>,"w":<frame w+20>,"h":<frame h+20>}`
- Painter steps: `CANVAS=<canvas> tools/post.sh N file preview`, then without `preview`, then read
  `canvases/<canvas>/rounds/round-N.done.json` and report `verified`.

Who paints (pick what the machine has):
- a herdr pane running a cheap model: `herdr pane send-text <pane> "Round N: read <brief> and execute it exactly."`,
  then a separate `herdr pane send-keys <pane> Enter`;
- otherwise an Agent subagent with `model: haiku` and the brief as its prompt (works on any machine with Claude Code);
- otherwise `claude -p --model haiku "<brief text>" < /dev/null`.

Pace with `/loop 1m` (or CronCreate) and this tick: highest done round N -> if brief N+1 is out and not done, read the
Painter for REJECTED/questions and answer; else look at `canvases/<canvas>/captures/frame.png`, append saw / asked +
principle / changed to `canvases/<canvas>/journal.md`, write and send brief N+1.

A gate rejection (HTTP 422) means nothing was drawn: fix the brief, never weaken `regions.json` to pass. A closed round
(409) is never re-posted: fix in a new round (`move` by id, or `undo-round`).

## 5. Finish
After the last round: delete the loop job, `tools/studio.sh stop <canvas>`, then report:
- before/after (`captures/round-00.png`, `captures/frame.png`; the gallery's Compare shows both)
- gate rejections, repair rounds (target 0)
- shapes out of frame or covering a protected subject in `captures/scene.json` (target 0; `covers`-declared ones are not faults)
- seconds per round (receipt `at` times)

## Owner ping
`tools/on-round.sh` runs on every receipt: `notify-send` + voice (`claude-speak say`, else `spd-say`, else macOS `say`).
Silence the voice: `touch ~/.config/sketch-studio/quiet`. All pings off: server env `STUDIO_NOTIFY=0`.
Never open or raise a window for the owner after a round: the gallery updates itself (server-sent events) and the ping
tells him to look. Opening windows would take his focus.

## Rules
- The Director never draws; it designs, judges from the picture files and writes briefs.
- Never erase a canvas; never open a second `?painter=1` page for the same canvas (only one drawer per canvas).
- Plain `http://127.0.0.1:5191/?canvas=<name>` (no `painter=1`) is a safe live view-only page.
