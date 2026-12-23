# The pictures of About

`public/v2/about/` is one evening at an open-air cinema: a valley, a sheet on a rope between two poles, two rows of canvas chairs and an old
projector, and the organisation's own photographs shown on the sheet. How the page plays it is in its own files (`about.js`, `about.css`) and
in `design/rebuild/BRIEF.md`; this is what it is made of. Each script says at its head what it takes and writes.

| file | made by | from |
|---|---|---|
| `land-d-*`, `land-m-*`, `sky-d`, `sky-m` | `valley.py` | IMG_4619, cut along its ridge, its columns 0 to 4900 (`d`, a desktop) or 2250 to 4350 (`m`, a phone): the cables of its sky and the roofs of its right side are outside them. Nothing in it is changed; the sky's colour only goes on under the ridge, where the land stands before it |
| `fern-d`, `fern-m` | `valley.py` | the ferns of IMG_4585, home's first photograph, as home cuts them |
| `rig-*` | `scene.py`, `pack.py` | modelled: the sheet, its poles, ropes, pegs and bulbs |
| `rows-*` | `scene.py`, `pack.py` | modelled: the chairs, with the blanket somebody left and the paper plane that has come down |
| `machine-d*` | `scene.py`, `pack.py` | modelled: the projector on its crate (a phone does not show it) |
| `reel-*` | `reels.py` | four of the organisation's photographs, 1.224 : 1, each .61 of its frame or more |
| `still-*` | `stills.py` | what the page itself draws at each of its five stops, for who has no script, no WebGL 2, or asks for less motion |

**The stage** is one scene in Blender (`pip install bpy`; everything in metres, the middle of the sheet the origin), made of modules:
`stage.py` the sheet and what holds it, `chairs.py`, `projector.py`, `extras.py` the bulbs, the blanket and the plane; `crop.py` says what part
of the view each layer holds. `scene.py` renders one layer in one light at a time: the last sun, the sky from all round, what the sheet gives
back while there is a picture on it, the bulbs, the projector's lamp; and what colour everything is. The page mixes them, so the stage can be
given any hour and any picture. `ray` is where on the film each place of the sheet is lit from: the projector stands to one side and the
cloth is not quite flat, so the picture lies on it and not over it.

The sheet has no pleats and no creases: *"the stretch marks in the cloth do not look nice or natural, don't put them in"* (23 December).
`cloth.py` lets it hang, `smooth.py` leaves of that how it hangs between its pegs, and `sheet.npy` is the result.

The projector's reels are rendered without their five holes; the page cuts them (`REELS` in `about.js`), as far round as the film has gone.

Numbers that stand as text in `about.js` and are printed by the scripts: `RIDGE` (`valley.py`), the height of the ridge every 50 px of the
photograph, which is where the words set and rise; `LAMPS` (`lamps.py`), 294 places where a house stands: the lamps that come on; `BULBS`,
`REELS` and `LENS` (`scene.py`, in shares of the layer and in metres), `FILM`, `CROP` and `RAY` (`pack.py`). A lamp is only ever put where the
photograph has a house (its roof or its wall, by their colours, within the villages); on a hill a rock looks like one, so the hills have none.

In the order they are run (the renders take an hour and a half on two cores):

```
python valley.py <repo> public/v2/about
python lamps.py <repo>
python reels.py <repo> public/v2/about
python cloth.py -- hung.npy .026 7 && python smooth.py hung.npy sheet.npy          # only to hang it anew
for j in "sun 40" "sky 24" "beam 32" "bulbs 32" "mask 16"; do set -- $j; python scene.py -- rig $1 <renders>/rig-$1.png 2100 $2; done
python scene.py -- rig ray <renders>/rig-ray.exr 1050 16
for j in "sun 40" "sky 24" "screen 48" "bulbs 24" "dye 16"; do set -- $j; python scene.py -- rows $1 <renders>/rows-$1.png 2400 $2; done
for j in "sun 64" "sky 40" "screen 64" "lamp 64" "dye 16"; do set -- $j; python scene.py -- projector $1 <renders>/projector-$1.png 1160 $2; done
python pack.py <renders> public/v2/about        # needs OpenEXR
python stills.py <raw> public/v2/about          # <raw>: the page at ?still=0..4 without its words, see the script
```
