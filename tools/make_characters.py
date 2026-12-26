#!/usr/bin/env python3
"""Draws the playable characters and writes their sprite sheets.

Run from anywhere:  python3 tools/make_characters.py   (needs Pillow)
Every frame faces right; flip it in the game to face left.
"""
import json
from pathlib import Path
from PIL import Image

W, H = 32, 48
GROUND = 46          # row of the soles' outline is GROUND + 1
FRAMES = ["idle0", "idle1", "walk0", "walk1", "walk2", "walk3", "punch", "jump"]
OUT = Path(__file__).resolve().parent.parent / "assets" / "characters"

def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

def shade(c, f=0.72):
    return tuple(int(v * f) for v in c[:3]) + (255,)

INK = rgb("231a24")
SKIN, SKIN_D, BLUSH = rgb("f2bc94"), rgb("cf8f70"), rgb("e8917f")
EYE, WHITE = rgb("2a1c1c"), rgb("fbf8f2")

# Heads: h hair, H hair highlight, d hair shadow, s skin, S skin shadow,
# e eye, c cheek, m mouth, b beard, B beard shadow
HEADS = {
    "jasper": [
        "....ssssss....",
        "..sslllsssss..",
        ".sllsssssssss.",
        ".slssssssssss.",
        "ssssssssssssss",
        "Ssssswessswess",
        "SsSsseessseess",
        "SSsccssssssccs",
        ".Sssssssmssss.",
        "..SSssssssSS..",
        "....SSSSSS....",
    ],
    "milo": [
        "....HHHHHH....",
        "..HHhhhhhhHH..",
        ".hhhhhhhhhhhh.",
        "dhhhhhhhhhhhhh",
        "dhhhhhhhhhhhhh",
        "dhhhhshhsshshh",
        "dhhSsssssssshd",
        "dhSSssessssehd",
        "dhSSssessSsehd",
        "ddhSsccsssccs.",
        ".dhsssssmmsss.",
        "..d.SsssssSS..",
        ".....SSSSSS...",
    ],
    "david": [
        "....HHHHHH....",
        "..HHhhhhhhHH..",
        ".hhhhhhhhhhhh.",
        ".dhhhhhhhhhhhh",
        ".dhhhssssssshh",
        ".dhhSsessssesh",
        ".dhSSsessSsesh",
        ".dhsbssssSsssb",
        "..dbbbbbbbbbbb",
        "...bbbbmmmbbb.",
        "....BbbbbbbbB.",
        ".....BBBBBB...",
    ],
    "natalia": [
        ".....HHHHHH.....",
        "...HHhhhhhhHH...",
        "..hhhhhhhhhhhh..",
        ".hhhhhhhhhhhhhh.",
        ".hhhhhhhhhhhhhh.",
        "dhhhhhhhhhhhhhh.",
        "dhhhhsssssssshh.",
        "dhhhSsesssseshh.",
        "dhhhScesssSechh.",
        "dhhhSsmssssmsdh.",
        "dhhhhssmmmmshdh.",
        "dhhhhd.SsssS.dh.",
        "dhhhhd..SS...dh.",
        "dhhhhd.......dd.",
        "dhhhhd..........",
        ".dhhhd..........",
        "..ddd...........",
    ],
}

# hair = (base, highlight, shadow). Lengths are in pixels.
CHARS = {
    "jasper": dict(
        hair=("7a4a2b", "9c6639", "55321f"), top="9fd3f2", pants="9fd3f2",
        shoe=None, head_y=25, head_x=9, torso=(35, 41, 11, 20), hip=40,
        leg_w=3, arm_w=3, arm_len=6, stride=3, sleeve="long", trim="ffffff"),
    "milo": dict(
        hair=("6b3f24", "8d5833", "48291a"), top="3f9a4e", pants="4a4c55",
        shoe="2f7fd0", head_y=12, head_x=9, torso=(25, 34, 12, 20), hip=34,
        leg_w=3, arm_w=3, arm_len=9, stride=4, sleeve="short", shoe_style="clog"),
    "david": dict(
        hair=("5f3a24", "80522f", "3f2618"), top="263f78", pants="86d6c4",
        shoe="7a4c2a", head_y=2, head_x=9, torso=(14, 28, 11, 21), hip=28,
        leg_w=4, arm_w=3, arm_len=14, stride=6, sleeve="short", shoe_style="boot"),
    "natalia": dict(
        hair=("2e1d1c", "4d3130", "1c1114"), top="7e48a8", pants="2b2a33",
        shoe="f4f2ee", head_y=4, head_x=8, torso=(16, 29, 12, 20), hip=29,
        leg_w=3, arm_w=2, arm_len=13, stride=5, sleeve="long", shoe_style="sneaker",
        shape=[(14, 18), (12, 20), (12, 20), (12, 20), (12, 20), (13, 19), (13, 19),
               (14, 18), (14, 18), (13, 19), (13, 19),     # shirt down to the waist
               (12, 20), (12, 20), (12, 20), (13, 19)]),   # hips, in leggings
}

class Layer(dict):
    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self[x, y] = c

    def limb(self, x0, y0, x1, y1, w, c):
        n = max(abs(x1 - x0), abs(y1 - y0), 1)
        for i in range(n + 1):
            x = round(x0 + (x1 - x0) * i / n)
            y = round(y0 + (y1 - y0) * i / n)
            for dx in range(w):
                self[x - w // 2 + dx, y] = c

def stamp(img, layer, outline=True):
    """Paint a layer, ringed with a dark line so overlapping parts stay readable."""
    if outline:
        for (x, y) in layer:
            for p in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if p not in layer and 0 <= p[0] < W and 0 <= p[1] < H:
                    under = img.getpixel(p)
                    # softer line where one part crosses another
                    img.putpixel(p, shade(under, 0.62) if under[3] and under != INK else INK)
    for (x, y), c in layer.items():
        if 0 <= x < W and 0 <= y < H:
            img.putpixel((x, y), c)

def leg(c, hip_x, foot_x, lift, far):
    layer = Layer()
    f = 0.8 if far else 1.0
    pants = shade(rgb(c["pants"]), f)
    foot_y = GROUND - lift
    hip = c["hip"]
    knee_x = round((hip_x + foot_x) / 2) + (1 if lift else 0)
    knee_y = (hip + foot_y) // 2
    layer.limb(hip_x, hip, knee_x, knee_y, c["leg_w"], pants)
    layer.limb(knee_x, knee_y, foot_x, foot_y - 1, c["leg_w"], pants)
    left = foot_x - c["leg_w"] // 2
    right = left + c["leg_w"] - 1
    if c["shoe"] is None:                       # bare feet
        skin = shade(SKIN, f)
        layer.rect(left, foot_y - 1, right + 1, foot_y, skin)
        return layer
    shoe = shade(rgb(c["shoe"]), f)
    style = c["shoe_style"]
    if style == "boot":
        layer.rect(left, foot_y - 4, right, foot_y, shoe)
        layer.rect(right + 1, foot_y - 1, right + 2, foot_y, shoe)
        layer.rect(left, foot_y, right + 2, foot_y, shade(shoe, 0.6))
    elif style == "clog":
        layer.rect(left, foot_y - 2, right + 2, foot_y, shoe)
        layer[right, foot_y - 2] = shade(shoe, 0.55)      # vent holes
        layer[right + 1, foot_y - 1] = shade(shoe, 0.55)
        layer[left, foot_y - 2] = shade(shoe, 0.75)       # heel strap
    else:                                        # low-top tennis shoe
        layer.rect(left, foot_y - 2, right + 1, foot_y, shoe)
        layer.rect(right + 2, foot_y - 1, right + 2, foot_y, shoe)
        layer.rect(left, foot_y, right + 2, foot_y, shade(shoe, 0.75))
    return layer

def punch_arm(c, sx, sy):
    """Near arm thrust straight forward, for casting magic."""
    layer = Layer()
    reach = min(W - 4, sx + c["arm_len"] + 4)
    for x in range(sx, reach + 1):
        long = c["sleeve"] == "long" or x <= sx + (reach - sx) // 2
        for y in range(sy, sy + c["arm_w"]):
            layer[x, y] = rgb(c["top"]) if long else SKIN
    layer.rect(reach + 1, sy, reach + 2, sy + c["arm_w"] - 1, SKIN)
    return layer

def arm(c, sx, sy, swing, far):
    layer = Layer()
    f = 0.8 if far else 1.0
    top, skin = shade(rgb(c["top"]), f), shade(SKIN, f)
    hx, hy = sx + swing, sy + c["arm_len"] - (1 if swing else 0)
    layer.limb(sx, sy, hx, hy, c["arm_w"], top)
    if c["sleeve"] == "short":
        cut = sy + c["arm_len"] // 2
        for (x, y) in list(layer):
            if y > cut:
                layer[x, y] = skin
    layer.rect(hx - 1, hy + 1, hx, hy + 2, skin)
    return layer

def torso(c, dy):
    layer = Layer()
    y0, y1, x0, x1 = c["torso"]
    top = rgb(c["top"])
    layer.rect(x0 + 1, y0 + dy, x1 - 1, y0 + dy, top)
    layer.rect(x0, y0 + 1 + dy, x1, y1, top)
    layer.rect(x0, y0 + 1 + dy, x0 + 1, y1, shade(top))
    if "trim" in c:                              # pajama buttons and waistband
        for y in range(y0 + 2 + dy, y1 - 1, 2):
            layer[x1 - 2, y] = rgb(c["trim"])
        layer.rect(x0, y1, x1, y1, shade(top, 0.85))
    else:
        layer.rect(x0 + 2, y1, x1, y1, shade(rgb(c["pants"]), 0.85))
    return layer

def shaped_torso(c, dy):
    layer = Layer()
    top, pants = rgb(c["top"]), rgb(c["pants"])
    y0 = c["torso"][0]
    for j, (x0, x1) in enumerate(c["shape"]):
        color = top if j < 11 else pants
        y = y0 + j + (dy if j < 11 else 0)          # hips stay put when bobbing
        layer.rect(x0, y, x1, y, color)
        layer[x0, y] = shade(color)
    return layer

def head(name, c, dy):
    base, hi, dark = (rgb(v) for v in c["hair"])
    colors = {"h": base, "H": hi, "d": dark, "s": SKIN, "S": SKIN_D,
              "e": EYE, "w": WHITE, "l": rgb("fcd3b0"), "c": BLUSH, "m": rgb("9a4a48"),
              "b": rgb("6e452c"), "B": rgb("4e2f1e")}
    layer = Layer()
    for j, row in enumerate(HEADS[name]):
        for i, ch in enumerate(row):
            if ch != ".":
                layer[c["head_x"] + i, c["head_y"] + j + dy] = colors[ch]
    return layer

def frame(name, pose):
    c = CHARS[name]
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    _, _, x0, x1 = c["torso"]
    mid = (x0 + x1) // 2
    s, up = c["stride"], max(1, c["stride"] // 3)
    # (near foot offset, near lift, far foot offset, far lift, arm swing, bob)
    half = s // 2
    poses = {
        "idle0": (0, 0, 0, 0, 0, 0),
        "idle1": (0, 0, 0, 0, 0, 1),
        "walk0": (half + 3, 0, -half - 3, 0, -half, 1),
        "walk1": (1, 0, -1, up + 1, 0, 0),
        "walk2": (-half + 1, 0, half - 1, 0, half, 1),
        "walk3": (1, up + 1, -1, 0, 0, 0),
    }
    poses["punch"] = (half + 1, 0, -half, 0, 0, 0)
    poses["jump"] = (half, up + 2, -half, up + 1, half, 0)
    nf, nl, ff, fl, swing, bob = poses[pose]
    shoulder = c["torso"][0] + 2 + bob
    near_hip, far_hip = mid - 2, mid + 2
    stamp(img, arm(c, x1, shoulder, -swing, True))
    stamp(img, leg(c, far_hip, far_hip + ff, fl, True))
    stamp(img, leg(c, near_hip, near_hip + nf, nl, False))
    stamp(img, shaped_torso(c, bob) if "shape" in c else torso(c, bob))
    stamp(img, head(name, c, bob))
    stamp(img, punch_arm(c, x0 + 2, shoulder + 1) if pose == "punch"
          else arm(c, x0 + 1, shoulder, swing, False))
    return img

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name in CHARS:
        sheet = Image.new("RGBA", (W * len(FRAMES), H), (0, 0, 0, 0))
        for i, pose in enumerate(FRAMES):
            sheet.paste(frame(name, pose), (W * i, 0))
        sheet.save(OUT / f"{name}.png")
    meta = {
        "frameWidth": W, "frameHeight": H, "facing": "right",
        "footRow": GROUND + 1,
        "animations": {"idle": {"frames": [0, 1], "fps": 2},
                       "walk": {"frames": [2, 3, 4, 5], "fps": 8}},
        "characters": list(CHARS),
    }
    (OUT / "characters.json").write_text(json.dumps(meta, indent=2) + "\n")

if __name__ == "__main__":
    main()
