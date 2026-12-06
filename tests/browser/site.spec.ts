import { test, expect } from "@playwright/test";
test("public pages render, campus images load, search and filters work", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Your future deserves the right campus.",
    }),
  ).toBeVisible();
  await expect(page.locator(".hero-stage-photo.is-active img")).toBeVisible();
  await expect
    .poll(() =>
      page
        .locator(".hero-stage-photo.is-active img")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  await page
    .getByRole("link", { name: "Explore colleges", exact: true })
    .click();
  await expect(page.locator(".college-card")).toHaveCount(11);
  await page.getByPlaceholder("Search a college or location").fill("Narula");
  await expect(page.locator(".college-card")).toHaveCount(1);
  await page.locator(".college-card").click();
  await expect(page).toHaveURL(/\/colleges\/narula$/);
  await expect(
    page.getByRole("heading", {
      name: "Narula Institute of Technology",
      exact: true,
    }),
  ).toBeVisible();
  await page.goBack();
  await page.getByPlaceholder("Search a college or location").fill("");
  await page
    .getByRole("combobox", { name: "All study areas" })
    .selectOption("Pharmacy");
  await expect(page.locator(".college-card")).toHaveCount(2);
  await page.goto("/gallery");
  expect(await page.locator(".gallery-photo").count()).toBeGreaterThan(11);
  await page.locator(".gallery-photo").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/about");
  await expect(
    page.getByRole("heading", { name: "Big dreams deserve clear guidance." }),
  ).toBeVisible();
});
test("mobile navigation and no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Contact" })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Your next chapter starts with a conversation.",
    }),
  ).toBeVisible();
  for (const route of [
    "/",
    "/about",
    "/colleges",
    "/gallery",
    "/contact",
    "/admin",
    "/colleges/narula",
  ]) {
    await page.goto(route);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});
test("an unavailable enquiry service shows a form error", async ({ page }) => {
  await page.route("**/api/enquiries", (route) =>
    route.fulfill({
      status: 503,
      json: { error: "The service is unavailable. Please try again later." },
    }),
  );
  await page.goto("/contact?college=narula");
  await expect(page.getByLabel("Interested college")).toHaveValue("narula");
  await page.getByLabel("Your name").fill("Test Student");
  await page.getByLabel("Phone number").fill("9876543210");
  await page.getByLabel("Email address").fill("test@example.com");
  await page
    .getByLabel("Tell us about your plans")
    .fill("I would like to understand admission eligibility.");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send my enquiry" }).click();
  // The admin-editable message for an unavailable service.
  await expect(page.locator(".form-error")).toContainText(
    "Unable to send your enquiry",
  );
  await expect(
    page.getByRole("heading", { name: "Thank you for reaching out." }),
  ).toHaveCount(0);
});
test("anonymous admin access is denied and malformed enquiry is rejected", async ({
  request,
}) => {
  for (const path of ["/api/admin/content", "/api/admin/enquiries"]) {
    const res = await request.get(path);
    expect(res.status()).toBe(401);
  }
  expect((await request.put("/api/admin/content", { data: {} })).status()).toBe(
    401,
  );
  expect((await request.post("/api/admin/images", { data: {} })).status()).toBe(
    401,
  );
  expect(
    (
      await request.post("/api/enquiries", { data: { name: "Invalid" } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/enquiries", {
        headers: { origin: "https://other.example" },
        data: {},
      })
    ).status(),
  ).toBe(403);
});
