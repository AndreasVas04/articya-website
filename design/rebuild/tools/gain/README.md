# What "What you gain" is made of

`public/v2/gain.js` draws "What you gain"; these make the pictures it draws with (`public/v2/gain/`).

| file | from | made by |
|---|---|---|
| `near-` `far-` `sky-{d,m}.webp` | IMG_3004, parted in three | `land.py`, with `mattes/` |
| `shot-*{,-m}.webp` | `home-youth`, `hero-3`, `home-training`, `hero-1` | `shots.py`: the crop and the size, nothing else |
| `twine.webp` `pegs.webp` `knot.webp` `shade.webp` | renders of modelled objects (Blender, Cycles) | `props.sh`: `twine.py`, `peg.py`, `knot.py` under `light.py`, then `pack.py` |
| `relief.webp` | worked out | `relief.py` |
| `still-{d,m}.webp` | the landscape at rest, as `gain.js` draws it | `stills.mjs` |

Everything rendered stands in the photograph's own light (`light.py`): the sun at the left, a third of the way up, a
little on our side. The scale is one throughout: a photograph's picture is 108 mm high, the twine 3 mm thick, a peg 30 mm.

**The mattes** (22 Dec 2026). The land against the sky: a depth estimate finds the ridge, the strongest step from sky
to land beside it places it per column, closed-form matting (`pymatting`) solves the edge. The near plants: first from
the depth estimate, then at the needle, by colour: sunlit needles are yellow-green, everything behind them blue-green,
and where green begins depends on what lies behind (dark wood in the middle, blue water and hazy rock at the right); a
guided filter carries the photograph's full-size light into it, since the file keeps colour at half size; the edges
solved again by closed-form matting in a band round that; one bush that stands behind the small pine taken off;
pinholes filled. Laid together at rest the three differ from the photograph by more than 8 levels in 0.5 % of its
pixels.

The files on the page went once through a lossy copy before their last encoding, so a new run differs from them by 1 to 3
levels of 255; the mattes are the same to the bit.
