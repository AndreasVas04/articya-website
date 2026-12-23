// The words of the site are the organisation's own and are frozen: this compares what each page of the export says, its title and description
// too, with scripts/text/, character for character, and the questions in the FAQ's schema with the ones the page shows.
//   node scripts/verify-text.mjs           after a build
//   node scripts/verify-text.mjs --write   once a change of words has been decided: writes scripts/text/ anew
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const pages = { home: "index.html", about: "about/index.html", faq: "faq/index.html", contact: "contact/index.html", "not-found": "404.html" };
const write = process.argv.includes("--write");
const named = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", copy: "©", nbsp: "\u00a0", ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };
const plain = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => named[n] ?? m);
const block = /<\/?(?:p|h\d|li|ul|div|section|header|footer|main|nav|details|summary|br)\b[^>]*>/gi;
const text = (html) => plain(html.replace(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>/gi, "").replace(block, "\n").replace(/<[^>]+>/g, ""))
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);

let wrong = 0; const counts = [];
mkdirSync("scripts/text", { recursive: true });
for (const [name, file] of Object.entries(pages)) {
  const html = readFileSync(`out/${file}`, "utf8"), body = text(html.slice(html.indexOf("<body")));
  const says = [plain(html.match(/<title>([^<]*)/)[1]), plain(html.match(/<meta name="description" content="([^"]*)/)[1]), "", ...body].join("\n") + "\n";
  counts.push(`${name} ${body.join(" ").length}`);
  if (write) writeFileSync(`scripts/text/${name}.txt`, says);
  const was = readFileSync(`scripts/text/${name}.txt`, "utf8");
  if (was !== says) {
    wrong++; const a = was.split("\n"), b = says.split("\n"), i = a.findIndex((l, k) => l !== b[k]);
    console.error(`verify:text: ${name} has changed, line ${i + 1}\n  was  ${a[i]}\n  is   ${b[i]}`);
  }
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(json); if (data["@type"] !== "FAQPage") continue;
    for (const q of data.mainEntity) for (const s of [q.name, q.acceptedAnswer.text]) if (!body.includes(s)) { wrong++; console.error(`verify:text: ${name}'s schema says what the page does not: ${s}`); }
  }
}
if (wrong) process.exit(1);
console.log(`verify:text: as frozen (${counts.join(", ")}).`);
