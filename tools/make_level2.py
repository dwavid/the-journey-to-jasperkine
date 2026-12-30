#!/usr/bin/env python3
"""Draws the Level 2 enemies. Run: python3 tools/make_level2.py (needs Pillow).
Every frame faces right; flip it in the game to face left."""
from pathlib import Path
from PIL import Image, ImageDraw

ASSETS = Path(__file__).resolve().parent.parent / "assets"
INK = "#12080c"

def part(img, draw_fn):
    """Draw one body part, ringed with a dark line."""
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    W, H = img.size
    alpha = layer.getchannel("A").load()
    d = ImageDraw.Draw(img)
    for y in range(H):
        for x in range(W):
            if not alpha[x, y] and any(0 <= a < W and 0 <= b < H and alpha[a, b]
                    for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                d.point((x, y), INK)
    img.alpha_composite(layer)

def sheet(path, frames, W, H, draw):
    out = Image.new("RGBA", (W * len(frames), H), (0, 0, 0, 0))
    for i, name in enumerate(frames):
        out.paste(draw(name), (W * i, 0))
    out.save(path)

# ---------- goopy blood people ----------
BLOOD, BLOOD_D, BLOOD_L, SHINE = "#a81524", "#6e0a16", "#d8303c", "#ff8a8a"

def blood_person(name):
    W, H = 40, 48
    FOOT = 46
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    step = {"walk0": 5, "walk1": -3}.get(name, 1)
    bob = 1 if name == "walk1" else 0
    reach = name == "reach"
    lean = 3 if reach else 1
    X = 18

    def arm(sx, sy, hx, hy, color):
        def f(d):
            d.line([(sx, sy), ((sx + hx) // 2, max(sy, hy) + 2), (hx, hy)], fill=color, width=4, joint="curve")
            d.ellipse([hx - 2, hy - 2, hx + 3, hy + 3], fill=color)
            d.line([(hx, hy + 3), (hx, hy + 6)], fill=color)          # a drip off the fingers
        part(img, f)

    arm(X + 3 + lean, 22 + bob, X + (17 if reach else 12), 21 if reach else 28, BLOOD_D)
    for foot, color in ((X + 2 - step, BLOOD_D), (X - 1 + step, BLOOD)):      # legs melting into the floor
        def leg(d, foot=foot, color=color):
            d.line([(X, 32), (foot, FOOT - 2)], fill=color, width=5)
            d.ellipse([foot - 4, FOOT - 3, foot + 5, FOOT], fill=color)
        part(img, leg)

    def torso(d):
        d.polygon([(X - 5 + lean, 19 + bob), (X + 6 + lean, 19 + bob), (X + 5, 28), (X + 5, 34),
                   (X - 4, 34), (X - 5, 27)], fill=BLOOD)
        d.ellipse([X - 6, 31, X - 3, 38], fill=BLOOD)                  # sagging goop
    part(img, torso)
    part(img, lambda d: d.ellipse([X - 6 + lean, 6 + bob, X + 7 + lean, 20 + bob], fill=BLOOD))

    d = ImageDraw.Draw(img)
    hx, hy = X + lean, 6 + bob
    for x, y, n in ((hx - 5, hy + 7, 6), (hx - 2, hy + 1, 3)):        # runs down the head
        d.line([(x, y), (x, y + n)], fill=BLOOD_D)
    d.ellipse([hx - 3, hy + 2, hx - 1, hy + 4], fill=BLOOD_L)
    d.point((hx - 2, hy + 3), fill=SHINE)
    for x in (hx, hx + 5):                                            # hollow eyes
        d.rectangle([x, hy + 5, x + 1, hy + 7], fill="#1c0206")
    mouth_h = 5 if reach else 3
    d.ellipse([hx + 1, hy + 9, hx + 5, hy + 9 + mouth_h], fill="#2a0409")
    d.line([(X - 2, 22 + bob), (X - 3, 29)], fill=BLOOD_L, width=2)
    d.point((X - 2, 23 + bob), fill=SHINE)
    for x, y in ((X + 2, 30), (X + 4, 24)):
        d.line([(x, y), (x, y + 3)], fill=BLOOD_D)

    arm(X - 3 + lean, 22 + bob, X + (15 if reach else 8), 24 if reach else 30, BLOOD_L)
    return img

# ---------- the Bloodthirster ----------
SKIN, SKIN_D, SKIN_L = "#e8ae86", "#bd7f62", "#f8cdaa"
SUIT, SUIT_D, SUIT_L = "#1b1920", "#0e0d12", "#3a3744"
PURPLE, PURPLE_L, RED = "#b44cf0", "#e8b0ff", "#e8233a"

def bloodthirster(name):
    W, H = 80, 96
    FOOT = 94
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    X = 36
    near, far = {"walk0": (10, -8), "walk1": (-5, 7)}.get(name, (4, -5))
    lean = {"charge": -3, "shoot": 4, "raise": -2, "squeeze": 2}.get(name, 0)

    # (elbow, hand) for the near and far arms
    arms = {
        "charge":  (((X - 12, 50), (X - 4, 56)), ((X + 10, 52), (X + 2, 58))),
        "shoot":   (((X + 12, 44), (X + 27, 47)), ((X + 20, 39), (X + 33, 40))),
        "raise":   (((X + 8, 38), (X + 22, 26)), ((X + 10, 52), (X + 11, 66))),
        "squeeze": (((X + 13, 42), (X + 28, 38)), ((X + 10, 52), (X + 11, 66))),
    }.get(name, (((X - 8, 52), (X - 7 - (near > 5) * 3, 67)), ((X + 11, 51), (X + 12 + (near < 0) * 3, 65))))

    def arm(sx, elbow, hand, color, fist):
        part(img, lambda d: d.line([(sx, 36), elbow, hand], fill=color, width=4, joint="curve"))
        def paw(d):
            x, y = hand
            d.rectangle([x - 2, y - 2, x + 1, y + 2], fill="#f4f0ea")               # cuff
            d.ellipse([x - 1, y - 3, x + 5, y + 3], fill=SKIN)
            if not fist:                                                            # long thin fingers
                for k, n in ((-3, 8), (0, 10), (3, 8)):
                    if name in ("raise", "shoot"):
                        d.line([(x + 3, y + k // 2), (x + n, y + k)], fill=SKIN)
                    else:
                        d.line([(x + 1 + k // 2, y + 2), (x + 1 + k, y + n - 2)], fill=SKIN)
        part(img, paw)
        d = ImageDraw.Draw(img)
        x, y = hand
        if name in ("charge", "shoot"):                                             # purple glow
            d.ellipse([x + 4, y - 3, x + 10, y + 3], fill=PURPLE)
            d.ellipse([x + 6, y - 1, x + 8, y + 1], fill=PURPLE_L)
        if name in ("raise", "squeeze"):
            for dx, dy in ((8, -6), (11, 0), (8, 6)):
                d.line([(x + dx - 2, y + dy * 0.7), (x + dx, y + dy)], fill=RED)

    arm(X + 5 + lean, *arms[1], SUIT_D, name == "squeeze" and False)
    for hip, foot, color in ((X + 3, X + 2 + far, SUIT_D), (X - 2, X - 1 + near, SUIT)):
        def leg(d, hip=hip, foot=foot, color=color):
            d.line([(hip, 57), ((hip + foot) // 2 + 1, 74), (foot, FOOT - 3)], fill=color, width=5, joint="curve")
            d.polygon([(foot - 3, FOOT - 3), (foot + 3, FOOT - 3), (foot + 9, FOOT - 1),
                       (foot + 9, FOOT), (foot - 3, FOOT)], fill="#08070a")
        part(img, leg)

    def jacket(d):
        d.polygon([(X - 8 + lean, 34), (X + lean, 31), (X + 9 + lean, 34), (X + 6, 49), (X + 8, 61),
                   (X + 1, 58), (X - 7, 61), (X - 5, 48)], fill=SUIT)
    part(img, jacket)
    d = ImageDraw.Draw(img)
    cx = X + 2 + lean
    d.polygon([(cx - 3, 32), (cx + 3, 32), (cx, 43)], fill="#f4f0ea")               # shirt and black tie
    d.line([(cx, 33), (cx, 43)], fill=SUIT_D, width=2)
    d.line([(cx - 4, 32), (cx, 45), (cx + 4, 33)], fill=SUIT_L)                     # lapels
    for y in (48, 52):
        d.point((cx, y), fill=SUIT_L)
    d.line([(X - 6 + lean, 36), (X - 4, 47)], fill=SUIT_L)

    # alien head: huge dome, pointed chin, skin coloured
    hx = X + 3 + lean + (2 if name == "shoot" else 0)
    part(img, lambda d: d.rectangle([hx - 2, 26, hx + 2, 32], fill=SKIN_D))          # thin neck
    part(img, lambda d: d.polygon([(hx - 12, 11), (hx - 9, 3), (hx - 2, 0 + 1), (hx + 6, 2), (hx + 12, 7),
                                   (hx + 13, 14), (hx + 8, 22), (hx + 4, 29), (hx, 29), (hx - 7, 21),
                                   (hx - 12, 16)], fill=SKIN))
    d = ImageDraw.Draw(img)
    d.ellipse([hx - 8, 4, hx - 2, 8], fill=SKIN_L)
    d.line([(hx - 11, 15), (hx - 4, 23)], fill=SKIN_D, width=2)
    # one big slanted eye
    d.polygon([(hx + 3, 13), (hx + 7, 11), (hx + 12, 13), (hx + 10, 18), (hx + 5, 18)],
              fill="#f6f4ea", outline=INK)
    iris = RED if name in ("raise", "squeeze") else "#2f8a4a"
    d.rectangle([hx + 7, 13, hx + 10, 16], fill=iris)
    d.rectangle([hx + 8, 14, hx + 9, 15], fill="#0a0508")
    d.point((hx + 7, 13), fill="#ffffff")
    # eyepatch and its strap
    d.line([(hx - 12, 8), (hx - 5, 13)], fill=INK)
    d.line([(hx + 2, 13), (hx + 7, 8), (hx + 12, 7)], fill=INK)
    d.polygon([(hx - 6, 12), (hx + 2, 12), (hx + 1, 18), (hx - 2, 19), (hx - 5, 17)], fill="#08070a")
    d.point((hx - 3, 14), fill=SUIT_L)
    d.point([(hx + 6, 21), (hx + 8, 21)], fill=SKIN_D)                              # nostrils
    if name in ("raise", "squeeze"):
        d.line([(hx, 24), (hx + 6, 24)], fill=INK, width=2)                          # thirsty grin
        d.point([(hx + 1, 25), (hx + 5, 25)], fill="#ffffff")
    else:
        d.line([(hx + 2, 25), (hx + 6, 24)], fill=INK)

    arm(X - 5 + lean, *arms[0], SUIT, name == "squeeze")
    return img

sheet(ASSETS / "bloodfolk.png", ["walk0", "walk1", "reach"], 40, 48, blood_person)
sheet(ASSETS / "bloodthirster.png",
      ["stand", "walk0", "walk1", "charge", "shoot", "raise", "squeeze"], 80, 96, bloodthirster)
