import { expect, type Page, test } from "@playwright/test";
import { answerUnlock, asSampleStudent, changePhone, fakePhone, phoneCalls } from "./phone";

test.beforeEach(async ({ context, page }) => {
  await context.route(/youtube/, (route) => route.abort());
  await page.clock.install();
});

const left = (page: Page) => page.getByLabel("Study time left");
const startPage = (page: Page) => page.getByRole("heading", { name: "How long will you study?" });
const studyTimes = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem("edunest.practice.v1")!).students[0].studyTimes ?? []);

async function study(page: Page, minutes = "25 min") {
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await page.getByRole("button", { name: minutes, exact: true }).click();
  await expect(left(page)).toBeVisible();
}

test("a lesson opens only after choosing a study time", async ({ page }) => {
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await expect(startPage(page)).toBeVisible();
  await expect(page.getByLabel("My notes")).toHaveCount(0);
  await page.getByRole("button", { name: "25 min" }).click();
  await expect(left(page)).toHaveText("25 min");
  await expect(page.getByLabel("My notes")).toBeVisible();
});

test("study time goes on from lesson to lesson", async ({ page }) => {
  await study(page);
  await page.clock.runFor(5 * 60_000);
  await page.goto("/#/study/class-10/physics");
  await page.locator(".shelf a").last().click();
  await page.locator(".chapter a").first().click();
  await expect(page.getByLabel("My notes")).toBeVisible();
  await expect(startPage(page)).toHaveCount(0);
  await expect(left(page)).toHaveText("20 min");
});

test("other pages wait until study time is over", async ({ page }) => {
  await study(page);
  await page.goto("/#/progress");
  await expect(page.getByRole("heading", { name: "This opens when your study time is over" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Progress", exact: true })).toHaveCount(0);
});

test("when the time is over the student can go on or stop", async ({ page }) => {
  await study(page);
  await page.clock.runFor(25 * 60_000);
  await expect(page.getByRole("heading", { name: "Your 25 minutes are done" })).toBeVisible();
  await page.getByRole("button", { name: "15 more minutes" }).click();
  await expect(left(page)).toHaveText("15 min");
  await page.clock.runFor(15 * 60_000);
  await expect(page.getByRole("heading", { name: "Your 40 minutes are done" })).toBeVisible();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByRole("heading", { name: "You studied for 40 min" })).toBeVisible();
  expect(await studyTimes(page)).toMatchObject([{ plannedMinutes: 40, endedEarly: false }]);
});

test("study time never passes 3 hours", async ({ page }) => {
  await study(page, "2 h");
  await page.clock.fastForward(120 * 60_000);
  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: "15 more minutes" }).click();
    await page.clock.fastForward(15 * 60_000);
  }
  await expect(page.getByRole("heading", { name: "Your 180 minutes are done" })).toBeVisible();
  await expect(page.getByRole("button", { name: "15 more minutes" })).toHaveCount(0);
});

test("ending early is asked first and recorded", async ({ page }) => {
  await study(page);
  await page.getByRole("button", { name: "End study time" }).click();
  await page.getByRole("button", { name: "Keep studying" }).click();
  await expect(left(page)).toBeVisible();
  expect(await studyTimes(page)).toEqual([]);
  await page.getByRole("button", { name: "End study time" }).click();
  await page.getByRole("button", { name: "End now" }).click();
  await expect(left(page)).toHaveCount(0);
  await expect.poll(() => studyTimes(page)).toMatchObject([{ plannedMinutes: 25, endedEarly: true }]);
});

test("the phone decides when study ends", async ({ page }) => {
  await fakePhone(page);
  await study(page);
  expect(await phoneCalls(page)).toContain("start 25");
  await page.clock.setSystemTime(Date.now() - 3_600_000);
  await changePhone(page, { leftMs: 0 }, "studychange", "over");
  await expect(page.getByRole("heading", { name: "Your 25 minutes are done" })).toBeVisible();
  // The phone has already opened the other apps again, so going on locks them anew.
  await page.getByRole("button", { name: "15 more minutes" }).click();
  expect((await phoneCalls(page)).at(-1)).toBe("start 15");
});

test("holding the button on the lock screen ends study time early", async ({ page }) => {
  await fakePhone(page);
  await study(page);
  await changePhone(page, { leftMs: 0 }, "studychange", "early");
  await expect(page.getByText("Your other apps are open again.")).toBeVisible();
  await expect.poll(() => studyTimes(page)).toMatchObject([{ endedEarly: true }]);
});

test("study does not survive a restart of the app", async ({ page }) => {
  await fakePhone(page);
  await study(page);
  await page.reload();
  await expect(startPage(page)).toBeVisible();
  await expect.poll(() => studyTimes(page)).toMatchObject([{ plannedMinutes: 25, endedEarly: true }]);
});

test("in a browser, study time goes on after a reload", async ({ page }) => {
  await study(page);
  await page.clock.runFor(5 * 60_000);
  await page.reload();
  await expect(left(page)).toHaveText("20 min");
});

test("the phone is set up once before the first study time", async ({ page }) => {
  await fakePhone(page, { canLock: false });
  await asSampleStudent(page);
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await page.getByRole("button", { name: "25 min" }).click();
  await page.getByRole("button", { name: "Set it up" }).click();
  expect(await phoneCalls(page)).toEqual(["setup"]);
  await changePhone(page, { canLock: true });
  await expect(left(page)).toBeVisible();
  expect((await phoneCalls(page)).at(-1)).toBe("start 25");
});

test("a phone with the unlock switched on asks who is starting", async ({ page }) => {
  await fakePhone(page);
  await asSampleStudent(page);
  await page.evaluate(() => localStorage.setItem("edunest.unlock.v1", "on"));
  await page.getByRole("link", { name: "Start the lesson" }).click();
  await page.getByRole("button", { name: "25 min" }).click();
  await answerUnlock(page, "no");
  await expect(startPage(page)).toBeVisible();
  await page.getByRole("button", { name: "25 min" }).click();
  await answerUnlock(page, "yes");
  await expect(left(page)).toBeVisible();
});
