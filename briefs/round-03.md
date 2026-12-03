# Painter brief v2, round 3: DEPTH (atmospheric haze: far things paler and bluer)
Preview, post, check rounds/round-3.done.json has "verified": true. The LAST item must be the view item:
  {"type":"view","x":1390,"y":-10,"w":920,"h":1130}
All shapes: fillStyle solid, strokeColor transparent, roughness 0.
1. Haze over the far rooftops, BEHIND the trees, z 25: rectangle x 1400 y 650 w 900 h 70, backgroundColor #e5dbff, opacity 45.
2. Haze over the lower tower, in front of the tower but behind trees and her, z 35, covers ["tower"]:
   rectangle x 1840 y 560 w 320 h 160, backgroundColor #f3f0ff, opacity 30.
3. Softer, paler tower top (distance), z 31, covers ["tower"]: ellipse x 1935 y 140 w 130 h 330, backgroundColor #f3f0ff, opacity 22.
4. Sky deepening at the very top (helps depth), z 11: rectangle x 1400 y 0 w 900 h 60, backgroundColor #b197fc, opacity 30.
Reply: DONE round 3 (verified true|false)
