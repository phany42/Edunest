import { useState } from "react";
import { Cover, Nest } from "../art";
import { count, duration, showDate } from "../format";
import { platform } from "../platform";
import type { Course, Done, LibraryLink, Me } from "../platform/types";
import { go } from "../route";
import { useStudy } from "../study/StudyMode";
import { Bar, Field, Loaded } from "../ui";
import { useLoad } from "../useLoad";
import { finishedIn, type Learning, nextIn, Shelf } from "./courses";
import { ReportLink } from "./links";
import { levels } from "./SignIn";

/** Class 10 as class-10, for the address. */
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const forClass = (level: string) => (item: { level: string | null }) =>
  item.level === level || item.level === "All classes" || item.level === null;

const loadLibrary = () => platform.library();

/** One class: its subjects first, then the lessons and documents of one subject. */
export function Study({ me, courses, done, parts }: { me: Me; parts: string[] } & Learning) {
  const [classPart, subjectPart] = parts;
  const [search, setSearch] = useState("");
  const library = useLoad(loadLibrary);
  const level = levels.find((l) => slug(l) === classPart) ?? me.level ?? "";
  const study = courses.filter((c) => c.domain === "study");
  const mine = level ? study.filter(forClass(level)) : [];
  const documents = (links: LibraryLink[]) => (level ? links.filter(forClass(level)) : links);

  if (level && subjectPart) {
    const inSubject = mine.filter((c) => slug(c.subject) === subjectPart);
    const name = inSubject[0]?.subject;
    return (
      <>
        <div>
          <a href={`#/study/${slug(level)}`}>{level}</a>
          <h1>{name ?? "This subject is empty"}</h1>
        </div>
        <section>
          <h2>Lessons</h2>
          {inSubject.length ? <Shelf courses={inSubject} done={done} /> : <p>No lessons for {level} yet.</p>}
        </section>
        <Loaded from={library}>
          {(links: LibraryLink[]) => <Documents links={documents(links).filter((l) => l.subject === null || l.subject === name)} />}
        </Loaded>
      </>
    );
  }

  const words = search.trim().toLowerCase();
  const found = study.filter((c) => [c.title, c.about, c.subject, ...c.lessons.map((l) => l.title)].some((text) => text.toLowerCase().includes(words)));
  const subjects = [...new Set(mine.map((c) => c.subject))];
  return (
    <>
      <h1>Study</h1>
      <div className="filters row">
        <div className="field">
          <label htmlFor="class">Class</label>
          <select id="class" value={level} onChange={(e) => go(`study/${slug(e.target.value)}`, true)}>
            {!level && <option value="">Choose your class</option>}
            {levels.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        <Field label="Search" help="Finds lessons from every class" type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {words ? (
        found.length ? (
          <Shelf courses={found} done={done} />
        ) : (
          <p>Nothing matches. Try another word.</p>
        )
      ) : (
        level && (
          <>
            <ul className="subjects">
              {subjects.map((subject) => {
                const lessons = mine.filter((c) => c.subject === subject).flatMap((c) => c.lessons);
                return (
                  <li key={subject}>
                    <a href={`#/study/${slug(level)}/${slug(subject)}`}>
                      <Cover subject={subject} />
                      <strong>{subject}</strong>
                      <span>{count(lessons.length, "lesson")}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
            <Loaded from={library}>
              {(links: LibraryLink[]) => <Documents links={documents(links).filter((l) => l.subject === null)} />}
            </Loaded>
          </>
        )
      )}
    </>
  );
}

const kinds: Record<LibraryLink["kind"], string> = {
  video: "Videos",
  pdf: "Books",
  notes: "Notes",
  model_paper: "Model paper",
  website: "Website",
};

function Documents({ links }: { links: LibraryLink[] }) {
  const { on, isOver } = useStudy();
  if (links.length === 0) return null;
  return (
    <section>
      <h2>Documents</h2>
      <p className="hint">Official books and websites from trusted places. They open outside EduNest{(on || isOver) && ", so they wait until your study time is over"}.</p>
      <ul className="links">
        {links.map((link) => (
          <li key={link.id}>
            <h3>{link.title}</h3>
            <p>{link.description}</p>
            <small>
              {kinds[link.kind]} from {link.source}, checked {showDate(link.checkedOn)}
            </small>
            {!on && !isOver && (
              <div className="actions">
                <a className="button" href={link.url} target="_blank" rel="noreferrer">
                  Open
                </a>
                <ReportLink kind="library" id={link.id} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CoursePage({ course, done }: { course: Course; done: Done }) {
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
