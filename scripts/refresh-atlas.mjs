import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { daysInYear, usDaylightSavingDates } from "../src/calendar.js";

const current = JSON.parse(readFileSync("public/atlas/manifest.json")).year;
const target = process.argv[2] ?? String(new Date().getUTCFullYear());
if (!/^\d{4}$/.test(target) || Number(target) < current)
  throw Error(`Choose a four-digit atlas year of ${current} or later.`);
const year = Number(target);
if (year === current) {
  console.log(`The atlas already covers ${year}.`);
  process.exit(0);
}

const { start, end } = usDaylightSavingDates(year);
const dayOfMonth = (date) => Number(date.slice(-2));
const replacements = [
  [/for every day of \d{4}\./, `for every day of ${year}.`],
  [/min="\d{4}-01-01"/, `min="${year}-01-01"`],
  [/max="\d{4}-12-31"/, `max="${year}-12-31"`],
  [
    /id="timeline" type="range" min="0" max="\d+"/,
    `id="timeline" type="range" min="0" max="${daysInYear(year) - 1}"`,
  ],
  [
    /time at a location\. The map covers the contiguous United States in\s+\d{4}\./,
    `time at a location. The map covers the contiguous United States in ${year}.`,
  ],
  [
    /Daylight saving time starts on March \d+ and ends on November \d+ in\s+\d{4}\./,
    `Daylight saving time starts on March ${dayOfMonth(start)} and ends on November ${dayOfMonth(end)} in ${year}.`,
  ],
];
let page = readFileSync("index.html", "utf8");
for (const [pattern, replacement] of replacements) {
  if (!pattern.test(page))
    throw Error(`Could not find atlas calendar text matching ${pattern}.`);
  page = page.replace(pattern, replacement);
}
page = await format(page, { filepath: "index.html" });

const result = spawnSync("npm", ["run", "generate:atlas", "--", target], {
  stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
writeFileSync("index.html", page);
