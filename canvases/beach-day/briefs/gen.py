# Director's generator: writes round-NN.json for the beach-day canvas. Painter only posts them.
import json, math, random, os
random.seed(7)
D = os.path.dirname(os.path.abspath(__file__))
VIEW = {"type": "view", "x": 1390, "y": -10, "w": 920, "h": 1070}
def R(x, y, w, h, bg, z, stroke="transparent", sw=1, **k): return {"type": "rectangle", "x": x, "y": y, "width": w, "height": h, "backgroundColor": bg, "strokeColor": stroke, "strokeWidth": sw, "fillStyle": "solid", "roughness": 0, "z": z, **k}
def E(x, y, w, h, bg, z, stroke="transparent", sw=1, op=100, **k): return {"type": "ellipse", "x": x, "y": y, "width": w, "height": h, "backgroundColor": bg, "strokeColor": stroke, "strokeWidth": sw, "fillStyle": "solid", "roughness": 0, "opacity": op, "z": z, **k}
def L(pts, color, sw, z, op=100, **k):
    x0, y0 = pts[0]
    return {"type": "line", "x": x0, "y": y0, "points": [[a - x0, b - y0] for a, b in pts], "strokeColor": color, "strokeWidth": sw, "roughness": 0, "opacity": op, "z": z, **k}
def T(x, y, s, fs, color, z): return {"type": "text", "x": x, "y": y, "text": s, "fontSize": fs, "fontFamily": 1, "strokeColor": color, "z": z}
def save(n, items): json.dump(items + [VIEW], open(f"{D}/round-{n:02d}.json", "w"), indent=0)

# 1 sky: warm top-to-horizon gradient, sun with soft glow (ellipses, never rectangles)
sky = ["#4dabf7", "#74c0fc", "#a5d8ff", "#c5e6ff", "#dbefff", "#ffeedd"]
r1 = [R(1400, i * 72, 900, 74, c, 10) for i, c in enumerate(sky)]
r1 += [E(2020, 20, 240, 240, "#fff3bf", 12, op=45), E(2060, 60, 160, 160, "#ffec99", 12, op=70), E(2095, 95, 90, 90, "#ffd43b", 12)]
r1 += [E(1460, 90, 150, 40, "#ffffff", 14, op=90), E(1500, 72, 90, 40, "#ffffff", 14, op=90), E(1720, 150, 120, 30, "#ffffff", 14, op=80)]
save(1, r1)

# 2 depth: sea in bands that darken toward the horizon, far headland, small sailboat
sea = [(432, "#1c7ed6"), (470, "#228be6"), (520, "#339af0"), (575, "#4dabf7"), (620, "#66d9e8")]
r2 = [R(1400, y, 900, 660 - y, c, 25) for y, c in sea]
r2 += [L([[1400, 432], [2300, 432]], "#1864ab", 2, 25)]
r2 += [E(1400, 404, 330, 60, "#8ca3b5", 20), E(1560, 414, 220, 40, "#9fb3c3", 20)]
r2 += [L([[2090, 392], [2090, 440]], "#495057", 2, 22), {"type": "line", "x": 2092, "y": 394, "points": [[0, 0], [30, 40], [0, 40], [0, 0]], "strokeColor": "#ffffff", "backgroundColor": "#ffffff", "fillStyle": "solid", "strokeWidth": 1, "roughness": 0, "z": 22},
       R(2070, 440, 50, 8, "#495057", 22)]
save(2, r2)

# 3 sand + shoreline: wet band, three foam curves (generated), sand dots
r3 = [R(1400, 650, 900, 400, "#f3d9a4", 30), R(1400, 640, 900, 40, "#d9b77a", 30), R(1400, 900, 900, 150, "#f7e1b5", 30)]
for k, (y, a) in enumerate([(640, 7), (652, 5), (664, 4)]):
    pts = [[1400 + i * 30, y + a * math.sin(i * 0.7 + k)] for i in range(31)]
    r3.append(L(pts, "#ffffff", 4 - k, 32, op=90 - 20 * k))
for _ in range(60):
    x, y = random.uniform(1410, 2290), random.uniform(700, 1040)
    r3.append(E(round(x), round(y), 3, 3, "#c9a46a", 31))
save(3, r3)

# 4 towels + umbrella (striped towels sit at z 40, behind the women)
def towel(x, y, w, h, a, b):
    out = [R(x, y, w, h, a, 40)]
    out += [R(x + i * w // 6, y, w // 12, h, b, 40) for i in range(6)]
    return out
r4 = towel(1430, 760, 330, 34, "#e03131", "#ffffff") + towel(1720, 872, 330, 34, "#7048e8", "#ffd43b") + towel(1960, 728, 330, 34, "#0ca678", "#ffffff")
r4 += [E(1880, 705, 220, 30, "#d9b77a", 42, op=70)]                         # umbrella shadow on sand
r4 += [L([[1985, 540], [1985, 720]], "#868e96", 5, 70)]                    # pole (left of woman C)
for i, c in enumerate(["#ff6b6b", "#ffffff", "#ff6b6b", "#ffffff", "#ff6b6b"]):
    r4.append({"type": "line", "x": 1985, "y": 540, "points": [[0, 0], [-110 + i * 44, 50], [-66 + i * 44, 50], [0, 0]], "strokeColor": c, "backgroundColor": c, "fillStyle": "solid", "strokeWidth": 1, "roughness": 0, "z": 70})
save(4, r4)

# 5-7 the three women, lying on their backs, head left. One function, three distinct people.
def woman(x0, yb, part, z, skin, hair, style, suit, extra=()):
    p = dict(part=part)
    out = []
    if style == "long-wavy":     # long dark waves spread on the towel
        out += [E(x0 - 18, yb - 42, 54, 42, hair, z, **p), E(x0 - 52, yb - 22, 66, 20, hair, z, **p), E(x0 - 44, yb - 12, 50, 12, hair, z, **p)]
    elif style == "natural":     # full natural curls
        out += [E(x0 - 16, yb - 52, 62, 54, hair, z, **p)] + [E(x0 - 18 + i * 13, yb - 54 + (i % 2) * 4, 18, 18, hair, z, **p) for i in range(5)]
    else:                        # blonde top knot
        out += [E(x0 - 10, yb - 42, 50, 40, hair, z, **p), E(x0 - 26, yb - 34, 24, 22, hair, z, **p)]
    out += [E(x0, yb - 38, 40, 36, skin, z, **p)]                                  # head
    out += [R(x0 + 34, yb - 28, 12, 14, skin, z, **p)]                             # neck
    out += [E(x0 + 40, yb - 36, 92, 30, skin, z, **p)]                             # torso
    out += [E(x0 + 116, yb - 34, 52, 30, skin, z, **p)]                            # hips
    out += [L([[x0 + 160, yb - 20], [x0 + 262, yb - 14]], skin, 16, z, **p)]       # straight leg
    out += [L([[x0 + 160, yb - 24], [x0 + 214, yb - 54], [x0 + 260, yb - 20]], skin, 15, z, **p)]  # bent leg
    out += [L([[x0 + 64, yb - 22], [x0 + 104, yb - 8], [x0 + 140, yb - 12]], skin, 10, z, **p)]   # arm resting
    out += [E(x0 + 56, yb - 44, 22, 14, suit, z, **p), E(x0 + 78, yb - 44, 22, 14, suit, z, **p)]  # bikini top
    out += [L([[x0 + 60, yb - 38], [x0 + 96, yb - 38]], suit, 2, z, **p)]
    out += [{"type": "line", "x": x0 + 124, "y": yb - 32, "points": [[0, 0], [36, 0], [26, 18], [10, 18], [0, 0]], "strokeColor": suit, "backgroundColor": suit, "fillStyle": "solid", "strokeWidth": 1, "roughness": 0, "z": z, **p}]  # bikini bottom
    out += [E(x0 + 12, yb - 26, 6, 3, "#5c3a21", z, **p), L([[x0 + 20, yb - 12], [x0 + 28, yb - 11]], "#c2255c", 2, z, **p)]  # closed eye, smile
    return out + [dict(e, **p) for e in extra]

A = woman(1480, 772, "woman-a", 60, "#e0ac85", "#2b1a12", "long-wavy", "#c92a2a",
          extra=[R(1484, 752, 24, 7, "#212529", 60), E(1520, 726, 6, 4, "#f59f00", 60)])        # sunglasses, gold earring
save(5, A)
B = woman(1770, 884, "woman-b", 62, "#6b3e26", "#1a1110", "natural", "#fab005",
          extra=[L([[1772, 846], [1790, 830], [1810, 846]], "#e64980", 4, 62)])                 # pink headband
save(6, B)
C = woman(2010, 740, "woman-c", 64, "#f6d1b8", "#e9c46a", "knot", "#1098ad",
          extra=[R(2120, 706, 28, 20, "#5f3dc4", 64)])                                           # paperback on her belly
save(7, C)

# 8 story props (z 50: behind the women, cannot cover them)
r8 = [E(1600, 940, 60, 60, "#ffffff", 50, stroke="#212529", sw=2)] + [{"type": "line", "x": 1630, "y": 940, "points": [[0, 0], [-24, 30], [0, 60], [8, 30], [0, 0]], "strokeColor": c, "backgroundColor": c, "fillStyle": "solid", "strokeWidth": 1, "roughness": 0, "z": 50} for c in ["#fa5252"]]
r8 += [R(2150, 900, 90, 56, "#1971c2", 50, stroke="#0b3d6e", sw=2), R(2150, 896, 90, 12, "#e7f5ff", 50)]       # cooler
r8 += [R(1460, 820, 14, 30, "#ff922b", 50), L([[1470, 820], [1478, 804]], "#ffffff", 2, 50)]                   # drink + straw
r8 += [E(1530, 985, 40, 16, "#d6336c", 50), E(1576, 990, 40, 16, "#d6336c", 50)]                                # flip-flops
r8 += [R(1980, 960, 70, 40, "#e6b871", 50), R(1995, 930, 40, 30, "#e6b871", 50), R(2008, 910, 14, 20, "#e6b871", 50), L([[2015, 910], [2015, 885]], "#495057", 2, 50), {"type": "line", "x": 2015, "y": 885, "points": [[0, 0], [18, 5], [0, 10]], "strokeColor": "#f03e3e", "backgroundColor": "#f03e3e", "fillStyle": "solid", "strokeWidth": 1, "roughness": 0, "z": 50}]  # sandcastle
r8 += [E(1700, 1010, 14, 10, "#ffc9c9", 50), E(1880, 1000, 12, 9, "#fff0f6", 50), E(2260, 1015, 14, 10, "#ffd8a8", 50)]                  # shells
save(8, r8)

# 9 movement: gulls, sparkles on the sea, footprints leading in from the water
r9 = []
for gx, gy, s in [(1560, 200, 1), (1610, 230, .8), (1820, 120, .7), (1900, 260, 1.1)]:
    r9.append(L([[gx, gy], [gx + 12 * s, gy - 8 * s], [gx + 24 * s, gy], [gx + 36 * s, gy - 8 * s], [gx + 48 * s, gy]], "#343a40", 2, 15))
for _ in range(24):
    x, y = random.uniform(1420, 2280), random.uniform(440, 620)
    r9.append(L([[round(x), round(y)], [round(x) + 14, round(y)]], "#ffffff", 2, 28, op=80))
for i in range(7):
    x, y = 1700 + i * 18 + (i % 2) * 8, 690 + i * 22
    r9.append(E(x, y, 10, 6, "#d9b77a", 31))
save(9, r9)

# 10 polish: soft shadows under each towel edge, warm light wash on sand, signature
r10 = [E(1430, 790, 330, 16, "#c9a46a", 42, op=60), E(1720, 902, 330, 16, "#c9a46a", 42, op=60), E(1960, 758, 330, 16, "#c9a46a", 42, op=60)]
r10 += [E(1700, 640, 600, 260, "#fff3bf", 33, op=25)]
r10 += [T(2040, 1015, "Beach Day - P&D 2026", 16, "#7f5539", 90)]   # 20 chars x 16 x 0.55 = 176 -> ends x 2216
save(10, r10)
print("ok", sorted(f for f in os.listdir(D) if f.endswith(".json")))
