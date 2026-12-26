import { expect, type Page, test } from "@playwright/test";
import { newGovernmentJobs } from "../src/career/jobs";
import { letterFor } from "../../supabase/functions/_shared/letter";
import { examSubjects, suggest } from "../src/career/suggest";
import { careerExam } from "../src/content/careerExam";
import type { Opportunity } from "../src/platform/types";
import { startStudying } from "./journey";
import { asSampleStudent } from "./phone";

const marks = (Maths: number, Physics: number, Chemistry: number, Biology: number, Commerce = 50, Social = 50) => ({
  Maths,
  Physics,
  Chemistry,
  Biology,
  Commerce,
  Social,
});

test("strong maths and physics suggests MPC", () => {
  expect(suggest(marks(90, 80, 70, 40), [])).toEqual([
    { stream: "MPC", fit: 83 },
    { stream: "MBiPC", fit: 69 },
    { stream: "MEC", fit: 66 },
    { stream: "BiPC", fit: 58 },
    { stream: "CEC", fit: 50 },
  ]);
});
test("strong sciences with weak maths suggests BiPC", () => {
  expect(suggest(marks(40, 80, 90, 70), [])[0]).toEqual({ stream: "BiPC", fit: 78 });
});
test("liking a stream adds 10 and never passes 100", () => {
  expect(suggest(marks(100, 100, 100, 100), ["MPC"])[0]).toEqual({ stream: "MPC", fit: 100 });
  expect(suggest(marks(90, 80, 70, 40), ["CEC"]).find((s) => s.stream === "CEC")!.fit).toBe(60);
});

test("the exam has 6 sound questions for each subject", () => {
  for (const subject of examSubjects) expect(careerExam.filter((q) => q.subject === subject), subject).toHaveLength(6);
  for (const q of careerExam) {
    expect(new Set(q.options).size, q.prompt).toBe(4);
    expect(q.options[q.answer], q.prompt).toBeTruthy();
    expect(q.why.length, q.prompt).toBeGreaterThan(10);
  }
});

/** Answers the questions of a page of the exam, rightly only for the subjects given. */
async function answerPage(page: Page, right: string[]) {
  await expect(page.getByRole("group")).toHaveCount(6);
  for (const group of await page.getByRole("group").all()) {
    const prompt = (await group.locator("legend").textContent())!.replace(/^\d+\. /, "");
    const question = careerExam.find((q) => q.prompt === prompt)!;
    const option = right.includes(question.subject) ? question.answer : (question.answer + 1) % 4;
    await group.getByRole("radio").nth(option).check();
  }
  await page.getByRole("button", { name: "Next" }).click();
}

test("the result explains itself and closes no door", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/career");
  await page.getByRole("link", { name: "Take the career exam" }).click();
  await answerPage(page, ["Maths", "Physics"]);
  await answerPage(page, ["Maths", "Physics"]);
  // Leaving and coming back keeps the answers.
  await page.goto("/#/home");
  await page.goto("/#/career/exam");
  await expect(page.getByRole("heading", { name: "Chemistry" })).toBeVisible();
  for (let i = 0; i < 4; i++) await answerPage(page, ["Maths", "Physics"]);
  await expect(page.getByRole("heading", { name: "What do you enjoy?" })).toBeVisible();
  await page.getByRole("button", { name: "See my result" }).click();

  await expect(page.getByRole("heading", { name: "MPC fits you best" })).toBeVisible();
  await expect(page.getByText("because your strongest subjects were Maths and Physics")).toBeVisible();
  await expect(page.getByText("This is a suggestion. You choose.")).toBeVisible();
  for (const stream of ["MPC", "BiPC", "MBiPC", "MEC", "CEC"]) {
    await expect(page.getByRole("link", { name: new RegExp(`^${stream}`) })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByRole("heading", { name: "MPC fits you best" })).toBeVisible();
  await page.getByRole("link", { name: "Take it again" }).click();
  await expect(page.getByRole("heading", { name: "Maths" })).toBeVisible();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
});

test("a path leads from stream to degrees, exams, colleges and scholarships", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/career");
  await page.getByRole("link", { name: /^BiPC/ }).click();
  await expect(page.getByRole("heading", { name: "BiPC", level: 1 })).toBeVisible();
  await expect(page.getByText("Biology, Physics, Chemistry")).toBeVisible();
  await expect(page.getByRole("region", { name: "Degrees" }).getByText("MBBS")).toBeVisible();
  await expect(page.getByRole("region", { name: "Entrance exams" }).getByRole("link", { name: /NEET/ })).toHaveAttribute("href", /^https:/);
  const colleges = page.getByRole("region", { name: "Colleges" });
  await expect(colleges.getByRole("heading", { name: "AIIMS Mangalagiri" })).toBeVisible();
  await expect(colleges.getByRole("heading", { name: "IIT Hyderabad" })).toHaveCount(0);
  await page.getByRole("link", { name: "See scholarships" }).click();
  await expect(page.getByRole("button", { name: "Scholarships", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("science students also see commerce degrees", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/career/paths/MPC");
  await expect(page.getByRole("region", { name: "Degrees" }).getByText("BBA", { exact: true })).toBeVisible();
});

test("scholarships filter by region", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/career/openings/scholarship");
  const names = page.locator(".links h2");
  await expect(names.filter({ hasText: "Telangana ePASS" })).toBeVisible();
  await page.getByLabel("Region").selectOption("Andhra Pradesh");
  await expect(names.filter({ hasText: "Jnanabhumi" })).toBeVisible();
  await expect(names.filter({ hasText: "Telangana ePASS" })).toHaveCount(0);
  // What is open to all of India is open to a student of Andhra Pradesh too.
  await expect(names.filter({ hasText: "INSPIRE" })).toBeVisible();
});

test("every outside fact shows its source and date", async ({ page }) => {
  await asSampleStudent(page);
  for (const name of ["paths/MPC", "paths/BiPC", "paths/MBiPC", "paths/MEC", "paths/CEC", "paths/other", "openings"]) {
    await page.goto(`/#/career/${name}`);
    await expect(page.locator(".links li").first()).toBeVisible();
    for (const item of await page.locator(".links li").all()) {
      await expect(item, name).toContainText(/Checked \d+ \w+ 2026/);
      await expect(item.getByRole("link").first()).toHaveAttribute("href", /^https:/);
    }
  }
});

test("the popup holds only new government jobs that are still open", () => {
  const job = (id: string, publishedOn: string, deadline: string | null, sector = "government") =>
    ({ id, kind: "job", sector, publishedOn, deadline }) as Opportunity;
  const found = newGovernmentJobs(
    [
      job("new", "2026-12-26", null),
      job("old", "2026-12-20", null),
      job("late", "2026-12-26", "2026-12-25"),
      job("last day", "2026-12-26", "2026-12-26"),
      job("private", "2026-12-26", null, "private"),
      job("tomorrow", "2026-12-27", null),
    ],
    "2026-12-25",
    "2026-12-26",
  );
  expect(found.map((j) => j.id)).toEqual(["new", "last day"]);
});

test("the popup shows once a day and never during study mode", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-26T10:00:00+05:30") });
  await asSampleStudent(page);
  const popup = page.getByRole("dialog", { name: "New government jobs" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(popup, "not on the very first day").toBeHidden();

  await page.clock.setSystemTime(new Date("2026-12-27T10:00:00+05:30"));
  await page.goto("/#/play/quiz");
  await startStudying(page);
  await page.goto("/#/home");
  await expect(popup).toBeHidden();
  await page.evaluate(() => localStorage.removeItem("edunest.study.v1"));
  await page.reload();
  await expect(popup).toBeVisible();
  await expect(popup.getByText("235 technical posts in Telangana")).toBeVisible();
  await popup.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(popup).toBeHidden();

  // The next day has nothing new, so nothing pops up.
  await page.clock.setSystemTime(new Date("2026-12-28T10:00:00+05:30"));
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(popup).toBeHidden();
});

test("a letter names the opening and uses only what the student wrote", () => {
  const opening = { title: "Lab assistant", organisation: "City Lab" } as Opportunity;
  const cv = { headline: "B.Sc. student", education: "", skills: "Excel", projects: "", about: "" };
  const letter = letterFor("Asha Rao", cv, opening);
  for (const text of ["Lab assistant", "City Lab", "Asha Rao", "B.Sc. student", "Excel"]) expect(letter).toContain(text);
  expect(letter).not.toMatch(/projects|undefined|education/i);
});

test('applying copies the letter, opens the official site and asks "Did you apply?"', async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await context.route(/tgpsc|nabard|ibps/, (route) => route.fulfill({ contentType: "text/html", body: "official" }));
  await asSampleStudent(page);
  await page.goto("/#/career/openings/government");
  await page.getByRole("listitem").filter({ hasText: "235 technical posts in Telangana" }).getByRole("link", { name: "Prepare my application" }).click();
  // The first time asks for the profile that every letter uses.
  await page.getByLabel("What you are").fill("B.Tech. graduate in civil engineering");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Your letter")).toHaveValue(/civil engineering/);
  const opened = context.waitForEvent("page");
  await page.getByRole("link", { name: "Copy the letter and open the official site" }).click();
  expect((await opened).url()).toMatch(/^https:/);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Asha Rao");
  await expect(page.getByRole("heading", { name: "Did you apply?" })).toBeVisible();
  await page.getByRole("button", { name: "Yes, I applied" }).click();
  await expect(page.getByRole("heading", { name: "My applications" })).toBeVisible();
  await expect(page.getByText("235 technical posts in Telangana")).toBeVisible();
});

test("applications can be followed", async ({ page }) => {
  await asSampleStudent(page);
  await page.evaluate(() => {
    const store = JSON.parse(localStorage["edunest.practice.v1"]);
    store.students[0].applications = [{ opportunityId: "National Career Service", status: "applied", on: "2026-12-20" }];
    localStorage["edunest.practice.v1"] = JSON.stringify(store);
  });
  await page.goto("/#/career/applications");
  const mine = page.getByRole("listitem").filter({ hasText: "National Career Service" });
  await expect(mine.getByText("20 Dec 2026")).toBeVisible();
  await mine.getByLabel("Status").selectOption("interview");
  await expect(mine.getByLabel("Status")).toBeEnabled();
  await page.reload();
  await expect(mine.getByLabel("Status")).toHaveValue("interview");
  await mine.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Nothing here yet")).toBeVisible();
});
