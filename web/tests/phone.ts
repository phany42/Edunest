import { expect, type Page } from "@playwright/test";

export const asSampleStudent = async (page: Page) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Look around as a sample student" }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
};

type Fake = { calls: string[]; canLock: boolean; canUnlock: boolean; leftMs: number; voices: string[]; reminder: string };

/** Makes the site believe that it runs inside the Android app. Every request to the phone is written to `calls`. */
export const fakePhone = (page: Page, start: Partial<Fake> = {}) =>
  page.addInitScript((given) => {
    const fake = { calls: [] as string[], canLock: true, canUnlock: true, leftMs: 0, voices: [] as string[], reminder: "", ...given };
    const note = (name: string) => (value?: unknown) => void fake.calls.push(value === undefined ? name : `${name} ${value}`);
    Object.assign(window, {
      fake,
      EduNestPhone: {
        canLock: () => fake.canLock,
        openLockSetup: note("setup"),
        chooseApps: note("apps"),
        chooseCallers: note("callers"),
        share: note("share"),
        startStudy(minutes: number) {
          fake.calls.push(`start ${minutes}`);
          fake.leftMs = minutes * 60_000;
        },
        extendStudy: note("extend"),
        stopStudy() {
          fake.calls.push("stop");
          fake.leftMs = 0;
        },
        studyLeftMs: () => fake.leftMs,
        canUnlock: () => fake.canUnlock,
        askUnlock: note("unlock"),
        reminder: () => fake.reminder,
        setReminder(time: string) {
          fake.calls.push(`remind ${time}`);
          fake.reminder = time;
        },
        canSpeak: (lang: string) => fake.voices.includes(lang),
        speak: (text: string, lang: string) => void fake.calls.push(`speak ${lang} ${text}`),
      },
    });
  }, start);

const fake = (page: Page) => page.evaluate(() => (window as unknown as { fake: Fake }).fake);
export const phoneCalls = async (page: Page) => (await fake(page)).calls;
export const changePhone = (page: Page, change: Partial<Fake>, event = "phonechange", detail = "") =>
  page.evaluate(
    ([values, name, said]) => {
      Object.assign((window as unknown as { fake: Fake }).fake, values);
      dispatchEvent(new CustomEvent(name, { detail: said }));
    },
    [change, event, detail] as const,
  );

/** The phone's answer to its own face, fingerprint or PIN check. */
export async function answerUnlock(page: Page, detail: "yes" | "no") {
  await expect.poll(async () => (await phoneCalls(page)).at(-1)).toBe("unlock");
  await page.evaluate((answer) => dispatchEvent(new CustomEvent("phoneunlock", { detail: answer })), detail);
}
