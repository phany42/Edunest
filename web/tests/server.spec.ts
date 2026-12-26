import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { journey } from "./journey";

// Runs only in the job that starts a temporary Supabase. The secret key below belongs to that one.
const url = process.env.API_URL!;
const secret = process.env.SECRET_KEY || process.env.SERVICE_ROLE_KEY!;
const publishable = process.env.PUBLISHABLE_KEY || process.env.ANON_KEY!;
const service = createClient(url, secret, { auth: { persistSession: false } });
const run = Date.now();
const adminEmail = `admin.${run}@example.com`;
const studentEmail = `ravi.${run}@example.com`;
const password = "study-hard-26";

test.beforeAll(async () => {
  const made = await service.auth.admin.createUser({ email: adminEmail, password, email_confirm: true });
  expect(made.error).toBeNull();
  const profile = await service.from("profiles").insert({ id: made.data.user!.id, role: "admin", full_name: "Test Admin" });
  expect(profile.error).toBeNull();

  const registered = await fetch(`${url}/functions/v1/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishable },
    body: JSON.stringify({
      full_name: "Ravi Kumar",
      email: studentEmail,
      parent_name: "Suresh Kumar",
      parent_phone: "919876500000",
      password,
      parent_agreed: true,
    }),
  });
  expect(registered.ok, await registered.text()).toBe(true);
});

const signIn = async (page: import("@playwright/test").Page, email: string) => {
  await page.goto("/#/admin");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
};

test("a student registers, learns, takes a quiz, and the parent sees it", async ({ page }) => {
  await page.route(/youtube/, (route) => route.abort());
  await journey(page, { email: `kiran.${run}@example.com`, parentPhone: "98765 43210" });
  await page.screenshot({ path: "shots/parent-report.png", fullPage: true });
});

test("a student cannot use the admin website", async ({ page }) => {
  await signIn(page, studentEmail);
  await expect(page.getByText("This account is not an admin")).toBeVisible();
});

test("an admin manages content, students and reports", async ({ page }) => {
  await signIn(page, adminEmail);
  await expect(page.getByRole("heading", { name: "Courses", level: 1 })).toBeVisible();

  const course = `Maps ${run}`;
  await page.getByRole("button", { name: "Add a course" }).click();
  await page.getByLabel("Course title").fill(course);
  await page.getByLabel("Subject").fill("Social studies");
  await page.getByLabel("Class").fill("Class 8");
  await page.getByLabel("What students will learn").fill("How to read a map.");
  await page.getByLabel("Show to students").check();
  await page.getByRole("button", { name: "Save" }).click();
  const block = page.getByRole("region", { name: course });
  await block.getByRole("button", { name: "Add a lesson" }).click();
  await page.getByLabel("Chapter").fill("Basics");
  await page.getByLabel("Lesson title").fill("Map scale");
  await page.getByLabel("YouTube link").fill("https://youtu.be/abcdefghijk?t=5");
  await page.getByLabel("Notes").fill("Scale links a map to the ground.");
  await page.getByRole("button", { name: "Add a question" }).click();
  await page.getByLabel("Question", { exact: true }).fill("What does the scale show?");
  await page.getByLabel("Question 1, answer 1").fill("Distance");
  await page.getByLabel("Question 1, answer 2").fill("Colour");
  await page.getByLabel("Question 1, answer 3").fill("Height");
  await page.getByLabel("Question 1, answer 4").fill("Weather");
  await page.getByLabel("Show to students").check();
  await page.screenshot({ path: "shots/admin-lesson.png" });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(block.getByText("Map scale")).toBeVisible();
  await page.screenshot({ path: "shots/admin-courses.png" });

  await page.getByRole("link", { name: "Study library" }).click();
  await expect(page.getByRole("heading", { name: "Study library" })).toBeVisible();
  const title = `Algebra lesson ${run}`;

  await page.getByRole("button", { name: "Add a lesson" }).click();
  await page.getByLabel("Title").last().fill(title);
  await page.getByLabel("Official link").fill("https://example.com/algebra");
  await page.getByLabel("Source").fill("Example");
  await page.getByLabel("Why EduNest may use it").fill("Test only");
  await page.getByLabel("Show to students").check();
  await page.getByRole("button", { name: "Save" }).click();
  const lesson = page.getByRole("listitem").filter({ hasText: title });
  await expect(lesson).toContainText("Shown to students");
  await page.screenshot({ path: "shots/admin-library.png" });

  // A student sees it, and reports a problem with it.
  const student = createClient(url, publishable, { auth: { persistSession: false } });
  const signedIn = await student.auth.signInWithPassword({ email: studentEmail, password });
  expect(signedIn.error).toBeNull();
  const seen = await student.from("resources").select("id").eq("title", title).single();
  expect(seen.error).toBeNull();
  const reported = await student.from("content_reports").insert({ resource_id: seen.data!.id, reason: `Broken link ${run}` });
  expect(reported.error).toBeNull();

  await page.getByRole("link", { name: "Problem reports" }).click();
  const report = page.getByRole("listitem").filter({ hasText: `Broken link ${run}` });
  await expect(report).toBeVisible();
  await report.getByRole("button", { name: "Mark as fixed" }).click();
  await expect(report).toHaveCount(0);

  await page.getByRole("link", { name: "Study library" }).click();
  await page.getByRole("button", { name: `Edit ${title}` }).click();
  await page.screenshot({ path: "shots/admin-edit.png" });
  await page.getByLabel("Show to students").uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(lesson).toContainText("Hidden");
  expect((await student.from("resources").select("id").eq("title", title)).data).toEqual([]);

  await page.getByRole("button", { name: `Edit ${title}` }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(lesson).toHaveCount(0);

  await page.getByRole("link", { name: "Opportunities" }).click();
  await expect(page.getByRole("listitem").first()).toBeVisible();

  await page.getByRole("link", { name: "Students" }).click();
  await page.getByLabel("Search by name").fill("ravi");
  await page.getByRole("button", { name: "Change number for Ravi Kumar" }).last().click();
  await page.getByLabel("New mobile number").fill("12345");
  await page.locator("dialog").getByRole("button", { name: "Change number" }).click();
  await expect(page.getByText("Enter a 10-digit mobile number.")).toBeVisible();
  await page.getByLabel("New mobile number").fill("+91 98765 11111");
  await page.locator("dialog").getByRole("button", { name: "Change number" }).click();
  await expect(page.getByRole("cell", { name: "98765 11111" })).toBeVisible();
  await page.screenshot({ path: "shots/admin-students.png" });

  await page.getByRole("link", { name: "Change log" }).click();
  await expect(page.getByRole("cell", { name: "Changed a parent's number" }).first()).toBeVisible();
  await expect(page.getByRole("cell", { name: title }).first()).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
});
