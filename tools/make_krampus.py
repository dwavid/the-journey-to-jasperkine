#!/usr/bin/env python3
"""Draws Krampus, the Level 1 boss. Run: python3 tools/make_krampus.py (needs Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw

W, H, FOOT = 96, 80, 78
FRAMES = ["stand", "walk0", "walk1", "inhale", "roar", "windup", "swing", "lunge"]
OUT = Path(__file__).resolve().parent.parent / "assets" / "krampus.png"

INK, FUR, FUR_D, FUR_L = "#150d14", "#4a3038", "#2f1e27", "#644249"
HORN, HORN_D, HORN_L, FACE = "#e8b52e", "#9a6a14", "#ffe071", "#7a4a4c"
RED, EYE, FANG, TONGUE = "#8f2430", "#0a0508", "#f4ecd8", "#d8415a"
SUIT, SUIT_D, TRIM, TRIM_D = "#c41f30", "#86121f", "#f6f2ea", "#c9c4cc"
SKIN, SKIN_D, GOLD = "#a84a48", "#6e2830", "#f2c14e"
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
        d.polygon([(foot - 4, fy - 3), (foot + 3, fy - 3), (foot + 6, fy), (foot - 4, fy)], fill="#8c775a")
        d.line([(foot + 1, fy - 2), (foot + 2, fy)], fill=INK)                     # cloven
        for dx in (-5, -2, 1, 4):                                                  # shaggy tuft
            d.polygon([(foot + dx - 1, fy - 7), (foot + dx + 2, fy - 7), (foot + dx - 1, fy - 3)], fill=color)
        for x, y in ((hip + 4, 62), (foot, 68)):                                   # fur on the hocks
            d.polygon([(x - 2, y - 4), (x - 7, y + 2), (x, y)], fill=color)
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
    def sleeve(d):
        d.line([shoulder, elbow, hand], fill=color, width=7, joint="curve")
    part(img, sleeve)
    def paw(d):
        x, y = hand
        cx, cy = x + (elbow[0] - x) * 0.22, y + (elbow[1] - y) * 0.22
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=TRIM)
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=SKIN)
        for k in (-3, 0, 3):                                    # long hooked claws
            d.line([(x + 2, y + k), (x + 6, y + k), (x + 7, y + k + 2)], fill=FANG)
    part(img, paw)

def horn(img, root, color, ridge, shine):
    x, y = root
    # cubic curve: straight up out of the hat, over toward the back, tip hooking down
    ctrl = [(x, y), (x + 3, y - 19), (x - 16, y - 21), (x - 22, y - 5)]
    def at(t):
        u = 1 - t
        return tuple(u**3 * ctrl[0][i] + 3 * u * u * t * ctrl[1][i] + 3 * u * t * t * ctrl[2][i]
                     + t**3 * ctrl[3][i] for i in (0, 1))
    pts = [at(k / 60) for k in range(61)]
    def f(d):
        for k, (cx, cy) in enumerate(pts):
            r = 3.0 * (1 - k / 60) + 0.3
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color)
    part(img, f)
    d = ImageDraw.Draw(img)
    for k in range(5, 50, 6):                       # ridges run across the horn
        (ax, ay), (bx, by) = pts[k - 1], pts[k + 1]
        n = max(abs(bx - ax), abs(by - ay), 0.01)
        nx, ny = -(by - ay) / n, (bx - ax) / n
        r = 3.0 * (1 - k / 60)
        cx, cy = pts[k]
        d.line([(cx - nx * r, cy - ny * r), (cx + nx * r, cy + ny * r)], fill=ridge)
        d.point((pts[k + 3][0], pts[k + 3][1] - 1), fill=shine)

def frame(name):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    near, far = (38, 0), (52, 0)
    if name == "walk0": near, far = (46, 0), (44, 3)
    if name == "walk1": near, far = (32, 3), (57, 0)
    lean = {"inhale": -5, "roar": 6, "windup": -4, "swing": 8, "lunge": 12}.get(name, 0)
    rise = -2 if name in ("inhale", "walk0") else 0
    X = 44 + lean

    # far arm
    if name in ("roar", "lunge"):
        arm(img, (X + 6, 36), (X + 19, 34), (X + 26, 24), SUIT_D)
    else:
        arm(img, (X + 6, 36), (X + 15, 45), (X + 20, 53), SUIT_D)
    # devil tail with an arrowhead tip
    part(img, lambda d: d.line([(36, 56), (24, 63), (15, 61), (11, 54)], fill=SKIN_D, width=3, joint="curve"))
    part(img, lambda d: d.polygon([(9, 43), (17, 56), (11, 53), (4, 57)], fill=RED))
    leg(img, 46, far[0], far[1], FUR_D)
    leg(img, 39, near[0], near[1], FUR)
    # Santa coat
    def coat(d):
        d.polygon([(X - 11, 31 + rise), (X, 28 + rise), (X + 11, 31 + rise), (X + 14, 44),
                   (58, 58), (32, 58), (X - 14, 44)], fill=SUIT)
        d.polygon([(X - 11, 32 + rise), (X - 14, 44), (32, 58), (37, 58), (X - 6, 42)], fill=SUIT_D)
        d.line([(X + 3, 32 + rise), (48, 55)], fill=TRIM, width=4)           # front trim
        d.rectangle([32, 55, 58, 59], fill=TRIM)                             # hem
        for x in range(35, 58, 5):
            d.point([(x, 57), (x + 1, 58)], fill=TRIM_D)
        d.line([(X - 12, 47), (X + 14, 47)], fill="#1a1216", width=4)        # belt
        d.rectangle([X, 44, X + 7, 50], fill=GOLD)
        d.rectangle([X + 2, 46, X + 5, 48], fill="#1a1216")
    part(img, coat)

    # head
    hx = X + 4
    hy = 31 + rise + {"swing": 3, "inhale": 1, "lunge": 5}.get(name, 0)
    part(img, lambda d: d.ellipse([hx - 8, hy - 9, hx + 10, hy + 8], fill=SKIN))
    for side, ex in ((-1, hx - 8), (1, hx + 10)):                           # pointed ears
        part(img, lambda d: d.polygon([(ex, hy - 3), (ex + side * 7, hy - 6), (ex, hy + 3)], fill=SKIN))

    def beard(d):
        d.polygon([(hx - 9, hy - 1), (hx - 4, hy + 4), (hx + 2, hy + 3), (hx + 8, hy + 4),
                   (hx + 13, hy - 1), (hx + 12, hy + 7), (hx + 15, hy + 10), (hx + 9, hy + 10),
                   (hx + 8, hy + 14), (hx + 4, hy + 11), (hx + 1, hy + 15), (hx - 2, hy + 10),
                   (hx - 8, hy + 12), (hx - 7, hy + 8), (hx - 12, hy + 6)], fill=TRIM)
        for x, y in ((hx - 5, hy + 7), (hx + 1, hy + 11), (hx + 9, hy + 7)):
            d.line([(x, y), (x + 1, y + 3)], fill=TRIM_D)
    part(img, beard)

    d = ImageDraw.Draw(img)
    for ex, inner in ((hx - 2, 1), (hx + 7, -1)):                           # slanted black eyes
        d.polygon([(ex - 3 * inner, hy - 4), (ex + 3 * inner, hy - 1), (ex + 2 * inner, hy + 1),
                   (ex - 2 * inner, hy)], fill=SKIN_D)
        d.polygon([(ex - 2 * inner, hy - 3), (ex + 2 * inner, hy - 1), (ex + inner, hy), (ex - inner, hy)],
                  fill=EYE)
        d.line([(ex - 4 * inner, hy - 6), (ex + 3 * inner, hy - 2)], fill=INK, width=2)   # scowl
    d.polygon([(hx + 2, hy - 2), (hx + 5, hy + 2), (hx + 2, hy + 3)], fill=SKIN)         # hooked nose
    d.point((hx + 3, hy + 2), fill=INK)
    if name in ("roar", "lunge"):
        d.polygon([(hx - 4, hy + 4), (hx + 3, hy + 6), (hx + 11, hy + 3), (hx + 9, hy + 13),
                   (hx + 3, hy + 16), (hx - 2, hy + 12)], fill="#4a0710", outline=INK)
        for fx in (-2, 8):
            d.polygon([(hx + fx - 1, hy + 5), (hx + fx + 1, hy + 5), (hx + fx, hy + 10)], fill=FANG)
        for fx in (1, 5):
            d.line([(hx + fx, hy + 6), (hx + fx, hy + 7)], fill=FANG)
            d.line([(hx + fx, hy + 13), (hx + fx, hy + 14)], fill=FANG)
        d.line([(hx + 3, hy + 12), (hx + 7, hy + 17), (hx + 5, hy + 22)], fill=TONGUE, width=3)
        if name == "lunge":                                    # tongue lolling right out
            d.line([(hx + 5, hy + 21), (hx + 9, hy + 27), (hx + 14, hy + 28)], fill=TONGUE, width=4)
            for ex in (hx - 2, hx + 7):
                d.point((ex, hy - 2), fill="#ff2a2a")
    else:
        d.polygon([(hx - 4, hy + 4), (hx + 3, hy + 6), (hx + 11, hy + 3), (hx + 8, hy + 8),
                   (hx + 3, hy + 10), (hx - 1, hy + 8)], fill="#4a0710", outline=INK)
        for fx, size in ((-1, 3), (1, 1), (3, 1), (5, 1), (8, 3)):
            d.line([(hx + fx, hy + 6), (hx + fx, hy + 5 + size)], fill=FANG)

    # Santa hat, flopping back, with a hole on each side for a horn
    def hat(d):
        d.polygon([(hx - 9, hy - 7), (hx - 6, hy - 15), (hx + 1, hy - 20), (hx + 8, hy - 16),
                   (hx + 11, hy - 7)], fill=SUIT)
        d.polygon([(hx - 6, hy - 15), (hx + 1, hy - 20), (hx - 9, hy - 21), (hx - 13, hy - 17)], fill=SUIT)
    part(img, hat)
    part(img, lambda d: d.ellipse([hx - 17, hy - 20, hx - 11, hy - 14], fill=TRIM))
    part(img, lambda d: d.rounded_rectangle([hx - 10, hy - 9, hx + 12, hy - 6], radius=2, fill=TRIM))
    d = ImageDraw.Draw(img)
    for rx, ry in ((hx - 4, hy - 10), (hx + 10, hy - 11)):
        d.ellipse([rx - 5, ry - 3, rx + 5, ry + 3], fill=INK)
    horn(img, (hx + 10, hy - 11), "#c4901f", HORN_D, HORN)          # far horn, in shade
    horn(img, (hx - 4, hy - 10), HORN, HORN_D, HORN_L)

    # near arm and mace
    sh = (X - 8, 36 + rise)
    if name == "windup":
        hand, elbow, ball = (X - 16, 16), (X - 19, 30), (X - 26, 14)
    elif name == "swing":
        hand, elbow, ball = (X + 17, 48), (X + 2, 46), (X + 33, 62)
    elif name in ("roar", "lunge"):
        hand, elbow, ball = (X - 20, 28), (X - 19, 40), (X - 24, 52)
    else:
        hand, elbow, ball = (X - 9, 51), (X - 15, 43), (X - 23, 66)
    arm(img, sh, elbow, hand, SUIT)
    mace(img, hand, ball)
    return img

sheet = Image.new("RGBA", (W * len(FRAMES), H), (0, 0, 0, 0))
for i, name in enumerate(FRAMES):
    sheet.paste(frame(name), (W * i, 0))
sheet.save(OUT)
