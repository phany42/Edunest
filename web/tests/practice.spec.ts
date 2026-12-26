import { expect, type Page, test } from "@playwright/test";
import { journey, startStudying } from "./journey";
import { asSampleStudent } from "./phone";

// The practice version keeps everything in the browser, so these run without a server or the internet.
test.beforeEach(async ({ context }) => {
  await context.route(/youtube/, (route) => route.abort());
});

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
  await startStudying(page);
  await page.clock.runFor(120_000);
  await setAway(page, true);
  await page.clock.runFor(600_000);
  await setAway(page, false);
  await expect(page.getByText("You left the lesson 1 time.")).toBeVisible();
  await page.clock.runFor(60_000);
  await page.getByRole("button", { name: "End study time" }).click();
  await page.getByRole("button", { name: "End now" }).click();
  await expect(page.getByRole("heading", { name: "You studied for 3 min" })).toBeVisible();
  await expect(page.getByText("You left the lesson 1 time.")).toBeVisible();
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
    for (const name of ["study", "study/class-10/maths", "skills", "play", "play/ranks", "career", "career/exam", "career/result", "career/openings", "career/paths/MBiPC", "career/paths/other", "career/applications", "career/profile", "career/apply/National%20Internship%20Portal", "progress", "profile"]) {
      await page.goto(`/#/${name}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await check(name.replaceAll("/", "-"));
    }
    await page.goto("/#/study/class-10/maths");
    await page.locator(".shelf a").first().click();
    await expect(page.locator(".chapter").first()).toBeVisible();
    await check("course");
    await page.locator(".chapter a").first().click();
    await expect(page.getByRole("heading", { name: "How long will you study?" })).toBeVisible();
    await check("study-start");
    await startStudying(page);
    await check("lesson");
    expect(problems).toEqual([]);
  });
}
