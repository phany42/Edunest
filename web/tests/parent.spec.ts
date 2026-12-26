import { expect, type Page, test } from "@playwright/test";
import { dayReport } from "../src/platform/practice/day";

test("today's report counts one Indian day", () => {
  const session = (startedAt: string, minutes: number) => ({ startedAt, studiedMs: minutes * 60_000, timesLeft: 1 });
  const student = {
    sessions: [session("2026-12-25T23:50:00+05:30", 5), session("2026-12-26T00:10:00+05:30", 7)],
    completed: { "newton-first": "2026-12-26T09:00:00+05:30" },
    answers: [
      { correct: true, at: "2026-12-26T09:00:00+05:30" },
      { correct: false, at: "2026-12-26T09:00:00+05:30" },
    ],
    studyTimes: [{ startedAt: "2026-12-26T09:00:00+05:30", endedEarly: true }],
  };
  expect(dayReport(student, "2026-12-25")).toEqual({ studiedMs: 300_000, lessons: [], right: 0, answered: 0, endedEarly: 0, timesLeft: 1 });
  expect(dayReport(student, "2026-12-26")).toMatchObject({ studiedMs: 420_000, right: 1, answered: 2, endedEarly: 1, timesLeft: 1 });
  expect(dayReport(student, "2026-12-26").lessons).toHaveLength(1);
});

type Change = { minutesToday?: number; lessonToday?: boolean; second?: boolean };
/** Signs in as the sample parent, after changing what the sample student did today. */
async function asParent(page: Page, change: Change = {}) {
  await page.goto("/");
  await page.getByRole("button", { name: "See a sample report" }).click();
  await expect(page.getByText("EduNest for parents")).toBeVisible();
  await page.evaluate((given) => {
    const store = JSON.parse(localStorage["edunest.practice.v1"]);
    const [asha] = store.students;
    const now = new Date().toISOString();
    if (given.minutesToday)
      asha.sessions.push({ id: "t", studentId: asha.id, subject: "Maths", startedAt: now, studiedMs: given.minutesToday * 60_000, timesLeft: 0 });
    if (given.lessonToday) asha.completed["life-heart"] = now;
    if (given.second) store.students.push({ ...asha, id: "b", name: "Bala Rao", email: "b@example.com", sessions: [], completed: {}, attempts: [], answers: [] });
    localStorage["edunest.practice.v1"] = JSON.stringify(store);
  }, change);
  await page.reload();
}

test("the parent reads today first, in one sentence", async ({ page }) => {
  await asParent(page, { minutesToday: 45, lessonToday: true });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha studied for 45 min today and finished 1 lesson");
  await expect(page.getByText(/Asha studied for .* this week/)).toBeVisible();
});

test("a day without study says so plainly", async ({ page }) => {
  await asParent(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha has not studied on EduNest today");
});

test("two children each have their own report", async ({ page }) => {
  await asParent(page, { minutesToday: 45, second: true });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha studied for 45 min today");
  await page.getByRole("group", { name: "Child" }).getByRole("button", { name: "Bala Rao" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bala has not studied on EduNest today");
});

test("a parent can open nothing else", async ({ page }) => {
  await asParent(page);
  for (const name of ["study", "career", "career/profile", "play", "profile"]) {
    await page.goto(`/#/${name}`);
    await expect(page.getByText("EduNest for parents")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Asha has not studied on EduNest today");
    await expect(page.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  }
});
