import { expect, test, type Page } from "@playwright/test";

const userAEmail = process.env.E2E_USER_A_EMAIL;
const userAPassword = process.env.E2E_USER_A_PASSWORD;
const userBEmail = process.env.E2E_USER_B_EMAIL;
const userBPassword = process.env.E2E_USER_B_PASSWORD;
const hasIsolationCreds = Boolean(userAEmail && userAPassword && userBEmail && userBPassword);

async function loginAs(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("button", { name: "Open user menu" })).toBeVisible();
}

async function signOut(page: Page) {
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}

test.describe("multi-user isolation", () => {
  test.skip(
    !hasIsolationCreds,
    "Set E2E_USER_A_EMAIL/E2E_USER_A_PASSWORD and E2E_USER_B_EMAIL/E2E_USER_B_PASSWORD."
  );

  test("user B cannot see user A exercise", async ({ page }) => {
    const exerciseName = `Isolation E2E ${Date.now()}`;

    await loginAs(page, userAEmail!, userAPassword!);
    await page.goto("/exercises");
    await page.getByLabel("Name").fill(exerciseName);
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("link", { name: exerciseName })).toBeVisible();
    await signOut(page);

    await loginAs(page, userBEmail!, userBPassword!);
    await page.goto("/exercises");
    await expect(page.getByRole("link", { name: exerciseName })).toHaveCount(0);
  });
});
