# What the last stop is made of

`public/v2/start.js` draws "Your adventure starts here."; `parts.py` makes the pictures it draws with
(`public/v2/start/`), all of them from one photograph, `hero-1` (3024 x 2230, the road by the lake).

| file | what it is |
|---|---|
| `land-{d,m}.webp` | the photograph without its sky |
| `sky.webp` | the sky, whole: on under the land, and 600 px on over the picture's top, along its own rays |
| `still-{d,m}.webp` | the photograph itself with its sky on over it, for where the page cannot draw, and for the moment until it can |

The sky is cut from it for one thing, the title coming up from behind the mountains. Laid together the two are the
photograph: 0.0075 % of its px are off by more than 8 levels of 255. Run again the script gives the same files to the bit.

`mattes/stranger.png` (from a depth estimate, 22 Dec 2026): someone who is not of the group, cut by the photograph's lower
right edge. No window at rest shows him. In the half second before it, while a wide window holds all of the photograph,
the ground beside him goes on there instead.

**What was tried and taken out (22 Dec), so that it is not tried again.** The walkers cut out in five groups over a road
laid in behind them, for depth as the camera comes up and under the pointer: what stands behind a person is not in the
photograph, and the owner saw the cuts at once. Then the photograph in one piece as a relief, the near growing more than
the far: he felt it stretch. It moves as one flat picture. (Both are in the history: `2e85c03`, `9c96bd4`.)
