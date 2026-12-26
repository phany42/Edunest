import { platform } from "../platform";
import { Problem, type StudyTime } from "../platform/types";

/** The study time that is running now. In a browser it goes on after a reload. */
export type Running = StudyTime & { studentId: string; endsAt: number };
type Kept = { running: Running | null; waiting: (StudyTime & { studentId: string })[] };

const KEY = "edunest.study.v1";
const read = (): Kept => JSON.parse(localStorage.getItem(KEY) ?? '{"running":null,"waiting":[]}');
const write = (kept: Kept) => localStorage.setItem(KEY, JSON.stringify(kept));

export const running = () => read().running;
export const isStudying = () => running() !== null;
export const keepRunning = (now: Running) => write({ ...read(), running: now });

/** Ends the running study time. It waits on this device until the platform has it. */
export function endRunning(endedEarly: boolean) {
  const { running: now, waiting } = read();
  if (!now) return;
  const { endsAt: _, ...time } = now;
  write({ running: null, waiting: [...waiting, { ...time, endedEarly }] });
}

export async function sendStudyTimes(studentId: string) {
  for (const { studentId: owner, ...time } of read().waiting) {
    if (owner !== studentId) continue;
    try {
      await platform.addStudyTime(time);
    } catch (error) {
      if (error instanceof Problem) return;
      throw error;
    }
    const kept = read();
    write({ ...kept, waiting: kept.waiting.filter((t) => t.id !== time.id) });
  }
}
