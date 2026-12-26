import { expect, type Page } from "@playwright/test";

export const asSampleStudent = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around as a sample student" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
};

type Fake = { calls: string[]; canLock: boolean; canUnlock: boolean };

/** Makes the site believe that it runs inside the Android app. Every request to the phone is written to `calls`. */
export const fakePhone = (page: Page, start: Partial<Fake> = {}) =>
  page.addInitScript((given) => {
    const fake = { calls: [] as string[], canLock: true, canUnlock: true, ...given };
    const note = (name: string) => (value?: unknown) => void fake.calls.push(value === undefined ? name : `${name} ${value}`);
    Object.assign(window, {
      fake,
      EduNestPhone: {
        canLock: () => fake.canLock,
        openLockSetup: note("setup"),
        chooseApps: note("apps"),
        chooseCallers: note("callers"),
        share: note("share"),
        startLearning: note("start"),
        stopLearning: note("stop"),
        canUnlock: () => fake.canUnlock,
        askUnlock: note("unlock"),
      },
    });
  }, start);

const fake = (page: Page) => page.evaluate(() => (window as unknown as { fake: Fake }).fake);
export const phoneCalls = async (page: Page) => (await fake(page)).calls;
export const changePhone = (page: Page, change: Partial<Fake>, event = "phonechange") =>
  page.evaluate(
    ([values, name]) => {
      Object.assign((window as unknown as { fake: Fake }).fake, values);
      dispatchEvent(new Event(name));
    },
    [change, event] as const,
  );

/** The phone's answer to its own face, fingerprint or PIN check. */
export async function answerUnlock(page: Page, detail: "yes" | "no") {
  await expect.poll(async () => (await phoneCalls(page)).at(-1)).toBe("unlock");
  await page.evaluate((answer) => dispatchEvent(new CustomEvent("phoneunlock", { detail: answer })), detail);
}
