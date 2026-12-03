# Painter brief, NEW PROJECT: Night Harbour (round 1: night sky + moon + stars)
Project dir: ~/Learning/sketch-night (NOT sketch-to-build-v2). Read its README.md first (layers, part/covers, frame x 1400-2300 y 0-1050).
Run tools from that dir: tools/post.sh N file preview, then tools/post.sh N file, then check rounds/round-N.done.json has "verified": true.
tools/post.sh there already uses port 5192. The canvas is headless; there is no screen to look at; captures/view.png is the picture.
LAST item of every round: {"type":"view","x":1390,"y":-10,"w":920,"h":1070}
All shapes: fillStyle solid, strokeColor transparent, roughness 0 unless said.
1. Sky bands, z 10: rectangles x 1400 w 900: y 0 h 210 #1b1e4b; y 210 h 210 #262b66; y 420 h 200 #3b3f86.
2. Horizon glow, z 11: rectangle x 1400 y 560 w 900 h 60, #7950f2, opacity 40.
3. Moon glow, z 11: ellipse x 1515 y 65 w 180 h 180, #fff3bf, opacity 22. Moon, z 12: ellipse x 1560 y 110 w 90 h 90, #fff9db.
   Moon craters, z 13: ellipses #e9ecef: x 1580 y 130 w 16 h 14; x 1612 y 160 w 10 h 10; x 1594 y 172 w 8 h 7.
4. Append all items of ~/Learning/sketch-night/briefs/stars-r1.json unchanged (z 12).
Reply: DONE round 1 (verified true|false)
