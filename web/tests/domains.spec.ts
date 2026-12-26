import { expect, type Page, test } from "@playwright/test";
import { asSampleStudent, fakePhone, phoneCalls } from "./phone";

test.beforeEach(async ({ context }) => {
  await context.route(/youtube/, (route) => route.abort());
});

const areas = (page: Page) => page.getByRole("region", { name: "Four ways to learn" });

test("home shows the four domains", async ({ page }) => {
  await asSampleStudent(page);
  for (const name of ["Study", "Career guidance", "Coding and languages", "Quiz and puzzles"]) {
    await expect(areas(page).getByRole("link", { name })).toBeVisible();
  }
  await areas(page).getByRole("link", { name: "Coding and languages" }).click();
  await expect(page.getByRole("link", { name: /First steps in Python/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /English tenses/ })).toBeVisible();
});

test("Study opens on the student's class", async ({ page }) => {
  await asSampleStudent(page);
  await areas(page).getByRole("link", { name: "Study" }).click();
  await expect(page.getByLabel("Class")).toHaveValue("Class 10");
  await expect(page.getByRole("link", { name: /Computers|Python/ })).toHaveCount(0);
  await page.getByRole("link", { name: /^Maths/ }).click();
  await expect(page.getByRole("heading", { name: "Maths", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lessons" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Quadratic equations/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Documents" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NCERT textbooks" })).toBeVisible();
});

test("another class can be chosen", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/study");
  await page.getByLabel("Class").selectOption("Class 9");
  await page.getByRole("link", { name: /^Physics/ }).click();
  await expect(page.getByRole("link", { name: /Newton's laws/ })).toBeVisible();
});

test("a lesson can be found by a word in any class", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/study");
  await page.getByLabel("Search").fill("newton");
  await expect(page.getByRole("link", { name: /Newton's laws/ })).toBeVisible();
});

test("a student without a class is asked for it", async ({ page }) => {
  await asSampleStudent(page);
  await page.evaluate(() => {
    const store = JSON.parse(localStorage.getItem("edunest.practice.v1")!);
    store.students[0].level = "";
    localStorage.setItem("edunest.practice.v1", JSON.stringify(store));
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Choose your class" })).toBeVisible();
  await expect(areas(page).getByRole("link")).toHaveCount(4);
  await page.goto("/#/study");
  await page.getByLabel("Class").selectOption("Class 9");
  await expect(page.getByRole("link", { name: /^Physics/ })).toBeVisible();
});

test("addresses from before still work", async ({ page }) => {
  await asSampleStudent(page);
  for (const [old, title] of [["courses", "Study"], ["library", "Study"], ["opportunities", "Scholarships, internships and jobs"]]) {
    await page.goto(`/#/${old}`);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  }
});

test("documents wait until study time is over", async ({ page }) => {
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await page.getByRole("button", { name: "25 min" }).click();
  await page.goto("/#/study/class-10/maths");
  await expect(page.getByRole("heading", { name: "NCERT textbooks" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open" })).toHaveCount(0);
});

test("the profile holds everything about the student", async ({ page }) => {
  await fakePhone(page);
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByRole("heading", { name: "Asha Rao" })).toBeVisible();
  await expect(page.getByText("EN48271934")).toBeVisible();
  await expect(page.getByLabel("Class")).toHaveValue("Class 10");
  await page.getByRole("button", { name: "Who can call while I study" }).click();
  await page.getByRole("button", { name: "Apps I may use while studying" }).click();
  expect(await phoneCalls(page)).toEqual(["callers", "apps"]);
  await page.getByLabel(/face, fingerprint or phone PIN/).check();
  expect(await page.evaluate(() => localStorage.getItem("edunest.unlock.v1"))).toBe("on");
  await page.getByRole("link", { name: "Progress", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
});

test("in a browser the profile has nothing for a phone", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/profile");
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByRole("button", { name: /while I study|while studying/ })).toHaveCount(0);
  await expect(page.getByLabel(/fingerprint/)).toHaveCount(0);
});

test("a daily reminder can be switched on, moved and switched off", async ({ page }) => {
  await fakePhone(page);
  await asSampleStudent(page);
  await page.goto("/#/profile");
  const remind = page.getByRole("checkbox", { name: "Remind me to study every day" });
  await expect(page.getByLabel("At what time")).toHaveCount(0);
  await remind.check();
  expect(await phoneCalls(page)).toContain("remind 19:00");
  await page.getByLabel("At what time").fill("18:30");
  expect((await phoneCalls(page)).at(-1)).toBe("remind 18:30");
  await page.goto("/#/progress");
  await page.goto("/#/profile");
  await expect(page.getByLabel("At what time")).toHaveValue("18:30");
  await remind.uncheck();
  expect((await phoneCalls(page)).at(-1)).toBe("remind ");
});
