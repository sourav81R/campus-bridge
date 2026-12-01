import { test, expect } from "@playwright/test";

test("shortlisted colleges can be compared side by side and persist", async ({
  page,
}) => {
  await page.goto("/colleges");
  const hearts = page.locator(".card-shortlist");
  await hearts.nth(0).click();
  await hearts.nth(1).click();
  await expect(page.locator(".shortlist-count")).toHaveText("2");
  await page.locator(".shortlist-bar").getByRole("link").click();
  await expect(page).toHaveURL(/\/compare$/);
  await expect(page.locator(".compare-table thead th")).toHaveCount(2);
  await page.reload();
  await expect(page.locator(".compare-table thead th")).toHaveCount(2);
  await page.locator(".compare-remove").first().click();
  await expect(page.locator(".compare-table thead th")).toHaveCount(1);
});

test("directory filters are shareable and search covers programmes", async ({
  page,
}) => {
  await page.goto("/colleges?category=Pharmacy");
  await expect(page.locator(".college-card")).toHaveCount(2);
  await page.goto("/colleges");
  await page.getByPlaceholder("Search a college or location").fill("Pharm");
  await expect(page).toHaveURL(/q=Pharm/);
  expect(await page.locator(".college-card").count()).toBeGreaterThanOrEqual(2);
});

test("the budget planner hands its estimate to the enquiry form", async ({
  page,
}) => {
  await page.goto("/");
  const planner = page.locator(".planner-card");
  const inputs = planner.locator("input");
  await inputs.nth(0).fill("90000");
  await inputs.nth(2).fill("40000");
  await planner.getByRole("combobox").selectOption("4");
  await expect(planner.locator(".planner-results dd").first()).toHaveText(
    /1,30,000/,
  );
  await planner.getByRole("link").click();
  await expect(page).toHaveURL(/\/contact\?annual=130000&years=4/);
  await expect(page.getByLabel("Tell us about your plans")).toHaveValue(
    /1,30,000 per year .*5,20,000 over 4 years/,
  );
});

test("FAQ answers expand and search engines get a sitemap", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const question = page.locator(".faq-item button").nth(1);
  await question.click();
  await expect(question).toHaveAttribute("aria-expanded", "true");
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/colleges/narula");
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /admin",
  );
});
