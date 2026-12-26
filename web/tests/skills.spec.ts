import { expect, test } from "@playwright/test";
import { allCourses, courses } from "../src/content/courses";
import { asSampleStudent, changePhone, fakePhone, phoneCalls } from "./phone";

test.beforeEach(async ({ context }) => {
  await context.route(/youtube/, (route) => route.abort());
});

const openLesson = async (page: import("@playwright/test").Page, path: string) => {
  await page.goto(`/#/learn/${path}`);
  await page.getByRole("button", { name: "25 min" }).click();
};

test("Skills has Coding and Spoken languages", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/skills");
  await expect(page.getByRole("heading", { name: "Coding", exact: true })).toBeVisible();
  for (const title of ["First steps in C", "First steps in Java", "First steps in Python"])
    await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Spoken languages" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Spoken English for every day/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Telugu/ }), "waits for a Telugu speaker to read it").toHaveCount(0);
});

test("a phrase can be heard, hidden, said and checked", async ({ page }) => {
  await fakePhone(page, { voices: ["en-IN"] });
  await asSampleStudent(page);
  await openLesson(page, "spoken-english-daily/spoken-english-meeting");
  const practice = page.getByRole("region", { name: "Say it aloud" });
  const first = "Hi, I'm Asha. Nice to meet you.";
  await expect(practice).toContainText("Phrase 1 of 8");
  await practice.getByRole("button", { name: "Listen" }).click();
  expect(await phoneCalls(page)).toContain(`speak en-IN ${first}`);
  await practice.getByRole("button", { name: "Hide it and say it" }).click();
  await expect(practice.getByText(first)).toHaveCount(0);
  await expect(practice.getByText("Say who you are")).toBeVisible();
  await practice.getByRole("button", { name: "Check" }).click();
  await expect(practice.getByText(first)).toBeVisible();
  await practice.getByRole("button", { name: "Again" }).click();

  // The other seven, and then the first one once more.
  for (let i = 0; i < 8; i++) {
    if (i < 7) await expect(practice.getByText(first)).toHaveCount(0);
    else await expect(practice.getByText(first)).toBeVisible();
    await practice.getByRole("button", { name: "Hide it and say it" }).click();
    await practice.getByRole("button", { name: "Check" }).click();
    await practice.getByRole("button", { name: "I said it" }).click();
  }
  await expect(practice).toContainText("You said all 8 phrases");
  await practice.getByRole("button", { name: "Practise once more" }).click();
  await expect(practice).toContainText("Phrase 1 of 8");
});

test("Listen shows only when the phone has a voice for the language", async ({ page }) => {
  await fakePhone(page, { voices: [] });
  await asSampleStudent(page);
  await openLesson(page, "spoken-english-daily/spoken-english-meeting");
  const practice = page.getByRole("region", { name: "Say it aloud" });
  await expect(practice.getByRole("button", { name: "Hide it and say it" })).toBeVisible();
  await expect(practice.getByRole("button", { name: "Listen" })).toHaveCount(0);
  await changePhone(page, { voices: ["en-IN"] });
  await expect(practice.getByRole("button", { name: "Listen" })).toBeVisible();
});

test("code keeps its spacing and scrolls inside its box at 360 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await asSampleStudent(page);
  await openLesson(page, "coding-java-first-steps/java-hello");
  const program = page.locator(".notes pre").first();
  expect(await program.textContent()).toContain('\n    public static void main(String[] args) {\n        String name = "Asha";');
  const [inside, box, whole] = await program.evaluate((pre) => [pre.scrollWidth, pre.clientWidth, document.documentElement.scrollWidth]);
  expect(inside, "long lines run on inside the box").toBeGreaterThan(box);
  expect(whole, "the page itself does not move sideways").toBeLessThanOrEqual(360);
});

test("the new courses are complete", () => {
  const course = (id: string) => allCourses.find((c) => c.id === id)!;
  for (const id of ["coding-c-first-steps", "coding-java-first-steps"]) {
    expect(course(id).lessons).toHaveLength(4);
    for (const lesson of course(id).lessons) expect(lesson.questions, lesson.id).toHaveLength(3);
  }
  for (const id of ["spoken-english-daily", "spoken-telugu-daily"]) {
    expect(course(id).lessons).toHaveLength(4);
    for (const lesson of course(id).lessons) expect(lesson.phrases, lesson.id).toHaveLength(8);
  }
  expect(courses.some((c) => c.id === "spoken-telugu-daily")).toBe(false);
  for (const lesson of allCourses.flatMap((c) => c.lessons))
    for (const q of lesson.questions) expect(q.options[q.answer], `${lesson.id}: ${q.prompt}`).toBeTruthy();
});
