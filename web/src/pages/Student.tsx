import { useCallback, useEffect, useMemo, useState } from "react";
import { Cover, Icon, type IconName, Nest } from "../art";
import { count, duration, firstName, showDate, weekday } from "../format";
import { phone, useCanLock } from "../phone";
import { platform } from "../platform";
import type { Course, Done, LeaderboardRow, LessonInfo, LibraryLink, Me, Opportunity, Report } from "../platform/types";
import { Room } from "../room/Room";
import { sendSessions } from "../room/session";
import { go, useRoute } from "../route";
import { Alert, Bar, Field, Form, Loaded, Pills, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { Account } from "./Account";
import { ReportView } from "./ReportView";

const pages: Record<string, { label: string; icon: IconName }> = {
  home: { label: "Home", icon: "home" },
  courses: { label: "Courses", icon: "courses" },
  library: { label: "Library", icon: "library" },
  opportunities: { label: "Opportunities", icon: "chances" },
  progress: { label: "Progress", icon: "progress" },
};

type Learning = { courses: Course[]; done: Done };
const loadLearning = async (): Promise<Learning> => {
  const [courses, done] = await Promise.all([platform.courses(), platform.done()]);
  return { courses, done };
};

type Props = { me: Me; onSignedOut: () => Promise<void>; onChanged: () => Promise<void> };

export function StudentPortal({ me, onSignedOut, onChanged }: Props) {
  const [page, id, lessonId] = useRoute();
  const learning = useLoad(loadLearning);
  const canLock = useCanLock();
  const active = page === "course" ? "courses" : page in pages ? page : "home";
  useEffect(() => void sendSessions(me.id), [me.id]);
  useEffect(() => void scrollTo(0, 0), [page, id]);

  if (page === "learn") {
    return (
      <Loaded from={learning}>
        {({ courses, done }) => {
          const course = courses.find((c) => c.id === id);
          if (!course?.lessons.some((l) => l.id === lessonId)) return <Missing />;
          if (!canLock) return <AllowLock />;
          return <Room key={id} me={me} course={course} lessonId={lessonId} done={done} onDone={learning.reload} />;
        }}
      </Loaded>
    );
  }
  return (
    <div className="portal">
      <header>
        <a className="brand" href="#/home">
          <Nest />
          EduNest
        </a>
        <nav aria-label="Main">
          {Object.entries(pages).map(([name, { label, icon }]) => (
            <a key={name} href={`#/${name}`} aria-current={name === active ? "page" : undefined}>
              <Icon name={icon} />
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {page === "library" ? (
          <Library />
        ) : page === "opportunities" ? (
          <Opportunities />
        ) : page === "progress" ? (
          <Progress me={me} onChanged={onChanged} onSignedOut={onSignedOut} />
        ) : (
          <Loaded from={learning}>
            {({ courses, done }) => {
              if (page === "courses") return <Courses me={me} courses={courses} done={done} />;
              if (page === "course") {
                const course = courses.find((c) => c.id === id);
                return course ? <CoursePage course={course} done={done} /> : <Missing />;
              }
              return <Home me={me} courses={courses} done={done} />;
            }}
          </Loaded>
        )}
      </main>
    </div>
  );
}

const Missing = () => (
  <div className="missing">
    <h1>This page is not here any more</h1>
    <p>
      <a href="#/courses">See all courses</a>
    </p>
  </div>
);

/** Shown in the Android app until the student has allowed EduNest to lock other apps. */
function AllowLock() {
  return (
    <div className="room leaving">
      <main>
        <Nest size={120} />
        <h1>Let EduNest keep other apps closed</h1>
        <p>Lessons are free of distractions only if EduNest may lock social apps and silence notifications. You need to allow this once.</p>
        <div className="actions">
          <button onClick={() => phone!.openLockSetup()}>Set it up</button>
          <button className="outline" onClick={() => go("home", true)}>
            Not now
          </button>
        </div>
      </main>
    </div>
  );
}

const finishedIn = (course: Course, done: Done) => course.lessons.filter((l) => done.lessons.has(l.id)).length;
const nextIn = (course: Course, done: Done) => course.lessons.find((l) => !done.lessons.has(l.id));

/** The course to carry on with: the one studied last, then any that was started, then one for the student's class. */
function chooseNext(me: Me, courses: Course[], done: Done): { course: Course; lesson: LessonInfo } | null {
  const open = courses.filter((c) => nextIn(c, done));
  const course =
    open.find((c) => c.lessons.some((l) => l.id === done.last)) ??
    open.find((c) => finishedIn(c, done) > 0) ??
    open.find((c) => c.level === me.level) ??
    open[0];
  return course ? { course, lesson: nextIn(course, done)! } : null;
}

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

const loadReport = () => platform.report();

function Home({ me, courses, done }: { me: Me } & Learning) {
  const week = useLoad(loadReport);
  const next = chooseNext(me, courses, done);
  const started = courses.filter((c) => finishedIn(c, done) > 0 && nextIn(c, done) && c.id !== next?.course.id);
  const fresh = courses
    .filter((c) => finishedIn(c, done) === 0 && c.id !== next?.course.id)
    .sort((a, b) => Number(b.level === me.level) - Number(a.level === me.level))
    .slice(0, 4);
  return (
    <>
      <h1>
        {greeting()}, {firstName(me.name)}
      </h1>
      {next ? (
        <section className="next">
          <Cover subject={next.course.subject} course={next.course.id} />
          <div>
            <p>
              {finishedIn(next.course, done) > 0 ? "Carry on with" : "Begin with"} {next.course.title}
            </p>
            <h2>{next.lesson.title}</h2>
            <p>
              {next.lesson.minutes} min{next.lesson.hasVideo && ", with a video"}
            </p>
            <a className="button" href={`#/learn/${next.course.id}/${next.lesson.id}`}>
              Start the lesson
            </a>
          </div>
        </section>
      ) : (
        <p>You have finished every lesson here. New ones will show up on this page.</p>
      )}
      <Loaded from={week}>{(report: Report) => <Week report={report} />}</Loaded>
      {started.length > 0 && <Shelf title="Also in progress" courses={started} done={done} />}
      {fresh.length > 0 && <Shelf title="Something new" courses={fresh} done={done} />}
    </>
  );
}

function Week({ report }: { report: Report }) {
  const days = report.days.filter((d) => d.studiedMs > 0).length;
  return (
    <section className="week">
      <h2>{days === 0 ? "Your week starts with one lesson" : `${duration(report.studiedMs)} on ${count(days, "day")} this week`}</h2>
      <ol>
        {report.days.map((day) => (
          <li key={day.day} className={day.studiedMs > 0 ? "on" : undefined} aria-label={`${weekday(day.day, "long")}: ${duration(day.studiedMs)}`}>
            <Nest part={Math.min(1, day.studiedMs / 1_800_000)} size={44} />
            {weekday(day.day)}
          </li>
        ))}
      </ol>
      <p className="hint">A nest is full after 30 minutes.</p>
    </section>
  );
}

function Shelf({ title, courses, done }: { title?: string; courses: Course[]; done: Done }) {
  return (
    <section>
      {title && <h2>{title}</h2>}
      <ul className="shelf">
        {courses.map((course) => {
          const finished = finishedIn(course, done);
          return (
            <li key={course.id}>
              <a href={`#/course/${course.id}`}>
                <Cover subject={course.subject} course={course.id} />
                <strong>{course.title}</strong>
                <span>
                  {course.subject}, {course.level}
                </span>
                {finished > 0 ? (
                  <Bar part={finished / course.lessons.length} label={`${finished} of ${course.lessons.length} lessons done`} />
                ) : (
                  <span>{count(course.lessons.length, "lesson")}</span>
                )}
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Courses({ me, courses, done }: { me: Me } & Learning) {
  const [subject, setSubject] = useState("all");
  const [search, setSearch] = useState("");
  const [mine, setMine] = useState(false);
  const subjects = useMemo(() => [...new Set(courses.map((c) => c.subject))], [courses]);
  const words = search.trim().toLowerCase();
  const shown = courses.filter(
    (c) =>
      (subject === "all" || c.subject === subject) &&
      (!mine || c.level === me.level || c.level === "All classes") &&
      (!words || [c.title, c.about, c.subject, ...c.lessons.map((l) => l.title)].some((text) => text.toLowerCase().includes(words))),
  );
  return (
    <>
      <h1>Courses</h1>
      <div className="filters">
        <Field label="Search courses and lessons" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Pills
          label="Subject"
          options={[["all", "All subjects"], ...subjects.map((s) => [s, s] as const)]}
          value={subject}
          onChange={setSubject}
        />
        {me.level && (
          <label className="check">
            <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />
            Only for {me.level}
          </label>
        )}
      </div>
      {shown.length ? <Shelf courses={shown} done={done} /> : <p>No course matches. Try another word or subject.</p>}
    </>
  );
}

function CoursePage({ course, done }: { course: Course; done: Done }) {
  const finished = finishedIn(course, done);
  const next = nextIn(course, done);
  const chapters = [...new Set(course.lessons.map((l) => l.chapter))];
  const minutes = course.lessons.reduce((sum, l) => sum + l.minutes, 0);
  return (
    <>
      <section className="next">
        <Cover subject={course.subject} course={course.id} />
        <div>
          <p>
            {course.subject}, {course.level}
          </p>
          <h1>{course.title}</h1>
          <p>{course.about}</p>
          <p>
            {count(course.lessons.length, "lesson")}, about {duration(minutes * 60_000)}
          </p>
          <Bar part={finished / course.lessons.length} label={`${finished} of ${course.lessons.length} lessons done`} />
          <a className="button" href={`#/learn/${course.id}/${(next ?? course.lessons[0]).id}`}>
            {finished === 0 ? "Start the course" : next ? "Carry on" : "Go through it again"}
          </a>
        </div>
      </section>
      {chapters.map((chapter) => (
        <section key={chapter} className="chapter">
          <h2>{chapter}</h2>
          <ol>
            {course.lessons
              .filter((l) => l.chapter === chapter)
              .map((lesson) => {
                const best = done.best.get(lesson.id);
                return (
                  <li key={lesson.id}>
                    <a href={`#/learn/${course.id}/${lesson.id}`}>
                      <Nest part={done.lessons.has(lesson.id) ? 1 : 0} size={36} />
                      <strong>{lesson.title}</strong>
                      <span>
                        {lesson.minutes} min{lesson.hasVideo && ", video"}
                      </span>
                      <span>{done.lessons.has(lesson.id) ? (best ? `Done, ${best.score} of ${best.total} right` : "Done") : ""}</span>
                    </a>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </>
  );
}

const reasons = ["The link does not work", "The information is wrong", "It is unsafe or asks for money"];

function ReportLink({ kind, id }: { kind: "library" | "opportunity"; id: string }) {
  const [state, setState] = useState<"closed" | "open" | "sent">("closed");
  const { busy, problem, run } = useAction();
  if (state === "sent") return <span role="status">Thanks. An admin will check it.</span>;
  if (state === "closed") {
    return (
      <button className="quiet" onClick={() => setState("open")}>
        Report a problem
      </button>
    );
  }
  return (
    <div className="pills">
      {reasons.map((reason) => (
        <button
          key={reason}
          disabled={busy}
          onClick={() =>
            run(async () => {
              await platform.reportLink(kind, id, reason);
              setState("sent");
            })
          }
        >
          {reason}
        </button>
      ))}
      <button className="quiet" onClick={() => setState("closed")}>
        Cancel
      </button>
      <Alert>{problem}</Alert>
    </div>
  );
}

const loadLibrary = () => platform.library();

function Library() {
  const loaded = useLoad(loadLibrary);
  return (
    <>
      <h1>Study library</h1>
      <p>Official books and lessons from trusted places. These open outside EduNest.</p>
      <Loaded from={loaded}>
        {(links: LibraryLink[]) => (
          <ul className="links">
            {links.map((link) => (
              <li key={link.id}>
                <h2>{link.title}</h2>
                <p>{link.description}</p>
                <small>
                  From {link.source}, checked {showDate(link.checkedOn)}
                </small>
                <div className="actions">
                  <a className="button" href={link.url} target="_blank" rel="noreferrer">
                    Open
                  </a>
                  <ReportLink kind="library" id={link.id} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </>
  );
}

const loadOpportunities = async () => {
  const [items, saved] = await Promise.all([platform.opportunities(), platform.savedOpportunities()]);
  return { items, saved };
};
const kinds = [
  ["all", "All"],
  ["scholarship", "Scholarships"],
  ["internship", "Internships"],
  ["job", "Jobs"],
  ["saved", "Saved"],
] as const;

function Opportunities() {
  const loaded = useLoad(loadOpportunities);
  const [kind, setKind] = useState<(typeof kinds)[number][0]>("all");
  const { problem, run } = useAction();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return (
    <>
      <h1>Scholarships, internships and jobs</h1>
      <p>Never pay, and never share an OTP, password or bank details, to apply.</p>
      <Pills label="Type" options={kinds} value={kind} onChange={setKind} />
      <Alert>{problem}</Alert>
      <Loaded from={loaded}>
        {({ items, saved }) => {
          const shown = items.filter((o: Opportunity) =>
            kind === "saved" ? saved.has(o.id) : (kind === "all" || o.kind === kind) && (!o.deadline || o.deadline >= today),
          );
          if (shown.length === 0) return <p>{kind === "saved" ? "Nothing saved yet." : "Nothing here right now."}</p>;
          return (
            <ul className="links">
              {shown.map((item) => (
                <li key={item.id}>
                  <h2>{item.title}</h2>
                  <p>{item.organisation}</p>
                  <p>{item.eligibility}</p>
                  <small>
                    {item.deadline ? `Apply by ${showDate(item.deadline)}. ` : "Check the site for dates. "}
                    {item.fee && `Fee: ${item.fee}. `}
                    Checked {showDate(item.checkedOn)}
                  </small>
                  <div className="actions">
                    <a className="button" href={item.url} target="_blank" rel="noreferrer">
                      Open official site
                    </a>
                    <button
                      className="outline"
                      aria-pressed={saved.has(item.id)}
                      onClick={() =>
                        run(async () => {
                          await platform.setSaved(item.id, !saved.has(item.id));
                          loaded.reload();
                        })
                      }
                    >
                      {saved.has(item.id) ? "Saved" : "Save"}
                    </button>
                    <ReportLink kind="opportunity" id={item.id} />
                  </div>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
    </>
  );
}

const loadLeaderboard = () => platform.leaderboard();

function Progress({ me, onChanged, onSignedOut }: Props) {
  const report = useLoad(loadReport);
  return (
    <>
      <h1>Your progress</h1>
      <p>Your parent sees this same report once they have approved your account. Your notes stay private.</p>
      <Loaded from={report}>{(value: Report) => <ReportView report={value} />}</Loaded>
      <Leaderboard me={me} onChanged={onChanged} />
      <Account me={me} onSignedOut={onSignedOut} onChanged={onChanged} />
    </>
  );
}

function Leaderboard({ me, onChanged }: { me: Me; onChanged: () => Promise<void> }) {
  const loaded = useLoad(loadLeaderboard);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const { busy, problem, run } = useAction();
  const save = useCallback(
    (newName: string) =>
      run(async () => {
        await platform.setLeaderboardName(newName);
        setJoining(false);
        await onChanged();
        loaded.reload();
      }),
    [run, onChanged, loaded],
  );
  return (
    <section>
      <h2>Leaderboard</h2>
      <p>Real study time in the last 7 days. You choose whether to join.</p>
      <Loaded from={loaded}>
        {(rows: LeaderboardRow[]) =>
          rows.length ? (
            <ol className="places">
              {rows.map((row) => (
                <li key={`${row.place}-${row.name}`} className={row.isMe ? "me" : undefined}>
                  <b>{row.place}</b>
                  <span>
                    {row.name}
                    {row.isMe && " (you)"}
                  </span>
                  <span>{duration(row.studiedMs)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p>Nobody is on the leaderboard this week.</p>
          )
        }
      </Loaded>
      <Alert>{problem}</Alert>
      {me.onLeaderboard ? (
        <button className="outline" disabled={busy} onClick={() => save("")}>
          Leave the leaderboard
        </button>
      ) : joining ? (
        <Form onSubmit={() => save(name)}>
          <Field label="Name to show" help="Everyone can see it, so do not use your real name." maxLength={24} value={name} onChange={(e) => setName(e.target.value)} />
          <button disabled={busy || name.trim().length < 2}>Join the leaderboard</button>
        </Form>
      ) : (
        <button className="outline" onClick={() => setJoining(true)}>
          Join the leaderboard
        </button>
      )}
    </section>
  );
}
