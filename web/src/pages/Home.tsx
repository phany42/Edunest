import { AreaPicture, Cover, Nest } from "../art";
import { count, duration, firstName, weekday } from "../format";
import { platform } from "../platform";
import type { Me, Report } from "../platform/types";
import { Alert, Loaded, useAction } from "../ui";
import { useLoad } from "../useLoad";
import { chooseNext, finishedIn, type Learning, nextIn, Shelf } from "./courses";
import { levels } from "./SignIn";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

const loadReport = () => platform.report();

export function Home({ me, courses, done, onChanged }: { me: Me; onChanged: () => Promise<void> } & Learning) {
  const week = useLoad(loadReport);
  const next = chooseNext(me, courses, done);
  const started = courses.filter((c) => finishedIn(c, done) > 0 && nextIn(c, done) && c.id !== next?.course.id);
  return (
    <>
      <h1>
        {greeting()}, {firstName(me.name)}
      </h1>
      {!me.level && <ChooseClass onChanged={onChanged} />}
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
      <Areas />
      <Loaded from={week}>{(report: Report) => <Week report={report} />}</Loaded>
      {started.length > 0 && <Shelf title="Also in progress" courses={started} done={done} />}
    </>
  );
}

const areas = [
  { page: "study", name: "Study", about: "Lessons and books for your class" },
  { page: "career", name: "Career guidance", about: "Scholarships, internships and jobs" },
  { page: "skills", name: "Coding and languages", about: "Python, and English you can use" },
  { page: "play", name: "Quiz and puzzles", about: "From the lessons you have finished" },
] as const;

function Areas() {
  return (
    <section aria-labelledby="areas">
      <h2 id="areas">Four ways to learn</h2>
      <ul className="areas">
        {areas.map(({ page, name, about }) => (
          <li key={page} className={page}>
            <a href={`#/${page}`}>
              <AreaPicture area={page} />
              <strong>{name}</strong>
              <span>{about}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChooseClass({ onChanged }: { onChanged: () => Promise<void> }) {
  const { busy, problem, run } = useAction();
  return (
    <section>
      <h2>Choose your class</h2>
      <div className="pills">
        {levels.map((level) => (
          <button
            key={level}
            disabled={busy}
            onClick={() =>
              run(async () => {
                await platform.setLevel(level);
                await onChanged();
              })
            }
          >
            {level}
          </button>
        ))}
      </div>
      <Alert>{problem}</Alert>
    </section>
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
