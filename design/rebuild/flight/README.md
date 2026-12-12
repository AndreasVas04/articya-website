# The flight

The film between the hero and "What we do" (public/v2/film.js, FLIGHT). Its first frame is a sea of cloud under the
hero's own sky, with the horizon where the photograph's horizon is as the lift-off starts (6.2% of the height on a
1080 x 1920 window, 11.4% on 1920 x 1080). Its last frame is our own render of the seam: high over the eastern
Mediterranean by day, looking north-west, Cyprus whole in the lower part of the frame and the curve of the Earth near
the top (`?film=0.84` on 1080 x 1920, `?film=0.94` on 1920 x 1080, the page's text hidden; SEAM in film.js).

- `last-m.jpg`, `last-d.jpg`: the seam, rendered, for the video model's last frame.
- `first-m.jpg`, `first-d.jpg`: the first frames, a sea of cloud from Nano Banana Pro (Weave), cut so the horizon
  lands at 6.2% and 11.4% of the height and the sky brought to the photograph's (RGB 166, 187, 225) by a gain per
  channel that fades out under the horizon. Nothing of the photograph is in them.

## The films

Kling First & Last Frame (Weave), 5 s at 24 fps, 122 frames each, from the frames above as they are at commit
`2bc7aba` (raw GitHub addresses, so a run can be repeated on exactly the same pictures). One film for a window taller
than wide (`m`, 1080 x 1920) and one for the rest (`d`, 1920 x 1080). `tools/flight.py` turns each into the frames the
page plays (`public/v2/flight/m`, 720 x 1280, 4.0 MB; `public/v2/flight/d`, 1600 x 900, 5.9 MB) and prints FLIGHT's
entry, the spacing table included.

Prompt:

> One continuous aerial shot. The camera rises steadily from just above a sea of white clouds in bright daylight,
> higher and higher into the upper atmosphere. As it climbs, the cloud layer far below slowly thins into scattered
> wisps and fades away, revealing the deep blue Mediterranean Sea and the island of Cyprus with the coast of Turkey
> beyond it; the horizon curves and the dark blue of space appears above a thin band of atmosphere. Smooth, slow,
> continuous camera motion, no cuts, photorealistic, natural daylight.

Negative: tear, crack, split, slit, hole in clouds, cut, flicker, second island, duplicate land, morphing coastline,
dark storm clouds, text, people, aircraft, birds, lens flare, wobble.

How each film's ends lie on the frames it was given (mean absolute difference, 0–255): `m` 1.43 and 2.07, `d` 1.30
and 1.83.

The phone's film is the second of three takes of this prompt: the first let the cloud over Anatolia go see-through
(frames 76–88), a third asked for the deck to "break up" and flew into the cloud instead. Veo 3.1 (twice) and
Seedance 2.5 were tried first and are not used; what each did, and the rules drawn from them, are in the project's
notes on the Weave models.
