import { createServer } from "node:http";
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

type Mail = { from: string; to: string; subject: string; text: string };
const mails: Mail[] = [];
/** Mails to this address fail until it is emptied. */
let broken = "";
// Stands in for the mail service. The server functions find it through MAIL_URL, set in platform.yml.
const mailService = createServer(async (request, response) => {
  let body = "";
  for await (const part of request) body += part;
  const mail: Mail = JSON.parse(body);
  const ok = mail.to !== broken && request.headers.authorization === `Bearer ${process.env.MAIL_KEY}`;
  if (ok) mails.push(mail);
  response.writeHead(ok ? 200 : 500, { "Content-Type": "application/json" }).end("{}");
});
const startJob = (name: string, key = process.env.SCHEDULE_KEY!) =>
  fetch(`${url}/functions/v1/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishable, "x-schedule-key": key },
    body: "{}",
  });
const signedIn = async (email: string) => {
  const client = createClient(url, publishable, { auth: { persistSession: false } });
  expect((await client.auth.signInWithPassword({ email, password })).error).toBeNull();
  return client;
};

test.afterAll(() => void mailService.close());
test.beforeAll(async () => {
  await new Promise<void>((resolve) => mailService.listen(4190, "0.0.0.0", resolve));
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
  await page.getByLabel("Your email address").fill("home@example.com");
  await page.getByRole("button", { name: "Send me the report" }).click();
  await expect(page.getByText("Every evening at 8:30 the report goes to home@example.com.")).toBeVisible();
});

test("each approved child's parent gets one mail a day, and a failed one is tried again", async () => {
  // Kiran's parent asked for it in the test before this one. Ravi's parent does now.
  const parent = createClient(url, publishable, { auth: { persistSession: false } });
  const phone = "919876500000";
  expect((await parent.auth.signInWithOtp({ phone })).error).toBeNull();
  const { data, error } = await parent.auth.verifyOtp({ phone, token: "123456", type: "sms" });
  expect(error).toBeNull();
  const [ravi] = (await parent.rpc("my_children")).data as { student_id: string }[];
  expect((await parent.rpc("approve_child", { child: ravi.student_id })).error).toBeNull();
  expect((await parent.from("parent_contacts").insert({ parent_id: data.user!.id, email: "ravi.home@example.com" })).error).toBeNull();

  expect((await startJob("daily-report", "wrong")).status).toBe(401);
  expect(mails).toEqual([]);

  broken = "home@example.com";
  expect(await (await startJob("daily-report")).json()).toEqual({ sent: 1, failed: 1 });
  expect(mails.map((m) => m.to)).toEqual(["ravi.home@example.com"]);
  expect(mails[0].subject).toBe("Ravi has not studied on EduNest today");

  broken = "";
  expect(await (await startJob("daily-report")).json()).toEqual({ sent: 1, failed: 0 });
  expect(mails[1].to).toBe("home@example.com");
  expect(mails[1].subject).toMatch(/^Kiran .*finished 1 lesson/);
  expect(mails[1].text).toContain("https://edunest.example/#/parent");
  expect(mails[1].text).toContain("To stop it");
  expect(await (await startJob("daily-report")).json()).toEqual({ sent: 0, failed: 0 });
  mails.length = 0;
});

test("EduNest applies by email for an adult who switched it on", async ({ page }) => {
  const email = `meera.${run}@example.com`;
  const registered = await fetch(`${url}/functions/v1/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishable },
    body: JSON.stringify({ full_name: "Meera Nair", email, parent_name: "Anil Nair", parent_phone: "919812300000", password, parent_agreed: true, class_level: "College" }),
  });
  expect(registered.ok, await registered.text()).toBe(true);
  const student = await signedIn(email);
  const { id } = (await student.auth.getUser()).data.user!;
  expect((await student.from("student_cvs").insert({ student_id: id, headline: "final year B.Com. student" })).error).toBeNull();
  const admin = await signedIn(adminEmail);
  const opening = { kind: "internship", organisation: "Example Labs", url: "https://example.com/", source_name: "Example Labs", checked_on: "2026-12-26", published: true };
  const agreed = { apply_email: "jobs@example.com", employer_agreed_on: "2026-12-01" };
  const added = await admin.from("opportunities").insert([
    { ...opening, title: "Accounts internship", ...agreed },
    { ...opening, title: "Internship without a yes" },
  ]);
  expect(added.error).toBeNull();

  expect(await (await startJob("auto-apply")).json(), "not before it is switched on").toEqual({ sent: 0, failed: 0 });
  expect((await student.rpc("set_auto_apply", { switch_on: true, i_am_18: true })).error).toBeNull();
  expect(await (await startJob("auto-apply")).json()).toEqual({ sent: 1, failed: 0 });
  expect(mails.map((m) => m.to)).toEqual(["jobs@example.com", email]);
  expect(mails[0].subject).toBe("Application from Meera Nair: Accounts internship");
  expect(mails[0].text).toContain(`You can write to me at: ${email}`);
  expect(await (await startJob("auto-apply")).json()).toEqual({ sent: 0, failed: 0 });

  await page.goto("/");
  await page.getByRole("link", { name: "Student sign in" }).click();
  await page.getByLabel(/User ID/).fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.goto("/#/career/applications");
  await expect(page.getByRole("heading", { name: "Accounts internship" })).toBeVisible();
  await expect(page.getByText("EduNest sent it by email")).toBeVisible();
  await admin.from("opportunities").delete().eq("organisation", "Example Labs");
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
  await page.locator("dialog").getByLabel("Class").fill("Class 8");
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
