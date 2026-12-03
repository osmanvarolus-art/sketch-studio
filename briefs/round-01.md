# Painter brief v2, round 1 (from the Art Director, pane wZ:p1)

You are the PAINTER again, now on the v2 canvas (port 5191). Execute only, no questions, no teaching.
Read ~/Learning/sketch-to-build-v2/README.md once: it has the only rules you need. Summary:
- Draw ONLY with: cd ~/Learning/sketch-to-build-v2 && tools/post.sh <round> <file.json>
- ALWAYS preview first: tools/post.sh <round> <file.json> preview  (nothing is drawn). Then post for real.
- Every shape needs "z". Layers: sky 10, far 20, tower 30, trees 40, river 45, balustrade 50, ground 55, props 60,
  lamp 65, woman 70, front 80. Lower z = behind. Shapes that are part of her: "part":"woman" (same for lamp, tower).
  A shape meant to cover a subject must say "covers":["tower"] etc.
- If post.sh prints REJECTED, read the errors, fix your file, post again with the SAME round number. Never bypass it.
- When the page has drawn your round it writes rounds/round-N.done.json. Reply exactly: DONE round N
- Keep inside x 1400..2300, y 0..1050.

## Round 1 layer: LIGHT AND LONG SHADOWS (sun low at the right, centre 2170,600; shadows fall LEFT)
1. Her long shadow on the ground, z 56: polygon (line, closed, fillStyle solid) (1600,1000)(1655,1000)(1470,1046)(1405,1046),
   backgroundColor #212529, strokeColor transparent, opacity 35, roughness 0.
2. Lamp shadow, z 56: polygon (1462,1010)(1478,1010)(1405,1030)(1405,1022), same style, opacity 25.
3. Warm rim light on her right side, z 72, part "woman": lines stroke #ffd43b strokeWidth 2 opacity 85:
   (1672,608)(1688,660)(1694,712); (1655,795)(1653,975).
4. Rim light on the lamp post, z 66, part "lamp": line (1478,645)(1478,1000), stroke #ffd43b, strokeWidth 2, opacity 80.
5. Warm light path on the ground from the sun, z 56: polygon (2296,880)(2296,1046)(1720,1046)(1680,1000),
   backgroundColor #ffd43b, strokeColor transparent, opacity 18, roughness 0.
Preview, then post. Reply: DONE round 1
