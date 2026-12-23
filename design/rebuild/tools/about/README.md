# The pictures of About

`public/v2/about/` is one evening at an open-air cinema: a valley, a bed sheet on a rope, the organisation's own photographs shown on
it. How the page plays it is in its own files (`about.js`, `about.css`) and in `design/rebuild/BRIEF.md`; this is what it is made of.
Each script says at its head what it takes and writes; all of them run on a laptop in seconds, but for the sheet (ten minutes).

| file | made by | from |
|---|---|---|
| `land-d-*`, `land-m-*`, `sky-d`, `sky-m` | `valley.py` | IMG_4619, cut along its ridge, its columns 0 to 4900 (`d`) or 2250 to 4350 (`m`): the cables of its sky and the roofs of its right side are outside them. Nothing in it is changed; the sky's colour only goes on under the ridge, where the land stands before it |
| `fern-d`, `fern-m` | `valley.py` | the ferns of IMG_4585, home's first photograph, as home cuts them |
| `rig-1000`, `rig-2000`, `rig-lights` | `sheet.py`, then `rig.py` | modelled: a cloth pegged to a rope, let hang (Blender, `pip install bpy`), rendered as the last sun has it, and in grey as the sky from all round and a projector from in front light it, and as a mask. The page mixes these, so the sheet can be given any light and any picture |
| `reel-*` | `reels.py` | seven of the organisation's photographs, 1.224 : 1, each .61 of its frame or more |
| `still-*` | `stills.py` | what the page itself draws at each of its five stops, for who has no script, no WebGL 2, or asks for less motion |

Two things stand as text in `about.js` and are printed by the scripts: `RIDGE` (`valley.py`), the height of the ridge every 50 px of the
photograph, which is where the words set and rise, and `LAMPS` (`lamps.py`), 294 places where a house stands: the lamps that come on. A lamp
is only ever put where the photograph has a house (its roof or its wall, by their colours, within the villages); on a hill a rock looks
like one, so the hills have none.

In the order they are run:

```
python valley.py <repo> public/v2/about
python lamps.py <repo>
python reels.py <repo> public/v2/about
for m in sun beam sky mask; do python sheet.py -- $m <renders>/$m.png 2000 56; done
python rig.py <renders> public/v2/about        # its numbers go to RIG in about.js
python stills.py <raw> public/v2/about         # <raw>: the page at ?still=0..4 without its words, see the script
```
