import { test, expect } from "@playwright/test";
import { year } from "./calendar.js";
import { daysInYear } from "../../src/calendar.js";

test.use({ timezoneId: "America/Los_Angeles" });

const leapYear = daysInYear(year) === 366;
for (const [instant, monthDay, dayIndex] of [
  ["2032-11-14T02:30:00Z", "11-13", leapYear ? "317" : "316"],
  ["2031-01-01T02:30:00Z", "12-31", leapYear ? "365" : "364"],
  [
    "2028-02-29T20:00:00Z",
    leapYear ? "02-29" : "02-28",
    leapYear ? "59" : "58",
  ],
  ["2028-03-01T20:00:00Z", "03-01", leapYear ? "60" : "59"],
]) {
  const date = `${year}-${monthDay}`;
  test(`opens on local month/day ${date} when the clock is ${instant}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(instant));
    await page.goto("/");
    await expect(page.locator("#date-input")).toHaveValue(date);
    await expect(page.locator("#timeline")).toHaveValue(dayIndex);
    await expect(page.locator("#map")).toHaveAttribute("data-date", date, {
      timeout: 30000,
    });
  });
}
