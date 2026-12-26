import { useEffect, useRef, useState } from "react";
import { Nest } from "../art";
import { count, duration } from "../format";
import { Notes } from "../Notes";
import { phone } from "../phone";
import { platform } from "../platform";
import type { Course, Done, Lesson, Me } from "../platform/types";
import { go } from "../route";
import { Alert, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { Quiz } from "./Quiz";
import { remember, sendSessions } from "./session";
import { Video } from "./Video";

type Summary = { studiedMs: number; timesLeft: number; lessons: number };

/**
 * Counts study time while the lesson is on screen, and how often the student leaves it. In the Android app it also
 * keeps other apps locked for as long as the room is open.
 */
function useStudyTime(me: Me, subject: string) {
  const [here, setHere] = useState(true);
  const [timesLeft, setTimesLeft] = useState(0);
  const [studiedMs, setStudiedMs] = useState(0);
  const save = useRef(() => {});

  useEffect(() => {
    const id = crypto.randomUUID();
    const startedAt = new Date().toISOString();
    let studied = 0;
    let left = 0;
    let since: number | null = performance.now();

    const count = () => {
      if (since === null) return;
      const now = performance.now();
      studied += now - since;
      since = now;
    };
    save.current = () => {
      count();
      remember({ id, studentId: me.id, subject, startedAt, studiedMs: studied, timesLeft: left });
    };
    const onVisibility = () => {
      if (document.hidden) {
        left++;
        save.current();
        since = null;
      } else {
        since = performance.now();
      }
      setTimesLeft(left);
      setHere(!document.hidden);
    };
    const clock = setInterval(() => {
      count();
      setStudiedMs(studied);
    }, 1_000);
    const saver = setInterval(() => save.current(), 10_000);
    const onHide = () => save.current();
    document.addEventListener("visibilitychange", onVisibility);
    addEventListener("pagehide", onHide);
    phone?.startLearning(subject);

    return () => {
      phone?.stopLearning();
      clearInterval(clock);
      clearInterval(saver);
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pagehide", onHide);
      save.current();
      void sendSessions(me.id);
    };
  }, [me.id, subject]);

  return { here, timesLeft, studiedMs };
}

type RoomProps = { me: Me; course: Course; lessonId: string; done: Done; onDone: () => void };

/** The lesson and nothing else, then a short summary once the student has left. */
export function Room(props: RoomProps) {
  const [summary, setSummary] = useState<Summary | null>(null);
  // The open room is gone by the time the summary shows, so the phone is already unlocked and the time saved.
  return summary ? <Leaving summary={summary} course={props.course} /> : <OpenRoom {...props} onLeave={setSummary} />;
}

function OpenRoom({ me, course, lessonId, done, onDone, onLeave }: RoomProps & { onLeave: (summary: Summary) => void }) {
  const time = useStudyTime(me, course.subject);
  const [finished, setFinished] = useState<Set<string>>(new Set());
  const [noticeClosed, setNoticeClosed] = useState(0);
  const room = useRef<HTMLDivElement>(null);
  const index = course.lessons.findIndex((l) => l.id === lessonId);
  const info = course.lessons[index];
  const next = course.lessons[index + 1];
  const isDone = done.lessons.has(lessonId) || finished.has(lessonId);
  const doneCount = course.lessons.filter((l) => done.lessons.has(l.id) || finished.has(l.id)).length;

  useEffect(() => {
    scrollTo(0, 0);
    room.current?.focus({ preventScroll: true });
  }, [lessonId]);

  function complete() {
    setFinished((old) => (done.lessons.has(lessonId) ? old : new Set(old).add(lessonId)));
    onDone();
  }
  const leave = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    onLeave({ studiedMs: time.studiedMs, timesLeft: time.timesLeft, lessons: finished.size });
  };

  return (
    <div className="room" ref={room} tabIndex={-1}>
      <header>
        <Nest part={doneCount / course.lessons.length} size={44} />
        <p>
          <strong>{course.title}</strong>
          <span>
            Lesson {index + 1} of {course.lessons.length}
          </span>
        </p>
        <time aria-label="Time studied">{duration(Math.floor(time.studiedMs / 60_000) * 60_000)}</time>
        {!phone && document.fullscreenEnabled && (
          <button
            className="quiet wide-only"
            onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
          >
            Full screen
          </button>
        )}
        <button className="outline" onClick={leave}>
          Finish studying
        </button>
      </header>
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
        here={time.here}
        isDone={isDone}
        nextTitle={next?.title}
        onComplete={complete}
        onNext={() => (next ? go(`learn/${course.id}/${next.id}`, true) : leave())}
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

function Leaving({ summary, course }: { summary: Summary; course: Course }) {
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>{summary.studiedMs < 60_000 ? "Come back when you are ready" : `You studied for ${duration(summary.studiedMs)}`}</h1>
        <p>
          {summary.lessons > 0 && `You finished ${count(summary.lessons, "lesson")}. `}
          {summary.studiedMs < 60_000 ? "" : summary.timesLeft === 0 ? "You never left the lesson." : `You left the lesson ${count(summary.timesLeft, "time")}.`}
          {phone && " Your other apps are open again."}
        </p>
        <div className="actions">
          <button onClick={() => go("home", true)}>Go to my home page</button>
          <button className="outline" onClick={() => go(`course/${course.id}`, true)}>
            Back to the course
          </button>
        </div>
      </main>
    </div>
  );
}
