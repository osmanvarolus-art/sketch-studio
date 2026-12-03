# Director's journal, run 2 (v2 canvas, :5191)
Started 10:46. Owner's tab confirmed visible by screen-watch (workspace 7).
## Round 0 (base) 10:46
- Saw: base scene drawn (169 shapes, gate PASS after fixing 4 spills offline); owner's real screen shows it centred. Title text looks cut ('Paris at golden h') to check.
- Asked: n/a (setup).
- Changed: canvas ready.

## Round 1 (light + shadows) 10:47 -> REPAIR NEEDED (gate hole, not a Painter mistake)
- Saw (owner's real screen): none of the 6 round-1 shapes visible. scene.json: all 6 lines at x 0, y 0, width 100 (Excalidraw default).
- Cause: the Painter used x 0 + absolute points (valid input); the page passed them on, Excalidraw needs the first point at [0,0] and silently dropped them. The gate measured the intended shape, so it passed; the receipt only counted shapes. Two holes: no normalisation, no drawn-vs-asked check.
- Fix (commit 88e4a5b, src edit during the loop, logged): page shifts absolute points into x/y; gate rejects non-numeric coords / missing points (3 new tests, 13/13); receipt now compares every drawn box with the asked box and writes "verified".
## Round 2 (redo of round 1) 10:50 -> verified true, drift []
- Saw: rim lights on her right side and the lamp now visible on the owner's screen. But the owner's screen is zoomed into her, and view.png is off-centre: my src fix reloaded the page and the sticky frame was lost; the round-1/2 briefs carried no view item.
- Asked: redo layer 1 with undo-round 1 first (light from the right, long shadows left). Receipt check now proves every drawn box matches the asked box.
- Changed: layer 1 really on the canvas. Rule added: every brief ends with the view item.
## Round 3 (haze / depth) 10:51 -> verified true
- Saw (owner screen): framing restored, painting centred at 80%. Haze makes the tower recede and stays BEHIND her and the trees (layers worked). Flaw: the lower-tower haze rectangle shows a hard box edge.
- Asked: far = paler/bluer. Lesson for briefs: washes as ellipses, not rectangles.
- Changed: depth added with zero damage to the foreground (run 1 needed a repair round here).
## Round 4 (focal point) 10:52 -> verified true
- Saw (owner screen): golden halo behind her and warm back-light behind the tower; both subjects stay crisp because the glows are layered behind them (run 1 washed the hat and needed a re-ink). Round-3 haze box edge softened but still faintly visible.
- Asked: focal point by back-lighting the two subjects, not by painting over them.
- Changed: the eye now goes woman -> tower.
## Round 5 (warm vs cool) 10:53 -> verified true
- Saw (owner screen): navy hat + red band + gold rim crisp; cool blue shade on her left side gives volume; balustrade shade soft (ellipse, no hard edge). Tower leg tints faint under the haze (right for distance).
- Asked: colour temperature contrast; all her parts tagged part "woman", tower tints declared covers.
- Changed: figure has volume; no damage, no rejection.
## Round 6 (rhythm) 10:54 -> verified true, 27 shapes
- Saw (owner screen): two smaller lamps on the right repeat the big lamp; glints and gold rail lead the eye to the tower. Lamps sit in front of the balustrade, behind nothing important.
- Asked: repetition with diminishing size; glints handed over as a ready file (no miscounting).
- Changed: composition balanced left-right.
## Round 7 (story detail) 10:55 -> verified true, 21 shapes
- Saw (owner screen): café table with coffee + croissant, empty red chair, pigeon on the rail (placed clear of the future boat), rose at her feet. Flaw: the rose sits on the title text (my v2 choice to put the title inside the frame).
- Asked: props that invite a story. Fix next round with move commands by id (no undo, no repair round).
- Changed: narrative added.
## Round 8 (movement) 10:57 -> verified true, 18 shapes + 4 moves
- Saw (view.png; the owner's tab was off screen at 10:57): scarf streams right, hair lifts, V of birds points at the tower, leaves drift; rose moved clear of the title, the full title "Paris at golden hour" is readable (the cut-off was a zoom artefact).
- Asked: one wind direction (left to right) carried by every element. Move by id fixed a flaw without a repair round.
- Changed: the still scene now has a breeze. Note: my first check raced the receipt by ~1 s; check the pane before concluding.
## Round 9 (Seine + reflection) 10:59 -> verified true, 14 shapes
- Saw (view.png; owner tab off screen): river strip sits in front of the far trees and behind her, the lamp and the balustrade; faint upside-down tower, sun streak, ripples, boat on the right clear of the pigeon. No re-ink needed (run 1 needed a whole repair round here).
- Asked: water as a layer (z 45) between trees 40 and balustrade 50; the gate passed it without covers because it overlaps the tower region by under 4%.
- Changed: the scene gains a horizontal calm band that balances the vertical tower.
## Round 10 (lights on) 11:00 -> verified true, 38 shapes
- Saw (view.png; owner tab off screen): tower sparkles trace both legs, three lamp glows sit behind crisp lanterns, stars and a darker top sky turn golden hour into early dusk, lit boat windows. Nothing covered her.
- Asked: light sources glow behind their objects (glow z below the lantern z); 20 sparkles + 10 stars handed over as a ready file.
- Changed: the scene now has a time arc, golden hour to first lights.
## Round 11 (polish + signature) 11:01 -> gate REJECTED first post, then verified true, 9 shapes
- Gate rejection (the one real catch of run 2): my signature at x 2170, fontSize 14 would end at x 2347, past the frame edge 2300. Nothing drawn. The Painter offered A/B/C instead of guessing; Director chose A (x 2110). Posted, verified, drift [].
- Saw: gold inner border, signature inside the frame, hat/shoulder highlights, warm glint on the water.
- Changed: finished. Before captures/capture-001.png, after captures/paris-v2-final-crop.png, side by side captures/before-after-run2.png.

## Run 2 result (10:46-11:02, rounds 0-11)
- Repair rounds: 1 (round 2 redid round 1; cause = gate hole: absolute line points lost, receipt did not compare drawn vs asked; fixed in commit 88e4a5b). Target 0: missed by 1.
- Gate rejections caught: 1 seen (round 11 signature out of frame), 0 escapes.
- Final scene: 0 shapes out of frame, 0 shapes covering her. scene.json at first showed 7 lines "out of frame"; false alarm: the summary uses Excalidraw's stale width field (100) for lines, the receipts' real bounds are all inside (max x 2296). Follow-up: scene summary must use getCommonBounds.
- Run 1 for comparison: 2 re-ink repair rounds (3, 9), 4 spills patched with white strips, two boats, torn sky, 0 gate (none existed).
