import { courses } from "../../content/courses";
import type { DayReport } from "../types";
import { indianDay } from "./play";

type Active = {
  sessions: { startedAt: string; studiedMs: number; timesLeft: number }[];
  completed: Record<string, string>;
  answers: { correct: boolean; at: string }[];
  studyTimes: { startedAt: string; endedEarly: boolean }[];
};
const titles = new Map(courses.flatMap((c) => c.lessons.map((l) => [l.id, l.title])));

/** What a student did on one Indian day. The same rule as private.day_report in the database. */
export function dayReport(student: Active, day: string): DayReport {
  const onDay = (time: string) => indianDay(Date.parse(time)) === day;
  const sessions = student.sessions.filter((s) => onDay(s.startedAt));
  const answers = student.answers.filter((a) => onDay(a.at));
  return {
    studiedMs: sessions.reduce((n, s) => n + s.studiedMs, 0),
    lessons: Object.entries(student.completed)
      .filter(([, at]) => onDay(at))
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([id]) => titles.get(id) ?? id),
    right: answers.filter((a) => a.correct).length,
    answered: answers.length,
    endedEarly: student.studyTimes.filter((t) => onDay(t.startedAt) && t.endedEarly).length,
    timesLeft: sessions.reduce((n, s) => n + s.timesLeft, 0),
  };
}
