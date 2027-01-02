import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("a kept line comes back the next day, then later", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 2, 10));
  await page.goto("/commonplace");
  await expect(page.getByText("Nothing kept yet.")).toBeVisible();
  await page.goto("/");
  await page.locator(".startrow h3 a").first().click();
  await page.getByLabel("Add a highlight").fill("A line worth keeping.");
  await page.getByRole("button", { name: "Keep this line" }).click();
  await page.getByRole("link", { name: "Kept lines" }).click();
  await expect(page.getByText("Nothing is due today.")).toBeVisible();
  await expect(page.getByText("1 line from 1 reading")).toBeVisible();

  await page.clock.setFixedTime(new Date(2027, 0, 3, 10));
  await page.reload();
  const today = page.getByRole("region", { name: /Worth seeing again/ });
  await expect(today.getByText("A line worth keeping.")).toBeVisible();
  await today.getByRole("button", { name: "I know this one" }).click();
  await expect(today.getByText("That’s today’s lines.")).toBeVisible();

  await page.clock.setFixedTime(new Date(2027, 0, 5, 10));
  await page.reload();
  await expect(today.getByText("Nothing is due today.")).toBeVisible();
  await page.clock.setFixedTime(new Date(2027, 0, 6, 10));
  await page.reload();
  await expect(today.getByText("A line worth keeping.")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save as Markdown" }).click();
  expect(await readFile(await (await download).path(), "utf8")).toContain("> A line worth keeping.");
  await page.getByLabel("Search what you kept").fill("zebra");
  await expect(page.getByText("0 readings match")).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/commonplace.png" });
});
