import { platform } from "../platform";
import { Problem, type Session } from "../platform/types";

// Study time is written to this device every few seconds and sent to the platform when the student leaves the room.
// If the phone dies in between, the time is sent on the next visit.
const KEY = "edunest.sessions.v1";
const SHORTEST = 5_000;
const LONGEST = 3 * 3_600_000;

const read = (): Session[] => JSON.parse(localStorage.getItem(KEY) ?? "[]");
const write = (sessions: Session[]) => localStorage.setItem(KEY, JSON.stringify(sessions));

export function remember(session: Session) {
  if (session.studiedMs < SHORTEST) return;
  const kept = { ...session, studiedMs: Math.min(Math.round(session.studiedMs), LONGEST) };
  write([...read().filter((s) => s.id !== session.id), kept]);
}

/** Sends this student's waiting sessions. Any that cannot be sent now stay for next time. */
export async function sendSessions(studentId: string) {
  for (const session of read().filter((s) => s.studentId === studentId)) {
    try {
      await platform.addSession(session);
    } catch (error) {
      if (error instanceof Problem) return;
      throw error;
    }
    write(read().filter((s) => s.id !== session.id));
  }
}
