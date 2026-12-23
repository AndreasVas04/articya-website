// What is left to do once `next build` has written out/ - every build runs it. The pages themselves are public/, as they are.
//  - 404.html is the site's own page (public/404.html), not the framework's.
//  - public/images/ is where the photographs are kept, for the tools that cut the site's pictures out of them (design/rebuild/tools). No page
//    asks for one, so they do not go up: only the card that is shown where a link is shared.
//  - the pages' addresses for search and sharing name the production domain. A project served from another gets that one.
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";

copyFileSync("public/404.html", "out/404.html");
rmSync("out/404", { recursive: true, force: true });

const keep = new Set(["og.jpg"]);
for (const name of readdirSync("out/images")) if (!keep.has(name)) rmSync(`out/images/${name}`, { recursive: true, force: true });

const here = "https://articya.vercel.app", host = process.env.VERCEL_PROJECT_PRODUCTION_URL, site = host ? `https://${host}` : here;
if (site !== here) for (const f of ["index.html", "about/index.html", "faq/index.html", "contact/index.html"]) writeFileSync(`out/${f}`, readFileSync(`out/${f}`, "utf8").replaceAll(here, site));
console.log(`postexport: 404 in place, photographs left out, addresses at ${site}.`);
