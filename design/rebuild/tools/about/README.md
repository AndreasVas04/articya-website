# The pictures of About

`public/v2/about/` is one evening at an open-air cinema on a meadow over a valley: a canvas laced to a frame of poles, a wire of bulbs, an old
projector on its crate, and the organisation's own photographs shown. How the page plays it is in its own files (`about.js`, `about.css`) and in
`design/rebuild/BRIEF.md`; this is what it is made of. Each script says at its head what it takes and writes.

| file | made by | from |
|---|---|---|
| `land-d-*`, `sky-d` | `valley.py` | IMG_4619, cut along its ridge, its columns 0 to 4900. Nothing in it is changed; the sky's colour only goes on under the ridge, where the land stands before it. On a phone there is no valley: its sky is one colour, that the page draws |
| `set-*`, `machine*` | `set.py`, `align.py`, `cloth.py`, `compose.py`, `pack.py` | the set, below |
| `reel-*` | `reels.py` | four of the organisation's photographs, 6 : 5, each .625 of its frame or more |
| `reels-small` | `reels.py` | all but the first of them, 360 px wide, one under another: shown until their own files have come |
| `still-*` | `stills.mjs`, `stills.py` | what the page itself draws at its four stops, for who has no script, no WebGL 2, or asks for less motion |

**The set** is laid out in Blender (`pip install bpy`; metres, x from the middle of the screen, up from the grass): `set.py`, with `projector.py`,
`extras.py` and `parts.py`. Its materials are photographs that never were: that layout in flat grey light (`ref/set-day.jpg`) was given to two
image makers in Figma Weave, asked for the same thing in real wood, rope, canvas, metal and grass with nothing moved. `ref/things.webp` (GPT Image 2.6) has the
screen and the projector, `ref/meadow.webp` (Nano Banana Pro) the grass. `align.py` lays each exactly on the layout again (within a pixel), and
`compose.py` puts them together, each thing cut out by the shape it was laid out with.

**The canvas** is `cloth.py`'s: the one of the pictures was a flat board with a black frame (*"it looks fake"*, 23 December). White cotton with a sewn hem, held at
its brass eyes: between two of them its edge is drawn in and the cloth gives a little, solved as a membrane pinned at those points. The ropes and eyes of
`ref/things.webp` lie on it and leave their shadow. The photograph is not in a frame: the page throws it on the cotton as light, with the cloth's threads in it
and a soft edge.

**The light** is not in them. `set.py` renders what each light gives by itself on the same layout in one grey: the sky, the left and the right half of
the picture on the screen, the bulbs, the projector's own lamp. The page multiplies: so the set stands in any hour, and in the colours of whatever
photograph is on, left and right.

No chairs: *"this background looks better in the end, just take the chairs away completely"* (23 December). No pleats and no creases in the canvas: *"the
stretch marks in the cloth do not look nice or natural, don't put them in"* (the same day): so it is laced tight.

Numbers that stand as text in `about.js` and are printed by the scripts: `RIDGE` (`valley.py`), `LAMPS` (`lamps.py`, 294 places where the photograph has a
house), `MEAN` (`reels.py`); `BULBS`, `REELS` and `LENS` come from `set.py` (NUMBERS=1), `CROP` is `pack.py`'s.

In the order they are run (the renders take half an hour on two cores; `D` is any folder):

```
python valley.py <repo> public/v2/about && python lamps.py <repo> && python reels.py <repo> public/v2/about
HOLES=1 python set.py -- day ref.png 2560 32                      # on a plain light grey it is ref/set-day.jpg
for k in rig bare proj plane; do HOLES=1 python set.py -- obj $D/obj-$k.png 3840 12 -6.0 1.9 -1.05 3.394 $k; done
for k in left right bulbs lamp; do HOLES=1 python set.py -- $k $D/$k.png 2880 40; done; HOLES=1 python set.py -- sky $D/sky.png 2880 20
HOLES=1 python set.py -- obj $D/obj.png 960 4
for k in things meadow; do python align.py ref/$k.webp $D/$k.png ref/set-day.jpg $D/obj.png; done
python cloth.py $D && python compose.py $D && python pack.py $D public/v2/about
node stills.mjs <raw> && python stills.py <raw> public/v2/about
```
