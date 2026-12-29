import { expect, test } from "@playwright/test";

const KEY = "krr.shelf.v1";

test("save from another page, edit it, then take it off the shelf", async ({ page, context }) => {
  await page.goto("/add");
  await page.getByText("Save from any page").click();
  const href = await page.getByText("Save to Reading Room").getAttribute("href");
  expect(href).toMatch(/^javascript:/);

  // Stand in for an essay on another site, then run the bookmark there.
  await context.route("https://essays.example/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<title>Fallback</title><meta property="og:title" content="On Quiet &amp; Noise"><meta name="author" content="Ada Example">
        <meta property="og:site_name" content="Essays"><meta property="article:published_time" content="2021-03-04"><p>Hello</p>`,
    }),
  );
  await page.goto("https://essays.example/quiet");
  const popup = context.waitForEvent("page");
  await page.evaluate((code) => { (0, eval)(code); }, decodeURIComponent(href!.replace("javascript:", "")));
  const room = await popup;
  await expect(room.getByLabel("Title")).toHaveValue("On Quiet & Noise");
  await expect(room.getByLabel("Author")).toHaveValue("Ada Example");
  await expect(room.getByLabel("Year")).toHaveValue("2021");
  await expect(room.getByLabel("Link to the original")).toHaveValue("https://essays.example/quiet");
  await room.getByRole("button", { name: "Put it on the shelf" }).click();
  await expect(room.getByRole("heading", { level: 1 })).toHaveText("On Quiet & Noise");

  await room.getByRole("link", { name: "Edit details" }).click();
  await room.getByLabel("Title").fill("On Quiet");
  await room.getByRole("button", { name: "Save changes" }).click();
  await expect(room.getByRole("heading", { level: 1 })).toHaveText("On Quiet");

  room.on("dialog", (dialog) => dialog.accept());
  await room.getByRole("button", { name: "Remove from the shelf" }).click();
  await expect(room).toHaveURL(/\/$/);
  expect(await room.evaluate((key) => JSON.parse(localStorage.getItem(key)!).customReadings, KEY)).toEqual([]);
});

test("notes survive a reload and reach another open tab", async ({ page, context }) => {
  await page.goto("/");
  await page.locator(".startrow h3 a").first().click();
  await page.waitForURL(/\/reading\//);
  const other = await context.newPage();
  await other.goto(page.url());
  await page.getByPlaceholder("Add a marginal note…").fill("Read this twice.");
  await expect(other.getByPlaceholder("Add a marginal note…")).toHaveValue("Read this twice.");
  await page.reload();
  await expect(page.getByPlaceholder("Add a marginal note…")).toHaveValue("Read this twice.");
  await expect(page.getByRole("button", { name: "Remove from the shelf" })).toHaveCount(0);
});

test("a shelf that cannot be read is kept aside", async ({ page }) => {
  await page.addInitScript((key) => {
    if (!sessionStorage.seen) localStorage.setItem(key, "{broken");
    sessionStorage.seen = "1";
  }, KEY);
  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "A copy of it was kept" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("krr.shelf.unreadable"))).toBe("{broken");
});

test("shelf and form fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/", "/add"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});
