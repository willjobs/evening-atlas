import { readFileSync } from "node:fs";
import { daysInYear } from "../../src/calendar.js";

export const { year } = JSON.parse(
  readFileSync(new URL("../../public/atlas/manifest.json", import.meta.url)),
);
export const lastDayIndex = daysInYear(year) - 1;
