import sys, numpy as np
from PIL import Image
W, H = 3840, 2160
rng = np.random.default_rng(20261203)
img = np.zeros((H, W, 3), np.float32)
img[:] = (4, 4, 6)

# Faint dusty band (milky-way-ish) running diagonally, warm-tinted, made from blurred noise.
def blur_noise(scale):
    small = rng.random((H // scale + 2, W // scale + 2)).astype(np.float32)
    return np.asarray(Image.fromarray((small * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
d = (yy - (H * 0.62 - (xx - W / 2) * 0.32)) / (H * 0.22)
band = np.exp(-d * d)
dust = 0.55 * blur_noise(160) + 0.3 * blur_noise(60) + 0.15 * blur_noise(20)
glow = band * np.clip(dust - 0.35, 0, 1) * 1.6
img += glow[..., None] * np.array([26, 15, 8], np.float32)   # warm haze
img += band[..., None] * np.array([5, 5, 7], np.float32)

def add_star(x, y, r, color, bright):
    s = int(np.ceil(r * 4)) + 1
    x0, x1, y0, y1 = max(0, int(x) - s), min(W, int(x) + s + 1), max(0, int(y) - s), min(H, int(y) + s + 1)
    if x0 >= x1 or y0 >= y1: return
    gy, gx = np.mgrid[y0:y1, x0:x1]
    dd = ((gx - x) ** 2 + (gy - y) ** 2) / (r * r)
    img[y0:y1, x0:x1] += (np.exp(-dd) * bright)[..., None] * color

TINTS = [np.array(c, np.float32) for c in [(1, 1, 1), (1, 1, 1), (0.85, 0.9, 1.0), (1.0, 0.85, 0.7), (1.0, 0.75, 0.55)]]
# Dust: many faint pinpoints, denser in the band.
for _ in range(9000):
    x, y = rng.random() * W, rng.random() * H
    if rng.random() > 0.35 + 0.65 * band[int(y), int(x)]: continue
    add_star(x, y, 0.6 + rng.random() * 0.4, TINTS[rng.integers(len(TINTS))], 40 + rng.random() * 90)
# Medium stars with a soft glow.
for _ in range(420):
    x, y = rng.random() * W, rng.random() * H
    t = TINTS[rng.integers(len(TINTS))]
    add_star(x, y, 0.9 + rng.random() * 0.6, t, 120 + rng.random() * 110)
    add_star(x, y, 3 + rng.random() * 2, t, 10 + rng.random() * 12)
# A few bright stars with small diffraction spikes.
for _ in range(26):
    x, y = rng.random() * W, rng.random() * H
    t = TINTS[rng.integers(len(TINTS))]
    add_star(x, y, 1.5, t, 255)
    add_star(x, y, 6, t, 28)
    L = 10 + rng.random() * 16
    for k in np.linspace(-L, L, int(L * 4)):
        f = (1 - abs(k) / L) ** 2 * 70
        add_star(x + k, y, 0.6, t, f)
        add_star(x, y + k, 0.6, t, f)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(sys.argv[1], optimize=True)
