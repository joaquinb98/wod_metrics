import { expect, test, type Page } from "@playwright/test";

const userEmail = process.env.E2E_USER_A_EMAIL;
const userPassword = process.env.E2E_USER_A_PASSWORD;
const hasAuthCreds = Boolean(userEmail && userPassword);

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(userEmail!);
  await page.getByLabel("Password").fill(userPassword!);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe("auth flow", () => {
  test.skip(!hasAuthCreds, "Set E2E_USER_A_EMAIL and E2E_USER_A_PASSWORD to run auth E2E tests.");

  test("redirects unauthenticated users to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login(\?redirectTo=%2Fdashboard)?$/);
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  });

  test("logs in and signs out from avatar menu", async ({ page }) => {
    await login(page);

    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  });
});
