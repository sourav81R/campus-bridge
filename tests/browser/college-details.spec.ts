import { test, expect } from "@playwright/test";
import { seedContent } from "../../src/lib/seed";
test("home cards and direct college links open durable detail pages", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.locator(".college-card").first().click();
  await expect(page).toHaveURL(/\/colleges\/jis-college$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "JIS College of Engineering",
  );
  await page.reload();
  await expect(page).toHaveTitle(/JIS College of Engineering/);
  for (const college of seedContent.colleges) {
    const response = await request.get(`/colleges/${college.id}`);
    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("college-detail-page");
  }
  expect((await request.get("/colleges/not-a-real-campus")).status()).toBe(404);
});
test("album navigation works with thumbnails, keyboard, escape and focus restoration", async ({
  page,
}) => {
  await page.goto("/colleges/narula");
  const opener = page.locator(".campus-main-photo");
  await opener.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".campus-viewer-controls p")).toContainText(
    "1 /",
  );
  await dialog.getByRole("button", { name: "Next photograph" }).click();
  await expect(dialog.locator(".campus-viewer-controls p")).toContainText(
    "2 /",
  );
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.locator(".campus-viewer-controls p")).toContainText(
    "1 /",
  );
  await dialog
    .getByRole("button", { name: "Show campus photograph 3" })
    .click();
  await expect(dialog.locator(".campus-viewer-controls p")).toContainText(
    "3 /",
  );
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});
test("search finds specialisations and carries the selected programme into the enquiry", async ({
  page,
}) => {
  await page.goto("/colleges/narula");
  const search = page.getByRole("textbox", {
    name: "Search a stream or specialisation",
  });
  await search.fill("Artificial Intelligence");
  await expect(page.locator(".programme-group h3")).toHaveText(
    "Computer Science and Engineering (CSE)",
  );
  await expect(page.locator(".branch-list li")).toHaveCount(1);
  await page.locator(".branch-list li a").click();
  await expect(page).toHaveURL(/\/contact\?college=narula/);
  await expect(page.getByLabel("Interested college")).toHaveValue("narula");
  await expect(page.getByLabel("Tell us about your plans")).toHaveValue(
    /B.Tech.*Artificial Intelligence/,
  );
  await page.goBack();
  await search.fill("no-programme-xyz");
  await expect(
    page.getByText(
      "No programmes match your search. Try another course or specialisation.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear search", exact: true })
    .last()
    .click();
  await expect(
    page
      .locator(".programme-group h3")
      .filter({ hasText: "Electronics and Communication Engineering (ECE)" })
      .first(),
  ).toBeVisible();
  await expect(page.locator('main a[href^="https://"]')).toHaveCount(0);
});
test("detail page remains usable at narrow widths", async ({ page }) => {
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/colleges/surtech");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("navigation", { name: "College sections" })
      .getByRole("link", { name: "Streams & sub-streams" })
      .click();
    await expect(page).toHaveURL(/#programmes$/);
    await expect(page.locator("#programmes h2")).toBeInViewport();
  }
});
