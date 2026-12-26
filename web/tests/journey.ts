import { expect, type Page } from "@playwright/test";

/** Chooses 25 minutes on the page that shows before the first lesson. */
export async function startStudying(page: Page) {
  await page.getByRole("button", { name: "25 min" }).click();
  await expect(page.getByRole("button", { name: "End study time" })).toBeVisible();
}

/** What EduNest is for, from start to end: a student registers and learns, then the parent reads the report. */
export async function journey(page: Page, { email, parentPhone }: { email: string; parentPhone: string }) {
  await page.goto("/");
  await page.getByRole("link", { name: "Create a student account" }).click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a 10-digit mobile number")).toBeVisible();
  await page.getByLabel("Your full name").fill("Kiran Das");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Class").selectOption("Class 10");
  await page.getByLabel("Parent's name").fill("Meena Das");
  await page.getByLabel("Parent's mobile number").fill(parentPhone);
  await page.getByLabel("Password").fill("study-hard-26");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Your user ID")).toBeVisible();
  await page.getByRole("button", { name: "Start learning" }).click();
  await expect(page.getByRole("heading", { name: /Kiran/ })).toBeVisible();

  await page.getByRole("link", { name: "Start the lesson" }).click();
  await startStudying(page);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  const questions = page.getByRole("group");
  const mark = page.getByRole("button", { name: /check/i });
  await expect(mark).toBeDisabled();
  for (let i = 0; i < (await questions.count()); i++) await questions.nth(i).getByRole("radio").first().check();
  await mark.click();
  await expect(page.getByText(/\d of \d right/)).toBeVisible();
  await expect(page.getByText("Lesson done.")).toBeVisible();

  await page.getByLabel("My notes").fill("Remember this one");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "End study time" }).click();
  await page.getByRole("button", { name: "End now" }).click();
  await expect(page.getByText("You finished 1 lesson.")).toBeVisible();
  await page.getByRole("button", { name: "Go to my home page" }).click();

  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("link", { name: "Parent sign in" }).click();
  await page.getByLabel("Mobile number").fill(parentPhone);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("Code").fill("123456");
  await page.getByRole("button", { name: "Sign in" }).click();
  // Until the parent approves, only the first name shows, in case the student typed a wrong number.
  await expect(page.getByRole("heading", { name: "Is Kiran your child?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Share this report" })).toHaveCount(0);
  await page.getByRole("button", { name: "Yes, approve and see the report" }).click();
  await expect(page.getByRole("button", { name: "Share this report" })).toBeVisible();
  await expect(page.getByText("Remember this one")).toHaveCount(0);
}
