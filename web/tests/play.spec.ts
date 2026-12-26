import { expect, type Page, test } from "@playwright/test";
import { courses } from "../src/content/courses";
import { asSampleStudent } from "./phone";

const lessons = courses.flatMap((c) => c.lessons);
const terms = lessons.flatMap((l) => l.terms);
const questions = lessons.flatMap((l) => l.questions);

async function register(page: Page) {
  await page.goto("/#/register");
  await page.getByLabel("Your full name").fill("Kiran Das");
  await page.getByLabel("Email").fill("kiran@example.com");
  await page.getByLabel("Class").selectOption("Class 10");
  await page.getByLabel("Parent's name").fill("Meena Das");
  await page.getByLabel("Parent's mobile number").fill("98765 11111");
  await page.getByLabel("Password").fill("study-hard-26");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create account" }).click();
  await page.getByRole("button", { name: "Start learning" }).click();
}

const play = async (page: Page, round: string) => {
  await page.goto("/#/play");
  await page.getByRole("link", { name: round }).click();
};
const chooseTime = (page: Page) => page.getByRole("button", { name: "25 min" }).click();

/** Answers the question on screen, rightly or not. */
async function answer(page: Page, right: boolean) {
  const prompt = await page.getByRole("group").getByRole("heading").textContent();
  const question = questions.find((q) => q.prompt === prompt)!;
  const option = question.options[right ? question.answer : (question.answer + 1) % question.options.length];
  await page.getByRole("radio", { name: option, exact: true }).check();
  await page.getByRole("button", { name: /^(Next|Finish the round)$/ }).click();
}

async function answerAll(page: Page, right: boolean) {
  const total = Number(/of (\d+)/.exec((await page.getByText(/^\d+ of \d+$/).textContent())!)![1]);
  for (let i = 0; i < total; i++) await answer(page, right);
  return total;
}

test("nothing studied yet leads to a lesson", async ({ page }) => {
  await register(page);
  await page.goto("/#/play");
  await expect(page.getByRole("heading", { name: "Finish a lesson first" })).toBeVisible();
  await page.getByRole("link", { name: "Choose a lesson" }).click();
  await expect(page.getByRole("heading", { name: "Study", level: 1 })).toBeVisible();
});

test("a round needs study time, and counts as study time", async ({ page }) => {
  await page.clock.install();
  await asSampleStudent(page);
  await play(page, "Quick quiz");
  await expect(page.getByRole("heading", { name: "How long will you study?" })).toBeVisible();
  await chooseTime(page);
  await expect(page.getByText("1 of 10")).toBeVisible();
  await page.clock.runFor(120_000);
  await page.getByRole("button", { name: "End study time" }).click();
  await page.getByRole("button", { name: "End now" }).click();
  await expect(page.getByRole("heading", { name: "You studied for 2 min" })).toBeVisible();
});

test("a word puzzle can be solved by tapping letters", async ({ page }) => {
  await asSampleStudent(page);
  await play(page, "Word puzzle");
  await chooseTime(page);
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`${i} of 5`)).toBeVisible();
    const clue = await page.getByRole("group").getByRole("heading").textContent();
    const { term } = terms.find((t) => t.meaning === clue)!;
    for (const letter of term.toUpperCase()) {
      await page.getByRole("button", { name: `Letter ${letter}`, exact: true }).and(page.locator(":enabled")).first().click();
    }
    await expect(page.getByLabel("Your word")).toHaveText(term.toUpperCase());
    await page.getByRole("button", { name: /^(Next|Finish the round)$/ }).click();
  }
  await expect(page.getByText("5 of 5 right")).toBeVisible();
  await expect(page.getByText("25 points")).toBeVisible();
});

test("a wrong answer comes back in Fix my mistakes", async ({ page }) => {
  await asSampleStudent(page);
  // The sample student already 
  await play(page, "Fix my mistakes");
  await chooseTime(page);
  expect(await answerAll(page, false)).toBe(4);
  await expect(page.getByText("0 of 4 right")).toBeVisible();
  await page.getByRole("button", { name: "Another round" }).click();
  await answerAll(page, true);
  await expect(page.getByText("4 of 4 right")).toBeVisible();
  await page.getByRole("button", { name: "Another round" }).click();
  await expect(page.getByRole("heading", { name: "No mistakes left" })).toBeVisible();
});

test("a round can be about one subject", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/play");
  await page.getByRole("button", { name: "Biology" }).click();
  await page.getByRole("link", { name: "Quick quiz" }).click();
  await chooseTime(page);
  await expect(page.getByText("1 of 3")).toBeVisible();
});

test("home shows my rank", async ({ page }) => {
  await register(page);
  await expect(page.getByText("Play a round to get your rank")).toBeVisible();
  await asSampleStudentFrom(page);
  const card = page.getByRole("region", { name: "Your rank" });
  await expect(card).toContainText("You are 1st of 1 in Class 10 this week");
  await card.getByRole("button", { name: "Close" }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: /Asha/ })).toBeVisible();
  await expect(card).toHaveCount(0);
});

async function asSampleStudentFrom(page: Page) {
  await page.goto("/#/profile");
  await page.getByRole("button", { name: "Sign out" }).click();
  await asSampleStudent(page);
}

test("ranks can be seen by subject, and a nickname is chosen there", async ({ page }) => {
  await asSampleStudent(page);
  await page.getByRole("link", { name: "See the ranks" }).click();
  await expect(page.getByRole("heading", { name: "Ranks in Class 10" })).toBeVisible();
  const mine = page.getByRole("listitem").filter({ hasText: "You" });
  await expect(mine).toContainText("points");
  await page.getByRole("button", { name: "Join with a nickname" }).click();
  await page.getByLabel("Nickname").fill("Peacock");
  await page.getByRole("button", { name: "Join", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Peacock (you)" })).toBeVisible();
  await page.getByRole("button", { name: "Biology" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "30 points" })).toBeVisible();
});

test("the report shows the streak and subjects to strengthen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "See a sample report" }).click();
  await expect(page.getByText("Days in a row")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Subjects to strengthen" })).toBeVisible();
});
