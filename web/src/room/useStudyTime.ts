import { useEffect, useRef, useState } from "react";
import type { Me } from "../platform/types";
import { useStudy } from "../study/StudyMode";
import { remember, sendSessions } from "./session";

/**
 * Counts study time while this page is on screen and study time is on, and how often the student leaves it. `lessons`
 * holds how many lessons were finished here.
 */
export function useStudyTime(me: Me, subject: string, lessons: { current: number }) {
  const { on, addVisit } = useStudy();
  const [here, setHere] = useState(true);
  const [timesLeft, setTimesLeft] = useState(0);
  const total = useRef({ studiedMs: 0, timesLeft: 0 });
  const setCounting = useRef((_: boolean) => {});

  useEffect(() => {
    const id = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    const sum = { studiedMs: 0, timesLeft: 0 };
    total.current = sum;
    let since: number | null = null;
    let counting = false;

    const count = () => {
      const now = performance.now();
      if (since !== null) sum.studiedMs += now - since;
      since = counting && !document.hidden ? now : null;
    };
    setCounting.current = (value) => {
      counting = value;
      count();
    };
    const save = () => {
      count();
      remember({ id, studentId: me.id, subject, startedAt, ...sum });
    };
    const onVisibility = () => {
      if (document.hidden && counting) sum.timesLeft++;
      save();
      setTimesLeft(sum.timesLeft);
      setHere(!document.hidden);
    };
    const saver = setInterval(save, 10_000);
    document.addEventListener("visibilitychange", onVisibility);
    addEventListener("pagehide", save);

    return () => {
      clearInterval(saver);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pagehide", save);
      save();
      void sendSessions(me.id);
    };
  }, [me.id, subject]);
  useEffect(() => setCounting.current(on), [on]);
  // Its cleanup runs after the one above, so the time is already added up.
  useEffect(() => () => addVisit({ ...total.current, lessons: lessons.current }), [addVisit, lessons]);

  return { here: here && on, timesLeft };
}
