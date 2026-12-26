// Writes the starting courses in src/content/courses.ts into a database migration.
import { writeFileSync } from "node:fs";
import { courses } from "../src/content/courses.ts";

const text = (value: string | undefined) => (value === undefined ? "null" : `'${value.replaceAll("'", "''")}'`);
const heading = "-- Made by web/scripts/content-sql.ts from web/src/content/courses.ts. Do not edit by hand.";
const migration = (name: string, lines: string[]) =>
  writeFileSync(new URL(`../../supabase/migrations/${name}.sql`, import.meta.url), [heading, "", ...lines].join("\n") + "\n");

const lines: string[] = [];
courses.forEach((course, c) => {
  const { id, title, subject, level, about } = course;
  lines.push(
    "insert into public.courses (id, title, subject, level, about, position, published) values",
    `    (${[id, title, subject, level, about].map(text).join(", ")}, ${c}, true);`,
  );
  course.lessons.forEach((lesson, l) => {
    lines.push(
      "insert into public.lessons (id, course_id, chapter, title, minutes, video, notes, position) values",
      `    (${text(lesson.id)}, ${text(id)}, ${text(lesson.chapter)}, ${text(lesson.title)}, ${lesson.minutes}, ${text(lesson.video)}, ${text(lesson.notes)}, ${l});`,
      "insert into public.questions (lesson_id, position, prompt, options, answer, why) values",
      lesson.questions
        .map((q, i) => `    (${text(lesson.id)}, ${i}, ${text(q.prompt)}, array[${q.options.map(text).join(", ")}], ${q.answer}, ${text(q.why)})`)
        .join(",\n") + ";",
    );
  });
});
migration("20261226090100_starting_courses", lines);

// The column came later than the courses, so this is a migration of its own.
migration(
  "20261227090100_course_domains",
  courses.filter((c) => c.domain !== "study").map((c) => `update public.courses set domain = ${text(c.domain)} where id = ${text(c.id)};`),
);

migration("20261227100100_terms", [
  "insert into public.terms (lesson_id, term, meaning) values",
  courses
    .flatMap((c) => c.lessons.flatMap((l) => l.terms.map((t) => `    (${text(l.id)}, ${text(t.term)}, ${text(t.meaning)})`)))
    .join(",\n") + ";",
]);
