# What Contact is made of

`public/v2/contact/` is the page: `index.html` and `contact.css` lay all of it, `contact.js` brings the letter in and posts it.

| file | what it is | made by |
|---|---|---|
| `lane-d-<width>.webp` | the lane, rows 1180 to 6980 of the photograph, for windows wider than 8 : 5 | `lane.py` |
| `lane-m-<width>.webp` | the lane, the whole frame, for the rest | `lane.py` |
| `dark-{d,m}-{a,b}.webp` | the dark laid over each that makes it the lane a moment earlier, its lamps not on yet: `a` the street's two, `b` the house's. Plain layers with alpha: as `mix-blend-mode: multiply` one of them showed as a light rectangle in WebKitGTK while it faded | `lane.py` |
| `near-{d,m}-<width>.webp` | the lane at that moment cut from its sky along the roofs: what rises in front of home's last stop on the way here from there | `lane.py` |
| `sky-{d,m}.webp` | its sky then, 480 px wide, without the wires, going on down behind the houses; only seen on that way | `lane.py` |
| `paper.webp` | the letter's sheet, lying open: it has been a paper plane and keeps its folds | `paper.py` |
| `stamp.svg` | the postcards' stamp and the gold plane in it, from `v2.css`, in one file | by hand |

**The photograph** is IMG_4739: 3 August 2026, 06:30, first light in a village in Portugal, three of its lamps still on. The page
wants the other end of the day, so `lane.py` gives it less day, bluer, and more of its own lamps. Every pixel is the photograph's own
times a light: nothing is painted in or out, and the lamps are the three that were lit. The letterbox on the wall at the right is
in it too; `contact.js` knows its slot by its place in the frame (4360, 6157 of 6048 x 8064).

**The sheet** is folded by the same lines the plane is folded along, each opened to within a few degrees of flat, in the light of a
lamp at the right. Its ratio, 1.74, is also in `contact.css`.

    python lane.py <repository> public/v2/contact        (20 s)
    python paper.py public/v2/contact

**Chosen against (22 Dec):** three planes towing paper banners over the village (IMG_4619), which was "What you gain" again; a
letter over that same view, which had nowhere to be posted; the whole page as a sheet of paper, too plain at rest.
