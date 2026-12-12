#!/usr/bin/env python3
"""The flight's frames, from the film made for them (design/rebuild/flight/README.md).

  python3 -I design/rebuild/tools/flight.py <film.mp4> <m|d> public/v2/flight [--size 720x1280] [--q 80]
         [--first 0] [--last -1] [--every 1] [--hf .062]

Every frame of the film, in order, scaled (Lanczos) to the size the page sends to the card, as a WebP named by its
index (000.webp ...). --first/--last cut a still lead-in or a hold at the end, --every keeps one frame in so many.

Prints what film.js's FLIGHT needs:
  n, w, h  the frames and their size
  hf       the row of the first frame's horizon as a share of its height. The first frame given to the video model was
           cut so its horizon lies there (README), so this is that value, not a guess from the pixels.
  c        where each stretch of the film falls along the scroll: the share of the film's change reached at frames
           k (n - 1) / 32, k = 0 .. 32. A film's camera is rarely even: it drifts, then hurries, then eases into its last
           frame. Spacing the frames by how much each one changes gives an even scroll an even film: half by its motion
           (the median optical flow from the frame before) and half by how its broad look changes (the mean difference
           of the two frames blurred, so cloud drifting past counts as motion and cloud clearing counts as change),
           smoothed over a few frames.
And how the film's ends lie on the frames it was given (mean absolute difference, 0-255), to stderr.
"""
import argparse
import glob
import json
import os
import subprocess
import sys
import tempfile

import cv2
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('film')
ap.add_argument('set', choices=['m', 'd'])
ap.add_argument('out')
ap.add_argument('--size', default=None)
ap.add_argument('--q', type=int, default=80)
ap.add_argument('--first', type=int, default=0)
ap.add_argument('--last', type=int, default=-1)
ap.add_argument('--every', type=int, default=1)
ap.add_argument('--hf', type=float, default=None)
a = ap.parse_args()

size = a.size or ('720x1280' if a.set == 'm' else '1600x900')
W, H = (int(v) for v in size.split('x'))
hf = a.hf if a.hf is not None else (.062 if a.set == 'm' else .114)
here = os.path.dirname(os.path.abspath(__file__))
given = {k: os.path.join(here, '..', 'flight', f'{k}-{a.set}.jpg') for k in ('first', 'last')}

probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
                                            'stream=width,height,r_frame_rate,nb_frames', '-of', 'json', a.film]))
st = probe['streams'][0]
print(f"film: {st['width']}x{st['height']}, {st.get('nb_frames', '?')} frames at {st['r_frame_rate']}", file=sys.stderr)


def cover(im):
    h, w = im.shape[:2]
    if w / h > W / H:
        cw = round(h * W / H); im = im[:, (w - cw) // 2:(w - cw) // 2 + cw]
    elif w / h < W / H:
        ch = round(w * H / W); im = im[(h - ch) // 2:(h - ch) // 2 + ch]
    return cv2.resize(im, (W, H), interpolation=cv2.INTER_LANCZOS4 if im.shape[1] > W else cv2.INTER_CUBIC)


SW = 180                                                  # the width the change is measured at
with tempfile.TemporaryDirectory() as tmp:
    subprocess.check_call(['ffmpeg', '-v', 'error', '-i', a.film, '-vsync', '0', os.path.join(tmp, '%05d.png')])
    files = sorted(glob.glob(os.path.join(tmp, '*.png')))
    last = len(files) if a.last < 0 else a.last + 1
    files = files[a.first:last:a.every]
    dst = os.path.join(a.out, a.set)
    os.makedirs(dst, exist_ok=True)
    for f in glob.glob(os.path.join(dst, '*.webp')):
        os.remove(f)
    total = 0
    small, flow, look = [], [], []   # look: the change in the frame's broad look (blurred)
    for i, f in enumerate(files):
        im = cover(cv2.imread(f, cv2.IMREAD_COLOR))
        s = cv2.resize(im, (SW, round(H * SW / W)), interpolation=cv2.INTER_AREA)
        g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY)
        b = cv2.GaussianBlur(s.astype(np.float32), (0, 0), 6)
        if small:
            fl = cv2.calcOpticalFlowFarneback(small[-1][1], g, None, .5, 3, 15, 3, 5, 1.2, 0)
            flow.append(float(np.median(np.hypot(fl[..., 0], fl[..., 1]))))
            look.append(float(np.mean(np.abs(b - small[-1][2]))))
        small.append((s, g, b))
        if i == 0 or i == len(files) - 1:
            k = 'first' if i == 0 else 'last'
            if os.path.exists(given[k]):
                r = cv2.resize(cv2.imread(given[k], cv2.IMREAD_COLOR), (SW, s.shape[0]), interpolation=cv2.INTER_AREA)
                print(f'{k} frame against {os.path.basename(given[k])}: {float(np.mean(cv2.absdiff(r, s))):.2f}', file=sys.stderr)
        p = os.path.join(dst, f'{i:03d}.webp')
        cv2.imwrite(p, im, [cv2.IMWRITE_WEBP_QUALITY, a.q])
        total += os.path.getsize(p)

    flow, look = np.array(flow), np.array(look)
    w = .5 * flow / max(flow.mean(), 1e-6) + .5 * look / max(look.mean(), 1e-6)
    x = np.arange(-12, 13)
    k = np.exp(-.5 * (x / 4.) ** 2); k /= k.sum()
    w = np.convolve(np.pad(w, 12, mode='edge'), k, mode='valid')
    cum = np.concatenate([[0.], np.cumsum(w)]); cum /= cum[-1]
    n = len(files)
    at = np.arange(33) * (n - 1) / 32
    c = np.interp(at, np.arange(n), cum)
    print(json.dumps({'n': n, 'w': W, 'h': H, 'hf': hf, 'c': [round(float(v), 4) for v in c]}))
    print(f'{n} frames, {total / 1e6:.1f} MB, {total / max(1, n) / 1e3:.0f} KB a frame', file=sys.stderr)
