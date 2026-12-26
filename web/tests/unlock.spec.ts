import { expect, type Page, test } from "@playwright/test";
import { answerUnlock, asSampleStudent, fakePhone, phoneCalls } from "./phone";

const navigation = (page: Page) => page.getByRole("navigation", { name: "Main" });

async function lockedAgain(page: Page) {
  await asSampleStudent(page);
  await page.evaluate(() => localStorage.setItem("edunest.unlock.v1", "on"));
  await page.reload();
}

test("a locked EduNest shows nothing until the phone says yes", async ({ page }) => {
  await fakePhone(page);
  await lockedAgain(page);
  await expect(page.getByRole("heading", { name: "Unlock EduNest" })).toBeVisible();
  await expect(navigation(page)).toHaveCount(0);
  expect(await phoneCalls(page)).toEqual(["unlock"]);
  await answerUnlock(page, "yes");
  await expect(navigation(page)).toBeVisible();
});

test("a refused check can be tried again or signed out", async ({ page }) => {
  await fakePhone(page);
  await lockedAgain(page);
  await answerUnlock(page, "no");
  await page.getByRole("button", { name: "Try again" }).click();
  expect(await phoneCalls(page)).toEqual(["unlock", "unlock"]);
  await answerUnlock(page, "no");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Create a student account" })).toBeVisible();
  // Signing in proves who it is, so the phone is not asked as well.
  await asSampleStudent(page);
});

test("nobody is asked in a browser", async ({ page }) => {
  await lockedAgain(page);
  await expect(navigation(page)).toBeVisible();
});

test("EduNest asks again after more than 5 minutes away", async ({ page }) => {
  await page.clock.install();
  await fakePhone(page);
  await lockedAgain(page);
  await answerUnlock(page, "yes");
  const away = (minutes: number) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event("visibilitychange"));
    }, minutes > 0);
  await away(1);
  await page.clock.fastForward("04:00");
  await away(0);
  await expect(navigation(page)).toBeVisible();
  await away(1);
  await page.clock.fastForward("06:00");
  await away(0);
  await expect(page.getByRole("heading", { name: "Unlock EduNest" })).toBeVisible();
});

test("a new student is offered the phone's own unlock", async ({ page }) => {
  await fakePhone(page);
  await page.goto("/#/register");
  await page.getByLabel("Your full name").fill("Kiran Das");
  await page.getByLabel("Email").fill("kiran@example.com");
  await page.getByLabel("Class").selectOption("Class 10");
  await page.getByLabel("Parent's name").fill("Meena Das");
  await page.getByLabel("Parent's mobile number").fill("98765 11111");
  await page.getByLabel("Password").fill("study-hard-26");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByLabel("Open EduNest with your face, fingerprint or phone PIN").check();
  await page.getByRole("button", { name: "Start learning" }).click();
  await expect(navigation(page)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Unlock EduNest" })).toBeVisible();
});
