"""Draw the Mission Control settings preview card (1280x800).
Usage: python -I make_preview.py <herdr-app home> <out.png>"""
import math
import random
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

home, out = sys.argv[1], sys.argv[2]
W, H = 1280, 800
ORANGE, LIGHT, WHITE, GRAPHITE, DIM = (255, 107, 0), (255, 154, 60), (236, 236, 236), (42, 42, 42), (112, 112, 112)
fonts = f"{home}/mods/mission-control-chrome/fonts"
F = lambda w, s: ImageFont.truetype(f"{fonts}/Nunito-{w}.ttf", s)

# Background: the layout's own starfield, cropped to the card and darkened a touch.
sky = Image.open(f"{home}/mods/mission-control-chrome/starfield.png").convert("RGB")
sw, sh = sky.size
scale = max(W / sw, H / sh) * 1.6
sky = sky.resize((int(sw * scale), int(sh * scale)), Image.LANCZOS)
img = sky.crop((sky.width - W - 200, 120, sky.width - 200, 120 + H))
img = Image.blend(Image.new("RGB", (W, H), (5, 5, 5)), img, 0.85)
d = ImageDraw.Draw(img)

# Top rule and the title block.
d.rectangle((0, 0, W, 26), fill=(13, 13, 13))
d.rectangle((0, 26, W, 28), fill=ORANGE)
d.text((56, 7), "HERDR / COMMAND INTERFACE", font=F("Bold", 13), fill=WHITE)
d.text((W - 56, 7), "AUTONOMOUS OPERATION", font=F("Bold", 13), fill=WHITE, anchor="ra")
d.rectangle((56, 60, 312, 68), fill=ORANGE)
d.text((56, 72), "GENERAL SUPPORT SYSTEM / 01", font=F("Bold", 18), fill=ORANGE)
d.text((50, 92), "Mission", font=F("Black", 128), fill=WHITE)
d.text((50, 222), "Control", font=F("Black", 128), fill=WHITE)
d.rectangle((56, 382, 144, 392), fill=LIGHT)
d.text((160, 377), "MULTI-AGENT OPERATIONS", font=F("Bold", 18), fill=LIGHT)

# Status triad on the right: ACTIVE / HOLD / STANDBY, joined like the deck.
def plate(x, y, num, word, on):
    col = ORANGE if on else DIM
    d.rectangle((x, y, x + 200, y + 78), outline=col, width=3, fill=(8, 8, 8))
    d.text((x + 18, y + 39), num, font=F("Bold", 46), fill=col, anchor="lm")
    d.text((x + 92, y + 41), word, font=F("Bold", 20), fill=col, anchor="lm")
d.rectangle((1004, 112, 1024, 120), fill=ORANGE)
plate(804, 78, "02", "ACTIVE", True)
plate(1024, 78, "00", "HOLD", False)
d.polygon([(900, 156), (924, 156), (960, 194), (936, 194)], fill=ORANGE)
d.polygon([(1104, 156), (1128, 156), (1092, 194), (1068, 194)], fill=ORANGE)
plate(914, 194, "03", "STANDBY", True)

# Network map: a seeded jittered grid, each node linked to its nearest, one lit route.
rnd = random.Random(7)
X0, Y0, X1, Y1 = 590, 318, 1230, 540
nodes = [(X0 + c * 56 + rnd.uniform(-18, 18), Y0 + 30 + r * 80 + rnd.uniform(-20, 20))
         for c in range(12) for r in range(3)]
links = set()
for i, (x, y) in enumerate(nodes):
    near = sorted(range(len(nodes)), key=lambda j: (nodes[j][0] - x) ** 2 + (nodes[j][1] - y) ** 2)[1:4]
    links.update(tuple(sorted((i, j))) for j in near)
for i, j in links:
    d.line((nodes[i], nodes[j]), fill=(60, 60, 60), width=1)
route = [0, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34]
glow = Image.new("RGB", (W, H))
g = ImageDraw.Draw(glow)
for a, b in zip(route, route[1:]):
    g.line((nodes[a], nodes[b]), fill=ORANGE, width=6)
img = ImageChops.screen(img, glow.filter(ImageFilter.GaussianBlur(7)))
d = ImageDraw.Draw(img)
for a, b in zip(route, route[1:]):
    d.line((nodes[a], nodes[b]), fill=ORANGE, width=2)
hubs = {4, 13, 22, 31}
for i, (x, y) in enumerate(nodes):
    r = 5 if i in hubs else 3
    d.ellipse((x - r, y - r, x + r, y + r), fill=ORANGE if i in route else (150, 150, 150))
    if i in hubs:
        d.text((x + 9, y - 18), f"N-{100 + i * 7:03d}", font=F("Bold", 11), fill=DIM)
for i, col in ((10, WHITE), (25, WHITE), (34, LIGHT)):
    x, y = nodes[i]
    d.ellipse((x - 9, y - 9, x + 9, y + 9), outline=col, width=2)
    d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=WHITE)
d.text((X0, 556), "STAR MAP / WIRELESS RELAY", font=F("Bold", 12), fill=DIM)
d.text((X1, 556), "PACKETS 3 IN FLIGHT · 1 PER AGENT", font=F("Bold", 12), fill=DIM, anchor="ra")

# Bottom: orange/black hazard band with the status plate and the LED strip.
band = Image.new("RGB", (W, 220), (8, 8, 8))
b = ImageDraw.Draw(band)
for x in range(-300, W + 300, 56):
    b.polygon([(x, 220), (x + 28, 220), (x + 28 + 220, 0), (x + 220, 0)], fill=(70, 30, 0))
mask = Image.new("L", (W, 220), 0)
ImageDraw.Draw(mask).polygon([(0, 26), (W, 0), (W, 220), (0, 220)], fill=255)
img.paste(band, (0, 580), mask)
d = ImageDraw.Draw(img)
d.rectangle((64, 640, 84, 760), fill=ORANGE)
d.polygon([(84, 640), (786, 640), (840, 690), (840, 760), (84, 760)], fill=GRAPHITE)
d.text((120, 700), "SYNC", font=F("Black", 44), fill=WHITE, anchor="lm")
for k in range(10):
    x = 304 + k * 48
    if k < 7:
        d.rectangle((x, 684, x + 34, 718), fill=ORANGE if k < 6 else LIGHT)
    else:
        d.rectangle((x, 684, x + 34, 718), outline=DIM, width=3)
d.text((1216, 734), "MISSION CONTROL", font=F("Black", 30), fill=WHITE, anchor="ra")
d.text((1216, 768), "a herdr layout", font=F("SemiBold", 16), fill=LIGHT, anchor="ra")

img.save(out, optimize=True)
print(out, img.size)
