import { expect, type Page, test } from "@playwright/test";
import { asSampleStudent } from "./phone";

test("a parent can ask for the daily report by email, and stop it", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "See a sample report" }).click();
  const mail = page.getByRole("region", { name: "The day's report by email" });
  await expect(mail.getByRole("button", { name: "Stop the emails" })).toHaveCount(0);
  await mail.getByLabel("Your email address").fill("home@example.com");
  await mail.getByRole("button", { name: "Send me the report" }).click();
  await expect(mail).toContainText("home@example.com");
  await page.reload();
  await expect(mail).toContainText("home@example.com");
  await mail.getByRole("button", { name: "Stop the emails" }).click();
  await expect(mail.getByLabel("Your email address")).toHaveValue("");
});

const setClass = async (page: Page, level: string) => {
  await page.goto("/#/profile");
  await page.getByLabel("Class").selectOption(level);
  await expect(page.getByLabel("Class")).toHaveValue(level);
  await page.goto("/#/career/openings/internship");
};

test("applying by email is only for College and Job exams, and shows the letter first", async ({ page }) => {
  await asSampleStudent(page);
  await page.goto("/#/career/openings/internship");
  const apply = page.getByRole("region", { name: "Apply for me by email" });
  await expect(page.getByRole("heading", { name: "Scholarships, internships and jobs" })).toBeVisible();
  await expect(apply, "never for a school class").toHaveCount(0);

  await setClass(page, "College");
  await expect(apply.getByRole("button", { name: "Switch it on" })).toHaveCount(0);
  await apply.getByRole("link", { name: "Write my profile" }).click();
  await page.getByLabel("What you are").fill("second year B.Sc. student");
  await page.getByRole("button", { name: "Save" }).click();

  await expect(apply.getByText("I am: second year B.Sc. student.")).toBeVisible();
  await expect(apply.getByText("You can write to me at: asha@example.com")).toBeVisible();
  const on = apply.getByRole("button", { name: "Switch it on" });
  await expect(on).toBeDisabled();
  await apply.getByRole("checkbox", { name: "I am 18 or older" }).check();
  await on.click();
  await expect(apply).toContainText("This is on");
  await apply.getByRole("button", { name: "Switch it off" }).click();
  await expect(on).toBeVisible();
});

test("deleting a parent's account forgets the email address", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "See a sample report" }).click();
  await page.getByLabel("Your email address").fill("home@example.com");
  await page.getByRole("button", { name: "Send me the report" }).click();
  await expect(page.getByRole("button", { name: "Stop the emails" })).toBeVisible();
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("button", { name: /delete/i }).click();
  await expect(page.getByRole("button", { name: "See a sample report" })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("edunest.practice.v1"))).not.toContain("home@example.com");
});
