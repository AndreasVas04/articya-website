"""The paper the questions are written on, as a tile that meets itself on every side: python paper.py <out>
Laid paper as a school notebook's cover is made of: a mottle no one looks at, its fibres, and the grain of the sheet. No light in it: the
page gives each fold its own (public/v2/faq/faq.css)."""
import sys, os
import numpy as np, cv2, cairocffi as cairo

N = 720
rng = np.random.default_rng(7)


def cloud(scale, seed):
    """noise that wraps, features about so many px wide"""
    r = np.random.default_rng(seed); f = np.fft.fftfreq(N)[:, None] ** 2 + np.fft.fftfreq(N)[None] ** 2
    a = np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * np.exp(-f * (scale * 2.2) ** 2)).real
    return ((a - a.mean()) / a.std()).astype('float32')


tone = .0065 * cloud(90, 1) + .0060 * cloud(26, 2) + .0062 * cloud(5, 3) + .0100 * cloud(.9, 4)
# fibres: short, a little bent, lighter and darker than the sheet, drawn nine times over so that they go round the tile's edges
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, N, N); c = cairo.Context(s); c.set_source_rgb(.5, .5, .5); c.paint(); c.set_line_cap(cairo.LINE_CAP_ROUND)
for _ in range(1500):
    x, y, a, l, b = rng.random() * N, rng.random() * N, rng.random() * np.pi, rng.gamma(2.2, 9), rng.normal() * .5
    v = .5 + rng.choice([-1, 1], p=[.62, .38]) * rng.uniform(.10, .42); w = rng.uniform(.5, 1.25)
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            if -60 < x + ox < N + 60 and -60 < y + oy < N + 60:
                c.move_to(x + ox, y + oy); c.curve_to(x + ox + np.cos(a) * l * .33, y + oy + np.sin(a) * l * .33, x + ox + np.cos(a + b) * l * .66, y + oy + np.sin(a + b) * l * .66, x + ox + np.cos(a + b) * l, y + oy + np.sin(a + b) * l)
                c.set_source_rgba(v, v, v, .55); c.set_line_width(w); c.stroke()
fib = np.frombuffer(bytes(s.get_data()), 'uint8').reshape(N, N, 4)[..., 1].astype('float32') / 255 - .5
tone = tone + fib * .17
base = np.array([0xDC, 0xE8, 0xF0], 'float32') / 255        # b g r
im = np.clip(base * (1 + tone[..., None] * np.array([1.25, 1.0, .92], 'float32')), 0, 1) * 255
cv2.imwrite(os.path.join(sys.argv[1], 'paper.webp'), np.round(im).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 93])
print('paper', os.path.getsize(os.path.join(sys.argv[1], 'paper.webp')))
