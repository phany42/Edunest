import { useEffect, useRef, useState } from "react";
import { Nest } from "../art";
import { count } from "../format";
import { Notes } from "../Notes";
import { phone } from "../phone";
import { platform } from "../platform";
import type { Course, Done, Lesson, Me } from "../platform/types";
import { go } from "../route";
import { StudyBar, useStudy } from "../study/StudyMode";
import { Alert, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { Quiz } from "./Quiz";
import { remember, sendSessions } from "./session";
import { Video } from "./Video";

/** Counts study time while the lesson is on screen and study time is on, and how often the student leaves it. */
function useStudyTime(me: Me, subject: string, on: boolean) {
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

  return { here, timesLeft, total };
}

type RoomProps = { me: Me; course: Course; lessonId: string; done: Done; onDone: () => void };

/** The lesson and nothing else. */
export function Room({ me, course, lessonId, done, onDone }: RoomProps) {
  const { on, addVisit } = useStudy();
  const time = useStudyTime(me, course.subject, on);
  const [finished, setFinished] = useState<Set<string>>(new Set());
  const [noticeClosed, setNoticeClosed] = useState(0);
  const room = useRef<HTMLDivElement>(null);
  const index = course.lessons.findIndex((l) => l.id === lessonId);
  const info = course.lessons[index];
  const next = course.lessons[index + 1];
  const isDone = done.lessons.has(lessonId) || finished.has(lessonId);
  const doneCount = course.lessons.filter((l) => done.lessons.has(l.id) || finished.has(l.id)).length;

  // Runs after the time has been added up, because its effect comes later in this component.
  const lessons = useRef(0);
  lessons.current = finished.size;
  useEffect(() => () => addVisit({ ...time.total.current, lessons: lessons.current }), [time.total, addVisit]);

  useEffect(() => {
    scrollTo(0, 0);
    room.current?.focus({ preventScroll: true });
  }, [lessonId]);

  function complete() {
    setFinished((old) => (done.lessons.has(lessonId) ? old : new Set(old).add(lessonId)));
    onDone();
  }

  return (
    <div className="room" ref={room} tabIndex={-1}>
      <StudyBar>
        <Nest part={doneCount / course.lessons.length} size={44} />
        <p>
          <strong>{course.title}</strong>
          <a href={`#/course/${course.id}`}>
            Lesson {index + 1} of {course.lessons.length}
          </a>
        </p>
        {!phone && document.fullscreenEnabled && (
          <button
            className="quiet wide-only"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
          >
            Full screen
          </button>
        )}
      </StudyBar>
      {time.here && time.timesLeft > noticeClosed && (
        <div className="away" role="status">
          <p>You left the lesson {count(time.timesLeft, "time")}. The clock and the video stopped while you were away.</p>
          <button className="quiet" onClick={() => setNoticeClosed(time.timesLeft)}>
            Carry on
          </button>
        </div>
      )}
      <LessonView
        key={lessonId}
        lessonId={lessonId}
        title={info.title}
        here={time.here && on}
        isDone={isDone}
        nextTitle={next?.title}
        onComplete={complete}
        onNext={() => (next ? go(`learn/${course.id}/${next.id}`, true) : go(`course/${course.id}`, true))}
      />
    </div>
  );
}

type LessonViewProps = {
  lessonId: string;
  title: string;
  here: boolean;
  isDone: boolean;
  nextTitle?: string;
  onComplete: () => void;
  onNext: () => void;
};

function LessonView({ lessonId, title, here, isDone, nextTitle, onComplete, onNext }: LessonViewProps) {
  const [load] = useState(() => () => platform.lesson(lessonId));
  const loaded = useLoad(load);
  const { busy, problem, run } = useAction();
  const complete = () =>
    run(async () => {
      await platform.completeLesson(lessonId);
      onComplete();
    });

  return (
    <main>
      <h1>{title}</h1>
      <Loaded from={loaded}>
        {(lesson: Lesson) => (
          <div className="lesson">
            <div>
              {lesson.video && <Video id={lesson.video} title={title} playing={here} />}
              <Notes text={lesson.notes} />
              {lesson.questions.length > 0 && <Quiz lesson={lesson} onMarked={() => !isDone && complete()} />}
              <Alert>{problem}</Alert>
              <div className="onward">
                {!isDone && lesson.questions.length === 0 && (
                  <button disabled={busy} onClick={complete}>
                    Mark as done
                  </button>
                )}
                {isDone && (
                  <>
                    <p role="status">Lesson done.</p>
                    <button onClick={onNext}>{nextTitle ? `Next: ${nextTitle}` : "Finish the course"}</button>
                  </>
                )}
              </div>
            </div>
            <MyNote lesson={lesson} />
          </div>
        )}
      </Loaded>
    </main>
  );
}

function MyNote({ lesson }: { lesson: Lesson }) {
  const [text, setText] = useState(lesson.myNote);
  const [saved, setSaved] = useState(lesson.myNote);
  const [failed, setFailed] = useState(false);
  const latest = useRef({ text, saved });
  latest.current = { text, saved };

  useEffect(() => {
    if (text === saved) return;
    const wait = setTimeout(() => {
      platform.saveNote(lesson.id, text).then(
        () => {
          setSaved(text);
          setFailed(false);
        },
        () => setFailed(true),
      );
    }, 800);
    return () => clearTimeout(wait);
  }, [text, saved, lesson.id]);

  // Leaving within that short wait must not lose the last words.
  useEffect(
    () => () => {
      const { text: last, saved: stored } = latest.current;
      if (last !== stored) platform.saveNote(lesson.id, last).catch(() => {});
    },
    [lesson.id],
  );

  return (
    <aside>
      <label htmlFor="my-note">My notes</label>
      <textarea
        id="my-note"
        maxLength={10_000}
        placeholder="Write it in your own words. Only you can see this."
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <small role="status">{failed ? "Not saved yet. Check your internet." : text === saved ? (text ? "Saved" : "") : "Saving"}</small>
    </aside>
  );
}
