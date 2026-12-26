import { Cover } from "../art";
import { count } from "../format";
import { platform } from "../platform";
import type { Course, Done, LessonInfo, Me } from "../platform/types";
import { Bar } from "../ui";

export type Learning = { courses: Course[]; done: Done };
export const loadLearning = async (): Promise<Learning> => {
  const [courses, done] = await Promise.all([platform.courses(), platform.done()]);
  return { courses, done };
};

export const finishedIn = (course: Course, done: Done) => course.lessons.filter((l) => done.lessons.has(l.id)).length;
export const nextIn = (course: Course, done: Done) => course.lessons.find((l) => !done.lessons.has(l.id));

/** The course to carry on with: the one studied last, then any that was started, then one for the student's class. */
export function chooseNext(me: Me, courses: Course[], done: Done): { course: Course; lesson: LessonInfo } | null {
  const open = courses.filter((c) => nextIn(c, done));
  const course =
    open.find((c) => c.lessons.some((l) => l.id === done.last)) ??
    open.find((c) => finishedIn(c, done) > 0) ??
    open.find((c) => c.level === me.level) ??
    open[0];
  return course ? { course, lesson: nextIn(course, done)! } : null;
}

export function Shelf({ title, courses, done }: { title?: string; courses: Course[]; done: Done }) {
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
