import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Nest } from "../art";
import { count, duration } from "../format";
import { phone, useCanLock } from "../phone";
import type { Me } from "../platform/types";
import { go } from "../route";
import { askPhone } from "../Unlock";
import { endRunning, keepRunning, type Running, running, sendStudyTimes } from "./times";

const CHOICES = [15, 25, 45, 60, 90, 120];
const LONGEST = 180;
const MORE = 15;
const minutes = (n: number) => n * 60_000;

/** What happened in one visit to a course. */
export type Visit = { studiedMs: number; timesLeft: number; lessons: number };
const nothing: Visit = { studiedMs: 0, timesLeft: 0, lessons: 0 };

type Study = {
  /** False too while the student is asked what to do after the time is over. */
  on: boolean;
  /** The time is over and the student is choosing whether to go on. */
  isOver: boolean;
  leftMs: number;
  start(minutes: number): Promise<void>;
  extend(minutes: number): void;
  finish(): void;
  addVisit(visit: Visit): void;
};
const StudyContext = createContext<Study | null>(null);
export const useStudy = () => useContext(StudyContext)!;

/** In the Android app the phone's own clock decides, because it cannot be changed by the student. */
const leftOf = (now: Running) => Math.max(0, phone ? phone.studyLeftMs() : now.endsAt - Date.now());

function carryOn(me: Me): Running | null {
  const now = running();
  if (!now) return null;
  // A page that loads again in the app means that EduNest was closed, and that ends the lock.
  if (phone || now.studentId !== me.id || leftOf(now) === 0) {
    phone?.stopStudy();
    endRunning(true);
    return null;
  }
  return now;
}

/** Keeps the chosen study time, whichever page is open, and shows how it went at the end. */
export function StudyProvider({ me, children }: { me: Me; children: ReactNode }) {
  const [now, setNow] = useState(() => carryOn(me));
  const [leftMs, setLeftMs] = useState(() => (now ? leftOf(now) : 0));
  const [isOver, setIsOver] = useState(false);
  const [visits, setVisits] = useState(nothing);
  const [showsSummary, setShowsSummary] = useState(false);
  const on = now !== null && !isOver;

  useEffect(() => void sendStudyTimes(me.id), [me.id]);

  const timeIsUp = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    setIsOver(true);
  }, []);
  const end = useCallback(
    (early: boolean) => {
      phone?.stopStudy();
      if (document.fullscreenElement) void document.exitFullscreen();
      endRunning(early);
      void sendStudyTimes(me.id);
      setNow(null);
      setIsOver(false);
      setShowsSummary(true);
    },
    [me.id],
  );

  useEffect(() => {
    if (!on) return;
    const check = () => {
      const left = leftOf(now);
      setLeftMs(left);
      if (!phone && left === 0) timeIsUp();
    };
    const clock = setInterval(check, 1_000);
    const onPhone = (event: Event) => ((event as CustomEvent<string>).detail === "early" ? end(true) : timeIsUp());
    addEventListener("studychange", onPhone);
    return () => {
      clearInterval(clock);
      removeEventListener("studychange", onPhone);
    };
  }, [on, now, timeIsUp, end]);

  const addVisit = useCallback(
    (visit: Visit) =>
      setVisits((old) => ({
        studiedMs: old.studiedMs + visit.studiedMs,
        timesLeft: old.timesLeft + visit.timesLeft,
        lessons: old.lessons + visit.lessons,
      })),
    [],
  );

  const study = useMemo<Study>(() => {
    const run = (next: Running, length: number) => {
      keepRunning(next);
      setNow(next);
      setIsOver(false);
      setLeftMs(minutes(length));
    };
    return {
      on,
      isOver,
      leftMs,
      addVisit,
      async start(length) {
        if (now || !(await askPhone())) return;
        phone?.startStudy(length);
        setVisits(nothing);
        run(
          {
            id: crypto.randomUUID(),
            studentId: me.id,
            startedAt: new Date().toISOString(),
            plannedMinutes: length,
            endedEarly: false,
            endsAt: Date.now() + minutes(length),
          },
          length,
        );
      },
      extend(more) {
        if (!now || now.plannedMinutes + more > LONGEST) return;
        const left = isOver ? 0 : leftOf(now);
        // Once the time is over the phone has already opened the other apps again.
        if (left === 0) phone?.startStudy(more);
        else phone?.extendStudy(more);
        const next = { ...now, plannedMinutes: now.plannedMinutes + more, endsAt: Date.now() + left + minutes(more) };
        run(next, left / 60_000 + more);
      },
      finish: () => end(!isOver),
    };
  }, [on, leftMs, now, isOver, me.id, addVisit, end]);

  return (
    <StudyContext value={study}>
      {showsSummary ? <Summary visits={visits} onClose={() => setShowsSummary(false)} /> : children}
      {isOver && now && <TimeIsOver planned={now.plannedMinutes} />}
    </StudyContext>
  );
}

/** Shows its content only during study time, and asks for a study time before that. */
export function StudyGate({ children }: { children: ReactNode }) {
  const { on, isOver, start } = useStudy();
  const canLock = useCanLock();
  const [chosen, setChosen] = useState<number | null>(null);

  useEffect(() => {
    if (!canLock || chosen === null) return;
    setChosen(null);
    void start(chosen);
  }, [canLock, chosen, start]);

  // Stays open while the student decides whether to go on, so no answer or note is lost.
  if (on || isOver) return children;
  if (chosen !== null && !canLock) return <AllowLock onLater={() => setChosen(null)} />;
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>How long will you study?</h1>
        <p>
          {phone
            ? "Other apps and notifications wait until your time is over. Phone calls still work."
            : "Only the Android app can keep other apps closed. Here, EduNest counts how often you leave."}
        </p>
        <div className="actions">
          {CHOICES.map((choice) => (
            <button key={choice} onClick={() => setChosen(choice)}>
              {duration(minutes(choice))}
            </button>
          ))}
        </div>
        {phone && (
          <div className="actions">
            <button className="quiet" onClick={() => phone!.chooseApps()}>
              Apps you may use
            </button>
            <button className="quiet" onClick={() => phone!.chooseCallers()}>
              Who may call
            </button>
          </div>
        )}
        <button className="outline" onClick={() => go("home", true)}>
          Not now
        </button>
      </main>
    </div>
  );
}

/** Shown in the Android app until the student has allowed EduNest to lock other apps. */
function AllowLock({ onLater }: { onLater: () => void }) {
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>Let EduNest keep other apps closed</h1>
        <p>Study time is free of distractions only if EduNest may lock other apps and silence notifications. You need to allow this once.</p>
        <div className="actions">
          <button onClick={() => phone!.openLockSetup()}>Set it up</button>
          <button className="outline" onClick={onLater}>
            Not now
          </button>
        </div>
      </main>
    </div>
  );
}

/** The bar at the top of every page during study time. */
export function StudyBar({ children }: { children?: ReactNode }) {
  const { on, leftMs, finish } = useStudy();
  const [asks, setAsks] = useState(false);
  const left = duration(Math.ceil(leftMs / 60_000) * 60_000);
  return (
    <header className="study-bar">
      {children ?? <p />}
      <time aria-label="Study time left">{left}</time>
      <button className="outline" onClick={() => setAsks(true)}>
        End study time
      </button>
      {asks && on && (
        <Ask title="End your study time now?" onClose={() => setAsks(false)}>
          <p>You chose this time yourself, and {left} is left.</p>
          <div className="actions">
            <button onClick={() => setAsks(false)}>Keep studying</button>
            <button className="outline" onClick={finish}>
              End now
            </button>
          </div>
        </Ask>
      )}
    </header>
  );
}

function TimeIsOver({ planned }: { planned: number }) {
  const { extend, finish } = useStudy();
  return (
    <Ask title={`Your ${planned} minutes are done`}>
      <p>{phone ? "Your other apps are open again." : "Well done."}</p>
      <div className="actions">
        <button onClick={finish}>Finish</button>
        {planned + MORE <= LONGEST && (
          <button className="outline" onClick={() => extend(MORE)}>
            {MORE} more minutes
          </button>
        )}
      </div>
    </Ask>
  );
}

/** Without onClose the question has to be answered. */
function Ask({ title, onClose, children }: { title: string; onClose?: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.showModal(), []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose?.();
      }}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  );
}

function Summary({ visits, onClose }: { visits: Visit; onClose: () => void }) {
  const short = visits.studiedMs < 60_000;
  useEffect(() => void scrollTo(0, 0), []);
  const leave = (page: string) => {
    go(page, true);
    onClose();
  };
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>{short ? "Come back when you are ready" : `You studied for ${duration(visits.studiedMs)}`}</h1>
        <p>
          {visits.lessons > 0 && `You finished ${count(visits.lessons, "lesson")}. `}
          {!short && (visits.timesLeft === 0 ? "You never left the lesson. " : `You left the lesson ${count(visits.timesLeft, "time")}. `)}
          {phone && "Your other apps are open again."}
        </p>
        <div className="actions">
          <button onClick={() => leave("home")}>Go to my home page</button>
          <button className="outline" onClick={() => leave("courses")}>
            See my courses
          </button>
        </div>
      </main>
    </div>
  );
}

/** For pages that have nothing to do with studying. */
export function OpensLater() {
  return (
    <div className="missing">
      <h1>This opens when your study time is over</h1>
      <p>
        <a href="#/courses">Back to my courses</a>
      </p>
    </div>
  );
}
