import { test, expect } from "@playwright/test";
import { year } from "./calendar.js";
import { PNG } from "pngjs";
import { usDaylightSavingDates } from "../../src/calendar.js";
import { localSunset } from "../../src/sunset.js";

const locations = [
  [-92.5, 41.8],
  [-93, 39.3],
  [-92.5, 35.5],
  [-92.5, 31.5],
];
const bandColors = [
  [109, 88, 122],
  [156, 113, 131],
  [200, 137, 125],
  [223, 171, 117],
  [239, 207, 130],
  [255, 240, 173],
];
test("draws the Central time bands around the spring clock change", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.clock.setFixedTime(new Date(`${year}-03-01T12:00:00Z`));
  await page.goto("/");
  await expect(page.locator("#map")).toHaveAttribute(
    "data-date",
    `${year}-03-01`,
    { timeout: 30000 },
  );
  await page.evaluate(async () => {
    const { map } = await import(
      document.querySelector('script[src*="/src/main.js"]').src
    );
    map.stop();
    map.jumpTo({ center: [-98.5, 38.5], zoom: 2.05 });
    if (!map.loaded())
      await new Promise((resolve) => map.once("idle", resolve));
  });
  const { start } = usDaylightSavingDates(year);
  const previousDay = new Date(Date.parse(start) - 86400000)
    .toISOString()
    .slice(0, 10);
  for (const date of [previousDay, start, previousDay]) {
    await page.locator("#date-input").fill(date);
    await page.locator("#date-input").dispatchEvent("change");
    await expect(page.locator("#map")).toHaveAttribute("data-date", date, {
      timeout: 15000,
    });
    const points = await page.evaluate(async (locations) => {
      const { map } = await import(
        document.querySelector('script[src*="/src/main.js"]').src
      );
      const rect = document.querySelector("#map").getBoundingClientRect();
      return locations.map((lnglat) => {
        const point = map.project(lnglat);
        return {
          x: Math.floor(rect.x + point.x) - 1,
          y: Math.floor(rect.y + point.y) - 1,
        };
      });
    }, locations);
    const image = PNG.sync.read(await page.screenshot({ scale: "css" }));
    for (const [index, point] of points.entries()) {
      const [lon, lat] = locations[index];
      const { time } = localSunset(date, "America/Chicago", lat, lon);
      const hour = Number(
        new Intl.DateTimeFormat("en-US", {
          timeZone: "America/Chicago",
          hour: "numeric",
          hourCycle: "h23",
        }).format(time),
      );
      const color = bandColors[Math.max(0, Math.min(5, hour - 16))];
      let matches = 0;
      for (let y = point.y; y < point.y + 3; y++)
        for (let x = point.x; x < point.x + 3; x++) {
          const index = (y * image.width + x) * 4;
          if (color.every((v, c) => Math.abs(image.data[index + c] - v) <= 3))
            matches++;
        }
      expect(
        matches,
        `${date} at ${JSON.stringify(point)} must have the correct fill when presented`,
      ).toBeGreaterThanOrEqual(4);
    }
  }
});
