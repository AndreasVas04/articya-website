# The pictures of FAQ

`public/v2/faq/` is a strip of paper folded as a concertina, pegged to a twine under an oak, the questions written on it by the hand of
home's postcards, and each answer in the fold under its question. The paper is the page's own elements and moves as such (`faq.js`);
these are the pictures it is made of.

| file | made by | from |
|---|---|---|
| `oak-w-*`, `oak-d-*`, `oak-m-*` | `oak.py` | IMG_4721, on no other page of the rebuild: from under an oak, over a valley with a village in it, two cows coming by. As it is, in less light: the title's side is in the tree's shade, the day is where the paper hangs. `w`: its rows from 1000 on, for windows of 27 : 20 or wider with the words beside the paper; `d`: all of it, for the other wide ones; `m`: its right half down to row 3230, for phones |
| `paper.webp` | `paper.py` | a tile that meets itself on every side: the mottle and the fibres of the sheet, no light in it. Each fold has its own light from `faq.css` |

The twine and the pegs are home's (`public/v2/gain/`).

The photograph is 3024 px wide. A 1695 px window at 2x asks for 3390 of them, 1.12 for each there is; the screen of a MacBook Air shows
2560, so none is drawn larger than it was taken there. It was taken over IMG_4599 (a mossy wood, 3689 px wide and unused too), which
was tried first and is moved: at the size of a page its leaves are streaks.

```
python oak.py <repo> public/v2/faq
python paper.py public/v2/faq
```
