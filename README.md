# ArtiCYa

Website for ArtiCYa, a Cyprus-based Erasmus+ youth organisation. Static site,
built and deployed on Vercel.

**Live:** https://articya.vercel.app/

<p align="center">
  <img src="docs/screenshots/desktop-hero.webp" width="100%" alt="Home at 1440x900: We are ArtiCYa, over a valley" />
</p>
<p align="center">
  <img src="docs/screenshots/about.webp" width="32.6%" alt="About: an open-air cinema at dusk" />
  <img src="docs/screenshots/faq.webp" width="32.6%" alt="FAQ: a strip of paper hung under an oak" />
  <img src="docs/screenshots/contact.webp" width="32.6%" alt="Contact: a letter in a village lane at dusk" />
</p>

## What it does

- **Home** is one film in six stops. A scroll is one step: up from the valley
  through the clouds to Europe at night, down into Cyprus, across two
  postcards and a twine of photographs, to a road by a lake.
- **About** is an evening at an open-air cinema. Each scroll lets a
  handwritten sheet fall, and the film moves on to its next photograph.
- **FAQ** is a strip of paper folded as a concertina under an oak; a question
  opens the fold beneath it.
- **Contact** is a letter that arrives as a paper plane and unfolds. Pressing
  the address folds it again and posts it.
- The people and the places in it are the organisation's own photographs.

## How it is made

- **Plain HTML, CSS and JavaScript modules**, no framework in the browser:
  the pages in `public/` are served as they are written.
- **WebGL**, written for each scene: `film.js`, `gain.js` and `start.js` for
  home, `about/about.js`, `contact/contact.js`. Nothing is drawn while
  nothing moves.
- **Next.js 15.5** as the build: a static export, with the sitemap,
  `robots.txt` and `llms.txt` generated from one address (`lib/site.ts`).
- **Vercel**: production from `main`, a preview for every other branch. The
  old GitHub Pages address redirects to the same page here.

## Engineering notes

- **It answers in the frame it is asked.** What a scroll moves starts in the
  next frame, in both directions; what surrounds it follows at its own pace.
- **The words are HTML.** They can be selected, copied, found and read aloud,
  also where a canvas shows them moving.
- **It stands without any of it.** Without script, without WebGL, or with
  reduced motion asked for, each page is its own pictures and words, laid out.
- **Pictures are decoded off the page** in workers and go to the graphics
  card in 1 MB strips, one a frame, so loading never holds up a movement.
- **`svh` and `lvh`, never bare `vh`.** Phone browsers show less than the
  whole screen. On an iPhone the pictures also run on beneath Safari's bars.
- **Contrast** is measured at the letters themselves on the rendered page:
  4.5:1 or more for text, 3:1 for titles.

## Run locally

```bash
npm install
npm run dev          # the pages as they are, http://localhost:3000 (needs Python 3)
npm run build        # the export that goes up, in out/
```

Every build ends with two checks:

```bash
npm run verify:files   # every file and page that the site names is there
npm run verify:text    # the words are the frozen ones, scripts/text/
```

## Where things are

| | |
|---|---|
| `public/` | the site: `index.html`, `about/`, `faq/`, `contact/`, `404.html`, and what they use |
| `public/images/` | the organisation's photographs, for the tools; they are not deployed |
| `design/rebuild/BRIEF.md` | how the site is designed, and every decision about it |
| `design/rebuild/tools/` | what makes the site's pictures out of the photographs |
| `design/*.md` | notes on the previous site (July to December 2026), and on grading the photographs |

## Photography

All photographs, the logo and site copy are ArtiCYa's own, © ArtiCYa, and
are not licensed for reuse. See [LICENSE](LICENSE) for what the MIT grant
below covers and what it excludes.

## Author

**Andreas Vasileiou** — [github.com/AndreasVas04](https://github.com/AndreasVas04)
