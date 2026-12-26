import { expect, type Page, test } from "@playwright/test";
import { journey } from "./journey";

// The practice version keeps everything in the browser, so these run without a server or the internet.
test.beforeEach(async ({ context }) => {
  await context.route(/youtube/, (route) => route.abort());
});

const asSampleStudent = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around as a sample student" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
};

/** Makes the page believe that the student went to another tab or app, and came back. */
const setAway = (page: Page, away: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event("visibilitychange"));
  }, away);

test("a student registers, learns, takes a quiz, and the parent sees it", async ({ page }) => {
  await journey(page, { email: "kiran@example.com", parentPhone: "98765 11111" });
});

test("the clock stops and the visit is counted when a student leaves the lesson", async ({ page }) => {
  await page.clock.install();
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  const time = page.getByLabel("Time studied");
  await expect(time).toBeVisible();
  await page.clock.runFor(120_000);
  await expect(time).toHaveText(/^2 min/);
  await setAway(page, true);
  await page.clock.runFor(600_000);
  await setAway(page, false);
  await expect(page.getByText("You left the lesson 1 time.")).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(time).toHaveText(/^3 min/);
  await page.getByRole("button", { name: "Finish studying" }).click();
  await expect(page.getByRole("heading", { name: "You studied for 3 min" })).toBeVisible();
});

test("the phone is locked only while a lesson is open", async ({ page }) => {
  await page.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, {
      calls,
      allowed: false,
      EduNestPhone: {
        canLock: () => (window as unknown as { allowed: boolean }).allowed,
        openLockSetup: () => calls.push("setup"),
        chooseApps: () => calls.push("apps"),
        share: () => calls.push("share"),
        startLearning: (subject: string) => calls.push(`start ${subject}`),
        stopLearning: () => calls.push("stop"),
      },
    });
  });
  const calls = () => page.evaluate(() => (window as unknown as { calls: string[] }).calls);
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  expect(await calls()).toEqual(["setup"]);
  await page.evaluate(() => {
    (window as unknown as { allowed: boolean }).allowed = true;
    dispatchEvent(new Event("phonechange"));
  });
  await expect(page.getByRole("button", { name: "Finish studying" })).toBeVisible();
  expect((await calls()).at(-1)).toMatch(/^start /);
  await page.goBack();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  expect((await calls()).at(-1)).toBe("stop");
});

for (const width of [360, 1280]) {
  test(`no page is wider than a ${width} pixel screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    const check = async (name: string) => {
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(extra, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `shots/${width === 360 ? "phone" : "computer"}-${name}.png`, fullPage: name !== "lesson" });
    };
    await page.goto("/");
    await check("landing");
    await page.goto("/#/register");
    await check("register");
    await asSampleStudent(page);
    await check("home");
    for (const name of ["courses", "library", "opportunities", "progress"]) {
      await page.goto(`/#/${name}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check(name);
    }
    await page.goto("/#/courses");
    await page.locator(".shelf a").first().click();
    await expect(page.locator(".chapter").first()).toBeVisible();
    await check("course");
    await page.locator(".chapter a").first().click();
    await expect(page.getByRole("button", { name: "Finish studying" })).toBeVisible();
    await check("lesson");
    expect(problems).toEqual([]);
  });
}
