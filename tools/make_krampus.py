#!/usr/bin/env python3
"""Draws Krampus, the Level 1 boss. Run: python3 tools/make_krampus.py (needs Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw

W, H, FOOT = 96, 80, 78
FRAMES = ["stand", "walk0", "walk1", "inhale", "roar", "windup", "swing"]
OUT = Path(__file__).resolve().parent.parent / "assets" / "krampus.png"

INK, FUR, FUR_D, FUR_L = "#150d14", "#4a3038", "#2f1e27", "#644249"
HORN, HORN_D, FACE = "#c9b48a", "#8c775a", "#7a4a4c"
RED, EYE, FANG, TONGUE = "#8f2430", "#ffdd33", "#f4ecd8", "#d8415a"
IRON, IRON_L = "#6d7480", "#b4bcc8"

def part(img, draw_fn):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(layer))
    alpha = layer.getchannel("A").load()
    d = ImageDraw.Draw(img)
    for y in range(H):
        for x in range(W):
            if not alpha[x, y] and any(0 <= a < W and 0 <= b < H and alpha[a, b]
                    for a, b in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))):
                d.point((x, y), INK)
    img.alpha_composite(layer)

def leg(img, hip, foot, lift, color):
    fy = FOOT - lift
    def f(d):
        d.line([(hip, 52), (hip + 7, 61), (foot - 3, 69), (foot, fy - 3)], fill=color, width=6, joint="curve")
        d.polygon([(foot - 4, fy - 4), (foot + 3, fy - 4), (foot + 6, fy), (foot - 4, fy)], fill="#20161a")
    part(img, f)

def mace(img, hand, ball):
    bx, by = ball
    def chain(d):
        for i in range(1, 6):
            x = hand[0] + (bx - hand[0]) * i / 6
            y = hand[1] + (by - hand[1]) * i / 6
            d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=IRON if i % 2 else IRON_L)
    part(img, chain)
    def head(d):
        for dx, dy in ((0, -11), (8, -8), (11, 0), (8, 8), (0, 11), (-8, 8), (-11, 0), (-8, -8)):
            d.polygon([(bx + dx, by + dy), (bx - dy * 0.3, by + dx * 0.3), (bx + dy * 0.3, by - dx * 0.3)], fill=IRON_L)
        d.ellipse([bx - 6, by - 6, bx + 6, by + 6], fill=IRON)
        d.ellipse([bx - 4, by - 4, bx - 1, by - 1], fill=IRON_L)
    part(img, head)

def arm(img, shoulder, elbow, hand, color):
    def f(d):
        d.line([shoulder, elbow, hand], fill=color, width=6, joint="curve")
        x, y = hand
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=FACE)
        for k in (-2, 1, 4):
            d.line([(x + 2, y + k - 1), (x + 6, y + k + 1)], fill=FANG)
    part(img, f)

def frame(name):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    near, far = (38, 0), (52, 0)
    if name == "walk0": near, far = (46, 0), (44, 3)
    if name == "walk1": near, far = (32, 3), (57, 0)
    lean = {"inhale": -5, "roar": 6, "windup": -4, "swing": 8}.get(name, 0)
    rise = -2 if name in ("inhale", "walk0") else 0
    X = 44 + lean

    # far arm
    if name == "roar":
        arm(img, (X + 6, 34), (X + 18, 28), (X + 24, 18), FUR_D)
    else:
        arm(img, (X + 6, 34), (X + 14, 44), (X + 19, 52), FUR_D)
    # tail
    part(img, lambda d: d.line([(34, 50), (20, 55), (14, 66), (20, 70)], fill=FUR_D, width=3, joint="curve"))
    leg(img, 46, far[0], far[1], FUR_D)
    leg(img, 39, near[0], near[1], FUR)
    # body
    def body(d):
        d.polygon([(X - 12, 30 + rise), (X - 2, 24 + rise), (X + 13, 29 + rise), (X + 14, 42),
                   (52, 56), (44, 59), (34, 55), (X - 15, 42)], fill=FUR)
        for x, y in ((X - 12, 40), (X - 8, 48), (X - 2, 54), (X + 6, 50)):
            d.line([(x, y), (x - 2, y + 4)], fill=FUR_D, width=2)
        d.ellipse([X - 1, 33 + rise, X + 10, 47], fill=FUR_L)
        d.line([(X - 9, 29 + rise), (X + 12, 46)], fill=IRON, width=2)     # chain sash
    part(img, body)
    # head
    hx, hy = X + 5, 22 + rise + (3 if name == "swing" else 0) + (1 if name == "inhale" else 0)
    def horn(dx, color):
        part(img, lambda d: d.line([(hx + dx, hy - 7), (hx + dx - 5, hy - 16), (hx + dx - 13, hy - 18),
                                    (hx + dx - 18, hy - 12)], fill=color, width=4, joint="curve"))
    horn(9, HORN_D)
    def skull(d):
        d.polygon([(hx - 11, hy - 3), (hx - 16, hy - 9), (hx - 7, hy - 8)], fill=FUR)     # ear
        d.ellipse([hx - 10, hy - 10, hx + 10, hy + 9], fill=FUR)
        d.ellipse([hx - 4, hy - 5, hx + 11, hy + 9], fill=FACE)
        d.polygon([(hx - 5, hy + 6), (hx + 4, hy + 17), (hx + 3, hy + 9), (hx + 9, hy + 8)], fill=FUR_D)  # beard
    part(img, skull)
    horn(0, HORN)
    d = ImageDraw.Draw(img)
    for ex in (hx - 1, hx + 6):
        d.line([(ex - 2, hy - 4), (ex + 2, hy - 2)], fill=INK, width=1)
        d.rectangle([ex - 1, hy - 1, ex + 1, hy], fill=EYE)
    d.rectangle([hx + 9, hy + 2, hx + 11, hy + 3], fill=INK)
    if name == "roar":
        d.ellipse([hx - 1, hy + 4, hx + 10, hy + 14], fill=RED, outline=INK)
        for fx in (hx + 1, hx + 7):
            d.line([(fx, hy + 5), (fx, hy + 7)], fill=FANG)
        d.line([(hx + 4, hy + 11), (hx + 8, hy + 17), (hx + 7, hy + 21)], fill=TONGUE, width=3)
    else:
        d.line([(hx + 1, hy + 6), (hx + 9, hy + 6)], fill=INK)
        d.point([(hx + 2, hy + 7), (hx + 8, hy + 7)], fill=FANG)
        d.line([(hx + 6, hy + 7), (hx + 7, hy + 12)], fill=TONGUE, width=2)
    # near arm and mace
    sh = (X - 8, 33 + rise)
    if name == "windup":
        hand, elbow, ball = (X - 16, 16), (X - 19, 30), (X - 26, 14)
    elif name == "swing":
        hand, elbow, ball = (X + 17, 48), (X + 2, 46), (X + 33, 62)
    elif name == "roar":
        hand, elbow, ball = (X - 20, 28), (X - 19, 40), (X - 24, 52)
    else:
        hand, elbow, ball = (X - 9, 51), (X - 15, 43), (X - 23, 66)
    arm(img, sh, elbow, hand, FUR_L)
    mace(img, hand, ball)
    return img

sheet = Image.new("RGBA", (W * len(FRAMES), H), (0, 0, 0, 0))
for i, name in enumerate(FRAMES):
    sheet.paste(frame(name), (W * i, 0))
sheet.save(OUT)
