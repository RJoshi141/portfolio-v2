// Saves my GitHub contribution graph (the last year) to src/next/data/github.json, so the Work
// page can draw it in its own colours without calling GitHub from the browser.
// Runs before every build; if GitHub can't be reached, the last saved graph is kept.
import { writeFileSync } from "node:fs";

const USER = "RJoshi141";
const OUT = new URL("../src/next/data/github.json", import.meta.url);

try {
  const res = await fetch(`https://github.com/users/${USER}/contributions`, { headers: { "User-Agent": "portfolio-build" } });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  const html = await res.text();

  // each day is a cell with its date and level (0 to 4); its count is in the tooltip linked by id
  const counts = {};
  for (const [, id, text] of html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
    const n = text.match(/^([\d,]+) contribution/);
    counts[id] = n ? Number(n[1].replace(/,/g, "")) : 0;
  }
  const days = [];
  for (const [td] of html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)) {
    const date = td.match(/data-date="([^"]+)"/)?.[1];
    const level = Number(td.match(/data-level="(\d)"/)?.[1] ?? 0);
    const id = td.match(/\bid="([^"]+)"/)?.[1];
    if (date) days.push([date, level, counts[id] ?? 0]);
  }
  days.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (days.length < 300) throw new Error("couldn't read the graph");

  const total = Number(html.match(/([\d,]+)\s+contributions\s+in the last year/)?.[1]?.replace(/,/g, "") ?? days.reduce((s, d) => s + d[2], 0));
  writeFileSync(OUT, JSON.stringify({ user: USER, total, updated: new Date().toISOString().slice(0, 10), days }) + "\n");
  console.log(`github graph: ${total} contributions, ${days.length} days`);
} catch (e) {
  console.warn(`github graph: kept the last saved one (${e.message})`);
}
